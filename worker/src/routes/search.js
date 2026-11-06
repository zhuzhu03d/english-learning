'use strict';

/* Search Routes（自 server/routes/search.js 移植，泳道④ Wave 1）
 * 全局搜索：词汇、语法、阅读、写作、用户。
 * 对齐说明：
 *   - 响应键名/错误文案/状态码逐字对齐旧栈
 *   - sanitizeInput（旧 server/middleware/sanitizer.js 的 sanitize 导出：去 HTML 标签
 *     + trim）内联为本文件助手——审计 M2 后黑名单已删，仅剩 strip-tags，逻辑一致
 *   - 限流（旧 searchLimiter）未移植：Workers Rate Limiting 由 Block 12 统一挂载
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var SearchService = require('../services/search.service');

var router = new Hono();

/* 同 server/middleware/sanitizer.js sanitize()：strip HTML tags + trim */
function sanitizeInput(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return String(value);
  return value.trim().replace(/<[^>]*>/g, '');
}

// ============================================================
// GET / - 跨所有内容类型的全局搜索
// ============================================================
router.get('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var query = sanitizeInput((c.req.query('q') || '').trim());
  var limit = parseInt(c.req.query('limit')) || 10;
  var types = c.req.query('types') ? (c.req.query('types').split(',').map(function(t) { return t.trim(); })) : [];

  if (!query || query.length < 1) {
    return c.json({ error: '请输入搜索内容' }, 400);
  }
  if (limit < 1 || limit > 30) limit = 10;

  // 若指定了类型，则只搜索这些类型
  if (types.length > 0) {
    var validTypes = ['vocabulary', 'grammar', 'reading', 'writing', 'users'];
    types = types.filter(function(t) { return validTypes.includes(t); });
    if (types.length === 0) types = validTypes;
  }

  var result = await SearchService.globalSearch(db, userId, query, { limit: limit, types: types });
  return c.json(result);
});

// ============================================================
// GET /users - 按用户名/显示名搜索用户
// ============================================================
router.get('/users', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var query = sanitizeInput((c.req.query('q') || '').trim());
  var limit = parseInt(c.req.query('limit')) || 10;

  if (!query) {
    return c.json({ error: '请提供搜索关键词' }, 400);
  }
  if (query.length < 2) {
    return c.json({ error: '搜索关键词至少需要 2 个字符' }, 400);
  }
  if (limit < 1 || limit > 50) limit = 10;
  if (query.length > 100) query = query.substring(0, 100);

  var result = await SearchService.searchUsers(db, userId, query, { limit: limit });
  return c.json(result);
});

// ============================================================
// GET /words - 搜索词汇（带相关度评分）
// ============================================================
router.get('/words', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var query = sanitizeInput((c.req.query('q') || '').trim());
  var limit = parseInt(c.req.query('limit')) || 20;
  var level = c.req.query('level') || '';
  var category = c.req.query('category') || '';

  if (!query) {
    return c.json({ error: '请提供搜索关键词' }, 400);
  }
  if (query.length < 1) {
    return c.json({ error: '请输入有效的搜索内容' }, 400);
  }
  if (limit < 1 || limit > 50) limit = 20;
  if (query.length > 100) query = query.substring(0, 100);

  var result = await SearchService.searchVocabulary(db, userId, query, { limit: limit, level: level, category: category });
  return c.json(result);
});

// ============================================================
// GET /topics - 搜索语法主题
// ============================================================
router.get('/topics', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var query = sanitizeInput((c.req.query('q') || '').trim());
  var limit = parseInt(c.req.query('limit')) || 15;
  var level = c.req.query('level') || '';

  if (!query) {
    return c.json({ error: '请提供搜索关键词' }, 400);
  }
  if (query.length < 1) {
    return c.json({ error: '请输入有效的搜索内容' }, 400);
  }
  if (limit < 1 || limit > 30) limit = 15;
  if (query.length > 100) query = query.substring(0, 100);

  var result = await SearchService.searchGrammar(db, userId, query, { limit: limit, level: level });
  return c.json(result);
});

// ============================================================
// GET /passages - 搜索阅读文章
// ============================================================
router.get('/passages', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var query = sanitizeInput((c.req.query('q') || '').trim());
  var limit = parseInt(c.req.query('limit')) || 15;
  var level = c.req.query('level') || '';
  var category = c.req.query('category') || '';

  if (!query) {
    return c.json({ error: '请提供搜索关键词' }, 400);
  }
  if (query.length < 1) {
    return c.json({ error: '请输入有效的搜索内容' }, 400);
  }
  if (limit < 1 || limit > 30) limit = 15;
  if (query.length > 100) query = query.substring(0, 100);

  var result = await SearchService.searchReading(db, userId, query, { limit: limit, level: level, category: category });
  return c.json(result);
});

// ============================================================
// GET /autocomplete - 快速自动补全建议
// ============================================================
router.get('/autocomplete', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var query = sanitizeInput((c.req.query('q') || '').trim());

  if (!query || query.length < 1) {
    return c.json({ suggestions: [] });
  }
  if (query.length > 50) query = query.substring(0, 50);

  var result = await SearchService.autocomplete(db, userId, query);
  return c.json(result);
});

module.exports = router;
