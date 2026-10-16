/**
 * Unit tests for routes/email.js — /bind 防枚举（审计 🟡-17）与重置密码策略（审计 🟡-6）。
 *
 * 范式照抄 auth.route.test.js：mock pool + mailer + logger + authMiddleware 透传
 * 注入 req.userId=7 + supertest 挂路由。
 */

jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn(), getConnection: jest.fn() };
});

jest.mock('../utils/mailer', function () {
  return { sendMail: jest.fn(function () { return Promise.resolve(); }) };
});

jest.mock('../utils/logger', function () {
  return { logOperation: jest.fn() };
});

jest.mock('../middleware/authMiddleware', function () {
  return {
    authenticateToken: function (req, res, next) { req.userId = 7; next(); }
  };
});

var pool = require('../config/database');
var { sendMail } = require('../utils/mailer');
var express = require('express');
var request = require('supertest');
var emailRouter = require('../routes/email');

function buildApp() {
  var app = express();
  app.use(express.json());
  app.use('/api/email', emailRouter);
  return app;
}

describe('POST /api/email/bind 防枚举（审计 🟡-17）', function () {
  beforeEach(function () {
    pool.execute.mockReset();
    sendMail.mockClear();
  });

  it('邮箱未被占用 → 200 验证邮件已发送，写 token、更新 email、真实发信', async function () {
    pool.execute
      .mockResolvedValueOnce([[], []])    // SELECT existing：无冲突
      .mockResolvedValueOnce([{}, {}])    // INSERT token
      .mockResolvedValueOnce([{}, {}]);   // UPDATE users.email

    var res = await request(buildApp())
      .post('/api/email/bind')
      .send({ email: 'newuser@example.com' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: '验证邮件已发送，请查收' });
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(pool.execute).toHaveBeenCalledTimes(3);
    var updateCall = pool.execute.mock.calls[2];
    expect(updateCall[0]).toContain('UPDATE users SET email = ?');
    expect(updateCall[1][0]).toBe('newuser@example.com');
  });

  it('邮箱已被他人占用 → 响应文案与成功完全一致（不再 409），不发信不写库', async function () {
    pool.execute.mockResolvedValueOnce([[{ id: 9 }], []]); // SELECT existing：冲突

    var res = await request(buildApp())
      .post('/api/email/bind')
      .send({ email: 'taken@example.com' });

    expect(res.status).toBe(200); // 不再 409
    expect(res.body).toEqual({ message: '验证邮件已发送，请查收' }); // 与成功响应逐字一致
    expect(sendMail).not.toHaveBeenCalled();
    expect(pool.execute).toHaveBeenCalledTimes(1); // 冲突路径零写入
  });

  it('无效邮箱 → 400', async function () {
    var res = await request(buildApp())
      .post('/api/email/bind')
      .send({ email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(pool.execute).not.toHaveBeenCalled();
  });
});

describe('POST /api/email/reset-password 密码策略（审计 🟡-6，与注册/改密同口径）', function () {
  beforeEach(function () {
    pool.execute.mockReset();
    pool.getConnection.mockReset();
  });

  it('7 位新密码 → 400 新密码至少8个字符，不进事务', async function () {
    var res = await request(buildApp())
      .post('/api/email/reset-password')
      .send({ token: 't', newPassword: '1234567' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('新密码至少8个字符');
    expect(pool.getConnection).not.toHaveBeenCalled();
  });

  it('弱口令（12345678）→ 400 新密码过于简单', async function () {
    var res = await request(buildApp())
      .post('/api/email/reset-password')
      .send({ token: 't', newPassword: '12345678' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('新密码过于简单');
    expect(pool.getConnection).not.toHaveBeenCalled();
  });
});
