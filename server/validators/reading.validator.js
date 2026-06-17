/**
 * Reading Validator
 * Validates reading passage queries, answer submissions, and progress requests.
 */

var tagRegex = /<[^>]*>/g;
var VALID_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function sanitizeString(value, maxLength) {
  if (value === undefined || value === null) return '';
  var str = String(value).trim().replace(tagRegex, '');
  if (maxLength !== undefined && str.length > maxLength) str = str.substring(0, maxLength);
  return str;
}

function validatePagination(query, options) {
  var opts = options || {};
  var page = parseInt(query.page, 10);
  var limit = parseInt(query.limit, 10);
  var errors = [];

  if (query.page !== undefined && (isNaN(page) || page < 1)) { errors.push('Page must be a positive integer'); page = opts.defaultPage || 1; }
  else if (isNaN(page)) page = opts.defaultPage || 1;

  if (query.limit !== undefined && (isNaN(limit) || limit < 1)) { errors.push('Limit must be a positive integer'); limit = opts.defaultLimit || 20; }
  else if (isNaN(limit)) limit = opts.defaultLimit || 20;
  else if (limit > (opts.maxLimit || 100)) limit = opts.defaultLimit || 20;

  return { page: page, limit: limit, offset: (page - 1) * limit, errors: errors };
}

function validateReadingQuery(query) {
  var errors = [];
  var sanitized = {};
  var pag = validatePagination(query, { defaultLimit: 10, maxLimit: 50 });
  errors = errors.concat(pag.errors);
  sanitized.page = pag.page; sanitized.limit = pag.limit; sanitized.offset = pag.offset;

  var level = sanitizeString(query.level, 5).toUpperCase();
  if (level && VALID_LEVELS.indexOf(level) === -1) errors.push('Invalid level. Valid: ' + VALID_LEVELS.join(', '));
  sanitized.level = level;

  sanitized.category = sanitizeString(query.category, 50);
  sanitized.search = sanitizeString(query.search, 200);

  return { isValid: errors.length === 0, errors: errors, sanitized: sanitized };
}

function validateAnswerSubmission(body) {
  var errors = [];
  var sanitized = {};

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
    sanitized.answers = body.answers;
  }

  sanitized.timeSpent = Math.min(Math.max(parseInt(body.timeSpent, 10) || 0, 3600), 3600);

  return { isValid: errors.length === 0, errors: errors, sanitized: sanitized };
}

function validatePassageId(id) {
  var parsedId = parseInt(id, 10);
  if (!parsedId || isNaN(parsedId) || parsedId < 1) return { isValid: false, errors: ['Invalid passage ID'], sanitized: {} };
  return { isValid: true, errors: [], sanitized: { passageId: parsedId } };
}

module.exports = {
  validateReadingQuery: validateReadingQuery,
  validateAnswerSubmission: validateAnswerSubmission,
  validatePassageId: validatePassageId,
  validatePagination: validatePagination,
  sanitizeString: sanitizeString,

  validateReadingQueryMiddleware: function(req, res, next) {
    var result = validateReadingQuery(req.query);
    if (!result.isValid) return res.status(400).json({ error: result.errors[0], details: result.errors });
    req.query = Object.assign({}, req.query, result.sanitized);
    next();
  },

  validateAnswerSubmissionMiddleware: function(req, res, next) {
    var result = validateAnswerSubmission(req.body);
    if (!result.isValid) return res.status(400).json({ error: result.errors[0], details: result.errors });
    req.body = Object.assign({}, req.body, result.sanitized);
    next();
  }
};
