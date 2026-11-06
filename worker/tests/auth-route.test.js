'use strict';

/* /api/auth 路由集成测试（mock D1 binding + Hono app.request，对齐
 * server/tests 的 mock 池范式；登录/锁定/改密等关键安全分支全覆盖） */

var app = require('../src/app');
var { makeEnv, ok } = require('./mock-d1');
var { hashPassword } = require('../src/utils/password');
var { signToken } = require('../src/utils/jwt');

function post(path, body, env) {
  return app.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }, env);
}

describe('POST /api/auth/register', function() {
  function routes(existing) {
    return [
      { match: /SELECT id FROM users/, result: ok.select(existing ? [{ id: 5 }] : []) },
      { match: /INSERT INTO users/, result: ok.insert(1) },
      { match: /INSERT INTO user_profiles/, result: ok.insert(1) },
      { match: /INSERT INTO user_sessions/, result: ok.insert(1) },
      { match: /INSERT INTO operation_logs/, result: ok.insert(1) }
    ];
  }

  test('注册成功：返回 token + user + state:null，且写 session 行', async function() {
    var env = makeEnv(routes(false)).env;
    var res = await post('/api/auth/register', { username: 'alice', password: 'GoodPass123' }, env);
    expect(res.status).toBe(200);
    var data = await res.json();
    expect(data.token).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    expect(data.user).toEqual({ id: 1, username: 'alice' });
    expect(data.state).toBeNull();
  });

  test('用户名重复 409', async function() {
    var env = makeEnv(routes(true)).env;
    var res = await post('/api/auth/register', { username: 'alice', password: 'GoodPass123' }, env);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('用户名已存在');
  });

  test('弱口令黑名单 400（审计 🟡-6）', async function() {
    var env = makeEnv(routes(false)).env;
    var res = await post('/api/auth/register', { username: 'alice', password: '12345678' }, env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('密码过于简单');
  });

  test('用户名过短 400', async function() {
    var env = makeEnv(routes(false)).env;
    var res = await post('/api/auth/register', { username: 'ab', password: 'GoodPass123' }, env);
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', function() {
  var RIGHT = 'RightPass123';

  function routes(userRow) {
    return [
      { match: /SELECT id, username, password_hash/, result: ok.select(userRow ? [userRow] : []) },
      { match: /UPDATE users SET login_attempts = \?, locked_until/, result: ok.update(1) },
      { match: /UPDATE users SET login_attempts = \? WHERE id/, result: ok.update(1) },
      { match: /UPDATE users SET login_attempts = 0/, result: ok.update(1) },
      { match: /INSERT INTO user_sessions/, result: ok.insert(1) },
      { match: /INSERT INTO operation_logs/, result: ok.insert(1) },
      // 登录成功后的 StateService.assembleState 10 个查询兜底（空态默认值形态）
      { match: /SELECT \* FROM user_profiles/, result: ok.select([{ data_version: 2, xp: 0, level: 1 }]) },
      { match: /SELECT/, result: ok.select([]) }
    ];
  }

  test('登录成功：token + 重置 attempts', async function() {
    var hash = await hashPassword(RIGHT);
    var env = makeEnv(routes({ id: 1, username: 'alice', password_hash: hash, legacy_hash: null, login_attempts: 0, locked_until: null, role: 'user' }));
    var res = await post('/api/auth/login', { username: 'alice', password: RIGHT }, env.env);
    expect(res.status).toBe(200);
    var data = await res.json();
    expect(data.user.role).toBe('user');
    expect(data.token).toBeTruthy();
    // 成功后重置语句的参数 = [1]（user.id）
    var resetCall = env.binding.calls.filter(function(x) { return /login_attempts = 0/.test(x.sql); });
    expect(resetCall.length).toBe(1);
    expect(resetCall[0].params).toEqual([1]);
  });

  test('密码错误 401 且累计 attempts', async function() {
    var hash = await hashPassword(RIGHT);
    var env = makeEnv(routes({ id: 1, username: 'alice', password_hash: hash, legacy_hash: null, login_attempts: 2, locked_until: null, role: 'user' }));
    var res = await post('/api/auth/login', { username: 'alice', password: 'Nope!12345' }, env.env);
    expect(res.status).toBe(401);
    var inc = env.binding.calls.filter(function(x) { return /SET login_attempts = \? WHERE id/.test(x.sql); });
    expect(inc.length).toBe(1);
    expect(inc[0].params[0]).toBe(3); // 2 + 1
  });

  test('第 5 次失败触发 30 秒锁定（分段退避）', async function() {
    var hash = await hashPassword(RIGHT);
    var env = makeEnv(routes({ id: 1, username: 'alice', password_hash: hash, legacy_hash: null, login_attempts: 4, locked_until: null, role: 'user' }));
    var res = await post('/api/auth/login', { username: 'alice', password: 'Nope!12345' }, env.env);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toContain('30 秒');
    var lock = env.binding.calls.filter(function(x) { return /UPDATE users SET login_attempts = \?, locked_until/.test(x.sql); });
    expect(lock[0].params[0]).toBe(5);
    expect(lock[0].params[1]).toBe('+30 seconds');
  });

  test('锁定中直接 429 且不查密码', async function() {
    var future = new Date(Date.now() + 120000).toISOString().slice(0, 19).replace('T', ' ');
    var env = makeEnv(routes({ id: 1, username: 'alice', password_hash: 'x', legacy_hash: null, login_attempts: 5, locked_until: future, role: 'user' }));
    var res = await post('/api/auth/login', { username: 'alice', password: RIGHT }, env.env);
    expect(res.status).toBe(429);
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO user_sessions/.test(x.sql); }).length).toBe(0);
  });

  test('用户不存在 401（与密码错误同文案）', async function() {
    var env = makeEnv(routes(null));
    var res = await post('/api/auth/login', { username: 'ghost', password: RIGHT }, env.env);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('用户名或密码错误');
  });
});

describe('认证中间件（session 行校验，审计 H3）', function() {
  function makeGetMeEnv(sessionExists) {
    var env = makeEnv([
      { match: /SELECT id FROM user_sessions WHERE token_hash/, result: ok.select(sessionExists ? [{ id: 1 }] : []) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
      { match: /SELECT u\.id, u\.username/, result: ok.select([{ id: 1, username: 'alice', role: 'user', created_at: '2026-01-01 00:00:00', last_login_at: null, nickname: null, avatar_emoji: null }]) }
    ]);
    return env;
  }

  test('无 token 401', async function() {
    var env = makeGetMeEnv(true).env;
    var res = await app.request('/api/auth/me', {}, env);
    expect(res.status).toBe(401);
  });

  test('有效 token + session 行存在 → 200', async function() {
    var env = makeGetMeEnv(true);
    var token = await signToken({ userId: 1, username: 'alice', role: 'user' }, env.env.JWT_SECRET, 3600);
    var res = await app.request('/api/auth/me', { headers: { Authorization: 'Bearer ' + token } }, env.env);
    expect(res.status).toBe(200);
    var data = await res.json();
    expect(data.user.username).toBe('alice');
  });

  test('token 有效但 session 行已删（登出/撤销）→ 401', async function() {
    var env = makeGetMeEnv(false);
    var token = await signToken({ userId: 1, username: 'alice', role: 'user' }, env.env.JWT_SECRET, 3600);
    var res = await app.request('/api/auth/me', { headers: { Authorization: 'Bearer ' + token } }, env.env);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('会话已失效，请重新登录');
  });
});

describe('POST /api/auth/change-password', function() {
  function routes(oldHash) {
    return [
      { match: /SELECT password_hash FROM users/, result: ok.select([{ password_hash: oldHash }]) },
      { match: /UPDATE users SET password_hash/, result: ok.update(1) },
      { match: /DELETE FROM user_sessions WHERE user_id = \? AND token_hash !=/, result: ok.update(2) },
      { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
      { match: /INSERT INTO operation_logs/, result: ok.insert(1) }
    ];
  }

  test('旧密码错误 401 且不触发改密', async function() {
    var hash = await hashPassword('OldPass123');
    var env = makeEnv(routes(hash));
    var token = await signToken({ userId: 1, username: 'alice', role: 'user' }, env.env.JWT_SECRET, 3600);
    var res = await post('/api/auth/change-password', { oldPassword: 'Wrong!123', newPassword: 'NewPass1234' }, env.env);
    expect(res.status).toBe(401);
    expect(env.binding.calls.filter(function(x) { return /UPDATE users SET password_hash/.test(x.sql); }).length).toBe(0);
  });

  test('改密成功且撤销其他 session（保留当前）', async function() {
    var hash = await hashPassword('OldPass123');
    var env = makeEnv(routes(hash));
    var token = await signToken({ userId: 1, username: 'alice', role: 'user' }, env.env.JWT_SECRET, 3600);
    var res = await app.request('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ oldPassword: 'OldPass123', newPassword: 'NewPass1234' })
    }, env.env);
    expect(res.status).toBe(200);
    var del = env.binding.calls.filter(function(x) { return /DELETE FROM user_sessions/.test(x.sql); });
    expect(del.length).toBe(1);
    // 保留的 token_hash 应在 DELETE 参数里
    var { sha256Hex } = require('../src/utils/jwt');
    expect(del[0].params[1]).toBe(await sha256Hex(token));
  });
});
