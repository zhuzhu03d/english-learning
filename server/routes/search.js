/**
 * Search Routes
 * Global search across vocabulary, grammar, reading, writing, users.
 * Target: ~200 lines
 */

var express = require('express');
var pool = require('../config/database');
var SearchService = require('../services/search.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
var { searchLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(searchLimiter);

// ============================================================
// GET / - Global search across all content types
// ============================================================
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());
    var limit = parseInt(req.query.limit) || 10;
    var types = req.query.types ? (req.query.types.split(',').map(function(t) { return t.trim(); })) : [];

    if (!query || query.length < 1) {
      return res.status(400).json({ error: '请输入搜索内容' });
    }
    if (limit < 1 || limit > 30) limit = 10;

    // If specific types requested, only search those
    if (types.length > 0) {
      var validTypes = ['vocabulary', 'grammar', 'reading', 'writing', 'users'];
      types = types.filter(function(t) { return validTypes.includes(t); });
      if (types.length === 0) types = validTypes;
    }

    var result = await SearchService.globalSearch(req.userId, query, { limit: limit, types: types });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /users - Search users by username/display name
// ============================================================
router.get('/users', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());
    var limit = parseInt(req.query.limit) || 10;

    if (!query) {
      return res.status(400).json({ error: '请提供搜索关键词' });
    }
    if (query.length < 2) {
      return res.status(400).json({ error: '搜索关键词至少需要 2 个字符' });
    }
    if (limit < 1 || limit > 50) limit = 10;
    if (query.length > 100) query = query.substring(0, 100);

    var result = await SearchService.searchUsers(req.userId, query, { limit: limit });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /words - Search vocabulary with relevance scoring
// ============================================================
router.get('/words', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());
    var limit = parseInt(req.query.limit) || 20;
    var level = req.query.level || '';
    var category = req.query.category || '';

    if (!query) {
      return res.status(400).json({ error: '请提供搜索关键词' });
    }
    if (query.length < 1) {
      return res.status(400).json({ error: '请输入有效的搜索内容' });
    }
    if (limit < 1 || limit > 50) limit = 20;
    if (query.length > 100) query = query.substring(0, 100);

    var result = await SearchService.searchVocabulary(req.userId, query, { limit: limit, level: level, category: category });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /topics - Search grammar topics
// ============================================================
router.get('/topics', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());
    var limit = parseInt(req.query.limit) || 15;
    var level = req.query.level || '';

    if (!query) {
      return res.status(400).json({ error: '请提供搜索关键词' });
    }
    if (query.length < 1) {
      return res.status(400).json({ error: '请输入有效的搜索内容' });
    }
    if (limit < 1 || limit > 30) limit = 15;
    if (query.length > 100) query = query.substring(0, 100);

    var result = await SearchService.searchGrammar(req.userId, query, { limit: limit, level: level });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /passages - Search reading passages
// ============================================================
router.get('/passages', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());
    var limit = parseInt(req.query.limit) || 15;
    var level = req.query.level || '';
    var category = req.query.category || '';

    if (!query) {
      return res.status(400).json({ error: '请提供搜索关键词' });
    }
    if (query.length < 1) {
      return res.status(400).json({ error: '请输入有效的搜索内容' });
    }
    if (limit < 1 || limit > 30) limit = 15;
    if (query.length > 100) query = query.substring(0, 100);

    var result = await SearchService.searchReading(req.userId, query, { limit: limit, level: level, category: category });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /autocomplete - Quick autocomplete suggestions
// ============================================================
router.get('/autocomplete', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());

    if (!query || query.length < 1) {
      return res.json({ suggestions: [] });
    }
    if (query.length > 50) query = query.substring(0, 50);

    var result = await SearchService.autocomplete(req.userId, query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
