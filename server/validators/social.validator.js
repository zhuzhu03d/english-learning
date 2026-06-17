/**
 * Social Validator
 *
 * Validates social feature inputs: posts, comments, messages, group creation,
 * follow/unfollow operations, and feed queries for the English learning platform.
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

// Valid post types
var VALID_POST_TYPES = ['text', 'achievement', 'question', 'tip', 'share'];

// Valid comment types
var VALID_COMMENT_TYPES = ['comment', 'reply', 'feedback'];

// Valid message types
var VALID_MESSAGE_TYPES = ['text', 'system', 'invitation', 'study_request'];

// Valid group types
var VALID_GROUP_TYPES = ['study_group', 'language_exchange', 'book_club', 'competition', 'general'];

// Valid visibility settings
var VALID_VISIBILITY = ['public', 'friends', 'group', 'private'];

// Valid sort options for feeds and lists
var VALID_SORT_OPTIONS = ['latest', 'popular', 'oldest', 'most_replied', 'most_liked'];

/**
 * Validate post creation data.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validatePostCreation(body) {
  var errors = [];
  var sanitized = {};

  // Post content (required for text posts)
  var content = body.content;
  if (content === undefined || content === null) {
    // Content may be optional for achievement-type posts that auto-generate text
    var type = sanitizeString(body.type, 20).toLowerCase();
    if (type !== 'achievement' && type !== 'share') {
      errors.push('帖子内容不能为空');
    }
    sanitized.content = '';
  } else {
    var cleanContent = sanitizeString(content, 5000);
    if (cleanContent.length === 0 && (body.type === undefined || body.type === 'text' || body.type === 'question')) {
      errors.push('帖子内容不能为空');
    } else if (cleanContent.length > 5000) {
      errors.push('帖子内容不能超过 5000 个字符');
    }
    sanitized.content = cleanContent;
  }

  // Post type
  var type = sanitizeString(body.type, 20).toLowerCase();
  if (!type) {
    type = 'text';
  } else if (VALID_POST_TYPES.indexOf(type) === -1) {
    errors.push('无效的帖子类型，可选值: ' + VALID_POST_TYPES.join(', '));
  }
  sanitized.type = type;

  // Optional images array
  if (body.images !== undefined) {
    if (!Array.isArray(body.images)) {
      errors.push('images 必须是数组');
    } else if (body.images.length > 9) {
      errors.push('单次最多上传 9 张图片');
    } else {
      sanitized.images = body.images.slice(0, 9).map(function(img) {
        return typeof img === 'string' ? sanitizeString(img, 500) : img;
      });
    }
  }

  // Visibility setting
  var visibility = sanitizeString(body.visibility, 20).toLowerCase();
  if (visibility && VALID_VISIBILITY.indexOf(visibility) === -1) {
    errors.push('无效的可见性设置，可选值: ' + VALID_VISIBILITY.join(', '));
  }
  sanitized.visibility = visibility || 'public';

  // Tags (optional)
  if (body.tags !== undefined) {
    if (Array.isArray(body.tags)) {
      if (body.tags.length > 10) {
        errors.push('标签数量不能超过 10 个');
      }
      sanitized.tags = body.tags.slice(0, 10).map(function(tag) {
        return sanitizeString(tag, 30);
      }).filter(function(tag) { return tag.length > 0; });
    } else if (typeof body.tags === 'string') {
      sanitized.tags = body.tags.split(',').map(function(t) {
        return sanitizeString(t, 30);
      }).filter(function(t) { return t.length > 0; }).slice(0, 10);
    }
  }

  // Related topic/category (optional)
  sanitized.topic = sanitizeString(body.topic || body.category, 50);

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate comment creation.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateCommentCreation(body) {
  var errors = [];
  var sanitized = {};

  // Target post ID
  var postId = parseInt(body.postId || body.post_id, 10);
  if (!postId || isNaN(postId) || postId < 1) {
    errors.push('请提供有效的帖子 ID');
  }
  sanitized.postId = postId;

  // Comment content
  var content = body.content;
  if (!content || String(content).trim().length === 0) {
    errors.push('评论内容不能为空');
  } else {
    var cleanContent = sanitizeString(content, 2000);
    if (cleanContent.length > 2000) {
      errors.push('评论内容不能超过 2000 个字符');
    }
    sanitized.content = cleanContent;
  }

  // Parent comment ID (for replies)
  if (body.parentCommentId || body.parent_comment_id) {
    var parentId = parseInt(body.parentCommentId || body.parent_comment_id, 10);
    if (isNaN(parentId) || parentId < 1) {
      errors.push('父评论 ID 无效');
    }
    sanitized.parentCommentId = parentId;
  }

  // Comment type
  var commentType = sanitizeString(body.type, 20).toLowerCase();
  if (commentType && VALID_COMMENT_TYPES.indexOf(commentType) === -1) {
    errors.push('无效的评论类型，可选值: ' + VALID_COMMENT_TYPES.join(', '));
  }
  sanitized.type = commentType || 'comment';

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate private message creation.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateMessageCreation(body) {
  var errors = [];
  var sanitized = {};

  // Recipient user ID
  var recipientId = parseInt(body.recipientId || body.recipient_id || body.toUserId || body.to_user_id, 10);
  if (!recipientId || isNaN(recipientId) || recipientId < 1) {
    errors.push('请提供有效的收件人 ID');
  }
  sanitized.recipientId = recipientId;

  // Message content
  var content = body.content || body.message || body.text;
  if (!content || String(content).trim().length === 0) {
    errors.push('消息内容不能为空');
  } else {
    var cleanContent = sanitizeString(content, 5000);
    if (cleanContent.length > 5000) {
      errors.push('消息内容不能超过 5000 个字符');
    } else if (cleanContent.length < 1) {
      errors.push('消息内容不能为空');
    }
    sanitized.content = cleanContent;
  }

  // Message type
  var msgType = sanitizeString(body.type || body.message_type, 20).toLowerCase();
  if (msgType && VALID_MESSAGE_TYPES.indexOf(msgType) === -1) {
    errors.push('无效的消息类型，可选值: ' + VALID_MESSAGE_TYPES.join(', '));
  }
  sanitized.type = msgType || 'text';

  // Reply to an existing message
  if (body.replyToMessageId || body.reply_to_message_id) {
    var replyToId = parseInt(body.replyToMessageId || body.reply_to_message_id, 10);
    if (isNaN(replyToId) || replyToId < 1) {
      errors.push('回复的消息 ID 无效');
    }
    sanitized.replyToMessageId = replyToId;
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate study group creation.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateGroupCreation(body) {
  var errors = [];
  var sanitized = {};

  // Group name (required)
  var name = sanitizeString(body.name, 100);
  if (!name || name.length === 0) {
    errors.push('群组名称不能为空');
  } else if (name.length < 2) {
    errors.push('群组名称至少需要 2 个字符');
  } else if (name.length > 100) {
    errors.push('群组名称不能超过 100 个字符');
  }
  sanitized.name = name;

  // Group description
  var description = sanitizeString(body.description || body.desc, 1000);
  if (description.length > 1000) {
    errors.push('群组描述不能超过 1000 个字符');
  }
  sanitized.description = description;

  // Group type
  var groupType = sanitizeString(body.groupType || body.group_type || body.type, 30).toLowerCase();
  if (!groupType) {
    groupType = 'study_group';
  } else if (VALID_GROUP_TYPES.indexOf(groupType) === -1) {
    errors.push('无效的群组类型，可选值: ' + VALID_GROUP_TYPES.join(', '));
  }
  sanitized.groupType = groupType;

  // Max members limit
  var maxMembers = parseInt(body.maxMembers || body.max_members, 10);
  if (body.maxMembers !== undefined) {
    if (isNaN(maxMembers) || maxMembers < 2) {
      errors.push('群组成员上限至少为 2 人');
    } else if (maxMembers > 200) {
      errors.push('群组成员上限不能超过 200 人');
    }
  }
  sanitized.maxMembers = (!isNaN(maxMembers) && maxMembers >= 2) ? Math.min(maxMembers, 200) : 50;

  // Visibility
  var visibility = sanitizeString(body.visibility, 20).toLowerCase();
  if (visibility && VALID_VISIBILITY.indexOf(visibility) === -1) {
    errors.push('无效的可见性设置，可选值: ' + VALID_VISIBILITY.join(', '));
  }
  sanitized.visibility = visibility || 'public';

  // Tags/interests
  if (body.tags !== undefined) {
    if (Array.isArray(body.tags)) {
      sanitized.tags = body.tags.slice(0, 10).map(function(t) {
        return sanitizeString(t, 30);
      }).filter(function(t) { return t.length > 0; });
    }
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate follow/unfollow operation parameters.
 *
 * @param {string|number} targetUserId - The target user ID from route params
 * @param {number} currentUserId - The authenticated user's ID
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateFollowOperation(targetUserId, currentUserId) {
  var errors = [];

  var targetId = parseInt(targetUserId, 10);
  if (!targetId || isNaN(targetId) || targetId < 1) {
    errors.push('无效的用户 ID');
  } else if (targetId === currentUserId) {
    errors.push('不能关注自己');
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: { targetUserId: targetId }
  };
}

/**
 * Validate social feed query parameters.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateFeedQuery(query) {
  var errors = [];
  var sanitized = {};

  var page = parseInt(query.page, 10);
  sanitized.page = (!isNaN(page) && page >= 1) ? page : 1;

  var limit = parseInt(query.limit, 10);
  if (query.limit !== undefined) {
    if (isNaN(limit) || limit < 1 || limit > 50) {
      errors.push('每页数量必须在 1-50 之间');
    }
  }
  sanitized.limit = (!isNaN(limit) && limit >= 1 && limit <= 50) ? limit : 20;
  sanitized.offset = (sanitized.page - 1) * sanitized.limit;

  // Filter by post type
  var type = sanitizeString(query.type, 20).toLowerCase();
  if (type && VALID_POST_TYPES.indexOf(type) === -1) {
    errors.push('无效的帖子类型: ' + type);
  }
  sanitized.type = type;

  // Sort order
  var sortBy = sanitizeString(query.sortBy || query.sort_by || query.sort, 20).toLowerCase();
  if (sortBy && VALID_SORT_OPTIONS.indexOf(sortBy) === -1) {
    errors.push('无效的排序方式，可选值: ' + VALID_SORT_OPTIONS.join(', '));
  }
  sanitized.sortBy = sortBy || 'latest';

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate user search in social context.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateSocialUserSearch(query) {
  var errors = [];
  var sanitized = {};

  var q = sanitizeString(query.q || query.query || query.keyword, 100);
  if (!q || q.length < 2) {
    errors.push('搜索关键词至少需要 2 个字符');
  } else if (q.length > 100) {
    errors.push('搜索关键词不能超过 100 个字符');
  }
  sanitized.query = q;

  var limit = parseInt(query.limit, 10);
  sanitized.limit = (!isNaN(limit) && limit >= 1 && limit <= 50) ? limit : 20;

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate notification/mark-as-read request.
 *
 * @param {Object} body - Request body
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateNotificationAction(body) {
  var errors = [];
  var sanitized = {};

  // Notification IDs to mark as read
  if (body.notificationIds !== undefined || body.ids !== undefined) {
    var ids = body.notificationIds || body.ids;
    if (Array.isArray(ids)) {
      if (ids.length === 0) {
        errors.push('通知 ID 列表不能为空');
      } else if (ids.length > 100) {
        errors.push('单次最多操作 100 条通知');
      }
      var parsedIds = [];
      for (var i = 0; i < Math.min(ids.length, 100); i++) {
        var id = parseInt(ids[i], 10);
        if (!isNaN(id) && id > 0) {
          parsedIds.push(id);
        }
      }
      sanitized.notificationIds = parsedIds;
    } else if (typeof ids === 'string' && ids.toLowerCase() === 'all') {
      sanitized.markAll = true;
    } else {
      errors.push('notificationIds 格式不正确');
    }
  }

  // Action type
  var action = sanitizeString(body.action, 20).toLowerCase();
  if (action && ['read', 'unread', 'delete'].indexOf(action) === -1) {
    errors.push('无效的操作类型，可选值: read, unread, delete');
  }
  sanitized.action = action || 'read';

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

// ---------------------------------------------------------------------------
// Express middleware wrappers
// ---------------------------------------------------------------------------

function validatePostCreationMiddleware(req, res, next) {
  var result = validatePostCreation(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateCommentCreationMiddleware(req, res, next) {
  var result = validateCommentCreation(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateMessageCreationMiddleware(req, res, next) {
  var result = validateMessageCreation(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateGroupCreationMiddleware(req, res, next) {
  var result = validateGroupCreation(req.body);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.body = result.sanitized;
  next();
}

function validateFeedQueryMiddleware(req, res, next) {
  var result = validateFeedQuery(req.query);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.query = Object.assign({}, req.query, result.sanitized);
  next();
}

module.exports = {
  validatePostCreation: validatePostCreation,
  validateCommentCreation: validateCommentCreation,
  validateMessageCreation: validateMessageCreation,
  validateGroupCreation: validateGroupCreation,
  validateFollowOperation: validateFollowOperation,
  validateFeedQuery: validateFeedQuery,
  validateSocialUserSearch: validateSocialUserSearch,
  validateNotificationAction: validateNotificationAction,
  sanitizeString: sanitizeString,
  // Constants
  VALID_POST_TYPES: VALID_POST_TYPES,
  VALID_VISIBILITY: VALID_VISIBILITY,
  VALID_SORT_OPTIONS: VALID_SORT_OPTIONS,
  // Middleware wrappers
  validatePostCreationMiddleware: validatePostCreationMiddleware,
  validateCommentCreationMiddleware: validateCommentCreationMiddleware,
  validateMessageCreationMiddleware: validateMessageCreationMiddleware,
  validateGroupCreationMiddleware: validateGroupCreationMiddleware,
  validateFeedQueryMiddleware: validateFeedQueryMiddleware
};
