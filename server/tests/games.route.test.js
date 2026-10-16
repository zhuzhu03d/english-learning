/**
 * Unit tests for routes/games.js（安全审计 20261016 修复防回归）
 *
 * 手法与 tests/grammar.route.test.js 一致：
 *   - mock ../config/database（execute/query/getConnection）+ 透传鉴权注入 req.userId=7
 *   - GameService / LeaderboardService 为真实实例（走 mocked pool）
 *
 * 覆盖重点（审计 🟠-4 / 🟠-6）：
 *   - POST /start 响应剥离每题 correctAnswer（答案仅服务端落 game_session_questions
 *     供判分，不下发客户端）
 *   - POST /submit 判分来源为服务端落表答案（不信任客户端回传）；
 *     会话校验在事务内 FOR UPDATE + 收尾 UPDATE 状态守卫 + affectedRows 校验，
 *     并发双提交只能成功一次
 */

jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn(), getConnection: jest.fn() };
});

// 路由内联 authenticateToken：透传 mock，注入 userId
jest.mock('../middleware/authMiddleware', function () {
  return {
    authenticateToken: function (req, res, next) { req.userId = 7; next(); }
  };
});

var pool = require('../config/database');
var express = require('express');
var request = require('supertest');
var gamesRouter = require('../routes/games');

function buildApp() {
  var app = express();
  app.use(express.json());
  app.use('/api/games', gamesRouter);
  return app;
}

function ok(rows) {
  return Promise.resolve([rows, []]);
}

/** Route pool.execute by SQL keywords; order of keys matters (specific first). */
function stubExecute(behaviors) {
  pool.execute.mockImplementation(function (sql, params) {
    sql = String(sql);
    for (var key in behaviors) {
      if (sql.indexOf(key) !== -1) {
        var behavior = behaviors[key];
        if (typeof behavior === 'function') return behavior(sql, params);
        return ok(behavior);
      }
    }
    return ok([]);
  });
}

/** pool.query by SQL keywords（service 层与批量 INSERT 走 query）。 */
function stubQuery(behaviors) {
  pool.query.mockImplementation(function (sql, params) {
    sql = String(sql);
    for (var key in behaviors) {
      if (sql.indexOf(key) !== -1) {
        var behavior = behaviors[key];
        if (typeof behavior === 'function') return behavior(sql, params);
        return ok(behavior);
      }
    }
    return ok([]);
  });
}

/** 事务连接 mock：query/execute 按 SQL 关键字分派，并记录全部 SQL。 */
function makeConn(behaviors, sqlLog) {
  var dispatch = function (sql) {
    sql = String(sql);
    for (var key in behaviors) {
      if (sql.indexOf(key) !== -1) {
        var behavior = behaviors[key];
        if (typeof behavior === 'function') return behavior(sql);
        return ok(behavior);
      }
    }
    return ok([]);
  };
  return {
    beginTransaction: jest.fn().mockResolvedValue(),
    commit: jest.fn().mockResolvedValue(),
    rollback: jest.fn().mockResolvedValue(),
    release: jest.fn(),
    query: jest.fn(function (sql) { sqlLog.push(String(sql)); return dispatch(sql); }),
    execute: jest.fn(function (sql) { sqlLog.push(String(sql)); return dispatch(sql); })
  };
}

var SESSION_ROW = {
  id: 77, user_id: 7, game_type_id: 1, difficulty: 3, question_count: 2,
  mode: 'normal', status: 'in_progress', game_name: 'Word Scramble',
  points_multiplier: 2, category: 'vocabulary'
};

var SESSION_QUESTIONS = [
  { id: 901, question_order: 1, question_data: '{}', correct_answer: 'apple', points: 10 },
  { id: 902, question_order: 2, question_data: '{}', correct_answer: 'banana', points: 10 }
];

describe('routes/games（审计 🟠-4 / 🟠-6 防回归）', function () {
  beforeEach(function () {
    pool.execute.mockReset();
    pool.query.mockReset();
    pool.getConnection.mockReset();
  });

  describe('POST /api/games/start（响应剥离 correctAnswer）', function () {
    it('201：questions 无 correctAnswer 键；答案仍落 game_session_questions 供服务端判分', async function () {
      stubExecute({
        'AND is_active = 1': [{ id: 1, name: 'Word Scramble', category: 'vocabulary', points_multiplier: 2 }],
        'INSERT INTO game_sessions': { insertId: 77, affectedRows: 1 }
      });
      stubQuery({
        'FROM game_types': [{ name: 'Word Scramble', category: 'vocabulary' }],
        'FROM vocabulary': [
          { id: 1, word: 'apple', translation: '苹果', definition: 'a fruit', phonetic: '', part_of_speech: 'n.', level: 'A1' },
          { id: 2, word: 'banana', translation: '香蕉', definition: 'a fruit', phonetic: '', part_of_speech: 'n.', level: 'A1' }
        ],
        'INSERT INTO game_session_questions': { insertId: 1, affectedRows: 2 }
      });

      var res = await request(buildApp())
        .post('/api/games/start')
        .send({ gameTypeId: 1, difficulty: 3, questionCount: 2, mode: 'normal' });

      expect(res.status).toBe(201);
      expect(res.body.sessionId).toBe(77);
      expect(res.body.questions).toHaveLength(2);

      // 审计 🟠-6：响应不得带 correctAnswer，其余字段保留
      for (var i = 0; i < res.body.questions.length; i++) {
        expect(res.body.questions[i]).not.toHaveProperty('correctAnswer');
        expect(res.body.questions[i]).toHaveProperty('word');
        expect(res.body.questions[i]).toHaveProperty('points');
      }

      // 服务端仍把正确答案写入 game_session_questions（判分来源）
      var insertCall = pool.query.mock.calls.filter(function (c) {
        return String(c[0]).indexOf('INSERT INTO game_session_questions') !== -1;
      })[0];
      expect(insertCall).toBeDefined();
      // 多行 VALUES 参数：[sessionId, order, data, correctAnswer, points] × N
      expect(insertCall[1][0]).toBe(77);
      expect(insertCall[1]).toContain('apple');
      expect(insertCall[1]).toContain('banana');
    });

    it('游戏类型不存在返回 404', async function () {
      stubExecute({ 'AND is_active = 1': [] });

      var res = await request(buildApp())
        .post('/api/games/start')
        .send({ gameTypeId: 99 });

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/games/submit（判分走服务端落表 + 状态竞态防护）', function () {
    it('201：按 game_session_questions.correct_answer 判分，XP 仅发一次', async function () {
      var connSql = [];
      var conn = makeConn({
        'FOR UPDATE': [SESSION_ROW],
        'FROM game_session_questions': SESSION_QUESTIONS,
        'UPDATE game_sessions SET status': { affectedRows: 1 },
        'INSERT INTO game_history': { insertId: 1, affectedRows: 1 },
        'UPDATE user_profiles': { affectedRows: 1 }
      }, connSql);
      pool.getConnection.mockResolvedValue(conn);
      // 成就副作用在事务提交后走 pool（first_game 等按 game_history 计数）
      stubExecute({ 'AS cnt FROM game_history': [{ cnt: 2 }] });

      var res = await request(buildApp())
        .post('/api/games/submit')
        .send({
          sessionId: 77,
          timeSpent: 30,
          answers: [
            { selectedAnswer: 'apple' },   // 正确（10 分）
            { selectedAnswer: 'wrong' }    // 错误
          ]
        });

      expect(res.status).toBe(201);
      // multiplier 2：10 × 2 = 20 分；accuracy 50 → XP = 20/5 + 8 = 12
      expect(res.body).toMatchObject({
        sessionId: 77,
        score: 20,
        earnedPoints: 10,
        accuracy: 50,
        correctAnswers: 1,
        totalQuestions: 2,
        xpEarned: 12
      });
      expect(res.body.results[0].isCorrect).toBe(true);
      expect(res.body.results[1].isCorrect).toBe(false);

      expect(conn.beginTransaction).toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalled();

      var allSubmittedSql = connSql.join('\n');
      // 审计 🟠-4：会话校验 FOR UPDATE 行锁 + 收尾 UPDATE 状态守卫
      expect(allSubmittedSql).toContain('FOR UPDATE');
      expect(allSubmittedSql).toContain('status = "in_progress"');

      // 每题落 game_session_answers；user_profiles 仅一次 XP 结算
      var answerInserts = conn.execute.mock.calls.filter(function (c) {
        return String(c[0]).indexOf('INSERT INTO game_session_answers') !== -1;
      });
      expect(answerInserts).toHaveLength(2);
      var xpUpdates = allSubmittedSql.split('UPDATE user_profiles').length - 1;
      expect(xpUpdates).toBe(1);
    });

    it('会话不存在或已结束：FOR UPDATE 查无此行 → 回滚返回 404', async function () {
      var conn = makeConn({ 'FOR UPDATE': [] }, []);
      pool.getConnection.mockResolvedValue(conn);

      var res = await request(buildApp())
        .post('/api/games/submit')
        .send({ sessionId: 999, answers: [{ selectedAnswer: 'apple' }] });

      expect(res.status).toBe(404);
      expect(conn.rollback).toHaveBeenCalled();
      expect(conn.commit).not.toHaveBeenCalled();
    });

    it('并发双提交（收尾 UPDATE 状态守卫 affectedRows=0）→ 409 回滚、不发 XP', async function () {
      var connSql = [];
      var conn = makeConn({
        'FOR UPDATE': [SESSION_ROW],
        'FROM game_session_questions': SESSION_QUESTIONS,
        'UPDATE game_sessions SET status': { affectedRows: 0 }
      }, connSql);
      pool.getConnection.mockResolvedValue(conn);

      var res = await request(buildApp())
        .post('/api/games/submit')
        .send({ sessionId: 77, answers: [{ selectedAnswer: 'apple' }, { selectedAnswer: 'banana' }] });

      expect(res.status).toBe(409);
      expect(res.body.error).toContain('重复提交');
      expect(conn.rollback).toHaveBeenCalled();
      expect(conn.commit).not.toHaveBeenCalled();
      expect(connSql.join('\n')).not.toContain('UPDATE user_profiles');
      expect(connSql.join('\n')).not.toContain('INSERT INTO game_history');
    });

    it('answers 超过 50 条上限 → 400，不开事务', async function () {
      var answers = [];
      for (var i = 0; i < 51; i++) answers.push({ selectedAnswer: 'x' });

      var res = await request(buildApp())
        .post('/api/games/submit')
        .send({ sessionId: 77, answers: answers });

      expect(res.status).toBe(400);
      expect(pool.getConnection).not.toHaveBeenCalled();
    });
  });
});
