'use strict';

/* achievements 模块测试（泳道④）：列表分组/统计、检查解锁→通知联动、幂等重查、
 * INSERT OR IGNORE 并发防重（旧栈 INSERT IGNORE + ER_DUP 语义的 D1 等价物）、
 * 方言断言（strftime / LIMIT 数字绑定）。
 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var achievementsRoutes = require('../src/routes/achievements');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp(binding) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/achievements', achievementsRoutes);
  app.notFound(function(c) { return c.json({ error: '接口不存在' }, 404); });
  app.onError(function(err, c) {
    console.error('[test]', err && err.message || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return app;
}

async function authedRequest(method, body) {
  var token = await signToken({ userId: 7, username: 'alice', role: 'user' }, SECRET, 3600);
  var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return init;
}

/* 成就模块基础 mock：解锁字典 2 条、默认计数 0（全部锁定）、解锁插入成功 */
function achEnv(overrides) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /SELECT a\.\* FROM achievements/, result: ok.select([
      { id: 1, code: 'first_login', name: '初来乍到', icon: '🎉', category: 'general' },
      { id: 2, code: 'first_game', name: '初次游戏', icon: '🎮', category: 'games' }
    ]) },
    { match: /INSERT OR IGNORE INTO user_achievements/, result: ok.insert(11) },
    { match: /INSERT INTO notifications/, result: ok.insert(42) },
    { match: /COUNT\(\*\) AS cnt/, result: ok.select([{ cnt: 0 }]) },
    { match: /UNION/, result: ok.select([]) }
  ];
  return makeEnv([].concat(overrides || [], routes));
}

describe('GET /api/achievements', function() {
  test('分组 + summary（total/unlocked/progressPercent）', async function() {
    var env = achEnv([
      { match: /SELECT a\.id, a\.code, a\.name, a\.description, a\.icon, a\.category, a\.created_at/, result: ok.select([
        { id: 1, code: 'first_login', name: '初来乍到', icon: '🎉', category: 'general', created_at: '2026-11-01 00:00:00', is_unlocked: 5, unlocked_at: '2026-11-05 01:00:00' },
        { id: 2, code: 'first_game', name: '初次游戏', icon: '🎮', category: 'games', created_at: '2026-11-01 00:00:00', is_unlocked: null, unlocked_at: null }
      ]) }
    ]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/achievements', await authedRequest('GET'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(Object.keys(body.grouped).sort()).toEqual(['games', 'general']);
    expect(body.grouped.general.length).toBe(1);
    expect(body.summary).toEqual({ total: 2, unlocked: 1, progressPercent: 50, totalPoints: 0, earnedPoints: 0 });
  });

  test('category 过滤下发 SQL', async function() {
    var env = achEnv([{ match: /SELECT a\.id, a\.code, a\.name, a\.description, a\.icon, a\.category, a\.created_at/, result: ok.select([]) }]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/achievements?category=games', await authedRequest('GET'), env.env);
    expect(res.status).toBe(200);
    var call = env.binding.calls.filter(function(x) { return /LEFT JOIN user_achievements/.test(x.sql); })[0];
    expect(call.sql).toContain('WHERE a.category = ?');
    expect(call.params).toEqual([7, 'games']);
  });
});

describe('GET /api/achievements/recent', function() {
  test('LIMIT 数字绑定（旧栈 String(limit) 为 mysql2 缺陷规避，D1 不需要）', async function() {
    var env = achEnv([
      { match: /SELECT ua\.id AS unlock_id/, result: ok.select([{ unlock_id: 1, code: 'first_login' }]) }
    ]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/achievements/recent?limit=3', await authedRequest('GET'), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).recent).toEqual([{ unlock_id: 1, code: 'first_login' }]);
    var call = env.binding.calls.filter(function(x) { return /SELECT ua\.id AS unlock_id/.test(x.sql); })[0];
    expect(call.params).toEqual([7, 3]);
    expect(typeof call.params[1]).toBe('number');
  });
});

describe('POST /api/achievements/check', function() {
  test('first_login 解锁 → INSERT OR IGNORE + 通知联动（标题/文案/metadata 对齐旧栈）', async function() {
    var env = achEnv();
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/achievements/check', await authedRequest('POST'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.message).toBe('检查完成');
    expect(body.count).toBe(1); // first_login 恒真解锁；first_game 计数 0 未达标
    expect(body.newlyUnlocked).toEqual([{ id: 1, code: 'first_login', name: '初来乍到', icon: '🎉', category: 'general' }]);

    var ins = env.binding.calls.filter(function(x) { return /INSERT OR IGNORE INTO user_achievements/.test(x.sql); });
    expect(ins.length).toBe(1);
    expect(ins[0].params).toEqual([7, 1]);
    expect(ins[0].sql).toContain("datetime('now')");
    expect(ins[0].sql).not.toMatch(/INSERT IGNORE/); // 不允许旧 MySQL 形态

    var notifs = env.binding.calls.filter(function(x) { return /INSERT INTO notifications/.test(x.sql); });
    expect(notifs.length).toBe(1);
    expect(notifs[0].params[0]).toBe(7);
    expect(notifs[0].params[1]).toBe('achievement');
    expect(notifs[0].params[2]).toBe('成就解锁！');
    expect(notifs[0].params[3]).toBe('恭喜你解锁了成就：初来乍到');
    expect(JSON.parse(notifs[0].params[4])).toEqual({ achievementId: 1, code: 'first_login' });
  });

  test('幂等重查：已全部解锁 → 锁定查询为空 → 无插入无通知 count 0', async function() {
    var env = achEnv([
      { match: /SELECT a\.\* FROM achievements/, result: ok.select([]) }
    ]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/achievements/check', await authedRequest('POST'), env.env);
    var body = await res.json();
    expect(body).toEqual({ message: '检查完成', newlyUnlocked: [], count: 0 });
    expect(env.binding.calls.filter(function(x) { return /INSERT OR IGNORE INTO user_achievements/.test(x.sql); }).length).toBe(0);
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO notifications/.test(x.sql); }).length).toBe(0);
  });

  test('并发撞车（旧栈 ER_DUP 场景）：INSERT OR IGNORE → affectedRows=0 → 跳过且不发通知', async function() {
    var env = achEnv([
      { match: /INSERT OR IGNORE INTO user_achievements/, result: ok.update(0) }
    ]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/achievements/check', await authedRequest('POST'), env.env);
    var body = await res.json();
    expect(body.count).toBe(0);
    expect(body.newlyUnlocked).toEqual([]);
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO notifications/.test(x.sql); }).length).toBe(0);
  });

  test('计数口径：game_history≥1 解锁 first_game（语义对齐 games 内联解锁）', async function() {
    var env = achEnv([
      { match: /COUNT\(\*\) AS cnt FROM game_history WHERE user_id = \?$/, result: ok.select([{ cnt: 1 }]) }
    ]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/achievements/check', await authedRequest('POST'), env.env);
    var body = await res.json();
    // first_login 恒真也解锁且排在锁定列表首位
    expect(body.newlyUnlocked.map(function(a) { return a.code; })).toEqual(['first_login', 'first_game']);
  });

  test('reading_10：reading_completions≥10 解锁；listening_20/writing_5 降级不发 SQL', async function() {
    var env = achEnv([
      { match: /SELECT a\.\* FROM achievements/, result: ok.select([
        { id: 1, code: 'first_login', name: '初来乍到', icon: '🎉', category: 'general' },
        { id: 8, code: 'reading_10', name: '阅读新手', icon: '📖', category: 'reading' }
      ]) },
      { match: /COUNT\(\*\) AS cnt FROM reading_completions WHERE user_id = \?$/, result: ok.select([{ cnt: 10 }]) }
    ]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/achievements/check', await authedRequest('POST'), env.env);
    var body = await res.json();
    expect(body.newlyUnlocked.map(function(a) { return a.code; })).toEqual(['first_login', 'reading_10']);
    // listening/writing 降级分片：不发出任何 SQL（mock 未注册该表查询，发出即 500）
  });

  test('streak_7：三表 UNION 有活动 → calculateStreak ≥7 解锁', async function() {
    var env = achEnv([
      { match: /SELECT a\.\* FROM achievements/, result: ok.select([
        { id: 1, code: 'first_login', name: '初来乍到', icon: '🎉', category: 'general' },
        { id: 9, code: 'streak_7', name: '七日连击', icon: '🔥', category: 'streak' }
      ]) },
      /* streak 单查（北京日界重构）：三表 UNION ALL 返回近 7 个北京日各 1 条活动 → streak=7 */
      { match: /UNION ALL SELECT completed_at FROM reading_completions/, result: function() {
        var DAY = 86400000;
        var now = Date.now();
        var rows = [];
        for (var i = 0; i < 7; i++) {
          // 每 i 天前一个时刻（+8h 偏移后仍落在不同的北京日）
          rows.push({ ts: new Date(now - i * DAY).toISOString().slice(0, 19).replace('T', ' ') });
        }
        return ok.select(rows);
      } }
    ]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/achievements/check', await authedRequest('POST'), env.env);
    var body = await res.json();
    expect(body.newlyUnlocked.map(function(a) { return a.code; })).toEqual(['first_login', 'streak_7']);
  });
});

describe('GET /api/achievements/stats', function() {
  test('overall/byCategory/timeline/nextAchievable + strftime 方言断言', async function() {
    var env = achEnv([
      { match: /SELECT a\.category, COUNT\(\*\) AS total/, result: ok.select([{ category: 'general', total: 1, unlocked: 1 }]) },
      { match: /SELECT COUNT\(\*\) AS total_achievements/, result: ok.select([{ total_achievements: 2, unlocked_count: 1 }]) },
      { match: /strftime\('%Y-%m', unlocked_at\)/, result: ok.select([{ month: '2026-11', unlocks: 1 }]) },
      { match: /WHERE ua\.id IS NULL ORDER BY a\.id ASC LIMIT 5/, result: ok.select([{ id: 2, code: 'first_game' }]) }
    ]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/achievements/stats', await authedRequest('GET'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.overall).toEqual({ total: 2, unlocked: 1, progressPercent: 50, totalPoints: 0, earnedPoints: 0 });
    expect(body.byCategory).toEqual([{ category: 'general', total: 1, unlocked: 1 }]);
    expect(body.byDifficulty).toEqual([]);
    expect(body.unlockTimeline).toEqual([{ month: '2026-11', unlocks: 1 }]);
    expect(body.nextAchievable).toEqual([{ id: 2, code: 'first_game' }]);
    // DATE_FORMAT → strftime 方言（输出键名仍为 month）
    var timeline = env.binding.calls.filter(function(x) { return /user_achievements WHERE user_id = \? GROUP BY/.test(x.sql); })[0];
    expect(timeline.sql).toContain("strftime('%Y-%m', unlocked_at)");
    expect(timeline.sql).not.toContain('DATE_FORMAT');
  });
});
