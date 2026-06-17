/**
 * Admin Validator
 *
 * Validates administrative actions including user management, content management,
 * system configuration, and bulk operations. All admin validators include
 * role verification considerations and strict input validation.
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

// Valid user roles that can be assigned
var VALID_ROLES = ['user', 'moderator', 'admin'];

// Valid account statuses
var VALID_ACCOUNT_STATUSES = ['active', 'suspended', 'banned'];

// Valid content statuses for moderation
var VALID_CONTENT_STATUSES = ['pending', 'approved', 'rejected', 'flagged'];

// Valid ban duration options
var BAN_DURATIONS = ['1h', '24h', '7d', '30d', 'permanent'];

// Valid sort fields for admin listing endpoints
var ADMIN_SORT_FIELDS = [
  'id', 'username', 'created_at', 'last_login_at',
  'xp', 'level', 'status', 'role'
];

// Valid action types for admin audit log
var VALID_ADMIN_ACTIONS = [
  'user_ban', 'user_unban', 'user_suspend', 'user_role_change',
  'content_delete', 'content_approve', 'content_reject',
  'system_config_update', 'bulk_operation'
];

/**
 * Validate user management action (ban, unban, suspend, role change).
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateUserManagementAction(body) {
  var errors = [];
  var sanitized = {};

  // Target user ID
  var targetUserId = parseInt(body.userId || body.user_id || body.targetUserId || body.target_user_id, 10);
  if (!targetUserId || isNaN(targetUserId) || targetUserId < 1) {
    errors.push('请提供有效的目标用户 ID');
  }
  sanitized.targetUserId = targetUserId;

  // Action type
  var action = sanitizeString(body.action, 30).toLowerCase();
  var validActions = ['ban', 'unban', 'suspend', 'unsuspend', 'change_role', 'delete', 'warn'];
  if (!action) {
    errors.push('请指定操作类型');
  } else if (validActions.indexOf(action) === -1) {
    errors.push('无效的操作类型，可选值: ' + validActions.join(', '));
  }
  sanitized.action = action;

  // Reason (required for punitive actions)
  var reason = sanitizeString(body.reason, 1000);
  if (['ban', 'suspend', 'warn'].indexOf(action) !== -1) {
    if (!reason || reason.length < 5) {
      errors.push('请填写操作原因（至少 5 个字符）');
    }
  }
  sanitized.reason = reason;

  // Duration (for bans and suspensions)
  if ((action === 'ban' || action === 'suspend') && body.duration !== undefined) {
    var duration = sanitizeString(String(body.duration), 20).toLowerCase();
    if (BAN_DURATIONS.indexOf(duration) === -1) {
      errors.push('无效的时长，可选值: ' + BAN_DURATIONS.join(', '));
    }
    sanitized.duration = duration;
  }

  // New role (for role change)
  if (action === 'change_role') {
    var newRole = sanitizeString(body.newRole || body.new_role || body.role, 20).toLowerCase();
    if (!newRole) {
      errors.push('请指定新角色');
    } else if (VALID_ROLES.indexOf(newRole) === -1) {
      errors.push('无效的角色，可选值: ' + VALID_ROLES.join(', '));
    }
    sanitized.newRole = newRole;
  }

  // Admin notes (optional)
  sanitized.adminNotes = sanitizeString(body.adminNotes || body.admin_notes || body.notes, 2000);

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate user list query with admin filters.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateUserListQuery(query) {
  var errors = [];
  var sanitized = {};

  // Pagination
  var page = parseInt(query.page, 10);
  var limit = parseInt(query.limit, 10);

  sanitized.page = (!isNaN(page) && page >= 1) ? page : 1;
  if (query.limit !== undefined) {
    if (isNaN(limit) || limit < 1 || limit > 100) {
      errors.push('每页数量必须在 1-100 之间');
    }
  }
  sanitized.limit = (!isNaN(limit) && limit >= 1 && limit <= 100) ? limit : 20;
  sanitized.offset = (sanitized.page - 1) * sanitized.limit;

  // Search keyword
  sanitized.search = sanitizeString(query.search || query.q || query.keyword, 100);

  // Filter by role
  var role = sanitizeString(query.role, 20).toLowerCase();
  if (role && VALID_ROLES.indexOf(role) === -1) {
    errors.push('无效的角色筛选: ' + role);
  }
  sanitized.role = role;

  // Filter by status
  var status = sanitizeString(query.status, 20).toLowerCase();
  if (status && VALID_ACCOUNT_STATUSES.indexOf(status) === -1) {
    errors.push('无效的状态筛选: ' + status);
  }
  sanitized.status = status;

  // Sort field
  var sortBy = sanitizeString(query.sortBy || query.sort_by || query.sort, 30).toLowerCase();
  if (sortBy && ADMIN_SORT_FIELDS.indexOf(sortBy) === -1) {
    errors.push('无效的排序字段，可选值: ' + ADMIN_SORT_FIELDS.join(', '));
  }
  sanitized.sortBy = sortBy || 'created_at';

  // Sort order
  sanitized.sortOrder = query.sortOrder === 'asc' ? 'ASC' : 'DESC';

  // Date range filters
  if (query.dateFrom || query.date_from) {
    var dateFrom = sanitizeString(query.dateFrom || query.date_from, 20);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
      errors.push('起始日期格式应为 YYYY-MM-DD');
    }
    sanitized.dateFrom = dateFrom;
  }

  if (query.dateTo || query.date_to) {
    var dateTo = sanitizeString(query.dateTo || query.date_to, 20);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
      errors.push('结束日期格式应为 YYYY-MM-DD');
    }
    sanitized.dateTo = dateTo;
  }

  // XP range filter
  if (query.minXp !== undefined) {
    var minXp = parseInt(query.minXp, 10);
    if (isNaN(minXp) || minXp < 0) {
      errors.push('最小经验值必须是非负整数');
    }
    sanitized.minXp = minXp;
  }

  if (query.maxXp !== undefined) {
    var maxXp = parseInt(query.maxXp, 10);
    if (isNaN(maxXp) || maxXp < 0) {
      errors.push('最大经验值必须是非负整数');
    }
    sanitized.maxXp = maxXp;
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate content moderation action.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateContentModeration(body) {
  var errors = [];
  var sanitized = {};

  // Content ID
  var contentId = parseInt(body.contentId || body.content_id || body.id, 10);
  if (!contentId || isNaN(contentId) || contentId < 1) {
    errors.push('请提供有效的内容 ID');
  }
  sanitized.contentId = contentId;

  // Content type
  var contentType = sanitizeString(body.contentType || body.content_type || body.type, 30).toLowerCase();
  var validTypes = ['post', 'comment', 'essay', 'message', 'vocabulary_word', 'question'];
  if (!contentType) {
    errors.push('请指定内容类型');
  } else if (validTypes.indexOf(contentType) === -1) {
    errors.push('无效的内容类型，可选值: ' + validTypes.join(', '));
  }
  sanitized.contentType = contentType;

  // Moderation action
  var modAction = sanitizeString(body.action, 20).toLowerCase();
  if (!modAction) {
    errors.push('请指定审核操作');
  } else if (['approve', 'reject', 'delete', 'flag', 'unflag'].indexOf(modAction) === -1) {
    errors.push('无效的审核操作，可选值: approve, reject, delete, flag, unflag');
  }
  sanitized.action = modAction;

  // Reason (required for reject/delete/flag)
  if (['reject', 'delete', 'flag'].indexOf(modAction) !== -1) {
    var reason = sanitizeString(body.reason, 1000);
    if (!reason || reason.length < 3) {
      errors.push('请填写审核原因（至少 3 个字符）');
    }
    sanitized.reason = reason;
  } else {
    sanitized.reason = sanitizeString(body.reason, 1000);
  }

  // Moderator note
  sanitized.moderatorNote = sanitizeString(body.moderatorNote || body.moderator_note, 2000);

  // Notify user flag
  if (body.notifyUser !== undefined) {
    sanitized.notifyUser = body.notifyUser === true || body.notifyUser === 'true' || body.notifyUser === 1;
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate bulk operation request.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateBulkOperation(body) {
  var errors = [];
  var sanitized = {};

  // Target IDs array
  var ids = body.ids || body.targetIds || body.itemIds;
  if (!Array.isArray(ids)) {
    errors.push('ids 必须是数组');
  } else if (ids.length === 0) {
    errors.push('目标 ID 列表不能为空');
  } else if (ids.length > 500) {
    errors.push('单次批量操作最多处理 500 条记录');
  } else {
    var parsedIds = [];
    for (var i = 0; i < Math.min(ids.length, 500); i++) {
      var id = parseInt(ids[i], 10);
      if (!isNaN(id) && id > 0) {
        parsedIds.push(id);
      }
    }
    if (parsedIds.length === 0) {
      errors.push('没有有效的目标 ID');
    }
    sanitized.ids = parsedIds;
  }

  // Operation type
  var operation = sanitizeString(body.operation || body.action, 30).toLowerCase();
  var validOps = ['delete', 'approve', 'reject', 'ban', 'unban', 'export', 'archive'];
  if (!operation) {
    errors.push('请指定操作类型');
  } else if (validOps.indexOf(operation) === -1) {
    errors.push('无效的操作类型，可选值: ' + validOps.join(', '));
  }
  sanitized.operation = operation;

  // Target entity type
  var entityType = sanitizeString(body.entityType || body.entity_type || body.type, 30).toLowerCase();
  if (!entityType) {
    errors.push('请指定目标实体类型（如 users, posts, comments）');
  }
  sanitized.entityType = entityType;

  // Reason for destructive operations
  if (['delete', 'reject', 'ban'].indexOf(operation) !== -1) {
    var reason = sanitizeString(body.reason, 2000);
    if (!reason || reason.length < 5) {
      errors.push('请填写操作原因（至少 5 个字符）');
    }
    sanitized.reason = reason;
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate system configuration update.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateSystemConfigUpdate(body) {
  var errors = [];
  var sanitized = {};

  // Config key
  var configKey = sanitizeString(body.key || body.configKey || body.name, 100);
  if (!configKey || configKey.length === 0) {
    errors.push('配置项名称不能为空');
  } else if (configKey.length > 100) {
    errors.push('配置项名称过长');
  } else if (!/^[a-zA-Z][a-zA-Z0-9_.]*$/.test(configKey)) {
    errors.push('配置项名称格式不正确（只能包含字母、数字、下划线和点号）');
  }
  sanitized.key = configKey;

  // Config value
  if (body.value === undefined && body.val === undefined) {
    errors.push('配置项值不能为空');
  }
  sanitized.value = body.value !== undefined ? body.value : body.val;

  // Value type validation based on expected type
  var expectedType = sanitizeString(body.type || body.valueType, 20).toLowerCase();
  if (expectedType) {
    switch (expectedType) {
      case 'number':
        if (typeof sanitized.value !== 'number' && isNaN(parseFloat(sanitized.value))) {
          errors.push('配置值必须是数字类型');
        }
        break;
      case 'boolean':
        if (typeof sanitized.value !== 'boolean' && sanitized.value !== 'true' && sanitized.value !== 'false') {
          errors.push('配置值必须是布尔类型');
        }
        break;
      case 'json':
        try {
          JSON.stringify(sanitized.value);
          if (typeof sanitized.value === 'string') {
            JSON.parse(sanitized.value);
          }
        } catch (e) {
          errors.push('配置值不是有效的 JSON 格式');
        }
        break;
      default:
        // string or any - accept as-is
        break;
    }
  }
  sanitized.type = expectedType || 'string';

  // Description (optional)
  sanitized.description = sanitizeString(body.description || body.desc, 500);

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate admin statistics/reporting query parameters.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateStatsQuery(query) {
  var errors = [];
  var sanitized = {};

  // Report type
  var reportType = sanitizeString(query.type || query.reportType, 30).toLowerCase();
  var validTypes = [
    'users', 'activity', 'content', 'revenue', 'errors',
    'performance', 'growth', 'retention', 'engagement'
  ];
  if (reportType && validTypes.indexOf(reportType) === -1) {
    errors.push('无效的报告类型，可选值: ' + validTypes.join(', '));
  }
  sanitized.reportType = reportType || 'activity';

  // Date range
  var period = sanitizeString(query.period, 20).toLowerCase();
  var validPeriods = ['today', 'week', 'month', 'quarter', 'year', 'custom'];
  if (period && validPeriods.indexOf(period) === -1) {
    errors.push('无效的时间范围，可选值: ' + validPeriods.join(', '));
  }
  sanitized.period = period || 'month';

  if (period === 'custom' || query.startDate) {
    var startDate = sanitizeString(query.startDate || query.start_date || query.from, 20);
    var endDate = sanitizeString(query.endDate || query.end_date || query.to, 20);
    if (startDate && !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      errors.push('起始日期格式应为 YYYY-MM-DD');
    }
    if (endDate && !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      errors.push('结束日期格式应为 YYYY-MM-DD');
    }
    sanitized.startDate = startDate;
    sanitized.endDate = endDate;
  }

  // Group by dimension
  var groupBy = sanitizeString(query.groupBy || query.group_by, 20).toLowerCase();
  var validGroupBy = ['day', 'week', 'month', 'level', 'category', 'type', 'none'];
  if (groupBy && validGroupBy.indexOf(groupBy) === -1) {
    errors.push('无效的分组维度，可选值: ' + validGroupBy.join(', '));
  }
  sanitized.groupBy = groupBy || 'day';

  // Format
  var format = sanitizeString(query.format, 10).toLowerCase();
  if (format && ['json', 'csv'].indexOf(format) === -1) {
    errors.push('无效的导出格式，可选值: json, csv');
  }
  sanitized.format = format || 'json';

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

// ---------------------------------------------------------------------------
// Express middleware wrappers
// ---------------------------------------------------------------------------

function validateUserManagementMiddleware(req, res, next) {
  var result = validateUserManagementAction(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateUserListQueryMiddleware(req, res, next) {
  var result = validateUserListQuery(req.query);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.query = Object.assign({}, req.query, result.sanitized);
  next();
}

function validateContentModerationMiddleware(req, res, next) {
  var result = validateContentModeration(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateBulkOperationMiddleware(req, res, next) {
  var result = validateBulkOperation(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateSystemConfigMiddleware(req, res, next) {
  var result = validateSystemConfigUpdate(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

module.exports = {
  validateUserManagementAction: validateUserManagementAction,
  validateUserListQuery: validateUserListQuery,
  validateContentModeration: validateContentModeration,
  validateBulkOperation: validateBulkOperation,
  validateSystemConfigUpdate: validateSystemConfigUpdate,
  validateStatsQuery: validateStatsQuery,
  sanitizeString: sanitizeString,
  // Constants
  VALID_ROLES: VALID_ROLES,
  VALID_ACCOUNT_STATUSES: VALID_ACCOUNT_STATUSES,
  VALID_CONTENT_STATUSES: VALID_CONTENT_STATUSES,
  BAN_DURATIONS: BAN_DURATIONS,
  // Middleware wrappers
  validateUserManagementMiddleware: validateUserManagementMiddleware,
  validateUserListQueryMiddleware: validateUserListQueryMiddleware,
  validateContentModerationMiddleware: validateContentModerationMiddleware,
  validateBulkOperationMiddleware: validateBulkOperationMiddleware,
  validateSystemConfigMiddleware: validateSystemConfigMiddleware
};
