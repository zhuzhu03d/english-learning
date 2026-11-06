'use strict';

/* NotificationService — 站内通知（自 server/services/notification.service.js 移植，
 * 泳道④ Wave 1）。
 * 差异（相对旧栈）：
 *   - pool → db 注入（D1 shim，见 src/config/database.js），调用方传 db 首参
 *   - NOW() → datetime('now')；LIMIT ? OFFSET ? 数字绑定（D1 原生支持数字，
 *     旧栈 ER_WRONG_ARGUMENTS 缺陷类不复存在）
 *   - 死代码不移植：createReminder/getReminders（依赖不存在的 reminders 表且无路由
 *     调用，旧栈调用即报错）
 *   - sendAnnouncement 的 INSERT...SELECT / 多行 VALUES 两栈通用，原样保留
 */

var NotificationService = {

  /**
   * Create a notification for a user
   * 主签名（对象形态，notifications/messages/achievements 路由的调用方式）:
   *   create(db, userId, { type, title, message, metadata,
   *                        relatedUserId, relatedPostId, relatedAchievementId, actionUrl })
   * 兼容旧位置参数形态: create(db, userId, type, title, message, options)
   * @param {Object} db - D1 shim（createDb 产物）
   * @param {number} userId
   * @param {string|Object} typeOrPayload - type 字符串（旧形态）或整个 payload 对象
   * @param {string} [titleArg] - 旧形态的 title
   * @param {string} [messageArg] - 旧形态的 message
   * @param {Object} [options] - 旧形态的 options
   * @returns {Object} Created notification
   */
  async create(db, userId, typeOrPayload, titleArg, messageArg, options) {
    try {
      var payload;
      if (typeOrPayload && typeof typeOrPayload === 'object') {
        payload = typeOrPayload;
      } else {
        payload = Object.assign({}, options || {}, {
          type: typeOrPayload,
          title: titleArg,
          message: messageArg
        });
      }

      var type = payload.type;
      var validTypes = ['follow', 'like', 'comment', 'message', 'achievement', 'reminder', 'system', 'level_up', 'streak'];
      if (validTypes.indexOf(type) === -1) {
        type = 'system';
      }

      // metadata：对象自动序列化；字符串（messages/achievements 路由已 JSON.stringify）原样入库
      var metadata = payload.metadata;
      if (metadata && typeof metadata === 'object') {
        metadata = JSON.stringify(metadata);
      }

      var sql = `
        INSERT INTO notifications (
          user_id, type, title, message, metadata,
          related_user_id, related_post_id,
          related_achievement_id, action_url, is_read, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))
      `;
      var [result] = await db.execute(sql, [
        userId, type, payload.title, payload.message, metadata || null,
        payload.relatedUserId || null,
        payload.relatedPostId || null,
        payload.relatedAchievementId || null,
        payload.actionUrl || null
      ]);

      return {
        success: true,
        notificationId: result.insertId,
        message: 'Notification created'
      };

    } catch (err) {
      console.error('Create notification error:', err);
      return { success: false, error: 'Failed to create notification' };
    }
  },

  /**
   * List notifications for a user with pagination (路由调用入口：GET /api/notifications)
   * @param {Object} db - D1 shim
   * @param {number} userId
   * @param {Object} options - { page, limit, type, isRead ('true'/'false'), sortBy, sortOrder, unreadOnly }
   * @returns {Object} { success, notifications, unreadCount, pagination }
   */
  async list(db, userId, options) {
    try {
      options = options || {};
      var page = Math.max(parseInt(options.page, 10) || 1, 1);
      var limit = Math.min(Math.max(parseInt(options.limit, 10) || 20, 1), 100);
      var offset = (page - 1) * limit;
      var params = [userId];
      var conditions = ['n.user_id = ?'];

      if (options.type) {
        conditions.push('n.type = ?');
        params.push(options.type);
      }
      // 路由以查询字符串传入 isRead=true/false；兼容旧 unreadOnly 布尔
      if (options.isRead === 'true' || options.isRead === true) {
        conditions.push('n.is_read = 1');
      } else if (options.isRead === 'false' || options.isRead === false) {
        conditions.push('n.is_read = 0');
      } else if (options.unreadOnly) {
        conditions.push('n.is_read = 0');
      }

      var whereClause = 'WHERE ' + conditions.join(' AND ');

      var countSql = `SELECT COUNT(*) as total FROM notifications n ${whereClause}`;
      var [countRows] = await db.execute(countSql, params);

      // 排序白名单（路由侧已过滤一次，service 兜底），防止 ORDER BY 注入
      var sortMap = { created_at: 'n.created_at', is_read: 'n.is_read', type: 'n.type' };
      var sortColumn = sortMap[options.sortBy] || 'n.created_at';
      var sortOrder = options.sortOrder === 'asc' ? 'ASC' : 'DESC';

      // 列名以 0017_notifications.sql 为准；nickname/avatar_emoji 在 user_profiles（0001），
      // users（0001）无 nickname/avatar_url/display_name 列
      var dataSql = `
        SELECT n.id, n.type, n.title, n.message, n.is_read,
               n.related_user_id, n.action_url, n.metadata, n.created_at,
               u.username, p.nickname, p.avatar_emoji
        FROM notifications n
        LEFT JOIN users u ON u.id = n.related_user_id
        LEFT JOIN user_profiles p ON p.user_id = n.related_user_id
        ${whereClause}
        ORDER BY ${sortColumn} ${sortOrder}
        LIMIT ? OFFSET ?
      `;
      var dataParams = params.slice();
      dataParams.push(limit, offset);
      var [rows] = await db.execute(dataSql, dataParams);

      // Count unread
      var unreadSql = 'SELECT COUNT(*) as unread_count FROM notifications WHERE user_id = ? AND is_read = 0';
      var [unreadRows] = await db.execute(unreadSql, [userId]);

      return {
        success: true,
        notifications: rows,
        unreadCount: unreadRows[0].unread_count,
        pagination: {
          page: page, limit: limit,
          total: countRows[0].total,
          totalPages: Math.ceil(countRows[0].total / limit)
        }
      };

    } catch (err) {
      console.error('List notifications error:', err);
      return { success: false, error: 'Failed to get notifications' };
    }
  },

  // 薄别名：旧函数名保留，内部委托到路由在用的 list
  async getNotifications(db, userId, options) {
    return NotificationService.list(db, userId, options);
  },

  /**
   * Mark a notification as read (路由调用入口：PUT /api/notifications/:id/read)
   * @param {Object} db - D1 shim
   * @param {number} userId
   * @param {number} notificationId
   * @returns {Object} Result
   */
  async markRead(db, userId, notificationId) {
    try {
      var [result] = await db.execute(
        "UPDATE notifications SET is_read = 1, read_at = datetime('now') WHERE id = ? AND user_id = ?",
        [notificationId, userId]
      );
      if (result.affectedRows === 0) {
        return { success: false, error: 'Notification not found' };
      }
      return { success: true, message: 'Notification marked as read' };
    } catch (err) {
      console.error('Mark as read error:', err);
      return { success: false, error: 'Failed to mark as read' };
    }
  },

  // 薄别名：旧函数名保留，内部委托到路由在用的 markRead
  async markAsRead(db, userId, notificationId) {
    return NotificationService.markRead(db, userId, notificationId);
  },

  /**
   * Mark all notifications as read for a user
   * @param {Object} db - D1 shim
   * @param {number} userId
   * @returns {Object} Result
   */
  async markAllAsRead(db, userId) {
    try {
      await db.execute(
        "UPDATE notifications SET is_read = 1, read_at = datetime('now') WHERE user_id = ? AND is_read = 0",
        [userId]
      );
      return { success: true, message: 'All notifications marked as read' };
    } catch (err) {
      console.error('Mark all as read error:', err);
      return { success: false, error: 'Failed to mark all as read' };
    }
  },

  /**
   * Delete a notification
   * @param {Object} db - D1 shim
   * @param {number} userId
   * @param {number} notificationId
   * @returns {Object} Result
   */
  async deleteNotification(db, userId, notificationId) {
    try {
      var [result] = await db.execute(
        'DELETE FROM notifications WHERE id = ? AND user_id = ?',
        [notificationId, userId]
      );
      if (result.affectedRows === 0) {
        return { success: false, error: 'Notification not found' };
      }
      return { success: true, message: 'Notification deleted' };
    } catch (err) {
      console.error('Delete notification error:', err);
      return { success: false, error: 'Failed to delete notification' };
    }
  },

  /**
   * Get unread count for a user
   * @param {Object} db - D1 shim
   * @param {number} userId
   * @returns {Object} Unread counts by type
   */
  async getUnreadCounts(db, userId) {
    try {
      var sql = `
        SELECT type, COUNT(*) as unread_count
        FROM notifications
        WHERE user_id = ? AND is_read = 0
        GROUP BY type
      `;
      var [rows] = await db.execute(sql, [userId]);

      var totalCount = 0;
      var byType = {};
      for (var i = 0; i < rows.length; i++) {
        byType[rows[i].type] = parseInt(rows[i].unread_count);
        totalCount += parseInt(rows[i].unread_count);
      }

      return {
        success: true,
        totalUnread: totalCount,
        byType: byType
      };

    } catch (err) {
      console.error('Get unread counts error:', err);
      return { success: false, error: 'Failed to get unread counts' };
    }
  },

  // 死代码不移植：createReminder / getReminders —— 旧栈即依赖不存在的 reminders 表
  // 且无任何路由调用（调用即 'Failed to create/get reminder'），见迁移报告。

  /**
   * Send a broadcast/system announcement to all users or a group
   * @param {Object} db - D1 shim
   * @param {string} title
   * @param {string} message
   * @param {Array|null} targetUserIds - null for all active users
   * @returns {Object} Result
   */
  async sendAnnouncement(db, title, message, targetUserIds) {
    try {
      // 审计 P3e：原代码每用户一次 create()（N 次 INSERT 往返，10k 用户=10k 查询）。
      var sentCount = 0;
      if (!targetUserIds || targetUserIds.length === 0) {
        // 广播给全部活跃用户：单条 INSERT...SELECT，一条 SQL 搞定
        // （users 表 0001 无 status 列，目标即全部用户；INSERT...SELECT 两栈通用）
        var [res] = await db.execute(
          "INSERT INTO notifications (user_id, type, title, message, metadata, related_user_id, related_post_id, related_achievement_id, action_url, is_read, created_at) " +
          "SELECT id, 'system', ?, ?, NULL, NULL, NULL, NULL, NULL, 0, datetime('now') FROM users",
          [title, message]
        );
        sentCount = res.affectedRows;
      } else {
        // 指定用户列表：分块多行 INSERT（每块 1000）
        for (var b = 0; b < targetUserIds.length; b += 1000) {
          var batch = targetUserIds.slice(b, b + 1000);
          var values = [];
          var params = [];
          for (var i = 0; i < batch.length; i++) {
            values.push("(?, 'system', ?, ?, NULL, NULL, NULL, NULL, NULL, 0, datetime('now'))");
            params.push(batch[i], title, message);
          }
          var [res2] = await db.execute(
            'INSERT INTO notifications (user_id, type, title, message, metadata, related_user_id, related_post_id, related_achievement_id, action_url, is_read, created_at) VALUES ' + values.join(','),
            params
          );
          sentCount += res2.affectedRows;
        }
      }

      return {
        success: true,
        sentTo: sentCount,
        message: 'Announcement sent to ' + sentCount + ' users'
      };

    } catch (err) {
      console.error('Send announcement error:', err);
      return { success: false, error: 'Failed to send announcement' };
    }
  }
};

module.exports = NotificationService;
