/**
 * 审计 🟡-11 回归：GET /api/sessions 的 isCurrent 按 token_hash 比对返回。
 *
 * 原实现 isCurrent 恒 false（空比较），用户可能误删当前会话；
 * 且响应直接回传 SELECT 原始行。修复后：
 *   - SELECT 补 token_hash 仅供服务端比对，响应为映射后的 camelCase 字段，
 *     token_hash 不下发（防离线爆破对照）
 *   - 当前请求 Authorization token 的 sha256 命中的行 isCurrent=true，其余 false
 *
 * 参照 tests/achievements.route.test.js 手法：mock ../config/database +
 * supertest + 透传鉴权中间件注入 req.userId。
 */

jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn(), getConnection: jest.fn() };
});

// 透传鉴权（真实 authenticateToken 需查库），注入 userId
jest.mock('../middleware/authMiddleware', function () {
  return {
    authenticateToken: function (req, res, next) { req.userId = 7; next(); }
  };
});

var crypto = require('crypto');
var pool = require('../config/database');
var express = require('express');
var request = require('supertest');
var router = require('../routes/sessions');

var TOKEN = 'test-token-abc';
var TOKEN_HASH = crypto.createHash('sha256').update(TOKEN).digest('hex');

function buildApp() {
  var app = express();
  app.use(express.json());
  app.use('/api/sessions', router);
  return app;
}

function row(id, tokenHash) {
  var now = new Date();
  return {
    id: id,
    token_hash: tokenHash,
    device_info: 'Desktop/Chrome',
    ip_address: '::1',
    created_at: now,
    last_active: now,
    expires_at: now
  };
}

describe('GET /api/sessions isCurrent（审计 🟡-11）', function () {
  beforeEach(function () {
    pool.execute.mockReset();
  });

  it('当前请求 token 命中的行 isCurrent=true，其余 false', async function () {
    pool.execute.mockResolvedValue([[row(1, TOKEN_HASH), row(2, 'deadbeef')], []]);

    var res = await request(buildApp())
      .get('/api/sessions')
      .set('Authorization', 'Bearer ' + TOKEN);

    expect(res.status).toBe(200);
    expect(res.body.sessions).toHaveLength(2);
    expect(res.body.sessions[0].isCurrent).toBe(true);
    expect(res.body.sessions[1].isCurrent).toBe(false);
  });

  it('响应不泄露 token_hash（仅服务端比对用）', async function () {
    pool.execute.mockResolvedValue([[row(1, TOKEN_HASH)], []]);

    var res = await request(buildApp())
      .get('/api/sessions')
      .set('Authorization', 'Bearer ' + TOKEN);

    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain('token_hash');
    expect(JSON.stringify(res.body)).not.toContain(TOKEN_HASH);
  });

  it('无 Authorization 头时所有行 isCurrent=false（不误标）', async function () {
    pool.execute.mockResolvedValue([[row(1, TOKEN_HASH)], []]);

    var res = await request(buildApp()).get('/api/sessions');

    expect(res.status).toBe(200);
    expect(res.body.sessions[0].isCurrent).toBe(false);
  });
});
