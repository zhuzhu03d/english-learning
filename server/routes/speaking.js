/**
 * Speaking Routes
 * Prompts, recording submission, evaluation, history, stats, local pronunciation analysis.
 * Target: ~300 lines
 */

var express = require('express');
var pool = require('../config/database');
var SpeakingService = require('../services/speaking.service');
var Pronunciation = require('../utils/pronunciation');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET /prompts - Speaking prompts by category/level/type
// ============================================================
router.get('/prompts', authenticateToken, async function(req, res, next) {
  try {
    var category = req.query.category || '';
    var level = req.query.level || '';
    var difficulty = req.query.difficulty ? parseInt(req.query.difficulty) : null;
    var type = req.query.type || ''; // description, opinion, conversation, presentation

    var result = await SpeakingService.listPrompts({
      category: category,
      level: level,
      difficulty: difficulty,
      type: type
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /evaluate - Submit recording for evaluation
// ============================================================
router.post('/evaluate', authenticateToken, async function(req, res, next) {
  try {
    var promptId = parseInt(req.body.promptId);
    var audioUrl = (req.body.audioUrl || '').trim();
    var duration = parseInt(req.body.duration) || 0; // in seconds
    var transcript = (req.body.transcript || '').trim(); // optional ASR transcript

    if (!promptId || isNaN(promptId)) {
      return res.status(400).json({ error: '请提供有效的口语题目 ID' });
    }
    if (!audioUrl) {
      return res.status(400).json({ error: '请提供录音文件' });
    }
    if (duration < 5) {
      return res.status(400).json({ error: '录音时长不能少于 5 秒' });
    }
    if (duration > 600) {
      return res.status(400).json({ error: '录音时长不能超过 10 分钟' });
    }

    // Get expected text from prompt for comparison
    var [promptRows] = await pool.execute(
      'SELECT id, title, sample_answer_start FROM speaking_prompts WHERE id = ? AND is_active = 1',
      [promptId]
    );
    if (!promptRows[0]) {
      return res.status(404).json({ error: '口语题目不存在' });
    }

    var prompt = promptRows[0];

    // Save recording via service
    var result = await SpeakingService.saveRecording(req.userId, {
      promptId: promptId,
      audioUrl: audioUrl,
      duration: duration,
      transcript: transcript
    });

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    var recordId = result.data.recordId;

    // If we have a transcript and a sample answer, run local pronunciation analysis
    var localAnalysis = null;
    if (transcript && prompt.sample_answer_start) {
      localAnalysis = Pronunciation.analyze(prompt.sample_answer_start, transcript, {
        mode: 'speaking'
      });
    }

    res.status(201).json({
      message: '录音已提交',
      recordId: recordId,
      status: 'pending_evaluation',
      localAnalysis: localAnalysis,
      note: localAnalysis ? '本地分析结果仅供参考，AI 评估完成后将更新详细评分' : '等待 AI 语音评估'
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /quick-score - Quick local pronunciation scoring (no recording saved)
// ============================================================
router.post('/quick-score', authenticateToken, async function(req, res, next) {
  try {
    var expectedText = (req.body.expectedText || '').trim();
    var spokenText = (req.body.spokenText || '').trim();

    if (!expectedText || !spokenText) {
      return res.status(400).json({ error: '请提供期望文本和识别文本' });
    }

    var score = Pronunciation.quickScore(expectedText, spokenText);
    var detailedAnalysis = Pronunciation.analyze(expectedText, spokenText);

    res.json({
      quickScore: score,
      detailedAnalysis: detailedAnalysis
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /score-word - Score individual word pronunciation
// ============================================================
router.post('/score-word', authenticateToken, async function(req, res, next) {
  try {
    var expectedWord = (req.body.expectedWord || '').trim();
    var spokenWord = (req.body.spokenWord || '').trim();

    if (!expectedWord || !spokenWord) {
      return res.status(400).json({ error: '请提供期望单词和发音单词' });
    }

    var result = Pronunciation.scoreWord(expectedWord, spokenWord);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /history - Speaking practice history
// ============================================================
router.get('/history', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 10;
    var status = req.query.status || '';
    var promptId = req.query.promptId ? parseInt(req.query.promptId) : null;

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 10;

    var result = await SpeakingService.getHistory(req.userId, {
      page: page,
      limit: limit,
      status: status,
      promptId: promptId
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /stats - Speaking statistics dashboard
// ============================================================
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    var result = await SpeakingService.getUserStats(req.userId);
    res.json(result.data || result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /history/:id - Single recording detail with full feedback
// ============================================================
router.get('/history/:id', authenticateToken, async function(req, res, next) {
  try {
    var recordId = parseInt(req.params.id);
    if (!recordId || isNaN(recordId)) {
      return res.status(400).json({ error: '无效的记录 ID' });
    }

    var [record] = await pool.execute(
      'SELECT sh.*, sp.title AS prompt_title, sp.type AS prompt_type, sp.level AS prompt_level, sp.category AS prompt_category, ' +
      'sp.sample_answer_start AS reference_text ' +
      'FROM speaking_history sh LEFT JOIN speaking_prompts sp ON sp.id = sh.prompt_id ' +
      'WHERE sh.id = ? AND sh.user_id = ?',
      [recordId, req.userId]
    );

    if (!record[0]) {
      return res.status(404).json({ error: '记录不存在或不属于当前用户' });
    }

    var rec = record[0];

    // If there's a transcript and reference text, run local analysis on demand
    if (rec.transcript && rec.reference_text && rec.status === 'evaluated') {
      rec.localReAnalysis = Pronunciation.analyze(rec.reference_text, rec.transcript);
    }

    res.json(rec);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
