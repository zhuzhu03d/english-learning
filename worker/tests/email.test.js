'use strict';

/* email 模块测试（泳道⑧）：降级桩 503 明确文案、token 过期/一次性使用、
 * 防枚举响应、reset 乐观并发抢占（D1 事务重设计）、status。
 * 场景对齐旧栈 server/routes/email.js 语义。 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var emailRoutes = require('../src/routes/email');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp(binding) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/email', emailRoutes);
  app.notFound(function(c) { return c.json({ error: '接口不存在' }, 404); });
  app.onError(function(err, c) {
    console.error('[test]', c.req.method, c.req.path, err && err.message || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return app;
}

async function authedInit(method, body, userId) {
  var token = await signToken({ userId: userId || 7, username: 'alice', role: 'user' }, SECRET, 3600);
  var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return init;
}

/* 公共路由：认证 + token 表 + 用户表 + 日志 */
function baseRoutes(overrides) {
  return [].concat(overrides || [], [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 1 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /INSERT INTO operation_logs/, result: ok.insert(1) },
    { match: /INSERT INTO email_verification_tokens/, result: ok.insert(3) },
    { match: /UPDATE email_verification_tokens SET used_at/, result: ok.update(1) },
    { match: /UPDATE users SET email = \?, email_verified/, result: ok.update(1) },
    { match: /UPDATE users SET email_verified/, result: ok.update(1) },
    { match: /UPDATE users SET password_hash/, result: ok.update(1) },
    { match: /DELETE FROM user_sessions/, result: ok.update(2) }
  ]);
}

var TOKEN_ROW = {
  id: 3, user_id: 7, token_hash: 'ab'.repeat(32), type: 'verify_email',
  expires_at: '2099-01-01 00:00:00', used_at: null, created_at: '2026-11-06 00:00:00'
};
var RESET_ROW = Object.assign({}, TOKEN_ROW, { type: 'reset_password' });

describe('POST /api/email/bind', function() {
  test('降级桩：RESEND_TOKEN 缺失 → 503 明确文案，DB 逻辑不受影响', async function() {
    var fetchSpy = jest.fn();
    global.fetch = fetchSpy;
    var env = makeEnv(baseRoutes([
      { match: /SELECT id FROM users WHERE email/, result: ok.select([]) }
    ]));
    var init = await authedInit('POST', { email: 'Alice@Example.com ' });
    var res = await buildApp(env.env.DB).request('/api/email/bind', init, env.env);

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: '邮件服务未配置（管理员尚未接入 Resend）' });

    var calls = env.binding.calls;
    // sha256 入库 + email 预写都已完成（桩只挡"发信"）
    expect(calls.filter(function(x) { return /INSERT INTO email_verification_tokens/.test(x.sql); }).length).toBe(1);
    var upd = calls.filter(function(x) { return /UPDATE users SET email/.test(x.sql); })[0];
    expect(upd.params).toEqual(['alice@example.com', 7]); // trim + lower 归一
    // 未走到发信/日志
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(calls.filter(function(x) { return /INSERT INTO operation_logs/.test(x.sql); }).length).toBe(0);
  });

  test('RESEND_TOKEN 配置 → 走 Resend fetch，200 成功文案 + 操作日志', async function() {
    var fetchSpy = jest.fn(async function(url, opts) {
      return new Response(JSON.stringify({ id: 'm1' }), { status: 200 });
    });
    global.fetch = fetchSpy;
    var env = makeEnv(baseRoutes([
      { match: /SELECT id FROM users WHERE email/, result: ok.select([]) }
    ]), { RESEND_TOKEN: 're_test_token', MAIL_FROM: 'EL <no-reply@test.dev>' });
    var init = await authedInit('POST', { email: 'bob@example.com' });
    var res = await buildApp(env.env.DB).request('/api/email/bind', init, env.env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '验证邮件已发送，请查收' });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    var url = fetchSpy.mock.calls[0][0];
    var opts = fetchSpy.mock.calls[0][1];
    expect(url).toBe('https://api.resend.com/emails');
    expect(opts.headers.Authorization).toBe('Bearer re_test_token');
    var payload = JSON.parse(opts.body);
    expect(payload.from).toBe('EL <no-reply@test.dev>');
    expect(payload.to).toEqual(['bob@example.com']);
    expect(payload.subject).toBe('验证您的邮箱地址');
    expect(payload.html).toContain('/verify-email?token=');
    // 操作日志（发信成功后才写，旧栈顺序）
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO operation_logs/.test(x.sql); }).length).toBe(1);
  });

  test('无效邮箱 400（不发信不写库）', async function() {
    var env = makeEnv(baseRoutes([]));
    var init = await authedInit('POST', { email: 'not-an-email' });
    var res = await buildApp(env.env.DB).request('/api/email/bind', init, env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('请输入有效的邮箱地址');
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO email_verification_tokens/.test(x.sql); }).length).toBe(0);
  });

  test('邮箱已被他人绑定（审计 🟡-17 防枚举）：成功同款响应，零写入', async function() {
    global.fetch = jest.fn();
    var env = makeEnv(baseRoutes([
      { match: /SELECT id FROM users WHERE email/, result: ok.select([{ id: 42 }]) }
    ]));
    var init = await authedInit('POST', { email: 'taken@example.com' });
    var res = await buildApp(env.env.DB).request('/api/email/bind', init, env.env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '验证邮件已发送，请查收' });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO email_verification_tokens/.test(x.sql); }).length).toBe(0);
    expect(env.binding.calls.filter(function(x) { return /UPDATE users SET email/.test(x.sql); }).length).toBe(0);
  });
});

describe('POST /api/email/verify', function() {
  test('成功：标记 used_at + email_verified=1', async function() {
    var env = makeEnv(baseRoutes([
      { match: /SELECT \* FROM email_verification_tokens/, result: ok.select([TOKEN_ROW]) }
    ]));
    var init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'rawtoken' }) };
    var res = await buildApp(env.env.DB).request('/api/email/verify', init, env.env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '邮箱验证成功' });

    var calls = env.binding.calls;
    var hashCall = calls.filter(function(x) { return /SELECT \* FROM email_verification_tokens/.test(x.sql); })[0];
    expect(hashCall.params[0]).toHaveLength(64); // sha256 hex
    var used = calls.filter(function(x) { return /SET used_at/.test(x.sql); })[0];
    expect(used.params).toEqual([3]);
    var verified = calls.filter(function(x) { return /UPDATE users SET email_verified/.test(x.sql); })[0];
    expect(verified.params).toEqual([7]);
  });

  test('缺 token 400 / 无效或已过期（含已用）400', async function() {
    var noToken = makeEnv(baseRoutes([]));
    var r1 = await buildApp(noToken.env.DB).request('/api/email/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }, noToken.env);
    expect(r1.status).toBe(400);
    expect((await r1.json()).error).toBe('请提供验证令牌');

    var env = makeEnv(baseRoutes([
      { match: /SELECT \* FROM email_verification_tokens/, result: ok.select([]) }
    ]));
    var r2 = await buildApp(env.env.DB).request('/api/email/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'x' }) }, env.env);
    expect(r2.status).toBe(400);
    expect((await r2.json()).error).toBe('验证令牌无效或已过期');
  });

  test('一次性使用：第二次 verify 同 token 被拒（used_at 非空不再命中）', async function() {
    var queried = 0;
    var env = makeEnv(baseRoutes([
      {
        match: /SELECT \* FROM email_verification_tokens/,
        result: function() {
          queried++;
          return queried === 1 ? ok.select([TOKEN_ROW]) : ok.select([]);
        }
      }
    ]));
    var app = buildApp(env.env.DB);
    var body = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'rawtoken' }) };

    var r1 = await app.request('/api/email/verify', body, env.env);
    expect(r1.status).toBe(200);

    var r2 = await app.request('/api/email/verify', body, env.env);
    expect(r2.status).toBe(400);
    expect((await r2.json()).error).toBe('验证令牌无效或已过期');
    // 第二次成功后不得再置 email_verified
    var verifiedCalls = env.binding.calls.filter(function(x) { return /UPDATE users SET email_verified/.test(x.sql); });
    expect(verifiedCalls.length).toBe(1);
  });
});

describe('POST /api/email/forgot-password', function() {
  test('未知邮箱：防枚举通用文案，不写库', async function() {
    global.fetch = jest.fn();
    var env = makeEnv(baseRoutes([
      { match: /SELECT id, username FROM users WHERE email/, result: ok.select([]) }
    ]));
    var init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'ghost@example.com' }) };
    var res = await buildApp(env.env.DB).request('/api/email/forgot-password', init, env.env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '如果该邮箱已注册，重置邮件将发送到您的邮箱' });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO email_verification_tokens/.test(x.sql); }).length).toBe(0);
  });

  test('已注册 + 桩未配置 → 503，token 已入库', async function() {
    var env = makeEnv(baseRoutes([
      { match: /SELECT id, username FROM users WHERE email/, result: ok.select([{ id: 7, username: 'alice' }]) }
    ]));
    var init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'alice@example.com' }) };
    var res = await buildApp(env.env.DB).request('/api/email/forgot-password', init, env.env);

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: '邮件服务未配置（管理员尚未接入 Resend）' });
    // token 入库不受桩影响
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO email_verification_tokens/.test(x.sql); }).length).toBe(1);
    // PII 脱敏日志不发（旧栈顺序：发信失败不落日志）
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO operation_logs/.test(x.sql); }).length).toBe(0);
  });

  test('已注册 + 配置 → 200 发送，日志脱敏前缀（审计 L1）', async function() {
    global.fetch = jest.fn(async function() { return new Response('{}', { status: 200 }); });
    var env = makeEnv(baseRoutes([
      { match: /SELECT id, username FROM users WHERE email/, result: ok.select([{ id: 7, username: 'alice' }]) }
    ]), { RESEND_TOKEN: 're_x' });
    var init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'alice@example.com' }) };
    var res = await buildApp(env.env.DB).request('/api/email/forgot-password', init, env.env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '重置邮件已发送，请查收' });

    var payload = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(payload.subject).toBe('重置您的密码');
    expect(payload.html).toContain('/reset-password?token=');

    var log = env.binding.calls.filter(function(x) { return /INSERT INTO operation_logs/.test(x.sql); })[0];
    expect(log.params[1]).toBe('forgot_password');
    expect(log.params[2]).toBe('请求密码重置: a***@example.com');
    expect(log.params[2]).not.toContain('alice@example.com');
  });

  test('缺邮箱 400', async function() {
    var env = makeEnv(baseRoutes([]));
    var init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' };
    var res = await buildApp(env.env.DB).request('/api/email/forgot-password', init, env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('请输入邮箱地址');
  });
});

describe('POST /api/email/reset-password', function() {
  function resetRoutes(overrides) {
    return baseRoutes([].concat(overrides || [], [
      { match: /SELECT \* FROM email_verification_tokens/, result: ok.select([RESET_ROW]) },
      { match: /UPDATE email_verification_tokens SET used_at/, result: ok.update(1) }
    ]));
  }

  test('成功：条件抢占令牌 + 改密归零退避 + 撤销全部会话', async function() {
    var env = makeEnv(resetRoutes());
    var init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'rawtoken', newPassword: 'Str0ngPass2026!' }) };
    var res = await buildApp(env.env.DB).request('/api/email/reset-password', init, env.env);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '密码重置成功，请使用新密码登录' });

    var calls = env.binding.calls;
    var claim = calls.filter(function(x) { return /UPDATE email_verification_tokens SET used_at/.test(x.sql); })[0];
    // 乐观并发：条件 UPDATE ... AND used_at IS NULL（替代旧栈 FOR UPDATE 事务）
    expect(claim.sql).toContain('AND used_at IS NULL');
    expect(claim.params).toEqual([3]);
    var pwd = calls.filter(function(x) { return /UPDATE users SET password_hash/.test(x.sql); })[0];
    expect(pwd.params).toEqual([expect.any(String), 7]);
    // login_attempts 归零 / locked_until 清空为 SQL 字面量（对齐旧栈语句形态）
    expect(pwd.sql).toContain('login_attempts = 0');
    expect(pwd.sql).toContain('locked_until = NULL');
    expect(calls.filter(function(x) { return /DELETE FROM user_sessions/.test(x.sql); }).length).toBe(1);
  });

  test('竞态：令牌已被并发消费（affectedRows=0）→ 400 且不改密码', async function() {
    var env = makeEnv(resetRoutes([
      { match: /UPDATE email_verification_tokens SET used_at/, result: ok.update(0) }
    ]));
    var init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'rawtoken', newPassword: 'Str0ngPass2026!' }) };
    var res = await buildApp(env.env.DB).request('/api/email/reset-password', init, env.env);

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('重置令牌无效或已过期');
    expect(env.binding.calls.filter(function(x) { return /UPDATE users SET password_hash/.test(x.sql); }).length).toBe(0);
    expect(env.binding.calls.filter(function(x) { return /DELETE FROM user_sessions/.test(x.sql); }).length).toBe(0);
  });

  test('弱密码 400（策略前缀"新"，与注册/改密同口径）', async function() {
    var env = makeEnv(resetRoutes());
    var init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'rawtoken', newPassword: 'short' }) };
    var res = await buildApp(env.env.DB).request('/api/email/reset-password', init, env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('新密码至少8个字符');
    expect(env.binding.calls.filter(function(x) { return /UPDATE email_verification_tokens SET used_at/.test(x.sql); }).length).toBe(0);
  });

  test('缺 token / 令牌无效 400', async function() {
    var noTok = makeEnv(resetRoutes());
    var r1 = await buildApp(noTok.env.DB).request('/api/email/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ newPassword: 'Str0ngPass2026!' }) }, noTok.env);
    expect((await r1.json()).error).toBe('请提供重置令牌');

    var env = makeEnv(resetRoutes([
      { match: /SELECT \* FROM email_verification_tokens/, result: ok.select([]) }
    ]));
    var r2 = await buildApp(env.env.DB).request('/api/email/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'x', newPassword: 'Str0ngPass2026!' }) }, env.env);
    expect(r2.status).toBe(400);
    expect((await r2.json()).error).toBe('重置令牌无效或已过期');
  });
});

describe('GET /api/email/status', function() {
  test('返回 email 与 emailVerified 布尔', async function() {
    var env = makeEnv(baseRoutes([
      { match: /SELECT email, email_verified FROM users/, result: ok.select([{ email: 'a@b.com', email_verified: 0 }]) }
    ]));
    var init = await authedInit('GET');
    var res = await buildApp(env.env.DB).request('/api/email/status', init, env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ email: 'a@b.com', emailVerified: false });
  });

  test('用户不存在 404', async function() {
    var env = makeEnv(baseRoutes([
      { match: /SELECT email, email_verified FROM users/, result: ok.select([]) }
    ]));
    var init = await authedInit('GET');
    var res = await buildApp(env.env.DB).request('/api/email/status', init, env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('用户不存在');
  });
});
