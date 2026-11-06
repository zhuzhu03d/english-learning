'use strict';

/* notebook（错题本）模块测试（泳道④）：自动收集/去重、复习、掌握、删除、统计、
 * 列表过滤分页、响应 camelCase 映射、datetime('now') 方言。
 * 场景对齐旧栈 server/routes/notebook.js 语义（含 review 对不存在 id 也返回成功）。
 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var notebookRoutes = require('../src/routes/notebook');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp(binding) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/notebook', notebookRoutes);
  app.notFound(function(c) { return c.json({ error: '接口不存在' }, 404); });
  app.onError(function(err, c) {
    console.error('[test]', err && err.message || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return app;
}

async function authedRequest(method, body, userId) {
  var token = await signToken({ userId: userId || 7, username: 'alice', role: 'user' }, SECRET, 3600);
  var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return init;
}

function notebookEnv(overrides) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /INSERT INTO wrong_answer_notes/, result: ok.insert(1) },
    { match: /UPDATE wrong_answer_notes SET review_count/, result: ok.update(1) },
    { match: /UPDATE wrong_answer_notes SET mastered/, result: ok.update(1) },
    { match: /DELETE FROM wrong_answer_notes/, result: ok.update(1) },
    { match: /SELECT word, question FROM wrong_answer_notes/, result: ok.select([]) },
    { match: /SELECT \* FROM wrong_answer_notes/, result: ok.select([
      { id: 1, type: 'vocab', word: 'apple', question: null, topic: 'food', level: 'A1', user_answer: 'aple', correct_answer: 'apple', review_count: 2, mastered: 0, first_wrong_at: '2026-11-05 09:00:00', last_review_at: '2026-11-06 10:00:00' }
    ]) },
    { match: /SELECT COUNT\(\*\) as total FROM wrong_answer_notes/, result: ok.select([{ total: 1 }]) },
    { match: /SELECT COUNT\(\*\) as total, SUM/, result: ok.select([{ total: 3, mastered: 1, pending: 2 }]) },
    { match: /SELECT type, COUNT\(\*\) as count FROM wrong_answer_notes/, result: ok.select([{ type: 'vocab', count: 2 }, { type: 'grammar', count: 1 }]) }
  ];
  return makeEnv([].concat(overrides || [], routes));
}

function insertCalls(env) {
  return env.binding.calls.filter(function(x) { return /INSERT INTO wrong_answer_notes/.test(x.sql); });
}

describe('POST /api/notebook/auto-collect', function() {
  test('非数组/空数组 → 400 请提供错题数据', async function() {
    var env = notebookEnv();
    var app = buildApp(env.env.DB);
    var res1 = await app.request('/api/notebook/auto-collect', await authedRequest('POST', {}), env.env);
    expect(res1.status).toBe(400);
    expect((await res1.json()).error).toBe('请提供错题数据');
    var res2 = await app.request('/api/notebook/auto-collect', await authedRequest('POST', []), env.env);
    expect(res2.status).toBe(400);
  });

  test('新错词入库；已有 word+question 组合与批内重复去重', async function() {
    var env = notebookEnv([
      { match: /SELECT word, question FROM wrong_answer_notes/, result: ok.select([{ word: 'old', question: 'q0' }]) }
    ]);
    var app = buildApp(env.env.DB);
    var items = [
      { type: 'vocab', word: 'new', question: 'q1', topic: 'food', level: 'A1', userAnswer: 'nwe', correctAnswer: 'new' },
      { type: 'vocab', word: 'old', question: 'q0' },                 // 与库中已有重复
      { type: 'vocab', word: 'new', question: 'q1' },                 // 批内自身重复
      { type: 'grammar', word: null, question: 'q2', correctAnswer: 'x' } // word 为 null 组合键
    ];
    var res = await app.request('/api/notebook/auto-collect', await authedRequest('POST', items), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已收集 2 条错题记录', collected: 2 });

    var ins = insertCalls(env);
    expect(ins.length).toBe(2);
    // 列序：user_id, type, word, question, topic, level, user_answer, correct_answer
    expect(ins[0].params).toEqual([7, 'vocab', 'new', 'q1', 'food', 'A1', 'nwe', 'new']);
    expect(ins[1].params).toEqual([7, 'grammar', null, 'q2', null, null, null, 'x']);
  });

  test('401：未认证拒绝', async function() {
    var env = notebookEnv();
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notebook/auto-collect', { method: 'POST', body: '[]' }, env.env);
    expect(res.status).toBe(401);
  });
});

describe('GET /api/notebook', function() {
  test('列表：camelCase 映射 + mastered 布尔化 + total/page', async function() {
    var env = notebookEnv();
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notebook', await authedRequest('GET'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.total).toBe(1);
    expect(body.page).toBe(1);
    expect(body.notes[0]).toEqual({
      id: 1, type: 'vocab', word: 'apple', question: null, topic: 'food', level: 'A1',
      userAnswer: 'aple', correctAnswer: 'apple', reviewCount: 2, mastered: false,
      firstWrongAt: '2026-11-05 09:00:00', lastReviewAt: '2026-11-06 10:00:00'
    });
  });

  test("过滤：type + mastered=true/'1' 都映射 1；LIMIT/OFFSET 数字绑定", async function() {
    var env = notebookEnv();
    var app = buildApp(env.env.DB);
    await app.request('/api/notebook?type=vocab&mastered=true&page=2&limit=5', await authedRequest('GET'), env.env);
    var list = env.binding.calls.filter(function(x) { return /SELECT \* FROM wrong_answer_notes/.test(x.sql); })[0];
    expect(list.sql).toContain('AND type = ?');
    expect(list.sql).toContain('AND mastered = ?');
    expect(list.sql).toContain('ORDER BY first_wrong_at DESC LIMIT ? OFFSET ?');
    expect(list.params).toEqual([7, 'vocab', 1, 5, 5]);
    expect(typeof list.params[3]).toBe('number');
    expect(typeof list.params[4]).toBe('number');

    var env2 = notebookEnv();
    var app2 = buildApp(env2.env.DB);
    await app2.request('/api/notebook?mastered=1', await authedRequest('GET'), env2.env);
    var list2 = env2.binding.calls.filter(function(x) { return /SELECT \* FROM wrong_answer_notes/.test(x.sql); })[0];
    expect(list2.params).toEqual([7, 1, 20, 0]); // 默认分页 limit 20 offset 0

    var env3 = notebookEnv();
    var app3 = buildApp(env3.env.DB);
    await app3.request('/api/notebook?mastered=false', await authedRequest('GET'), env3.env);
    var list3 = env3.binding.calls.filter(function(x) { return /SELECT \* FROM wrong_answer_notes/.test(x.sql); })[0];
    expect(list3.params).toEqual([7, 0, 20, 0]);
  });

  test('page 钳制：page<1 归 1；limit=99 在 1..100 区间内保留', async function() {
    var env = notebookEnv();
    var app = buildApp(env.env.DB);
    await app.request('/api/notebook?page=-3&limit=99', await authedRequest('GET'), env.env);
    var list = env.binding.calls.filter(function(x) { return /SELECT \* FROM wrong_answer_notes/.test(x.sql); })[0];
    expect(list.params[list.params.length - 2]).toBe(99);  // limit 99 ≤ 100 → 保留
    expect(list.params[list.params.length - 1]).toBe(0);   // page 钳到 1 → offset 0
  });
});

describe('POST /api/notebook/:id/review 与 /master', function() {
  test('review：review_count+1 + last_review_at=datetime(\'now\')；不存在 id 也返回成功（旧栈语义）', async function() {
    var env = notebookEnv([{ match: /UPDATE wrong_answer_notes SET review_count/, result: ok.update(0) }]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notebook/123/review', await authedRequest('POST'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已标记为复习' });
    var call = env.binding.calls.filter(function(x) { return /UPDATE wrong_answer_notes SET review_count/.test(x.sql); })[0];
    expect(call.sql).toContain('review_count = review_count + 1');
    expect(call.sql).toContain("last_review_at = datetime('now')");
    expect(call.params).toEqual([123, 7]);
  });

  test('master：成功 → 已标记为已掌握；affectedRows=0 → 404 记录不存在', async function() {
    var env = notebookEnv();
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notebook/1/master', await authedRequest('POST'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已标记为已掌握' });
    var call = env.binding.calls.filter(function(x) { return /UPDATE wrong_answer_notes SET mastered/.test(x.sql); })[0];
    expect(call.sql).toContain('mastered = 1');
    expect(call.params).toEqual([1, 7]);

    var env0 = notebookEnv([{ match: /UPDATE wrong_answer_notes SET mastered/, result: ok.update(0) }]);
    var app0 = buildApp(env0.env.DB);
    var res404 = await app0.request('/api/notebook/999/master', await authedRequest('POST'), env0.env);
    expect(res404.status).toBe(404);
    expect((await res404.json()).error).toBe('记录不存在');
  });
});

describe('DELETE /api/notebook/:id', function() {
  test('成功删除 / 404 他人或不存在（user_id 作用域）', async function() {
    var env = notebookEnv();
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notebook/1', await authedRequest('DELETE'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '记录已删除' });
    var call = env.binding.calls.filter(function(x) { return /DELETE FROM wrong_answer_notes/.test(x.sql); })[0];
    expect(call.sql).toContain('WHERE id = ? AND user_id = ?');
    expect(call.params).toEqual([1, 7]);

    var env0 = notebookEnv([{ match: /DELETE FROM wrong_answer_notes/, result: ok.update(0) }]);
    var app0 = buildApp(env0.env.DB);
    var res404 = await app0.request('/api/notebook/1', await authedRequest('DELETE'), env0.env);
    expect(res404.status).toBe(404);
    expect((await res404.json()).error).toBe('记录不存在');
  });
});

describe('GET /api/notebook/stats', function() {
  test('total/mastered/pending + byType 分解', async function() {
    var env = notebookEnv();
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notebook/stats', await authedRequest('GET'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      totalNotes: 3, masteredCount: 1, pendingCount: 2,
      byType: [{ type: 'vocab', count: 2 }, { type: 'grammar', count: 1 }]
    });
  });

  test('空错题本：SUM NULL 回落 0（|| 0 兜底）', async function() {
    var env = notebookEnv([
      { match: /SELECT COUNT\(\*\) as total, SUM/, result: ok.select([{ total: 0, mastered: null, pending: null }]) },
      { match: /SELECT type, COUNT\(\*\) as count FROM wrong_answer_notes/, result: ok.select([]) }
    ]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notebook/stats', await authedRequest('GET'), env.env);
    expect(await res.json()).toEqual({ totalNotes: 0, masteredCount: 0, pendingCount: 0, byType: [] });
  });
});
