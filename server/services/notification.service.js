var pool = require('../config/database');

/**
 * NotificationService - In-app notifications, push alerts, reminders
 */
var NotificationService = {

  /**
   * Create a notification for a user
   * @param {number} userId
   * @param {string} type - follow, like, comment, message, achievement, reminder, system
   * @param {string} title
   * @param {string} message
   * @param {Object} options - { relatedUserId, relatedPostId, relatedAchievementId, actionUrl }
   * @returns {Object} Created notification
   */
  async create(userId, type, title, message, options) {
    try {
      var validTypes = ['follow', 'like', 'comment', 'message', 'achievement', 'reminder', 'system', 'level_up', 'streak'];
      if (validTypes.indexOf(type) === -1) {
        type = 'system';
      }

      var sql = `
        INSERT INTO notifications (
          user_id, type, title, message,
          related_user_id, related_post_id,
          related_achievement_id, action_url, is_read, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NOW())
      `;
      var [result] = await pool.query(sql, [
        userId, type, title, message,
        options.relatedUserId || null,
        options.relatedPostId || null,
        options.relatedAchievementId || null,
        options.actionUrl || null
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
   * Get notifications for a user with pagination
   * @param {number} userId
   * @param {Object} options - { page, limit, type, unreadOnly }
   * @returns {Object} Paginated notifications
   */
  async getNotifications(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 20, 100);
      var offset = (page - 1) * limit;
      var params = [userId];
      var conditions = ['n.user_id = ?'];

      if (options.type) {
        conditions.push('n.type = ?');
        params.push(options.type);
      }
      if (options.unreadOnly) {
        conditions.push('n.is_read = 0');
      }

      var whereClause = 'WHERE ' + conditions.join(' AND ');

      var countSql = `SELECT COUNT(*) as total FROM notifications n ${whereClause}`;
      var [countRows] = await pool.query(countSql, params);

      var dataSql = `
        SELECT n.id, n.type, n.title, n.message, n.is_read,
               n.related_user_id, n.action_url, n.created_at,
               u.username, u.nickname, u.avatar_url
        FROM notifications n
        LEFT JOIN users u ON u.id = n.related_user_id
        ${whereClause}
        ORDER BY n.created_at DESC
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var [rows] = await pool.query(dataSql, params);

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
      console.error('Get notifications error:', err);
      return { success: false, error: 'Failed to get notifications' };
    }
  },

  /**
   * Mark a notification as read
   * @param {number} userId
   * @param {number} notificationId
   * @returns {Object} Result
   */
  async markAsRead(userId, notificationId) {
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
        var [res] = await pool.query(
          "INSERT INTO notifications (user_id, type, title, message, related_user_id, related_post_id, related_achievement_id, action_url, is_read, created_at) " +
          "SELECT id, 'system', ?, ?, NULL, NULL, NULL, NULL, 0, NOW() FROM users WHERE status = 'active'",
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
            values.push('(?, "system", ?, ?, NULL, NULL, NULL, NULL, 0, NOW())');
            params.push(batch[i], title, message);
          }
          var [res2] = await pool.query(
            'INSERT INTO notifications (user_id, type, title, message, related_user_id, related_post_id, related_achievement_id, action_url, is_read, created_at) VALUES ' + values.join(','),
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
