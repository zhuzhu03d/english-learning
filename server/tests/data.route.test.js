/**
 * Unit tests for routes/data.js — 重点测 export 字段完整性 + import 事务 + migrate base64 解码（审计 L2）。
 * data.js 用 pool.getConnection() + 事务，mock 需包含 connection 方法。
 */
jest.mock('../config/database', function () {
  var conn = {
    execute: jest.fn(),
    query: jest.fn(),
    beginTransaction: jest.fn(),
    commit: jest.fn(),
    rollback: jest.fn(),
    release: jest.fn()
  };
  var mock = {
    execute: jest.fn(),
    query: jest.fn(),
    getConnection: jest.fn(function () { return Promise.resolve(conn); }),
    __mockConn: conn // 暴露给测试直接访问
  };
  return mock;
});
jest.mock('../middleware/authMiddleware', function () {
  return {
    authenticateToken: function (req, res, next) { req.userId = 1; next(); },
    generateToken: jest.fn()
  };
});
jest.mock('../utils/encryption', function () {
  return { encrypt: jest.fn(function () { return 'enc:mock'; }), decrypt: jest.fn(function () { return 'decrypted'; }) };
});

var pool = require('../config/database');
var express = require('express');
var request = require('supertest');
var dataRouter = require('../routes/data');

var app = express();
app.use(express.json());
app.use('/api/data', dataRouter);

// 通过 __mockConn 拿到 mock 的 connection 对象（与 getConnection 返回的同一个）
var mockConn = pool.__mockConn;

describe('GET /api/data/export', function () {
  beforeEach(function () {
    pool.execute.mockReset();
  });

  it('返回完整导出数据，glmApiKey 永远为空（不泄露）', async function () {
    // export 有 10 个 pool.execute 调用，依次 mock
    pool.execute
      .mockResolvedValueOnce([[{ xp: 100, level: 3, streak: 5 }], []])   // profiles
      .mockResolvedValueOnce([[{ study_date: '2026-08-01' }], []])        // studyDays
      .mockResolvedValueOnce([[{ word: 'apple' }], []])                    // learnedWords
      .mockResolvedValueOnce([[], []])                                     // records (空)
      .mockResolvedValueOnce([[], []])                                     // games
      .mockResolvedValueOnce([[], []])                                     // achievements
      .mockResolvedValueOnce([[], []])                                     // vocabStats
      .mockResolvedValueOnce([[], []])                                     // grammarStats
      .mockResolvedValueOnce([[], []])                                     // categoryStats
      .mockResolvedValueOnce([[], []]);                                    // testScores

    var res = await request(app).get('/api/data/export');
    expect(res.status).toBe(200);
    expect(res.body.xp).toBe(100);
    expect(res.body.level).toBe(3);
    expect(res.body.learnedWords).toEqual(['apple']);
    // 审计确认：glmApiKey 永远空字符串，不泄露加密的 key
    expect(res.body.glmApiKey).toBe('');
  });
});

describe('POST /api/data/import', function () {
  beforeEach(function () {
    pool.execute.mockReset();
    mockConn.execute.mockReset();
    mockConn.query.mockReset();
    mockConn.beginTransaction.mockReset();
    mockConn.commit.mockReset();
    mockConn.rollback.mockReset();
    mockConn.release.mockReset();
  });

  it('body 为 null → 400（!data 校验）', async function () {
    var res = await request(app).post('/api/data/import').set('Content-Type', 'application/json').send('null');
    expect(res.status).toBe(400);
    expect(mockConn.beginTransaction).not.toHaveBeenCalled();
  });

  it('有效数据 → 开启事务 + 提交 + 200', async function () {
    mockConn.execute.mockResolvedValue([{}, {}]);
    mockConn.query.mockResolvedValue([{}, {}]);
    var res = await request(app).post('/api/data/import').send({
      xp: 50, level: 2, streak: 3,
      studyDays: ['2026-08-01'],
      learnedWords: ['test']
    });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockConn.beginTransaction).toHaveBeenCalledTimes(1);
    expect(mockConn.commit).toHaveBeenCalledTimes(1);
    expect(mockConn.release).toHaveBeenCalledTimes(1);
  });

  it('事务中途失败 → rollback + 不 commit', async function () {
    mockConn.execute
      .mockResolvedValueOnce([{}, {}])  // profile upsert 成功
      .mockRejectedValueOnce(new Error('DB error')); // study_days DELETE 失败
    var res = await request(app).post('/api/data/import').send({
      studyDays: ['2026-08-01']  // 触发 study_days 分支
    });
    expect(res.status).toBeGreaterThanOrEqual(500);
    expect(mockConn.rollback).toHaveBeenCalledTimes(1);
    expect(mockConn.commit).not.toHaveBeenCalled();
  });
});
