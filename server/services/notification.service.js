var pool = require('../config/database');

/**
 * NotificationService - In-app notifications, push alerts, reminders
 */
var NotificationService = {

  /**
   * Create a notification for a user
   * 主签名（对象形态，notifications/messages/achievements 路由的调用方式）:
   *   create(userId, { type, title, message, metadata,
   *                    relatedUserId, relatedPostId, relatedAchievementId, actionUrl })
   * 兼容旧位置参数形态: create(userId, type, title, message, options)
   * @param {number} userId
   * @param {string|Object} typeOrPayload - type 字符串（旧形态）或整个 payload 对象
   * @param {string} [titleArg] - 旧形态的 title
   * @param {string} [messageArg] - 旧形态的 message
   * @param {Object} [options] - 旧形态的 options
   * @returns {Object} Created notification
   */
  async create(userId, typeOrPayload, titleArg, messageArg, options) {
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
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NOW())
      `;
      var [result] = await pool.query(sql, [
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
   * @param {number} userId
   * @param {Object} options - { page, limit, type, isRead ('true'/'false'), sortBy, sortOrder, unreadOnly }
   * @returns {Object} { success, notifications, unreadCount, pagination }
   */
  async list(userId, options) {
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
      var [countRows] = await pool.query(countSql, params);

      // 排序白名单（路由侧已过滤一次，service 兜底），防止 ORDER BY 注入
      var sortMap = { created_at: 'n.created_at', is_read: 'n.is_read', type: 'n.type' };
      var sortColumn = sortMap[options.sortBy] || 'n.created_at';
      var sortOrder = options.sortOrder === 'asc' ? 'ASC' : 'DESC';

      // 列名以 017_notifications.sql 为准；nickname/avatar_emoji 在 user_profiles（005），
      // users（001）无 nickname/avatar_url/display_name 列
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
      var [rows] = await pool.query(dataSql, dataParams);

      // Count unread
      var unreadSql = 'SELECT COUNT(*) as unread_count FROM notifications WHERE user_id = ? AND is_read = 0';
      var [unreadRows] = await pool.query(unreadSql, [userId]);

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
  async getNotifications(userId, options) {
    return NotificationService.list(userId, options);
  },

  /**
   * Mark a notification as read (路由调用入口：PUT /api/notifications/:id/read)
   * @param {number} userId
   * @param {number} notificationId
   * @returns {Object} Result
   */
  async markRead(userId, notificationId) {
    try {
      var [result] = await pool.query(
        'UPDATE notifications SET is_read = 1, read_at = NOW() WHERE id = ? AND user_id = ?',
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
  async markAsRead(userId, notificationId) {
    return NotificationService.markRead(userId, notificationId);
  },

  /**
   * Mark all notifications as read for a user
   * @param {number} userId
   * @returns {Object} Result
   */
  async markAllAsRead(userId) {
    try {
      await pool.query(
        'UPDATE notifications SET is_read = 1, read_at = NOW() WHERE user_id = ? AND is_read = 0',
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
   * @param {number} userId
   * @param {number} notificationId
   * @returns {Object} Result
   */
  async deleteNotification(userId, notificationId) {
    try {
      var [result] = await pool.query(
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
   * @param {number} userId
   * @returns {Object} Unread counts by type
   */
  async getUnreadCounts(userId) {
    try {
      var sql = `
        SELECT type, COUNT(*) as unread_count
        FROM notifications
        WHERE user_id = ? AND is_read = 0
        GROUP BY type
      `;
      var [rows] = await pool.query(sql, [userId]);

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

  /**
   * Create a study reminder notification
   * @param {number} userId
   * @param {string} message
   * @param {string} scheduledTime - HH:MM format
   * @returns {Object} Scheduled reminder
   */
  async createReminder(userId, message, scheduledTime) {
    try {
      var sql = `
        INSERT INTO reminders (user_id, message, scheduled_time, is_active, created_at)
        VALUES (?, ?, ?, 1, NOW())
      `;
      var [result] = await pool.query(sql, [userId, message, scheduledTime]);

      return {
        success: true,
        reminderId: result.insertId,
        message: 'Reminder set for ' + scheduledTime
      };

    } catch (err) {
      console.error('Create reminder error:', err);
      return { success: false, error: 'Failed to create reminder' };
    }
  },

  /**
   * Get active reminders for a user
   * @param {number} userId
   * @returns {Array} Active reminders
   */
  async getReminders(userId) {
    try {
      var sql = `
        SELECT id, message, scheduled_time, is_active, last_triggered_at, created_at
        FROM reminders
        WHERE user_id = ? AND is_active = 1
        ORDER BY scheduled_time ASC
      `;
      var [rows] = await pool.query(sql, [userId]);
      return { success: true, reminders: rows };
    } catch (err) {
      console.error('Get reminders error:', err);
      return { success: false, error: 'Failed to get reminders' };
    }
  },

  /**
   * Send a broadcast/system announcement to all users or a group
   * @param {string} title
   * @param {string} message
   * @param {Array|null} targetUserIds - null for all active users
   * @returns {Object} Result
   */
  async sendAnnouncement(title, message, targetUserIds) {
    try {
      // 审计 P3e：原代码每用户一次 create()（N 次 INSERT 往返，10k 用户=10k 查询）。
      var sentCount = 0;
      if (!targetUserIds || targetUserIds.length === 0) {
        // 广播给全部活跃用户：单条 INSERT...SELECT，一条 SQL 搞定
        // （users 表 001 无 status 列，目标即全部用户）
        var [res] = await pool.query(
          "INSERT INTO notifications (user_id, type, title, message, metadata, related_user_id, related_post_id, related_achievement_id, action_url, is_read, created_at) " +
          "SELECT id, 'system', ?, ?, NULL, NULL, NULL, NULL, NULL, 0, NOW() FROM users",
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
            values.push('(?, "system", ?, ?, NULL, NULL, NULL, NULL, NULL, 0, NOW())');
            params.push(batch[i], title, message);
          }
          var [res2] = await pool.query(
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
