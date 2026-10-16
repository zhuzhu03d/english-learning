/**
 * Unit tests for routes/state.js — PUT /api/state 的数值钳制（审计 🟡-1 防回归）。
 *
 * 范式照抄 auth.route.test.js：mock pool（getConnection → mock conn）+
 * authMiddleware 透传注入 req.userId=7 + supertest 挂路由。
 * 前端 state 是全量覆盖语义，越界值取钳制后数值（不 400），断言落在
 * user_profiles upsert 与 daily_xp_records 的绑定参数上（入库前被改写）。
 */

jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn(), getConnection: jest.fn() };
});

jest.mock('../middleware/authMiddleware', function () {
  return {
    authenticateToken: function (req, res, next) { req.userId = 7; next(); }
  };
});

var pool = require('../config/database');
var express = require('express');
var request = require('supertest');
var stateRouter = require('../routes/state');

function createMockConn() {
  return {
    execute: jest.fn(function () { return Promise.resolve([{}, []]); }),
    query: jest.fn(function () { return Promise.resolve([[], []]); }),
    beginTransaction: jest.fn(function () { return Promise.resolve(); }),
    commit: jest.fn(function () { return Promise.resolve(); }),
    rollback: jest.fn(function () { return Promise.resolve(); }),
    release: jest.fn()
  };
}

function buildApp() {
  var app = express();
  app.use(express.json());
  app.use('/api/state', stateRouter);
  return app;
}

describe('PUT /api/state 数值钳制（审计 🟡-1）', function () {
  beforeEach(function () {
    pool.execute.mockReset();
    pool.query.mockReset();
    pool.getConnection.mockReset();
    pool.getConnection.mockReturnValue(createMockConn());
    pool.execute.mockResolvedValue([{}, []]);
  });

  it('超上界值入库前被改写：xp→1000000、level→floor(xp/100)+1、streak→3650、dailyXpEarned→10000', async function () {
    var conn = createMockConn();
    pool.getConnection.mockReturnValue(conn);

    var res = await request(buildApp()).put('/api/state').send({
      xp: 99999999, level: 99999, streak: 99999, dailyXpEarned: 99999
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true });
    expect(conn.execute).toHaveBeenCalledTimes(1);
    var params = conn.execute.mock.calls[0][1];
    // [userId, xp, level, streak, lastStudyDate, dailyXpEarned, dailyGoal, ...]
    expect(params[0]).toBe(7);
    expect(params[1]).toBe(1000000);
    expect(params[2]).toBe(10001); // floor(1000000/100)+1
    expect(params[3]).toBe(3650);
    expect(params[5]).toBe(10000);
    expect(conn.commit).toHaveBeenCalled();
  });

  it('负值钳到下界：xp→0、level→1、streak→0、dailyXpEarned→0', async function () {
    var conn = createMockConn();
    pool.getConnection.mockReturnValue(conn);

    var res = await request(buildApp()).put('/api/state').send({
      xp: -50, level: 0, streak: -3, dailyXpEarned: -10
    });

    expect(res.status).toBe(200);
    var params = conn.execute.mock.calls[0][1];
    expect(params[1]).toBe(0);
    expect(params[2]).toBe(1);
    expect(params[3]).toBe(0);
    expect(params[5]).toBe(0);
  });

  it('level 与 xp 联动：xp=250 时 level 上界为 3，发 50 被钳到 3；正常低值不抬升', async function () {
    var conn = createMockConn();
    pool.getConnection.mockReturnValue(conn);

    await request(buildApp()).put('/api/state').send({ xp: 250, level: 50 });
    var clamped = conn.execute.mock.calls[0][1];
    expect(clamped[1]).toBe(250);
    expect(clamped[2]).toBe(3);

    var conn2 = createMockConn();
    pool.getConnection.mockReturnValue(conn2);
    await request(buildApp()).put('/api/state').send({ xp: 250, level: 2 });
    var kept = conn2.execute.mock.calls[0][1];
    expect(kept[2]).toBe(2); // 界内值原样保留
  });

  it('daily_xp_records 的当日 XP 用钳制后的值（与 user_profiles 同源）', async function () {
    var conn = createMockConn();
    pool.getConnection.mockReturnValue(conn);

    await request(buildApp()).put('/api/state').send({ xp: 100, dailyXpEarned: 99999 });

    expect(pool.execute).toHaveBeenCalledTimes(1);
    var dailyParams = pool.execute.mock.calls[0][1];
    // [userId, date, xp_earned, questions, correct, words_learned]
    expect(dailyParams[0]).toBe(7);
    expect(dailyParams[2]).toBe(10000);
  });

  it('合法范围内的值原样入库（钳制不影响正常同步）', async function () {
    var conn = createMockConn();
    pool.getConnection.mockReturnValue(conn);

    await request(buildApp()).put('/api/state').send({ xp: 500, level: 5, streak: 12, dailyXpEarned: 40 });

    var params = conn.execute.mock.calls[0][1];
    expect(params[1]).toBe(500);
    expect(params[2]).toBe(5);
    expect(params[3]).toBe(12);
    expect(params[5]).toBe(40);
  });
});
