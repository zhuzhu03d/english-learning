'use strict';

/* /api/grammar 路由测试（mock 范式参照 state-route.test.js + mock-d1.js）
 * 覆盖：
 *   - topics / topics/:id / categories / exercises / quiz start → submit 判分全流程
 *   - 重复提交拒绝（已完结会话 404；并发双提交占位 UPDATE 未命中 409）
 *   - 事务重设计点：占位条件 UPDATE + affectedRows 检查先行；明细/聚合走
 *     db.d1.batch 原子写（batchCalls 断言）；batch 失败补偿回退会话且不发 XP
 *   - SQL 方言断言：ON CONFLICT DO UPDATE / datetime('now') / RANDOM()，
 *     无 ON DUPLICATE KEY / NOW() / RAND()
 *   - 答案字段不泄漏：列表端点 SQL 无 correct_answer，sampleExercises 行已剥离
 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var { createDb } = require('../src/config/database');
var grammarRoutes = require('../src/routes/grammar');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';
var USER_ID = 7;

function buildApp() {
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(c.env.DB));
    await next();
  });
  app.route('/api/grammar', grammarRoutes);
  app.onError(function(err, c) {
    console.error('[test]', c.req.method, c.req.path, err && err.message);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return app;
}

async function authedRequest(method, path, body) {
  var token = await signToken({ userId: USER_ID, username: 'alice', role: 'user' }, SECRET, 3600);
  var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return init;
}

/* 基础路由表（各 describe 用 concat 扩展） */
function baseRoutes() {
  return [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /UPDATE user_profiles SET xp/, result: ok.update(1) }
  ];
}

function allRecordedSql(binding) {
  return binding.calls.concat(binding.batchCalls).map(function(x) { return x.sql; }).join('\n');
}

describe('GET /api/grammar/topics', function() {
  test('返回 { success, topics }，走 grammar_topics + grammar_progress', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /FROM grammar_topics gt\s+LEFT JOIN grammar_progress/, result: ok.select([
        { id: 1, title: 'Present Simple', level: 'beginner', category: 'tenses', icon: '⏰', exercise_count: 3, exercises_completed: 2, correct_count: 2, accuracy: 100, last_practiced: '2026-09-19 10:00:00' }
      ]) }
    ]));
    var res = await buildApp().request('/api/grammar/topics', await authedRequest('GET', '/api/grammar/topics'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.topics[0].category).toBe('tenses');
    // level 过滤参数绑定在 userId 之后
    expect(env.binding.calls.filter(function(x) { return /FROM grammar_topics gt/.test(x.sql); })[0].params)
      .toEqual([USER_ID]);
  });

  test('level 白名单过滤进 WHERE', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /FROM grammar_topics gt\s+LEFT JOIN grammar_progress/, result: ok.select([]) }
    ]));
    await buildApp().request('/api/grammar/topics?level=beginner', await authedRequest('GET', '/api/grammar/topics'), env.env);
    var call = env.binding.calls.filter(function(x) { return /FROM grammar_topics gt/.test(x.sql); })[0];
    expect(call.sql).toContain('WHERE gt.level = ?');
    expect(call.params).toEqual([USER_ID, 'beginner']);
  });
});

describe('GET /api/grammar/topics/:id', function() {
  function topicEnv() {
    return makeEnv(baseRoutes().concat([
      { match: /FROM grammar_topics gt\s+LEFT JOIN grammar_progress gp/, result: ok.select([
        { id: 1, title: 'Present Simple', level: 'beginner', category: 'tenses' }
      ]) },
      { match: /FROM grammar_rules/, result: ok.select([{ id: 3, title: '基本结构', content: '...', example: '...', order_index: 0 }]) },
      { match: /FROM grammar_exercises\s+WHERE topic_id/, result: ok.select([
        { id: 11, question_type: 'multiple_choice', question_text: 'She ___ to school.', options: '["go","goes"]', correct_answer: 'goes', difficulty: 'easy', hint: null }
      ]) },
      { match: /FROM grammar_results WHERE user_id = \? AND topic_id/, result: ok.select([{ total_attempts: 2, avg_score: 100, correct_count: 2 }]) }
    ]));
  }

  test('详情 + rules/sampleExercises + userProgress；sampleExercises 剥离 correct_answer（审计 🟠-7）', async function() {
    var env = topicEnv();
    var res = await buildApp().request('/api/grammar/topics/1', await authedRequest('GET', '/api/grammar/topics/1'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.title).toBe('Present Simple');
    expect(body.rules).toHaveLength(1);
    expect(body.sampleExercises[0].question_type).toBe('multiple_choice');
    expect(body.sampleExercises[0]).not.toHaveProperty('correct_answer');
    expect(body.userProgress.total_attempts).toBe(2);
    var call = env.binding.calls.filter(function(x) { return /FROM grammar_results WHERE user_id/.test(x.sql); })[0];
    expect(call.params).toEqual([USER_ID, 1]);
  });

  test('非法 ID 400', async function() {
    var env = topicEnv();
    var res = await buildApp().request('/api/grammar/topics/abc', await authedRequest('GET', '/api/grammar/topics/abc'), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('无效的语法主题 ID');
  });

  test('主题不存在 404 Topic not found', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /FROM grammar_topics gt\s+LEFT JOIN grammar_progress gp/, result: ok.select([]) }
    ]));
    var res = await buildApp().request('/api/grammar/topics/999', await authedRequest('GET', '/api/grammar/topics/999'), env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('Topic not found');
  });
});

describe('GET /api/grammar/categories', function() {
  test('返回 { categories }，按 category 分组聚合', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /GROUP BY gt\.category/, result: ok.select([
        { category: 'tenses', topic_count: 3, min_level: 'beginner', max_level: 'intermediate' }
      ]) }
    ]));
    var res = await buildApp().request('/api/grammar/categories', await authedRequest('GET', '/api/grammar/categories'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.categories[0]).toEqual({ category: 'tenses', topic_count: 3, min_level: 'beginner', max_level: 'intermediate' });
    expect(allRecordedSql(env.binding)).toContain('FROM grammar_topics gt GROUP BY gt.category');
  });
});

describe('GET /api/grammar/exercises', function() {
  function exEnv() {
    return makeEnv(baseRoutes().concat([
      { match: /SELECT COUNT\(\*\) AS total FROM grammar_exercises/, result: ok.select([{ total: 18 }]) },
      { match: /FROM grammar_exercises ge\s+LEFT JOIN grammar_topics/, result: ok.select([
        { id: 11, question_text: 'She ___ to school.', question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, topic_id: 1, topic_title: 'Present Simple', topic_category: 'tenses', user_answered_correctly: 1, user_last_answer: 'goes' }
      ]) }
    ]));
  }

  test('分页结构 + LIMIT/OFFSET 数字绑定 + 列表 SQL 无 correct_answer（答案不泄漏）', async function() {
    var env = exEnv();
    var res = await buildApp().request('/api/grammar/exercises', await authedRequest('GET', '/api/grammar/exercises'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.exercises[0].xp_reward).toBe(5);
    expect(body.exercises[0].user_last_answer).toBe('goes');
    expect(body.pagination).toEqual({ page: 1, limit: 15, total: 18, totalPages: 2 });

    var dataCall = env.binding.calls.filter(function(x) { return /FROM grammar_exercises ge\s+LEFT JOIN/.test(x.sql); })[0];
    expect(dataCall.params).toEqual([USER_ID, USER_ID, 15, 0]); // D1 数字绑定
    expect(dataCall.sql).not.toContain('correct_answer');
    expect(dataCall.sql).toContain("CASE ge.difficulty WHEN 'easy' THEN 0"); // FIELD() → CASE
  });

  test('topicId/type/difficulty 过滤进 WHERE', async function() {
    var env = exEnv();
    var res = await buildApp().request('/api/grammar/exercises?topicId=1&type=multiple_choice&difficulty=easy', await authedRequest('GET', '/api/grammar/exercises'), env.env);
    expect(res.status).toBe(200);
    var dataCall = env.binding.calls.filter(function(x) { return /FROM grammar_exercises ge\s+LEFT JOIN/.test(x.sql); })[0];
    expect(dataCall.params).toEqual([USER_ID, USER_ID, 1, 'multiple_choice', 'easy', 15, 0]);
  });
});

describe('POST /api/grammar/quiz/start', function() {
  function startEnv(questions) {
    return makeEnv(baseRoutes().concat([
      { match: /FROM grammar_exercises ge\s+WHERE ge\.is_active/, result: ok.select(questions) },
      { match: /INSERT INTO quiz_sessions/, result: ok.insert(55) }
    ]));
  }

  var threeQs = [
    { id: 11, question_text: 'She ___ to school.', question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, options: '["go","goes"]', topic_id: 1 },
    { id: 12, question_text: 'They ___ pizza.', question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, options: '["eat"]', topic_id: 1 },
    { id: 13, question_text: 'He ___ not like coffee.', question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, options: '["does"]', topic_id: 1 }
  ];

  test('201 { sessionId, totalQuestions, timeLimit, questions }（camelCase、无 correct_answer）', async function() {
    var env = startEnv(threeQs);
    var res = await buildApp().request('/api/grammar/quiz/start', await authedRequest('POST', '/api/grammar/quiz/start', { topicId: 1, questionCount: 3, difficulty: 'easy' }), env.env);
    expect(res.status).toBe(201);
    var body = await res.json();
    expect(body.sessionId).toBe(55); // insertId ← meta.last_row_id
    expect(body.totalQuestions).toBe(3);
    expect(body.timeLimit).toBe(180);
    expect(body.questions[0]).toEqual({
      id: 11, questionText: 'She ___ to school.', questionType: 'multiple_choice',
      difficulty: 'easy', xpReward: 5, options: '["go","goes"]', topicId: 1
    });
    expect(JSON.stringify(body)).not.toContain('correct_answer');

    var select = env.binding.calls.filter(function(x) { return /FROM grammar_exercises ge/.test(x.sql); })[0];
    expect(select.sql).toContain('ORDER BY RANDOM()'); // RAND() → RANDOM()
    expect(select.params[select.params.length - 1]).toBe(3); // D1 数字绑定
    var insert = env.binding.calls.filter(function(x) { return /INSERT INTO quiz_sessions/.test(x.sql); })[0];
    expect(insert.sql).toContain("datetime('now')");
    expect(insert.sql).toContain('quiz_type');
  });

  test('题目不足 400', async function() {
    var env = startEnv([{ id: 11, question_type: 'multiple_choice', xp_reward: 5 }]);
    var res = await buildApp().request('/api/grammar/quiz/start', await authedRequest('POST', '/api/grammar/quiz/start', { topicId: 1, questionCount: 10 }), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('没有足够的题目');
  });

  test('questionCount 越界 400；types 白名单外 400；types 超 10 个 400', async function() {
    var env = startEnv(threeQs);
    var app = buildApp();

    var r1 = await app.request('/api/grammar/quiz/start', await authedRequest('POST', '/api/grammar/quiz/start', { questionCount: 2 }), env.env);
    expect(r1.status).toBe(400);
    expect((await r1.json()).error).toContain('3-50');

    var r2 = await app.request('/api/grammar/quiz/start', await authedRequest('POST', '/api/grammar/quiz/start', { questionCount: 3, types: ['multiple_choice', 'sql_injection'] }), env.env);
    expect(r2.status).toBe(400);
    expect((await r2.json()).error).toContain('无效的题目类型');

    var types = [];
    for (var i = 0; i < 11; i++) types.push('multiple_choice');
    var r3 = await app.request('/api/grammar/quiz/start', await authedRequest('POST', '/api/grammar/quiz/start', { questionCount: 3, types: types }), env.env);
    expect(r3.status).toBe(400);
    expect((await r3.json()).error).toContain('1-10');
  });

  test('types 白名单内多类型进 IN 过滤', async function() {
    var env = startEnv(threeQs);
    var res = await buildApp().request('/api/grammar/quiz/start', await authedRequest('POST', '/api/grammar/quiz/start', { topicId: 1, questionCount: 3, types: ['multiple_choice', 'fill_blank', 'sentence_ordering', 'error_correction'] }), env.env);
    expect(res.status).toBe(201);
    var select = env.binding.calls.filter(function(x) { return /FROM grammar_exercises ge/.test(x.sql); })[0];
    expect(select.params).toEqual([1, 'multiple_choice', 'fill_blank', 'sentence_ordering', 'error_correction', 3]);
  });
});

describe('POST /api/grammar/quiz/:sessionId/submit（事务重设计）', function() {
  var sessionRow = { id: 55, user_id: USER_ID, quiz_type: 'grammar', status: 'in_progress', total_questions: 2, topic_id: null };
  var twoExercises = [
    { id: 101, topic_id: 1, question_type: 'multiple_choice', correct_answer: 'goes', xp_reward: 5 },
    { id: 102, topic_id: 2, question_type: 'multiple_choice', correct_answer: 'went', xp_reward: 5 }
  ];

  function submitEnv(opts) {
    opts = opts || {};
    return makeEnv(baseRoutes().concat([
      { match: /FROM quiz_sessions WHERE id = \? AND user_id/, result: ok.select(opts.session === undefined ? [sessionRow] : opts.session) },
      { match: /FROM grammar_exercises WHERE id IN/, result: ok.select(opts.exercises || twoExercises) },
      { match: /UPDATE quiz_sessions SET score/, result: ok.update(opts.sessionUpdAffected === undefined ? 1 : opts.sessionUpdAffected) },
      { match: /UPDATE quiz_sessions SET status = 'in_progress'/, result: ok.update(1) }, // 补偿
      // batch 内语句
      { match: /INSERT INTO grammar_results/, result: ok.update(1) },
      { match: /INSERT INTO grammar_progress/, result: ok.update(1) },
      { match: /INSERT INTO grammar_stats/, result: ok.update(1) },
      { match: /UPDATE grammar_progress SET accuracy/, result: ok.update(1) },
      { match: /INSERT INTO learning_activities/, result: ok.update(1) }
    ].concat(opts.extra || [])));
  }

  var goodAnswers = {
    timeSpent: 90,
    answers: [
      { questionId: 101, selectedAnswer: 'goes', questionType: 'multiple_choice' },
      { questionId: 102, selectedAnswer: 'wrong', questionType: 'multiple_choice' }
    ]
  };

  test('判分全流程：占位条件 UPDATE 先行 → batch 原子写明细+聚合 → XpService 发 XP', async function() {
    var env = submitEnv();
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', goodAnswers), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body).toMatchObject({
      message: '测验提交完成',
      score: 5,
      totalPoints: 10,
      accuracy: 50,
      correctCount: 1,
      totalQuestions: 2,
      xpEarned: 10 // 5 + (accuracy 50 → +5)
    });
    expect(body.results[0]).toMatchObject({ questionId: 101, isCorrect: true, correctAnswer: 'goes', xpEarned: 5 });
    expect(body.results[1].isCorrect).toBe(false);

    var calls = env.binding.calls;
    var batch = env.binding.batchCalls;

    // 占位条件 UPDATE 在先且带状态守卫；明细不落散 execute，全在 batch
    var updIdx = calls.findIndex(function(x) { return /UPDATE quiz_sessions SET score/.test(x.sql); });
    var xpIdx = calls.findIndex(function(x) { return /UPDATE user_profiles SET xp/.test(x.sql); });
    expect(updIdx).toBeGreaterThan(-1);
    expect(calls[updIdx].sql).toContain("AND status = 'in_progress'");
    expect(calls[updIdx].params).toEqual([5, 1, 55, USER_ID]);
    expect(calls.filter(function(x) { return /INSERT INTO grammar_results/.test(x.sql); })).toHaveLength(0);
    expect(xpIdx).toBeGreaterThan(updIdx); // XpService 在占位之后

    // batch 内：2 条明细 + 每主题 progress/stats upsert + accuracy 重算 + 活动日志
    var resultInserts = batch.filter(function(x) { return /INSERT INTO grammar_results/.test(x.sql); });
    expect(resultInserts).toHaveLength(2);
    expect(resultInserts[0].params).toEqual([USER_ID, 101, 1, 'goes', 1, 0]);
    expect(resultInserts[1].params).toEqual([USER_ID, 102, 2, 'wrong', 0, 0]);
    var progressUpserts = batch.filter(function(x) { return /INSERT INTO grammar_progress/.test(x.sql); });
    expect(progressUpserts).toHaveLength(2);
    var statsUpserts = batch.filter(function(x) { return /INSERT INTO grammar_stats/.test(x.sql); });
    expect(statsUpserts).toHaveLength(2);
    expect(statsUpserts[0].params).toEqual([USER_ID, '1', 1, 1, 1, 1]);
    var accRecalc = batch.filter(function(x) { return /UPDATE grammar_progress SET accuracy/.test(x.sql); });
    expect(accRecalc).toHaveLength(1);
    expect(accRecalc[0].params).toEqual([USER_ID, 1, 2]);
    var activity = batch.filter(function(x) { return /INSERT INTO learning_activities/.test(x.sql); });
    expect(activity).toHaveLength(1);
    expect(JSON.parse(activity[0].params[4])).toMatchObject({ score: 5, accuracy: 50, correctCount: 1, xpEarned: 10, timeSpent: 90 });

    // 方言断言
    var all = allRecordedSql(env.binding);
    expect(all).not.toContain('ON DUPLICATE KEY');
    expect(all).not.toContain('NOW()');
    expect(all).not.toMatch(/\bRAND\(/);
    expect(all).toContain('ON CONFLICT(user_id, topic_id) DO UPDATE');
    expect(all).toContain('ON CONFLICT(user_id, topic) DO UPDATE');
    expect(all).toContain("datetime('now')");
  });

  test('重复提交拒绝：已完结会话（SELECT 查无 in_progress 行）→ 404', async function() {
    var env = submitEnv({ session: [] });
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', goodAnswers), env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('测验会话不存在或已结束');
    expect(env.binding.batchCalls).toHaveLength(0);
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp/.test(x.sql); })).toHaveLength(0);
  });

  test('并发双提交：占位 UPDATE affectedRows=0 → 409，不发 XP、不写明细', async function() {
    var env = submitEnv({ sessionUpdAffected: 0 });
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', goodAnswers), env.env);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('测验会话状态已变更，请勿重复提交');
    expect(env.binding.batchCalls).toHaveLength(0);
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp/.test(x.sql); })).toHaveLength(0);
  });

  test('batch 失败：补偿回退会话（等价 rollback），500 且不发 XP', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /FROM quiz_sessions WHERE id = \? AND user_id/, result: ok.select([sessionRow]) },
      { match: /FROM grammar_exercises WHERE id IN/, result: ok.select(twoExercises) },
      { match: /UPDATE quiz_sessions SET score/, result: ok.update(1) },
      { match: /UPDATE quiz_sessions SET status = 'in_progress'/, result: ok.update(1) },
      // batch 内 grammar_results 明细语句抛错 → batch 整体拒绝（原子）
      { match: /INSERT INTO grammar_results/, result: function() { throw new Error('ER_NO_SUCH_TABLE'); } },
      { match: /INSERT INTO grammar_progress/, result: ok.update(1) },
      { match: /INSERT INTO grammar_stats/, result: ok.update(1) },
      { match: /INSERT INTO learning_activities/, result: ok.update(1) }
    ]));
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', goodAnswers), env.env);
    expect(res.status).toBe(500);
    // 补偿执行：会话回 in_progress
    expect(env.binding.calls.filter(function(x) { return /UPDATE quiz_sessions SET status = 'in_progress'/.test(x.sql); })).toHaveLength(1);
    // 未发 XP
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp/.test(x.sql); })).toHaveLength(0);
  });

  test('answers > 50 条 400，不触库', async function() {
    var env = submitEnv();
    var answers = [];
    for (var i = 0; i < 51; i++) answers.push({ questionId: 100 + i, selectedAnswer: 'x' });
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', { answers: answers }), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('上限');
    expect(env.binding.calls.filter(function(x) { return /FROM quiz_sessions WHERE id/.test(x.sql); })).toHaveLength(0);
    expect(env.binding.batchCalls).toHaveLength(0);
  });

  test('重复 questionId 400（防同题重复刷 XP），不触库', async function() {
    var env = submitEnv();
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', {
      answers: [
        { questionId: 101, selectedAnswer: 'goes' },
        { questionId: 101, selectedAnswer: 'goes' }
      ]
    }), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('答案与题目数不符');
    expect(env.binding.calls.filter(function(x) { return /FROM quiz_sessions WHERE id/.test(x.sql); })).toHaveLength(0);
  });

  test('去重后数量超过会话 total_questions 400（不进写段）', async function() {
    var env = submitEnv({ session: [Object.assign({}, sessionRow, { total_questions: 1 })] });
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', goodAnswers), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('答案与题目数不符');
    expect(env.binding.batchCalls).toHaveLength(0);
    expect(env.binding.calls.filter(function(x) { return /UPDATE quiz_sessions SET score/.test(x.sql); })).toHaveLength(0);
  });

  test('会话按主题抽题：他题 topic_id 不一致 → 跳过不计 XP', async function() {
    var env = submitEnv({
      session: [Object.assign({}, sessionRow, { topic_id: 1 })],
      exercises: [twoExercises[0], { id: 999, topic_id: 9, correct_answer: 'x', xp_reward: 50 }]
    });
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', {
      answers: [
        { questionId: 101, selectedAnswer: 'goes' },
        { questionId: 999, selectedAnswer: 'x' }
      ]
    }), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.totalPoints).toBe(5);
    expect(body.correctCount).toBe(1);
    expect(body.results).toHaveLength(1);
    expect(env.binding.batchCalls.filter(function(x) { return /INSERT INTO grammar_results/.test(x.sql); })).toHaveLength(1);
  });

  test('sentence_ordering 畸形 JSON → 按答错计（200 非 500）', async function() {
    var env = submitEnv({
      session: [Object.assign({}, sessionRow, { total_questions: 1 })],
      exercises: [{ id: 101, topic_id: 1, question_type: 'sentence_ordering', correct_answer: '["I","go"]', xp_reward: 5 }]
    });
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', {
      answers: [{ questionId: 101, selectedAnswer: 'not-json{{{', questionType: 'sentence_ordering' }]
    }), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).results[0].isCorrect).toBe(false);
  });

  test('判分防刷分：客户端伪报 questionType=fill_blank 对 multiple_choice 题不生效（服务端题型判错）', async function() {
    var env = submitEnv({
      session: [Object.assign({}, sessionRow, { total_questions: 1 })],
      exercises: [{ id: 101, topic_id: 1, question_type: 'multiple_choice', correct_answer: 'goes', xp_reward: 5 }]
    });
    // 'go' 在 fill_blank 宽松匹配下会命中（'goes'.indexOf('go') === 0），
    // 服务端按 multiple_choice 严格比较 → 判错；批查题目补取 question_type 列
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', {
      answers: [{ questionId: 101, selectedAnswer: 'go', questionType: 'fill_blank' }]
    }), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.results[0].isCorrect).toBe(false);
    expect(body.results[0].xpEarned).toBe(0);
    expect(body.correctCount).toBe(0);
    expect(allRecordedSql(env.binding)).toContain('SELECT id, topic_id, correct_answer, xp_reward, question_type FROM grammar_exercises');
  });

  test('fill_blank 垃圾答案判错：??? 清洗后为空串 / 单字符不借包含匹配蹭分', async function() {
    var env = submitEnv({
      session: [Object.assign({}, sessionRow, { total_questions: 2 })],
      exercises: [
        { id: 101, topic_id: 1, question_type: 'fill_blank', correct_answer: 'goes', xp_reward: 5 },
        { id: 102, topic_id: 1, question_type: 'fill_blank', correct_answer: 'goes', xp_reward: 5 }
      ]
    });
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', {
      answers: [
        { questionId: 101, selectedAnswer: '???' },
        { questionId: 102, selectedAnswer: 'g' }
      ]
    }), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.results[0].isCorrect).toBe(false); // '???' → userClean ''
    expect(body.results[1].isCorrect).toBe(false); // 'g' → userClean 长度 1
  });

  test('服务端题型生效：题库 fill_blank + 客户端伪报 multiple_choice，变体答案仍判对', async function() {
    var env = submitEnv({
      session: [Object.assign({}, sessionRow, { total_questions: 1 })],
      exercises: [{ id: 101, topic_id: 1, question_type: 'fill_blank', correct_answer: 'goes', xp_reward: 5 }]
    });
    // 'GOES!!' 严格比较判错，fill_blank 清洗后 'goes' 判对——以服务端题型为准
    var res = await buildApp().request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', {
      answers: [{ questionId: 101, selectedAnswer: 'GOES!!', questionType: 'multiple_choice' }]
    }), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.results[0].isCorrect).toBe(true);
    expect(body.results[0].xpEarned).toBe(5);
  });

  test('空 answers 400；非法会话 ID 400', async function() {
    var env = submitEnv();
    var app = buildApp();
    var r1 = await app.request('/api/grammar/quiz/55/submit', await authedRequest('POST', '/api/grammar/quiz/55/submit', {}), env.env);
    expect(r1.status).toBe(400);
    expect((await r1.json()).error).toBe('请提供答案');
    var r2 = await app.request('/api/grammar/quiz/abc/submit', await authedRequest('POST', '/api/grammar/quiz/abc/submit', { answers: [{ questionId: 1, selectedAnswer: 'x' }] }), env.env);
    expect(r2.status).toBe(400);
    expect((await r2.json()).error).toBe('无效的测验会话 ID');
  });
});

describe('GET /api/grammar/stats', function() {
  function statsEnv() {
    return makeEnv(baseRoutes().concat([
      { match: /ROUND\(SUM\(correct\) \* 100\.0 \/ NULLIF\(SUM\(total\), 0\), 1\)/, result: ok.select([{ total_correct: 5, total_attempted: 10, topics_practiced: 2, overall_accuracy: 50 }]) },
      { match: /LEFT JOIN grammar_topics gt ON gt\.title = gs\.topic OR/, result: ok.select([{ topic: '1', correct: 3, total: 5, accuracy: 60, title: 'Present Simple', category: 'tenses', level: 'beginner' }]) },
      { match: /FROM grammar_results gr\s+LEFT JOIN grammar_exercises ge ON ge\.id = gr\.exercise_id\s+LEFT JOIN grammar_topics gt/, result: ok.select([{ id: 1, is_correct: 1, time_spent: 10, created_at: '2026-11-06 08:00:00', question_type: 'multiple_choice', difficulty: 'easy', topic_title: 'Present Simple' }]) },
      { match: /datetime\('now', '-14 days'\)/, result: ok.select([{ date: '2026-11-06', attempts: 5, correct: 3, accuracy: 60 }]) },
      { match: /gs\.total >= 3/, result: ok.select([{ topic: '2', correct: 1, total: 4, accuracy: 25 }]) }
    ]));
  }

  test('返回 { overview, byTopic, recentActivity, accuracyTrend, weakAreas }', async function() {
    var env = statsEnv();
    var res = await buildApp().request('/api/grammar/stats', await authedRequest('GET', '/api/grammar/stats'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.overview.total_attempted).toBe(10);
    expect(body.byTopic[0].title).toBe('Present Simple');
    expect(body.recentActivity).toHaveLength(1);
    expect(body.accuracyTrend).toHaveLength(1);
    expect(body.weakAreas[0].accuracy).toBe(25);
    // CAST AS INTEGER 方言（旧 AS UNSIGNED）
    expect(allRecordedSql(env.binding)).toContain('CAST(gs.topic AS INTEGER)');
    // 整数除法防回归：* 100.0
    expect(allRecordedSql(env.binding)).toContain('SUM(correct) * 100.0');
  });

  test('service 失败映射 500', async function() {
    var env = makeEnv(baseRoutes()); // 无 stats 路由 → mock 抛错 → service catch
    var res = await buildApp().request('/api/grammar/stats', await authedRequest('GET', '/api/grammar/stats'), env.env);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('Failed to get grammar stats');
  });
});

describe('GET /api/grammar/progress', function() {
  test('返回 { range, dailyTrend, topicMastery, improvementByType }，MIN(id) 判首答', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /GROUP BY date\(gr\.created_at\)/, result: ok.select([{ date: '2026-11-06', attempts: 4, correct: 3, accuracy: 75 }]) },
      { match: /mastered_exercises/, result: ok.select([{ title: 'Present Simple', category: 'tenses', total_attempts: 4, overall_accuracy: 75, mastered_exercises: 3, total_exercises_in_topic: 3 }]) },
      { match: /MIN\(id\) AS first_id/, result: ok.select([{ question_type: 'multiple_choice', first_attempt_acc: 60, retry_acc: 80 }]) }
    ]));
    var res = await buildApp().request('/api/grammar/progress?range=30days', await authedRequest('GET', '/api/grammar/progress?range=30days'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.range).toBe('30days');
    expect(body.dailyTrend[0].accuracy).toBe(75);
    expect(body.topicMastery[0].total_exercises_in_topic).toBe(3);
    expect(body.improvementByType[0].question_type).toBe('multiple_choice');
    var all = allRecordedSql(env.binding);
    expect(all).toContain("datetime('now', '-30 days')"); // DATE_SUB(NOW(), INTERVAL 30 DAY)
    expect(all).toContain('MIN(id) AS first_id');
  });
});

describe('GET /api/grammar/recommendations', function() {
  test('有薄弱主题：推荐该主题未答对的题', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /HAVING attempts >= 3/, result: ok.select([{ topic_id: 1, title: 'Present Simple', level: 'beginner', category: 'tenses', attempts: 5, correct: 2, accuracy: 40 }]) },
      { match: /ORDER BY RANDOM\(\) LIMIT \?/, result: ok.select([{ id: 12, question_text: 'They ___ pizza.', question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, topic_id: 1, topic_title: 'Present Simple' }]) }
    ]));
    var res = await buildApp().request('/api/grammar/recommendations?limit=8', await authedRequest('GET', '/api/grammar/recommendations?limit=8'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.weakTopics[0].category).toBe('tenses');
    expect(body.recommendedExercises[0].xp_reward).toBe(5);
    expect(body.message).toContain('推荐');
    var recCall = env.binding.calls.filter(function(x) { return /ORDER BY RANDOM\(\) LIMIT \?/.test(x.sql); })[0];
    expect(recCall.params).toEqual([1, USER_ID, 8]);
  });

  test('无薄弱数据：降级 easy 难度新题', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /HAVING attempts >= 3/, result: ok.select([]) },
      { match: /ORDER BY ge\.difficulty ASC, RANDOM\(\)/, result: ok.select([{ id: 11, question_type: 'multiple_choice', difficulty: 'easy', xp_reward: 5, topic_id: 1 }]) }
    ]));
    var res = await buildApp().request('/api/grammar/recommendations', await authedRequest('GET', '/api/grammar/recommendations'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.weakTopics).toEqual([]);
    expect(body.recommendedExercises).toHaveLength(1);
    expect(allRecordedSql(env.binding)).toContain("ge.difficulty = 'easy'");
  });
});

describe('GET /api/grammar/search', function() {
  test('返回 { items, count }；LIKE ESCAPE 单反斜杠（SQLite 方言）+ limit 钳制', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /title LIKE \? ESCAPE/, result: ok.select([{ id: 1, title: 'Present Simple', description: '', level: 'beginner', category: 'tenses', icon: '', exercise_count: 3 }]) }
    ]));
    var res = await buildApp().request('/api/grammar/search?q=present&limit=999', await authedRequest('GET', '/api/grammar/search?q=present&limit=999'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.count).toBe(1);
    var call = env.binding.calls.filter(function(x) { return /title LIKE \? ESCAPE/.test(x.sql); })[0];
    expect(call.sql).toContain("ESCAPE '\\'"); // SQL 文本为单反斜杠
    expect(call.sql).not.toContain("ESCAPE '\\\\'"); // 不得是双反斜杠（MySQL 写法）
    expect(call.params[2]).toBe(20); // 999 钳到 20

    var env2 = makeEnv(baseRoutes().concat([
      { match: /title LIKE \? ESCAPE/, result: ok.select([]) }
    ]));
    await buildApp().request('/api/grammar/search?q=present&limit=5', await authedRequest('GET', '/api/grammar/search?q=present&limit=5'), env2.env);
    var call2 = env2.binding.calls.filter(function(x) { return /title LIKE \? ESCAPE/.test(x.sql); })[0];
    expect(call2.params[2]).toBe(5);
  });

  test('空 q 400', async function() {
    var env = makeEnv(baseRoutes());
    var res = await buildApp().request('/api/grammar/search?q=', await authedRequest('GET', '/api/grammar/search?q='), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('请输入搜索内容');
  });
});
