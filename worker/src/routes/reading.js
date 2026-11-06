'use strict';

/* ===== /api/reading 路由（自 server/routes/reading.js 移植，Wave1-②）=====
 * 方言/运行时差异：
 *   - ReadingValidator / SearchService._searchReadingPassages 内联
 *     （泳道文件白名单不含 validator/search.service 文件）
 *   - RAND()→RANDOM()；FIELD()→CASE WHEN；NOW()→datetime('now')；
 *     DATE_SUB(CURDATE(),INTERVAL n DAY)→date('now','-n days')；
 *     LIKE ESCAPE '\\'→ESCAPE '\'（SQLite 字符串字面量无反斜杠转义）
 *
 * POST /passages/:id/submit 事务重设计：读段（文章 + 题目 IN 批查）单发，
 * 写段（reading_answers 明细 + reading_completions upsert + question_records）
 * 一次 batch 原子写（重复提交放行，无占位守卫——完成记录走 upsert 计次）；
 * XP 走 XpService.award。阅读提交无"会话一次性"语义，无 409/404 重复拒绝路径。
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var ReadingService = require('../services/reading.service');
var { escapeLike } = require('../utils/escape-like');

var router = new Hono();

var VALID_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/* 自 server/middleware/sanitizer.js sanitizeInput 内联（strip 标签 + trim） */
function sanitizeInput(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return String(value);
  return value.trim().replace(/<[^>]*>/g, '');
}

function sanitizeString(value, maxLength) {
  if (value === undefined || value === null) return '';
  var str = String(value).trim().replace(/<[^>]*>/g, '');
  if (maxLength !== undefined && str.length > maxLength) str = str.substring(0, maxLength);
  return str;
}

/* 自 server/validators/reading.validator.js 内联（仅路由用到的两个入口） */
function validateReadingQuery(query) {
  var errors = [];

  var page = parseInt(query.page, 10);
  var limit = parseInt(query.limit, 10);

  if (query.page !== undefined && (isNaN(page) || page < 1)) {
    errors.push('Page must be a positive integer');
  }
  if (query.limit !== undefined && (isNaN(limit) || limit < 1)) {
    errors.push('Limit must be a positive integer');
  }

  var level = sanitizeString(query.level, 5).toUpperCase();
  if (level && VALID_LEVELS.indexOf(level) === -1) {
    errors.push('Invalid level. Valid: ' + VALID_LEVELS.join(', '));
  }

  return { isValid: errors.length === 0, errors: errors };
}

function validateAnswerSubmission(body) {
  var errors = [];

  if (!body.answers || !Array.isArray(body.answers)) {
    errors.push('answers must be an array');
  } else if (body.answers.length === 0) {
    errors.push('answers cannot be empty');
  } else if (body.answers.length > 30) {
    errors.push('Maximum 30 answers per submission');
  } else {
    for (var i = 0; i < body.answers.length; i++) {
      var a = body.answers[i];
      if (!a.questionId) { errors.push('Missing questionId at index ' + i); continue; }
      if (a.answer === undefined || a.answer === null) { errors.push('Missing answer at index ' + i); continue; }
      a.questionId = parseInt(a.questionId, 10);
      if (isNaN(a.questionId) || a.questionId < 1) errors.push('Invalid questionId at index ' + i);
    }
  }

  return { isValid: errors.length === 0, errors: errors };
}

/* 自 server/services/search.service.js _searchReadingPassages 内联 */
async function _searchReadingPassages(db, userId, term, limit) {
  try {
    var searchTerm = '%' + escapeLike(term) + '%';
    var result = await db.query(
      'SELECT rp.id, rp.title, rp.level, rp.category, rp.word_count, ' +
      'rp.reading_time_estimate, rp.topic_tags, ' +
      'COALESCE(rc.score, NULL) as my_score, ' +
      'COALESCE(rc.completed_at, NULL) as last_read ' +
      'FROM reading_passages rp ' +
      'LEFT JOIN reading_completions rc ON rc.passage_id = rp.id AND rc.user_id = ? ' +
      "WHERE rp.title LIKE ? ESCAPE '\\' OR rp.content LIKE ? ESCAPE '\\' " +
      'ORDER BY rp.level ASC LIMIT ?',
      [userId, searchTerm, searchTerm, limit]
    );
    return { items: result[0], count: result[0].length };
  } catch (err) {
    return { items: [], count: 0 };
  }
}

// ============================================================
// GET /passages - Passage list with filters
// ============================================================
router.get('/passages', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var page = parseInt(c.req.query('page')) || 1;
  var limit = parseInt(c.req.query('limit')) || 10;
  var level = c.req.query('level') || '';
  var category = c.req.query('category') || '';

  if (page < 1) page = 1;
  if (limit < 1 || limit > 30) limit = 10;

  // Validate query parameters
  var validation = validateReadingQuery({
    page: page,
    limit: limit,
    level: level,
    category: category
  });
  if (!validation.isValid) {
    return c.json({ error: validation.errors[0] }, 400);
  }

  var result = await ReadingService.getPassages(db, userId, {
    page: page,
    limit: limit,
    level: level,
    category: category
  });

  return c.json(result);
});

// ============================================================
// GET /passages/:id - Passage detail with questions & vocab highlights
// ============================================================
router.get('/passages/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var passageId = parseInt(c.req.param('id'));
  if (!passageId || isNaN(passageId)) {
    return c.json({ error: '无效的阅读文章 ID' }, 400);
  }

  var result = await ReadingService.getPassageDetail(db, passageId, c.get('userId'));
  if (!result.success) {
    return c.json({ error: result.error }, 404);
  }

  return c.json(result.passage);
});

// ============================================================
// POST /passages/:id/submit - Submit answers (with XP awarding)
// ============================================================
router.post('/passages/:id/submit', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var passageId = parseInt(c.req.param('id'));
  var body = await c.req.json().catch(function() { return {}; });
  var answers = body.answers;
  var timeSpent = parseInt(body.timeSpent) || 0;

  // Validate input
  var validation = validateAnswerSubmission({ passageId: passageId, answers: answers });
  if (!validation.isValid) {
    return c.json({ error: validation.errors[0] }, 400);
  }

  var result = await ReadingService.submitAnswers(db, userId, passageId, answers, timeSpent);

  if (!result.success) {
    return c.json({ error: result.error }, 400);
  }

  return c.json({
    results: result.results,
    summary: result.summary,
    message: result.message
  }, 201);
});

// ============================================================
// POST /passages/:id/rate - Rate a passage
// ============================================================
router.post('/passages/:id/rate', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var passageId = parseInt(c.req.param('id'));
  var body = await c.req.json().catch(function() { return {}; });
  var rating = parseInt(body.rating);
  var reviewText = (body.review || '').trim();

  if (!passageId || isNaN(passageId)) {
    return c.json({ error: '无效的文章 ID' }, 400);
  }
  if (isNaN(rating) || rating < 1 || rating > 5) {
    return c.json({ error: '评分必须在 1-5 之间' }, 400);
  }

  // Check existing rating
  var existingRatingResult = await db.execute(
    'SELECT id FROM passage_ratings WHERE user_id = ? AND passage_id = ?',
    [userId, passageId]
  );
  var existingRating = existingRatingResult[0];

  if (existingRating[0]) {
    await db.execute(
      "UPDATE passage_ratings SET rating = ?, review_text = ?, updated_at = datetime('now') WHERE id = ?",
      [rating, reviewText.length > 0 ? reviewText : null, existingRating[0].id]
    );
  } else {
    await db.execute(
      "INSERT INTO passage_ratings (user_id, passage_id, rating, review_text, created_at) VALUES (?, ?, ?, ?, datetime('now'))",
      [userId, passageId, rating, reviewText.length > 0 ? reviewText : null]
    );
  }

  // Recalculate average
  var ratingStatsResult = await db.execute(
    'SELECT AVG(rating) AS avg_rating, COUNT(*) AS total_ratings FROM passage_ratings WHERE passage_id = ?',
    [passageId]
  );
  var ratingStats = ratingStatsResult[0][0];

  await db.execute(
    'UPDATE reading_passages SET avg_rating = ?, total_ratings = ? WHERE id = ?',
    [Math.round(ratingStats.avg_rating * 100) / 100, ratingStats.total_ratings, passageId]
  );

  return c.json({
    message: '评分已保存',
    rating: rating,
    newAverage: Math.round(ratingStats.avg_rating * 100) / 100,
    totalRatings: ratingStats.total_ratings
  });
});

// ============================================================
// GET /stats - Reading statistics dashboard
// ============================================================
router.get('/stats', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var result = await ReadingService.getProgress(db, userId);
  if (!result.success) {
    return c.json({ error: result.error }, 500);
  }

  var enrichedStats = result.data || {};

  // Weekly activity heatmap data (reading_completions is the source of truth)
  var weeklyDataResult = await db.execute(
    'SELECT date(rc.completed_at) AS date, COUNT(*) AS passages_read, SUM(rc.score) AS total_score, SUM(p.word_count) AS words_read ' +
    'FROM reading_completions rc INNER JOIN reading_passages p ON p.id = rc.passage_id ' +
    "WHERE rc.user_id = ? AND rc.completed_at >= date('now', '-30 days') GROUP BY date(rc.completed_at)",
    [userId]
  );
  var weeklyData = weeklyDataResult[0];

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

  return c.json(enrichedStats);
});

// ============================================================
// GET /recommended - Personalized passage recommendations
// ============================================================
router.get('/recommended', authenticateToken, async function(c) {
  var db = c.get('db');
  var limit = parseInt(c.req.query('limit')) || 8;
  if (limit < 1 || limit > 20) limit = 8;

  var result = await ReadingService.getRecommendation(db, c.get('userId'), limit);
  return c.json(result);
});

// ============================================================
// GET /history - Reading history with pagination
// ============================================================
router.get('/history', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var page = parseInt(c.req.query('page')) || 1;
  var limit = parseInt(c.req.query('limit')) || 15;
  var status = c.req.query('status') || ''; // completed, in_progress

  if (page < 1) page = 1;
  if (limit < 1 || limit > 50) limit = 15;
  var offset = (page - 1) * limit;

  // reading_completions only stores finished reads, so a non-"completed"
  // status filter can never match anything.
  if (status && status !== 'completed') {
    return c.json({
      history: [],
      pagination: { page: page, limit: limit, total: 0, totalPages: 0 }
    });
  }

  var countSql = 'SELECT COUNT(*) AS total FROM reading_completions rc WHERE rc.user_id = ?';
  var countResult = await db.execute(countSql, [userId]);
  var total = countResult[0][0].total;

  // limit/offset are parseInt-sanitized integers above, safe to inline
  // (旧栈为规避 mysql2 LIMIT 绑定缺陷而字符串拼接；此处沿用拼接，数值已钳制)
  var dataSql =
    'SELECT rc.passage_id, p.title, p.level, p.category, p.difficulty_score AS difficulty, p.word_count, ' +
    "p.reading_time_estimate AS estimated_read_time, 'completed' AS status, " +
    'rc.score, rc.accuracy, rc.time_spent AS read_duration, rc.completed_at, rc.attempt_count ' +
    'FROM reading_completions rc INNER JOIN reading_passages p ON p.id = rc.passage_id ' +
    'WHERE rc.user_id = ? ORDER BY rc.completed_at DESC LIMIT ' + limit + ' OFFSET ' + offset;

  var historyResult = await db.execute(dataSql, [userId]);

  return c.json({
    history: historyResult[0],
    pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
  });
});

// ============================================================
// GET /search - Search passages by title/content
// ============================================================
router.get('/search', authenticateToken, async function(c) {
  var db = c.get('db');
  var query = sanitizeInput((c.req.query('q') || '').trim());
  var limit = parseInt(c.req.query('limit')) || 20;

  if (!query || query.length < 1) {
    return c.json({ error: '请输入搜索内容' }, 400);
  }

  var result = await _searchReadingPassages(db, c.get('userId'), query, limit);
  return c.json(result);
});

module.exports = router;
