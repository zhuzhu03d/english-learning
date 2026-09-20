/**
 * Listening Routes
 * Dialogues, scripts, dictation, comprehension answers, stats.
 * Target: ~300 lines
 */

var express = require('express');
var ListeningService = require('../services/listening.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET /dialogues - Dialogue list with filters
// ============================================================
router.get('/dialogues', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 10;
    var level = req.query.level || '';
    var category = req.query.category || '';
    var difficulty = req.query.difficulty ? parseInt(req.query.difficulty) : null;
    var sortBy = req.query.sortBy || 'created_at';
    var sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 10;

    var result = await ListeningService.listDialogues(req.userId, {
      page: page,
      limit: limit,
      level: level,
      category: category,
      difficulty: difficulty,
      sortBy: sortBy,
      sortOrder: sortOrder
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /dialogues/:id - Dialogue detail with questions
// ============================================================
router.get('/dialogues/:id', authenticateToken, async function(req, res, next) {
  try {
    var dialogueId = parseInt(req.params.id);
    if (!dialogueId || isNaN(dialogueId)) {
      return res.status(400).json({ error: '无效的听力对话 ID' });
    }

    var result = await ListeningService.getDialogueDetail(req.userId, dialogueId);
    if (!result.success) {
      return res.status(404).json({ error: result.message });
    }

    res.json(result.data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /scripts - Listening scripts list
// ============================================================
router.get('/scripts', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 10;
    var level = req.query.level || '';
    var category = req.query.category || '';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 10;

    var result = await ListeningService.listScripts(req.userId, {
      page: page,
      limit: limit,
      level: level,
      category: category
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /scripts/:id - Script detail with paragraphs & questions
// ============================================================
router.get('/scripts/:id', authenticateToken, async function(req, res, next) {
  try {
    var scriptId = parseInt(req.params.id);
    if (!scriptId || isNaN(scriptId)) {
      return res.status(400).json({ error: '无效的听力脚本 ID' });
    }

    var result = await ListeningService.getScriptDetail(req.userId, scriptId);
    if (!result.success) {
      return res.status(404).json({ error: result.message });
    }

    res.json(result.data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /submit - Submit listening comprehension answers
// ============================================================
router.post('/submit', authenticateToken, async function(req, res, next) {
  try {
    var itemType = req.body.itemType; // 'dialogue' or 'script'
    var itemId = parseInt(req.body.itemId);
    var answers = req.body.answers;
    var timeSpent = parseInt(req.body.timeSpent) || 0;

    if (!itemType || !['dialogue', 'script'].includes(itemType)) {
      return res.status(400).json({ error: 'itemType 必须为 dialogue 或 script' });
    }
    if (!itemId || isNaN(itemId)) {
      return res.status(400).json({ error: '无效的项目 ID' });
    }
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: '请提供答案' });
    }

    var result = await ListeningService.submitAnswers(req.userId, itemType, itemId, answers, timeSpent);

    if (!result.success) {
      return res.status(result.notFound ? 404 : 400).json({ error: result.message });
    }

    res.status(201).json(result.data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /dictation - Submit dictation results (word-by-word comparison)
// ============================================================
router.post('/dictation', authenticateToken, async function(req, res, next) {
  try {
    var scriptId = parseInt(req.body.scriptId);
    var paragraphIndex = parseInt(req.body.paragraphIndex);
    var userText = (req.body.userText || '').trim();
    var timeSpent = parseInt(req.body.timeSpent) || 0;

    if (!scriptId || isNaN(scriptId)) {
      return res.status(400).json({ error: '无效的脚本 ID' });
    }
    if (isNaN(paragraphIndex) || paragraphIndex < 0) {
      return res.status(400).json({ error: '无效的段落索引' });
    }
    if (!userText || userText.length < 3) {
      return res.status(400).json({ error: '听写内容不能少于 3 个字符' });
    }

    // 比对/落库/XP 全部在 service（_compareTranscripts 统一口径，XpService 统一发 XP）
    var result = await ListeningService.submitDictation(req.userId, scriptId, paragraphIndex, userText, timeSpent);

    if (!result.success) {
      return res.status(result.notFound ? 404 : 400).json({ error: result.message });
    }

    res.status(201).json(result.data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /stats - Listening statistics dashboard（SQL 全部在 service，
// 含总时长富化与分族最高分 UNION——原路由内联版第二分支缺 SELECT）
// ============================================================
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    var result = await ListeningService.getUserStats(req.userId);
    res.json(result.data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /history - Listening practice history（实现整体在 service；
// 原路由内联 UNION 第二分支缺 SELECT，无法参数化修复，整段重写）
// ============================================================
router.get('/history', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 15;
    var type = req.query.type || ''; // dialogue, script

    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 15;

    var result = await ListeningService.getHistory(req.userId, { page: page, limit: limit, type: type });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
