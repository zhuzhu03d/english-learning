'use strict';

/* worker/tests/writing.test.js — writing 模块移植测试（Wave1-泳道③）
 *
 * 覆盖：
 *  - essay-evaluator 纯函数单测：好/差作文分数区分度、确定性、维度值域
 *  - submitEssay：服务端重算 word_count、'submitted' 字面量、data.essayId 顶层契约、
 *    XP 基础分 min(20, floor(words/20))、每日 100 封顶（含剩余额度截断）、
 *    autoEvaluate 全链（评价列 UPDATE + bonus XP）、topic 缺失零 XP、<20 字符零 SQL、
 *    评估器抛错不回滚提交
 *  - HTTP 契约集成（真实路由 + 真实 service + mock D1）：submit 201 →
 *    /evaluate 与 /ai-correct 同形 → history 列表/详情（归属 404）→ stats 十键 →
 *    /analyze 本地分析 → /templates 404
 *  - SQL 方言断言：substr( 无 LEFT(、无 FIELD(、date('now')、整数除法替代 FLOOR、
 *    迁移文件 UNIQUE/CHECK schema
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
var WritingService = require('../src/services/writing.service');
var EssayEvaluator = require('../src/utils/essay-evaluator');
var writingRoutes = require('../src/routes/writing');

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

function contentWithWords(n) {
  var words = [];
  for (var i = 0; i < n; i++) {
    words.push('word' + (i % 10));
  }
  return words.join(' ') + '.';
}

/* submitEssay 全链路 mock 路由（可注入当日 XP 额度与 insertId） */
function submitRoutes(opts) {
  opts = opts || {};
  return [
    { match: /SELECT id, type, word_limit_min, word_limit_max FROM writing_topics/, result: ok.select(opts.topicRow === null ? [] : [opts.topicRow || { id: 1, type: 'essay', word_limit_min: 50, word_limit_max: 200 }]) },
    { match: /SELECT COUNT\(\*\) AS cnt/, result: ok.select([{ cnt: 0, base_xp: opts.baseXp || 0, bonus_xp: opts.bonusXp || 0 }]) },
    { match: /INSERT INTO writing_essays/, result: ok.insert(opts.insertId || 77) },
    { match: /UPDATE writing_essays SET score/, result: ok.update(1) },
    { match: /SELECT \* FROM writing_essays WHERE id/, result: ok.select(opts.essayRow || []) }
  ];
}

/* HTTP 测试的会话前置路由（authenticateToken 校验 session 行 + 异步刷新 last_active） */
var SESSION_ROUTES = [
  { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
  { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) }
];

/* 排除会话路由后的 DB 调用（供"零 SQL"断言使用） */
function dataCalls(binding) {
  return binding.calls.filter(function(x) { return !/user_sessions/.test(x.sql); });
}

function makeApp(routes) {
  var made = makeEnv(routes);
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', made.db);
    await next();
  });
  app.route('/api/writing', writingRoutes);
  app.onError(function(err, c) {
    console.error('[test:writing]', c.req.method, c.req.path, err && err.stack || err);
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

describe('EssayEvaluator（纯函数：零 DB / 零随机 / 零时间）', function() {
  var GOOD_ESSAY = 'Reading is one of the most valuable habits a person can develop. In my opinion, there are several important advantages to reading regularly.\n\n' +
    'Firstly, reading improves our knowledge and vocabulary. When we read books, we encounter new words and ideas that we might not learn in daily conversation. For example, reading history books teaches us about different cultures.\n\n' +
    'Secondly, reading reduces stress and improves mental health. Therefore, many people find that reading before bed helps them sleep better.\n\n' +
    'In conclusion, reading benefits us intellectually, emotionally, and mentally. Everyone should try to read more books in their daily life because it makes us wiser.';

  var BAD_ESSAY = 'word word word word word word word word word word word word word word word word word word word word word word';

  it('好/差作文分数区分度：好作文显著高于差作文（≥15 分差）', function() {
    var good = EssayEvaluator.evaluateEssay(GOOD_ESSAY, null, { minWords: 50, maxWords: 200 });
    var bad = EssayEvaluator.evaluateEssay(BAD_ESSAY, null, { minWords: 50, maxWords: 200 });

    expect(good.score).toBeGreaterThanOrEqual(60);
    expect(bad.score).toBeLessThanOrEqual(50);
    expect(good.score - bad.score).toBeGreaterThanOrEqual(15);
    // 差作文触发 grammar 罚分（相邻重复词）
    expect(bad.dimensions.grammar).toBeLessThan(good.dimensions.grammar);
  });

  it('确定性：同输入必同输出；维度值域 0-100；结构完整', function() {
    var a = EssayEvaluator.evaluateEssay(GOOD_ESSAY, null, { minWords: 50, maxWords: 200 });
    var b = EssayEvaluator.evaluateEssay(GOOD_ESSAY, null, { minWords: 50, maxWords: 200 });

    expect(a).toEqual(b);
    expect(a.score).toBe(Math.round(a.score));
    ['grammar', 'vocabulary', 'content', 'structure'].forEach(function(k) {
      expect(a.dimensions[k]).toBeGreaterThanOrEqual(0);
      expect(a.dimensions[k]).toBeLessThanOrEqual(100);
    });
    expect(typeof a.feedbackSummary).toBe('string');
    expect(Array.isArray(a.detailedFeedback.strengths)).toBe(true);
    expect(Array.isArray(a.detailedFeedback.weaknesses)).toBe(true);
    expect(Array.isArray(a.detailedFeedback.suggestions)).toBe(true);
    expect(typeof a.estimatedCEFR).toBe('string');
  });

  it('min/maxWords 缺省 50/200；超短文本不抛错', function() {
    var r = EssayEvaluator.evaluateEssay('Short text here.', null, {});
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
  });
});

describe('WritingService（D1 shim）', function() {
  describe('submitEssay', function() {
    it('服务端重算指标：INSERT 带 submitted 字面量 + datetime(\'now\')，word_count 为重算值', async function() {
      var made = makeEnv(submitRoutes({ insertId: 77 }));
      var content = contentWithWords(11);
      var result = await WritingService.submitEssay(made.db, 7, {
        topicId: 1, title: 'My Essay', content: content, timeSpent: 120, type: 'essay', autoEvaluate: false
      });

      expect(result.success).toBe(true);
      var insert = made.binding.calls.filter(function(x) { return /INSERT INTO writing_essays/.test(x.sql); })[0];
      expect(insert.sql).toContain("'submitted'");
      expect(insert.sql).toContain("datetime('now')");
      expect(insert.params[0]).toBe(7);
      expect(insert.params[1]).toBe(1);
      expect(insert.params[4]).toBe(11); // TextAnalysis.analyze 服务端重算
      expect(insert.params[7]).toBe(120);
      expect(insert.params[8]).toBe('essay');
      expect(result.data.essayId).toBe(77);
      expect(result.data.status).toBe('submitted');
      expect(result.data.evaluation).toBeNull();
      expect(result.data.message).toBe('作文已提交');
      expectPlaceholderParity(made.binding.calls);
    });

    it('基础 XP 口径 min(20, floor(words/20))：460 词 → 20，award 只发一次', async function() {
      var made = makeEnv(submitRoutes());
      var result = await WritingService.submitEssay(made.db, 7, {
        topicId: 1, title: 'T', content: contentWithWords(460), timeSpent: 300, type: 'essay', autoEvaluate: false
      });

      expect(result.data.xpEarned).toBe(20);
      expect(XpService.award).toHaveBeenCalledTimes(1);
      expect(XpService.award).toHaveBeenCalledWith(made.db, 7, 20);
    });

    it('autoEvaluate 全链：评价列 UPDATE + bonus XP floor(score/10) 两次发放', async function() {
      var made = makeEnv(submitRoutes({ insertId: 77 }));
      var result = await WritingService.submitEssay(made.db, 7, {
        topicId: 1, title: 'T', content: contentWithWords(80), timeSpent: 600, type: 'essay', autoEvaluate: true
      });

      expect(result.data.status).toBe('evaluated');
      expect(result.data.message).toBe('作文已提交并完成评分');
      expect(result.data.wordCount).toBe(80);
      expect(result.data.score).toBe(result.data.evaluation.score);
      expect(result.data.evaluation.dimensions).toEqual({
        grammar: expect.any(Number),
        vocabulary: expect.any(Number),
        content: expect.any(Number),
        structure: expect.any(Number)
      });

      var update = made.binding.calls.filter(function(x) { return /UPDATE writing_essays SET score/.test(x.sql); })[0];
      expect(update.sql).toContain('score = ?');
      expect(update.sql).toContain('grammar_score = ?');
      expect(update.sql).toContain('vocabulary_score = ?');
      expect(update.sql).toContain('content_score = ?');
      expect(update.sql).toContain('structure_score = ?');
      expect(update.sql).toContain('feedback_summary = ?');
      expect(update.sql).toContain('detailed_feedback = ?');
      expect(update.sql).toContain("status = 'evaluated'");
      expect(update.sql).toContain("evaluated_at = datetime('now')");
      expect(update.params[update.params.length - 1]).toBe(77);

      var detailed = JSON.parse(update.params[6]);
      expect(Array.isArray(detailed.strengths)).toBe(true);

      var bonus = Math.floor(result.data.score / 10);
      expect(result.data.evaluationXpEarned).toBe(bonus);
      expect(XpService.award).toHaveBeenCalledTimes(2);
      expect(XpService.award).toHaveBeenNthCalledWith(1, made.db, 7, 4); // floor(80/20)
      expect(XpService.award).toHaveBeenNthCalledWith(2, made.db, 7, bonus);
    });

    it('topic 不存在：notFound，零写零 XP', async function() {
      var made = makeEnv(submitRoutes({ topicRow: null }));
      var result = await WritingService.submitEssay(made.db, 7, {
        topicId: 99999, title: 'T', content: contentWithWords(30), timeSpent: 0, type: 'essay', autoEvaluate: true
      });

      expect(result).toEqual({ success: false, notFound: true, message: '写作题目不存在' });
      expect(made.binding.calls.filter(function(x) { return /INSERT INTO writing_essays/.test(x.sql); }).length).toBe(0);
      expect(XpService.award).not.toHaveBeenCalled();
    });

    it('<20 字符：校验失败零 SQL（校验先于任何查询）', async function() {
      var made = makeEnv([]);
      var result = await WritingService.submitEssay(made.db, 7, {
        topicId: 1, title: 'T', content: 'short', timeSpent: 0, type: 'essay', autoEvaluate: true
      });

      expect(result.success).toBe(false);
      expect(result.message).toBe('作文内容不能少于 20 个字符');
      expect(made.binding.calls.length).toBe(0);
      expect(XpService.award).not.toHaveBeenCalled();
    });

    it('评估器抛错：提交保留（status submitted / evaluation null），仅基础 XP，不抛 500', async function() {
      var made = makeEnv(submitRoutes({ insertId: 88 }));
      jest.spyOn(EssayEvaluator, 'evaluateEssay').mockImplementationOnce(function() {
        throw new Error('evaluator boom');
      });
      var result = await WritingService.submitEssay(made.db, 7, {
        topicId: 1, title: 'T', content: contentWithWords(60), timeSpent: 60, type: 'essay', autoEvaluate: true
      });

      expect(result.success).toBe(true);
      expect(result.data.essayId).toBe(88);
      expect(result.data.status).toBe('submitted');
      expect(result.data.evaluation).toBeNull();
      expect(result.data.score).toBeNull();
      expect(result.data.message).toBe('作文已提交');
      expect(XpService.award).toHaveBeenCalledTimes(1); // 仅基础分
      expect(made.binding.calls.filter(function(x) { return /UPDATE writing_essays SET score/.test(x.sql); }).length).toBe(0);
    });

    it('每日封顶 100（审计 🟡-2）：当日已发 115 → 零 XP，仍保存仍评估', async function() {
      var made = makeEnv(submitRoutes({ insertId: 66, baseXp: 95, bonusXp: 20 }));
      var result = await WritingService.submitEssay(made.db, 7, {
        topicId: 1, title: 'T', content: contentWithWords(80), timeSpent: 60, type: 'essay', autoEvaluate: true
      });

      expect(result.success).toBe(true);
      expect(result.data.essayId).toBe(66);
      expect(result.data.status).toBe('evaluated');
      expect(result.data.xpEarned).toBe(0);
      expect(result.data.evaluationXpEarned).toBe(0);
      expect(XpService.award).not.toHaveBeenCalled();
    });

    it('每日封顶剩余 2：基础分截断发放（award 收到 2 而非 4）', async function() {
      var made = makeEnv(submitRoutes({ baseXp: 98 }));
      var result = await WritingService.submitEssay(made.db, 7, {
        topicId: 1, title: 'T', content: contentWithWords(80), timeSpent: 60, type: 'essay', autoEvaluate: false
      });

      expect(result.data.xpEarned).toBe(2);
      expect(XpService.award).toHaveBeenCalledTimes(1);
      expect(XpService.award).toHaveBeenCalledWith(made.db, 7, 2);
    });

    it('每日额度 SQL 方言：date(\'now\') + 整数除法 + MIN（无 FLOOR/LEAST/CURDATE）', async function() {
      var made = makeEnv(submitRoutes());
      await WritingService.submitEssay(made.db, 7, {
        topicId: 1, title: 'T', content: contentWithWords(80), timeSpent: 60, type: 'essay', autoEvaluate: false
      });
      var quotaSql = made.binding.calls.filter(function(x) { return /SELECT COUNT\(\*\) AS cnt/.test(x.sql); })[0].sql;
      // 北京日界 cutoff 绑定
      expect(quotaSql).toContain("submitted_at >= ?");
      expect(quotaSql).not.toMatch(/date(.now.)/);
      expect(quotaSql).toContain('SUM(MIN(20, word_count / 20))');
      expect(quotaSql).not.toMatch(/FLOOR\s*\(|LEAST\s*\(|CURDATE|NOW\(\)/);
    });
  });

  describe('getTopics / getStats / getEssays / 详情', function() {
    it('getTopics：分页 + substr 截断 prompt + 确定性排序（无 LEFT/RAND）', async function() {
      var made = makeEnv([
        { match: /SELECT COUNT\(\*\) AS total FROM writing_topics/, result: ok.select([{ total: 41 }]) },
        { match: /FROM writing_topics wt/, result: ok.select([{ id: 1, title: 'My Hobby' }]) }
      ]);
      var result = await WritingService.getTopics(made.db, { page: 2, limit: 20 });

      expect(result.topics.length).toBe(1);
      expect(result.pagination).toEqual({ page: 2, limit: 20, total: 41, totalPages: 3 });
      var dataSql = made.binding.calls[1].sql;
      expect(dataSql).toContain('substr(wt.prompt_text, 1, 200) AS prompt_text');
      expect(dataSql).toContain('ORDER BY wt.level ASC, wt.id ASC');
      expect(dataSql).toContain('LIMIT 20 OFFSET 20');
      expect(dataSql).not.toMatch(/LEFT\s*\(|ORDER BY RAND|LIMIT \?/);
      expect(dataSql).toContain('wt.is_active = 1');
    });

    it('getTopics：level 别名 beginner 翻译为 IN 字面量；白名单外丢弃', async function() {
      var made = makeEnv([
        { match: /SELECT COUNT\(\*\) AS total FROM writing_topics/, result: ok.select([{ total: 0 }]) },
        { match: /FROM writing_topics wt/, result: ok.select([]) },
        { match: /SELECT COUNT\(\*\) AS total FROM writing_topics/, result: ok.select([{ total: 0 }]) },
        { match: /FROM writing_topics wt/, result: ok.select([]) }
      ]);
      await WritingService.getTopics(made.db, { level: 'beginner' });
      expect(made.binding.calls[0].sql).toContain("wt.level IN ('A1','A2')");

      await WritingService.getTopics(made.db, { level: 'Z9', type: 'hack' });
      expect(made.binding.calls[2].sql).not.toContain('level = ?');
      expect(made.binding.calls[3].sql).not.toContain('type = ?');
    });

    it('getStats：data 恰十键 + CEFR 分布 CASE 序替代 FIELD()', async function() {
      var made = makeEnv([
        { match: /COUNT\(DISTINCT DATE\(submitted_at\)\)/, result: ok.select([{
          totalEssays: 3, evaluatedCount: 2, avgWordCount: 120, totalWords: 360,
          avgScore: 78.5, bestScore: 92, totalTimeSpent: 600, activeDays: 2, recentCount: 1
        }]) },
        { match: /cefr_level/, result: ok.select([{ cefr_level: 'B2', count: 2 }]) }
      ]);
      var result = await WritingService.getStats(made.db, 7);

      expect(result.success).toBe(true);
      expect(Object.keys(result.data).sort()).toEqual([
        'activeDays', 'avgScore', 'avgWordCount', 'bestScore', 'cefrDistribution',
        'evaluatedCount', 'recentCount', 'totalEssays', 'totalTimeSpent', 'totalWords'
      ]);
      expect(result.data.cefrDistribution).toEqual([{ cefr_level: 'B2', count: 2 }]);
      var cefrSql = made.binding.calls[1].sql;
      expect(cefrSql).not.toContain('FIELD(');
      expect(cefrSql).toContain("WHEN 'A1' THEN 1");
      expect(made.binding.calls[0].sql).toContain("datetime('now', '-30 days')"); // DATE_SUB 翻译
      expectPlaceholderParity(made.binding.calls);
    });

    it('getEssays：白名单过滤 + submitted_at 排序 + 不下发 content 大列', async function() {
      var made = makeEnv([
        { match: /SELECT COUNT\(\*\) AS total FROM writing_essays/, result: ok.select([{ total: 5 }]) },
        { match: /FROM writing_essays e/, result: ok.select([{ id: 1, title: 'A', feedback_summary: '好' }]) }
      ]);
      var result = await WritingService.getEssays(made.db, 7, { page: 1, limit: 10, status: 'evaluated', type: 'story' });

      expect(result.essays.length).toBe(1);
      expect(result.pagination).toEqual({ page: 1, limit: 10, total: 5, totalPages: 1 });
      var dataSql = made.binding.calls[1].sql;
      expect(dataSql).toContain('ORDER BY e.submitted_at DESC');
      expect(dataSql).toContain('LIMIT 10 OFFSET 0');
      expect(dataSql).not.toMatch(/\be\.content\b/);
      expect(made.binding.calls[0].params).toEqual([7, 'evaluated', 'story']);
    });

    it('getEssayDetail：归属校验 WHERE id 在前 user_id 在后；detailed_feedback 还原', async function() {
      var made = makeEnv(submitRoutes({ essayRow: [{ id: 9, title: 'A', detailed_feedback: '{"strengths":["x"]}' }] }));
      var result = await WritingService.getEssayDetail(made.db, 7, 9);

      expect(result.success).toBe(true);
      expect(result.data.detailed_feedback).toEqual({ strengths: ['x'] });
      var sql = made.binding.calls[0].sql;
      expect(sql).toContain('id = ? AND user_id = ?');
      expect(made.binding.calls[0].params).toEqual([9, 7]);

      var empty = makeEnv(submitRoutes({ essayRow: [] }));
      var missing = await WritingService.getEssayDetail(empty.db, 7, 999);
      expect(missing).toEqual({ success: false, notFound: true, message: '作文不存在' });
    });
  });
});

describe('POST|GET /api/writing/*（HTTP 契约，真实 authenticateToken）', function() {
  it('submit 201（essayId 顶层）→ /evaluate 与 /ai-correct 同形 → history 列表与详情', async function() {
    var made = makeApp(SESSION_ROUTES.concat(submitRoutes({ insertId: 42, essayRow: [{ id: 42, title: 'My Essay', status: 'evaluated', detailed_feedback: '{"strengths":[]}' }] })).concat([
      { match: /SELECT COUNT\(\*\) AS total FROM writing_essays/, result: ok.select([{ total: 1 }]) },
      { match: /FROM writing_essays e/, result: ok.select([{ id: 42, topic_id: 1, title: 'My Essay', type: 'essay', status: 'evaluated', score: 80, word_count: 80, time_spent: 600, feedback_summary: '好', submitted_at: '2026-11-06 08:00:00', evaluated_at: '2026-11-06 08:00:01' }]) }
    ]));

    // 1) submit → 201 直发 result.data
    var submitInit = await authedRequest('POST', '/api/writing/submit', {
      topicId: 1, title: 'My Essay', content: contentWithWords(80), timeSpent: 600, type: 'essay'
    });
    var submitRes = await made.app.request('/api/writing/submit', submitInit, made.env);
    expect(submitRes.status).toBe(201);
    var submitData = await submitRes.json();
    expect(submitData.essayId).toBe(42);
    expect(submitData.status).toBe('evaluated');
    expect(submitData.xpEarned).toBe(4);
    expect(submitData.evaluation.dimensions).toEqual({
      grammar: expect.any(Number), vocabulary: expect.any(Number),
      content: expect.any(Number), structure: expect.any(Number)
    });

    // 2) /evaluate 与 /ai-correct 同一 handler：响应键集相同、同形同值
    var evalInit = await authedRequest('POST', '/api/writing/evaluate', { text: contentWithWords(40) });
    var evalRes = await made.app.request('/api/writing/evaluate', evalInit, made.env);
    var aliasInit = await authedRequest('POST', '/api/writing/ai-correct', { text: contentWithWords(40) });
    var aliasRes = await made.app.request('/api/writing/ai-correct', aliasInit, made.env);
    expect(evalRes.status).toBe(200);
    expect(aliasRes.status).toBe(200);
    var evalBody = await evalRes.json();
    var aliasBody = await aliasRes.json();
    expect(Object.keys(evalBody).sort()).toEqual(['estimatedCEFR', 'evaluation', 'success', 'textAnalysis']);
    expect(aliasBody).toEqual(evalBody);
    expect(aliasBody.evaluation.score).toBe(aliasBody.evaluation.score); // 确定性

    // 3) history 列表 + 详情
    var historyInit = await authedRequest('GET', '/api/writing/history?status=evaluated');
    var historyRes = await made.app.request('/api/writing/history?status=evaluated', historyInit, made.env);
    expect(historyRes.status).toBe(200);
    var history = await historyRes.json();
    expect(history.essays.length).toBe(1);
    expect(history.pagination.total).toBe(1);

    var detailInit = await authedRequest('GET', '/api/writing/history/42');
    var detailRes = await made.app.request('/api/writing/history/42', detailInit, made.env);
    expect(detailRes.status).toBe(200);
    expect((await detailRes.json()).id).toBe(42);
  });

  it('submit 校验：topicId 缺失 400 / content<20 400（service 零调用）/ <20 文案逐字', async function() {
    var made = makeApp(SESSION_ROUTES);
    var noTopic = await authedRequest('POST', '/api/writing/submit', { content: contentWithWords(30) });
    var noTopicRes = await made.app.request('/api/writing/submit', noTopic, made.env);
    expect(noTopicRes.status).toBe(400);
    expect((await noTopicRes.json()).error).toBe('请提供有效的写作主题 ID');

    var short = makeApp(SESSION_ROUTES);
    var shortInit = await authedRequest('POST', '/api/writing/submit', { topicId: 1, content: 'short' });
    var shortRes = await short.app.request('/api/writing/submit', shortInit, short.env);
    expect(shortRes.status).toBe(400);
    expect((await shortRes.json()).error).toBe('作文内容不能少于 20 个字符');
    expect(dataCalls(short.binding).length).toBe(0); // 校验短路零 SQL（会话路由除外）
  });

  it('submit topic 不存在 → 404 {error: 写作题目不存在}', async function() {
    var made = makeApp(SESSION_ROUTES.concat(submitRoutes({ topicRow: null })));
    var init = await authedRequest('POST', '/api/writing/submit', { topicId: 99999, content: contentWithWords(30) });
    var res = await made.app.request('/api/writing/submit', init, made.env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: '写作题目不存在' });
  });

  it('history/:id 他人作文 → 404 {error: 作文不存在}；无效 ID → 400', async function() {
    var made = makeApp(SESSION_ROUTES.concat(submitRoutes({ essayRow: [] })));
    var init = await authedRequest('GET', '/api/writing/history/999');
    var res = await made.app.request('/api/writing/history/999', init, made.env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: '作文不存在' });

    var badInit = await authedRequest('GET', '/api/writing/history/abc');
    var badRes = await made.app.request('/api/writing/history/abc', badInit, made.env);
    expect(badRes.status).toBe(400);
    expect((await badRes.json()).error).toBe('无效的作文 ID');
  });

  it('evaluate/analyze 校验文案逐字：<20 字符 / >10000 字符 / analyze <10 字符', async function() {
    var made = makeApp(SESSION_ROUTES);
    var shortInit = await authedRequest('POST', '/api/writing/evaluate', { text: 'short' });
    var shortRes = await made.app.request('/api/writing/evaluate', shortInit, made.env);
    expect(shortRes.status).toBe(400);
    expect((await shortRes.json()).error).toBe('文本内容不能少于 20 个字符');

    var longInit = await authedRequest('POST', '/api/writing/analyze', { text: 'a'.repeat(10001) });
    var longRes = await made.app.request('/api/writing/analyze', longInit, made.env);
    expect(longRes.status).toBe(400);
    expect((await longRes.json()).error).toBe('文本内容不能超过 10000 个字符');

    var tinyInit = await authedRequest('POST', '/api/writing/analyze', { text: 'abc' });
    var tinyRes = await made.app.request('/api/writing/analyze', tinyInit, made.env);
    expect(tinyRes.status).toBe(400);
    expect((await tinyRes.json()).error).toBe('文本内容不能少于 10 个字符');
  });

  it('/analyze：本地分析无 DB，响应键 success/analysis/complexityMarkers/topVocabulary', async function() {
    var made = makeApp(SESSION_ROUTES);
    var init = await authedRequest('POST', '/api/writing/analyze', { text: contentWithWords(30) });
    var res = await made.app.request('/api/writing/analyze', init, made.env);

    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.analysis.wordCount).toBe(30);
    expect(body.complexityMarkers).toBeDefined();
    expect(body.topVocabulary).toBeDefined();
    expect(dataCalls(made.binding).length).toBe(0); // 零业务 DB
  });

  it('/stats：data 十键直发（无 success 包裹）', async function() {
    var made = makeApp(SESSION_ROUTES.concat([
      { match: /COUNT\(DISTINCT DATE\(submitted_at\)\)/, result: ok.select([{
        totalEssays: 2, evaluatedCount: 1, avgWordCount: 90, totalWords: 180,
        avgScore: 78.5, bestScore: 85, totalTimeSpent: 300, activeDays: 1, recentCount: 2
      }]) },
      { match: /cefr_level/, result: ok.select([{ cefr_level: 'B2', count: 1 }]) }
    ]));
    var init = await authedRequest('GET', '/api/writing/stats');
    var res = await made.app.request('/api/writing/stats', init, made.env);

    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBeUndefined();
    expect(Object.keys(body).sort()).toEqual([
      'activeDays', 'avgScore', 'avgWordCount', 'bestScore', 'cefrDistribution',
      'evaluatedCount', 'recentCount', 'totalEssays', 'totalTimeSpent', 'totalWords'
    ]);
  });

  it('/templates 端点砍除：404 兜底（决策 D3 防回归）', async function() {
    var made = makeApp([]);
    var init = await authedRequest('GET', '/api/writing/templates');
    var res = await made.app.request('/api/writing/templates', init, made.env);
    expect(res.status).toBe(404);
    expect(made.binding.calls.length).toBe(0);
  });

  it('GET /topics：query 透传，{topics, pagination} 直通', async function() {
    var made = makeApp(SESSION_ROUTES.concat([
      { match: /SELECT COUNT\(\*\) AS total FROM writing_topics/, result: ok.select([{ total: 20 }]) },
      { match: /FROM writing_topics wt/, result: ok.select([{ id: 1, title: 'My Hobby', level: 'A1' }]) }
    ]));
    var init = await authedRequest('GET', '/api/writing/topics?page=1&limit=5&level=beginner&type=email');
    var res = await made.app.request('/api/writing/topics?page=1&limit=5&level=beginner&type=email', init, made.env);

    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.topics.length).toBe(1);
    expect(body.pagination.total).toBe(20);
    var countCall = dataCalls(made.binding)[0]; // 会话路由之后的第一条业务 SQL
    expect(countCall.sql).toContain("wt.level IN ('A1','A2')");
    expect(countCall.sql).toContain('wt.type = ?');
    expect(countCall.params).toEqual(['email']);
  });
});

describe('SQL 方言与迁移 schema 断言', function() {
  var migrationSql = fs.readFileSync(path.join(__dirname, '../migrations/0019_writing_schema.sql'), 'utf8');
  /* 剥掉 -- 注释行（头注释含 MySQL 映射说明词，方言断言只看 DDL 本体） */
  var migrationDdl = migrationSql.split('\n').filter(function(l) { return l.trim().indexOf('--') !== 0; }).join('\n');

  it('迁移：AUTOINCREMENT + source_id UNIQUE（seed 幂等根基）+ ENUM→CHECK', function() {
    expect(migrationDdl).toMatch(/id INTEGER PRIMARY KEY AUTOINCREMENT/);
    expect(migrationDdl).toContain('CONSTRAINT uk_writing_topics_source_id UNIQUE (source_id)');
    expect(migrationDdl).toMatch(/type TEXT NOT NULL DEFAULT 'essay' CHECK \(type IN \('essay','email','story','summary','opinion'\)\)/);
    expect(migrationDdl).toMatch(/status TEXT NOT NULL DEFAULT 'submitted' CHECK \(status IN \('submitted','evaluated'\)\)/);
    expect(migrationDdl).not.toMatch(/AUTO_INCREMENT|ENGINE=|CHARSET|ENUM\(/i);
  });

  it('服务层 SQL 无 MySQL 方言残留（LEFT/FIELD/FLOOR/LEAST/NOW/CURDATE/RAND）', async function() {
    var made = makeEnv(submitRoutes().concat([
      { match: /COUNT\(DISTINCT DATE\(submitted_at\)\)/, result: ok.select([{ totalEssays: 1, evaluatedCount: 1, avgWordCount: 80, totalWords: 80, avgScore: 80, bestScore: 80, totalTimeSpent: 60, activeDays: 1, recentCount: 1 }]) },
      { match: /cefr_level/, result: ok.select([{ cefr_level: 'B2', count: 1 }]) },
      { match: /SELECT COUNT\(\*\) AS total FROM writing_topics/, result: ok.select([{ total: 0 }]) },
      { match: /FROM writing_topics wt/, result: ok.select([]) }
    ]));
    await WritingService.submitEssay(made.db, 7, { topicId: 1, title: 'T', content: contentWithWords(80), timeSpent: 60, type: 'essay', autoEvaluate: true });
    await WritingService.getStats(made.db, 7);
    await WritingService.getTopics(made.db, {});
    var allSql = made.binding.calls.map(function(x) { return x.sql; }).join('\n');
    expect(allSql).not.toMatch(/\bLEFT\s*\(|FIELD\s*\(|FLOOR\s*\(|LEAST\s*\(|NOW\(\)|CURDATE|ORDER BY RAND|DATE_SUB|ON DUPLICATE/);
    expect(allSql).toContain("datetime('now')");
  });
});
