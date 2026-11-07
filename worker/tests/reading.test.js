'use strict';

/* /api/reading + ReadingService 路由测试（mock 范式参照 state-route.test.js）
 * 覆盖：
 *   - passages 列表（COUNT 与数据查询参数隔离）/ 详情（无答案泄漏）/ 提交判分全流程
 *   - 提交事务重设计点：写段走 db.d1.batch 原子（batchCalls 断言 + 占位/散写缺席）、
 *     失败不发 XP；重复提交放行（upsert 计次，无 404/409 拒绝路径）；
 *     每日第 6 次提交起 XP=0（审计 🟡-2 同款补齐，Workflow 猎扫）
 *   - SQL 方言断言：ON CONFLICT(user_id, passage_id) DO UPDATE / MAX(?, score)
 *     （GREATEST 等价）/ datetime('now') / RANDOM() / CASE 替代 FIELD / ESCAPE '\'
 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var { createDb } = require('../src/config/database');
var readingRoutes = require('../src/routes/reading');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';
var USER_ID = 7;

function buildApp() {
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(c.env.DB));
    await next();
  });
  app.route('/api/reading', readingRoutes);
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

function countPlaceholders(sql) {
  return (String(sql).match(/\?/g) || []).length;
}

describe('GET /api/reading/passages', function() {
  function passagesEnv() {
    return makeEnv(baseRoutes().concat([
      { match: /SELECT COUNT\(\*\) as total FROM reading_passages/, result: ok.select([{ total: 4 }]) },
      { match: /FROM reading_passages rp\s+LEFT JOIN reading_completions/, result: ok.select([
        { id: 1, title: 'Cats', level: 'A2', category: 'animals', word_count: 100, reading_time_estimate: 2, difficulty_score: 3.0, topic_tags: null, created_at: '2026-11-01 10:00:00', is_completed: 0, completed_at: null, score: null, accuracy: null }
      ]) }
    ]));
  }

  test('分页结构；COUNT 查询不带 JOIN 的 userId 参数', async function() {
    var env = passagesEnv();
    var res = await buildApp().request('/api/reading/passages', await authedRequest('GET', '/api/reading/passages'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.passages[0].title).toBe('Cats');
    expect(body.pagination).toEqual({ page: 1, limit: 10, total: 4, totalPages: 1 });

    var countCall = env.binding.calls.filter(function(x) { return /SELECT COUNT\(\*\) as total/.test(x.sql); })[0];
    expect(countCall.params).toEqual([]); // userId 不进 COUNT
    var dataCall = env.binding.calls.filter(function(x) { return /LEFT JOIN reading_completions/.test(x.sql); })[0];
    expect(dataCall.params[0]).toBe(USER_ID); // userId 在 JOIN 条件首参
    // 列表不泄漏答案字段
    expect(dataCall.sql).not.toContain('correct_answer');
  });

  test('level 过滤：COUNT 只带过滤参数', async function() {
    var env = passagesEnv();
    await buildApp().request('/api/reading/passages?level=A2', await authedRequest('GET', '/api/reading/passages?level=A2'), env.env);
    var countCall = env.binding.calls.filter(function(x) { return /SELECT COUNT\(\*\) as total/.test(x.sql); })[0];
    expect(countCall.params).toEqual(['A2']);
  });

  test('非法 level 400', async function() {
    var env = passagesEnv();
    var res = await buildApp().request('/api/reading/passages?level=bogus', await authedRequest('GET', '/api/reading/passages?level=bogus'), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('Invalid level');
  });

  test('search：LIKE 通配符转义 + ESCAPE 单反斜杠（SQLite 方言；service 级——旧栈路由不透传 search，保持行为对齐）', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /SELECT COUNT\(\*\) as total FROM reading_passages/, result: ok.select([{ total: 0 }]) },
      { match: /FROM reading_passages rp\s+LEFT JOIN reading_completions/, result: ok.select([]) }
    ]));
    var ReadingService = require('../src/services/reading.service');
    var result = await ReadingService.getPassages(env.db, USER_ID, { page: 1, limit: 10, search: 'a%b' });
    expect(result.success).toBe(true);
    var countCall = env.binding.calls.filter(function(x) { return /SELECT COUNT\(\*\) as total/.test(x.sql); })[0];
    expect(countCall.sql).toContain("ESCAPE '\\'"); // 单反斜杠（SQL 文本）
    expect(countCall.sql).not.toContain("ESCAPE '\\\\'"); // 不得是 MySQL 的双反斜杠写法
    expect(countCall.params).toEqual(['%a\\%b%', '%a\\%b%']); // COUNT 只带过滤参数
    var dataCall = env.binding.calls.filter(function(x) { return /LEFT JOIN reading_completions/.test(x.sql); })[0];
    expect(dataCall.params[0]).toBe(USER_ID); // userId 在 JOIN 条件首参
    expect(dataCall.params[1]).toBe('%a\\%b%');
  });
});

describe('GET /api/reading/passages/:id', function() {
  function detailEnv(rows) {
    return makeEnv(baseRoutes().concat([
      { match: /FROM reading_passages rp\s+LEFT JOIN reading_completions rc ON rc\.passage_id = rp\.id AND rc\.user_id = \?\s+WHERE rp\.id = \?/, result: ok.select(rows === undefined ? [
        { id: 1, title: 'Cats', content: 'Cats are cute.', level: 'A2', category: 'animals', view_count: 5, correct_answer: undefined, previous_score: null, previous_accuracy: null, last_completed_at: null }
      ] : rows) },
      { match: /UPDATE reading_passages SET view_count/, result: ok.update(1) },
      { match: /FROM reading_questions rq/, result: ok.select([
        { id: 1, question_type: 'multiple_choice', question_text: 'Cats?', options: '["yes","no"]', correct_answer: 'yes', explanation: 'obviously', order_index: 0, points: 2 }
      ]) },
      { match: /FROM reading_vocabulary rv/, result: ok.select([{ word: 'cute', definition: 'attractive', translation: '可爱', position_start: 0, position_end: 4 }]) }
    ]));
  }

  test('详情：questions 剥离 correct_answer（审计修复保持）+ 高亮词汇 + view_count 自增', async function() {
    var env = detailEnv();
    var res = await buildApp().request('/api/reading/passages/1', await authedRequest('GET', '/api/reading/passages/1'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.title).toBe('Cats');
    expect(body.questions[0]).not.toHaveProperty('correct_answer');
    expect(body.questions[0].question_text).toBe('Cats?');
    expect(body.vocabularyHighlights[0].word).toBe('cute');
    expect(env.binding.calls.filter(function(x) { return /UPDATE reading_passages SET view_count/.test(x.sql); })).toHaveLength(1);
  });

  test('非法 ID 400；不存在 404', async function() {
    var app = buildApp();
    var env1 = detailEnv();
    var r1 = await app.request('/api/reading/passages/abc', await authedRequest('GET', '/api/reading/passages/abc'), env1.env);
    expect(r1.status).toBe(400);
    expect((await r1.json()).error).toBe('无效的阅读文章 ID');

    var env2 = detailEnv([]);
    var r2 = await app.request('/api/reading/passages/999', await authedRequest('GET', '/api/reading/passages/999'), env2.env);
    expect(r2.status).toBe(404);
    expect((await r2.json()).error).toBe('Passage not found');
  });
});

describe('POST /api/reading/passages/:id/submit（事务重设计）', function() {
  function submitEnv(opts) {
    opts = opts || {};
    return makeEnv(baseRoutes().concat([
      { match: /SELECT id, title, level, category FROM reading_passages WHERE id = \?/, result: ok.select(opts.passage === undefined ? [{ id: 1, title: 'Cats', level: 'A2', category: 'animals' }] : opts.passage) },
      { match: /FROM question_records WHERE user_id/, result: ok.select([{ cnt: opts.dailyCount === undefined ? 0 : opts.dailyCount }]) },
      { match: /FROM reading_questions WHERE id IN/, result: ok.select(opts.questions || [{ id: 1, correct_answer: 'A', explanation: 'because', points: 2 }]) },
      { match: /INSERT INTO reading_answers/, result: ok.update(1) },
      { match: /INSERT INTO reading_completions/, result: ok.update(1) },
      { match: /INSERT INTO question_records/, result: ok.update(1) }
    ].concat(opts.extra || [])));
  }

  test('判分全流程：batch 原子写明细 + 完成记录 upsert + 兼容日志，XpService 发 XP', async function() {
    var env = submitEnv();
    var res = await buildApp().request('/api/reading/passages/1/submit', await authedRequest('POST', '/api/reading/passages/1/submit', {
      answers: [{ questionId: 1, answer: 'A' }],
      timeSpent: 120
    }), env.env);
    expect(res.status).toBe(201);
    var body = await res.json();
    expect(body.message).toBe('Reading completed! Score: 100%');
    expect(body.results[0]).toMatchObject({ questionId: 1, correct: true, correctAnswer: 'A', points: 2 });
    expect(body.summary).toMatchObject({ passageTitle: 'Cats', totalQuestions: 1, correct: 1, accuracy: 100, score: 100, xpEarned: 35 }); // 15 + floor(100/10)*2
    expect(body.summary.timeSpent).toBe(120);

    var batch = env.binding.batchCalls;
    expect(batch).toHaveLength(3); // 明细 + 完成记录 + 日志

    var answersInsert = batch.filter(function(x) { return /INSERT INTO reading_answers/.test(x.sql); });
    expect(answersInsert).toHaveLength(1);
    expect(answersInsert[0].params).toEqual([USER_ID, 1, 1, 'A', 1, 2]);

    var completion = batch.filter(function(x) { return /INSERT INTO reading_completions/.test(x.sql); });
    expect(completion).toHaveLength(1);
    expect(completion[0].sql).toContain('ON CONFLICT(user_id, passage_id) DO UPDATE');
    expect(completion[0].sql).toContain('MAX(?, score)'); // GREATEST → MAX
    expect(completion[0].sql).toContain('attempt_count = attempt_count + 1');
    expect(completion[0].sql).toContain("datetime('now')");
    expect(completion[0].params).toEqual([USER_ID, 1, 100, 100, 1, 1, 120, 100, 100]);

    var log = batch.filter(function(x) { return /INSERT INTO question_records/.test(x.sql); });
    expect(log).toHaveLength(1);
    expect(countPlaceholders(log[0].sql)).toBe(9); // server 期 9?/8 参数阻断性 bug 防回归
    expect(log[0].params).toEqual([USER_ID, 'Cats', 'reading_passage', 'animals', 'A2', 1, 35, 100, 100]);

    // 明细不落散 execute；XP 在 batch 之后由 XpService 发放
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO reading_answers/.test(x.sql); })).toHaveLength(0);
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp/.test(x.sql); })).toHaveLength(1);

    // 方言断言
    var all = allRecordedSql(env.binding);
    expect(all).not.toContain('ON DUPLICATE KEY');
    expect(all).not.toContain('NOW()');
    expect(all).not.toMatch(/\bRAND\(/);
    expect(all).not.toContain('GREATEST');
  });

  test('答错 + 重复提交放行（upsert 计次，不再计满分）', async function() {
    var env = submitEnv({ questions: [{ id: 1, correct_answer: 'A', explanation: 'because', points: 2 }] });
    var app = buildApp();
    var r1 = await app.request('/api/reading/passages/1/submit', await authedRequest('POST', '/api/reading/passages/1/submit', {
      answers: [{ questionId: 1, answer: 'B' }]
    }), env.env);
    expect(r1.status).toBe(201);
    var b1 = await r1.json();
    expect(b1.summary.correct).toBe(0);
    expect(b1.summary.score).toBe(0);
    expect(b1.summary.xpEarned).toBe(15); // 15 + 0

    // 同篇文章重复提交：放行（旧栈语义：ODKU upsert + attempt_count+1）
    var r2 = await app.request('/api/reading/passages/1/submit', await authedRequest('POST', '/api/reading/passages/1/submit', {
      answers: [{ questionId: 1, answer: 'A' }]
    }), env.env);
    expect(r2.status).toBe(201);
    var b2 = await r2.json();
    expect(b2.summary.score).toBe(100);
    expect(env.binding.batchCalls.filter(function(x) { return /INSERT INTO reading_completions/.test(x.sql); })).toHaveLength(2);
  });

  test('每日封顶（审计 🟡-2 同款补齐）：当日第 6 次提交 → 仍判分落库仍回显但 xpEarned=0 且不发 XP', async function() {
    var env = submitEnv({ dailyCount: 5 });
    var res = await buildApp().request('/api/reading/passages/1/submit', await authedRequest('POST', '/api/reading/passages/1/submit', {
      answers: [{ questionId: 1, answer: 'A' }],
      timeSpent: 60
    }), env.env);
    expect(res.status).toBe(201);
    var body = await res.json();
    expect(body.message).toContain('Reading completed'); // 仍回显
    expect(body.summary.score).toBe(100); // 仍判分
    expect(body.summary.xpEarned).toBe(0);
    expect(env.binding.batchCalls).toHaveLength(3); // 落库照常（明细 + 完成记录 + 日志）
    var log = env.binding.batchCalls.filter(function(x) { return /INSERT INTO question_records/.test(x.sql); })[0];
    expect(log.params[6]).toBe(0); // 兼容日志记录实际发放 XP=0
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp/.test(x.sql); })).toHaveLength(0);

    // 封顶口径：COUNT question_records type='reading'，cutoff 为北京日界绑定参数（非 date('now')）
    var countCall = env.binding.calls.filter(function(x) { return /FROM question_records WHERE user_id/.test(x.sql); })[0];
    expect(countCall.sql).toContain("type = 'reading'");
    expect(countCall.sql).toContain('created_at >= ?');
    expect(countCall.sql).not.toMatch(/date\('now'\)|CURDATE|NOW\(\)/);
    expect(countCall.params).toHaveLength(2);
    expect(countCall.params[0]).toBe(USER_ID);
    expect(countCall.params[1]).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  test('未达封顶：当日第 5 次提交仍正常发 XP', async function() {
    var env = submitEnv({ dailyCount: 4 });
    var res = await buildApp().request('/api/reading/passages/1/submit', await authedRequest('POST', '/api/reading/passages/1/submit', {
      answers: [{ questionId: 1, answer: 'A' }]
    }), env.env);
    expect(res.status).toBe(201);
    expect((await res.json()).summary.xpEarned).toBe(35);
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp/.test(x.sql); })).toHaveLength(1);
  });

  test('文章不存在 400（旧栈 notFound 标志缺失的行为保持）', async function() {
    var env = submitEnv({ passage: [] });
    var res = await buildApp().request('/api/reading/passages/999/submit', await authedRequest('POST', '/api/reading/passages/999/submit', {
      answers: [{ questionId: 1, answer: 'A' }]
    }), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Passage not found');
    expect(env.binding.batchCalls).toHaveLength(0);
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp/.test(x.sql); })).toHaveLength(0);
  });

  test('batch 失败：service 吞错返回 400（旧栈 submitAnswers catch 行为保持），不发 XP（原子性）', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /SELECT id, title, level, category FROM reading_passages WHERE id = \?/, result: ok.select([{ id: 1, title: 'Cats', level: 'A2', category: 'animals' }]) },
      { match: /FROM question_records WHERE user_id/, result: ok.select([{ cnt: 0 }]) },
      { match: /FROM reading_questions WHERE id IN/, result: ok.select([{ id: 1, correct_answer: 'A', explanation: 'because', points: 2 }]) },
      { match: /INSERT INTO reading_answers/, result: function() { throw new Error('ER_NO_SUCH_TABLE'); } },
      { match: /INSERT INTO reading_completions/, result: ok.update(1) },
      { match: /INSERT INTO question_records/, result: ok.update(1) }
    ]));
    var res = await buildApp().request('/api/reading/passages/1/submit', await authedRequest('POST', '/api/reading/passages/1/submit', {
      answers: [{ questionId: 1, answer: 'A' }]
    }), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Failed to submit answers');
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp/.test(x.sql); })).toHaveLength(0);
  });

  test('answers 校验：非数组/空/超 30/缺 questionId/缺 answer → 400', async function() {
    var env = submitEnv();
    var app = buildApp();
    var cases = [
      [{}, 'answers must be an array'],
      [{ answers: [] }, 'answers cannot be empty'],
      [{ answers: (function() { var a = []; for (var i = 0; i < 31; i++) a.push({ questionId: i + 1, answer: 'x' }); return a; })() }, 'Maximum 30 answers per submission'],
      [{ answers: [{ answer: 'x' }] }, 'Missing questionId at index 0'],
      [{ answers: [{ questionId: 1 }] }, 'Missing answer at index 0']
    ];
    for (var i = 0; i < cases.length; i++) {
      var r = await app.request('/api/reading/passages/1/submit', await authedRequest('POST', '/api/reading/passages/1/submit', cases[i][0]), env.env);
      expect(r.status).toBe(400);
      expect((await r.json()).error).toBe(cases[i][1]);
    }
    expect(env.binding.batchCalls).toHaveLength(0);
  });
});

describe('POST /api/reading/passages/:id/rate', function() {
  function rateEnv(existing) {
    return makeEnv(baseRoutes().concat([
      { match: /SELECT id FROM passage_ratings/, result: ok.select(existing) },
      { match: /UPDATE passage_ratings SET rating/, result: ok.update(1) },
      { match: /INSERT INTO passage_ratings/, result: ok.insert(3) },
      { match: /AVG\(rating\)/, result: ok.select([{ avg_rating: 4.5, total_ratings: 2 }]) },
      { match: /UPDATE reading_passages SET avg_rating/, result: ok.update(1) }
    ]));
  }

  test('首评 INSERT + 均分回写', async function() {
    var env = rateEnv([]);
    var res = await buildApp().request('/api/reading/passages/1/rate', await authedRequest('POST', '/api/reading/passages/1/rate', { rating: 5, review: 'great' }), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body).toEqual({ message: '评分已保存', rating: 5, newAverage: 4.5, totalRatings: 2 });

    var ins = env.binding.calls.filter(function(x) { return /INSERT INTO passage_ratings/.test(x.sql); })[0];
    expect(ins.sql).toContain("datetime('now')");
    expect(ins.params).toEqual([USER_ID, 1, 5, 'great']);
    var back = env.binding.calls.filter(function(x) { return /UPDATE reading_passages SET avg_rating/.test(x.sql); })[0];
    expect(back.params).toEqual([4.5, 2, 1]);
  });

  test('改评 UPDATE（空 review → NULL）', async function() {
    var env = rateEnv([{ id: 3 }]);
    var res = await buildApp().request('/api/reading/passages/1/rate', await authedRequest('POST', '/api/reading/passages/1/rate', { rating: 3 }), env.env);
    expect(res.status).toBe(200);
    var upd = env.binding.calls.filter(function(x) { return /UPDATE passage_ratings SET rating/.test(x.sql); })[0];
    expect(upd.params).toEqual([3, null, 3]);
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO passage_ratings/.test(x.sql); })).toHaveLength(0);
  });

  test('rating 越界 400；非法文章 ID 400', async function() {
    var env = rateEnv([]);
    var app = buildApp();
    var r1 = await app.request('/api/reading/passages/1/rate', await authedRequest('POST', '/api/reading/passages/1/rate', { rating: 6 }), env.env);
    expect(r1.status).toBe(400);
    expect((await r1.json()).error).toBe('评分必须在 1-5 之间');
    var r2 = await app.request('/api/reading/passages/abc/rate', await authedRequest('POST', '/api/reading/passages/abc/rate', { rating: 3 }), env.env);
    expect(r2.status).toBe(400);
    expect((await r2.json()).error).toBe('无效的文章 ID');
  });
});

describe('GET /api/reading/stats', function() {
  function statsEnv() {
    var today = new Date().toISOString().split('T')[0];
    return makeEnv(baseRoutes().concat([
      { match: /COUNT\(DISTINCT date\(completed_at\)\) as active_days/, result: ok.select([{ total_read: 3, excellent_count: 1, passing_count: 2, avg_score: 75, avg_accuracy: 80.5, total_time_spent: 600, active_days: 2 }]) },
      { match: /GROUP BY rp\.level\s+ORDER BY CASE rp\.level/, result: ok.select([{ level: 'A2', count: 2, avg_score: 70, avg_accuracy: 75 }]) },
      { match: /ORDER BY rc\.completed_at DESC LIMIT 10/, result: ok.select([{ score: 80, accuracy: 83.3, time_spent: 120, completed_at: '2026-11-05 10:00:00', title: 'Cats', level: 'A2', word_count: 200 }]) },
      { match: /date\('now', '-60 days'\)/, result: ok.select([{ read_date: today }]) },
      { match: /date\(rc\.completed_at\) AS date/, result: ok.select([{ date: '2026-11-05', passages_read: 2, total_score: 160, words_read: 400 }]) }
    ]));
  }

  test('enriched：totalWordsRead / averageReadingSpeedWPM / weeklyActivity / currentStreak', async function() {
    var env = statsEnv();
    var res = await buildApp().request('/api/reading/stats', await authedRequest('GET', '/api/reading/stats'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.overview.total_read).toBe(3);
    expect(body.totalTimeSpent).toBe(600);
    expect(body.totalWordsRead).toBe(400);
    expect(body.averageReadingSpeedWPM).toBe(40); // 400 / (600/60)
    expect(body.weeklyActivity).toHaveLength(1);
    expect(body.currentStreak).toBeGreaterThanOrEqual(1);
    expect(body.byLevel[0].level).toBe('A2');
    // 方言：FIELD → CASE
    expect(allRecordedSql(env.binding)).toContain("CASE rp.level WHEN 'A1' THEN 0");
  });
});

describe('GET /api/reading/recommended', function() {
  test('按最近阅读级别推荐；路由层 limit >20 钳到 8（旧栈同款）', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /GROUP BY rp\.level ORDER BY cnt DESC/, result: ok.select([{ level: 'A2', cnt: 2 }]) },
      { match: /ORDER BY CASE WHEN rp\.level = \? THEN 1/, result: ok.select([{ id: 2, title: 'Dogs', level: 'A2' }]) }
    ]));
    var res = await buildApp().request('/api/reading/recommended?limit=999', await authedRequest('GET', '/api/reading/recommended?limit=999'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.reason).toBe('Based on your reading level (A2)');
    expect(body.recommendations[0].title).toBe('Dogs');
    var recCall = env.binding.calls.filter(function(x) { return /ORDER BY CASE WHEN rp\.level = \? THEN 1/.test(x.sql); })[0];
    expect(recCall.params).toEqual([USER_ID, 'A2', 'B1', 'A2', 'B1', 8]); // 路由钳制 999 → 8
  });

  test('service 级 limit 钳制：999 → 20（对齐 server reading.service.test.js）', async function() {
    var ReadingService = require('../src/services/reading.service');
    var env = makeEnv(baseRoutes().concat([
      { match: /GROUP BY rp\.level ORDER BY cnt DESC/, result: ok.select([]) },
      { match: /WHERE rc\.id IS NULL AND rp\.level IN/, result: ok.select([]) },
      { match: /WHERE rc\.id IS NULL ORDER BY RANDOM\(\)/, result: ok.select([]) }
    ]));
    var result = await ReadingService.getRecommendation(env.db, USER_ID, 999);
    expect(result.success).toBe(true);
    var fallbackCall = env.binding.calls.filter(function(x) { return /WHERE rc\.id IS NULL ORDER BY RANDOM\(\)/.test(x.sql); })[0];
    expect(fallbackCall.params[1]).toBe(20); // service 钳到 20
  });

  test('无未读文章：fallback 推荐与理由', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /GROUP BY rp\.level ORDER BY cnt DESC/, result: ok.select([]) },
      { match: /WHERE rc\.id IS NULL AND rp\.level IN/, result: ok.select([]) },
      { match: /WHERE rc\.id IS NULL ORDER BY RANDOM\(\)/, result: ok.select([{ id: 3, title: 'Birds', level: 'B1' }]) }
    ]));
    var res = await buildApp().request('/api/reading/recommended', await authedRequest('GET', '/api/reading/recommended'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.reason).toBe('New passages for you to explore');
    expect(body.recommendations[0].title).toBe('Birds');
  });
});

describe('GET /api/reading/history', function() {
  function historyEnv() {
    return makeEnv(baseRoutes().concat([
      { match: /SELECT COUNT\(\*\) AS total FROM reading_completions/, result: ok.select([{ total: 1 }]) },
      { match: /rc\.attempt_count/, result: ok.select([
        { passage_id: 1, title: 'Cats', level: 'A2', category: 'animals', difficulty: 3.0, word_count: 100, estimated_read_time: 2, status: 'completed', score: 90, accuracy: 90, read_duration: 100, completed_at: '2026-11-05 10:00:00', attempt_count: 2 }
      ]) }
    ]));
  }

  test('返回历史 + attempt_count + 分页', async function() {
    var env = historyEnv();
    var res = await buildApp().request('/api/reading/history', await authedRequest('GET', '/api/reading/history'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.history[0].status).toBe('completed');
    expect(body.history[0].attempt_count).toBe(2);
    expect(body.pagination).toEqual({ page: 1, limit: 15, total: 1, totalPages: 1 });
  });

  test('status 非 completed → 空历史（不触库）', async function() {
    var env = historyEnv();
    var res = await buildApp().request('/api/reading/history?status=in_progress', await authedRequest('GET', '/api/reading/history?status=in_progress'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.history).toEqual([]);
    expect(body.pagination.total).toBe(0);
    expect(env.binding.calls.filter(function(x) { return /SELECT COUNT\(\*\) AS total FROM reading_completions/.test(x.sql); })).toHaveLength(0);
  });
});

describe('GET /api/reading/search', function() {
  test('返回 { items, count }；ESCAPE 单反斜杠', async function() {
    var env = makeEnv(baseRoutes().concat([
      { match: /my_score/, result: ok.select([{ id: 1, title: 'Cats', level: 'A2', category: 'animals', word_count: 100, reading_time_estimate: 2, topic_tags: null, my_score: 90, last_read: '2026-11-05 10:00:00' }]) }
    ]));
    var res = await buildApp().request('/api/reading/search?q=cat', await authedRequest('GET', '/api/reading/search?q=cat'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.count).toBe(1);
    expect(body.items[0].my_score).toBe(90);
    var call = env.binding.calls.filter(function(x) { return /my_score/.test(x.sql); })[0];
    expect(call.params[0]).toBe(USER_ID);
    expect(call.sql).toContain("ESCAPE '\\'");
  });

  test('空 q 400', async function() {
    var env = makeEnv(baseRoutes());
    var res = await buildApp().request('/api/reading/search?q=', await authedRequest('GET', '/api/reading/search?q='), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('请输入搜索内容');
  });
});
