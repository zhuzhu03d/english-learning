/**
 * Reading Routes
 * Passage browsing, detail, answer submission, stats, recommendations.
 * Target: ~300 lines
 */

var express = require('express');
var pool = require('../config/database');
var ReadingService = require('../services/reading.service');
var ReadingValidator = require('../validators/reading.validator');
var SearchService = require('../services/search.service');
var TextAnalysis = require('../utils/text-analysis');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET /passages - Passage list with filters
// ============================================================
router.get('/passages', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 10;
    var level = req.query.level || '';
    var category = req.query.category || '';
    var difficulty = req.query.difficulty ? parseInt(req.query.difficulty) : null;
    var wordCountMin = req.query.wordCountMin ? parseInt(req.query.wordCountMin) : null;
    var wordCountMax = req.query.wordCountMax ? parseInt(req.query.wordCountMax) : null;
    var sortBy = req.query.sortBy || 'created_at';
    var sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 10;

    // Validate query parameters
    var validation = ReadingValidator.validateReadingQuery({
      page: page,
      limit: limit,
      level: level,
      category: category,
      difficulty: difficulty
    });
    if (!validation.isValid) {
      return res.status(400).json({ error: validation.errors[0] });
    }

    var result = await ReadingService.getPassages(req.userId, {
      page: page,
      limit: limit,
      level: level,
      category: category,
      difficulty: difficulty,
      wordCountMin: wordCountMin,
      wordCountMax: wordCountMax,
      sortBy: sortBy,
      sortOrder: sortOrder
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /passages/:id - Passage detail with questions & vocab highlights
// ============================================================
router.get('/passages/:id', authenticateToken, async function(req, res, next) {
  try {
    var passageId = parseInt(req.params.id);
    if (!passageId || isNaN(passageId)) {
      return res.status(400).json({ error: '无效的阅读文章 ID' });
    }

    var result = await ReadingService.getPassageDetail(passageId, req.userId);
    if (!result.success) {
      return res.status(404).json({ error: result.error });
    }

    res.json(result.passage);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /passages/:id/submit - Submit answers (with XP awarding)
// ============================================================
router.post('/passages/:id/submit', authenticateToken, async function(req, res, next) {
  try {
    var passageId = parseInt(req.params.id);
    var answers = req.body.answers;
    var timeSpent = parseInt(req.body.timeSpent) || 0;

    // Validate input
    var validation = ReadingValidator.validateAnswerSubmission({ passageId: passageId, answers: answers });
    if (!validation.isValid) {
      return res.status(400).json({ error: validation.errors[0] });
    }

    var result = await ReadingService.submitAnswers(req.userId, passageId, answers, timeSpent);

    if (!result.success) {
      return res.status(result.notFound ? 404 : 400).json({ error: result.error });
    }

    res.status(201).json({
      results: result.results,
      summary: result.summary,
      message: result.message
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /passages/:id/rate - Rate a passage
// ============================================================
router.post('/passages/:id/rate', authenticateToken, async function(req, res, next) {
  try {
    var passageId = parseInt(req.params.id);
    var rating = parseInt(req.body.rating);
    var reviewText = (req.body.review || '').trim();

    if (!passageId || isNaN(passageId)) {
      return res.status(400).json({ error: '无效的文章 ID' });
    }
    if (isNaN(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: '评分必须在 1-5 之间' });
    }

    // Check existing rating
    var [existingRating] = await pool.execute(
      'SELECT id FROM passage_ratings WHERE user_id = ? AND passage_id = ?',
      [req.userId, passageId]
    );

    if (existingRating[0]) {
      await pool.execute(
        'UPDATE passage_ratings SET rating = ?, review_text = ?, updated_at = NOW() WHERE id = ?',
        [rating, reviewText.length > 0 ? reviewText : null, existingRating[0].id]
      );
    } else {
      await pool.execute(
        'INSERT INTO passage_ratings (user_id, passage_id, rating, review_text, created_at) VALUES (?, ?, ?, ?, NOW())',
        [req.userId, passageId, rating, reviewText.length > 0 ? reviewText : null]
      );
    }

    // Recalculate average
    var [ratingStats] = await pool.execute(
      'SELECT AVG(rating) AS avg_rating, COUNT(*) AS total_ratings FROM passage_ratings WHERE passage_id = ?',
      [passageId]
    );

    await pool.execute(
      'UPDATE reading_passages SET avg_rating = ?, total_ratings = ? WHERE id = ?',
      [Math.round(ratingStats[0].avg_rating * 100) / 100, ratingStats[0].total_ratings, passageId]
    );

    res.json({
      message: '评分已保存',
      rating: rating,
      newAverage: Math.round(ratingStats[0].avg_rating * 100) / 100,
      totalRatings: ratingStats[0].total_ratings
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /stats - Reading statistics dashboard
// ============================================================
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    var result = await ReadingService.getProgress(req.userId);
    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }

    var enrichedStats = result.data || {};

    // Weekly activity heatmap data (reading_completions is the source of truth)
    var [weeklyData] = await pool.execute(
      'SELECT DATE(rc.completed_at) AS date, COUNT(*) AS passages_read, SUM(rc.score) AS total_score, SUM(p.word_count) AS words_read ' +
      'FROM reading_completions rc INNER JOIN reading_passages p ON p.id = rc.passage_id ' +
      'WHERE rc.user_id = ? AND rc.completed_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) GROUP BY DATE(rc.completed_at)',
      [req.userId]
    );

    // Map the service's snake_case overview onto the flat camelCase fields this API has always returned
    var overview = enrichedStats.overview || {};
    enrichedStats.totalTimeSpent = parseInt(overview.total_time_spent) || 0;

    var totalWordsRead = 0;
    for (var i = 0; i < weeklyData.length; i++) {
      totalWordsRead += parseInt(weeklyData[i].words_read) || 0;
    }
    enrichedStats.totalWordsRead = totalWordsRead;

    // Calculate average reading speed
    if (enrichedStats.totalTimeSpent > 0 && totalWordsRead > 0) {
      enrichedStats.averageReadingSpeedWPM = Math.round(totalWordsRead / (enrichedStats.totalTimeSpent / 60));
    } else {
      enrichedStats.averageReadingSpeedWPM = 0;
    }

    enrichedStats.weeklyActivity = weeklyData;

    res.json(enrichedStats);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /recommended - Personalized passage recommendations
// ============================================================
router.get('/recommended', authenticateToken, async function(req, res, next) {
  try {
    var limit = parseInt(req.query.limit) || 8;
    if (limit < 1 || limit > 20) limit = 8;

    var result = await ReadingService.getRecommendation(req.userId, limit);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /history - Reading history with pagination
// ============================================================
router.get('/history', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 15;
    var status = req.query.status || ''; // completed, in_progress

    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 15;
    var offset = (page - 1) * limit;

    // reading_completions only stores finished reads, so a non-"completed"
    // status filter can never match anything.
    if (status && status !== 'completed') {
      return res.json({
        history: [],
        pagination: { page: page, limit: limit, total: 0, totalPages: 0 }
      });
    }

    var countSql = 'SELECT COUNT(*) AS total FROM reading_completions rc WHERE rc.user_id = ?';
    var [countResult] = await pool.execute(countSql, [req.userId]);
    var total = countResult[0].total;

    // limit/offset are parseInt-sanitized integers above, safe to inline
    // (avoids prepared-statement LIMIT ? binding quirks).
    var dataSql =
      'SELECT rc.passage_id, p.title, p.level, p.category, p.difficulty_score AS difficulty, p.word_count, ' +
      'p.reading_time_estimate AS estimated_read_time, \'completed\' AS status, ' +
      'rc.score, rc.accuracy, rc.time_spent AS read_duration, rc.completed_at, rc.attempt_count ' +
      'FROM reading_completions rc INNER JOIN reading_passages p ON p.id = rc.passage_id ' +
      'WHERE rc.user_id = ? ORDER BY rc.completed_at DESC LIMIT ' + limit + ' OFFSET ' + offset;

    var [history] = await pool.execute(dataSql, [req.userId]);

    res.json({
      history: history,
      pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /search - Search passages by title/content
// ============================================================
router.get('/search', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());
    var limit = parseInt(req.query.limit) || 20;

    if (!query || query.length < 1) {
      return res.status(400).json({ error: '请输入搜索内容' });
    }

    // TODO(Block2): SearchService.searchReading 将随 search 模块上线补齐
    var result = await SearchService.searchReading(req.userId, query, { limit: limit });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
