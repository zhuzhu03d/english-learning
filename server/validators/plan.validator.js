/**
 * Plan Validator
 *
 * Validates study plan creation, update, goal settings, progress recording,
 * and template selection for the English learning platform's plan management module.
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

// Valid plan types
var VALID_PLAN_TYPES = ['daily', 'weekly', 'monthly', 'streak', 'custom'];

// Valid target metrics for study goals
var VALID_TARGET_METRICS = [
  'minutes', 'questions', 'xp', 'words',
  'grammar_correct', 'new_words', 'days',
  'essays', 'games_played', 'lessons_completed'
];

// Valid plan statuses
var VALID_PLAN_STATUSES = ['active', 'completed', 'abandoned', 'paused'];

// Valid date format (YYYY-MM-DD)
var DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validate study plan creation.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validatePlanCreation(body) {
  var errors = [];
  var sanitized = {};

  // Plan name (required)
  var name = sanitizeString(body.name, 100);
  if (!name || name.length === 0) {
    errors.push('请输入计划名称');
  } else if (name.length < 1) {
    errors.push('计划名称不能为空');
  } else if (name.length > 100) {
    errors.push('计划名称不能超过 100 个字符');
  }
  sanitized.name = name;

  // Plan type (required)
  var planType = sanitizeString(body.planType || body.plan_type || body.type, 20).toLowerCase();
  if (!planType) {
    errors.push('请选择计划类型');
  } else if (VALID_PLAN_TYPES.indexOf(planType) === -1) {
    errors.push('无效的计划类型，可选值: ' + VALID_PLAN_TYPES.join(', '));
  }
  sanitized.planType = planType;

  // Target metric (required)
  var targetMetric = sanitizeString(body.targetMetric || body.target_metric, 30).toLowerCase();
  if (!targetMetric) {
    errors.push('请选择目标指标');
  } else if (VALID_TARGET_METRICS.indexOf(targetMetric) === -1) {
    errors.push('无效的目标指标，可选值: ' + VALID_TARGET_METRICS.join(', '));
  }
  sanitized.targetMetric = targetMetric;

  // Target value (required)
  var targetValue = parseInt(body.targetValue || body.target_value || body.goal, 10);
  if (body.targetValue === undefined && body.target_value === undefined && body.goal === undefined) {
    errors.push('请设置目标值');
  } else if (isNaN(targetValue) || targetValue < 1) {
    errors.push('目标值必须是正整数且大于 0');
  } else if (targetValue > 99999) {
    errors.push('目标值过大，请设置合理的目标');
  }
  sanitized.targetValue = isNaN(targetValue) ? null : Math.min(targetValue, 99999);

  // Start date (required)
  var startDate = sanitizeString(body.startDate || body.start_date || body.from, 20);
  if (!startDate) {
    errors.push('请设置开始日期');
  } else if (!DATE_REGEX.test(startDate)) {
    errors.push('开始日期格式不正确（应为 YYYY-MM-DD）');
  } else {
    // Validate that it's a real date and not in the too-distant past/future
    var startParsed = new Date(startDate + 'T00:00:00');
    if (isNaN(startParsed.getTime())) {
      errors.push('开始日期无效');
    }
  }
  sanitized.startDate = startDate;

  // End date (required)
  var endDate = sanitizeString(body.endDate || body.end_date || body.to, 20);
  if (!endDate) {
    errors.push('请设置结束日期');
  } else if (!DATE_REGEX.test(endDate)) {
    errors.push('结束日期格式不正确（应为 YYYY-MM-DD）');
  } else {
    var endParsed = new Date(endDate + 'T23:59:59');
    if (isNaN(endParsed.getTime())) {
      errors.push('结束日期无效');
    } else if (startDate && DATE_REGEX.test(startDate)) {
      var startCheck = new Date(startDate + 'T00:00:00');
      if (endParsed <= startCheck) {
        errors.push('结束日期必须晚于开始日期');
      }

      // Reasonable duration check: max 3 years
      var dayDiff = Math.ceil((endParsed - startCheck) / (1000 * 60 * 60 * 24));
      if (dayDiff > 1095) {
        errors.push('计划时长不能超过 3 年');
      }
      if (dayDiff < 1) {
        errors.push('计划时长至少为 1 天');
      }
    }
  }
  sanitized.endDate = endDate;

  // Description (optional)
  var description = sanitizeString(body.description || body.desc, 1000);
  if (description.length > 1000) {
    errors.push('描述不能超过 1000 个字符');
  }
  sanitized.description = description || null;

  // Tags/labels (optional)
  if (body.tags !== undefined) {
    if (Array.isArray(body.tags)) {
      if (body.tags.length > 10) {
        errors.push('标签数量不能超过 10 个');
      }
      sanitized.tags = body.tags.slice(0, 10).map(function(t) {
        return sanitizeString(t, 30);
      }).filter(function(t) { return t.length > 0; });
    } else if (typeof body.tags === 'string') {
      sanitized.tags = body.tags.split(',').map(function(t) {
        return sanitizeString(t, 30);
      }).filter(function(t) { return t.length > 0; }).slice(0, 10);
    }
  }

  // Reminder settings (optional)
  if (body.reminder !== undefined) {
    if (typeof body.reminder === 'object' && body.reminder !== null) {
      sanitized.reminder = {
        enabled: !!body.reminder.enabled,
        time: sanitizeString(body.reminder.time, 5), // e.g., "09:00"
        frequency: sanitizeString(body.reminder.frequency, 10) // daily, weekdays, etc.
      };
      if (sanitized.reminder.time && !/^\d{1,2}:\d{2}$/.test(sanitized.reminder.time)) {
        errors.push('提醒时间格式不正确（应为 HH:MM）');
      }
    } else {
      sanitized.reminder = { enabled: false };
    }
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate plan update request.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validatePlanUpdate(body) {
  var errors = [];
  var sanitized = {};
  var hasUpdate = false;

  // Name update
  if (body.name !== undefined) {
    hasUpdate = true;
    var name = sanitizeString(body.name, 100);
    if (!name || name.length < 1) {
      errors.push('计划名称不能为空');
    } else if (name.length > 100) {
      errors.push('计划名称不能超过 100 个字符');
    }
    sanitized.name = name;
  }

  // Status update
  if (body.status !== undefined) {
    hasUpdate = true;
    var status = sanitizeString(body.status, 20).toLowerCase();
    if (!status) {
      errors.push('状态不能为空');
    } else if (VALID_PLAN_STATUSES.indexOf(status) === -1) {
      errors.push('无效的状态，可选值: ' + VALID_PLAN_STATUSES.join(', '));
    }
    sanitized.status = status;
  }

  // Target value update
  if (body.targetValue !== undefined || body.target_value !== undefined) {
    hasUpdate = true;
    var targetValue = parseInt(body.targetValue || body.target_value, 10);
    if (isNaN(targetValue) || targetValue < 1) {
      errors.push('目标值必须是正整数');
    } else if (targetValue > 99999) {
      errors.push('目标值过大');
    }
    sanitized.targetValue = targetValue;
  }

  // End date extension
  if (body.endDate !== undefined || body.end_date !== undefined) {
    hasUpdate = true;
    var endDate = sanitizeString(body.endDate || body.end_date, 20);
    if (!endDate || !DATE_REGEX.test(endDate)) {
      errors.push('结束日期格式不正确（应为 YYYY-MM-DD）');
    }
    sanitized.endDate = endDate;
  }

  // Description update
  if (body.description !== undefined) {
    hasUpdate = true;
    var description = sanitizeString(body.description, 1000);
    if (description.length > 1000) {
      errors.push('描述不能超过 1000 个字符');
    }
    sanitized.description = description || null;
  }

  if (!hasUpdate) {
    errors.push('没有提供需要更新的字段');
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate daily progress recording.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateProgressRecord(body) {
  var errors = [];
  var sanitized = {};

  // Progress value (amount achieved today toward the goal)
  var progress = parseInt(body.progress || body.value || body.amount, 10);
  if (body.progress === undefined && body.value === undefined && body.amount === undefined) {
    errors.push('请提供今日进度数值');
  } else if (isNaN(progress) || progress < 0) {
    errors.push('进度值必须是非负整数');
  } else if (progress > 99999) {
    errors.push('进度值异常过大');
  }
  sanitized.progress = isNaN(progress) ? 0 : Math.max(0, progress);

  // Whether the daily goal is completed
  if (body.completed !== undefined) {
    sanitized.completed = body.completed === true || body.completed === 'true' || body.completed === 1 ? 1 : 0;
  } else {
    // Auto-determine completion based on whether progress was provided
    sanitized.completed = body.progress !== undefined ? 1 : 0;
  }

  // Date for this progress record (defaults to today)
  var date = sanitizeString(body.date, 20);
  if (date) {
    if (!DATE_REGEX.test(date)) {
      errors.push('日期格式不正确（应为 YYYY-MM-DD）');
    } else {
      // Check date is not in the future (more than 1 day ahead to account for timezone)
      var dateParsed = new Date(date + 'T23:59:59');
      var tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      if (dateParsed > tomorrow) {
        errors.push('不能记录未来日期的进度');
      }
    }
  }
  sanitized.date = date || new Date().toISOString().split('T')[0];

  // Optional notes about today's study
  sanitized.notes = sanitizeString(body.notes || body.comment, 500);

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate plan list query parameters.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validatePlanListQuery(query) {
  var errors = [];
  var sanitized = {};

  // Filter by status
  var status = sanitizeString(query.status, 20).toLowerCase();
  if (status && VALID_PLAN_STATUSES.indexOf(status) === -1) {
    errors.push('无效的状态筛选: ' + status);
  }
  sanitized.status = status;

  // Filter by type
  var type = sanitizeString(query.type || query.planType || query.plan_type, 20).toLowerCase();
  if (type && VALID_PLAN_TYPES.indexOf(type) === -1) {
    errors.push('无效的类型筛选: ' + type);
  }
  sanitized.type = type;

  // Pagination
  var page = parseInt(query.page, 10);
  var limit = parseInt(query.limit, 10);

  sanitized.page = (!isNaN(page) && page >= 1) ? page : 1;
  if (query.limit !== undefined) {
    if (isNaN(limit) || limit < 1 || limit > 50) {
      errors.push('每页数量必须在 1-50 之间');
    }
  }
  sanitized.limit = (!isNaN(limit) && limit >= 1 && limit <= 50) ? limit : 20;
  sanitized.offset = (sanitized.page - 1) * sanitized.limit;

  // Sort field
  var sortBy = sanitizeString(query.sortBy || query.sort_by || query.sort, 20).toLowerCase();
  var validSorts = ['created_at', 'end_date', 'name', 'progress_percent', 'target_value'];
  if (sortBy && validSorts.indexOf(sortBy) === -1) {
    errors.push('无效的排序字段，可选值: ' + validSorts.join(', '));
  }
  sanitized.sortBy = sortBy || 'created_at';

  // Sort order
  sanitized.sortOrder = query.sortOrder === 'asc' ? 'ASC' : 'DESC';

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate goal setting / preference update.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateGoalSetting(body) {
  var errors = [];
  var sanitized = {};
  var hasUpdate = false;

  // Daily XP goal
  if (body.dailyXpGoal || body.daily_xp_goal || body.dailyGoal || body.daily_goal) {
    hasUpdate = true;
    var dailyXpGoal = parseInt(
      body.dailyXpGoal || body.daily_xp_goal || body.dailyGoal || body.daily_goal,
      10
    );
    if (isNaN(dailyXpGoal) || dailyXpGoal < 10 || dailyXpGoal > 2000) {
      errors.push('每日经验值目标必须在 10-2000 之间');
    }
    sanitized.dailyXpGoal = dailyXpGoal;
  }

  // Daily word goal
  if (body.dailyWordGoal || body.daily_word_goal) {
    hasUpdate = true;
    var dailyWordGoal = parseInt(body.dailyWordGoal || body.daily_word_goal, 10);
    if (isNaN(dailyWordGoal) || dailyWordGoal < 1 || dailyWordGoal > 500) {
      errors.push('每日单词目标必须在 1-500 之间');
    }
    sanitized.dailyWordGoal = dailyWordGoal;
  }

  // Daily study time goal (minutes)
  if (body.dailyTimeGoal || body.daily_time_goal || body.studyMinutesGoal) {
    hasUpdate = true;
    var dailyTimeGoal = parseInt(
      body.dailyTimeGoal || body.daily_time_goal || body.studyMinutesGoal,
      10
    );
    if (isNaN(dailyTimeGoal) || dailyTimeGoal < 5 || dailyTimeGoal > 480) {
      errors.push('每日学习时长目标必须在 5-480 分钟之间');
    }
    sanitized.dailyTimeGoal = dailyTimeGoal;
  }

  // Weekly question goal
  if (body.weeklyQuestionGoal || body.weekly_question_goal) {
    hasUpdate = true;
    var weeklyQuestionGoal = parseInt(body.weeklyQuestionGoal || body.weekly_question_goal, 10);
    if (isNaN(weeklyQuestionGoal) || weeklyQuestionGoal < 7 || weeklyQuestionGoal > 2000) {
      errors.push('每周题目目标必须在 7-2000 之间');
    }
    sanitized.weeklyQuestionGoal = weeklyQuestionGoal;
  }

  // Monthly XP goal
  if (body.monthlyXpGoal || body.monthly_xp_goal) {
    hasUpdate = true;
    var monthlyXpGoal = parseInt(body.monthlyXpGoal || body.monthly_xp_goal, 10);
    if (isNaN(monthlyXpGoal) || monthlyXpGoal < 100 || monthlyXpGoal > 50000) {
      errors.push('每月经验值目标必须在 100-50000 之间');
    }
    sanitized.monthlyXpGoal = monthlyXpGoal;
  }

  // Streak goal (consecutive days)
  if (body.streakGoal || body.streak_goal) {
    hasUpdate = true;
    var streakGoal = parseInt(body.streakGoal || body.streak_goal, 10);
    if (isNaN(streakGoal) || streakGoal < 1 || streakGoal > 365) {
      errors.push('连续打卡目标必须在 1-365 天之间');
    }
    sanitized.streakGoal = streakGoal;
  }

  // Reminder time
  if (body.reminderTime || body.reminder_time) {
    hasUpdate = true;
    var reminderTime = sanitizeString(body.reminderTime || body.reminder_time, 5);
    if (!reminderTime || !/^\d{1,2}:\d{2}$/.test(reminderTime)) {
      errors.push('提醒时间格式不正确（应为 HH:MM）');
    }
    sanitized.reminderTime = reminderTime;
  }

  // Preferred study level focus
  if (body.focusLevel || body.focus_level) {
    hasUpdate = true;
    var focusLevel = sanitizeString(body.focusLevel || body.focus_level, 10).toUpperCase();
    if (focusLevel && ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(focusLevel) === -1) {
      errors.push('无效的专注等级');
    }
    sanitized.focusLevel = focusLevel;
  }

  if (!hasUpdate) {
    errors.push('没有提供需要更新的目标设置');
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate plan ID from route parameters.
 *
 * @param {string|number} id - Plan ID from route params
 * @returns {{ isValid: boolean, errors: string[], sanitized: { planId: number } }}
 */
function validatePlanId(id) {
  var errors = [];

  var planId = parseInt(id, 10);
  if (!planId || isNaN(planId) || planId < 1) {
    errors.push('无效的计划 ID');
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: { planId: planId }
  };
}

// ---------------------------------------------------------------------------
// Express middleware wrappers
// ---------------------------------------------------------------------------

function validatePlanCreationMiddleware(req, res, next) {
  var result = validatePlanCreation(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validatePlanUpdateMiddleware(req, res, next) {
  var result = validatePlanUpdate(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateProgressRecordMiddleware(req, res, next) {
  var result = validateProgressRecord(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validatePlanListQueryMiddleware(req, res, next) {
  var result = validatePlanListQuery(req.query);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.query = Object.assign({}, req.query, result.sanitized);
  next();
}

function validateGoalSettingMiddleware(req, res, next) {
  var result = validateGoalSetting(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

module.exports = {
  validatePlanCreation: validatePlanCreation,
  validatePlanUpdate: validatePlanUpdate,
  validateProgressRecord: validateProgressRecord,
  validatePlanListQuery: validatePlanListQuery,
  validateGoalSetting: validateGoalSetting,
  validatePlanId: validatePlanId,
  sanitizeString: sanitizeString,
  // Constants
  VALID_PLAN_TYPES: VALID_PLAN_TYPES,
  VALID_TARGET_METRICS: VALID_TARGET_METRICS,
  VALID_PLAN_STATUSES: VALID_PLAN_STATUSES,
  // Middleware wrappers
  validatePlanCreationMiddleware: validatePlanCreationMiddleware,
  validatePlanUpdateMiddleware: validatePlanUpdateMiddleware,
  validateProgressRecordMiddleware: validateProgressRecordMiddleware,
  validatePlanListQueryMiddleware: validatePlanListQueryMiddleware,
  validateGoalSettingMiddleware: validateGoalSettingMiddleware
};
