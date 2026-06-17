/**
 * Grammar Validator
 *
 * Validates grammar exercise submission, answer format, quiz parameters,
 * and topic selection for the English learning platform.
 */

var tagRegex = /<[^>]*>/g;

/**
 * Sanitize a string value: trim whitespace and strip HTML tags.
 *
 * @param {*} value - Raw input
 * @param {number} [maxLength] - Maximum allowed length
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

// Valid question types for grammar exercises
var VALID_QUESTION_TYPES = [
  'multiple_choice', 'fill_blank', 'sentence_ordering',
  'error_correction', 'transformation', 'matching'
];

// Valid grammar topics/categories
var VALID_GRAMMAR_TOPICS = [
  'tenses', 'articles', 'prepositions', 'conjunctions',
  'conditionals', 'passive_voice', 'reported_speech',
  'modals', 'gerunds_infinitives', 'relative_clauses',
  'comparisons', 'subject_verb_agreement', 'punctuation',
  'word_order', 'question formation'
];

// Valid difficulty levels
var VALID_DIFFICULTY_LEVELS = ['beginner', 'intermediate', 'advanced'];
var NUMERIC_DIFFICULTY_RANGE = { min: 1, max: 5 };

/**
 * Validate a single grammar exercise answer submission.
 *
 * @param {Object} body - Request body with answer data
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateExerciseSubmission(body) {
  var errors = [];
  var sanitized = {};

  // Question ID or identifier
  var questionId = body.questionId || body.question_id;
  if (!questionId) {
    errors.push('请提供题目 ID');
  } else {
    var parsedId = parseInt(questionId, 10);
    if (isNaN(parsedId) || parsedId < 1) {
      errors.push('题目 ID 无效');
    }
    sanitized.questionId = parsedId;
  }

  // Question type
  var questionType = sanitizeString(body.questionType || body.question_type, 30).toLowerCase();
  if (!questionType) {
    errors.push('请提供题目类型');
  } else if (VALID_QUESTION_TYPES.indexOf(questionType) === -1) {
    errors.push('无效的题目类型，可选值: ' + VALID_QUESTION_TYPES.join(', '));
  }
  sanitized.questionType = questionType;

  // User's answer - format depends on question type
  var userAnswer = body.userAnswer || body.user_answer || body.answer;

  if (userAnswer === undefined || userAnswer === null || userAnswer === '') {
    errors.push('请提供答案');
  } else {
    switch (questionType) {
      case 'multiple_choice':
        // Should be a single letter (A, B, C, D) or option index
        var choiceAnswer = String(userAnswer).trim().toUpperCase();
        if (!/^[A-D]$/.test(choiceAnswer) && !/^[1-4]$/.test(String(userAnswer).trim())) {
          errors.push('选择题答案格式不正确，应为 A/B/C/D 或 1/2/3/4');
        }
        sanitized.userAnswer = choiceAnswer.length === 1 ? choiceAnswer : String(userAnswer).trim();
        break;

      case 'fill_blank':
        var fillAnswer = sanitizeString(userAnswer, 500);
        if (fillAnswer.length === 0) {
          errors.push('填空答案不能为空');
        } else if (fillAnswer.length > 200) {
          errors.push('填空答案不能超过 200 个字符');
        }
        sanitized.userAnswer = fillAnswer;
        break;

      case 'error_correction':
        var correctionAnswer = sanitizeString(userAnswer, 1000);
        if (correctionAnswer.length === 0) {
          errors.push('修改后的句子不能为空');
        }
        sanitized.userAnswer = correctionAnswer;
        break;

      case 'sentence_ordering':
        // Should be an array of word indices or ordered words
        if (Array.isArray(userAnswer)) {
          if (userAnswer.length === 0) {
            errors.push('排序答案不能为空数组');
          } else if (userAnswer.length > 50) {
            errors.push('排序答案数量过多');
          }
          sanitized.userAnswer = userAnswer.map(function(item) {
            return typeof item === 'string' ? sanitizeString(item, 100) : item;
          });
        } else if (typeof userAnswer === 'string') {
          var orderingStr = sanitizeString(userAnswer, 1000);
          sanitized.userAnswer = orderingStr.split(',').map(function(s) { return s.trim(); });
        } else {
          errors.push('排序题答案格式不正确');
        }
        break;

      case 'transformation':
        var transformAnswer = sanitizeString(userAnswer, 500);
        if (transformAnswer.length === 0) {
          errors.push('句型转换答案不能为空');
        } else if (transformAnswer.length > 300) {
          errors.push('转换后的句子不能超过 300 个字符');
        }
        sanitized.userAnswer = transformAnswer;
        break;

      case 'matching':
        // Should be an array of pairs or a mapping object
        if (Array.isArray(userAnswer)) {
          sanitized.userAnswer = userAnswer;
        } else if (typeof userAnswer === 'object' && userAnswer !== null) {
          sanitized.userAnswer = userAnswer;
        } else {
          errors.push('匹配题答案格式不正确');
        }
        break;

      default:
        sanitized.userAnswer = sanitizeString(userAnswer, 1000);
    }
  }

  // Time spent on the question (optional)
  var timeSpent = parseInt(body.timeSpent || body.time_spent, 10);
  if (body.timeSpent !== undefined && body.timeSpent !== null) {
    if (isNaN(timeSpent) || timeSpent < 0) {
      errors.push('用时必须是非负整数（秒）');
    } else if (timeSpent > 3600) {
      errors.push('单题用时不能超过 3600 秒（1 小时）');
    }
    sanitized.timeSpent = isNaN(timeSpent) ? 0 : Math.min(timeSpent, 3600);
  }

  // Topic (optional, for tracking)
  var topic = sanitizeString(body.topic, 50).toLowerCase();
  if (topic && VALID_GRAMMAR_TOPICS.indexOf(topic) === -1) {
    // Don't error, just warn via sanitization
    topic = '';
  }
  sanitized.topic = topic;

  // Difficulty level (optional)
  var difficulty = body.difficulty !== undefined ? parseInt(body.difficulty, 10) : null;
  if (difficulty !== null && (isNaN(difficulty) || difficulty < NUMERIC_DIFFICULTY_RANGE.min || difficulty > NUMERIC_DIFFICULTY_RANGE.max)) {
    errors.push('难度等级必须在 ' + NUMERIC_DIFFICULTY_RANGE.min + '-' + NUMERIC_DIFFICULTY_RANGE.max + ' 之间');
  }
  sanitized.difficulty = difficulty;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate batch exercise submission (quiz completion).
 *
 * @param {Object} body - Request body with answers array
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateQuizSubmission(body) {
  var errors = [];
  var sanitized = {};

  var answers = body.answers;
  if (!Array.isArray(answers)) {
    errors.push('answers 必须是数组');
    return { isValid: false, errors: errors, sanitized: sanitized };
  }

  if (answers.length === 0) {
    errors.push('答案列表不能为空');
    return { isValid: false, errors: errors, sanitized: sanitized };
  }

  if (answers.length > 100) {
    errors.push('单次提交不能超过 100 道题');
    return { isValid: false, errors: errors, sanitized: sanitized };
  }

  var validAnswers = [];
  var validationErrors = [];

  for (var i = 0; i < answers.length; i++) {
    var result = validateExerciseSubmission(answers[i]);
    if (result.isValid) {
      result.sanitized._index = i;
      validAnswers.push(result.sanitized);
    } else {
      validationErrors.push({ index: i, errors: result.errors });
    }
  }

  if (validationErrors.length > 0) {
    errors.push('有 ' + validationErrors.length + ' 道题的答案验证未通过');
  }

  sanitized.answers = validAnswers;
  sanitized.errorCount = validationErrors.length;

  // Quiz metadata
  sanitized.quizType = sanitizeString(body.quizType || body.quiz_type, 30) || 'practice';
  sanitized.topic = sanitizeString(body.topic, 50);

  var totalDuration = parseInt(body.totalDuration || body.duration, 10);
  if (!isNaN(totalDuration) && totalDuration >= 0) {
    sanitized.totalDuration = Math.min(totalDuration, 7200); // Max 2 hours
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized,
    invalidEntries: validationErrors
  };
}

/**
 * Validate grammar quiz request parameters (starting a new quiz).
 *
 * @param {Object} queryOrBody - Query params or request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateQuizRequest(queryOrBody) {
  var errors = [];
  var sanitized = {};

  // Topic filter
  var topic = sanitizeString(queryOrBody.topic, 50).toLowerCase();
  if (topic && VALID_GRAMMAR_TOPICS.indexOf(topic) === -1) {
    errors.push('无效的语法主题: ' + topic);
  }
  sanitized.topic = topic;

  // Difficulty
  var difficulty = queryOrBody.difficulty !== undefined ? parseInt(queryOrBody.difficulty, 10) : null;
  if (difficulty !== null) {
    if (isNaN(difficulty) || difficulty < NUMERIC_DIFFICULTY_RANGE.min || difficulty > NUMERIC_DIFFICULTY_RANGE.max) {
      errors.push('难度必须在 ' + NUMERIC_DIFFICULTY_RANGE.min + '-' + NUMERIC_DIFFICULTY_RANGE.max + ' 之间');
    }
  }
  sanitized.difficulty = difficulty;

  // Question count
  var count = parseInt(queryOrBody.count || queryOrBody.questionCount, 10);
  if (queryOrBody.count !== undefined || queryOrBody.questionCount !== undefined) {
    if (isNaN(count) || count < 1 || count > 50) {
      errors.push('题目数量必须在 1-50 之间');
    }
  }
  sanitized.count = (!isNaN(count) && count >= 1 && count <= 50) ? count : 10;

  // Question types filter
  var types = queryOrBody.types || queryOrBody.questionTypes;
  if (types !== undefined) {
    if (typeof types === 'string') {
      types = types.split(',').map(function(t) { return t.trim().toLowerCase(); });
    }
    if (Array.isArray(types)) {
      var validTypes = types.filter(function(t) {
        return VALID_QUESTION_TYPES.indexOf(t) !== -1;
      });
      if (validTypes.length === 0 && types.length > 0) {
        errors.push('没有有效的题目类型');
      }
      sanitized.types = validTypes;
    }
  }

  // Time limit (seconds), optional
  var timeLimit = parseInt(queryOrBody.timeLimit, 10);
  if (queryOrBody.timeLimit !== undefined) {
    if (isNaN(timeLimit) || timeLimit < 10) {
      errors.push('时间限制至少 10 秒');
    } else if (timeLimit > 7200) {
      errors.push('时间限制不能超过 2 小时');
    }
    sanitized.timeLimit = timeLimit;
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate grammar explanation/feedback request.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateExplanationRequest(body) {
  var errors = [];
  var sanitized = {};

  var questionId = parseInt(body.questionId || body.question_id, 10);
  if (!questionId || isNaN(questionId)) {
    errors.push('请提供有效的题目 ID');
  }
  sanitized.questionId = questionId;

  sanitized.userAnswer = sanitizeString(body.userAnswer || body.answer, 500);

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

// ---------------------------------------------------------------------------
// Express middleware wrappers
// ---------------------------------------------------------------------------

function validateExerciseSubmissionMiddleware(req, res, next) {
  var result = validateExerciseSubmission(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateQuizSubmissionMiddleware(req, res, next) {
  var result = validateQuizSubmission(req.body);
  req._quizValidation = result; // Attach full result for partial success handling
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors, invalidCount: result.invalidEntries.length });
  }
  req.body = result.sanitized;
  next();
}

function validateQuizRequestMiddleware(req, res, next) {
  var source = Object.keys(req.body).length > 0 ? req.body : req.query;
  var result = validateQuizRequest(source);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  if (source === req.query) {
    req.query = Object.assign({}, req.query, result.sanitized);
  } else {
    req.body = Object.assign({}, req.body, result.sanitized);
  }
  next();
}

module.exports = {
  validateExerciseSubmission: validateExerciseSubmission,
  validateQuizSubmission: validateQuizSubmission,
  validateQuizRequest: validateQuizRequest,
  validateExplanationRequest: validateExplanationRequest,
  sanitizeString: sanitizeString,
  // Constants for reference
  VALID_QUESTION_TYPES: VALID_QUESTION_TYPES,
  VALID_GRAMMAR_TOPICS: VALID_GRAMMAR_TOPICS,
  // Middleware wrappers
  validateExerciseSubmissionMiddleware: validateExerciseSubmissionMiddleware,
  validateQuizSubmissionMiddleware: validateQuizSubmissionMiddleware,
  validateQuizRequestMiddleware: validateQuizRequestMiddleware
};
