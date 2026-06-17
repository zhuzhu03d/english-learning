/**
 * Listening Routes
 * Dialogues, scripts, dictation, comprehension answers, stats.
 * Target: ~300 lines
 */

var express = require('express');
var pool = require('../config/database');
var ListeningService = require('../services/listening.service');
var SearchService = require('../services/search.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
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

    // Get the correct text for this paragraph
    var [paragraphRows] = await pool.execute(
      'SELECT english_text FROM script_paragraphs WHERE script_id = ? AND paragraph_order = ?',
      [scriptId, paragraphIndex]
    );

    if (!paragraphRows[0]) {
      return res.status(404).json({ error: '段落不存在' });
    }

    var correctText = paragraphRows[0].english_text;

    // Word-level comparison
    var correctWords = correctText.toLowerCase().split(/\s+/).filter(function(w) { return w.length > 0; });
    var userWords = userText.toLowerCase().split(/\s+/).filter(function(w) { return w.length > 0; });

    var totalWords = correctWords.length;
    var correctCount = 0;
    var wordResults = [];

    for (var i = 0; i < Math.max(correctWords.length, userWords.length); i++) {
      var expected = correctWords[i] || '(missing)';
      var spoken = userWords[i] || '(omitted)';
      var isMatch = expected === spoken && expected !== '(missing)' && spoken !== '(omitted)';
      if (isMatch) correctCount++;

      wordResults.push({
        index: i + 1,
        expected: correctWords[i] || '',
        spoken: userWords[i] || '',
        isCorrect: isMatch
      });
    }

    var accuracy = totalWords > 0 ? Math.round((correctCount / totalWords) * 100) : 0;

    // Save dictation record
    await pool.execute(
      'INSERT INTO dictation_results (user_id, script_id, paragraph_index, user_text, correct_text, accuracy, correct_count, total_words, time_spent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
      [req.userId, scriptId, paragraphIndex, userText, correctText, accuracy, correctCount, totalWords, timeSpent]
    );

    // Award XP
    var xpEarned = Math.max(2, Math.round(accuracy / 10));
    await pool.execute(
      'UPDATE user_profiles SET xp = xp + ?, daily_xp_earned = daily_xp_earned + ? WHERE user_id = ?',
      [xpEarned, xpEarned, req.userId]
    );

    // Log activity
    await pool.execute(
      'INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) VALUES (?, "dictation", "listening_script", ?, ?, NOW())',
      [req.userId, scriptId, JSON.stringify({ accuracy: accuracy, xpEarned: xpEarned, correctCount: correctCount, totalWords: totalWords })]
    );

    res.status(201).json({
      message: '听写结果已保存',
      accuracy: accuracy,
      correctCount: correctCount,
      totalWords: totalWords,
      xpEarned: xpEarned,
      wordResults: wordResults
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /stats - Listening statistics dashboard
// ============================================================
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    var result = await ListeningService.getUserStats(req.userId);

    // Enrich with additional analytics
    var stats = result.data || result;

    // Total listening duration
    var [durationData] = await pool.execute(
      'SELECT COALESCE(SUM(d.duration), 0) AS dialogue_duration FROM listening_dialogues d INNER JOIN listening_completions lc ON lc.dialogue_id = d.id WHERE lc.user_id = ? AND lc.status = "completed"',
      [req.userId]
    );
    var [scriptDurationData] = await pool.execute(
      'SELECT COALESCE(SUM(ls.duration), 0) AS script_duration FROM listening_scripts ls INNER JOIN script_completions sc ON sc.script_id = ls.id WHERE sc.user_id = ? AND sc.status = "completed"',
      [req.userId]
    );

    stats.totalListeningMinutes = Math.round(((durationData[0].dialogue_duration || 0) + (scriptDurationData[0].script_duration || 0)) / 60);

    // Best scores by type
    var [bestScores] = await pool.execute(
      "(SELECT 'dialogue' AS type, MAX(lc.best_score) AS best_score FROM listening_completions lc WHERE lc.user_id = ?) UNION ALL ('script' AS type, MAX(sc.best_score) AS best_score FROM script_completions sc WHERE sc.user_id = ?)",
      [req.userId, req.userId]
    );
    stats.bestScoresByType = bestScores;

    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /history - Listening practice history
// ============================================================
router.get('/history', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 15;
    var type = req.query.type || ''; // dialogue, script

    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 15;
    var offset = (page - 1) * limit;

    var conditions = ['user_id = ?'];
    var params = [req.userId];

    if (type === 'dialogue') {
      conditions.push('dialogue_id IS NOT NULL');
    } else if (type === 'script') {
      conditions.push('script_id IS NOT NULL');
    }

    var whereClause = 'WHERE ' + conditions.join(' AND ');

    // Combined history from both tables
    var [history] = await pool.execute(
      "(SELECT 'dialogue' AS type, lc.dialogue_id AS item_id, d.title, lc.score, lc.accuracy, lc.last_practiced AS date, lc.attempts " +
      "FROM listening_completions lc INNER JOIN listening_dialogues d ON d.id = lc.dialogue_id " +
      whereClause.replace('user_id = ?', 'lc.user_id = ?') +
      ") UNION ALL (" +
      "'script' AS type, sc.script_id AS item_id, s.title, sc.score, sc.accuracy, sc.last_practiced AS date, sc.attempts " +
      "FROM script_completions sc INNER JOIN listening_scripts s ON s.id = sc.script_id " +
      whereClause.replace('user_id = ?', 'sc.user_id = ?') +
      ") ORDER BY date DESC LIMIT ? OFFSET ?",
      [req.userId, req.userId, limit, offset]
    );

    // Count total
    var countSql =
      "(SELECT COUNT(*) AS cnt FROM listening_completions WHERE user_id = ?" + (type ? ' AND dialogue_id IS NOT NULL' : '') + ") UNION ALL " +
      "(SELECT COUNT(*) AS cnt FROM script_completions WHERE user_id = ?" + (type ? ' AND script_id IS NOT NULL' : '') + ")";
    var [countResult] = await pool.execute(countSql, [req.userId, req.userId]);
    var total = (countResult[0].cnt || 0) + (countResult[1].cnt || 0);

    res.json({
      history: history,
      pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /search - Search listening materials
// ============================================================
router.get('/search', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());
    var limit = parseInt(req.query.limit) || 20;

    if (!query || query.length < 1) {
      return res.status(400).json({ error: '请输入搜索内容' });
    }

    var result = await SearchService.searchListening(req.userId, query, { limit: limit });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
