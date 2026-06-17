/**
 * Writing Validator
 *
 * Validates writing submission (essay, email, report), prompt parameters,
 * template requests, and history/statistics queries for the writing module.
 */

var tagRegex = /<[^>]*>/g;

/**
 * Sanitize a string value: trim whitespace and strip HTML tags.
 *
 * @param {*} value - Raw input
 * @param {number} [maxLength] - Maximum allowed length after sanitization
 * @returns {string}
 */
function sanitizeString(value, maxLength) {
  if (value === undefined || value === null) return '';
  var str = String(value).trim().replace(tagRegex, '');
  if (maxLength !== undefined && str.length > maxLength) {
    str = str.substring(0, maxLength);
  }
  return str;
}

// Valid writing types
var VALID_WRITING_TYPES = ['essay', 'email', 'report', 'letter', 'review', 'summary', 'article'];

// Valid difficulty levels for writing topics
var VALID_DIFFICULTY_LEVELS = [1, 2, 3, 4, 5];

// Valid CEFR levels
var VALID_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

// Valid essay statuses
var VALID_STATUSES = ['submitted', 'evaluated', 'revised', 'draft'];

// Minimum and maximum content lengths by type
var CONTENT_LIMITS = {
  essay:      { min: 20, max: 10000 },
  email:      { min: 10, max: 5000 },
  report:     { min: 50, max: 15000 },
  letter:     { min: 10, max: 5000 },
  review:     { min: 20, max: 5000 },
  summary:    { min: 20, max: 3000 },
  article:    { min: 30, max: 10000 }
};

/**
 * Validate writing/essay submission.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateWritingSubmission(body) {
  var errors = [];
  var sanitized = {};

  // Topic ID
  var topicId = parseInt(body.topicId || body.topic_id, 10);
  if (!topicId || isNaN(topicId) || topicId < 1) {
    errors.push('请提供有效的写作主题 ID');
  }
  sanitized.topicId = topicId;

  // Content (the actual writing)
  var content = body.content;
  if (content === undefined || content === null) {
    errors.push('作文内容不能为空');
  } else if (typeof content !== 'string') {
    errors.push('作文内容必须是文本');
  } else {
    var cleanContent = sanitizeString(content, CONTENT_LIMITS.essay.max);

    // Determine type for length limits
    var writingType = sanitizeString(body.type, 20).toLowerCase() || 'essay';
    var limits = CONTENT_LIMITS[writingType] || CONTENT_LIMITS.essay;

    if (cleanContent.length < limits.min) {
      errors.push('作文内容至少需要 ' + limits.min + ' 个字符（当前 ' + cleanContent.length + ' 字符）');
    }
    if (cleanContent.length > limits.max) {
      errors.push('作文内容不能超过 ' + limits.max + ' 个字符（当前 ' + cleanContent.length + ' 字符）');
    }

    sanitized.content = cleanContent;
  }

  // Title (optional, falls back to topic title)
  var title = body.title !== undefined ? sanitizeString(body.title, 200) : undefined;
  if (title !== undefined && title.length > 200) {
    errors.push('标题不能超过 200 个字符');
  }
  sanitized.title = title;

  // Writing type
  var type = sanitizeString(body.type, 20).toLowerCase();
  if (!type) {
    type = 'essay';
  } else if (VALID_WRITING_TYPES.indexOf(type) === -1) {
    errors.push('无效的写作类型，可选值: ' + VALID_WRITING_TYPES.join(', '));
  }
  sanitized.type = type;

  // Word count (client-reported)
  var wordCount = parseInt(body.wordCount || body.word_count, 10);
  if (body.wordCount !== undefined && body.wordCount !== null) {
    if (isNaN(wordCount) || wordCount < 0) {
      errors.push('字数必须是非负整数');
    } else if (wordCount > 50000) {
      errors.push('字数超出合理范围');
    }
  }
  sanitized.wordCount = isNaN(wordCount) ? 0 : Math.min(Math.max(wordCount, 0), 50000);

  // Time spent in seconds
  var timeSpent = parseInt(body.timeSpent || body.time_spent, 10);
  if (body.timeSpent !== undefined && body.timeSpent !== null) {
    if (isNaN(timeSpent) || timeSpent < 0) {
      errors.push('用时必须是非负整数（秒）');
    } else if (timeSpent > 14400) { // 4 hours max
      errors.push('写作用时不能超过 4 小时');
    }
  }
  sanitized.timeSpent = isNaN(timeSpent) ? 0 : Math.min(Math.max(timeSpent, 0), 14400);

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate writing topic query parameters.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateTopicQuery(query) {
  var errors = [];
  var sanitized = {};

  // Level filter
  var level = sanitizeString(query.level, 10).toUpperCase();
  if (level && VALID_LEVELS.indexOf(level) === -1) {
    errors.push('无效的等级，可选值: ' + VALID_LEVELS.join(', '));
  }
  sanitized.level = level;

  // Category filter
  sanitized.category = sanitizeString(query.category, 100);

  // Type filter
  var type = sanitizeString(query.type, 20).toLowerCase();
  if (type && VALID_WRITING_TYPES.indexOf(type) === -1) {
    errors.push('无效的写作类型: ' + type);
  }
  sanitized.type = type;

  // Difficulty filter
  var difficulty = query.difficulty !== undefined ? parseInt(query.difficulty, 10) : null;
  if (difficulty !== null && !isNaN(difficulty)) {
    if (VALID_DIFFICULTY_LEVELS.indexOf(difficulty) === -1) {
      errors.push('难度必须在 1-5 之间');
    }
  }
  sanitized.difficulty = difficulty;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate writing history query parameters.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateHistoryQuery(query) {
  var errors = [];
  var sanitized = {};

  // Pagination
  var page = parseInt(query.page, 10);
  var limit = parseInt(query.limit, 10);

  if (query.page !== undefined && (isNaN(page) || page < 1)) {
    errors.push('页码必须是正整数');
  }
  sanitized.page = (!isNaN(page) && page >= 1) ? page : 1;

  if (query.limit !== undefined) {
    if (isNaN(limit) || limit < 1) {
      errors.push('每页数量必须是正整数');
    } else if (limit > 30) {
      errors.push('每页最多 30 条记录');
    }
  }
  sanitized.limit = (!isNaN(limit) && limit >= 1 && limit <= 30) ? limit : 10;
  sanitized.offset = (sanitized.page - 1) * sanitized.limit;

  // Status filter
  var status = sanitizeString(query.status, 20).toLowerCase();
  if (status && VALID_STATUSES.indexOf(status) === -1) {
    errors.push('无效的状态，可选值: ' + VALID_STATUSES.join(', '));
  }
  sanitized.status = status;

  // Type filter
  var type = sanitizeString(query.type, 20).toLowerCase();
  if (type && VALID_WRITING_TYPES.indexOf(type) === -1) {
    errors.push('无效的写作类型: ' + type);
  }
  sanitized.type = type;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate template query parameters.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateTemplateQuery(query) {
  var errors = [];
  var sanitized = {};

  var type = sanitizeString(query.type, 20).toLowerCase();
  if (type && VALID_WRITING_TYPES.indexOf(type) === -1) {
    errors.push('无效的写作类型: ' + type);
  }
  sanitized.type = type;

  var level = sanitizeString(query.level, 10).toUpperCase();
  if (level && VALID_LEVELS.indexOf(level) === -1) {
    errors.push('无效的等级: ' + level);
  }
  sanitized.level = level;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate essay revision/update submission.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateEssayRevision(body) {
  var errors = [];
  var sanitized = {};

  var essayId = parseInt(body.essayId || body.essay_id, 10);
  if (!essayId || isNaN(essayId) || essayId < 1) {
    errors.push('请提供有效的作文 ID');
  }
  sanitized.essayId = essayId;

  var content = body.content;
  if (content === undefined || content === null || String(content).trim().length === 0) {
    errors.push('修订后的内容不能为空');
  } else {
    var cleanContent = sanitizeString(content, CONTENT_LIMITS.essay.max);
    if (cleanContent.length < 20) {
      errors.push('修订内容至少需要 20 个字符');
    }
    sanitized.content = cleanContent;
  }

  sanitized.title = body.title !== undefined ? sanitizeString(body.title, 200) : undefined;
  sanitized.revisionNote = sanitizeString(body.revisionNote || body.revision_note, 1000);

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate AI evaluation request parameters.
 *
 * @param {Object} paramsOrBody - Route params or request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateEvaluationRequest(paramsOrBody) {
  var errors = [];
  var sanitized = {};

  var essayId = parseInt(
    paramsOrBody.id || paramsOrBody.essayId || paramsOrBody.essay_id,
    10
  );
  if (!essayId || isNaN(essayId) || essayId < 1) {
    errors.push('请提供有效的作文 ID');
  }
  sanitized.essayId = essayId;

  // Optional: evaluation dimensions to focus on
  var focusAreas = paramsOrBody.focusAreas || paramsOrBody.focus_areas;
  if (focusAreas !== undefined) {
    if (Array.isArray(focusAreas)) {
      var validFocus = ['grammar', 'vocabulary', 'content', 'structure', 'style'];
      sanitized.focusAreas = focusAreas.filter(function(area) {
        return validFocus.indexOf(String(area).toLowerCase()) !== -1;
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

// ---------------------------------------------------------------------------
// Express middleware wrappers
// ---------------------------------------------------------------------------

function validateWritingSubmissionMiddleware(req, res, next) {
  var result = validateWritingSubmission(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateTopicQueryMiddleware(req, res, next) {
  var result = validateTopicQuery(req.query);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.query = Object.assign({}, req.query, result.sanitized);
  next();
}

function validateHistoryQueryMiddleware(req, res, next) {
  var result = validateHistoryQuery(req.query);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.query = Object.assign({}, req.query, result.sanitized);
  next();
}

function validateTemplateQueryMiddleware(req, res, next) {
  var result = validateTemplateQuery(req.query);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.query = Object.assign({}, req.query, result.sanitized);
  next();
}

module.exports = {
  validateWritingSubmission: validateWritingSubmission,
  validateTopicQuery: validateTopicQuery,
  validateHistoryQuery: validateHistoryQuery,
  validateTemplateQuery: validateTemplateQuery,
  validateEssayRevision: validateEssayRevision,
  validateEvaluationRequest: validateEvaluationRequest,
  sanitizeString: sanitizeString,
  // Constants
  VALID_WRITING_TYPES: VALID_WRITING_TYPES,
  VALID_STATUSES: VALID_STATUSES,
  CONTENT_LIMITS: CONTENT_LIMITS,
  // Middleware wrappers
  validateWritingSubmissionMiddleware: validateWritingSubmissionMiddleware,
  validateTopicQueryMiddleware: validateTopicQueryMiddleware,
  validateHistoryQueryMiddleware: validateHistoryQueryMiddleware,
  validateTemplateQueryMiddleware: validateTemplateQueryMiddleware
};
