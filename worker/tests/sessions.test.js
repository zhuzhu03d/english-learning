'use strict';

/* worker/tests/sessions.test.js — /api/sessions 移植测试（Wave2-泳道⑤）
 *
 * 鉴权中间件以透传 mock 注入 userId（同 server/tests/sessions.route.test.js 手法：
 * 真实 authenticateToken 属 auth 泳道职责，且 mock 后才能触达 DELETE / 的
 * 无 token 兜底分支）。sha256 走真实 worker/src/utils/jwt#sha256Hex。
 *
 * 覆盖（审计 🟡-11 语义随移植保留）：
 *  - GET /：isCurrent 按 token_hash 比对命中/未命中/无 Authorization、
 *    token_hash 不下发、expires_at > datetime('now') 方言、created_at DESC
 *  - DELETE /:id：非法 id 400、affectedRows 0 → 404、成功文案、WHERE id+user_id
 *  - DELETE /（踢出其他会话）：主分支 token_hash != ?；兜底分支（无 hash）
 *    单层 NOT IN (… ORDER BY last_active DESC LIMIT 1)（MySQL 双层包裹展开）
 */

jest.mock('../src/middleware/auth', function() {
  return {
    authenticateToken: function(c, next) {
      c.set('userId', 7);
      c.set('username', 'alice');
      return next();
    },
    generateToken: jest.fn()
  };
});

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { sha256Hex } = require('../src/utils/jwt');
var sessionsRoutes = require('../src/routes/sessions');

var TOKEN = 'test-token-abc';

function sessionRow(overrides) {
  return Object.assign({
    id: 1, token_hash: 'deadbeef', device_info: 'Desktop/Chrome', ip_address: '::1',
    created_at: '2026-11-05 08:00:00', last_active: '2026-11-06 09:00:00',
    expires_at: '2026-11-13 08:00:00'
  }, overrides || {});
}

function mockRoutes(opts) {
  opts = opts || {};
  return [
    { match: /SELECT id, token_hash/, result: ok.select(opts.rows || []) },
    { match: /DELETE FROM user_sessions WHERE id = \? AND user_id = \?/, result: ok.update(opts.deleteChanges === undefined ? 1 : opts.deleteChanges) },
    { match: /DELETE FROM user_sessions/, result: ok.update(opts.bulkChanges === undefined ? 2 : opts.bulkChanges) }
  ];
}

function buildApp(routes) {
  var made = makeEnv(routes);
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', made.db);
    await next();
  });
  app.route('/api/sessions', sessionsRoutes);
  app.onError(function(err, c) {
    console.error('[test:sessions]', c.req.method, c.req.path, err && err.stack || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return { app: app, env: made.env, binding: made.binding };
}

function req(method, path, withToken) {
  var headers = {};
  if (withToken !== false) headers.Authorization = 'Bearer ' + TOKEN;
  return { method: method, headers: headers };
}

describe('GET /api/sessions', function() {
  test('isCurrent 按 token_hash 命中标注；token_hash 不下发', async function() {
    var tokenHash = await sha256Hex(TOKEN);
    var env = buildApp(mockRoutes({
      rows: [sessionRow({ id: 1, token_hash: tokenHash }), sessionRow({ id: 2, token_hash: 'deadbeef' })]
    }));
    var res = await env.app.request('/api/sessions', req('GET', '/api/sessions'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.sessions).toHaveLength(2);
    expect(body.sessions[0]).toEqual({
      id: 1, deviceInfo: 'Desktop/Chrome', ipAddress: '::1',
      createdAt: '2026-11-05 08:00:00', lastActive: '2026-11-06 09:00:00',
      expiresAt: '2026-11-13 08:00:00', isCurrent: true
    });
    expect(body.sessions[1].isCurrent).toBe(false);

    var raw = JSON.stringify(body);
    expect(raw).not.toContain('token_hash');
    expect(raw).not.toContain(tokenHash);

    var q = env.binding.calls.filter(function(x) { return /FROM user_sessions WHERE/.test(x.sql); })[0];
    // NOW() → datetime('now') 方言 + 只列活跃会话 + 建序倒排
    expect(q.sql).toContain("expires_at > datetime('now')");
    expect(q.sql).toContain('ORDER BY created_at DESC');
    expect(q.params).toEqual([7]);
  });

  test('无 Authorization 头：所有行 isCurrent=false（不误标）', async function() {
    var env = buildApp(mockRoutes({ rows: [sessionRow()] }));
    var res = await env.app.request('/api/sessions', req('GET', '/api/sessions', false), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).sessions[0].isCurrent).toBe(false);
  });
});

describe('DELETE /api/sessions/:id', function() {
  test.each([
    ['abc'], ['0'], ['-3']
  ])('非法会话ID %s：400', async function(id) {
    var env = buildApp(mockRoutes({}));
    var res = await env.app.request('/api/sessions/' + id, req('DELETE', '/api/sessions/' + id), env.env);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: '无效的会话ID' });
    expect(env.binding.calls.filter(function(x) { return /DELETE FROM user_sessions/.test(x.sql); })).toHaveLength(0);
  });

  test('成功：按 id+user_id 删除（防越权）', async function() {
    var env = buildApp(mockRoutes({ deleteChanges: 1 }));
    var res = await env.app.request('/api/sessions/3', req('DELETE', '/api/sessions/3'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '会话已删除' });
    var del = env.binding.calls.filter(function(x) { return /DELETE FROM user_sessions/.test(x.sql); })[0];
    expect(del.sql).toContain('WHERE id = ? AND user_id = ?');
    expect(del.params).toEqual([3, 7]);
  });

  test('不存在或不属于当前用户：404', async function() {
    var env = buildApp(mockRoutes({ deleteChanges: 0 }));
    var res = await env.app.request('/api/sessions/999', req('DELETE', '/api/sessions/999'), env.env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: '会话不存在或不属于当前用户' });
  });
});

describe('DELETE /api/sessions（踢出其他会话）', function() {
  test('主分支：保留当前 token_hash，其余清除', async function() {
    var tokenHash = await sha256Hex(TOKEN);
    var env = buildApp(mockRoutes({}));
    var res = await env.app.request('/api/sessions', req('DELETE', '/api/sessions'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '其他会话已清除' });

    var del = env.binding.calls.filter(function(x) { return /DELETE FROM user_sessions/.test(x.sql); })[0];
    expect(del.sql).toContain('token_hash != ?');
    expect(del.params).toEqual([7, tokenHash]);
  });

  test('兜底分支（无 token hash）：保留最近活跃一条（MySQL 双层包裹展开为单层）', async function() {
    var env = buildApp(mockRoutes({}));
    var res = await env.app.request('/api/sessions', req('DELETE', '/api/sessions', false), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '其他会话已清除' });

    var del = env.binding.calls.filter(function(x) { return /DELETE FROM user_sessions/.test(x.sql); })[0];
    expect(del.sql).toContain('id NOT IN (SELECT id FROM user_sessions WHERE user_id = ? ORDER BY last_active DESC LIMIT 1)');
    expect(del.sql).not.toContain('AS t'); // MySQL 目标表自引用限制的绕法不再需要
    expect(del.params).toEqual([7, 7]);
  });
});
