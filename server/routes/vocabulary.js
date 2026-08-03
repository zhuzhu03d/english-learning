/**
 * Vocabulary Routes
 * Word browsing, search, personal list management, import/export, SRS review.
 * Target: ~400 lines
 */

var express = require('express');
var pool = require('../config/database');
var VocabularyService = require('../services/vocabulary.service');
var VocabularyValidator = require('../validators/vocabulary.validator');
var SRSService = require('../services/srs.service');
var SRS = require('../utils/srs');
var SearchService = require('../services/search.service');
var CsvParser = require('../utils/csv-parser');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

// Apply rate limiter to all vocabulary routes
router.use(apiLimiter);

// ============================================================
// GET / - List words with pagination, filtering by level/category, search
// ============================================================
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 20;
    var level = req.query.level || '';
    var category = req.query.category || '';
    var search = sanitizeInput((req.query.search || '').trim());
    var sortBy = req.query.sortBy || 'created_at';
    var sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    // Validate pagination
    var validation = VocabularyValidator.validateVocabularySearch({ page: page, limit: limit, search: search, level: level, category: category, sortBy: sortBy, sortOrder: sortOrder });
    if (!validation.isValid) {
      return res.status(400).json({ error: validation.errors[0] });
    }

    var result = await VocabularyService.listWords(req.userId, {
      page: page,
      limit: limit,
      level: level,
      category: category,
      search: search,
      sortBy: sortBy,
      sortOrder: sortOrder
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /random - Random words for quizzes / SRS review
// ============================================================
router.get('/random', authenticateToken, async function(req, res, next) {
  try {
    var count = parseInt(req.query.count) || 10;
    var level = req.query.level || '';
    var excludeLearned = req.query.excludeLearned === 'true';
    var category = req.query.category || '';
    var mode = req.query.mode || 'quiz'; // quiz or review

    if (count < 1 || count > 50) count = 10;

    var words;
    if (mode === 'review') {
      // SRS mode: get due words for review
      var srsResult = await SRSService.getDueWords(req.userId, count);
      words = srsResult.success ? (srsResult.dueWords || []) : [];
      if (words.length < count) {
        // Fill remaining with random new words
        var randomResult = await VocabularyService.getRandomWords(req.userId, {
          count: count - words.length,
          level: level,
          category: category,
          excludeLearned: true
        });
        words = words.concat(randomResult.success ? randomResult.data.words : []);
      }
    } else {
      // Quiz mode: fully random
      var randomResult = await VocabularyService.getRandomWords(req.userId, {
        count: count,
        level: level,
        category: category,
        excludeLearned: excludeLearned
      });
      words = randomResult.success ? randomResult.data.words : [];
    }

    res.json({ words: words, mode: mode, count: words.length });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /categories - Word categories with counts
// ============================================================
router.get('/categories', authenticateToken, async function(req, res, next) {
  try {
    var level = req.query.level || '';

    var result = await VocabularyService.getCategories(level);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /levels - Available CEFR levels with word counts
// ============================================================
router.get('/levels', authenticateToken, async function(req, res, next) {
  try {
    var [levelStats] = await pool.execute(
      'SELECT level, COUNT(*) AS word_count, MIN(difficulty) AS min_diff, MAX(difficulty) AS max_diff ' +
      'FROM vocabulary GROUP BY level ORDER BY FIELD(level, "A1","A2","B1","B2","C1","C2")'
    );

    // User progress per level
    var [userLevelProgress] = await pool.execute(
      'SELECT v.level, COUNT(*) AS learned, AVG(ul.mastery_level) AS avg_mastery ' +
      'FROM user_vocabulary_list ul INNER JOIN vocabulary v ON v.id = ul.word_id ' +
      'WHERE ul.user_id = ? GROUP BY v.level ORDER BY v.level',
      [req.userId]
    );

    var userProgressMap = {};
    for (var i = 0; i < userLevelProgress.length; i++) {
      userProgressMap[userLevelProgress[i].level] = userLevelProgress[i];
    }

    var enrichedLevels = [];
    for (var j = 0; j < levelStats.length; j++) {
      var lvl = levelStats[j];
      lvl.userProgress = userProgressMap[lvl.level] || null;
      enrichedLevels.push(lvl);
    }

    res.json({ levels: enrichedLevels });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /my-list - Add word to personal list
// ============================================================
router.post('/my-list', authenticateToken, async function(req, res, next) {
  try {
    var wordId = parseInt(req.body.wordId);
    if (!wordId || isNaN(wordId)) {
      return res.status(400).json({ error: '请提供有效的单词 ID' });
    }

    var result = await VocabularyService.addToList(req.userId, wordId);
    if (!result.success) {
      var status = result.code === 'EXISTS' ? 409 : 404;
      return res.status(status).json({ error: result.message });
    }

    res.status(201).json({ message: result.message, listId: result.data.listId });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// DELETE /my-list/:wordId - Remove from personal list
// ============================================================
router.delete('/my-list/:wordId', authenticateToken, async function(req, res, next) {
  try {
    var wordId = parseInt(req.params.wordId);
    if (!wordId || isNaN(wordId)) {
      return res.status(400).json({ error: '无效的单词 ID' });
    }

    var result = await VocabularyService.removeFromList(req.userId, wordId);
    if (!result.success) {
      return res.status(404).json({ error: result.message });
    }

    res.json({ message: result.message });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /my-list - Get personal word list
// ============================================================
router.get('/my-list', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 20;
    var masteryLevel = req.query.masteryLevel ? parseInt(req.query.masteryLevel) : null;
    var favoritesOnly = req.query.favorites === 'true';
    var sortBy = req.query.sortBy || 'added_at';
    var sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 20;

    var result = await VocabularyService.getMyList(req.userId, {
      page: page,
      limit: limit,
      masteryLevel: masteryLevel,
      favoritesOnly: favoritesOnly,
      sortBy: sortBy,
      sortOrder: sortOrder
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// PUT /my-list/:wordId/mastery - Update mastery level (SRS integrated)
// ============================================================
router.put('/my-list/:wordId/mastery', authenticateToken, async function(req, res, next) {
  try {
    var wordId = parseInt(req.params.wordId);
    var masteryLevel = parseInt(req.body.masteryLevel);
    var isCorrect = req.body.isCorrect === true; // Whether the review answer was correct

    if (!wordId || isNaN(wordId)) {
      return res.status(400).json({ error: '无效的单词 ID' });
    }
    if (isNaN(masteryLevel) || masteryLevel < 1 || masteryLevel > 5) {
      return res.status(400).json({ error: '掌握等级必须在 1-5 之间' });
    }

    // Get current SRS state before updating
    var [currentState] = await pool.execute(
      'SELECT mastery_level, ease_factor, `interval`, repetition_count, next_review FROM user_vocabulary_list WHERE user_id = ? AND word_id = ?',
      [req.userId, wordId]
    );

    if (!currentState[0]) {
      return res.status(404).json({ error: '该单词不在你的词汇表中，请先添加' });
    }

    var previousState = currentState[0];

    // Map review correctness to an SM-2 quality grade (0-5).
    var quality = isCorrect !== false ? 5 : 2;

    // Calculate new SRS parameters using the tested SM-2 algorithm in utils/srs.js
    // (DECIMAL/INT columns may arrive as strings, so coerce to numbers.)
    var srsUpdate = SRS.calculateNextReview(quality, {
      interval: Number(previousState.interval) || 0,
      repetition: Number(previousState.repetition_count) || 0,
      easinessFactor: Number(previousState.ease_factor) || 2.5
    });

    // Derive a 1-5 mastery level from the new SRS state.
    var derivedMastery = SRS.getMasteryLevel(srsUpdate.repetition, srsUpdate.easinessFactor);

    // Update mastery level and SRS data in one query
    await pool.execute(
      'UPDATE user_vocabulary_list SET mastery_level = ?, review_count = review_count + 1, ' +
      'last_reviewed_at = NOW(), ease_factor = ?, `interval` = ?, repetition_count = ?, next_review = ?, ' +
      'streak = CASE WHEN last_streak_correct = 1 THEN streak + 1 ELSE 1 END, ' +
      'last_streak_correct = ? ' +
      'WHERE user_id = ? AND word_id = ?',
      [
        derivedMastery,
        srsUpdate.easinessFactor,
        srsUpdate.interval,
        srsUpdate.repetition,
        srsUpdate.nextReviewDate,
        isCorrect !== false ? 1 : 0,
        req.userId,
        wordId
      ]
    );

    // Award XP for review
    var xpEarned = isCorrect !== false ? 5 : 2;
    await pool.execute(
      'UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?, daily_xp_earned = COALESCE(daily_xp_earned, 0) + ? WHERE user_id = ?',
      [xpEarned, xpEarned, req.userId]
    );

    // Log activity
    await pool.execute(
      'INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [req.userId, 'review_word', 'vocabulary', wordId, JSON.stringify({ masteryLevel: derivedMastery, isCorrect: isCorrect, xpEarned: xpEarned, newInterval: srsUpdate.interval })]
    );

    res.json({
      message: '掌握等级已更新',
      masteryLevel: derivedMastery,
      xpEarned: xpEarned,
      srs: {
        nextReview: srsUpdate.nextReviewDate,
        interval: srsUpdate.interval,
        easeFactor: srsUpdate.easinessFactor,
        repetitionCount: srsUpdate.repetition
      }
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// PUT /my-list/:wordId/favorite - Toggle favorite status
// ============================================================
router.put('/my-list/:wordId/favorite', authenticateToken, async function(req, res, next) {
  try {
    var wordId = parseInt(req.params.wordId);
    var isFavorite = req.body.isFavorite === true;

    if (!wordId || isNaN(wordId)) {
      return res.status(400).json({ error: '无效的单词 ID' });
    }

    await pool.execute(
      'UPDATE user_vocabulary_list SET is_favorite = ? WHERE user_id = ? AND word_id = ?',
      [isFavorite ? 1 : 0, req.userId, wordId]
    );

    res.json({
      message: isFavorite ? '已添加到收藏' : '已取消收藏',
      isFavorite: isFavorite
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /my-list/stats - Word list statistics with SRS overview
// ============================================================
router.get('/my-list/stats', authenticateToken, async function(req, res, next) {
  try {
    // Total words in list
    var [totalResult] = await pool.execute(
      'SELECT COUNT(*) AS total FROM user_vocabulary_list WHERE user_id = ?',
      [req.userId]
    );
    var totalWords = totalResult[0].total;

    // By mastery level
    var [masteryStats] = await pool.execute(
      'SELECT mastery_level, COUNT(*) AS count FROM user_vocabulary_list WHERE user_id = ? GROUP BY mastery_level ORDER BY mastery_level',
      [req.userId]
    );

    // By CEFR level
    var [levelStats] = await pool.execute(
      'SELECT v.level, COUNT(*) AS count FROM user_vocabulary_list ul INNER JOIN vocabulary v ON v.id = ul.word_id WHERE ul.user_id = ? GROUP BY v.level ORDER BY v.level',
      [req.userId]
    );

    // By category (top 10)
    var [categoryStats] = await pool.execute(
      'SELECT v.category, COUNT(*) AS count FROM user_vocabulary_list ul INNER JOIN vocabulary v ON v.id = ul.word_id WHERE ul.user_id = ? GROUP BY v.category ORDER BY count DESC LIMIT 10',
      [req.userId]
    );

    // Favorites count
    var [favResult] = await pool.execute(
      'SELECT COUNT(*) AS favorites FROM user_vocabulary_list WHERE user_id = ? AND is_favorite = 1',
      [req.userId]
    );

    // Words reviewed today
    var [todayResult] = await pool.execute(
      'SELECT COUNT(*) AS today_reviews FROM user_vocabulary_list WHERE user_id = ? AND DATE(last_reviewed_at) = CURDATE()',
      [req.userId]
    );

    // Average mastery
    var [avgResult] = await pool.execute(
      'SELECT AVG(mastery_level) AS avg_mastery FROM user_vocabulary_list WHERE user_id = ?',
      [req.userId]
    );

    // SRS-specific stats
    var [srsStats] = await pool.execute(
      'SELECT ' +
      'COUNT(CASE WHEN next_review <= NOW() THEN 1 END) AS due_count, ' +
      'COUNT(CASE WHEN next_review > NOW() AND next_review <= DATE_ADD(NOW(), INTERVAL 1 DAY) THEN 1 END) AS due_tomorrow, ' +
      'COUNT(CASE WHEN next_review > DATE_ADD(NOW(), INTERVAL 1 DAY) THEN 1 END) AS upcoming, ' +
      'AVG(ease_factor) AS avg_ease, ' +
      'AVG(`interval`) AS avg_interval, ' +
      'SUM(repetition_count) AS total_repetitions ' +
      'FROM user_vocabulary_list WHERE user_id = ?',
      [req.userId]
    );

    // Streak info
    var [streakResult] = await pool.execute(
      'SELECT COUNT(DISTINCT DATE(last_reviewed_at)) AS active_days FROM user_vocabulary_list WHERE user_id = ? AND last_reviewed_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)',
      [req.userId]
    );

    // Review calendar data (last 30 days)
    var [calendarData] = await pool.execute(
      'SELECT DATE(last_reviewed_at) AS date, COUNT(*) AS reviews, SUM(CASE WHEN last_streak_correct = 1 THEN 1 ELSE 0 END) AS correct ' +
      'FROM user_vocabulary_list WHERE user_id = ? AND last_reviewed_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) GROUP BY DATE(last_reviewed_at) ORDER BY date',
      [req.userId]
    );

    res.json({
      totalWords: totalWords,
      favorites: favResult[0].favorites,
      todayReviews: todayResult[0].today_reviews,
      averageMastery: Math.round((avgResult[0].avg_mastery || 0) * 100) / 100,
      activeDaysLast30: streakResult[0].active_days,
      byMasteryLevel: masteryStats,
      byLevel: levelStats,
      byCategory: categoryStats,
      srs: {
        dueNow: srsStats[0].due_count || 0,
        dueTomorrow: srsStats[0].due_tomorrow || 0,
        upcoming: srsStats[0].upcoming || 0,
        averageEaseFactor: Math.round((srsStats[0].avg_ease || 2.5) * 100) / 100,
        averageInterval: Math.round(srsStats[0].avg_interval || 1),
        totalRepetitions: srsStats[0].total_repetitions || 0
      },
      reviewCalendar: calendarData
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /my-list/due - Get words due for SRS review
// ============================================================
router.get('/my-list/due', authenticateToken, async function(req, res, next) {
  try {
    var limit = parseInt(req.query.limit) || 20;
    if (limit < 1 || limit > 50) limit = 20;

    var result = await SRSService.getDueWords(req.userId, limit);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /import - Batch import words (JSON array)
// ============================================================
router.post('/import', authenticateToken, async function(req, res, next) {
  try {
    var words = req.body.words;
    if (!Array.isArray(words) || words.length === 0) {
      return res.status(400).json({ error: '请提供要导入的单词列表' });
    }
    if (words.length > 200) {
      return res.status(400).json({ error: '单次最多导入 200 个单词' });
    }

    var result = await VocabularyService.batchImport(req.userId, words);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /import/csv - Import words from CSV file content
// ============================================================
router.post('/import/csv', authenticateToken, async function(req, res, next) {
  try {
    var csvContent = req.body.csvContent;
    if (!csvContent || typeof csvContent !== 'string' || csvContent.trim().length === 0) {
      return res.status(400).json({ error: '请提供 CSV 内容' });
    }

    // Parse CSV
    var parsed = CsvParser.parseVocabularyImport(csvContent);

    if (parsed.validWords.length === 0) {
      return res.status(400).json({
        error: '没有找到有效的词汇数据',
        invalidRows: parsed.invalidRows.slice(0, 10)
      });
    }

    // Import valid words
    var importResult = await VocabularyService.batchImport(req.userId, parsed.validWords);

    res.status(201).json({
      message: 'CSV 导入完成',
      totalParsed: parsed.totalParsed,
      validCount: parsed.validCount,
      invalidCount: parsed.invalidCount,
      imported: importResult.imported || parsed.validWords.length,
      skipped: importResult.skipped || 0,
      invalidRows: parsed.invalidRows.length > 0 ? parsed.invalidRows.slice(0, 10) : undefined
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /export/csv - Export personal word list as CSV
// ============================================================
router.get('/export/csv', authenticateToken, async function(req, res, next) {
  try {
    var [words] = await pool.execute(
      'SELECT v.word, v.phonetic, v.part_of_speech, v.definition, v.translation, v.level, v.category, v.example_sentence ' +
      'FROM user_vocabulary_list ul INNER JOIN vocabulary v ON v.id = ul.word_id WHERE ul.user_id = ? ORDER BY ul.added_at ASC',
      [req.userId]
    );

    if (words.length === 0) {
      return res.json({ message: '词汇表为空，无法导出', csvContent: '' });
    }

    var csvContent = CsvParser.exportVocabularyList(words);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=vocabulary_' + Date.now() + '.csv');
    res.send(csvContent);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /search - Global vocabulary search (delegates to SearchService)
// ============================================================
router.get('/search', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());
    var limit = parseInt(req.query.limit) || 20;

    if (!query || query.length < 1) {
      return res.status(400).json({ error: '请输入搜索内容' });
    }
    if (limit < 1 || limit > 50) limit = 20;

    var result = await SearchService.searchVocabulary(query, req.userId, { limit: limit });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /autocomplete - Autocomplete suggestions for vocabulary
// ============================================================
router.get('/autocomplete', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());

    if (!query || query.length < 1) {
      return res.json({ suggestions: [] });
    }
    if (query.length > 50) query = query.substring(0, 50);

    var [suggestions] = await pool.execute(
      'SELECT id, word, translation, phonetic, level FROM vocabulary ' +
      'WHERE word LIKE ? ORDER BY CASE WHEN word = ? THEN 0 WHEN word LIKE ? THEN 1 ELSE 2 END, LENGTH(word) ASC LIMIT 10',
      [query + '%', query, query + '%']
    );

    res.json({ suggestions: suggestions });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /:id - Word detail
// IMPORTANT: Defined LAST so it does not shadow the one-segment static
// routes above (/random, /categories, /levels, /my-list, /search, /autocomplete).
// ============================================================
router.get('/:id', authenticateToken, async function(req, res, next) {
  try {
    var wordId = parseInt(req.params.id);
    if (!wordId || isNaN(wordId)) {
      return res.status(400).json({ error: '无效的单词 ID' });
    }

    var result = await VocabularyService.getWordDetail(req.userId, wordId);
    if (!result.success) {
      return res.status(result.notFound ? 404 : 500).json({ error: result.message || '获取单词详情失败' });
    }

    res.json(result.data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
