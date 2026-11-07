'use strict';

/* admin 模块测试（泳道⑧）：DB role 实时校验（审计 H2：不信任 JWT role）、
 * 封禁/解封/删号（admin_actions 审计行 + 会话撤销）、stats 聚合键名、平台日志筛选。
 * 场景对齐旧栈 server/routes/admin.js + adminMiddleware.js 语义。 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var adminRoutes = require('../src/routes/admin');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp(binding) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/admin', adminRoutes);
  app.notFound(function(c) { return c.json({ error: '接口不存在' }, 404); });
  app.onError(function(err, c) {
    console.error('[test]', c.req.method, c.req.path, err && err.message || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return app;
}

async function authedInit(method, body, opts) {
  opts = opts || {};
  var token = await signToken(
    { userId: opts.userId || 1, username: opts.username || 'root', role: opts.jwtRole || 'admin' },
    SECRET, 3600
  );
  var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return init;
}

/* dbRole：requireAdmin 每次查库（jwtRole 故意给 admin 也可能被 DB 降级拦截） */
function mockAdminRoutes(dbRole, overrides) {
  return [].concat(overrides || [], [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 1 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /SELECT role FROM users WHERE id = \?/, result: ok.select(dbRole ? [{ role: dbRole }] : []) },
    // ban/unban 目标存在性校验（404 修复配套）；overrides 可覆盖为空数组以测 404
    { match: /^SELECT id FROM users WHERE id = \?$/, result: ok.select([{ id: 7 }]) },
    { match: /INSERT INTO admin_actions/, result: ok.insert(1) },
    { match: /INSERT INTO operation_logs/, result: ok.insert(1) },
    { match: /UPDATE users SET locked_until = NULL/, result: ok.update(1) },
    { match: /UPDATE users SET locked_until/, result: ok.update(1) },
    { match: /DELETE FROM user_sessions WHERE user_id = \?/, result: ok.update(3) },
    { match: /DELETE FROM users WHERE id = \?/, result: ok.update(1) },
    { match: /SELECT u\.id[\s\S]*ORDER BY u\.created_at DESC LIMIT \? OFFSET \?/, result: ok.select([{ id: 7, username: 'alice', email: 'a@b.com', role: 'user', email_verified: 1, created_at: '2026-11-01 00:00:00', last_login_at: null, login_attempts: 0, locked_until: null, xp: 120, level: 3, streak: 2 }]) },
    { match: /SELECT u\.id[\s\S]*WHERE u\.id = \?/, result: ok.select([]) },
    { match: /SELECT COUNT\(\*\) as total FROM users u/, result: ok.select([{ total: 1 }]) },
    { match: /SELECT COUNT\(\*\) as total, SUM\(CASE WHEN role='admin'/, result: ok.select([{ total: 2, admins: 1, new_week: 1 }]) },
    { match: /active_today/, result: ok.select([{ active_today: 1 }]) },
    { match: /active_week/, result: ok.select([{ active_week: 2 }]) },
    { match: /SELECT COALESCE\(SUM\(xp_earned\), 0\)/, result: ok.select([{ total_xp: 500 }]) },
    { match: /SELECT COALESCE\(SUM\(questions\), 0\)/, result: ok.select([{ total_questions: 40 }]) },
    { match: /SELECT \* FROM operation_logs/, result: ok.select([{ id: 1, user_id: 7, action: 'login', detail: '用户登录', ip_address: '127.0.0.1', user_agent: 'jest', created_at: '2026-11-06 00:00:00' }]) },
    { match: /SELECT COUNT\(\*\) as total FROM operation_logs/, result: ok.select([{ total: 1 }]) }
  ]);
}

describe('admin 权限校验（审计 H2）', function() {
  test('未认证 401', async function() {
    var env = makeEnv(mockAdminRoutes('admin'));
    var res = await buildApp(env.env.DB).request('/api/admin/stats', { method: 'GET' }, env.env);
    expect(res.status).toBe(401);
  });

  test('DB role 为 user 时 403"需要管理员权限"——即使 JWT role=admin', async function() {
    var env = makeEnv(mockAdminRoutes('user'));
    var init = await authedInit('GET', undefined, { jwtRole: 'admin' });
    var res = await buildApp(env.env.DB).request('/api/admin/stats', init, env.env);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: '需要管理员权限' });
  });

  test('用户行不存在（已删号）→ 403', async function() {
    var env = makeEnv(mockAdminRoutes(null));
    var init = await authedInit('GET');
    var res = await buildApp(env.env.DB).request('/api/admin/stats', init, env.env);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/admin/users', function() {
  test('列表：camelCase 映射 + 分页计数', async function() {
    var env = makeEnv(mockAdminRoutes('admin'));
    var init = await authedInit('GET');
    var res = await buildApp(env.env.DB).request('/api/admin/users?page=2', init, env.env);

    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.total).toBe(1);
    expect(body.page).toBe(2);
    expect(body.users[0]).toMatchObject({
      id: 7, username: 'alice', role: 'user', emailVerified: true,
      xp: 120, level: 3, streak: 2
    });
    // 分页：page=2 → LIMIT 20 OFFSET 20（D1 原生数字绑定）
    var list = env.binding.calls.filter(function(x) { return /ORDER BY u\.created_at DESC/.test(x.sql); })[0];
    expect(list.params.slice(-2)).toEqual([20, 20]);
  });

  test('search/role 过滤进 WHERE', async function() {
    var env = makeEnv(mockAdminRoutes('admin'));
    var init = await authedInit('GET');
    await buildApp(env.env.DB).request('/api/admin/users?search=ali&role=user', init, env.env);

    var count = env.binding.calls.filter(function(x) { return /SELECT COUNT\(\*\) as total FROM users u/.test(x.sql); })[0];
    expect(count.params).toEqual(['%ali%', '%ali%', 'user']);
  });
});

describe('POST /api/admin/users/:id/ban · unban', function() {
  test('封禁：locked_until 为未来 UTC 时间 + 撤销会话 + 审计行', async function() {
    var env = makeEnv(mockAdminRoutes('admin'));
    var init = await authedInit('POST', { reason: '刷分', days: 7 }, { userId: 1 });
    var res = await buildApp(env.env.DB).request('/api/admin/users/7/ban', init, env.env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '用户已封禁' });

    var calls = env.binding.calls;
    var ban = calls.filter(function(x) { return /UPDATE users SET locked_until = \?/.test(x.sql); })[0];
    expect(ban.params[1]).toBe(7);
    expect(Date.parse(String(ban.params[0]).replace(' ', 'T') + 'Z')).toBeGreaterThan(Date.now());
    expect(calls.filter(function(x) { return /DELETE FROM user_sessions/.test(x.sql); }).length).toBe(1);
    var audit = calls.filter(function(x) { return /INSERT INTO admin_actions/.test(x.sql); })[0];
    expect(audit.params).toEqual([1, 7, 'ban_user', '封禁 7 天. 原因: 刷分']);
  });

  test('封禁缺省：30 天 / 原因未提供；不能封禁自己', async function() {
    var env = makeEnv(mockAdminRoutes('admin'));
    var app = buildApp(env.env.DB);

    var init = await authedInit('POST', {}, { userId: 1 });
    await app.request('/api/admin/users/7/ban', init, env.env);
    var audit = env.binding.calls.filter(function(x) { return /INSERT INTO admin_actions/.test(x.sql); })[0];
    expect(audit.params[3]).toBe('封禁 30 天. 原因: 未提供');

    var env2 = makeEnv(mockAdminRoutes('admin'));
    var selfInit = await authedInit('POST', {}, { userId: 9 });
    var self = await buildApp(env2.env.DB).request('/api/admin/users/9/ban', selfInit, env2.env);
    expect(self.status).toBe(400);
    expect((await self.json()).error).toBe('不能封禁自己');
    expect(env2.binding.calls.filter(function(x) { return /UPDATE users SET locked_until = \?/.test(x.sql); }).length).toBe(0);
  });

  test('封禁钳制：days=-5 归 1 天（locked_until 仍未来）；days=99999999 归 3650 不 500', async function() {
    var env = makeEnv(mockAdminRoutes('admin'));
    var init = await authedInit('POST', { days: -5 }, { userId: 1 });
    var res = await buildApp(env.env.DB).request('/api/admin/users/7/ban', init, env.env);
    expect(res.status).toBe(200);
    var ban = env.binding.calls.filter(function(x) { return /UPDATE users SET locked_until = \?/.test(x.sql); })[0];
    expect(Date.parse(String(ban.params[0]).replace(' ', 'T') + 'Z')).toBeGreaterThan(Date.now());
    var audit = env.binding.calls.filter(function(x) { return /INSERT INTO admin_actions/.test(x.sql); })[0];
    expect(audit.params[3]).toBe('封禁 1 天. 原因: 未提供');

    var env2 = makeEnv(mockAdminRoutes('admin'));
    var init2 = await authedInit('POST', { days: 99999999 }, { userId: 1 });
    var res2 = await buildApp(env2.env.DB).request('/api/admin/users/7/ban', init2, env2.env);
    expect(res2.status).toBe(200);
    var ban2 = env2.binding.calls.filter(function(x) { return /UPDATE users SET locked_until = \?/.test(x.sql); })[0];
    expect(Date.parse(String(ban2.params[0]).replace(' ', 'T') + 'Z')).toBeLessThan(Date.now() + 3651 * 24 * 60 * 60 * 1000);
    var audit2 = env2.binding.calls.filter(function(x) { return /INSERT INTO admin_actions/.test(x.sql); })[0];
    expect(audit2.params[3]).toBe('封禁 3650 天. 原因: 未提供');
  });

  test('解封：locked_until NULL + attempts 0 + 审计行', async function() {
    var env = makeEnv(mockAdminRoutes('admin'));
    var init = await authedInit('POST', undefined, { userId: 1 });
    var res = await buildApp(env.env.DB).request('/api/admin/users/7/unban', init, env.env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '用户已解封' });
    var unban = env.binding.calls.filter(function(x) { return /UPDATE users SET locked_until = NULL/.test(x.sql); })[0];
    expect(unban.params).toEqual([7]);
    var audit = env.binding.calls.filter(function(x) { return /INSERT INTO admin_actions/.test(x.sql); })[0];
    expect(audit.params).toEqual([1, 7, 'unban_user', '解除封禁']);
  });
});

describe('DELETE /api/admin/users/:id', function() {
  test('删号：先写审计行（防 FK）再删，返回文案', async function() {
    var env = makeEnv(mockAdminRoutes('admin'));
    var init = await authedInit('DELETE', undefined, { userId: 1 });
    var res = await buildApp(env.env.DB).request('/api/admin/users/7', init, env.env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '用户已删除' });
    var order = env.binding.calls;
    var auditIdx = order.findIndex(function(x) { return /INSERT INTO admin_actions/.test(x.sql); });
    var delIdx = order.findIndex(function(x) { return /DELETE FROM users WHERE id = \?/.test(x.sql); });
    expect(auditIdx).toBeGreaterThanOrEqual(0);
    expect(delIdx).toBeGreaterThan(auditIdx);
    expect(order[auditIdx].params).toEqual([1, null, 'delete_user', '强制删除用户 ID: 7']);
  });

  test('目标不存在 → 404；删自己 → 400 且不落审计', async function() {
    var env = makeEnv(mockAdminRoutes('admin', [
      { match: /DELETE FROM users WHERE id = \?/, result: ok.update(0) }
    ]));
    var app = buildApp(env.env.DB);

    var r1 = await app.request('/api/admin/users/99', await authedInit('DELETE'), env.env);
    expect(r1.status).toBe(404);
    expect((await r1.json()).error).toBe('用户不存在');

    var env2 = makeEnv(mockAdminRoutes('admin'));
    var r2 = await buildApp(env2.env.DB).request('/api/admin/users/1', await authedInit('DELETE', undefined, { userId: 1 }), env2.env);
    expect(r2.status).toBe(400);
    expect((await r2.json()).error).toBe('不能删除自己的账号（请使用账户删除功能）');
    expect(env2.binding.calls.filter(function(x) { return /DELETE FROM users/.test(x.sql); }).length).toBe(0);
  });
});

describe('GET /api/admin/stats', function() {
  test('七键聚合，键名逐字对齐', async function() {
    var env = makeEnv(mockAdminRoutes('admin'));
    var init = await authedInit('GET');
    var res = await buildApp(env.env.DB).request('/api/admin/stats', init, env.env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      totalUsers: 2,
      adminUsers: 1,
      newUsersThisWeek: 1,
      activeUsersToday: 1,
      activeUsersThisWeek: 2,
      totalXPEarned: 500,
      totalQuestionsAnswered: 40
    });
  });
});

describe('GET /api/admin/logs', function() {
  test('全站日志 + action/userId 筛选', async function() {
    var env = makeEnv(mockAdminRoutes('admin'));
    var init = await authedInit('GET');
    var res = await buildApp(env.env.DB).request('/api/admin/logs?page=1&action=login&userId=7', init, env.env);

    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.total).toBe(1);
    expect(body.page).toBe(1);
    expect(body.logs[0]).toMatchObject({ action: 'login', detail: '用户登录' });

    var q = env.binding.calls.filter(function(x) { return /SELECT \* FROM operation_logs/.test(x.sql); })[0];
    expect(q.params).toEqual(['%login%', 7, 50, 0]);
  });
});
