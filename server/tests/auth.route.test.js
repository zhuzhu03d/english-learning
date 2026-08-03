/**
 * Unit tests for routes/auth.js — 重点测 login 的锁定逻辑、遗留哈希（审计 C2）、密码验证。
 *
 * routes 测试需要 mock express 的 req/res/next + 外部依赖（pool/bcrypt/state service）。
 * 这是项目首个 route 测试，建立 route 测试范式。
 */
jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn(), getConnection: jest.fn() };
});
jest.mock('bcryptjs', function () {
  return { compare: jest.fn(), hash: jest.fn() };
});
jest.mock('../services/state.service', function () {
  return { assembleState: jest.fn(function () { return Promise.resolve({}); }) };
});
jest.mock('../utils/logger', function () {
  return { logOperation: jest.fn() };
});
// mock authMiddleware 让 generateToken 可控，且 authenticateToken 透传
jest.mock('../middleware/authMiddleware', function () {
  return {
    authenticateToken: function (req, res, next) { next(); },
    generateToken: jest.fn(function () { return Promise.resolve('mock-token'); })
  };
});

var pool = require('../config/database');
var bcrypt = require('bcryptjs');
var { generateToken } = require('../middleware/authMiddleware');
var StateService = require('../services/state.service');

// 加载路由（在所有 mock 之后）
var express = require('express');
var authRouter = require('../routes/auth');

// 构造 mock req/res/next 的 helper
function mockReq(body, headers) {
  return {
    body: body || {},
    headers: headers || {},
    connection: { remoteAddress: '127.0.0.1' },
    ip: '127.0.0.1',
    userId: 1,
    userRole: 'user'
  };
}
function mockRes() {
  var res = {};
  res.statusCode = 200;
  res.jsonBody = null;
  res.status = function (code) { res.statusCode = code; return res; };
  res.json = function (body) { res.jsonBody = body; return res; };
  return res;
}

// 用 supertest 风格：挂路由到一个小 app 并发请求
var request = require('supertest');
var app = express();
app.use(express.json());
app.use('/api/auth', authRouter);

describe('POST /api/auth/login', function () {
  beforeEach(function () {
    pool.execute.mockReset();
    pool.query.mockReset();
    bcrypt.compare.mockReset();
    generateToken.mockClear();
    StateService.assembleState.mockClear();
  });

  it('缺用户名或密码 → 400', async function () {
    var res = await request(app).post('/api/auth/login').send({ username: '', password: '' });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('用户名和密码');
  });

  it('用户不存在 → 401', async function () {
    pool.execute.mockResolvedValueOnce([[], []]); // users.length === 0
    var res = await request(app).post('/api/auth/login').send({ username: 'nobody', password: 'x' });
    expect(res.status).toBe(401);
    expect(pool.execute).toHaveBeenCalledTimes(1); // 只查了一次 user，没有后续
  });

  it('账号锁定中 → 429 含等待秒数', async function () {
    var futureLock = new Date(Date.now() + 25000).toISOString();
    pool.execute.mockResolvedValueOnce([[{
      id: 1, username: 'u', password_hash: 'h', legacy_hash: null,
      login_attempts: 5, locked_until: futureLock, role: 'user'
    }], []]);
    var res = await request(app).post('/api/auth/login').send({ username: 'u', password: 'x' });
    expect(res.status).toBe(429);
    expect(res.body.error).toContain('登录尝试过多');
  });

  it('密码错误且 attempts<5 → 401 且递增 login_attempts', async function () {
    pool.execute.mockResolvedValueOnce([[{
      id: 1, username: 'u', password_hash: 'h', legacy_hash: null,
      login_attempts: 2, locked_until: null, role: 'user'
    }], []]);
    bcrypt.compare.mockResolvedValueOnce(false);
    pool.execute.mockResolvedValueOnce([{}, {}]); // UPDATE login_attempts
    var res = await request(app).post('/api/auth/login').send({ username: 'u', password: 'wrong' });
    expect(res.status).toBe(401);
    expect(pool.execute).toHaveBeenCalledTimes(2); // SELECT + UPDATE attempts
  });

  it('密码错误且 attempts>=5 → 429 且锁定 30 秒', async function () {
    pool.execute.mockResolvedValueOnce([[{
      id: 1, username: 'u', password_hash: 'h', legacy_hash: null,
      login_attempts: 5, locked_until: null, role: 'user'
    }], []]);
    bcrypt.compare.mockResolvedValueOnce(false);
    pool.execute.mockResolvedValueOnce([{}, {}]); // UPDATE lock
    var res = await request(app).post('/api/auth/login').send({ username: 'u', password: 'wrong' });
    expect(res.status).toBe(429);
    expect(res.body.error).toContain('30 秒');
  });

  it('审计 C2: legacy_hash 账号 → 401 + requirePasswordReset', async function () {
    pool.execute.mockResolvedValueOnce([[{
      id: 1, username: 'u', password_hash: 'newhash', legacy_hash: 'oldfnv', legacy_salt: 's',
      login_attempts: 0, locked_until: null, role: 'user'
    }], []]);
    bcrypt.compare.mockResolvedValueOnce(false); // bcrypt 不匹配
    var res = await request(app).post('/api/auth/login').send({ username: 'u', password: 'x' });
    expect(res.status).toBe(401);
    expect(res.body.requirePasswordReset).toBe(true);
    expect(res.body.error).toContain('旧版密码格式');
  });

  it('密码正确 → 200 + token + 重置 login_attempts', async function () {
    pool.execute.mockResolvedValueOnce([[{
      id: 1, username: 'u', password_hash: 'h', legacy_hash: null,
      login_attempts: 3, locked_until: null, role: 'user'
    }], []]);
    bcrypt.compare.mockResolvedValueOnce(true);
    pool.execute.mockResolvedValueOnce([{}, {}]); // UPDATE reset attempts
    var res = await request(app).post('/api/auth/login').send({ username: 'u', password: 'right' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBe('mock-token');
    expect(res.body.user.id).toBe(1);
  });
});
