/**
 * Game Validator
 *
 * Validates game session creation, score submission, challenge parameters,
 * leaderboard queries, and achievement-related operations for the gamification module.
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

// Valid game types available in the platform
var VALID_GAME_TYPES = [
  'word_match', 'spelling_bee', 'sentence_builder',
  'grammar_racer', 'vocabulary_dash', 'listening_challenge',
  'translation_race', 'word_chain', 'quiz_battle', 'memory_cards'
];

// Valid difficulty levels for games
var VALID_GAME_DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'];

// Numeric difficulty range (1-5)
var DIFFICULTY_RANGE = { min: 1, max: 5 };

// Valid challenge types
var VALID_CHALLENGE_TYPES = ['daily', 'weekly', 'pvp', 'self_improvement'];

// Valid leaderboard time frames
var VALID_LEADERBOARD_PERIODS = ['daily', 'weekly', 'monthly', 'all_time'];

// Valid sort options for leaderboards
var VALID_LEADERBOARD_SORTS = ['score', 'xp', 'accuracy', 'speed', 'streak'];

// Maximum score values per game type (to prevent cheating/overflow)
var MAX_SCORES = {
  word_match: 1000,
  spelling_bee: 500,
  sentence_builder: 500,
  grammar_racer: 1000,
  vocabulary_dash: 1000,
  listening_challenge: 500,
  translation_race: 1000,
  word_chain: 500,
  quiz_battle: 2000,
  memory_cards: 500,
  default: 1000
};

// Maximum duration in seconds per game type
var MAX_DURATIONS = {
  word_match: 300,
  spelling_bee: 600,
  sentence_builder: 300,
  grammar_racer: 300,
  vocabulary_dash: 180,
  listening_challenge: 600,
  translation_race: 300,
  word_chain: 600,
  quiz_battle: 900,
  memory_cards: 300,
  default: 600
};

/**
 * Validate game session start request.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateGameSessionStart(body) {
  var errors = [];
  var sanitized = {};

  // Game type (required)
  var gameType = sanitizeString(body.gameType || body.game_type || body.type, 30).toLowerCase();
  if (!gameType) {
    errors.push('请选择游戏类型');
  } else if (VALID_GAME_TYPES.indexOf(gameType) === -1) {
    errors.push('无效的游戏类型，可选值: ' + VALID_GAME_TYPES.join(', '));
  }
  sanitized.gameType = gameType;

  // Difficulty level
  if (body.difficulty !== undefined) {
    if (typeof body.difficulty === 'string') {
      var diffStr = sanitizeString(body.difficulty, 10).toLowerCase();
      if (VALID_GAME_DIFFICULTIES.indexOf(diffStr) === -1) {
        errors.push('无效的难度等级，可选值: ' + VALID_GAME_DIFFICULTIES.join(', '));
      }
      sanitized.difficulty = diffStr;
    } else {
      var diffNum = parseInt(body.difficulty, 10);
      if (isNaN(diffNum) || diffNum < DIFFICULTY_RANGE.min || diffNum > DIFFICULTY_RANGE.max) {
        errors.push('难度必须在 ' + DIFFICULTY_RANGE.min + '-' + DIFFICULTY_RANGE.max + ' 之间');
      }
      sanitized.difficulty = diffNum;
    }
  } else {
    sanitized.difficulty = 'medium';
  }

  // Category/topic filter (optional)
  sanitized.category = sanitizeString(body.category, 50);

  // Level filter (optional)
  var level = sanitizeString(body.level, 10).toUpperCase();
  if (level && ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(level) === -1) {
    errors.push('无效的等级筛选');
  }
  sanitized.level = level;

  // Question count or round count
  if (body.questionCount || body.roundCount || body.count) {
    var count = parseInt(body.questionCount || body.roundCount || body.count, 10);
    if (isNaN(count) || count < 1) {
      errors.push('题目数量至少为 1');
    } else if (count > 100) {
      errors.push('题目数量不能超过 100');
    }
    sanitized.questionCount = Math.min(count, 100);
  } else {
    sanitized.questionCount = 10; // Default
  }

  // Time limit (optional, 0 means no limit)
  if (body.timeLimit !== undefined && body.timeLimit !== null) {
    var timeLimit = parseInt(body.timeLimit, 10);
    if (isNaN(timeLimit) || timeLimit < 0) {
      errors.push('时间限制必须是非负整数（秒）');
    } else {
      var maxDuration = MAX_DURATIONS[gameType] || MAX_DURATIONS.default;
      if (timeLimit > maxDuration) {
        errors.push('该游戏的时间限制不能超过 ' + maxDuration + ' 秒');
      }
      sanitized.timeLimit = Math.min(timeLimit, maxDuration);
    }
  }

  // PVP mode flag
  if (body.isPVP || body.pvp || body.multiplayer) {
    sanitized.isPVP = true;

    // For PVP, require opponent info or match ID
    if (body.opponentId) {
      var opponentId = parseInt(body.opponentId, 10);
      if (!opponentId || isNaN(opponentId) || opponentId < 1) {
        errors.push('对手 ID 无效');
      }
      sanitized.opponentId = opponentId;
    }
  } else {
    sanitized.isPVP = false;
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate score submission after game completion.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateScoreSubmission(body) {
  var errors = [];
  var sanitized = {};

  // Game session ID (if resuming an existing session)
  if (body.sessionId || body.session_id) {
    var sessionId = parseInt(body.sessionId || body.session_id, 10);
    if (isNaN(sessionId) || sessionId < 1) {
      errors.push('会话 ID 无效');
    }
    sanitized.sessionId = sessionId;
  }

  // Game type
  var gameType = sanitizeString(body.gameType || body.game_type || body.type, 30).toLowerCase();
  if (!gameType) {
    errors.push('请提供游戏类型');
  } else if (VALID_GAME_TYPES.indexOf(gameType) === -1) {
    errors.push('无效的游戏类型');
  }
  sanitized.gameType = gameType;

  // Score achieved
  var score = parseInt(body.score, 10);
  if (body.score === undefined || body.score === null) {
    errors.push('请提供得分');
  } else if (isNaN(score) || score < 0) {
    errors.push('得分必须是非负整数');
  } else {
    var maxScore = MAX_SCORES[gameType] || MAX_SCORES.default;
    if (score > maxScore) {
      errors.push('得分超出该游戏的最高分上限 (' + maxScore + ')');
    }
  }
  sanitized.score = isNaN(score) ? 0 : Math.max(0, score);

  // Accuracy percentage (0-100)
  var accuracy = parseFloat(body.accuracy || body.accuracyPercent);
  if (body.accuracy !== undefined) {
    if (isNaN(accuracy) || accuracy < 0 || accuracy > 100) {
      errors.push('准确率必须在 0-100% 之间');
    }
  }
  sanitized.accuracy = isNaN(accuracy) ? null : Math.max(0, Math.min(100, accuracy));

  // Time spent in seconds
  var timeSpent = parseInt(body.timeSpent || body.duration || body.time_spent, 10);
  if (body.timeSpent !== undefined || body.duration !== undefined) {
    if (isNaN(timeSpent) || timeSpent < 0) {
      errors.push('用时必须是非负整数（秒）');
    } else {
      var maxDur = MAX_DURATIONS[gameType] || MAX_DURATIONS.default;
      if (timeSpent > maxDur * 2) { // Allow up to 2x the normal limit
        errors.push('用时异常，请检查数据');
      }
    }
  }
  sanitized.timeSpent = isNaN(timeSpent) ? 0 : Math.max(0, timeSpent);

  // Questions answered (total and correct)
  var totalQuestions = parseInt(body.totalQuestions || body.total_questions || body.questions, 10);
  if (body.totalQuestions !== undefined) {
    if (isNaN(totalQuestions) || totalQuestions < 0) {
      errors.push('总题数必须是非负整数');
    }
  }
  sanitized.totalQuestions = isNaN(totalQuestions) ? 0 : Math.max(0, totalQuestions);

  var correctAnswers = parseInt(body.correctAnswers || body.correct_answers || body.correct, 10);
  if (body.correctAnswers !== undefined) {
    if (isNaN(correctAnswers) || correctAnswers < 0) {
      errors.push('正确数必须是非负整数');
    } else if (!isNaN(totalQuestions) && correctAnswers > totalQuestions) {
      errors.push('正确数不能超过总题数');
    }
  }
  sanitized.correctAnswers = isNaN(correctAnswers) ? 0 : Math.max(0, correctAnswers);

  // XP earned from this game
  var xpEarned = parseInt(body.xpEarned || body.xp || body.xp_earned, 10);
  if (body.xpEarned !== undefined) {
    if (isNaN(xpEarned) || xpEarned < 0) {
      errors.push('获得的经验值必须是非负整数');
    } else if (xpEarned > 500) {
      errors.push('单局游戏获得的经验值不能超过 500');
    }
  }
  sanitized.xpEarned = isNaN(xpEarned) ? 0 : Math.max(0, Math.min(xpEarned, 500));

  // Difficulty played
  if (body.difficulty !== undefined) {
    var diff = sanitizeString(String(body.difficulty), 15).toLowerCase();
    if (VALID_GAME_DIFFICULTIES.indexOf(diff) === -1 && !(/^\d+$/.test(diff))) {
      errors.push('无效的难度设置');
    }
    sanitized.difficulty = diff;
  }

  // Streak (consecutive correct answers)
  var streak = parseInt(body.streak || body.bestStreak || body.best_streak, 10);
  if (body.streak !== undefined) {
    if (isNaN(streak) || streak < 0) {
      errors.push('连击数必须是非负整数');
    }
  }
  sanitized.streak = isNaN(streak) ? 0 : Math.max(0, streak);

  // Game completion status
  var completed = body.completed;
  if (completed !== undefined) {
    sanitized.completed = completed === true || completed === 'true' || completed === 1 ? true : false;
  } else {
    sanitized.completed = true; // Assume completed on submission
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate challenge creation or acceptance.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateChallengeRequest(body) {
  var errors = [];
  var sanitized = {};

  // Challenge type
  var challengeType = sanitizeString(body.challengeType || body.challenge_type || body.type, 20).toLowerCase();
  if (!challengeType) {
    errors.push('请指定挑战类型');
  } else if (VALID_CHALLENGE_TYPES.indexOf(challengeType) === -1) {
    errors.push('无效的挑战类型，可选值: ' + VALID_CHALLENGE_TYPES.join(', '));
  }
  sanitized.challengeType = challengeType;

  // Game type for this challenge
  var gameType = sanitizeString(body.gameType || body.game_type, 30).toLowerCase();
  if (!gameType) {
    errors.push('请指定挑战的游戏类型');
  } else if (VALID_GAME_TYPES.indexOf(gameType) === -1) {
    errors.push('无效的游戏类型');
  }
  sanitized.gameType = gameType;

  // Target score to beat
  var targetScore = parseInt(body.targetScore || body.target_score || body.goal, 10);
  if (body.targetScore !== undefined) {
    if (isNaN(targetScore) || targetScore < 1) {
      errors.push('目标分数必须是正整数');
    } else {
      var maxScore = MAX_SCORES[gameType] || MAX_SCORES.default;
      if (targetScore > maxScore) {
        errors.push('目标分数不能超过该游戏最高分 (' + maxScore + ')');
      }
    }
  }
  sanitized.targetScore = targetScore || 100;

  // Duration/deadline for the challenge
  if (body.expiresAt || body.expires_at || body.deadline) {
    var expiresAt = sanitizeString(body.expiresAt || body.expires_at || body.deadline, 30);
    // Basic ISO date format check
    if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?/.test(expiresAt)) {
      errors.push('截止时间格式不正确');
    }
    sanitized.expiresAt = expiresAt;
  }

  // Opponent user ID (for PVP challenges)
  if (challengeType === 'pvp' || body.opponentId || body.opponent_id) {
    var opponentId = parseInt(body.opponentId || body.opponent_id, 10);
    if (!opponentId || isNaN(opponentId) || opponentId < 1) {
      errors.push('对手用户 ID 无效');
    }
    sanitized.opponentId = opponentId;
  }

  // Challenge message (optional)
  sanitized.message = sanitizeString(body.message, 500);

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate leaderboard query parameters.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateLeaderboardQuery(query) {
  var errors = [];
  var sanitized = {};

  // Game type filter
  var gameType = sanitizeString(query.gameType || query.game_type || query.type, 30).toLowerCase();
  if (gameType && VALID_GAME_TYPES.indexOf(gameType) === -1) {
    errors.push('无效的游戏类型: ' + gameType);
  }
  sanitized.gameType = gameType;

  // Time period
  var period = sanitizeString(query.period || query.timeframe, 20).toLowerCase();
  if (period && VALID_LEADERBOARD_PERIODS.indexOf(period) === -1) {
    errors.push('无效的时间范围，可选值: ' + VALID_LEADERBOARD_PERIODS.join(', '));
  }
  sanitized.period = period || 'weekly';

  // Sort by field
  var sortBy = sanitizeString(query.sortBy || query.sort_by || query.sort, 20).toLowerCase();
  if (sortBy && VALID_LEADERBOARD_SORTS.indexOf(sortBy) === -1) {
    errors.push('无效的排序字段，可选值: ' + VALID_LEADERBOARD_SORTS.join(', '));
  }
  sanitized.sortBy = sortBy || 'score';

  // Pagination
  var page = parseInt(query.page, 10);
  var limit = parseInt(query.limit, 10);

  sanitized.page = (!isNaN(page) && page >= 1) ? page : 1;
  if (query.limit !== undefined) {
    if (isNaN(limit) || limit < 1 || limit > 100) {
      errors.push('每页数量必须在 1-100 之间');
    }
  }
  sanitized.limit = (!isNaN(limit) && limit >= 1 && limit <= 100) ? limit : 50;
  sanitized.offset = (sanitized.page - 1) * sanitized.limit;

  // Include self rank flag
  sanitized.includeSelf = query.includeSelf === 'true' || query.includeSelf === true;

  // Friends-only filter
  sanitized.friendsOnly = query.friendsOnly === 'true' || query.friendsOnly === true ||
                          query.friends === 'true' || query.friends === true;

  // Level filter
  var level = sanitizeString(query.level, 10).toUpperCase();
  if (level && ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(level) === -1) {
    errors.push('无效的等级筛选');
  }
  sanitized.level = level;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate achievement unlock or progress update.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateAchievementUpdate(body) {
  var errors = [];
  var sanitized = {};

  // Achievement ID
  var achievementId = sanitizeString(body.achievementId || body.achievement_id || body.id, 100);
  if (!achievementId) {
    errors.push('请提供成就 ID');
  }
  sanitized.achievementId = achievementId;

  // Action type
  var action = sanitizeString(body.action, 20).toLowerCase();
  if (!action || ['unlock', 'progress', 'check'].indexOf(action) === -1) {
    errors.push('无效的操作类型，可选值: unlock, progress, check');
  }
  sanitized.action = action || 'check';

  // Progress value (for progress updates)
  if (action === 'progress') {
    var progress = parseInt(body.progress || body.value, 10);
    if (isNaN(progress) || progress < 0) {
      errors.push('进度值必须是非负整数');
    } else if (progress > 99999) {
      errors.push('进度值过大');
    }
    sanitized.progress = progress;
  }

  // Context/metadata about how the achievement was earned
  if (body.context || body.metadata) {
    var context = body.context || body.metadata;
    if (typeof context === 'object' && context !== null) {
      // Limit metadata size
      var jsonStr = JSON.stringify(context);
      if (jsonStr.length > 5000) {
        errors.push('附加信息过长');
      }
      sanitized.context = context;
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

function validateGameSessionStartMiddleware(req, res, next) {
  var result = validateGameSessionStart(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateScoreSubmissionMiddleware(req, res, next) {
  var result = validateScoreSubmission(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateChallengeRequestMiddleware(req, res, next) {
  var result = validateChallengeRequest(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateLeaderboardQueryMiddleware(req, res, next) {
  var result = validateLeaderboardQuery(req.query);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.query = Object.assign({}, req.query, result.sanitized);
  next();
}

module.exports = {
  validateGameSessionStart: validateGameSessionStart,
  validateScoreSubmission: validateScoreSubmission,
  validateChallengeRequest: validateChallengeRequest,
  validateLeaderboardQuery: validateLeaderboardQuery,
  validateAchievementUpdate: validateAchievementUpdate,
  sanitizeString: sanitizeString,
  // Constants
  VALID_GAME_TYPES: VALID_GAME_TYPES,
  VALID_GAME_DIFFICULTIES: VALID_GAME_DIFFICULTIES,
  VALID_CHALLENGE_TYPES: VALID_CHALLENGE_TYPES,
  VALID_LEADERBOARD_PERIODS: VALID_LEADERBOARD_PERIODS,
  MAX_SCORES: MAX_SCORES,
  MAX_DURATIONS: MAX_DURATIONS,
  // Middleware wrappers
  validateGameSessionStartMiddleware: validateGameSessionStartMiddleware,
  validateScoreSubmissionMiddleware: validateScoreSubmissionMiddleware,
  validateChallengeRequestMiddleware: validateChallengeRequestMiddleware,
  validateLeaderboardQueryMiddleware: validateLeaderboardQueryMiddleware
};
