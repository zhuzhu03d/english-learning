/**
 * Writing Routes
 * Topics, essay submission, AI evaluation, history, stats, progress tracking.
 * Target: ~300 lines (core routes; AI evaluation helpers kept)
 */

var express = require('express');
var pool = require('../config/database');
var WritingService = require('../services/writing.service');
var AIService = require('../services/ai.service');
var TextAnalysis = require('../utils/text-analysis');
var PdfGenerator = require('../utils/pdf-generator');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
var { apiLimiter, aiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET /topics - Writing topics list
// ============================================================
router.get('/topics', authenticateToken, async function(req, res, next) {
  try {
    var level = req.query.level || '';
    var category = req.query.category || '';
    var type = req.query.type || '';
    var difficulty = req.query.difficulty ? parseInt(req.query.difficulty) : null;

    var result = await WritingService.listTopics({
      level: level,
      category: category,
      type: type,
      difficulty: difficulty
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /templates - Writing templates by type/level
// ============================================================
router.get('/templates', authenticateToken, async function(req, res, next) {
  try {
    var type = req.query.type || '';
    var level = req.query.level || '';

    var [templates] = await pool.execute(
      'SELECT id, title, description, type, level, structure, opening_template, body_template, closing_template, ' +
      'transition_phrases, useful_vocabulary, grammar_points, tips, created_at FROM writing_templates ' +
      (type ? 'WHERE type = ? ' : '') + (level ? (type ? 'AND ' : 'WHERE ') + 'level = ? ' : '') +
      'ORDER BY type ASC, level ASC',
      [].concat(type ? [type] : [], level ? [level] : [])
    );

    res.json({ templates: templates });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /submit - Submit essay (with text analysis & optional AI eval)
// ============================================================
router.post('/submit', authenticateToken, async function(req, res, next) {
  try {
    var topicId = parseInt(req.body.topicId);
    var content = (req.body.content || '').trim();
    var title = (req.body.title || '').trim();
    var wordCount = parseInt(req.body.wordCount) || 0;
    var timeSpent = parseInt(req.body.timeSpent) || 0;
    var type = req.body.type || 'essay';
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

    // Run text analysis on the submitted content
    var textAnalysisResult = TextAnalysis.analyze(content);

    // Submit via service
    var result = await WritingService.submitEssay(req.userId, {
      topicId: topicId,
      content: content,
      title: title,
      wordCount: wordCount,
      timeSpent: timeSpent,
      type: type,
      textAnalysis: textAnalysisResult
    });

    if (!result.success) {
      return res.status(result.notFound ? 404 : 400).json({ error: result.message });
    }

    var essayData = result.data;

    // Trigger AI evaluation if requested
    if (autoEvaluate && essayData.essayId) {
      try {
        var aiResult = await AIService.evaluateWriting(req.userId, content, title || '', type);
        if (aiResult.success) {
          // Save AI evaluation to the essay record
          await pool.execute(
            `UPDATE writing_essays SET score = ?, grammar_score = ?, vocabulary_score = ?, content_score = ?, structure_score = ?, feedback_summary = ?, detailed_feedback = ?, status = 'evaluated', evaluated_at = NOW() WHERE id = ?`,
            [
              aiResult.evaluation.overallScore || aiResult.evaluation.score || 0,
              aiResult.evaluation.scores?.grammarAccuracy || aiResult.evaluation.breakdown?.grammar?.score || 0,
              aiResult.evaluation.scores?.vocabularyUsage || aiResult.evaluation.breakdown?.vocabulary?.score || 0,
              aiResult.evaluation.scores?.taskAchievement || aiResult.evaluation.breakdown?.content?.score || 0,
              aiResult.evaluation.scores?.coherenceCohesion || aiResult.evaluation.breakdown?.coherence?.score || 0,
              aiResult.evaluation.summary || '',
              JSON.stringify(aiResult.evaluation.detailedFeedback || {}),
              essayData.essayId
            ]
          );
          essayData.evaluation = aiResult.evaluation;
          essayData.status = 'evaluated';
        }
      } catch (evalErr) {
        console.error('AI evaluation failed for essay', essayData.essayId, ':', evalErr);
      }
    }

    res.status(201).json({
      message: '作文已提交',
      essayId: essayData.essayId,
      status: essayData.status || 'submitted',
      textAnalysis: textAnalysisResult,
      evaluation: essayData.evaluation || null
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /history - Essay history with pagination
// ============================================================
router.get('/history', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 10;
    var status = req.query.status || '';
    var type = req.query.type || '';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 10;

    var result = await WritingService.getEssayHistory(req.userId, {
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
// GET /stats - Writing statistics dashboard
// ============================================================
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    var result = await WritingService.getUserStats(req.userId);

    // Enrich with CEFR estimation based on recent essays
    var stats = result.data || result;

    // Get CEFR distribution of essays
    var [cefrDist] = await pool.execute(
      "SELECT CASE WHEN score >= 90 THEN 'C2' WHEN score >= 80 THEN 'C1' WHEN score >= 70 THEN 'B2' WHEN score >= 60 THEN 'B1' WHEN score >= 50 THEN 'A2' ELSE 'A1' END AS cefr_level, COUNT(*) AS count FROM writing_essays WHERE user_id = ? AND status = 'evaluated' AND score IS NOT NULL GROUP BY cefr_level ORDER BY FIELD(cefr_level,'A1','A2','B1','B2','C1','C2')",
      [req.userId]
    );
    stats.cefrDistribution = cefrDist;

    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /evaluate - Standalone AI writing evaluation (rate limited)
// ============================================================
router.post('/evaluate', authenticateToken, aiLimiter, async function(req, res, next) {
  try {
    var text = (req.body.text || '').trim();
    var topicId = req.body.topicId ? parseInt(req.body.topicId) : null;
    var level = req.body.level || 'intermediate';
    var type = req.body.type || 'essay';

    if (!text || text.length < 20) {
      return res.status(400).json({ error: '文本内容不能少于 20 个字符' });
    }
    if (text.length > 10000) {
      return res.status(400).json({ error: '文本内容不能超过 10000 个字符' });
    }

    // Run local text analysis first
    var textAnalysis = TextAnalysis.analyze(text);

    // Call AI service for evaluation
    var result = await AIService.evaluateWriting(req.userId, text, '', type);

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    // Combine local analysis with AI evaluation
    res.json({
      success: true,
      evaluation: result.evaluation,
      textAnalysis: textAnalysis,
      estimatedCEFR: textAnalysis.estimatedCEFR
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /analyze - Local text analysis (no AI needed)
// ============================================================
router.post('/analyze', authenticateToken, async function(req, res, next) {
  try {
    var text = (req.body.text || '').trim();

    if (!text || text.length < 10) {
      return res.status(400).json({ error: '文本内容不能少于 10 个字符' });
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

module.exports = router;
