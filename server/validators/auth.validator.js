/**
 * Authentication Validator
 *
 * Validates registration, login, password change, and profile update inputs.
 * Returns { isValid, errors, sanitized } objects for use with the validate middleware pattern.
 */

var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var usernameRegex = /^[a-zA-Z0-9_\u4e00-\u9fa5]+$/;
var tagRegex = /<[^>]*>/g;

/**
 * Sanitize a string value: trim whitespace and strip HTML tags.
 *
 * @param {*} value - Raw input value
 * @param {number} [maxLength] - Maximum allowed length after sanitization
 * @returns {string} Sanitized string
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
 * Validate user registration data.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateRegistration(body) {
  var errors = [];
  var sanitized = {};

  // Username validation
  var username = sanitizeString(body.username, 20);
  if (!username) {
    errors.push('用户名不能为空');
  } else if (username.length < 3) {
    errors.push('用户名至少需要 3 个字符');
  } else if (username.length > 20) {
    errors.push('用户名不能超过 20 个字符');
  } else if (!usernameRegex.test(username)) {
    errors.push('用户名只能包含字母、数字、下划线或中文');
  }
  sanitized.username = username;

  // Email validation (optional during registration based on route)
  var email = sanitizeString(body.email, 255);
  if (email && !emailRegex.test(email)) {
    errors.push('邮箱格式不正确');
  }
  sanitized.email = email || null;

  // Password validation
  var password = body.password;
  if (!password) {
    errors.push('密码不能为空');
  } else if (typeof password !== 'string') {
    errors.push('密码必须是字符串');
  } else if (password.length < 6) {
    errors.push('密码至少需要 6 个字符');
  } else if (password.length > 128) {
    errors.push('密码不能超过 128 个字符');
  } else {
    // Password strength checks
    var strengthIssues = [];
    if (!/[a-z]/.test(password)) strengthIssues.push('小写字母');
    if (!/[A-Z]/.test(password)) strengthIssues.push('大写字母');
    if (!/[0-9]/.test(password)) strengthIssues.push('数字');

    // Store strength info for optional enforcement
    sanitized.passwordStrength = {
      score: strengthIssues.length === 0 ? 'strong' : strengthIssues.length <= 1 ? 'medium' : 'weak',
      missing: strengthIssues,
      isAcceptable: password.length >= 6 // Minimum bar for acceptance
    };
  }
  sanitized.password = password;

  // Nickname (optional)
  var nickname = body.nickname !== undefined ? sanitizeString(body.nickname, 30) : undefined;
  if (nickname !== undefined && nickname.length > 30) {
    errors.push('昵称不能超过 30 个字符');
  }
  sanitized.nickname = nickname;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate login credentials.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateLogin(body) {
  var errors = [];
  var sanitized = {};

  var username = sanitizeString(body.username, 50);
  if (!username) {
    errors.push('请输入用户名');
  }
  sanitized.username = username;

  var password = body.password;
  if (!password) {
    errors.push('请输入密码');
  } else if (typeof password !== 'string') {
    errors.push('密码格式不正确');
  }
  sanitized.password = password;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate password change request.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validatePasswordChange(body) {
  var errors = [];
  var sanitized = {};

  var oldPassword = body.oldPassword;
  if (!oldPassword) {
    errors.push('请输入旧密码');
  } else if (typeof oldPassword !== 'string') {
    errors.push('旧密码格式不正确');
  }
  sanitized.oldPassword = oldPassword;

  var newPassword = body.newPassword;
  if (!newPassword) {
    errors.push('请输入新密码');
  } else if (typeof newPassword !== 'string') {
    errors.push('新密码格式不正确');
  } else if (newPassword.length < 6) {
    errors.push('新密码至少需要 6 个字符');
  } else if (newPassword.length > 128) {
    errors.push('新密码不能超过 128 个字符');
  } else if (oldPassword && newPassword === oldPassword) {
    errors.push('新密码不能与旧密码相同');
  }
  sanitized.newPassword = newPassword;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate profile update data.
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
  if (body.avatarEmoji !== undefined) {
    hasUpdate = true;
    var avatarEmoji = sanitizeString(body.avatarEmoji, 10);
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

  // Profile visibility
  if (body.profilePublic !== undefined) {
    hasUpdate = true;
    sanitized.profilePublic = body.profilePublic === true || body.profilePublic === 'true' || body.profilePublic === 1 ? 1 : 0;
  }

  // Anonymous leaderboard
  if (body.anonymousLeaderboard !== undefined) {
    hasUpdate = true;
    sanitized.anonymousLeaderboard = body.anonymousLeaderboard === true || body.anonymousLeaderboard === 'true' || body.anonymousLeaderboard === 1 ? 1 : 0;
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
 * Validate account deletion request.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateAccountDeletion(body) {
  var errors = [];
  var sanitized = {};

  var password = body.password;
  if (!password) {
    errors.push('请输入密码以确认删除账户');
  } else if (typeof password !== 'string') {
    errors.push('密码格式不正确');
  }
  sanitized.password = password;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Express middleware wrapper for registration validation.
 * Usage: router.post('/register', validateRegistrationMiddleware, handler)
 */
function validateRegistrationMiddleware(req, res, next) {
  var result = validateRegistration(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

/**
 * Express middleware wrapper for login validation.
 */
function validateLoginMiddleware(req, res, next) {
  var result = validateLogin(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

/**
 * Express middleware wrapper for password change validation.
 */
function validatePasswordChangeMiddleware(req, res, next) {
  var result = validatePasswordChange(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

/**
 * Express middleware wrapper for profile update validation.
 */
function validateProfileUpdateMiddleware(req, res, next) {
  var result = validateProfileUpdate(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

module.exports = {
  validateRegistration: validateRegistration,
  validateLogin: validateLogin,
  validatePasswordChange: validatePasswordChange,
  validateProfileUpdate: validateProfileUpdate,
  validateAccountDeletion: validateAccountDeletion,
  sanitizeString: sanitizeString,
  // Middleware wrappers
  validateRegistrationMiddleware: validateRegistrationMiddleware,
  validateLoginMiddleware: validateLoginMiddleware,
  validatePasswordChangeMiddleware: validatePasswordChangeMiddleware,
  validateProfileUpdateMiddleware: validateProfileUpdateMiddleware
};
