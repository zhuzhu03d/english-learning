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
    var validation = ReadingValidator.validateQuery({
      page: page,
      limit: limit,
      level: level,
      category: category,
      difficulty: difficulty
    });
    if (!validation.valid) {
      return res.status(400).json({ error: validation.errors[0] });
    }

    var result = await ReadingService.listPassages(req.userId, {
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

    var result = await ReadingService.getPassageDetail(req.userId, passageId);
    if (!result.success) {
      return res.status(404).json({ error: result.message });
    }

    res.json(result.data);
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
    if (!validation.valid) {
      return res.status(400).json({ error: validation.errors[0] });
    }

    var result = await ReadingService.submitAnswers(req.userId, passageId, answers, timeSpent);

    if (!result.success) {
      return res.status(result.notFound ? 404 : 400).json({ error: result.message });
    }

    res.status(201).json(result.data);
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
    var result = await ReadingService.getUserStats(req.userId);

    // Add text analysis for recent essays/writings if available
    var enrichedStats = result.data || result;

    // Calculate average reading speed
    if (enrichedStats.totalTimeSpent > 0 && enrichedStats.totalWordsRead > 0) {
      enrichedStats.averageReadingSpeedWPM = Math.round(enrichedStats.totalWordsRead / (enrichedStats.totalTimeSpent / 60));
    } else {
      enrichedStats.averageReadingSpeedWPM = 0;
    }

    // Weekly activity heatmap data
    var [weeklyData] = await pool.execute(
      'SELECT DATE(pr.completed_at) AS date, COUNT(*) AS passages_read, SUM(pr.score) AS total_score, SUM(p.word_count) AS words_read ' +
      'FROM passage_reads pr INNER JOIN reading_passages p ON p.id = pr.passage_id ' +
      'WHERE pr.user_id = ? AND pr.status = "completed" AND pr.completed_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) GROUP BY DATE(pr.completed_at)',
      [req.userId]
    );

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

    var result = await ReadingService.getRecommendations(req.userId, { limit: limit });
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

    var conditions = ['pr.user_id = ?'];
    var params = [req.userId];

    if (status) {
      conditions.push('pr.status = ?');
      params.push(status);
    }

    var whereClause = 'WHERE ' + conditions.join(' AND ');

    var countSql = 'SELECT COUNT(*) AS total FROM passage_reads pr ' + whereClause;
    var [countResult] = await pool.execute(countSql, params);
    var total = countResult[0].total;

    var dataSql =
      'SELECT pr.passage_id, p.title, p.level, p.category, p.difficulty, p.word_count, p.estimated_read_time, ' +
      'pr.status, pr.score, pr.accuracy, pr.read_duration, pr.completed_at, pr.attempt_count ' +
      'FROM passage_reads pr INNER JOIN reading_passages p ON p.id = pr.passage_id ' +
      whereClause + ' ORDER BY pr.completed_at DESC LIMIT ? OFFSET ?';

    params.push(limit, offset);

    var [history] = await pool.execute(dataSql, params);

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

    var result = await SearchService.searchReading(req.userId, query, { limit: limit });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
