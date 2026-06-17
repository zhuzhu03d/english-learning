/**
 * Input Validation Middleware
 *
 * Provides reusable validation helpers for route handlers.
 * Validates request bodies, query parameters, and common field patterns.
 */

/**
 * Validate that required fields exist in the request body.
 * Usage: router.post('/route', validateBody('username', 'password'), handler)
 *
 * @param {...string} fields - Required field names
 * @returns {Function} Express middleware
 */
function requireFields() {
  var fields = Array.prototype.slice.call(arguments);

  return function (req, res, next) {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: '请求体不能为空' });
    }

    var missing = [];
    for (var i = 0; i < fields.length; i++) {
      var field = fields[i];
      var value = req.body[field];
      if (value === undefined || value === null || value === '') {
        missing.push(field);
      }
    }

    if (missing.length > 0) {
      return res.status(400).json({
        error: '缺少必填字段: ' + missing.join(', '),
        missing: missing
      });
    }

    next();
  };
}

/**
 * Validate string length constraints on body fields.
 * Usage: router.post('/route', validateLength('username', 3, 32), handler)
 *
 * @param {string} field - Field name
 * @param {number} min - Minimum length
 * @param {number} max - Maximum length
 * @returns {Function} Express middleware
 */
function validateLength(field, min, max) {
  return function (req, res, next) {
    var value = req.body && req.body[field];
    if (value === undefined || value === null) {
      return next(); // Skip if field is absent (use requireFields for mandatory check)
    }

    if (typeof value !== 'string') {
      return res.status(400).json({ error: field + ' 必须是字符串' });
    }

    if (value.length < min) {
      return res.status(400).json({ error: field + ' 长度不能少于 ' + min + ' 个字符' });
    }

    if (max && value.length > max) {
      return res.status(400).json({ error: field + ' 长度不能超过 ' + max + ' 个字符' });
    }

    next();
  };
}

/**
 * Validate email format in a body field.
 * Usage: router.post('/route', validateEmail('email'), handler)
 *
 * @param {string} [field='email'] - Field name containing the email
 * @returns {Function} Express middleware
 */
function validateEmail(field) {
  field = field || 'email';
  var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  return function (req, res, next) {
    var value = req.body && req.body[field];
    if (!value) return next();

    if (typeof value !== 'string' || !emailRegex.test(value)) {
      return res.status(400).json({ error: '邮箱格式不正确' });
    }

    next();
  };
}

/**
 * Validate that a query parameter is a positive integer.
 * Usage: router.get('/route', validateIntParam('page', 'query'), handler)
 *
 * @param {string} param - Parameter name
 * @param {string} [source='query'] - 'query' or 'params'
 * @returns {Function} Express middleware
 */
function validateIntParam(param, source) {
  source = source || 'query';

  return function (req, res, next) {
    var value = req[source] && req[source][param];
    if (value === undefined) return next();

    var parsed = parseInt(value, 10);
    if (isNaN(parsed) || parsed < 1) {
      return res.status(400).json({ error: param + ' 必须是正整数' });
    }

    req[source][param] = parsed;
    next();
  };
}

/**
 * Sanitize a string field by trimming whitespace and removing HTML tags.
 * Applied in-place on req.body.
 *
 * @param {...string} fields - Field names to sanitize
 * @returns {Function} Express middleware
 */
function sanitizeFields() {
  var fields = Array.prototype.slice.call(arguments);
  var tagRegex = /<[^>]*>/g;

  return function (req, res, next) {
    if (!req.body) return next();

    for (var i = 0; i < fields.length; i++) {
      var field = fields[i];
      if (req.body[field] && typeof req.body[field] === 'string') {
        req.body[field] = req.body[field].trim().replace(tagRegex, '');
      }
    }

    next();
  };
}

module.exports = {
  requireFields: requireFields,
  validateLength: validateLength,
  validateEmail: validateEmail,
  validateIntParam: validateIntParam,
  sanitizeFields: sanitizeFields
};
