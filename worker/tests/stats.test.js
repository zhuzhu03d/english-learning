'use strict';

/* worker/tests/stats.test.js — /api/stats 移植测试（Wave2-泳道⑤）
 *
 * 覆盖：
 *  - GET /daily：默认 30 天、>365 钳 365、缺日补零、accuracy 精度
 *    round(correct/questions*10000)/100、聚合 Number 强转、date >= 截止日绑参
 *    （DATE_SUB(CURDATE(), INTERVAL ? DAY) 的 JS 等价）、无 NOW()/DATE_SUB 残留
 *  - GET /summary：全键形态、bestStreak 连续天计算（断档归 1）、
 *    avgAccuracy、零数据全零、SUM/COUNT Number 强转（旧栈 mysql2 字符串教训）
 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var statsRoutes = require('../src/routes/stats');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

var SESSION_ROUTES = [
  { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
  { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) }
];

function mockRoutes(opts) {
  opts = opts || {};
  return SESSION_ROUTES.concat([
    { match: /SELECT date, xp_earned, questions, correct, words_learned FROM daily_xp_records/, result: ok.select(opts.dailyRows || []) },
    { match: /SUM\(xp_earned\)/, result: ok.select([opts.totalXp || { total_xp: 0, study_days: 0 }]) },
    { match: /SUM\(questions\)/, result: ok.select([opts.totalQuestions || { total_questions: 0, total_correct: 0 }]) },
    { match: /SUM\(words_learned\)/, result: ok.select([opts.totalWords || { total_words: 0 }]) },
    { match: /SELECT date FROM daily_xp_records/, result: ok.select(opts.streakDates || []) }
  ]);
}

function buildApp(routes) {
  var made = makeEnv(routes);
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', made.db);
    await next();
  });
  app.route('/api/stats', statsRoutes);
  app.onError(function(err, c) {
    console.error('[test:stats]', c.req.method, c.req.path, err && err.stack || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return { app: app, env: made.env, binding: made.binding };
}

function authedRequest(method, path) {
  return signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600).then(function(token) {
    return { method: method, headers: { Authorization: 'Bearer ' + token } };
  });
}

function dataCalls(binding) {
  return binding.calls.filter(function(x) { return !/user_sessions/.test(x.sql); });
}

function daysAgo(n) {
  // 与实现同源：北京日界（stats.js 用 todayBeijing/addDays 生成日期序列，
  // mock 行日期必须同一口径，否则北京次日 0 点后错位一天）
  var { todayBeijing, addDays } = require('../src/utils/sqlite-date');
  return addDays(todayBeijing(), -n);
}

describe('GET /api/stats/daily', function() {
  test('默认 30 天：命中行映射 + 缺日补零 + accuracy 精度', async function() {
    var env = buildApp(mockRoutes({
      dailyRows: [
        { date: daysAgo(1), xp_earned: 50, questions: 3, correct: 1, words_learned: 4 }, // accuracy 33.33
        { date: daysAgo(2), xp_earned: 20, questions: 4, correct: 4, words_learned: 2 }  // accuracy 100
      ]
    }));
    var res = await env.app.request('/api/stats/daily', await authedRequest('GET', '/api/stats/daily'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.dailyStats).toHaveLength(30);

    // 按日期升序（填充循环 offset 从大到小）
    expect(body.dailyStats[27]).toEqual({ date: daysAgo(2), xpEarned: 20, questions: 4, correct: 4, accuracy: 100, wordsLearned: 2 });
    expect(body.dailyStats[28]).toEqual({ date: daysAgo(1), xpEarned: 50, questions: 3, correct: 1, accuracy: 33.33, wordsLearned: 4 });
    // 今天缺记录 → 全零
    expect(body.dailyStats[29]).toEqual({ date: daysAgo(0), xpEarned: 0, questions: 0, correct: 0, accuracy: 0, wordsLearned: 0 });

    var q = dataCalls(env.binding).filter(function(x) { return /SELECT date, xp_earned/.test(x.sql); })[0];
    expect(q.sql).toContain('WHERE user_id = ? AND date >= ?');
    expect(q.sql).toContain('ORDER BY date ASC');
    expect(q.sql).not.toMatch(/NOW\(\)|DATE_SUB|CURDATE/);
    // 旧栈 DATE_SUB(CURDATE(), INTERVAL 30 DAY) → 今天-30 天；填充循环展示 29..0
    expect(q.params).toEqual([1, daysAgo(30)]);
  });

  test('days 钳制：>365 取 365；非法回落 30；负数防御归 0（旧栈负值可挂死循环）', async function() {
    var env1 = buildApp(mockRoutes({}));
    var res1 = await env1.app.request('/api/stats/daily?days=500', await authedRequest('GET', '/api/stats/daily'), env1.env);
    expect((await res1.json()).dailyStats).toHaveLength(365);
    var q1 = dataCalls(env1.binding).filter(function(x) { return /SELECT date, xp_earned/.test(x.sql); })[0];
    expect(q1.params).toEqual([1, daysAgo(365)]);

    var env2 = buildApp(mockRoutes({}));
    var res2 = await env2.app.request('/api/stats/daily?days=abc', await authedRequest('GET', '/api/stats/daily'), env2.env);
    expect((await res2.json()).dailyStats).toHaveLength(30);

    var env3 = buildApp(mockRoutes({}));
    var res3 = await env3.app.request('/api/stats/daily?days=-999999', await authedRequest('GET', '/api/stats/daily'), env3.env);
    expect((await res3.json()).dailyStats).toEqual([]);
  });

  test('聚合 Number 强转：mock 返回字符串 SUM 也不污染响应', async function() {
    var env = buildApp(mockRoutes({
      dailyRows: [{ date: daysAgo(0), xp_earned: '10', questions: '2', correct: '1', words_learned: '3' }]
    }));
    var res = await env.app.request('/api/stats/daily', await authedRequest('GET', '/api/stats/daily'), env.env);
    var day = (await res.json()).dailyStats[29];
    expect(day).toEqual({ date: daysAgo(0), xpEarned: 10, questions: 2, correct: 1, accuracy: 50, wordsLearned: 3 });
    expect(typeof day.xpEarned).toBe('number');
  });
});

describe('GET /api/stats/summary', function() {
  test('全键形态 + bestStreak 连续天计算（断档归 1）', async function() {
    var env = buildApp(mockRoutes({
      totalXp: { total_xp: 300, study_days: 4 },
      totalQuestions: { total_questions: 50, total_correct: 40 },
      totalWords: { total_words: 25 },
      // 动态生成（跨日稳定）：4/3/2 天前连续 3 天 + 今天断档（隔 2 天）→ bestStreak 3
      streakDates: (function() {
        var { todayBeijing, addDays } = require('../src/utils/sqlite-date');
        return [
          { date: addDays(todayBeijing(), -4) },
          { date: addDays(todayBeijing(), -3) },
          { date: addDays(todayBeijing(), -2) },
          { date: todayBeijing() }
        ];
      })()
    }));
    var res = await env.app.request('/api/stats/summary', await authedRequest('GET', '/api/stats/summary'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      totalXP: 300,
      totalStudyDays: 4,
      totalQuestions: 50,
      totalCorrect: 40,
      avgAccuracy: 80,
      totalWordsLearned: 25,
      bestStreak: 3
    });

    var calls = dataCalls(env.binding);
    // 4 条统计 SQL：total_xp / total_questions / total_words / streak 日期序列
    expect(calls.filter(function(x) { return /SUM\(xp_earned\)/.test(x.sql); })).toHaveLength(1);
    expect(calls.filter(function(x) { return /SUM\(questions\)/.test(x.sql); })).toHaveLength(1);
    expect(calls.filter(function(x) { return /SUM\(words_learned\)/.test(x.sql); })).toHaveLength(1);
    var streakQ = calls.filter(function(x) { return /SELECT date FROM daily_xp_records/.test(x.sql); })[0];
    expect(streakQ.sql).toContain('xp_earned > 0');
    expect(streakQ.sql).toContain('ORDER BY date ASC');
  });

  test('avgAccuracy 精度：7/9 → 77.78', async function() {
    var env = buildApp(mockRoutes({
      totalXp: { total_xp: 20, study_days: 1 },
      totalQuestions: { total_questions: 9, total_correct: 7 }
    }));
    var res = await env.app.request('/api/stats/summary', await authedRequest('GET', '/api/stats/summary'), env.env);
    expect((await res.json()).avgAccuracy).toBe(77.78);
  });

  test('零数据：全零 + bestStreak 0（COALESCE 兜底）', async function() {
    var env = buildApp(mockRoutes({}));
    var res = await env.app.request('/api/stats/summary', await authedRequest('GET', '/api/stats/summary'), env.env);
    expect(await res.json()).toEqual({
      totalXP: 0, totalStudyDays: 0, totalQuestions: 0,
      totalCorrect: 0, avgAccuracy: 0, totalWordsLearned: 0, bestStreak: 0
    });
  });

  test('聚合 Number 强转：字符串 SUM/COUNT 强转数字（旧栈 mysql2 教训）', async function() {
    var env = buildApp(mockRoutes({
      totalXp: { total_xp: '300', study_days: '4' },
      totalQuestions: { total_questions: '50', total_correct: '40' },
      totalWords: { total_words: '25' }
    }));
    var res = await env.app.request('/api/stats/summary', await authedRequest('GET', '/api/stats/summary'), env.env);
    var body = await res.json();
    expect(body.totalXP).toBe(300);
    expect(body.totalStudyDays).toBe(4);
    expect(body.totalQuestions).toBe(50);
    expect(typeof body.totalQuestions).toBe('number');
    expect(body.avgAccuracy).toBe(80);
  });
});
