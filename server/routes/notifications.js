/**
 * Notification Routes
 * List, unread count, mark read/read-all, delete.
 * Target: ~200 lines
 */

var express = require('express');
var pool = require('../config/database');
var NotificationService = require('../services/notification.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET / - List notifications with pagination and filtering
// ============================================================
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 20;
    var type = req.query.type || '';
    var isRead = req.query.isRead;
    var sortBy = req.query.sortBy || 'created_at';
    var sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 20;

    var allowedSorts = ['created_at', 'is_read', 'type'];
    if (!allowedSorts.includes(sortBy)) sortBy = 'created_at';

    var result = await NotificationService.list(req.userId, {
      page: page,
      limit: limit,
      type: type,
      isRead: isRead,
      sortBy: sortBy,
      sortOrder: sortOrder
    });

    // Parse metadata JSON for each notification
    for (var i = 0; i < result.notifications.length; i++) {
      try { result.notifications[i].metadata = JSON.parse(result.notifications[i].metadata || '{}'); }
      catch (e) { result.notifications[i].metadata = {}; }
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /unread-count - Unread count with type breakdown
// ============================================================
router.get('/unread-count', authenticateToken, async function(req, res, next) {
  try {
    var [countResult] = await pool.execute(
      'SELECT COUNT(*) AS unread_count FROM notifications WHERE user_id = ? AND is_read = 0',
      [req.userId]
    );

    var [typeBreakdown] = await pool.execute(
      'SELECT type, COUNT(*) AS unread_count FROM notifications WHERE user_id = ? AND is_read = 0 GROUP BY type',
      [req.userId]
    );

    res.json({
      unreadCount: countResult[0].unread_count,
      byType: typeBreakdown
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// PUT /:id/read - Mark single notification as read
// ============================================================
router.put('/:id/read', authenticateToken, async function(req, res, next) {
  try {
    var notificationId = parseInt(req.params.id);
    if (!notificationId || isNaN(notificationId)) {
      return res.status(400).json({ error: '无效的通知 ID' });
    }

    var result = await NotificationService.markRead(req.userId, notificationId);
    if (!result.success) {
      return res.status(404).json({ error: '通知不存在或不属于当前用户' });
    }

    res.json({ message: '已标记为已读', id: notificationId });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// PUT /read-all - Mark all as read (optionally by type)
// ============================================================
router.put('/read-all', authenticateToken, async function(req, res, next) {
  try {
    var type = req.query.type || '';

    var sql = 'UPDATE notifications SET is_read = 1, read_at = NOW() WHERE user_id = ? AND is_read = 0';
    var params = [req.userId];

    if (type) {
      sql += ' AND type = ?';
      params.push(type);
    }

    var [result] = await pool.execute(sql, params);

    res.json({
      message: '全部标记为已读',
      markedAsRead: result.affectedRows
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// DELETE /:id - Delete notification
// ============================================================
router.delete('/:id', authenticateToken, async function(req, res, next) {
  try {
    var notificationId = parseInt(req.params.id);
    if (!notificationId || isNaN(notificationId)) {
      return res.status(400).json({ error: '无效的通知 ID' });
    }

    var [result] = await pool.execute(
      'DELETE FROM notifications WHERE id = ? AND user_id = ?',
      [notificationId, req.userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '通知不存在或不属于当前用户' });
    }

    res.json({ message: '通知已删除', id: notificationId });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
