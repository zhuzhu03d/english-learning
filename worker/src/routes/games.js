'use strict';

/* ===== /api/games 路由 =====
 * 自 server/routes/games.js 移植（Wave1-泳道①）。
 * 响应 JSON 键名、错误文案、状态码与旧栈逐字一致（前端零改动）。
 *
 * 移植差异：
 *   - express.Router() → Hono；apiLimiter 暂缺（Block 12 统一挂 Workers Rate Limiting）
 *   - pool → c.get('db')（D1 shim）；XpService.award(db, userId, amount) 发 XP
 *   - 事务（审计 🟠-4 的 FOR UPDATE 行锁）在 D1 不存在 → 保留二道防线：
 *     会话校验（status='in_progress'）404 + 条件 UPDATE affectedRows!==1 → 409，
 *     并发双提交不再有行锁，但状态守卫保证 XP/成就只发一份
 *   - SQL 字符串字面量改单引号（D1 禁用双引号字符串字面量）
 *   - DATE_SUB(NOW(), INTERVAL n DAY) → datetime('now', '-n days')；
 *     DATE(played_at) = ? → date(played_at) = ?；NOW() → datetime('now')
 *   - /start 批量题目 INSERT 改 state-writer.chunkedInserts 分批
 *     （D1 单语句绑定参数上限 100，MySQL 版一次拼 N 行会超限）
 *   - checkGameAchievements 的 INSERT IGNORE → INSERT OR IGNORE
 */

var { Hono } = require('hono');
var GameService = require('../services/game.service');
var XpService = require('../services/xp.service');
var { authenticateToken } = require('../middleware/auth');
var { chunkedInserts } = require('../services/state-writer');
var { sqliteDateToMs, msToSqlite, beijingDateFromMs, countStreakDays } = require('../utils/sqlite-date');

var router = new Hono();

/* JSON body 安全解析（对齐旧栈 express.json：无效/缺省 → 空对象走 400 分支） */
async function readJson(c) {
  return c.req.json().catch(function() { return {}; });
}

// ============================================================
// GET /types - Available game types with user stats
// ============================================================
router.get('/types', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');

    var gameTypes = (await db.execute(
      'SELECT id, name, name_cn, description, icon, category, difficulty_range, ' +
      'avg_duration, points_multiplier, is_active, play_count, created_at FROM game_types WHERE is_active = 1 ORDER BY category ASC, name ASC'
    ))[0];

    // Get user stats per game type
    var userGameStats = (await db.execute(
      'SELECT gh.game_type_id, COUNT(*) AS games_played, SUM(gh.score) AS total_score, MAX(gh.score) AS best_score, AVG(gh.score) AS avg_score, SUM(gh.correct_answers) AS total_correct, SUM(gh.total_questions) AS total_questions ' +
      'FROM game_history gh WHERE gh.user_id = ? GROUP BY gh.game_type_id',
      [userId]
    ))[0];

    var userStatsMap = {};
    for (var i = 0; i < userGameStats.length; i++) {
      userStatsMap[userGameStats[i].game_type_id] = userGameStats[i];
    }

    // Attach user stats to each game type
    var enrichedTypes = [];
    for (var j = 0; j < gameTypes.length; j++) {
      var gt = gameTypes[j];
      var us = userStatsMap[gt.id];
      gt.userStats = us || null;
      enrichedTypes.push(gt);
    }

    return c.json({ gameTypes: enrichedTypes });
  } catch (err) {
    console.error('[games] GET /types error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// POST /start - Start a new game session
// ============================================================
router.post('/start', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var body = await readJson(c);
    var gameTypeId = parseInt(body.gameTypeId);
    var difficulty = parseInt(body.difficulty) || 3;
    var questionCount = parseInt(body.questionCount) || 10;
    var mode = body.mode || 'normal'; // normal, timed, challenge

    if (!gameTypeId || isNaN(gameTypeId)) {
      return c.json({ error: '请选择游戏类型' }, 400);
    }
    if (isNaN(difficulty) || difficulty < 1 || difficulty > 5) {
      return c.json({ error: '难度必须在 1-5 之间' }, 400);
    }
    if (isNaN(questionCount) || questionCount < 1 || questionCount > 50) {
      return c.json({ error: '题目数量必须在 1-50 之间' }, 400);
    }
    if (!['normal', 'timed', 'challenge'].includes(mode)) {
      return c.json({ error: '无效的游戏模式' }, 400);
    }

    // Verify game type exists
    var gameTypeCheck = (await db.execute(
      'SELECT id, name, category, points_multiplier FROM game_types WHERE id = ? AND is_active = 1',
      [gameTypeId]
    ))[0];
    if (!gameTypeCheck[0]) {
      return c.json({ error: '游戏类型不存在' }, 404);
    }

    var gameType = gameTypeCheck[0];

    // Generate questions based on game type and difficulty via service
    var questions = await GameService.generateQuestions(db, gameTypeId, difficulty, questionCount, userId);

    if (!questions || questions.length === 0) {
      return c.json({ error: '无法生成题目，请稍后重试' }, 500);
    }

    // Create game session record
    var sessionResult = (await db.execute(
      "INSERT INTO game_sessions (user_id, game_type_id, difficulty, question_count, mode, status, started_at) VALUES (?, ?, ?, ?, ?, 'in_progress', datetime('now'))",
      [userId, gameTypeId, difficulty, questionCount, mode]
    ))[0];

    var sessionId = sessionResult.insertId;

    // 审计 P3d：单条多行 VALUES 批量 INSERT → D1 100 参数上限，按 chunkedInserts 分批
    //（自 state-writer.js 复用同一范式，每批 ≤18 行 × 5 参数）
    if (questions.length > 0) {
      var rows = questions.map(function(q, k) {
        return [sessionId, k + 1, JSON.stringify(q), q.correctAnswer, q.points || 10];
      });
      var stmts = chunkedInserts('game_session_questions',
        ['session_id', 'question_order', 'question_data', 'correct_answer', 'points'], rows);
      for (var s = 0; s < stmts.length; s++) {
        await db.execute(stmts[s][0], stmts[s][1]);
      }
    }

    // 审计 🟠-6：响应剥离每题 correctAnswer——判分来源是上面已落表的
    // game_session_questions.correct_answer（服务端留存），客户端无需也无权拿到；
    // 下发即等于 /submit 全对无限刷 XP + 秒解锁 perfect_game 成就。
    var safeQuestions = questions.map(function(q) {
      var copy = {};
      for (var key in q) {
        if (Object.prototype.hasOwnProperty.call(q, key) && key !== 'correctAnswer') {
          copy[key] = q[key];
        }
      }
      return copy;
    });

    return c.json({
      message: '游戏已开始',
      sessionId: sessionId,
      gameType: gameType.name,
      difficulty: difficulty,
      mode: mode,
      questionCount: questions.length,
      questions: safeQuestions,
      timeLimit: mode === 'timed' ? questionCount * 15 : null
    }, 201);
  } catch (err) {
    console.error('[games] POST /start error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// POST /submit - Submit game result with XP awarding
// ============================================================
router.post('/submit', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var body = await readJson(c);
    var sessionId = parseInt(body.sessionId);
    var answers = body.answers;
    var timeSpent = parseInt(body.timeSpent) || 0;

    if (!sessionId || isNaN(sessionId)) {
      return c.json({ error: '无效的游戏会话 ID' }, 400);
    }
    if (!Array.isArray(answers) || answers.length === 0) {
      return c.json({ error: '请提供答案' }, 400);
    }
    // 审计 🟠-3 同款：answers 硬上限（判分循环以 sessionQuestions.length 封顶，
    // 这里再拒超长数组，防构造巨型 body）
    if (answers.length > 50) {
      return c.json({ error: '答案数量超过上限（50 条）' }, 400);
    }

    var totalPoints = 0;
    var earnedPoints = 0;
    var correctAnswers = 0;
    var detailedResults = [];
    var finalScore = 0;
    var accuracy = 0;
    var xpEarned = 0;
    var session;

    // 审计 🟠-4：会话行校验原在事务内 FOR UPDATE 行锁——D1 无交互式事务，
    // 降级为状态条件校验（无锁）+ 收尾 UPDATE 的 affectedRows 二道防线。
    var sessionCheck = (await db.execute(
      'SELECT gs.*, gt.name AS game_name, gt.points_multiplier, gt.category FROM game_sessions gs ' +
      "INNER JOIN game_types gt ON gt.id = gs.game_type_id WHERE gs.id = ? AND gs.user_id = ? AND gs.status = 'in_progress'",
      [sessionId, userId]
    ))[0];

    if (!sessionCheck[0]) {
      return c.json({ error: '游戏会话不存在或已结束' }, 404);
    }

    session = sessionCheck[0];

    // P2 修复：状态守卫前置——并发/重复提交时输者在写答题明细前即被 409 拦下
    // （先判定后落明细，旧实现明细先写、守卫后判，输者会留下孤儿明细行）。
    // 此步仅占位 status='completed'，分数待判分循环后回填。
    // 审计 🟠-4：状态条件 UPDATE + affectedRows 校验（行锁外的二道防线）。
    var sessionUpd = (await db.execute(
      "UPDATE game_sessions SET status = 'completed', completed_at = datetime('now') WHERE id = ? AND status = 'in_progress'",
      [sessionId]
    ))[0];
    if (!sessionUpd || sessionUpd.affectedRows !== 1) {
      return c.json({ error: '游戏会话状态已变更，请勿重复提交' }, 409);
    }

    // Get the actual questions for this session（判分来源：服务端落表的
    // game_session_questions.correct_answer，不依赖客户端回传答案）
    var sessionQuestions = (await db.execute(
      'SELECT id, question_order, question_data, correct_answer, points FROM game_session_questions WHERE session_id = ? ORDER BY question_order',
      [sessionId]
    ))[0];

    for (var j = 0; j < answers.length && j < sessionQuestions.length; j++) {
      var answer = answers[j];
      var sq = sessionQuestions[j];

      var isCorrect = String(answer.selectedAnswer || '').trim().toLowerCase() === String(sq.correct_answer || '').trim().toLowerCase();
      totalPoints += sq.points || 0;

      if (isCorrect) {
        earnedPoints += sq.points || 0;
        correctAnswers++;
      }

      detailedResults.push({
        questionOrder: sq.question_order,
        isCorrect: isCorrect,
        correctAnswer: sq.correct_answer,
        userAnswer: answer.selectedAnswer,
        points: isCorrect ? (sq.points || 0) : 0
      });

      // Save individual answer
      await db.execute(
        "INSERT INTO game_session_answers (session_id, question_id, selected_answer, is_correct, answered_at) VALUES (?, ?, ?, ?, datetime('now'))",
        [sessionId, sq.id, answer.selectedAnswer || '', isCorrect ? 1 : 0]
      );
    }

    // Apply multiplier
    finalScore = Math.round(earnedPoints * (session.points_multiplier || 1));
    accuracy = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;

    // 回填判分结果（状态守卫已前置占位 completed，此处按会话回填分数，
    // 不再带状态条件——守卫的并发语义已由前置步保证）
    await db.execute(
      'UPDATE game_sessions SET score = ?, correct_answers = ?, total_questions = ?, accuracy = ?, time_spent = ? WHERE id = ?',
      [finalScore, correctAnswers, session.question_count, accuracy, timeSpent, sessionId]
    );

    // Save to game history
    try {
      await db.execute(
        "INSERT INTO game_history (user_id, game_type_id, session_id, score, correct_answers, total_questions, accuracy, difficulty, mode, time_spent, played_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))",
        [userId, session.game_type_id, sessionId, finalScore, correctAnswers, session.question_count, accuracy, session.difficulty, session.mode, timeSpent]
      );
    } catch (historyErr) {
      // 补偿（参照 routes/grammar.js _restoreQuizSession 范式）：守卫占位成功但
      // history 落库失败时回退 completed→in_progress——会话可重试、无 history 无 XP；
      // 答题明细按 session 隔离且判分只读 game_session_questions，重试重写明细无副作用
      await _restoreGameSession(db, sessionId);
      throw historyErr;
    }

    // Update game type play count
    await db.execute(
      'UPDATE game_types SET play_count = COALESCE(play_count, 0) + 1 WHERE id = ?',
      [session.game_type_id]
    );

    // Award XP（移植：统一走 XpService）
    xpEarned = Math.round(finalScore / 5) + (accuracy >= 80 ? 15 : accuracy >= 50 ? 8 : 3);
    await XpService.award(db, userId, xpEarned);

    // Log activity
    await db.execute(
      'INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) VALUES (?, ?, ?, ?, ?, datetime(\'now\'))',
      [userId, 'complete_game', 'game_session', sessionId, JSON.stringify({ gameName: session.game_name, score: finalScore, accuracy: accuracy, xpEarned: xpEarned })]
    );

    // 成就为非关键副作用：主流程落库后再执行（失败仅告警，不回滚主流程）
    await checkGameAchievements(db, userId, finalScore, accuracy);

    return c.json({
      message: '游戏结果已保存',
      sessionId: sessionId,
      score: finalScore,
      xpEarned: xpEarned,
      earnedPoints: earnedPoints,
      accuracy: accuracy,
      correctAnswers: correctAnswers,
      totalQuestions: session.question_count,
      results: detailedResults
    }, 201);
  } catch (err) {
    console.error('[games] POST /submit error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

/* 补偿：会话回退 completed→in_progress（参照 routes/grammar.js:111 _restoreQuizSession
 * 范式，守卫占位成功但 game_history 落库失败时调用）。score/correct_answers/
 * total_questions 为 NOT NULL 列，回退归 0；其余可空列归 NULL。 */
async function _restoreGameSession(db, sessionId) {
  try {
    await db.execute(
      "UPDATE game_sessions SET status = 'in_progress', score = 0, correct_answers = 0, total_questions = 0, accuracy = NULL, time_spent = NULL, completed_at = NULL " +
      "WHERE id = ? AND status = 'completed'",
      [sessionId]
    );
  } catch (rbErr) { /* 补偿失败时保留 completed 状态（保守：不重开放提交口子） */ }
}

async function checkGameAchievements(db, userId, score, accuracy) {
  try {
    // First game achievement
    var gameCount = (await db.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ?', [userId]))[0];
    if (gameCount[0].cnt === 1) {
      await db.execute(
        "INSERT OR IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) SELECT ?, id, datetime('now') FROM achievements WHERE code = 'first_game'",
        [userId]
      );
    }
    // Perfect game achievement
    if (accuracy === 100 && score > 0) {
      await db.execute(
        "INSERT OR IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) SELECT ?, id, datetime('now') FROM achievements WHERE code = 'perfect_game'",
        [userId]
      );
    }
    // Games milestone
    if (gameCount[0].cnt >= 10) {
      await db.execute(
        "INSERT OR IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) SELECT ?, id, datetime('now') FROM achievements WHERE code = 'games_10'",
        [userId]
      );
    }
    if (gameCount[0].cnt >= 50) {
      await db.execute(
        "INSERT OR IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) SELECT ?, id, datetime('now') FROM achievements WHERE code = 'games_50'",
        [userId]
      );
    }
  } catch (e) {
    // 审计 Q9：原代码静默吞咽，成就永不解锁且无日志。改为记录警告（仍不阻断主流程）
    console.warn('[games] achievement unlock side-effect failed:', e.message);
  }
}

// ============================================================
// GET /history - Game history with pagination
// ============================================================
router.get('/history', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var page = parseInt(c.req.query('page')) || 1;
    var limit = parseInt(c.req.query('limit')) || 10;
    var gameTypeId = c.req.query('gameTypeId') ? parseInt(c.req.query('gameTypeId')) : null;

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 10;

    var result = await GameService.getHistory(db, userId, {
      page: page,
      limit: limit,
      gameTypeId: gameTypeId
    });

    return c.json(result);
  } catch (err) {
    console.error('[games] GET /history error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /leaderboard - Global game leaderboard
// （移植：LeaderboardService.getLeaderboard 切片已并入 GameService.getLeaderboard）
// ============================================================
router.get('/leaderboard', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var gameTypeId = c.req.query('gameTypeId') ? parseInt(c.req.query('gameTypeId')) : null;
    var period = c.req.query('period') || 'all'; // all, weekly, monthly
    var limit = parseInt(c.req.query('limit')) || 20;

    if (limit < 1 || limit > 100) limit = 20;

    var result = await GameService.getLeaderboard(db, {
      userId: userId,
      gameTypeId: gameTypeId,
      period: period,
      limit: limit
    });

    return c.json(result);
  } catch (err) {
    console.error('[games] GET /leaderboard error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /stats - Comprehensive game statistics
// ============================================================
router.get('/stats', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');

    // Overall stats
    var overallStats = (await db.execute(
      'SELECT COUNT(*) AS total_games, SUM(score) AS total_score, MAX(score) AS best_score, ' +
      'AVG(score) AS avg_score, ROUND(AVG(accuracy)) AS avg_accuracy, SUM(correct_answers) AS total_correct, ' +
      'SUM(total_questions) AS total_questions, SUM(time_spent) AS total_time ' +
      'FROM game_history WHERE user_id = ?',
      [userId]
    ))[0];

    var stats = overallStats[0];

    // By game type breakdown
    var typeBreakdown = (await db.execute(
      'SELECT gt.name, gt.icon, gt.category, COUNT(*) AS games_played, AVG(gh.score) AS avg_score, MAX(gh.score) AS best_score, ROUND(AVG(gh.accuracy)) AS avg_accuracy ' +
      'FROM game_history gh INNER JOIN game_types gt ON gt.id = gh.game_type_id WHERE gh.user_id = ? GROUP BY gh.game_type_id ORDER BY games_played DESC',
      [userId]
    ))[0];

    // By difficulty breakdown
    var difficultyBreakdown = (await db.execute(
      'SELECT difficulty, COUNT(*) AS games, AVG(score) AS avg_score, AVG(accuracy) AS avg_accuracy FROM game_history WHERE user_id = ? GROUP BY difficulty ORDER BY difficulty',
      [userId]
    ))[0];

    // Recent games (last 10)
    var recentGames = (await db.execute(
      'SELECT gh.id, gh.game_type_id, gh.score, gh.accuracy, gh.difficulty, gh.mode, gh.played_at, gt.name AS game_name, gt.icon AS game_icon ' +
      'FROM game_history gh INNER JOIN game_types gt ON gt.id = gh.game_type_id WHERE gh.user_id = ? ORDER BY gh.played_at DESC LIMIT 10',
      [userId]
    ))[0];

    // Games played in last 7 days
    var weeklyGames = (await db.execute(
      "SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ? AND played_at >= datetime('now', '-7 days')",
      [userId]
    ))[0];

    // Streak calculation：单查窗口内全部 played_at（库内 UTC 时刻原样不改），
    // JS 侧转北京日期后从"今天(北京)"往回数（旧版逐日 COUNT 为 N+1 查询，最长 365 次）
    var streakCutoff = msToSqlite(Date.now() - 371 * 86400000);
    var streakRows = (await db.execute(
      'SELECT played_at FROM game_history WHERE user_id = ? AND played_at >= ?',
      [userId, streakCutoff]
    ))[0];
    var streak = countStreakDays(streakRows.map(function(r) {
      return beijingDateFromMs(sqliteDateToMs(r.played_at));
    }), 365);

    // Total XP from games
    var xpFromGames = (await db.execute(
      'SELECT COALESCE(SUM(score), 0) AS total_game_score FROM game_history WHERE user_id = ?',
      [userId]
    ))[0];

    return c.json({
      totalGames: stats.total_games || 0,
      totalScore: stats.total_score || 0,
      bestScore: stats.best_score || 0,
      averageScore: Math.round(stats.avg_score || 0),
      averageAccuracy: stats.avg_accuracy || 0,
      totalCorrect: stats.total_correct || 0,
      totalQuestions: stats.total_questions || 0,
      totalTimeSpent: stats.total_time || 0,
      weeklyGamesPlayed: weeklyGames[0].cnt || 0,
      currentStreak: streak,
      xpFromGames: Math.round((xpFromGames[0].total_game_score || 0) / 5),
      byGameType: typeBreakdown,
      byDifficulty: difficultyBreakdown,
      recentGames: recentGames
    });
  } catch (err) {
    console.error('[games] GET /stats error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

module.exports = router;
