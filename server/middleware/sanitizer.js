/**
 * Sanitizer Middleware
 * XSS prevention, SQL injection protection, input sanitization.
 */

var tagRegex = /<[^>]*>/g;
var scriptRegex = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
var sqlInjectionPatterns = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|EXEC|UNION)\b)/gi,
  /(--|#|\/\*|\*\/)/g,
  /(\bOR\b.*=.*\bAND\b|\bAND\b.*=.*\bOR\b)/gi,
  /(';|--|'|%27|%22)/g,
  /(0x[0-9a-fA-F]+)/gi,
  /(\bSLEEP\b|\bBENCHMARK\b|\bLOAD_FILE\b)/gi
];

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
    console.error('Sanitizer error:', err);
    next(); // Allow request through even if sanitization fails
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
