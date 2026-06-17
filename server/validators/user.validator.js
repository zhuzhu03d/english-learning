/**
 * User Validator
 *
 * Validates user profile updates, email changes, preference settings,
 * password reset requests, and account-related operations.
 */

var tagRegex = /<[^>]*>/g;
var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var usernameRegex = /^[a-zA-Z0-9_\u4e00-\u9fa5]+$/;

// Valid speech accent options
var VALID_SPEECH_ACCENTS = ['en-US', 'en-GB', 'en-AU', 'en-IN'];

// Valid learning goal types
var VALID_GOAL_TYPES = ['xp', 'words', 'questions', 'minutes', 'streak', 'grammar_correct', 'new_words'];

// Valid plan types for study plans
var VALID_PLAN_TYPES = ['daily', 'weekly', 'monthly', 'streak', 'custom'];

// Valid target metrics
var VALID_TARGET_METRICS = [
  'minutes', 'questions', 'xp', 'words', 'grammar_correct',
  'new_words', 'days', 'essays'
];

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

/**
 * Validate full profile update request.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateProfileUpdate(body) {
  var errors = [];
  var sanitized = {};
  var hasUpdate = false;

  // Nickname
  if (body.nickname !== undefined) {
    hasUpdate = true;
    var nickname = sanitizeString(body.nickname, 30);
    if (nickname.length > 30) {
      errors.push('昵称不能超过 30 个字符');
    }
    sanitized.nickname = nickname || null;
  }

  // Avatar emoji
  if (body.avatarEmoji !== undefined || body.avatar_emoji !== undefined) {
    hasUpdate = true;
    var avatarEmoji = sanitizeString(body.avatarEmoji || body.avatar_emoji, 10);
    if (avatarEmoji.length > 10) {
      errors.push('头像表情不能超过 10 个字符');
    }
    sanitized.avatarEmoji = avatarEmoji || null;
  }

  // Bio / self-introduction
  if (body.bio !== undefined) {
    hasUpdate = true;
    var bio = sanitizeString(body.bio, 500);
    if (bio.length > 500) {
      errors.push('个人简介不能超过 500 个字符');
    }
    sanitized.bio = bio || null;
  }

  // Profile visibility setting
  if (body.profilePublic !== undefined || body.profile_public !== undefined) {
    hasUpdate = true;
    var val = body.profilePublic !== undefined ? body.profilePublic : body.profile_public;
    sanitized.profilePublic = val === true || val === 'true' || val === 1 ? 1 : 0;
  }

  // Anonymous leaderboard preference
  if (body.anonymousLeaderboard !== undefined || body.anonymous_leaderboard !== undefined) {
    hasUpdate = true;
    var anonVal = body.anonymousLeaderboard !== undefined ? body.anonymousLeaderboard : body.anonymous_leaderboard;
    sanitized.anonymousLeaderboard = anonVal === true || anonVal === 'true' || anonVal === 1 ? 1 : 0;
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
 * Validate email change request.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateEmailChange(body) {
  var errors = [];
  var sanitized = {};

  var newEmail = sanitizeString(body.newEmail || body.new_email || body.email, 255);
  if (!newEmail) {
    errors.push('请输入新邮箱地址');
  } else if (!emailRegex.test(newEmail)) {
    errors.push('邮箱格式不正确');
  } else if (newEmail.length > 255) {
    errors.push('邮箱地址过长');
  }
  sanitized.newEmail = newEmail.toLowerCase();

  // Current password for verification
  var password = body.password || body.currentPassword || body.current_password;
  if (!password) {
    errors.push('请输入当前密码以验证身份');
  }
  sanitized.password = password;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate username change request.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateUsernameChange(body) {
  var errors = [];
  var sanitized = {};

  var newUsername = sanitizeString(body.newUsername || body.new_username || body.username, 20);
  if (!newUsername) {
    errors.push('请输入新用户名');
  } else if (newUsername.length < 3) {
    errors.push('用户名至少需要 3 个字符');
  } else if (newUsername.length > 20) {
    errors.push('用户名不能超过 20 个字符');
  } else if (!usernameRegex.test(newUsername)) {
    errors.push('用户名只能包含字母、数字、下划线或中文');
  }
  sanitized.newUsername = newUsername;

  var password = body.password;
  if (!password) {
    errors.push('请输入密码以确认更改');
  }
  sanitized.password = password;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate user preferences/settings update.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validatePreferencesUpdate(body) {
  var errors = [];
  var sanitized = {};
  var hasUpdate = false;

  // Dark mode toggle
  if (body.darkMode !== undefined || body.dark_mode !== undefined) {
    hasUpdate = true;
    var dm = body.darkMode !== undefined ? body.darkMode : body.dark_mode;
    sanitized.darkMode = dm === true || dm === 'true' || dm === 1 ? 1 : 0;
  }

  // Animation enabled
  if (body.animationEnabled !== undefined || body.animation_enabled !== undefined) {
    hasUpdate = true;
    var anim = body.animationEnabled !== undefined ? body.animationEnabled : body.animation_enabled;
    sanitized.animationEnabled = anim === true || anim === 'true' || anim === 1 ? 1 : 0;
  }

  // Speech rate (text-to-speech speed)
  if (body.speechRate !== undefined || body.speech_rate !== undefined) {
    hasUpdate = true;
    var rate = parseFloat(body.speechRate !== undefined ? body.speechRate : body.speech_rate);
    if (isNaN(rate) || rate < 0.5 || rate > 2.0) {
      errors.push('语音速率必须在 0.5-2.0 之间');
    }
    sanitized.speechRate = isNaN(rate) ? 1.0 : Math.max(0.5, Math.min(2.0, rate));
  }

  // Speech accent
  if (body.speechAccent !== undefined || body.speech_accent !== undefined) {
    hasUpdate = true;
    var accent = sanitizeString(
      body.speechAccent !== undefined ? body.speechAccent : body.speech_accent,
      10
    );
    if (accent && VALID_SPEECH_ACCENTS.indexOf(accent) === -1) {
      errors.push('无效的语音口音，可选值: ' + VALID_SPEECH_ACCENTS.join(', '));
    }
    sanitized.speechAccent = accent || 'en-US';
  }

  // Daily XP goal
  if (body.dailyGoal !== undefined || body.daily_goal !== undefined) {
    hasUpdate = true;
    var dg = parseInt(body.dailyGoal !== undefined ? body.dailyGoal : body.daily_goal, 10);
    if (isNaN(dg) || dg < 10 || dg > 1000) {
      errors.push('每日目标经验值必须在 10-1000 之间');
    }
    sanitized.dailyGoal = isNaN(dg) ? 50 : Math.max(10, Math.min(1000, dg));
  }

  // Daily word goal
  if (body.dailyWordGoal !== undefined || body.daily_word_goal !== undefined) {
    hasUpdate = true;
    var dwg = parseInt(body.dailyWordGoal !== undefined ? body.dailyWordGoal : body.daily_word_goal, 10);
    if (isNaN(dwg) || dwg < 1 || dwg > 200) {
      errors.push('每日单词目标必须在 1-200 之间');
    }
    sanitized.dailyWordGoal = isNaN(dwg) ? 10 : Math.max(1, Math.min(200, dwg));
  }

  // Notification preferences
  if (body.notifications !== undefined) {
    hasUpdate = true;
    if (typeof body.notifications === 'object' && body.notifications !== null) {
      sanitized.notifications = {
        email: !!body.notifications.email,
        push: !!body.notifications.push,
        studyReminder: !!body.notifications.studyReminder !== false,
        achievementAlert: !!body.notifications.achievementAlert !== false
      };
    } else {
      sanitized.notifications = {};
    }
  }

  // Test level preference
  if (body.testLevel !== undefined || body.test_level !== undefined) {
    hasUpdate = true;
    var tl = sanitizeString(body.testLevel !== undefined ? body.testLevel : body.test_level, 10).toUpperCase();
    if (tl && ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(tl) === -1) {
      errors.push('无效的测试等级');
    }
    sanitized.testLevel = tl || null;
  }

  if (!hasUpdate) {
    errors.push('没有提供需要更新的设置项');
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate password reset request (forgot password flow).
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validatePasswordResetRequest(body) {
  var errors = [];
  var sanitized = {};

  var email = sanitizeString(body.email, 255);
  if (!email) {
    errors.push('请输入注册时使用的邮箱地址');
  } else if (!emailRegex.test(email)) {
    errors.push('邮箱格式不正确');
  }
  sanitized.email = email.toLowerCase();

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate password reset confirmation (new password with token).
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validatePasswordResetConfirm(body) {
  var errors = [];
  var sanitized = {};

  var token = sanitizeString(body.token, 512);
  if (!token) {
    errors.push('请提供重置令牌');
  } else if (token.length < 10) {
    errors.push('重置令牌格式不正确');
  }
  sanitized.token = token;

  var newPassword = body.newPassword || body.new_password || body.password;
  if (!newPassword) {
    errors.push('请输入新密码');
  } else if (typeof newPassword !== 'string') {
    errors.push('密码必须是字符串');
  } else if (newPassword.length < 6) {
    errors.push('新密码至少需要 6 个字符');
  } else if (newPassword.length > 128) {
    errors.push('新密码不能超过 128 个字符');
  }
  sanitized.newPassword = newPassword;

  // Confirm password match
  var confirmPassword = body.confirmPassword || body.confirm_password;
  if (confirmPassword !== undefined && confirmPassword !== newPassword) {
    errors.push('两次输入的密码不一致');
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate user search query parameters.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateUserSearchQuery(query) {
  var errors = [];
  var sanitized = {};

  var q = sanitizeString(query.q || query.query || query.keyword, 100);
  if (!q || q.length < 2) {
    errors.push('搜索关键词至少需要 2 个字符');
  } else if (q.length > 100) {
    errors.push('搜索关键词不能超过 100 个字符');
  }
  sanitized.query = q;

  var page = parseInt(query.page, 10);
  sanitized.page = (!isNaN(page) && page >= 1) ? page : 1;

  var limit = parseInt(query.limit, 10);
  sanitized.limit = (!isNaN(limit) && limit >= 1 && limit <= 50) ? limit : 20;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

// ---------------------------------------------------------------------------
// Express middleware wrappers
// ---------------------------------------------------------------------------

function validateProfileUpdateMiddleware(req, res, next) {
  var result = validateProfileUpdate(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateEmailChangeMiddleware(req, res, next) {
  var result = validateEmailChange(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validatePreferencesUpdateMiddleware(req, res, next) {
  var result = validatePreferencesUpdate(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

module.exports = {
  validateProfileUpdate: validateProfileUpdate,
  validateEmailChange: validateEmailChange,
  validateUsernameChange: validateUsernameChange,
  validatePreferencesUpdate: validatePreferencesUpdate,
  validatePasswordResetRequest: validatePasswordResetRequest,
  validatePasswordResetConfirm: validatePasswordResetConfirm,
  validateUserSearchQuery: validateUserSearchQuery,
  sanitizeString: sanitizeString,
  // Constants
  VALID_SPEECH_ACCENTS: VALID_SPEECH_ACCENTS,
  VALID_GOAL_TYPES: VALID_GOAL_TYPES,
  VALID_PLAN_TYPES: VALID_PLAN_TYPES,
  VALID_TARGET_METRICS: VALID_TARGET_METRICS,
  // Middleware wrappers
  validateProfileUpdateMiddleware: validateProfileUpdateMiddleware,
  validateEmailChangeMiddleware: validateEmailChangeMiddleware,
  validatePreferencesUpdateMiddleware: validatePreferencesUpdateMiddleware
};
