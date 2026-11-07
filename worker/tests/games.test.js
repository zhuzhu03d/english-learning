'use strict';

/* /api/games 路由测试：mock 范式参照 state-route.test.js。覆盖：types/start/
 * submit/history/leaderboard/stats；断言：批量题目 INSERT 走 chunkedInserts 分批
 * （D1 100 参数上限）、submit 状态守卫（404/409）、INSERT OR IGNORE 成就解锁、
 * LIMIT ? 数字绑定、XP 统一走 XpService（COALESCE 形态）、date/datetime 方言。 */

var buildSmokeApp = require('../dev/smoke-app');
var gamesRoutes = require('../src/routes/games');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp() {
  return buildSmokeApp('test-games', [['/api/games', gamesRoutes]]);
}

function authedRequest(method, path, body) {
  return signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600).then(function(token) {
    var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    return init;
  });
}

function gameTypeRow(id, name) {
  return { id: id, name: name, name_cn: '中文名', description: 'desc', icon: 'i', category: 'vocabulary',
    difficulty_range: '1-5', points_multiplier: 1.0, is_active: 1, play_count: 0, avg_duration: 300,
    created_at: '2026-11-06 08:00:00' };
}

function gamesEnv(extra) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /FROM game_types WHERE is_active = 1/, result: ok.select([gameTypeRow(1, 'matching'), gameTypeRow(4, 'quiz_battle')]) },
    { match: /SELECT gh\.game_type_id, COUNT\(\*\) AS games_played/, result: ok.select([{ game_type_id: 1, games_played: 3, total_score: 100, best_score: 50, avg_score: 33.3, total_correct: 20, total_questions: 30 }]) },
    { match: /^SELECT id, name, category, points_multiplier FROM game_types WHERE id = \? AND is_active = 1$/, result: function(sql, params) {
      return ok.select(params[0] === 4 ? [{ id: 4, name: 'quiz_battle', category: 'mixed', points_multiplier: 1.5 }] : []);
    } },
    { match: /^SELECT name, category FROM game_types WHERE id = \?$/, result: ok.select([{ name: 'quiz_battle', category: 'mixed' }]) },
    { match: /WHERE level IN \(\?,\?\) ORDER BY RANDOM\(\)/, result: ok.select([
      { id: 1, word: 'apple', translation: '苹果', definition: 'd1', phonetic: '/w/', part_of_speech: 'n.', level: 'A2' },
      { id: 2, word: 'bee', translation: '蜜蜂', definition: 'd2', phonetic: '/b/', part_of_speech: 'n.', level: 'B1' }
    ]) },
    { match: /ORDER BY RANDOM\(\) LIMIT \?/, result: ok.select([{ id: 1, word: 'apple', translation: '苹果', definition: 'd1', phonetic: '/w/', part_of_speech: 'n.', level: 'A2' }]) },
    { match: /INSERT INTO game_sessions/, result: ok.insert(31) },
    { match: /INSERT INTO game_session_questions/, result: ok.update(1) },
    { match: /INSERT INTO game_session_answers/, result: ok.insert(500) },
    { match: /SELECT gs\.\*, gt\.name AS game_name/, result: ok.select([
      { id: 31, user_id: 1, game_type_id: 4, difficulty: 3, question_count: 2, mode: 'normal', status: 'in_progress', points_multiplier: 1.5, game_name: 'quiz_battle' }
    ]) },
    { match: /SELECT id, question_order, question_data, correct_answer, points FROM game_session_questions/, result: ok.select([
      { id: 101, question_order: 1, question_data: '{}', correct_answer: '苹果', points: 10 },
      { id: 102, question_order: 2, question_data: '{}', correct_answer: 'bee', points: 10 }
    ]) },
    { match: /UPDATE game_sessions SET status = 'completed'/, result: function(sql, params) { return ok.update(submitUpdChanges); } },
    // 守卫前置后的判分回填 UPDATE（无条件、按会话 id）
    { match: /UPDATE game_sessions SET score = /, result: ok.update(1) },
    // 补偿：history 落库失败后的会话回退（completed→in_progress）
    { match: /UPDATE game_sessions SET status = 'in_progress'/, result: ok.update(1) },
    { match: /INSERT INTO game_history/, result: ok.insert(900) },
    { match: /UPDATE game_types SET play_count/, result: ok.update(1) },
    { match: /UPDATE user_profiles SET xp = COALESCE/, result: ok.update(1) },
    { match: /INSERT INTO learning_activities/, result: ok.insert(3) },
    { match: /^SELECT COUNT\(\*\) AS cnt FROM game_history WHERE user_id = \?$/, result: ok.select([{ cnt: 1 }]) },
    { match: /INSERT OR IGNORE INTO user_achievements/, result: ok.insert(11) },
    { match: /FROM game_history gh LEFT JOIN game_types gt ON gt\.id = gh\.game_type_id/, result: ok.select([{ id: 900, game_type_id: 4, score: 90, played_at: '2026-11-06 08:00:00', game_name: 'quiz_battle', game_icon: 'i' }]) },
    { match: /SELECT COUNT\(\*\) AS total FROM game_history gh/, result: ok.select([{ total: 7 }]) },
    { match: /GROUP BY u\.id/, result: ok.select([
      { id: 2, username: 'bob', nickname: 'Bobby', avatar_emoji: 'x', level: 3, anonymous_leaderboard: 0, games_played: 4, total_score: 220, best_score: 80, avg_score: 55, avg_accuracy: 77.8 },
      { id: 3, username: 'anon1', nickname: 'N', avatar_emoji: null, level: 2, anonymous_leaderboard: 1, games_played: 2, total_score: 180, best_score: 100, avg_score: 90, avg_accuracy: 60 }
    ]) },
    { match: /SELECT COUNT\(\*\) AS total_games/, result: ok.select([{ total_games: 5, total_score: 300, best_score: 90, avg_score: 60, avg_accuracy: 80, total_correct: 30, total_questions: 50, total_time: 600 }]) },
    { match: /ROUND\(AVG\(gh\.accuracy\)\) AS avg_accuracy/, result: ok.select([{ name: 'quiz_battle', icon: 'i', category: 'mixed', games_played: 5, avg_score: 60, best_score: 90, avg_accuracy: 80 }]) },
    { match: /GROUP BY difficulty ORDER BY difficulty/, result: ok.select([{ difficulty: '3', games: 5, avg_score: 60, avg_accuracy: 80 }]) },
    { match: /ORDER BY gh\.played_at DESC LIMIT 10/, result: ok.select([{ id: 900, game_type_id: 4, score: 90, accuracy: 80, difficulty: '3', mode: 'normal', played_at: '2026-11-06 08:00:00', game_name: 'quiz_battle', game_icon: 'i' }]) },
    { match: /played_at >= datetime\('now', '-7 days'\)/, result: ok.select([{ cnt: 2 }]) },
    /* streak 单查（北京日界重构）：返回 1 条"现在"的 played_at（其北京日恒等于今天）→ currentStreak=1 */
    { match: /SELECT played_at FROM game_history WHERE user_id = \? AND played_at >= \?/, result: function() {
      return ok.select([{ played_at: new Date().toISOString().slice(0, 19).replace('T', ' ') }]);
    } },
    { match: /COALESCE\(SUM\(score\), 0\) AS total_game_score/, result: ok.select([{ total_game_score: 300 }]) }
  ];
  if (extra) { routes = extra.concat(routes); }
  return makeEnv(routes);
}

var submitUpdChanges = 1;

describe('GET /api/games/types', function() {
  test('happy：类型列表 + userStats 挂载', async function() {
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/types', await authedRequest('GET', '/api/games/types'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.gameTypes).toHaveLength(2);
    expect(body.gameTypes[0].name).toBe('matching');
    expect(body.gameTypes[0].userStats).toEqual({ game_type_id: 1, games_played: 3, total_score: 100, best_score: 50, avg_score: 33.3, total_correct: 20, total_questions: 30 });
  });

  test('无认证 → 401', async function() {
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/types', { method: 'GET', headers: {} }, env.env);
    expect(res.status).toBe(401);
  });
});

describe('POST /api/games/start', function() {
  test('happy：201 + 会话落库 + 批量题目 INSERT（chunked）+ correctAnswer 剥离', async function() {
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/start', await authedRequest('POST', '/api/games/start', { gameTypeId: 4, difficulty: 3, questionCount: 2, mode: 'normal' }), env.env);
    expect(res.status).toBe(201);
    var body = await res.json();
    expect(body.message).toBe('游戏已开始');
    expect(body.sessionId).toBe(31);
    expect(body.gameType).toBe('quiz_battle');
    expect(body.difficulty).toBe(3);
    expect(body.mode).toBe('normal');
    expect(body.questionCount).toBe(2);
    expect(body.timeLimit).toBe(null);
    expect(body.questions).toHaveLength(2);
    // 审计 🟠-6：correctAnswer 不下发
    body.questions.forEach(function(q) { expect(q).not.toHaveProperty('correctAnswer'); });
    expect(body.questions[0]).toMatchObject({ type: 'quiz', word: 'apple', points: 10 });

    var sessionIns = env.binding.calls.filter(function(x) { return /INSERT INTO game_sessions/.test(x.sql); })[0];
    expect(sessionIns.sql).toContain("'in_progress'");
    expect(sessionIns.sql).toContain("datetime('now')");
    expect(sessionIns.params).toEqual([1, 4, 3, 2, 'normal']);

    // 批量题目 INSERT：多行 VALUES，参数 = 题数 × 5（session_id/order/data/answer/points）
    var qIns = env.binding.calls.filter(function(x) { return /INSERT INTO game_session_questions/.test(x.sql); });
    expect(qIns).toHaveLength(1);
    expect(qIns[0].sql).toContain('INSERT INTO game_session_questions (session_id,question_order,question_data,correct_answer,points) VALUES (?,?,?,?,?),(?,?,?,?,?)');
    expect(qIns[0].params).toEqual([31, 1, expect.any(String), '苹果', 10, 31, 2, expect.any(String), '蜜蜂', 10]);
    // question_data 列存 JSON 文本且含 correctAnswer（服务端判分留存）
    expect(JSON.parse(qIns[0].params[2]).correctAnswer).toBe('苹果');
  });

  test('timed 模式：timeLimit = 题数 × 15', async function() {
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/start', await authedRequest('POST', '/api/games/start', { gameTypeId: 4, questionCount: 2, mode: 'timed' }), env.env);
    expect((await res.json()).timeLimit).toBe(30);
  });

  test('参数校验：400 逐字文案', async function() {
    var env = gamesEnv();
    var cases = [
      [{}, '请选择游戏类型'],
      [{ gameTypeId: 4, difficulty: 9 }, '难度必须在 1-5 之间'],
      [{ gameTypeId: 4, questionCount: 99 }, '题目数量必须在 1-50 之间'],
      [{ gameTypeId: 4, mode: 'hack' }, '无效的游戏模式']
    ];
    for (var i = 0; i < cases.length; i++) {
      var res = await buildApp().request('/api/games/start', await authedRequest('POST', '/api/games/start', cases[i][0]), env.env);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe(cases[i][1]);
    }
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO game_sessions/.test(x.sql); })).toHaveLength(0);
  });

  test('游戏类型不存在 → 404', async function() {
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/start', await authedRequest('POST', '/api/games/start', { gameTypeId: 999 }), env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('游戏类型不存在');
  });

  test('词库为空 → 500 无法生成题目', async function() {
    var env = gamesEnv([
      { match: /WHERE level IN \(\?,\?\) ORDER BY RANDOM\(\)/, result: ok.select([]) },
      { match: /ORDER BY RANDOM\(\) LIMIT \?/, result: ok.select([]) }
    ]);
    var res = await buildApp().request('/api/games/start', await authedRequest('POST', '/api/games/start', { gameTypeId: 4 }), env.env);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('无法生成题目，请稍后重试');
  });
});

describe('POST /api/games/submit', function() {
  function submitBody() {
    return { sessionId: 31, answers: [{ selectedAnswer: ' 苹果 ' }, { selectedAnswer: 'BEE' }], timeSpent: 120 };
  }

  test('happy：判分/加成/XP 走 XpService/成就 INSERT OR IGNORE', async function() {
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/submit', await authedRequest('POST', '/api/games/submit', submitBody()), env.env);
    expect(res.status).toBe(201);
    var body = await res.json();
    // 两题全对：totalPoints 20，earned 20，multiplier 1.5 → 30 分，accuracy 100
    // xpEarned = round(30/5) + 15 = 21
    expect(body).toMatchObject({
      message: '游戏结果已保存',
      sessionId: 31,
      score: 30,
      xpEarned: 21,
      earnedPoints: 20,
      accuracy: 100,
      correctAnswers: 2,
      totalQuestions: 2
    });
    expect(body.results).toHaveLength(2);
    expect(body.results[0]).toMatchObject({ questionOrder: 1, isCorrect: true, correctAnswer: '苹果', points: 10 });

    // 逐题答案落表（大小写/空白归一后判对）
    var ansIns = env.binding.calls.filter(function(x) { return /INSERT INTO game_session_answers/.test(x.sql); });
    expect(ansIns).toHaveLength(2);
    expect(ansIns[0].params).toEqual([31, 101, ' 苹果 ', 1]);
    expect(ansIns[0].sql).toContain("datetime('now')");

    // 状态守卫 UPDATE（审计 🟠-4 二道防线；P2 修复后前置到明细写入之前，仅占位状态）
    var upd = env.binding.calls.filter(function(x) { return /UPDATE game_sessions SET status = 'completed'/.test(x.sql); })[0];
    expect(upd.sql).toContain("SET status = 'completed', completed_at = datetime('now')");
    expect(upd.sql).toContain("AND status = 'in_progress'");
    expect(upd.params).toEqual([31]);
    // 守卫在答题明细之前（并发语义：输者不写明细）
    var firstGuard = env.binding.calls.findIndex(function(x) { return /UPDATE game_sessions SET status = 'completed'/.test(x.sql); });
    var firstAnswer = env.binding.calls.findIndex(function(x) { return /INSERT INTO game_session_answers/.test(x.sql); });
    expect(firstGuard).toBeGreaterThanOrEqual(0);
    expect(firstAnswer).toBeGreaterThan(firstGuard);
    // 判分结果回填（无条件、按会话 id）
    var backfill = env.binding.calls.filter(function(x) { return /UPDATE game_sessions SET score = /.test(x.sql); })[0];
    expect(backfill.params).toEqual([30, 2, 2, 100, 120, 31]);

    // XP 统一走 XpService：COALESCE 形态 + [21, 21, userId]
    var xp = env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp = COALESCE\(xp, 0\) \+ \?/.test(x.sql); })[0];
    expect(xp).toBeDefined();
    expect(xp.params).toEqual([21, 21, 1]);

    // 成就：首局 → first_game（INSERT OR IGNORE ... SELECT 方言）
    expect(env.binding.calls.filter(function(x) { return /INSERT OR IGNORE INTO user_achievements.*first_game/.test(x.sql); })).toHaveLength(1);
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO game_history/.test(x.sql); })).toHaveLength(1);
    expect(env.binding.calls.filter(function(x) { return /UPDATE game_types SET play_count/.test(x.sql); })).toHaveLength(1);
  });

  test('会话不存在/已结束 → 404', async function() {
    var env = gamesEnv([{ match: /SELECT gs\.\*, gt\.name AS game_name/, result: ok.select([]) }]);
    var res = await buildApp().request('/api/games/submit', await authedRequest('POST', '/api/games/submit', submitBody()), env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('游戏会话不存在或已结束');
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO game_session_answers/.test(x.sql); })).toHaveLength(0);
  });

  test('重复提交（守卫 UPDATE 0 行）→ 409', async function() {
    submitUpdChanges = 0;
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/submit', await authedRequest('POST', '/api/games/submit', submitBody()), env.env);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('游戏会话状态已变更，请勿重复提交');
    // 并发语义（P2 修复）：守卫前置，输者在答题明细前即被拦下，也不写 history / 发 XP
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO game_session_answers/.test(x.sql); })).toHaveLength(0);
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO game_history/.test(x.sql); })).toHaveLength(0);
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp = COALESCE/.test(x.sql); })).toHaveLength(0);
    submitUpdChanges = 1;
  });

  test('守卫成功但 game_history 落库失败 → 500 + 会话回退（completed→in_progress 补偿）', async function() {
    var env = gamesEnv();
    // 拦截 history INSERT 让其 reject（mockBinding 路由恒 resolve，这里包一层 prepare）
    var origPrepare = env.binding.prepare.bind(env.binding);
    env.binding.prepare = function(sql) {
      var stmt = origPrepare(sql);
      if (/INSERT INTO game_history/.test(sql)) {
        return { bind: function() { return { run: function() { return Promise.reject(new Error('history down')); } }; } };
      }
      return stmt;
    };

    var res = await buildApp().request('/api/games/submit', await authedRequest('POST', '/api/games/submit', submitBody()), env.env);
    expect(res.status).toBe(500);

    // 补偿 UPDATE：completed→in_progress（保留会话重试口子），且不发 XP
    var restore = env.binding.calls.filter(function(x) { return /UPDATE game_sessions SET status = 'in_progress'/.test(x.sql); });
    expect(restore).toHaveLength(1);
    expect(restore[0].sql).toContain("WHERE id = ? AND status = 'completed'");
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp = COALESCE/.test(x.sql); })).toHaveLength(0);
  });

  test('参数校验：sessionId/answers/上限 400 逐字文案', async function() {
    var env = gamesEnv();
    var r1 = await buildApp().request('/api/games/submit', await authedRequest('POST', '/api/games/submit', { answers: [] }), env.env);
    expect(r1.status).toBe(400);
    expect((await r1.json()).error).toBe('无效的游戏会话 ID');

    var r2 = await buildApp().request('/api/games/submit', await authedRequest('POST', '/api/games/submit', { sessionId: 31 }), env.env);
    expect(r2.status).toBe(400);
    expect((await r2.json()).error).toBe('请提供答案');

    var answers = [];
    for (var i = 0; i < 51; i++) { answers.push({ selectedAnswer: 'x' }); }
    var r3 = await buildApp().request('/api/games/submit', await authedRequest('POST', '/api/games/submit', { sessionId: 31, answers: answers }), env.env);
    expect(r3.status).toBe(400);
    expect((await r3.json()).error).toBe('答案数量超过上限（50 条）');
  });

  test('满分通关 → perfect_game 成就解锁', async function() {
    var env = gamesEnv();
    await buildApp().request('/api/games/submit', await authedRequest('POST', '/api/games/submit', submitBody()), env.env);
    // accuracy 100 + score > 0 → perfect_game
    expect(env.binding.calls.filter(function(x) { return /INSERT OR IGNORE INTO user_achievements.*perfect_game/.test(x.sql); })).toHaveLength(1);
  });
});

describe('GET /api/games/history', function() {
  test('happy：分页形态 + LIMIT/OFFSET 数字绑定', async function() {
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/history?page=2&limit=5', await authedRequest('GET', '/api/games/history'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.pagination).toEqual({ page: 2, limit: 5, total: 7, totalPages: 2 });
    expect(body.history).toHaveLength(1);
    var list = env.binding.calls.filter(function(x) { return /FROM game_history gh LEFT JOIN game_types gt/.test(x.sql); })[0];
    expect(list.sql).toContain('ORDER BY gh.played_at DESC LIMIT ? OFFSET ?');
    expect(list.params).toEqual([1, 5, 5]); // userId + limit + offset（数字绑定）
  });

  test('gameTypeId 过滤参数传递', async function() {
    var env = gamesEnv();
    await buildApp().request('/api/games/history?gameTypeId=4', await authedRequest('GET', '/api/games/history'), env.env);
    var list = env.binding.calls.filter(function(x) { return /FROM game_history gh LEFT JOIN game_types gt/.test(x.sql); })[0];
    expect(list.sql).toContain('AND gh.game_type_id = ?');
    expect(list.params[0]).toBe(1);
    expect(list.params[1]).toBe(4);
  });
});

describe('GET /api/games/leaderboard', function() {
  test('happy：匿名脱敏 + rank/currentUser 标注 + period 透传', async function() {
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/leaderboard?period=all', await authedRequest('GET', '/api/games/leaderboard'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.period).toBe('all');
    expect(body.totalEntries).toBe(2);
    expect(body.leaderboard[0]).toEqual({
      rank: 1, userId: 2, username: 'bob', nickname: 'Bobby', avatarEmoji: 'x', level: 3,
      gamesPlayed: 4, totalScore: 220, bestScore: 80, avgScore: 55, avgAccuracy: 77.8, isCurrentUser: false
    });
    // 匿名行脱敏
    expect(body.leaderboard[1].username).toBe('匿名用户');
    expect(body.leaderboard[1].userId).toBe(null);
    expect(body.leaderboard[1].nickname).toBe(null);
  });

  test('weekly：datetime 方言过滤', async function() {
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/leaderboard?period=weekly', await authedRequest('GET', '/api/games/leaderboard'), env.env);
    expect(res.status).toBe(200);
    expect(env.binding.calls.filter(function(x) { return /played_at >= datetime\('now', '-7 days'\)/.test(x.sql); })).toHaveLength(1);
  });
});

describe('GET /api/games/stats', function() {
  test('happy：全键形态 + date()/datetime 方言 + 连续天数计算', async function() {
    var env = gamesEnv();
    var res = await buildApp().request('/api/games/stats', await authedRequest('GET', '/api/games/stats'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body).toMatchObject({
      totalGames: 5, totalScore: 300, bestScore: 90, averageScore: 60, averageAccuracy: 80,
      totalCorrect: 30, totalQuestions: 50, totalTimeSpent: 600,
      weeklyGamesPlayed: 2, currentStreak: 1, xpFromGames: 60
    });
    expect(body.byGameType).toHaveLength(1);
    expect(body.recentGames).toHaveLength(1);
    expect(env.binding.calls.filter(function(x) { return /played_at >= datetime\('now', '-7 days'\)/.test(x.sql); })).toHaveLength(1);
    // 连续天数已重构为单查窗口（N+1 消除）：一条窗口查询 + JS 北京日界计数
    expect(env.binding.calls.filter(function(x) { return /SELECT played_at FROM game_history WHERE user_id = \? AND played_at >= \?/.test(x.sql); })).toHaveLength(1);
    expect(env.binding.calls.filter(function(x) { return /date\(played_at\) = \?/.test(x.sql); })).toHaveLength(0);
  });
});
