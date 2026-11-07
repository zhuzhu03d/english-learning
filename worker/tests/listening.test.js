'use strict';

/* worker/tests/listening.test.js — listening 模块移植测试（Wave1-泳道③）
 *
 * 范式对齐 server/tests/listening.service.test.js（mock 按 SQL 正则路由）+ 
 * worker/tests/state-route.test.js（真实 shim createDb + Hono app.request + 真实
 * authenticateToken）。覆盖：
 *  - 双族提交（理解题 dialogue/script）判分、部分分、响应剥离 correctIndex/correctAnswer
 *  - 重复提交：UNIQUE + ON CONFLICT DO UPDATE（attempts 累加 / best_score MAX）方言断言
 *  - 事务重设计：写阶段走单次原子 batch（completions upsert + learning_activities），
 *    不允许散 execute 写
 *  - XP 口径：理解题 10 + floor(acc/10)*2；听写 max(2, round(acc/10))；每日 20 次封顶；
 *    听写每日 8 次封顶（审计 🟡-2 同款补齐，Workflow 猎扫）
 *  - 听写部分分 _compareTranscripts 词级对齐
 *  - 详情端点不泄漏 correct_index（旧栈审计修复保持）
 *  - stats/history 双族聚合 + UNION ALL 完整性
 *  - SQL 方言断言（无 GREATEST/ON DUPLICATE/NOW()/CURDATE 残留）
 *  - 迁移文件 schema 断言（UNIQUE 约束在表内，AUTOINCREMENT 方言）
 */

var fs = require('fs');
var path = require('path');

jest.mock('../src/services/xp.service', function() {
  return { award: jest.fn() };
});

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var XpService = require('../src/services/xp.service');
var ListeningService = require('../src/services/listening.service');
var listeningRoutes = require('../src/routes/listening');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function countPlaceholders(sql) {
  return (String(sql).match(/\?/g) || []).length;
}

function expectPlaceholderParity(sqls) {
  for (var i = 0; i < sqls.length; i++) {
    expect({ call: i, placeholders: countPlaceholders(sqls[i].sql), params: sqls[i].params.length })
      .toEqual({ call: i, placeholders: sqls[i].params.length, params: sqls[i].params.length });
  }
}

/* 理解题提交全链路的 mock 路由（可注入当日提交计数） */
function submitRoutes(dailyCount, questionRows) {
  return [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /FROM listening_dialogues WHERE id/, result: ok.select([{ id: 5, title: 'T', level: 'A1' }]) },
    { match: /FROM listening_scripts WHERE id/, result: ok.select([{ id: 9, title: 'S', level: 'B1' }]) },
    { match: /FROM learning_activities/, result: ok.select([{ cnt: dailyCount === undefined ? 0 : dailyCount }]) },
    { match: /FROM listening_questions/, result: ok.select(questionRows || [
      { id: 11, correct_index: 1, options: '["A","B","C","D"]' },
      { id: 12, correct_index: 2, options: '["A","B","C","D"]' }
    ]) },
    { match: /INSERT INTO listening_completions/, result: ok.insert(1) },
    { match: /INSERT INTO script_completions/, result: ok.insert(1) },
    { match: /INSERT INTO learning_activities/, result: ok.insert(1) }
  ];
}

/* 构造挂载真实路由的 Hono app（db 每请求注入，同 smoke-app 范式） */
function makeApp(routes) {
  var made = makeEnv(routes);
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', made.db);
    await next();
  });
  app.route('/api/listening', listeningRoutes);
  app.onError(function(err, c) {
    console.error('[test:listening]', c.req.method, c.req.path, err && err.stack || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return { app: app, env: made.env, binding: made.binding, db: made.db };
}

function authedRequest(method, path, body) {
  return signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600).then(function(token) {
    var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    return init;
  });
}

beforeEach(function() {
  XpService.award.mockClear();
});

afterEach(function() {
  jest.restoreAllMocks();
});

describe('ListeningService（D1 shim）', function() {
  describe('submitAnswers 理解题提交（batch 原子写）', function() {
    it('判分正确：部分分 accuracy=50，XP=10+floor(50/10)*2=20，走 XpService.award(db,7,20)', async function() {
      var made = makeEnv(submitRoutes());
      var result = await ListeningService.submitAnswers(made.db, 7, 'dialogue', 5,
        [{ questionId: 11, answer: 1 }, { questionId: 12, answer: 0 }], 120);

      expect(result.success).toBe(true);
      expect(result.data.summary).toEqual({ totalQuestions: 2, correct: 1, accuracy: 50, xpEarned: 20 });
      expect(result.data.results[0].correct).toBe(true);
      expect(result.data.results[1].correct).toBe(false);
      expect(result.data.results[1].correctIndex).toBeUndefined();
      expect(result.data.results[1].correctAnswer).toBeUndefined();
      expect(JSON.stringify(result.data.results)).not.toContain('correctIndex');
      expect(JSON.stringify(result.data.results)).not.toContain('correctAnswer');
      expect(XpService.award).toHaveBeenCalledWith(made.db, 7, 20);

      // 事务重设计：两条写走单次 batch 原子组，无散 execute 写
      expect(made.binding.batchCalls.length).toBe(2);
      expect(made.binding.calls.filter(function(x) { return /INSERT INTO (listening|script)_completions/.test(x.sql); }).length).toBe(0);
      expect(made.binding.batchCalls[0].sql).toContain('INSERT INTO listening_completions');
      expect(made.binding.batchCalls[1].sql).toContain('INSERT INTO learning_activities');
      expectPlaceholderParity(made.binding.batchCalls.concat(made.binding.calls));
    });

    it('脚本族：itemType=script 映射 script_completions + learning_script 活动类型', async function() {
      var made = makeEnv(submitRoutes());
      var result = await ListeningService.submitAnswers(made.db, 7, 'script', 9, [{ questionId: 11, answer: '1' }], 30);

      expect(result.success).toBe(true);
      expect(made.binding.batchCalls[0].sql).toContain('INSERT INTO script_completions');
      expect(made.binding.batchCalls[1].params[1]).toBe('listening_script');
      // 数字字符串答案按索引判分
      expect(result.data.summary.correct).toBe(1);
    });

    it('重复提交方言：UNIQUE 冲突路径 ON CONFLICT DO UPDATE，attempts 累加 / best_score MAX(=GREATEST)', async function() {
      var made = makeEnv(submitRoutes());
      await ListeningService.submitAnswers(made.db, 7, 'dialogue', 5, [{ questionId: 11, answer: 1 }], 60);
      var second = makeEnv(submitRoutes());
      await ListeningService.submitAnswers(second.db, 7, 'dialogue', 5, [{ questionId: 11, answer: 0 }], 60);

      var upsert = second.binding.batchCalls[0];
      expect(upsert.sql).toContain('ON CONFLICT(user_id, dialogue_id) DO UPDATE');
      expect(upsert.sql).toContain('attempts = attempts + 1');
      expect(upsert.sql).toContain('best_score = MAX(best_score, excluded.score)');
      expect(upsert.sql).toContain("last_practiced = datetime('now')");
      expect(upsert.sql).toContain('time_spent = time_spent + excluded.time_spent');
      expect(upsert.sql).not.toMatch(/GREATEST|ON DUPLICATE KEY|NOW\(\)/);
      expect(upsert.params).toEqual([7, 5, 0, 0, 0, 60]);
    });

    it('XP 口径全对：10 + floor(100/10)*2 = 30', async function() {
      var made = makeEnv(submitRoutes(0, [{ id: 11, correct_index: 1, options: '["A","B"]' }]));
      var result = await ListeningService.submitAnswers(made.db, 7, 'dialogue', 5, [{ questionId: 11, answer: 1 }], 60);
      expect(result.data.summary.xpEarned).toBe(30);
      expect(XpService.award).toHaveBeenCalledWith(made.db, 7, 30);
    });

    it('每日封顶（审计 🟡-2）：当日第 21 次提交 → 仍判分落库但 xpEarned=0 且不发 XP', async function() {
      var made = makeEnv(submitRoutes(20));
      var result = await ListeningService.submitAnswers(made.db, 7, 'dialogue', 5, [{ questionId: 11, answer: 1 }], 60);

      expect(result.success).toBe(true);
      expect(result.data.summary.correct).toBe(1);
      expect(result.data.summary.xpEarned).toBe(0);
      expect(XpService.award).not.toHaveBeenCalled();
      expect(made.binding.batchCalls.length).toBe(2); // 落库照常
    });

    it('item 不存在：notFound 形态，零写零 XP', async function() {
      var made = makeEnv([
        { match: /FROM listening_dialogues WHERE id/, result: ok.select([]) },
        { match: /SELECT/, result: ok.select([]) }
      ]);
      var result = await ListeningService.submitAnswers(made.db, 7, 'dialogue', 999, [{ questionId: 1, answer: 0 }], 0);

      expect(result).toEqual({ success: false, notFound: true, message: '听力对话不存在' });
      expect(made.binding.batchCalls.length).toBe(0);
      expect(XpService.award).not.toHaveBeenCalled();
    });

    it('每日计数方言：CURDATE() 翻译为 date(\'now\')', async function() {
      var made = makeEnv(submitRoutes());
      await ListeningService.submitAnswers(made.db, 7, 'dialogue', 5, [{ questionId: 11, answer: 1 }], 60);
      var countCall = made.binding.calls.filter(function(x) { return /FROM learning_activities/.test(x.sql); })[0];
      // 北京日界（UTC+8）：每日计数 cutoff 为绑定参数（北京今天零点的 UTC 时刻）
      expect(countCall.sql).toContain("created_at >= ?");
      expect(countCall.sql).not.toMatch(/CURDATE|NOW\(\)|date\('now'\)/);
      var cutoff = countCall.params[countCall.params.length - 1];
      expect(cutoff).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    });
  });

  describe('submitDictation 听写提交（部分分）', function() {
    function dictationRoutes(paragraphText, dailyCount) {
      return [
        { match: /FROM script_paragraphs/, result: ok.select([{ english_text: paragraphText }]) },
        { match: /FROM dictation_results/, result: ok.select([{ cnt: dailyCount === undefined ? 0 : dailyCount }]) },
        { match: /INSERT INTO dictation_results/, result: ok.insert(1) },
        { match: /INSERT INTO learning_activities/, result: ok.insert(1) }
      ];
    }

    it('全对：accuracy=100，XP=max(2, round(100/10))=10', async function() {
      var made = makeEnv(dictationRoutes('The cat sat on the mat.'));
      var result = await ListeningService.submitDictation(made.db, 7, 9, 0, 'the cat sat on the mat', 60);

      expect(result.success).toBe(true);
      expect(result.data.accuracy).toBe(100);
      expect(result.data.totalWords).toBe(6);
      expect(result.data.xpEarned).toBe(10);
      expect(XpService.award).toHaveBeenCalledWith(made.db, 7, 10);
      expect(made.binding.batchCalls.length).toBe(2); // dictation_results + learning_activities 原子组
    });

    it('部分分：2/6 词命中 → accuracy=33，XP=max(2, round(33/10))=3，逐词位置对齐', async function() {
      var made = makeEnv(dictationRoutes('The cat sat on the mat.'));
      var result = await ListeningService.submitDictation(made.db, 7, 9, 0, 'the cat', 30);

      expect(result.data.correctCount).toBe(2);
      expect(result.data.totalWords).toBe(6);
      expect(result.data.accuracy).toBe(33);
      expect(result.data.xpEarned).toBe(3);
      expect(result.data.wordResults.length).toBe(6);
      expect(result.data.wordResults[5]).toEqual({ index: 6, expected: 'mat.', spoken: '', isCorrect: false });
    });

    it('大小写与标点不敏感', async function() {
      var made = makeEnv(dictationRoutes('The cat sat.'));
      var result = await ListeningService.submitDictation(made.db, 7, 9, 0, 'the cat sat', 10);
      expect(result.data.accuracy).toBe(100);
    });

    it('段落不存在 → notFound', async function() {
      var made = makeEnv([{ match: /FROM script_paragraphs/, result: ok.select([]) }]);
      var result = await ListeningService.submitDictation(made.db, 7, 9, 99, 'hello world', 10);
      expect(result.success).toBe(false);
      expect(result.notFound).toBe(true);
    });

    it('每日封顶（审计 🟡-2 同款补齐）：当日第 9 次提交 → 仍判分落库但 xpEarned=0 且不发 XP', async function() {
      var made = makeEnv(dictationRoutes('The cat sat on the mat.', 8));
      var result = await ListeningService.submitDictation(made.db, 7, 9, 0, 'the cat sat on the mat', 60);

      expect(result.success).toBe(true);
      expect(result.data.accuracy).toBe(100); // 仍判分
      expect(result.data.xpEarned).toBe(0);
      expect(XpService.award).not.toHaveBeenCalled();
      expect(made.binding.batchCalls.length).toBe(2); // 落库照常（dictation_results + learning_activities）
      // 封顶口径：COUNT 当日提交，cutoff 为北京日界绑定参数
      var countCall = made.binding.calls.filter(function(x) { return /FROM dictation_results/.test(x.sql); })[0];
      expect(countCall.sql).toContain('created_at >= ?');
      var cutoff = countCall.params[countCall.params.length - 1];
      expect(cutoff).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    });
  });

  describe('详情端点（答案不泄漏）', function() {
    it('getDialogueDetail：questions 剥离 correct_index，行数据还原 keyPhrases', async function() {
      var made = makeEnv([
        { match: /FROM listening_dialogues d/, result: ok.select([{ id: 5, title: 'At the Restaurant', level: 'A1', category: 'daily life', difficulty: 1, duration: 180, dialogue_lines: '[{"speaker":"Waiter","text":"Good evening"}]', translation: '晚上好', key_phrases: '[{"phrase":"table for two","meaning":"两人桌"}]', user_status: null, user_best_score: null, user_attempts: null, user_last_practiced: null }]) },
        { match: /FROM listening_questions/, result: ok.select([{ id: 11, question_text: 'How many?', options: '["One","Two"]', order_index: 0, correct_index: 1 }]) },
        { match: /UPDATE listening_dialogues SET play_count/, result: ok.update(1) }
      ]);
      var result = await ListeningService.getDialogueDetail(made.db, 7, 5);

      expect(result.success).toBe(true);
      expect(result.data.lines).toEqual([{ speaker: 'Waiter', text: 'Good evening' }]);
      expect(result.data.keyPhrases[0].meaning).toBe('两人桌');
      expect(result.data.questions[0].questionText).toBe('How many?');
      expect(result.data.questions[0].options).toEqual(['One', 'Two']);
      expect(result.data.questions[0].correctIndex).toBeUndefined();
      expect(JSON.stringify(result.data.questions)).not.toContain('correct_index');
    });

    it('getScriptDetail：含段落，题目不泄漏答案', async function() {
      var made = makeEnv([
        { match: /FROM listening_scripts s/, result: ok.select([{ id: 9, title: 'My Day', level: 'A1', category: 'daily life', difficulty: 1, duration: 60, user_status: 'completed', user_best_score: 80, user_attempts: 2, user_last_practiced: '2026-11-05 10:00:00' }]) },
        { match: /FROM script_paragraphs/, result: ok.select([{ id: 1, paragraph_order: 0, speaker: 'Narrator', english_text: 'My name is Tom.', cn_text: '我叫Tom。' }]) },
        { match: /FROM listening_questions/, result: ok.select([{ id: 21, question_text: 'Q?', options: '["A","B"]', order_index: 0, correct_index: 0 }]) },
        { match: /UPDATE listening_scripts SET play_count/, result: ok.update(1) }
      ]);
      var result = await ListeningService.getScriptDetail(made.db, 7, 9);

      expect(result.success).toBe(true);
      expect(result.data.paragraphs[0].english_text).toBe('My name is Tom.');
      expect(result.data.userProgress.attempts).toBe(2);
      expect(JSON.stringify(result.data.questions)).not.toContain('correct_index');
    });

    it('不存在的对话 → notFound', async function() {
      var made = makeEnv([{ match: /FROM listening_dialogues d/, result: ok.select([]) }]);
      var result = await ListeningService.getDialogueDetail(made.db, 7, 999);
      expect(result).toEqual({ success: false, notFound: true, message: '听力对话不存在' });
    });
  });

  describe('getUserStats / getHistory', function() {
    it('stats：三族聚合 + 时长富化 + 分族最高分 UNION ALL（两分支完整）', async function() {
      var made = makeEnv([
        { match: /FROM listening_completions WHERE user_id = \? AND status/, result: ok.select([{ completions: 3, attempts: 5, avg_score: 72.5, avg_accuracy: 70 }]) },
        { match: /FROM script_completions WHERE user_id = \? AND status/, result: ok.select([{ completions: 2, attempts: 4, avg_score: 60, avg_accuracy: 61.5 }]) },
        { match: /FROM dictation_results/, result: ok.select([{ completions: 8, avg_accuracy: 55.2 }]) },
        { match: /dialogue_duration/, result: ok.select([{ dialogue_duration: 900 }]) },
        { match: /script_duration/, result: ok.select([{ script_duration: 300 }]) },
        { match: /UNION ALL/, result: ok.select([{ type: 'dialogue', best_score: 100 }, { type: 'script', best_score: 80 }]) }
      ]);
      var result = await ListeningService.getUserStats(made.db, 7);

      expect(result.success).toBe(true);
      expect(result.data.dialoguesCompleted).toBe(3);
      expect(result.data.dialogueAttempts).toBe(5);
      expect(result.data.scriptsCompleted).toBe(2);
      expect(result.data.dictationsCompleted).toBe(8);
      expect(result.data.dictationsAvgAccuracy).toBe(55.2);
      expect(result.data.totalListeningMinutes).toBe(20);
      expect(result.data.bestScoresByType).toEqual([{ type: 'dialogue', best_score: 100 }, { type: 'script', best_score: 80 }]);

      var unionSql = made.binding.calls.filter(function(x) { return /UNION ALL/.test(x.sql); })[0].sql;
      expect(unionSql.match(/SELECT/g).length).toBe(2); // 原栈第二分支缺 SELECT 的防回归
      expect(unionSql).toContain('MAX(lc.best_score)');
      expect(unionSql).toContain('MAX(sc.best_score)');
    });

    it('history：双族 UNION ALL 合并 + 内联分页', async function() {
      var made = makeEnv([
        { match: /UNION ALL/, result: ok.select([{ type: 'dialogue', item_id: 1, title: 'A' }]) },
        { match: /FROM listening_completions WHERE user_id/, result: ok.select([{ cnt: 3 }]) },
        { match: /FROM script_completions WHERE user_id/, result: ok.select([{ cnt: 2 }]) }
      ]);
      var result = await ListeningService.getHistory(made.db, 7, { page: 1, limit: 15 });

      expect(result.history.length).toBe(1);
      expect(result.pagination).toEqual({ page: 1, limit: 15, total: 5, totalPages: 1 });
      var sql = made.binding.calls[0].sql;
      expect(sql).toContain('ORDER BY date DESC LIMIT 15 OFFSET 0');
      expect(sql).not.toContain('LIMIT ?');
    });

    it('history：type=script 过滤为单族（无 UNION ALL）', async function() {
      var made = makeEnv([
        { match: /FROM script_completions sc INNER JOIN/, result: ok.select([]) },
        { match: /FROM script_completions WHERE user_id/, result: ok.select([{ cnt: 2 }]) }
      ]);
      var result = await ListeningService.getHistory(made.db, 7, { page: 1, limit: 15, type: 'script' });

      expect(result.pagination.total).toBe(2);
      expect(made.binding.calls[0].sql).not.toContain('UNION ALL');
    });

    it('listDialogues：分页结构 + LIMIT/OFFSET 内联 + userId 不进 COUNT', async function() {
      var made = makeEnv([
        { match: /SELECT COUNT\(\*\) AS total FROM listening_dialogues/, result: ok.select([{ total: 11 }]) },
        { match: /LEFT JOIN listening_completions/, result: ok.select([{ id: 1, title: 'At the Restaurant' }]) }
      ]);
      var result = await ListeningService.listDialogues(made.db, 7, { page: 2, limit: 10 });

      expect(result.dialogues.length).toBe(1);
      expect(result.pagination).toEqual({ page: 2, limit: 10, total: 11, totalPages: 2 });
      var dataSql = made.binding.calls[1].sql;
      expect(dataSql).toContain('LIMIT 10 OFFSET 10');
      expect(dataSql).not.toContain('LIMIT ?');
      var countParams = made.binding.calls[0].params;
      expect(countParams).toEqual([]); // userId 不进 COUNT
    });

    it('listDialogues：带过滤时绑定顺序对齐占位符（JOIN 段 lc.user_id 在前）——旧栈错位修正防回归', async function() {
      var made = makeEnv([
        { match: /SELECT COUNT\(\*\) AS total FROM listening_dialogues/, result: ok.select([{ total: 3 }]) },
        { match: /LEFT JOIN listening_completions/, result: ok.select([]) }
      ]);
      await ListeningService.listDialogues(made.db, 7, { level: 'A1', difficulty: 2 });

      // SQL 占位符顺序：lc.user_id = ? → d.level = ? → d.difficulty = ?
      expect(made.binding.calls[1].params).toEqual([7, 'A1', 2]);
      expect(made.binding.calls[0].params).toEqual(['A1', 2]); // COUNT 不含 userId
    });
  });
});

describe('POST /api/listening/*（HTTP 契约，真实 authenticateToken）', function() {
  it('POST /submit：201 直发 result.data（判分+XP），invalid itemType 400', async function() {
    var made = makeApp(submitRoutes());
    var init = await authedRequest('POST', '/api/listening/submit',
      { itemType: 'dialogue', itemId: 5, answers: [{ questionId: 11, answer: 1 }, { questionId: 12, answer: 0 }], timeSpent: 120 });
    var res = await made.app.request('/api/listening/submit', init, made.env);

    expect(res.status).toBe(201);
    var data = await res.json();
    expect(data.summary).toEqual({ totalQuestions: 2, correct: 1, accuracy: 50, xpEarned: 20 });
    expect(made.binding.batchCalls.length).toBe(2);

    var bad = makeApp(submitRoutes());
    var badInit = await authedRequest('POST', '/api/listening/submit', { itemType: 'video', itemId: 5, answers: [] });
    var badRes = await bad.app.request('/api/listening/submit', badInit, bad.env);
    expect(badRes.status).toBe(400);
    expect((await badRes.json()).error).toBe('itemType 必须为 dialogue 或 script');
  });

  it('POST /submit：answers 超过 50 条 → 400 答案数量超过上限（不进入判分）', async function() {
    var made = makeApp(submitRoutes());
    var answers = [];
    for (var i = 0; i < 51; i++) { answers.push({ questionId: i + 1, answer: 0 }); }
    var init = await authedRequest('POST', '/api/listening/submit', { itemType: 'dialogue', itemId: 5, answers: answers });
    var res = await made.app.request('/api/listening/submit', init, made.env);

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('答案数量超过上限（50 条）');
    // 硬上限拦截在判分/落库之前：无 batch、无 XP
    expect(made.binding.batchCalls.length).toBe(0);
    expect(XpService.award).not.toHaveBeenCalled();
  });

  it('POST /submit：item 不存在 → 404 {error: 听力对话不存在}', async function() {
    var made = makeApp([
      { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
      { match: /FROM listening_dialogues WHERE id/, result: ok.select([]) }
    ]);
    var init = await authedRequest('POST', '/api/listening/submit', { itemType: 'dialogue', itemId: 999, answers: [{ questionId: 1, answer: 0 }] });
    var res = await made.app.request('/api/listening/submit', init, made.env);

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: '听力对话不存在' });
    expect(XpService.award).not.toHaveBeenCalled();
  });

  it('POST /dictation：部分分 201；少于 3 字符 400；段落缺失 404', async function() {
    var made = makeApp([
      { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
      { match: /FROM script_paragraphs/, result: ok.select([{ english_text: 'The cat sat on the mat.' }]) },
      { match: /FROM dictation_results/, result: ok.select([{ cnt: 0 }]) },
      { match: /INSERT INTO dictation_results/, result: ok.insert(1) },
      { match: /INSERT INTO learning_activities/, result: ok.insert(1) }
    ]);
    var init = await authedRequest('POST', '/api/listening/dictation', { scriptId: 9, paragraphIndex: 0, userText: 'the cat', timeSpent: 30 });
    var res = await made.app.request('/api/listening/dictation', init, made.env);

    expect(res.status).toBe(201);
    var data = await res.json();
    expect(data).toMatchObject({ message: '听写结果已保存', accuracy: 33, correctCount: 2, totalWords: 6, xpEarned: 3 });

    var short = makeApp([
      { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) }
    ]);
    var shortInit = await authedRequest('POST', '/api/listening/dictation', { scriptId: 9, paragraphIndex: 0, userText: 'ab' });
    var shortRes = await short.app.request('/api/listening/dictation', shortInit, short.env);
    expect(shortRes.status).toBe(400);
    expect((await shortRes.json()).error).toBe('听写内容不能少于 3 个字符');

    var missing = makeApp([
      { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
      { match: /FROM script_paragraphs/, result: ok.select([]) }
    ]);
    var missingInit = await authedRequest('POST', '/api/listening/dictation', { scriptId: 9, paragraphIndex: 99, userText: 'hello world' });
    var missingRes = await missing.app.request('/api/listening/dictation', missingInit, missing.env);
    expect(missingRes.status).toBe(404);
    expect((await missingRes.json()).error).toBe('段落不存在');
  });

  it('GET /dialogues/:id：详情不下发 correct_index；无效 ID 400', async function() {
    var made = makeApp([
      { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
      { match: /FROM listening_dialogues d/, result: ok.select([{ id: 5, title: 'T', level: 'A1', category: 'daily life', difficulty: 1, duration: 180, dialogue_lines: '[]', translation: null, key_phrases: null, user_status: null, user_best_score: null, user_attempts: null, user_last_practiced: null }]) },
      { match: /FROM listening_questions/, result: ok.select([{ id: 11, question_text: 'Q?', options: '["A","B"]', order_index: 0, correct_index: 1 }]) },
      { match: /UPDATE listening_dialogues SET play_count/, result: ok.update(1) }
    ]);
    var init = await authedRequest('GET', '/api/listening/dialogues/5');
    var res = await made.app.request('/api/listening/dialogues/5', init, made.env);

    expect(res.status).toBe(200);
    var data = await res.json();
    expect(data.title).toBe('T');
    expect(JSON.stringify(data.questions)).not.toContain('correct_index');

    var bad = makeApp([
      { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) }
    ]);
    var badInit = await authedRequest('GET', '/api/listening/dialogues/abc');
    var badRes = await bad.app.request('/api/listening/dialogues/abc', badInit, bad.env);
    expect(badRes.status).toBe(400);
    expect((await badRes.json()).error).toBe('无效的听力对话 ID');
  });

  it('GET /stats 与 GET /history：data 直发', async function() {
    var made = makeApp([
      { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
      { match: /FROM listening_completions WHERE user_id = \? AND status/, result: ok.select([{ completions: 1, attempts: 1, avg_score: 50, avg_accuracy: 50 }]) },
      { match: /FROM script_completions WHERE user_id = \? AND status/, result: ok.select([{ completions: 0, attempts: 0, avg_score: 0, avg_accuracy: 0 }]) },
      { match: /FROM dictation_results/, result: ok.select([{ completions: 1, avg_accuracy: 33 }]) },
      { match: /dialogue_duration/, result: ok.select([{ dialogue_duration: 180 }]) },
      { match: /script_duration/, result: ok.select([{ script_duration: 0 }]) },
      { match: /UNION ALL/, result: ok.select([{ type: 'dialogue', best_score: 50 }, { type: 'script', best_score: 0 }]) },
      { match: /FROM listening_completions lc INNER JOIN/, result: ok.select([{ type: 'dialogue', item_id: 5, title: 'T', score: 50 }]) },
      { match: /FROM listening_completions WHERE user_id/, result: ok.select([{ cnt: 1 }]) },
      { match: /FROM script_completions/, result: ok.select([{ cnt: 0 }]) }
    ]);
    var statsInit = await authedRequest('GET', '/api/listening/stats');
    var statsRes = await made.app.request('/api/listening/stats', statsInit, made.env);
    expect(statsRes.status).toBe(200);
    var stats = await statsRes.json();
    expect(stats.dialoguesCompleted).toBe(1);
    expect(stats.dictationsAvgAccuracy).toBe(33);
    expect(stats.totalListeningMinutes).toBe(3);
    expect(stats.success).toBeUndefined(); // data 直发无包裹

    var historyInit = await authedRequest('GET', '/api/listening/history');
    var historyRes = await made.app.request('/api/listening/history', historyInit, made.env);
    expect(historyRes.status).toBe(200);
    var history = await historyRes.json();
    expect(history.history.length).toBe(2); // mock UNION 路由返回 dialogue+script 两行
    expect(history.pagination.total).toBe(1); // COUNT：listening 1 + script 0
  });

  it('未带 token → 401', async function() {
    var made = makeApp([]);
    var res = await made.app.request('/api/listening/stats', { method: 'GET' }, made.env);
    expect(res.status).toBe(401);
  });
});

describe('SQL 方言与迁移 schema 断言', function() {
  var migrationSql = fs.readFileSync(path.join(__dirname, '../migrations/0018_listening_schema.sql'), 'utf8');
  /* 剥掉 -- 注释行（头注释含"AUTO_INCREMENT"等映射说明词，方言断言只看 DDL 本体） */
  var migrationDdl = migrationSql.split('\n').filter(function(l) { return l.trim().indexOf('--') !== 0; }).join('\n');

  it('迁移：AUTOINCREMENT 方言 + 双族 completions UNIQUE 约束（重复提交幂等根基）', function() {
    expect(migrationDdl).toMatch(/id INTEGER PRIMARY KEY AUTOINCREMENT/);
    expect(migrationDdl).toContain('CONSTRAINT uk_user_dialogue UNIQUE (user_id, dialogue_id)');
    expect(migrationDdl).toContain('CONSTRAINT uk_user_script UNIQUE (user_id, script_id)');
    expect(migrationDdl).toContain('CONSTRAINT uk_script_order UNIQUE (script_id, paragraph_order)');
    expect(migrationDdl).toMatch(/item_type TEXT NOT NULL CHECK \(item_type IN \('dialogue', 'script'\)\)/);
    expect(migrationDdl).not.toMatch(/AUTO_INCREMENT|ENGINE=|CHARSET|ENUM\(|ON DUPLICATE/i);
  });

  it('服务层 SQL 无 MySQL 方言残留', async function() {
    var made = makeEnv(submitRoutes());
    await ListeningService.submitAnswers(made.db, 7, 'dialogue', 5, [{ questionId: 11, answer: 1 }], 60);
    var allSql = made.binding.batchCalls.concat(made.binding.calls).map(function(x) { return x.sql; }).join('\n');
    expect(allSql).not.toMatch(/GREATEST|ON DUPLICATE KEY|VALUES\(score\)|CURDATE|NOW\(\)/);
    expect(allSql).toContain("datetime('now')");
  });
});
