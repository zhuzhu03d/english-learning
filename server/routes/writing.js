/**
 * Writing Routes
 * Topics, essay submission, local-rule evaluation, history, stats, text analysis.
 *
 * P1 切片 3 整文件重写（docs/plans/PLAN_20261015_writing-slice.md §7）：
 *   - 方法名与 service 契约对齐（getTopics/getTopicDetail/submitEssay/evaluateText/
 *     getEssayDetail/getEssays/getStats），销在册缺陷①（listTopics/getEssayHistory/getUserStats 错位）；
 *   - /submit 改读 service 顶层 data（result.data.essayId），成功 201 直发 result.data，
 *     销缺陷②（旧 :106 取 result.data 得 undefined 后 :109 TypeError → 落库成功但响应 500）；
 *   - /templates 端点砍除（writing_templates 幻影表不建，决策 D3，请求落 404 兜底而非 500）；
 *   - AI 评估降级本地规则评估器（service 内部走 utils/essay-evaluator），路由不再 require
 *     ai.service，销缺陷④；新增 POST /ai-correct 别名（js/utils/constants.js:246 前端契约），销缺陷⑦；
 *   - 删除死导入 PdfGenerator/sanitizeInput（缺陷⑤）；/stats 路由内联 CEFR SQL 迁入 service（缺陷⑥）；
 *   - /analyze 端点契约零变更原样保留（修前唯一可用端点，冒烟回归项）。
 */

var express = require('express');
var WritingService = require('../services/writing.service');
var TextAnalysis = require('../utils/text-analysis');
var { authenticateToken } = require('../middleware/authMiddleware');
var { apiLimiter, aiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET /topics - Writing topics list（列表无 success 包裹，直接透传 { topics, pagination }）
// ============================================================
router.get('/topics', authenticateToken, async function(req, res, next) {
  try {
    var result = await WritingService.getTopics({
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 20,
      level: req.query.level || '',
      category: req.query.category || '',
      type: req.query.type || '',
      difficulty: req.query.difficulty ? parseInt(req.query.difficulty) : null
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /topics/:id - Topic detail（含 sample_essay 学习参考；listening :50-66 同款 404 形态）
// ============================================================
router.get('/topics/:id', authenticateToken, async function(req, res, next) {
  try {
    var topicId = parseInt(req.params.id);
    if (!topicId || isNaN(topicId)) {
      return res.status(400).json({ error: '无效的写作题目 ID' });
    }

    var result = await WritingService.getTopicDetail(topicId);
    if (!result.success) {
      return res.status(404).json({ error: result.message });
    }

    res.json(result.data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /submit - Submit essay（指标重算/落库/评估/XP 全在 service；成功 201 直发 result.data）
// ============================================================
router.post('/submit', authenticateToken, async function(req, res, next) {
  try {
    var topicId = parseInt(req.body.topicId);
    var content = (req.body.content || '').trim();
    var title = (req.body.title || '').trim();
    var timeSpent = parseInt(req.body.timeSpent) || 0;
    var type = req.body.type || '';
    var autoEvaluate = req.body.autoEvaluate !== false; // Default to true

    if (!topicId || isNaN(topicId)) {
      return res.status(400).json({ error: '请提供有效的写作主题 ID' });
    }
    if (!content || content.length < 20) {
      return res.status(400).json({ error: '作文内容不能少于 20 个字符' });
    }
    if (content.length > 10000) {
      return res.status(400).json({ error: '作文内容不能超过 10000 个字符' });
    }

    // 契约修复点（缺陷②）：service 返 { success, data:{ essayId, ... } }，
    // 路由读 result.data 201 直发——不再有旧 :109 essayData.essayId TypeError。
    // 客户端 wordCount/textAnalysis 不再传入（服务端统一重算，销缺陷⑥重算漂移）。
    var result = await WritingService.submitEssay(req.userId, {
      topicId: topicId,
      title: title,
      content: content,
      timeSpent: timeSpent,
      type: type,
      autoEvaluate: autoEvaluate
    });

    if (!result.success) {
      return res.status(result.notFound ? 404 : 400).json({ error: result.message });
    }

    res.status(201).json(result.data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /evaluate | POST /ai-correct - Standalone writing evaluation (rate limited)
// 本地规则评估（service evaluateText，无 AI 依赖）；/ai-correct 为前端
// js/utils/constants.js:246 WRITING_AI_CORRECT 的别名，共用同一 handler。
// ============================================================
async function handleEvaluate(req, res, next) {
  try {
    var text = (req.body.text || '').trim();
    var topicId = req.body.topicId ? parseInt(req.body.topicId) : null;
    var level = req.body.level || '';
    var type = req.body.type || '';

    if (!text || text.length < 20) {
      return res.status(400).json({ error: '文本内容不能少于 20 个字符' });
    }
    if (text.length > 10000) {
      return res.status(400).json({ error: '文本内容不能超过 10000 个字符' });
    }

    var result = await WritingService.evaluateText(text, {
      topicId: topicId,
      level: level,
      type: type
    });

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    // 响应为 service data 解包（键位与旧 /evaluate :224-229 对齐）
    var d = result.data;
    res.json({
      success: true,
      evaluation: d.evaluation,
      textAnalysis: d.textAnalysis,
      estimatedCEFR: d.estimatedCEFR
    });
  } catch (err) {
    next(err);
  }
}
router.post('/evaluate', authenticateToken, aiLimiter, handleEvaluate);
router.post('/ai-correct', authenticateToken, aiLimiter, handleEvaluate);

// ============================================================
// POST /analyze - Local text analysis (no AI needed)（原 :238-259 原样保留，契约零变更）
// ============================================================
router.post('/analyze', authenticateToken, async function(req, res, next) {
  try {
    var text = (req.body.text || '').trim();

    if (!text || text.length < 10) {
      return res.status(400).json({ error: '文本内容不能少于 10 个字符' });
    }
    // 审计 🟡-15：/analyze 与 /submit、/evaluate 同口径加上限，
    // 防 5MB 级超长文本全量进分析器（CPU/内存放大）
    if (text.length > 10000) {
      return res.status(400).json({ error: '文本内容不能超过 10000 个字符' });
    }

    var analysis = TextAnalysis.analyze(text);
    var complexityMarkers = TextAnalysis.detectComplexityMarkers(text);
    var vocabulary = TextAnalysis.extractVocabulary(text, { maxResults: 30 });

    res.json({
      success: true,
      analysis: analysis,
      complexityMarkers: complexityMarkers,
      topVocabulary: vocabulary
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /history - Essay history with pagination（缺陷① :160 getEssayHistory 错位修复 → getEssays）
// ============================================================
router.get('/history', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 10;
    var status = req.query.status || '';
    var type = req.query.type || '';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 10;

    var result = await WritingService.getEssays(req.userId, {
      page: page,
      limit: limit,
      status: status,
      type: type
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /history/:id - Essay detail（归属校验在 service，他人作文 404）
// ============================================================
router.get('/history/:id', authenticateToken, async function(req, res, next) {
  try {
    var essayId = parseInt(req.params.id);
    if (!essayId || isNaN(essayId)) {
      return res.status(400).json({ error: '无效的作文 ID' });
    }

    var result = await WritingService.getEssayDetail(req.userId, essayId);
    if (!result.success) {
      return res.status(404).json({ error: result.message });
    }

    res.json(result.data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /stats - Writing statistics dashboard（聚合 + CEFR 分布 SQL 全在 service，
// 销缺陷① :178 getUserStats 错位与 :184-188 路由内联 SQL；响应即 data 十键）
// ============================================================
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    var result = await WritingService.getStats(req.userId);
    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    res.json(result.data);
  } catch (err) {
    next(err);
  }
});

// /templates 端点砍除（决策 D3）：writing_templates 无内容源不建表，
// 未注册路由 → server.js API 404 兜底（砍除后 404 而非 500）。

module.exports = router;
