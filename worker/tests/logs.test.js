'use strict';

/* logs 模块测试（泳道⑧）：/api/logs 当前用户操作日志分页（limit 20）。
 * 场景对齐旧栈 server/routes/logs.js 语义（响应 { logs, total, page }）。 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var logsRoutes = require('../src/routes/logs');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp(binding) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/logs', logsRoutes);
  app.notFound(function(c) { return c.json({ error: '接口不存在' }, 404); });
  app.onError(function(err, c) {
    console.error('[test]', err && err.message || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return app;
}

function logEnv() {
  return makeEnv([
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 1 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /SELECT action, detail, ip_address, created_at FROM operation_logs/,
      result: ok.select([
        { action: 'login', detail: '用户登录', ip_address: '127.0.0.1', created_at: '2026-11-06 01:00:00' },
        { action: 'bind_email', detail: '绑定邮箱: a@b.com', ip_address: null, created_at: '2026-11-05 01:00:00' }
      ]) },
    { match: /SELECT COUNT\(\*\) as total FROM operation_logs/, result: ok.select([{ total: 2 }]) }
  ]);
}

async function authedInit(query) {
  var token = await signToken({ userId: 7, username: 'alice', role: 'user' }, SECRET, 3600);
  return { method: 'GET', headers: { Authorization: 'Bearer ' + token } };
}

describe('GET /api/logs', function() {
  test('未认证 401', async function() {
    var env = logEnv();
    var res = await buildApp(env.env.DB).request('/api/logs', { method: 'GET' }, env.env);
    expect(res.status).toBe(401);
  });

  test('分页形态：{ logs, total, page }，limit 20 + 只查本人', async function() {
    var env = logEnv();
    var res = await buildApp(env.env.DB).request('/api/logs', await authedInit(), env.env);

    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.total).toBe(2);
    expect(body.page).toBe(1);
    expect(body.logs).toHaveLength(2);
    // 原始列直出（旧栈 SELECT 具名列，无 camelCase 映射）
    expect(body.logs[0]).toEqual({ action: 'login', detail: '用户登录', ip_address: '127.0.0.1', created_at: '2026-11-06 01:00:00' });

    var list = env.binding.calls.filter(function(x) { return /SELECT action, detail/.test(x.sql); })[0];
    expect(list.params).toEqual([7, 20, 0]); // userId + LIMIT/OFFSET 数字绑定
    var count = env.binding.calls.filter(function(x) { return /COUNT\(\*\) as total FROM operation_logs/.test(x.sql); })[0];
    expect(count.params).toEqual([7]);
  });

  test('page=2 → OFFSET 20；page 非法回落 1', async function() {
    var env = logEnv();
    var app = buildApp(env.env.DB);
    await app.request('/api/logs?page=2', await authedInit(), env.env);
    expect(env.binding.calls.filter(function(x) { return /SELECT action, detail/.test(x.sql); })[0].params).toEqual([7, 20, 20]);

    var env2 = logEnv();
    await buildApp(env2.env.DB).request('/api/logs?page=abc', await authedInit(), env2.env);
    expect(env2.binding.calls.filter(function(x) { return /SELECT action, detail/.test(x.sql); })[0].params).toEqual([7, 20, 0]);
  });
});
