/**
 * Sanitizer Middleware
 * XSS prevention, SQL injection protection, input sanitization.
 */

var tagRegex = /<[^>]*>/g;
var scriptRegex = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
// 审计 M2：删除 SQL 关键词黑名单（原 sqlInjectionPatterns）。
// 原黑名单会把 SELECT/UPDATE/DELETE/AND/OR 等普通英文单词判为注入并 400 拒绝，
// 对英语学习 app 造成误伤（写含这些词的作文会被拦）。
// 参数化查询（? 占位符）是防 SQL 注入的真正防线，黑名单既无效又误伤，已移除。
// detectSqlInjection 保留为空实现以兼容现有调用方（strictSanitizer 等）。
var sqlInjectionPatterns = [];

/**
 * Sanitize string value: strip HTML tags and dangerous patterns.
 */
function sanitize(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return String(value);
  return value.trim().replace(tagRegex, '');
}

/**
 * Strip all HTML tags from a string.
 */
function stripHtml(str) {
  if (!str) return '';
  return String(str).replace(tagRegex, '');
}

/**
 * Escape special characters for safe SQL parameterization (defensive measure).
 * Note: Always use parameterized queries as primary defense. This is extra safety.
 */
function escapeSqlMeta(str) {
  if (!str) return '';
  return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
}

/**
 * Detect potential SQL injection patterns in input.
 * Returns true if suspicious patterns are found.
 */
function detectSqlInjection(input) {
  if (!input || typeof input !== 'string') return false;
  for (var i = 0; i < sqlInjectionPatterns.length; i++) {
    if (sqlInjectionPatterns[i].test(input)) return true;
  }
  return false;
}

/**
 * Detect potential XSS patterns in input.
 */
function detectXss(input) {
  if (!input || typeof input !== 'string') return false;
  var lowerInput = input.toLowerCase();
  var xssPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /<iframe/i,
    /<object/i,
    /<embed/i,
    /expression\s*\(/i,
    /vbscript:/i,
    /data:\s*text\/html/i
  ];
  for (var j = 0; j < xssPatterns.length; j++) {
    if (xssPatterns[j].test(lowerInput)) return true;
  }
  return false;
}

/**
 * Main sanitizer middleware - sanitizes req.body, req.query, req.params strings.
 */
function sanitizerMiddleware(req, res, next) {
  try {
    req.body = sanitizeObjectDeep(req.body);
    req.query = sanitizeObjectDeep(req.query);
    req.params = sanitizeObjectDeep(req.params);

    // Security check: block obvious injection attempts
    var rawBody = JSON.stringify(req.body) || '';
    var rawQuery = JSON.stringify(req.query) || '';

    if (detectSqlInjection(rawBody) || detectSqlInjection(rawQuery)) {
      console.warn('Potential SQL injection attempt from IP:', req.ip);
      return res.status(400).json({ error: 'Invalid request content' });
    }

    if (detectXss(rawBody)) {
      console.warn('Potential XSS attempt from IP:', req.ip);
      // Don't block but log - the sanitization should have removed it
    }

    next();
  } catch (err) {
    // 审计 M2：原代码异常时 next() 放行（fail-open），攻击者可构造 payload 触发异常绕过过滤。
    // 改为 fail-closed：异常时拒绝请求，安全优先。
    console.error('Sanitizer error:', err);
    res.status(400).json({ error: '请求处理失败' });
  }
}

/**
 * Recursively sanitize an object's string values.
 */
function sanitizeObjectDeep(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(function(item) { return sanitizeObjectDeep(item); });
  }
  var result = {};
  for (var key in obj) {
    if (obj.hasOwnProperty(key)) {
      var val = obj[key];
      if (typeof val === 'string') {
        result[key] = sanitize(val);
      } else if (typeof val === 'object' && val !== null) {
        result[key] = sanitizeObjectDeep(val);
      } else {
        result[key] = val;
      }
    }
  }
  return result;
}

/**
 * Strict mode sanitizer - blocks requests containing any script tags or SQL keywords.
 */
function strictSanitizer(req, res, next) {
  var rawBody = JSON.stringify(req.body) || '';
  if (scriptRegex.test(rawBody)) {
    return res.status(400).json({ error: 'Invalid content: scripts not allowed' });
  }
  if (detectSqlInjection(rawBody)) {
    return res.status(400).json({ error: 'Invalid request content' });
  }
  sanitizerMiddleware(req, res, next);
}

module.exports = {
  sanitizerMiddleware: sanitizerMiddleware,
  strictSanitizer: strictSanitizer,
  sanitize: sanitize,
  sanitizeInput: sanitize,
  stripHtml: stripHtml,
  escapeSqlMeta: escapeSqlMeta,
  detectSqlInjection: detectSqlInjection,
  detectXss: detectXss,
  sanitizeObjectDeep: sanitizeObjectDeep
};
