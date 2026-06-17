/**
 * Common Validator
 * Shared validation utilities: ID validation, pagination, sorting, sanitization.
 * Used by all other validators and middleware.
 */

var tagRegex = /<[^>]*>/g;

var VALID_SORT_ORDERS = ['asc', 'desc', 'ASC', 'DESC'];
var VALID_ID_PATTERN = /^[0-9]+$/;

/**
 * Sanitize string: trim whitespace, strip HTML tags, enforce max length.
 */
function sanitizeString(value, maxLength) {
  if (value === undefined || value === null) return '';
  var str = String(value).trim().replace(tagRegex, '');
  if (maxLength !== undefined && str.length > maxLength) str = str.substring(0, maxLength);
  return str;
}

/**
 * Validate that a value is a valid positive integer ID.
 */
function validateId(value, fieldName) {
  fieldName = fieldName || 'ID';
  var id = parseInt(value, 10);
  if (isNaN(id) || id < 1) {
    return { isValid: false, errors: [fieldName + ' must be a valid positive integer'], sanitized: {} };
  }
  return { isValid: true, errors: [], sanitized: { id: id } };
}

/**
 * Validate pagination parameters from query string.
 */
function validatePagination(query, options) {
  var opts = options || {};
  var defaultPage = opts.defaultPage || 1;
  var defaultLimit = opts.defaultLimit || 20;
  var maxLimit = opts.maxLimit || 100;
  var errors = [];

  var page = parseInt(query.page, 10);
  var limit = parseInt(query.limit, 10);

  if (query.page !== undefined && (isNaN(page) || page < 1)) {
    errors.push('page must be a positive integer'); page = defaultPage;
  } else if (isNaN(page)) page = defaultPage;

  if (query.limit !== undefined && (isNaN(limit) || limit < 1)) {
    errors.push('limit must be a positive integer'); limit = defaultLimit;
  } else if (isNaN(limit)) limit = defaultLimit;
  else if (limit > maxLimit) limit = maxLimit;

  return { page: page, limit: limit, offset: (page - 1) * limit, errors: errors };
}

/**
 * Validate sort parameters (field + order).
 */
function validateSort(query, allowedFields) {
  var errors = [];
  var sortBy = sanitizeString(query.sortBy, 50).toLowerCase();
  var sortOrder = query.sortOrder ? query.sortOrder.toUpperCase() : 'DESC';

  if (sortBy && allowedFields && allowedFields.indexOf(sortBy) === -1) {
    errors.push('Invalid sort field. Allowed: ' + allowedFields.join(', '));
    sortBy = allowedFields[0] || 'created_at';
  }

  if (VALID_SORT_ORDERS.indexOf(sortOrder) === -1) {
    sortOrder = 'DESC';
  }

  return { sortBy: sortBy || 'id', sortOrder: sortOrder, errors: errors };
}

/**
 * Validate date range (start/end).
 */
function validateDateRange(body) {
  var errors = {};
  var start = body.startDate || body.start_date || body.from;
  var end = body.endDate || body.end_date || body.to;

  // Basic ISO date format check
  if (start && !/^\d{4}-\d{2}-\d{2}/.test(start)) errors.start = 'Invalid start date format (YYYY-MM-DD)';
  if (end && !/^\d{4}-\d{2}-\d{2}/.test(end)) errors.end = 'Invalid end date format (YYYY-MM-DD)';

  if (start && end && new Date(start) > new Date(end)) errors.range = 'Start date cannot be after end date';

  return { isValid: Object.keys(errors).length === 0, errors: errors, sanitized: { startDate: start, endDate: end } };
}

/**
 * Validate email format.
 */
function validateEmail(email) {
  if (!email || typeof email !== 'string') return false;
  var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * Validate username format.
 */
function validateUsername(username) {
  if (!username || typeof username !== 'string') return false;
  var trimmed = username.trim();
  if (trimmed.length < 3 || trimmed.length > 20) return false;
  return /^[a-zA-Z0-9_\u4e00-\u9fa5]+$/.test(trimmed);
}

/**
 * Validate password strength requirements.
 */
function validatePassword(password) {
  if (!password || typeof password !== 'string') return { valid: false, reason: 'Password is required' };
  if (password.length < 6) return { valid: false, reason: 'Password must be at least 6 characters' };
  if (password.length > 128) return { valid: false, reason: 'Password must not exceed 128 characters' };

  var score = 0;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  return {
    valid: true,
    strength: score <= 1 ? 'weak' : score <= 2 ? 'medium' : 'strong',
    score: score
  };
}

/**
 * Validate enum value against allowed values.
 */
function validateEnum(value, allowedValues, fieldName) {
  fieldName = fieldName || 'value';
  if (allowedValues.indexOf(value) === -1) {
    return { isValid: false, errors: ['Invalid ' + fieldName + '. Allowed: ' + allowedValues.join(', ')], sanitized: {} };
  }
  return { isValid: true, errors: [], sanitized: { value: value } };
}

/**
 * Sanitize object by running sanitizeString on all string fields recursively (one level deep).
 */
function sanitizeObject(obj, fieldRules) {
  if (!obj || typeof obj !== 'object') return {};
  var rules = fieldRules || {};
  var result = {};

  for (var key in obj) {
    if (obj.hasOwnProperty(key)) {
      var rule = rules[key] || {};
      result[key] = sanitizeString(obj[key], rule.maxLength);
    }
  }

  return result;
}

module.exports = {
  sanitizeString: sanitizeString,
  validateId: validateId,
  validatePagination: validatePagination,
  validateSort: validateSort,
  validateDateRange: validateDateRange,
  validateEmail: validateEmail,
  validateUsername: validateUsername,
  validatePassword: validatePassword,
  validateEnum: validateEnum,
  sanitizeObject: sanitizeObject,

  // Middleware factory
  requireId: function(paramName) {
    paramName = paramName || 'id';
    return function(req, res, next) {
      var result = validateId(req.params[paramName], paramName);
      if (!result.isValid) return res.status(400).json({ error: result.errors[0] });
      req.validatedId = result.sanitized.id;
      next();
    };
  },

  paginate: function(options) {
    return function(req, res, next) {
      var result = validatePagination(req.query, options);
      req.pagination = result;
      next();
    };
  }
};
