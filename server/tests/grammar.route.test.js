/**
 * Unit tests for routes/grammar.js（grammar 模块 P2 schema 对齐）
 *
 * 手法参照 tests/achievements.route.test.js：
 *   - mock ../config/database（execute/query/getConnection）+ 透传鉴权注入 req.userId=7
 *   - GrammarService / SearchService 为真实实例（走 mocked pool）
 *
 * 覆盖重点：
 *   - 主端点（topics / topics/:id / categories / exercises / quiz start / quiz
 *     submit / stats / progress / recommendations）返回结构
 *   - SQL 已对齐真实 schema（014+001）：不含幻影表 user_answers / user_grammar_stats /
 *     grammar_categories / session_questions，不含幻影列 exercise_type / points /
 *     category_id / session_type / blanks_count / attempt_number / selected_answer /
 *     total_correct / duration_sec——防回归
 *   - mysql2 预编译协议下 LIMIT/OFFSET 数字转字符串绑定
 *   - quiz 提交事务落真实表：grammar_results（含 NOT NULL topic_id）、
 *     grammar_progress / grammar_stats 聚合、quiz_sessions 真实列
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
var fs = require('fs');
var path = require('path');
var grammarRouter = require('../routes/grammar');

function buildApp() {
  var app = express();
  app.use(express.json());
  app.use('/api/grammar', grammarRouter);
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

/** pool.query by SQL keywords（service 层走 query）。 */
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

/** 本测试内发出的全部 SQL（pool + conn）。 */
function allSql() {
  var parts = [];
  pool.execute.mock.calls.forEach(function (c) { parts.push(String(c[0])); });
  pool.query.mock.calls.forEach(function (c) { parts.push(String(c[0])); });
  return parts.join('\n');
}

/** 幻影表/列清单（真实 schema：014 grammar_* + 001 grammar_stats/question_records）
 *  注：total_correct 仅禁 UPDATE 赋值形态（quiz_sessions 幻影列）——
 *  `SUM(...) as total_correct` 是全库通用的合法输出别名（games/stats/srs 同款）。 */
var PHANTOM_TABLES = ['user_answers', 'user_grammar_stats', 'grammar_categories', 'session_questions'];
var PHANTOM_COLUMN_RE = [
  /\bexercise_type\b/, /\bpoints\b/, /\bcategory_id\b/, /\bsession_type\b/,
  /\bblanks_count\b/, /\battempt_number\b/, /\bselected_answer\b/,
  /\btotal_correct\s*=/, /\bduration_sec\b/
];

function expectNoPhantom(sqlText) {
  for (var i = 0; i < PHANTOM_TABLES.length; i++) {
    expect(sqlText).not.toContain(PHANTOM_TABLES[i]);
  }
  for (var j = 0; j < PHANTOM_COLUMN_RE.length; j++) {
    expect(sqlText).not.toMatch(PHANTOM_COLUMN_RE[j]);
  }
}

describe('routes/grammar（schema 对齐防回归）', function () {
  beforeEach(function () {
    pool.execute.mockReset();
    pool.query.mockReset();
    pool.getConnection.mockReset();
  });

  describe('GET /api/grammar/topics（委托 GrammarService.getTopics）', function () {
    it('返回 { success, topics }，service 走 grammar_topics + grammar_progress', async function () {
      stubQuery({
        'FROM grammar_topics gt': [
          { id: 1, title: 'Present Simple', level: 'beginner', category: 'tenses', icon: '⏰', exercise_count: 3, exercises_completed: 2, correct_count: 2, accuracy: 100, last_practiced: '2026-09-19' }
        ]
      });

      var res = await request(buildApp()).get('/api/grammar/topics');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.topics).toHaveLength(1);
      expect(res.body.topics[0].category).toBe('tenses');
      expectNoPhantom(allSql());
    });
  });

  describe('GET /api/grammar/topics/:id（委托 service + grammar_results 进度）', function () {
    it('返回主题详情（rules/sampleExercises）+ userProgress（grammar_results 真实表）', async function () {
      var conn = makeConn({
        'FROM grammar_topics gt': [{ id: 1, title: 'Present Simple', level: 'beginner', category: 'tenses' }],
        'FROM grammar_rules': [{ id: 3, title: '基本结构', content: '...', example: '...', order_index: 0 }],
        'FROM grammar_exercises': [{ id: 11, question_type: 'multiple_choice', question_text: 'She ___ to school.', options: '["go","goes"]', correct_answer: 'goes' }]
      }, []);
      pool.getConnection.mockResolvedValue(conn);
      stubExecute({
        'FROM grammar_results WHERE user_id': [{ total_attempts: 2, avg_score: 100, correct_count: 2 }]
      });

      var res = await request(buildApp()).get('/api/grammar/topics/1');
      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Present Simple');
      expect(res.body.rules).toHaveLength(1);
      expect(res.body.sampleExercises[0].question_type).toBe('multiple_choice');
      // 审计 🟠-7：sampleExercises 不得下发 correct_answer（mock 行故意带该列）
      expect(res.body.sampleExercises[0]).not.toHaveProperty('correct_answer');
      expect(res.body.userProgress.total_attempts).toBe(2);
      expect(pool.execute.mock.calls[0][1]).toEqual([7, 1]);
      expectNoPhantom(allSql());
    });

    it('非法 ID 返回 400', async function () {
      var res = await request(buildApp()).get('/api/grammar/topics/abc');
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/grammar/categories（无 grammar_categories 表，按 grammar_topics.category 聚合）', function () {
    it('返回 { categories }，按 category 分组', async function () {
      stubExecute({
        'GROUP BY gt.category': [
          { category: 'tenses', topic_count: 3, min_level: 'beginner', max_level: 'intermediate' },
          { category: 'speech', topic_count: 1, min_level: 'advanced', max_level: 'advanced' }
        ]
      });

      var res = await request(buildApp()).get('/api/grammar/categories');
      expect(res.status).toBe(200);
      expect(res.body.categories).toHaveLength(2);
      expect(res.body.categories[0]).toEqual({ category: 'tenses', topic_count: 3, min_level: 'beginner', max_level: 'intermediate' });
      expect(allSql()).toContain('FROM grammar_topics gt GROUP BY gt.category');
      expectNoPhantom(allSql());
    });
  });

  describe('GET /api/grammar/exercises（列名对齐 question_type/xp_reward）', function () {
    it('返回 { exercises, pagination }，用户答题情况用 grammar_results 子查询', async function () {
      stubExecute({
        'COUNT(*) AS total': [{ total: 18 }],
        'FROM grammar_exercises ge': [
          { id: 11, question_text: 'She ___ to school.', question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, topic_id: 1, topic_title: 'Present Simple', topic_category: 'tenses', user_answered_correctly: 1, user_last_answer: 'goes' }
        ]
      });

      var res = await request(buildApp()).get('/api/grammar/exercises');
      expect(res.status).toBe(200);
      expect(res.body.exercises).toHaveLength(1);
      expect(res.body.exercises[0].question_type).toBe('multiple_choice');
      expect(res.body.exercises[0].xp_reward).toBe(5);
      expect(res.body.exercises[0].user_last_answer).toBe('goes');
      expect(res.body.pagination).toEqual({ page: 1, limit: 15, total: 18, totalPages: 2 });

      // LIMIT/OFFSET 字符串绑定 + 两个 user_id 子查询占位符在前
      expect(pool.execute.mock.calls[1][1]).toEqual([7, 7, '15', '0']);
      expect(allSql()).toContain('FROM grammar_results gr');
      expectNoPhantom(allSql());
    });

    it('topicId/type/difficulty 过滤进 WHERE（difficulty 为 VARCHAR 取值域）', async function () {
      stubExecute({
        'COUNT(*) AS total': [{ total: 3 }],
        'FROM grammar_exercises ge': []
      });

      var res = await request(buildApp()).get('/api/grammar/exercises?topicId=1&type=multiple_choice&difficulty=easy');
      expect(res.status).toBe(200);
      expect(res.body.pagination.total).toBe(3);
      expect(pool.execute.mock.calls[1][1]).toEqual([7, 7, 1, 'multiple_choice', 'easy', '15', '0']);
      expectNoPhantom(allSql());
    });
  });

  describe('POST /api/grammar/quiz/start（quiz_sessions 真实列，无 session_questions）', function () {
    it('返回 201 { sessionId, totalQuestions, timeLimit, questions }，题目字段 questionType/xpReward', async function () {
      stubExecute({
        'ORDER BY RAND()': [
          { id: 11, question_text: 'She ___ to school.', question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, options: '["go","goes"]', topic_id: 1 },
          { id: 12, question_text: 'They ___ pizza.', question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, options: '["eat"]', topic_id: 1 },
          { id: 13, question_text: 'He ___ not like coffee.', question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, options: '["does"]', topic_id: 1 }
        ],
        'INSERT INTO quiz_sessions': { insertId: 55, affectedRows: 1 }
      });

      var res = await request(buildApp())
        .post('/api/grammar/quiz/start')
        .send({ topicId: 1, questionCount: 3, difficulty: 'easy' });

      expect(res.status).toBe(201);
      expect(res.body.sessionId).toBe(55);
      expect(res.body.totalQuestions).toBe(3);
      expect(res.body.timeLimit).toBe(180);
      expect(res.body.questions[0]).toEqual({
        id: 11,
        questionText: 'She ___ to school.',
        questionType: 'multiple_choice',
        difficulty: 'easy',
        xpReward: 5,
        options: '["go","goes"]',
        topicId: 1
      });

      // LIMIT 字符串绑定；INSERT 走 quiz_type（无 session_type 列）
      expect(pool.execute.mock.calls[0][1][2]).toBe('3');
      expect(allSql()).toContain('INSERT INTO quiz_sessions');
      expect(allSql()).toContain('quiz_type');
      expect(pool.execute).toHaveBeenCalledTimes(2); // 出题 + 建会话，不再写 session_questions
      expectNoPhantom(allSql());
    });

    it('题目不足返回 400', async function () {
      stubExecute({ 'ORDER BY RAND()': [{ id: 11, question_type: 'multiple_choice', xp_reward: 5 }] });

      var res = await request(buildApp())
        .post('/api/grammar/quiz/start')
        .send({ topicId: 1, questionCount: 10 });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('没有足够的题目');
    });

    it('审计 🟡-15：types 含白名单外类型 → 400', async function () {
      var res = await request(buildApp())
        .post('/api/grammar/quiz/start')
        .send({ topicId: 1, questionCount: 3, types: ['multiple_choice', 'sql_injection'] });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('无效的题目类型');
    });

    it('审计 🟡-15：types 超过 10 个 → 400', async function () {
      var types = [];
      for (var i = 0; i < 11; i++) types.push('multiple_choice');

      var res = await request(buildApp())
        .post('/api/grammar/quiz/start')
        .send({ topicId: 1, questionCount: 3, types: types });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('1-10');
    });

    it('types 白名单内的多类型正常进 IN 过滤', async function () {
      stubExecute({
        'ORDER BY RAND()': [
          { id: 11, question_text: 'q', question_type: 'fill_blank', difficulty: 'easy', xp_reward: 5, options: '[]', topic_id: 1 },
          { id: 12, question_text: 'q', question_type: 'fill_blank', difficulty: 'easy', xp_reward: 5, options: '[]', topic_id: 1 },
          { id: 13, question_text: 'q', question_type: 'fill_blank', difficulty: 'easy', xp_reward: 5, options: '[]', topic_id: 1 }
        ],
        'INSERT INTO quiz_sessions': { insertId: 56, affectedRows: 1 }
      });

      var res = await request(buildApp())
        .post('/api/grammar/quiz/start')
        .send({ topicId: 1, questionCount: 3, types: ['multiple_choice', 'fill_blank', 'sentence_ordering', 'error_correction'] });

      expect(res.status).toBe(201);
      expect(pool.execute.mock.calls[0][1][1]).toBe('multiple_choice');
      expect(pool.execute.mock.calls[0][1]).toHaveLength(6); // topicId + 4 类型 + limit
    });
  });

  describe('POST /api/grammar/quiz/:sessionId/submit（事务落真实表）', function () {
    it('判分 + grammar_results（含 topic_id）+ grammar_progress/grammar_stats 聚合 + 会话收尾', async function () {
      var connSql = [];
      var conn = makeConn({
        'FROM quiz_sessions WHERE id': [{ id: 55, user_id: 7, quiz_type: 'grammar', status: 'in_progress', total_questions: 2 }],
        'WHERE id IN': [
          { id: 101, topic_id: 1, correct_answer: 'goes', xp_reward: 5 },
          { id: 102, topic_id: 2, correct_answer: 'went', xp_reward: 5 }
        ],
        'UPDATE quiz_sessions SET score': { affectedRows: 1 }
      }, connSql);
      pool.getConnection.mockResolvedValue(conn);

      var res = await request(buildApp())
        .post('/api/grammar/quiz/55/submit')
        .send({
          timeSpent: 90,
          answers: [
            { questionId: 101, selectedAnswer: 'goes', questionType: 'multiple_choice' },
            { questionId: 102, selectedAnswer: 'wrong', questionType: 'multiple_choice' }
          ]
        });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        message: '测验提交完成',
        score: 5,
        totalPoints: 10,
        accuracy: 50,
        correctCount: 1,
        totalQuestions: 2
      });
      expect(res.body.results[0]).toMatchObject({ questionId: 101, isCorrect: true, correctAnswer: 'goes' });
      expect(res.body.results[1].isCorrect).toBe(false);

      expect(conn.beginTransaction).toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalled();

      var allSubmittedSql = allSql() + '\n' + connSql.join('\n');

      // 审计 🟠-4：会话校验在事务内 FOR UPDATE 行锁；会话校验用 quiz_type 列；
      // 收尾 UPDATE 带状态守卫
      expect(allSubmittedSql).toContain('FOR UPDATE');
      expect(allSubmittedSql).toContain('quiz_type = "grammar"');
      expect(allSubmittedSql).toContain('UPDATE quiz_sessions SET score');
      expect(allSubmittedSql).toContain('AND status = "in_progress"');

      // grammar_results INSERT 带上 NOT NULL 的 topic_id
      var resultInsert = conn.execute.mock.calls.filter(function (c) {
        return String(c[0]).indexOf('INSERT INTO grammar_results') !== -1;
      });
      expect(resultInsert).toHaveLength(2);
      expect(resultInsert[0][1]).toEqual([7, 101, 1, 'goes', 1, 0]);
      expect(resultInsert[1][1]).toEqual([7, 102, 2, 'wrong', 0, 0]);

      // 每触及主题：grammar_progress + grammar_stats 聚合 + accuracy 重算
      var progressUpsert = conn.execute.mock.calls.filter(function (c) {
        return String(c[0]).indexOf('INSERT INTO grammar_progress') !== -1;
      });
      expect(progressUpsert).toHaveLength(2);
      var statsUpsert = conn.execute.mock.calls.filter(function (c) {
        return String(c[0]).indexOf('INSERT INTO grammar_stats') !== -1;
      });
      expect(statsUpsert).toHaveLength(2);
      expect(statsUpsert[0][1]).toEqual([7, '1', 1, 1, 1, 1]);

      expect(allSubmittedSql).toContain('UPDATE grammar_progress SET accuracy');

      expectNoPhantom(allSubmittedSql);
    });

    it('会话不存在或已结束：事务内 FOR UPDATE 查无此行 → 回滚返回 404', async function () {
      var connSql = [];
      var conn = makeConn({ 'FROM quiz_sessions WHERE id': [] }, connSql);
      pool.getConnection.mockResolvedValue(conn);

      var res = await request(buildApp())
        .post('/api/grammar/quiz/999/submit')
        .send({ answers: [{ questionId: 101, selectedAnswer: 'goes' }] });

      expect(res.status).toBe(404);
      expect(conn.beginTransaction).toHaveBeenCalled();
      expect(conn.rollback).toHaveBeenCalled();
      expect(conn.commit).not.toHaveBeenCalled();
    });

    it('审计 🟠-3：answers 超过 50 条上限 → 400，不开事务', async function () {
      var answers = [];
      for (var i = 0; i < 51; i++) answers.push({ questionId: 100 + i, selectedAnswer: 'x' });

      var res = await request(buildApp())
        .post('/api/grammar/quiz/55/submit')
        .send({ answers: answers });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('上限');
      expect(pool.getConnection).not.toHaveBeenCalled();
    });

    it('审计 🟠-4：重复 questionId → 400（防同题重复刷 XP），不开事务', async function () {
      var res = await request(buildApp())
        .post('/api/grammar/quiz/55/submit')
        .send({
          answers: [
            { questionId: 101, selectedAnswer: 'goes' },
            { questionId: 101, selectedAnswer: 'goes' }
          ]
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('答案与题目数不符');
      expect(pool.getConnection).not.toHaveBeenCalled();
    });

    it('审计 🟠-4：去重后数量超过会话 total_questions → 400 回滚', async function () {
      var connSql = [];
      var conn = makeConn({
        'FROM quiz_sessions WHERE id': [{ id: 55, user_id: 7, quiz_type: 'grammar', status: 'in_progress', total_questions: 1 }]
      }, connSql);
      pool.getConnection.mockResolvedValue(conn);

      var res = await request(buildApp())
        .post('/api/grammar/quiz/55/submit')
        .send({
          answers: [
            { questionId: 101, selectedAnswer: 'goes' },
            { questionId: 102, selectedAnswer: 'went' }
          ]
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('答案与题目数不符');
      expect(conn.rollback).toHaveBeenCalled();
      expect(conn.commit).not.toHaveBeenCalled();
      // 未触达任何题目写入
      expect(connSql.join('\n')).not.toContain('INSERT INTO grammar_results');
    });

    it('审计 🟠-4：收尾 UPDATE 状态守卫未命中（affectedRows=0，并发双提交）→ 409 回滚、不发 XP', async function () {
      var connSql = [];
      var conn = makeConn({
        'FROM quiz_sessions WHERE id': [{ id: 55, user_id: 7, quiz_type: 'grammar', status: 'in_progress', total_questions: 1 }],
        'WHERE id IN': [{ id: 101, topic_id: 1, correct_answer: 'goes', xp_reward: 5 }],
        'UPDATE quiz_sessions SET score': { affectedRows: 0 }
      }, connSql);
      pool.getConnection.mockResolvedValue(conn);

      var res = await request(buildApp())
        .post('/api/grammar/quiz/55/submit')
        .send({ answers: [{ questionId: 101, selectedAnswer: 'goes' }] });

      expect(res.status).toBe(409);
      expect(conn.rollback).toHaveBeenCalled();
      expect(conn.commit).not.toHaveBeenCalled();
      expect(connSql.join('\n')).not.toContain('UPDATE user_profiles');
    });

    it('审计 🟠-4 降级校验：会话按主题抽题时，他题 topic_id 不一致 → 跳过不计 XP', async function () {
      var connSql = [];
      var conn = makeConn({
        'FROM quiz_sessions WHERE id': [{ id: 55, user_id: 7, quiz_type: 'grammar', status: 'in_progress', total_questions: 2, topic_id: 1 }],
        'WHERE id IN': [
          { id: 101, topic_id: 1, correct_answer: 'goes', xp_reward: 5 },
          { id: 999, topic_id: 9, correct_answer: 'x', xp_reward: 50 }
        ],
        'UPDATE quiz_sessions SET score': { affectedRows: 1 }
      }, connSql);
      pool.getConnection.mockResolvedValue(conn);

      var res = await request(buildApp())
        .post('/api/grammar/quiz/55/submit')
        .send({
          answers: [
            { questionId: 101, selectedAnswer: 'goes' },
            { questionId: 999, selectedAnswer: 'x' }
          ]
        });

      expect(res.status).toBe(200);
      // 高分题被丢弃：只有 101 计分
      expect(res.body.totalPoints).toBe(5);
      expect(res.body.correctCount).toBe(1);
      expect(res.body.results).toHaveLength(1);
    });

    it('审计 🟡-15：sentence_ordering 的 userAnswer 为畸形 JSON → 按答错计（200），不 500', async function () {
      var connSql = [];
      var conn = makeConn({
        'FROM quiz_sessions WHERE id': [{ id: 55, user_id: 7, quiz_type: 'grammar', status: 'in_progress', total_questions: 1 }],
        'WHERE id IN': [{ id: 101, topic_id: 1, correct_answer: '["I","go"]', xp_reward: 5 }],
        'UPDATE quiz_sessions SET score': { affectedRows: 1 }
      }, connSql);
      pool.getConnection.mockResolvedValue(conn);

      var res = await request(buildApp())
        .post('/api/grammar/quiz/55/submit')
        .send({ answers: [{ questionId: 101, selectedAnswer: 'not-json{{{', questionType: 'sentence_ordering' }] });

      expect(res.status).toBe(200);
      expect(res.body.results[0].isCorrect).toBe(false);
      expect(conn.commit).toHaveBeenCalled();
    });

    it('事务中途失败：rollback 后交给错误中间件（不吞错）', async function () {
      var conn = makeConn({
        'FROM quiz_sessions WHERE id': [{ id: 55, user_id: 7, status: 'in_progress', total_questions: 1 }],
        'WHERE id IN': [{ id: 101, topic_id: 1, correct_answer: 'goes', xp_reward: 5 }]
      }, []);
      conn.execute.mockImplementation(function (sql) {
        if (String(sql).indexOf('INSERT INTO grammar_results') !== -1) {
          return Promise.reject(new Error('ER_NO_SUCH_TABLE'));
        }
        return ok([]);
      });
      pool.getConnection.mockResolvedValue(conn);

      var res = await request(buildApp())
        .post('/api/grammar/quiz/55/submit')
        .send({ answers: [{ questionId: 101, selectedAnswer: 'goes' }] });

      expect(res.status).toBe(500); // next(err) → express 默认错误处理
      expect(conn.rollback).toHaveBeenCalled();
      expect(conn.commit).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/grammar/stats（委托 GrammarService.getStats）', function () {
    it('返回 service 的 { overview, byTopic, recentActivity, accuracyTrend, weakAreas }', async function () {
      var conn = makeConn({
        'overall_accuracy': [{ total_correct: 5, total_attempted: 10, topics_practiced: 2, overall_accuracy: 50 }],
        'gs.total >= 3': [{ topic: '2', correct: 1, total: 4, accuracy: 25 }],
        'FROM grammar_stats gs': [{ topic: '1', correct: 3, total: 5, accuracy: 60, title: 'Present Simple', category: 'tenses', level: 'beginner' }],
        'DATE(gr.created_at)': [{ date: '2026-09-19', attempts: 5, correct: 3, accuracy: 60 }]
      }, []);
      pool.getConnection.mockResolvedValue(conn);

      var res = await request(buildApp()).get('/api/grammar/stats');
      expect(res.status).toBe(200);
      expect(res.body.overview.total_attempted).toBe(10);
      expect(res.body.byTopic[0].title).toBe('Present Simple');
      expect(res.body.accuracyTrend).toHaveLength(1);
      expect(res.body.weakAreas[0].accuracy).toBe(25);
      expectNoPhantom(allSql());
    });

    it('service 失败（如 DB 不可用）映射 500 而非崩溃', async function () {
      pool.getConnection.mockRejectedValue(new Error('connect ECONNREFUSED'));

      var res = await request(buildApp()).get('/api/grammar/stats');
      expect(res.status).toBe(500);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('GET /api/grammar/progress（grammar_results 真实表）', function () {
    it('返回 { range, dailyTrend, topicMastery, improvementByType }，首答以 MIN(id) 判定', async function () {
      stubExecute({
        'GROUP BY DATE(gr.created_at)': [{ date: '2026-09-19', attempts: 4, correct: 3, accuracy: 75 }],
        'mastered_exercises': [{ title: 'Present Simple', category: 'tenses', total_attempts: 4, overall_accuracy: 75, mastered_exercises: 3, total_exercises_in_topic: 3 }],
        'MIN(id) AS first_id': [{ question_type: 'multiple_choice', first_attempt_acc: 60, retry_acc: 80 }]
      });

      var res = await request(buildApp()).get('/api/grammar/progress?range=30days');
      expect(res.status).toBe(200);
      expect(res.body.range).toBe('30days');
      expect(res.body.dailyTrend[0].accuracy).toBe(75);
      expect(res.body.topicMastery[0].total_exercises_in_topic).toBe(3);
      expect(res.body.improvementByType[0].question_type).toBe('multiple_choice');
      expect(allSql()).toContain('INTERVAL 30 DAY');
      expect(allSql()).toContain('MIN(id) AS first_id');
      expectNoPhantom(allSql());
    });
  });

  describe('GET /api/grammar/recommendations（grammar_results + gt.category）', function () {
    it('有薄弱主题：推荐该主题下未答对的题，LIMIT 字符串绑定', async function () {
      stubExecute({
        'HAVING attempts >= 3': [
          { topic_id: 1, title: 'Present Simple', level: 'beginner', category: 'tenses', attempts: 5, correct: 2, accuracy: 40 }
        ],
        'ORDER BY RAND() LIMIT ?': [
          { id: 12, question_text: 'They ___ pizza.', question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, topic_id: 1, topic_title: 'Present Simple' }
        ]
      });

      var res = await request(buildApp()).get('/api/grammar/recommendations?limit=8');
      expect(res.status).toBe(200);
      expect(res.body.weakTopics).toHaveLength(1);
      expect(res.body.weakTopics[0].category).toBe('tenses');
      expect(res.body.recommendedExercises[0].xp_reward).toBe(5);
      expect(res.body.message).toContain('推荐');

      // 第二条 SQL 参数：weakTopicIds + userId + 字符串 limit
      expect(pool.execute.mock.calls[1][1]).toEqual([1, 7, '8']);
      expectNoPhantom(allSql());
    });

    it('无薄弱数据：降级推荐 easy 难度未做过的新题', async function () {
      stubExecute({
        'HAVING attempts >= 3': [],
        'ORDER BY ge.difficulty ASC, RAND()': [
          { id: 11, question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, topic_id: 1 }
        ]
      });

      var res = await request(buildApp()).get('/api/grammar/recommendations');
      expect(res.status).toBe(200);
      expect(res.body.weakTopics).toEqual([]);
      expect(res.body.recommendedExercises).toHaveLength(1);
      expect(allSql()).toContain('ge.difficulty = "easy"');
      expectNoPhantom(allSql());
    });
  });

  describe('GET /api/grammar/search（limit 钳制 ≤ 50）', function () {
    it('审计 🟡-15：limit=999 钳到 20，limit=5 原样透传', async function () {
      stubQuery({ 'FROM grammar_topics': [{ id: 1, title: 'Present Simple', description: '', level: 'beginner', category: 'tenses', icon: '', exercise_count: 3 }] });

      var res = await request(buildApp()).get('/api/grammar/search?q=present&limit=999');
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(1);
      // _searchGrammarTopics 的 pool.query 参数：[term, term, limit]
      expect(pool.query.mock.calls[0][1][2]).toBe(20);

      pool.query.mockReset();
      stubQuery({ 'FROM grammar_topics': [{ id: 1, title: 'Present Simple' }] });
      var res2 = await request(buildApp()).get('/api/grammar/search?q=present&limit=5');
      expect(res2.status).toBe(200);
      expect(pool.query.mock.calls[0][1][2]).toBe(5);
    });
  });

  describe('源码级防回归：路由/服务代码不含幻影表名/列名', function () {
    var stripComments = function (source) {
      return source
        .replace(/\/\*[\s\S]*?\*\//g, '')  // block comments
        .replace(/\/\/.*$/gm, '');          // line comments
    };

    it('routes/grammar.js 的代码（剔除注释）不引用幻影表/列', function () {
      var codeOnly = stripComments(fs.readFileSync(path.join(__dirname, '..', 'routes', 'grammar.js'), 'utf8'));
      for (var i = 0; i < PHANTOM_TABLES.length; i++) {
        expect(codeOnly).not.toContain(PHANTOM_TABLES[i]);
      }
      for (var j = 0; j < PHANTOM_COLUMN_RE.length; j++) {
        expect(codeOnly).not.toMatch(PHANTOM_COLUMN_RE[j]);
      }
    });

    it('services/grammar.service.js 的代码（剔除注释）不引用幻影表/列', function () {
      var codeOnly = stripComments(fs.readFileSync(path.join(__dirname, '..', 'services', 'grammar.service.js'), 'utf8'));
      for (var i = 0; i < PHANTOM_TABLES.length; i++) {
        expect(codeOnly).not.toContain(PHANTOM_TABLES[i]);
      }
      for (var j = 0; j < PHANTOM_COLUMN_RE.length; j++) {
        expect(codeOnly).not.toMatch(PHANTOM_COLUMN_RE[j]);
      }
    });
  });
});
