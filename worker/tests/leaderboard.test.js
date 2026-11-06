'use strict';

/* worker/tests/leaderboard.test.js — /api/leaderboard 移植测试（Wave2-泳道⑤）
 *
 * 覆盖：
 *  - GET weekly/all_time 两形态：leaders 映射（匿名脱敏 userId:null/'匿名用户'/
 *    nickname:null）、myRank（榜内命中 / 榜外补算 / 匿名不补算）、isAnonymous
 *  - limit 口径：默认 50、上限 100、parseInt 失败回落 50、负数防御钳 1
 *  - 无效 type 400 '无效的排行榜类型'（零数据 SQL）
 *  - SQL 方言断言：绑参 LIMIT ?、weekly d.date >= ?、accuracy 整型除法修正
 *    （* 100.0 / SUM，无裸 / SUM(d.questions)）、无 NOW()/DATE_SUB 残留、
 *    rank 列别名避开 SQLite 关键字（rank_value）
 *  - PUT /privacy：anonymous 真值/假值/缺 body 三分支 + UPDATE SQL
 *  - 迁移 0023：不重复 ADD COLUMN anonymous_leaderboard（0021 已加）、UNIQUE/CHECK
 */

var fs = require('fs');
var path = require('path');
var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var leaderboardRoutes = require('../src/routes/leaderboard');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

/* HTTP 测试的会话前置路由（authenticateToken 校验 session 行 + 异步刷新 last_active） */
var SESSION_ROUTES = [
  { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
  { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) }
];

function leaderRow(overrides) {
  return Object.assign({
    id: 2, username: 'bob', nickname: 'Bobby', avatar_emoji: '🐱', level: 3,
    anonymous_leaderboard: 0, total_xp: 500, total_questions: 40, accuracy: 85.5
  }, overrides || {});
}

/* /api/leaderboard 的 mock 路由组 */
function lbRoutes(opts) {
  opts = opts || {};
  return SESSION_ROUTES.concat([
    { match: /SELECT anonymous_leaderboard FROM user_profiles/, result: ok.select(opts.noProfile ? [] : [{ anonymous_leaderboard: opts.anon ? 1 : 0 }]) },
    { match: /FROM users u JOIN user_profiles p/, result: ok.select(opts.leaders || []) },
    { match: /rank_value/, result: ok.select([{ rank_value: opts.rankValue === undefined ? 7 : opts.rankValue }]) },
    { match: /UPDATE user_profiles SET anonymous_leaderboard/, result: ok.update(1) }
  ]);
}

function buildApp(routes) {
  var made = makeEnv(routes);
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', made.db);
    await next();
  });
  app.route('/api/leaderboard', leaderboardRoutes);
  app.onError(function(err, c) {
    console.error('[test:leaderboard]', c.req.method, c.req.path, err && err.stack || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return { app: app, env: made.env, binding: made.binding };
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

function dataCalls(binding) {
  return binding.calls.filter(function(x) { return !/user_sessions/.test(x.sql); });
}

describe('GET /api/leaderboard', function() {
  test('weekly 默认形态：映射键名 + 榜内 myRank + 不补算名次', async function() {
    var env = buildApp(lbRoutes({
      leaders: [
        leaderRow({ id: 1, username: 'alice', nickname: null, total_xp: 600, accuracy: 90 }),
        leaderRow({ anonymous_leaderboard: 1, total_xp: 400, accuracy: null })
      ]
    }));
    var res = await env.app.request('/api/leaderboard', await authedRequest('GET', '/api/leaderboard'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();

    expect(body.type).toBe('weekly');
    expect(body.isAnonymous).toBe(false);
    expect(body.myRank).toBe(1); // 榜内命中，不跑 rank_value 补算
    expect(dataCalls(env.binding).filter(function(x) { return /rank_value/.test(x.sql); })).toHaveLength(0);
    expect(body.leaders[0]).toEqual({
      rank: 1, userId: 1, username: 'alice', nickname: null, avatarEmoji: '🐱',
      totalXP: 600, questionsDone: 40, accuracy: 90, isCurrentUser: true
    });
    // 匿名行脱敏
    expect(body.leaders[1]).toEqual({
      rank: 2, userId: null, username: '匿名用户', nickname: null, avatarEmoji: '🐱',
      totalXP: 400, questionsDone: 40, accuracy: null, isCurrentUser: false
    });
  });

  test('weekly SQL：绑参 LIMIT + d.date >= 周起始日 + 整型除法修正', async function() {
    var env = buildApp(lbRoutes({ leaders: [] }));
    var res = await env.app.request('/api/leaderboard', await authedRequest('GET', '/api/leaderboard'), env.env);
    expect(res.status).toBe(200);

    var main = dataCalls(env.binding).filter(function(x) { return /FROM users u JOIN user_profiles p/.test(x.sql); })[0];
    // 默认 limit 50 绑参（D1 原生支持 LIMIT ?）
    expect(main.params).toHaveLength(2);
    expect(main.params[1]).toBe(50);
    // 周起始日（旧栈 setDate(getDate()-getDay()) 同款计算）
    var ws = new Date();
    ws.setDate(ws.getDate() - ws.getDay());
    expect(main.params[0]).toBe(ws.toISOString().split('T')[0]);
    expect(main.sql).toContain('AND d.date >= ?');
    // 无效类型已拦截在先，SQL 无 NOW()/DATE_SUB 残留
    expect(main.sql).not.toMatch(/NOW\(\)|DATE_SUB/);
  });

  test('all_time：无日期过滤 + accuracy 整数除法修正为 * 100.0', async function() {
    var env = buildApp(lbRoutes({ leaders: [leaderRow({ id: 1 })] }));
    var res = await env.app.request('/api/leaderboard?type=all_time', await authedRequest('GET', '/api/leaderboard?type=all_time'), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).type).toBe('all_time');

    var main = dataCalls(env.binding).filter(function(x) { return /FROM users u JOIN user_profiles p/.test(x.sql); })[0];
    expect(main.sql).not.toContain('AND d.date >= ?');
    expect(main.params).toHaveLength(1);
    // SQLite 整数除法陷阱：SUM(correct)/SUM(questions) 恒 0，须 *100.0（MySQL 小数除法语义）
    expect(main.sql).toContain('COALESCE(SUM(d.correct), 0) * 100.0 / SUM(d.questions)');
    expect(main.sql).not.toMatch(/SUM\(d\.correct\), 0\) \/ SUM/);
  });

  test('榜外补算：非匿名用户按 rank_value 补真实名次（weekly 三参）', async function() {
    var env = buildApp(lbRoutes({ leaders: [leaderRow({ id: 2 })], rankValue: 7 }));
    var res = await env.app.request('/api/leaderboard', await authedRequest('GET', '/api/leaderboard'), env.env);
    var body = await res.json();
    expect(body.myRank).toBe(7);

    var rankCall = dataCalls(env.binding).filter(function(x) { return /rank_value/.test(x.sql); })[0];
    expect(rankCall.sql).toContain('COUNT(*)+1 as rank_value');
    expect(rankCall.sql).toContain('d.date >= ?');
    // 子查询 3 参：主区间、我的 user_id、我的区间
    expect(rankCall.params).toEqual([rankCall.params[0], 1, rankCall.params[0]]);
  });

  test('匿名用户榜外不补算：myRank 保持 null', async function() {
    var env = buildApp(lbRoutes({ anon: true, leaders: [leaderRow({ id: 2 })] }));
    var res = await env.app.request('/api/leaderboard', await authedRequest('GET', '/api/leaderboard'), env.env);
    var body = await res.json();
    expect(body.isAnonymous).toBe(true);
    expect(body.myRank).toBe(null);
    expect(dataCalls(env.binding).filter(function(x) { return /rank_value/.test(x.sql); })).toHaveLength(0);
  });

  test('limit 口径：>100 钳 100、非法回落 50、负数防御钳 1', async function() {
    var env1 = buildApp(lbRoutes({ leaders: [] }));
    await env1.app.request('/api/leaderboard?limit=500', await authedRequest('GET', '/api/leaderboard'), env1.env);
    var m1 = env1.binding.calls.filter(function(x) { return /FROM users u JOIN user_profiles p/.test(x.sql); })[0];
    expect(m1.params[1]).toBe(100);

    var env2 = buildApp(lbRoutes({ leaders: [] }));
    await env2.app.request('/api/leaderboard?limit=abc', await authedRequest('GET', '/api/leaderboard'), env2.env);
    var m2 = env2.binding.calls.filter(function(x) { return /FROM users u JOIN user_profiles p/.test(x.sql); })[0];
    expect(m2.params[1]).toBe(50);

    var env3 = buildApp(lbRoutes({ leaders: [] }));
    await env3.app.request('/api/leaderboard?limit=-5', await authedRequest('GET', '/api/leaderboard'), env3.env);
    var m3 = env3.binding.calls.filter(function(x) { return /FROM users u JOIN user_profiles p/.test(x.sql); })[0];
    expect(m3.params[1]).toBe(1); // SQLite LIMIT 负数 = 无上限（防泄漏），钳 1
  });

  test('无效 type：400 无效的排行榜类型，零数据 SQL', async function() {
    var env = buildApp(lbRoutes({}));
    var res = await env.app.request('/api/leaderboard?type=daily', await authedRequest('GET', '/api/leaderboard'), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('无效的排行榜类型');
    expect(dataCalls(env.binding).filter(function(x) { return /FROM users|UPDATE user_profiles/.test(x.sql); })).toHaveLength(0);
  });
});

describe('PUT /api/leaderboard/privacy', function() {
  test('开匿名：anonymous true → SQL 写 1 + 已开启匿名模式', async function() {
    var env = buildApp(lbRoutes({}));
    var res = await env.app.request('/api/leaderboard/privacy', await authedRequest('PUT', '/api/leaderboard/privacy', { anonymous: true }), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已开启匿名模式', anonymous: true });

    var upd = env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET anonymous_leaderboard/.test(x.sql); })[0];
    expect(upd.params).toEqual([1, 1]);
  });

  test('关匿名：anonymous 假值 → SQL 写 0 + 已关闭匿名模式', async function() {
    var env = buildApp(lbRoutes({}));
    var res = await env.app.request('/api/leaderboard/privacy', await authedRequest('PUT', '/api/leaderboard/privacy', { anonymous: 0 }), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已关闭匿名模式', anonymous: false });

    var upd = env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET anonymous_leaderboard/.test(x.sql); })[0];
    expect(upd.params).toEqual([0, 1]);
  });

  test('缺 body：归 {} 同 express 空载荷语义（关闭匿名）', async function() {
    var env = buildApp(lbRoutes({}));
    var token = await signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600);
    var res = await env.app.request('/api/leaderboard/privacy', {
      method: 'PUT',
      headers: { Authorization: 'Bearer ' + token }
    }, env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已关闭匿名模式', anonymous: false });
  });
});

describe('迁移 0023_leaderboard.sql', function() {
  var raw = fs.readFileSync(path.join(__dirname, '../migrations/0023_leaderboard.sql'), 'utf8');
  // 头注释里含方言映射说明（提到 ENUM/DECIMAL 等词），断言只针对非注释正文
  var sql = raw.split('\n').filter(function(l) { return l.trim().indexOf('--') !== 0; }).join('\n');

  test('不重复 anonymous_leaderboard 列（0021 已先行补列）', function() {
    expect(sql).not.toMatch(/ADD COLUMN anonymous_leaderboard/);
  });

  test('快照表 schema：UNIQUE/CHECK/AUTOINCREMENT 方言', function() {
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS leaderboard_snapshots');
    expect(sql).toMatch(/id\s+INTEGER PRIMARY KEY AUTOINCREMENT/);
    expect(sql).toMatch(/period_type\s+TEXT\s+NOT NULL CHECK \(period_type IN \('weekly', 'monthly', 'all_time'\)\)/);
    expect(sql).toContain('CONSTRAINT uk_user_period UNIQUE (user_id, period_type, period_start)');
    expect(sql).toContain('CREATE INDEX IF NOT EXISTS idx_period_xp ON leaderboard_snapshots (period_type, period_start, xp_earned DESC)');
    // MySQL 残留
    expect(sql).not.toMatch(/AUTO_INCREMENT|ENGINE=|ENUM\(|TINYINT|DECIMAL/);
  });
});
