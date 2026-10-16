/**
 * Game Routes
 * Game types, start/submit sessions, history, leaderboard, stats.
 * Target: ~400 lines
 */

var express = require('express');
var pool = require('../config/database');
var GameService = require('../services/game.service');
var LeaderboardService = require('../services/leaderboard.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET /types - Available game types with user stats
// ============================================================
router.get('/types', authenticateToken, async function(req, res, next) {
  try {
    var [gameTypes] = await pool.execute(
      'SELECT id, name, name_cn, description, icon, category, difficulty_range, ' +
      'avg_duration, points_multiplier, is_active, play_count, created_at FROM game_types WHERE is_active = 1 ORDER BY category ASC, name ASC'
    );

    // Get user stats per game type
    var [userGameStats] = await pool.execute(
      'SELECT gh.game_type_id, COUNT(*) AS games_played, SUM(gh.score) AS total_score, MAX(gh.score) AS best_score, AVG(gh.score) AS avg_score, SUM(gh.correct_answers) AS total_correct, SUM(gh.total_questions) AS total_questions ' +
      'FROM game_history gh WHERE gh.user_id = ? GROUP BY gh.game_type_id',
      [req.userId]
    );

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

    res.json({ gameTypes: enrichedTypes });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /start - Start a new game session
// ============================================================
router.post('/start', authenticateToken, async function(req, res, next) {
  try {
    var gameTypeId = parseInt(req.body.gameTypeId);
    var difficulty = parseInt(req.body.difficulty) || 3;
    var questionCount = parseInt(req.body.questionCount) || 10;
    var mode = req.body.mode || 'normal'; // normal, timed, challenge

    if (!gameTypeId || isNaN(gameTypeId)) {
      return res.status(400).json({ error: '请选择游戏类型' });
    }
    if (isNaN(difficulty) || difficulty < 1 || difficulty > 5) {
      return res.status(400).json({ error: '难度必须在 1-5 之间' });
    }
    if (isNaN(questionCount) || questionCount < 1 || questionCount > 50) {
      return res.status(400).json({ error: '题目数量必须在 1-50 之间' });
    }
    if (!['normal', 'timed', 'challenge'].includes(mode)) {
      return res.status(400).json({ error: '无效的游戏模式' });
    }

    // Verify game type exists
    var [gameTypeCheck] = await pool.execute(
      'SELECT id, name, category, points_multiplier FROM game_types WHERE id = ? AND is_active = 1',
      [gameTypeId]
    );
    if (!gameTypeCheck[0]) {
      return res.status(404).json({ error: '游戏类型不存在' });
    }

    var gameType = gameTypeCheck[0];

    // Generate questions based on game type and difficulty via service
    var questions = await GameService.generateQuestions(gameTypeId, difficulty, questionCount, req.userId);

    if (!questions || questions.length === 0) {
      return res.status(500).json({ error: '无法生成题目，请稍后重试' });
    }

    // Create game session record
    var [sessionResult] = await pool.execute(
      'INSERT INTO game_sessions (user_id, game_type_id, difficulty, question_count, mode, status, started_at) VALUES (?, ?, ?, ?, ?, "in_progress", NOW())',
      [req.userId, gameTypeId, difficulty, questionCount, mode]
    );

    var sessionId = sessionResult.insertId;

    // 审计 P3d：原代码每题一条 INSERT（N 次往返）。改为单条多行 VALUES 批量 INSERT。
    if (questions.length > 0) {
      var questionValues = [];
      var questionParams = [];
      for (var k = 0; k < questions.length; k++) {
        questionValues.push('(?, ?, ?, ?, ?)');
        questionParams.push(sessionId, k + 1, JSON.stringify(questions[k]), questions[k].correctAnswer, questions[k].points || 10);
      }
      await pool.query(
        'INSERT INTO game_session_questions (session_id, question_order, question_data, correct_answer, points) VALUES ' + questionValues.join(','),
        questionParams
      );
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

    res.status(201).json({
      message: '游戏已开始',
      sessionId: sessionId,
      gameType: gameType.name,
      difficulty: difficulty,
      mode: mode,
      questionCount: questions.length,
      questions: safeQuestions,
      timeLimit: mode === 'timed' ? questionCount * 15 : null
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /submit - Submit game result with XP awarding
// ============================================================
router.post('/submit', authenticateToken, async function(req, res, next) {
  try {
    var sessionId = parseInt(req.body.sessionId);
    var answers = req.body.answers;
    var timeSpent = parseInt(req.body.timeSpent) || 0;

    if (!sessionId || isNaN(sessionId)) {
      return res.status(400).json({ error: '无效的游戏会话 ID' });
    }
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: '请提供答案' });
    }
    // 审计 🟠-3 同款：answers 硬上限（判分循环以 sessionQuestions.length 封顶，
    // 这里再拒超长数组，防构造巨型 body）
    if (answers.length > 50) {
      return res.status(400).json({ error: '答案数量超过上限（50 条）' });
    }

    var totalPoints = 0;
    var earnedPoints = 0;
    var correctAnswers = 0;
    var detailedResults = [];
    var finalScore = 0;
    var accuracy = 0;
    var xpEarned = 0;
    var conn;

    try {
      conn = await pool.getConnection();
      await conn.beginTransaction();

      // 审计 🟠-4：会话行校验移入事务并 FOR UPDATE 行锁——旧代码校验在事务外且
      // 收尾 UPDATE 无状态守卫，并发双提交可各领一份 XP/成就。行锁后二次提交在此即 404。
      var [sessionCheck] = await conn.execute(
        'SELECT gs.*, gt.name AS game_name, gt.points_multiplier, gt.category FROM game_sessions gs ' +
        'INNER JOIN game_types gt ON gt.id = gs.game_type_id WHERE gs.id = ? AND gs.user_id = ? AND gs.status = "in_progress" FOR UPDATE',
        [sessionId, req.userId]
      );

      if (!sessionCheck[0]) {
        await conn.rollback();
        return res.status(404).json({ error: '游戏会话不存在或已结束' });
      }

      var session = sessionCheck[0];

      // Get the actual questions for this session（判分来源：服务端落表的
      // game_session_questions.correct_answer，不依赖客户端回传答案）
      var [sessionQuestions] = await conn.execute(
        'SELECT id, question_order, question_data, correct_answer, points FROM game_session_questions WHERE session_id = ? ORDER BY question_order',
        [sessionId]
      );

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
        await conn.execute(
          'INSERT INTO game_session_answers (session_id, question_id, selected_answer, is_correct, answered_at) VALUES (?, ?, ?, ?, NOW())',
          [sessionId, sq.id, answer.selectedAnswer || '', isCorrect]
        );
      }

      // Apply multiplier
      finalScore = Math.round(earnedPoints * (session.points_multiplier || 1));
      accuracy = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;

      // Update session status
      // 审计 🟠-4：UPDATE 加状态守卫 + affectedRows 校验（行锁外的二道防线）
      var [sessionUpd] = await conn.execute(
        'UPDATE game_sessions SET status = "completed", score = ?, correct_answers = ?, total_questions = ?, accuracy = ?, time_spent = ?, completed_at = NOW() WHERE id = ? AND status = "in_progress"',
        [finalScore, correctAnswers, session.question_count, accuracy, timeSpent, sessionId]
      );
      if (!sessionUpd || sessionUpd.affectedRows !== 1) {
        await conn.rollback();
        return res.status(409).json({ error: '游戏会话状态已变更，请勿重复提交' });
      }

      // Save to game history
      await conn.execute(
        'INSERT INTO game_history (user_id, game_type_id, session_id, score, correct_answers, total_questions, accuracy, difficulty, mode, time_spent, played_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
        [req.userId, session.game_type_id, sessionId, finalScore, correctAnswers, session.question_count, accuracy, session.difficulty, session.mode, timeSpent]
      );

      // Update game type play count
      await conn.execute(
        'UPDATE game_types SET play_count = COALESCE(play_count, 0) + 1 WHERE id = ?',
        [session.game_type_id]
      );

      // Award XP
      xpEarned = Math.round(finalScore / 5) + (accuracy >= 80 ? 15 : accuracy >= 50 ? 8 : 3);
      await conn.execute(
        'UPDATE user_profiles SET xp = xp + ?, daily_xp_earned = daily_xp_earned + ? WHERE user_id = ?',
        [xpEarned, xpEarned, req.userId]
      );

      // Log activity
      await conn.execute(
        'INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) VALUES (?, "complete_game", "game_session", ?, ?, NOW())',
        [req.userId, sessionId, JSON.stringify({ gameName: session.game_name, score: finalScore, accuracy: accuracy, xpEarned: xpEarned })]
      );

      await conn.commit();
    } catch (txErr) {
      if (conn) { try { await conn.rollback(); } catch (rbErr) { /* 连接归还时兜底 */ } }
      throw txErr;
    } finally {
      if (conn) conn.release();
    }

    // 成就为非关键副作用：事务提交后再走 pool（失败仅告警，不回滚主流程）
    await checkGameAchievements(req.userId, finalScore, accuracy);

    res.status(201).json({
      message: '游戏结果已保存',
      sessionId: sessionId,
      score: finalScore,
      xpEarned: xpEarned,
      earnedPoints: earnedPoints,
      accuracy: accuracy,
      correctAnswers: correctAnswers,
      totalQuestions: session.question_count,
      results: detailedResults
    });
  } catch (err) {
    next(err);
  }
});

async function checkGameAchievements(userId, score, accuracy) {
  try {
    // First game achievement
    var [gameCount] = await pool.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ?', [userId]);
    if (gameCount[0].cnt === 1) {
      await pool.execute(
        'INSERT IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) SELECT ?, id, NOW() FROM achievements WHERE code = "first_game"',
        [userId]
      );
    }
    // Perfect game achievement
    if (accuracy === 100 && score > 0) {
      await pool.execute(
        'INSERT IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) SELECT ?, id, NOW() FROM achievements WHERE code = "perfect_game"',
        [userId]
      );
    }
    // Games milestone
    if (gameCount[0].cnt >= 10) {
      await pool.execute(
        'INSERT IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) SELECT ?, id, NOW() FROM achievements WHERE code = "games_10"',
        [userId]
      );
    }
    if (gameCount[0].cnt >= 50) {
      await pool.execute(
        'INSERT IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) SELECT ?, id, NOW() FROM achievements WHERE code = "games_50"',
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
router.get('/history', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 10;
    var gameTypeId = req.query.gameTypeId ? parseInt(req.query.gameTypeId) : null;

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 10;

    var result = await GameService.getHistory(req.userId, {
      page: page,
      limit: limit,
      gameTypeId: gameTypeId
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /leaderboard - Global game leaderboard
// ============================================================
router.get('/leaderboard', authenticateToken, async function(req, res, next) {
  try {
    var gameTypeId = req.query.gameTypeId ? parseInt(req.query.gameTypeId) : null;
    var period = req.query.period || 'all'; // all, weekly, monthly
    var limit = parseInt(req.query.limit) || 20;

    if (limit < 1 || limit > 100) limit = 20;

    var result = await LeaderboardService.getLeaderboard({
      userId: req.userId,
      gameTypeId: gameTypeId,
      period: period,
      limit: limit
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /stats - Comprehensive game statistics
// ============================================================
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    // Overall stats
    var [overallStats] = await pool.execute(
      'SELECT COUNT(*) AS total_games, SUM(score) AS total_score, MAX(score) AS best_score, ' +
      'AVG(score) AS avg_score, ROUND(AVG(accuracy)) AS avg_accuracy, SUM(correct_answers) AS total_correct, ' +
      'SUM(total_questions) AS total_questions, SUM(time_spent) AS total_time ' +
      'FROM game_history WHERE user_id = ?',
      [req.userId]
    );

    var stats = overallStats[0];

    // By game type breakdown
    var [typeBreakdown] = await pool.execute(
      'SELECT gt.name, gt.icon, gt.category, COUNT(*) AS games_played, AVG(gh.score) AS avg_score, MAX(gh.score) AS best_score, ROUND(AVG(gh.accuracy)) AS avg_accuracy ' +
      'FROM game_history gh INNER JOIN game_types gt ON gt.id = gh.game_type_id WHERE gh.user_id = ? GROUP BY gh.game_type_id ORDER BY games_played DESC',
      [req.userId]
    );

    // By difficulty breakdown
    var [difficultyBreakdown] = await pool.execute(
      'SELECT difficulty, COUNT(*) AS games, AVG(score) AS avg_score, AVG(accuracy) AS avg_accuracy FROM game_history WHERE user_id = ? GROUP BY difficulty ORDER BY difficulty',
      [req.userId]
    );

    // Recent games (last 10)
    var [recentGames] = await pool.execute(
      'SELECT gh.id, gh.game_type_id, gh.score, gh.accuracy, gh.difficulty, gh.mode, gh.played_at, gt.name AS game_name, gt.icon AS game_icon ' +
      'FROM game_history gh INNER JOIN game_types gt ON gt.id = gh.game_type_id WHERE gh.user_id = ? ORDER BY gh.played_at DESC LIMIT 10',
      [req.userId]
    );

    // Games played in last 7 days
    var [weeklyGames] = await pool.execute(
      'SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ? AND played_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)',
      [req.userId]
    );

    // Streak calculation
    var streak = 0;
    var checkDate = new Date();
    while (streak < 365) {
      var [dayActivity] = await pool.execute(
        'SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ? AND DATE(played_at) = ?',
        [req.userId, checkDate.toISOString().split('T')[0]]
      );
      if (dayActivity[0].cnt > 0) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    // Total XP from games
    var [xpFromGames] = await pool.execute(
      'SELECT COALESCE(SUM(score), 0) AS total_game_score FROM game_history WHERE user_id = ?',
      [req.userId]
    );

    res.json({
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
    next(err);
  }
});

module.exports = router;
