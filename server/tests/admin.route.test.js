/**
 * Unit tests for routes/admin.js — 重点测审计 H1（响应不泄露敏感字段）和分页/404。
 *
 * admin 路由的鉴权在 server.js 挂载级（authenticateToken + adminMiddleware），
 * 测试时用透传 mock 模拟已通过鉴权的请求。
 */
jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn() };
});

var pool = require('../config/database');
var express = require('express');
var request = require('supertest');
var adminRouter = require('../routes/admin');

// 构造已通过鉴权的 app（透传中间件，注入 req.userId）
function buildApp() {
  var app = express();
  app.use(express.json());
  // 模拟挂载级鉴权已通过，注入 admin userId
  app.use(function (req, res, next) { req.userId = 1; req.userRole = 'admin'; next(); });
  app.use('/api/admin', adminRouter);
  return app;
}

describe('GET /api/admin/users (列表)', function () {
  beforeEach(function () { pool.execute.mockReset(); pool.query.mockReset(); });

  it('返回用户列表 + 分页，响应不含 password_hash', async function () {
    pool.execute.mockResolvedValueOnce([[{ id: 1, username: 'u1', email: 'a@x.com', role: 'user' }], []]); // list
    pool.execute.mockResolvedValueOnce([[{ total: 1 }], []]); // count
    var res = await request(buildApp()).get('/api/admin/users?page=1');
    expect(res.status).toBe(200);
    expect(res.body.users).toHaveLength(1);
    expect(res.body.total).toBe(1);
    // 审计 H1 核心断言：响应对象无敏感字段
    expect(res.body.users[0].password_hash).toBeUndefined();
    expect(res.body.users[0].legacy_hash).toBeUndefined();
    expect(res.body.users[0].glm_api_key_enc).toBeUndefined();
  });

  it('search 参数触发 LIKE 过滤', async function () {
    pool.execute.mockResolvedValueOnce([[], []]);
    pool.execute.mockResolvedValueOnce([[{ total: 0 }], []]);
    await request(buildApp()).get('/api/admin/users?search=john');
    // 确认传给 pool.execute 的参数含 %john%
    var callArgs = pool.execute.mock.calls[0][1];
    expect(callArgs).toContain('%john%');
  });
});

describe('GET /api/admin/users/:id (详情)', function () {
  beforeEach(function () { pool.execute.mockReset(); });

  it('审计 H1: 详情响应不含 password_hash/legacy_hash/glm_api_key_enc', async function () {
    pool.execute.mockResolvedValueOnce([[{
      id: 5, username: 'u5', email: 'b@x.com', role: 'admin',
      xp: 100, level: 3, streak: 7, nickname: 'Bob', avatar_emoji: '😀'
    }], []]);
    var res = await request(buildApp()).get('/api/admin/users/5');
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(5);
    // 审计 H1 核心断言
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.user.legacy_hash).toBeUndefined();
    expect(res.body.user.legacy_salt).toBeUndefined();
    expect(res.body.user.glm_api_key_enc).toBeUndefined();
    expect(res.body.user.glmApiKey).toBeUndefined();
  });

  it('用户不存在 → 404', async function () {
    pool.execute.mockResolvedValueOnce([[], []]);
    var res = await request(buildApp()).get('/api/admin/users/9999');
    expect(res.status).toBe(404);
  });
});
