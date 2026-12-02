'use strict';

/* ===== /api/writing 路由 — 自 server/routes/writing.js 移植（Hono）=====
 * 响应键名/错误文案/状态码与旧栈逐字对齐；指标重算/落库/评估/XP 全在 service。
 * 契约要点：
 *  - /submit 成功 201 直发 result.data（essayId 顶层可读）；
 *  - /evaluate 与 /ai-correct 共用同一 handler（/ai-correct 为历史别名：原契约方
 *    js/utils/constants.js 属未接入的模块化脚手架，已删除；别名保留兼容）；
 *  - /analyze 契约零变更原样保留（TextAnalysis 直调，无 DB）；
 *  - /templates 端点砍除（writing_templates 不建表，请求落 404 兜底而非 500）；
 * 差异：express → Hono（req.* → c.req.*）；apiLimiter/aiLimiter 暂缺
 * （Workers Rate Limiting 为 Block 12 TODO，与 auth/state 路由同口径）。
 */

var { Hono } = require('hono');
var WritingService = require('../services/writing.service');
var TextAnalysis = require('../utils/text-analysis');
var { authenticateToken } = require('../middleware/auth');

var router = new Hono();

// GET /topics - Writing topics list（列表无 success 包裹，直接透传 { topics, pagination }）
router.get('/topics', authenticateToken, async function(c) {
  var db = c.get('db');
  var q = c.req.query.bind(c.req);
  var result = await WritingService.getTopics(db, {
    page: parseInt(q('page')) || 1,
    limit: parseInt(q('limit')) || 20,
    level: q('level') || '',
    category: q('category') || '',
    type: q('type') || '',
    difficulty: q('difficulty') ? parseInt(q('difficulty')) : null
  });

  return c.json(result);
});

// GET /topics/:id - Topic detail（含 sample_essay 学习参考）
router.get('/topics/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var topicId = parseInt(c.req.param('id'));
  if (!topicId || isNaN(topicId)) {
    return c.json({ error: '无效的写作题目 ID' }, 400);
  }

  var result = await WritingService.getTopicDetail(db, topicId);
  if (!result.success) {
    return c.json({ error: result.message }, 404);
  }

  return c.json(result.data);
});

// POST /submit - Submit essay（成功 201 直发 result.data）
router.post('/submit', authenticateToken, async function(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });
  var topicId = parseInt(body.topicId);
  var content = (body.content || '').trim();
  var title = (body.title || '').trim();
  var timeSpent = parseInt(body.timeSpent) || 0;
  var type = body.type || '';
  var autoEvaluate = body.autoEvaluate !== false; // 默认为 true

  if (!topicId || isNaN(topicId)) {
    return c.json({ error: '请提供有效的写作主题 ID' }, 400);
  }
  if (!content || content.length < 20) {
    return c.json({ error: '作文内容不能少于 20 个字符' }, 400);
  }
  if (content.length > 10000) {
    return c.json({ error: '作文内容不能超过 10000 个字符' }, 400);
  }

  // service 返 { success, data:{ essayId, ... } }，路由读 result.data 201 直发；
  // 客户端 wordCount/textAnalysis 不传入（服务端统一重算）。
  var result = await WritingService.submitEssay(db, c.get('userId'), {
    topicId: topicId,
    title: title,
    content: content,
    timeSpent: timeSpent,
    type: type,
    autoEvaluate: autoEvaluate
  });

  if (!result.success) {
    return c.json({ error: result.message }, result.notFound ? 404 : 400);
  }

  return c.json(result.data, 201);
});

// POST /evaluate | POST /ai-correct - 独立写作评估
// 本地规则评估（service evaluateText，无 AI 依赖）；/ai-correct 为历史别名（契约方模块已删除），共用同一 handler。
async function handleEvaluate(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });
  var text = (body.text || '').trim();
  var topicId = body.topicId ? parseInt(body.topicId) : null;
  var level = body.level || '';
  var type = body.type || '';

  if (!text || text.length < 20) {
    return c.json({ error: '文本内容不能少于 20 个字符' }, 400);
  }
  if (text.length > 10000) {
    return c.json({ error: '文本内容不能超过 10000 个字符' }, 400);
  }

  var result = await WritingService.evaluateText(db, text, {
    topicId: topicId,
    level: level,
    type: type
  });

  // 响应为 service data 解包（键位与旧栈 /evaluate 对齐）
  var d = result.data;
  return c.json({
    success: true,
    evaluation: d.evaluation,
    textAnalysis: d.textAnalysis,
    estimatedCEFR: d.estimatedCEFR
  });
}
router.post('/evaluate', authenticateToken, handleEvaluate);
router.post('/ai-correct', authenticateToken, handleEvaluate);

// POST /analyze - 本地文本分析（无需 AI）（契约零变更原样保留）
router.post('/analyze', authenticateToken, async function(c) {
  var body = await c.req.json().catch(function() { return {}; });
  var text = (body.text || '').trim();

  if (!text || text.length < 10) {
    return c.json({ error: '文本内容不能少于 10 个字符' }, 400);
  }
  // 审计 🟡-15：/analyze 与 /submit、/evaluate 同口径加上限，
  // 防 5MB 级超长文本全量进分析器（CPU/内存放大）
  if (text.length > 10000) {
    return c.json({ error: '文本内容不能超过 10000 个字符' }, 400);
  }

  var analysis = TextAnalysis.analyze(text);
  var complexityMarkers = TextAnalysis.detectComplexityMarkers(text);
  var vocabulary = TextAnalysis.extractVocabulary(text, { maxResults: 30 });

  return c.json({
    success: true,
    analysis: analysis,
    complexityMarkers: complexityMarkers,
    topVocabulary: vocabulary
  });
});

// GET /history - Essay history with pagination（{essays, pagination} 直通不包裹）
router.get('/history', authenticateToken, async function(c) {
  var db = c.get('db');
  var q = c.req.query.bind(c.req);
  var page = parseInt(q('page')) || 1;
  var limit = parseInt(q('limit')) || 10;
  var status = q('status') || '';
  var type = q('type') || '';

  if (page < 1) page = 1;
  if (limit < 1 || limit > 30) limit = 10;

  var result = await WritingService.getEssays(db, c.get('userId'), {
    page: page,
    limit: limit,
    status: status,
    type: type
  });

  return c.json(result);
});

// GET /history/:id - Essay detail（归属校验在 service，他人作文 404）
router.get('/history/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var essayId = parseInt(c.req.param('id'));
  if (!essayId || isNaN(essayId)) {
    return c.json({ error: '无效的作文 ID' }, 400);
  }

  var result = await WritingService.getEssayDetail(db, c.get('userId'), essayId);
  if (!result.success) {
    return c.json({ error: result.message }, 404);
  }

  return c.json(result.data);
});

// GET /stats - Writing statistics dashboard（响应即 data 十键）
router.get('/stats', authenticateToken, async function(c) {
  var db = c.get('db');
  var result = await WritingService.getStats(db, c.get('userId'));
  if (!result.success) {
    return c.json({ error: result.message }, 400);
  }

  return c.json(result.data);
});

// /templates 端点砍除（决策 D3）：writing_templates 无内容源不建表，
// 未注册路由 → 404 兜底（砍除后 404 而非 500）。

module.exports = router;
