'use strict';

/* Notification Routes（自 server/routes/notifications.js 移植，泳道④ Wave 1）
 * List, unread count, mark read/read-all, delete.
 * 对齐说明：
 *   - 响应键名/错误文案/状态码逐字对齐旧栈（含 list 主名 + 旧名别名由 service 提供）
 *   - LIMIT/OFFSET 钳制后以数字绑定（D1 原生支持数字参数，旧栈
 *     ER_WRONG_ARGUMENTS 缺陷类不复存在）
 *   -NOW() → datetime('now')
 *   - 限流（旧 apiLimiter）未移植：Workers Rate Limiting 由 Block 12 统一挂载
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var NotificationService = require('../services/notification.service');

var router = new Hono();

// ============================================================
// GET / - List notifications with pagination and filtering
// ============================================================
router.get('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var page = parseInt(c.req.query('page')) || 1;
  var limit = parseInt(c.req.query('limit')) || 20;
  var type = c.req.query('type') || '';
  var isRead = c.req.query('isRead');
  var sortBy = c.req.query('sortBy') || 'created_at';
  var sortOrder = c.req.query('sortOrder') === 'asc' ? 'ASC' : 'DESC';

  if (page < 1) page = 1;
  if (limit < 1 || limit > 50) limit = 20;

  var allowedSorts = ['created_at', 'is_read', 'type'];
  if (!allowedSorts.includes(sortBy)) sortBy = 'created_at';

  var result = await NotificationService.list(db, userId, {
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

  return c.json(result);
});

// ============================================================
// GET /unread-count - Unread count with type breakdown
// ============================================================
router.get('/unread-count', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var [countResult] = await db.execute(
    'SELECT COUNT(*) AS unread_count FROM notifications WHERE user_id = ? AND is_read = 0',
    [userId]
  );

  var [typeBreakdown] = await db.execute(
    'SELECT type, COUNT(*) AS unread_count FROM notifications WHERE user_id = ? AND is_read = 0 GROUP BY type',
    [userId]
  );

  return c.json({
    unreadCount: countResult[0].unread_count,
    byType: typeBreakdown
  });
});

// ============================================================
// PUT /:id/read - Mark single notification as read
// ============================================================
router.put('/:id/read', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var notificationId = parseInt(c.req.param('id'));
  if (!notificationId || isNaN(notificationId)) {
    return c.json({ error: '无效的通知 ID' }, 400);
  }

  var result = await NotificationService.markRead(db, userId, notificationId);
  if (!result.success) {
    return c.json({ error: '通知不存在或不属于当前用户' }, 404);
  }

  return c.json({ message: '已标记为已读', id: notificationId });
});

// ============================================================
// PUT /read-all - Mark all as read (optionally by type)
// ============================================================
router.put('/read-all', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var type = c.req.query('type') || '';

  var sql = "UPDATE notifications SET is_read = 1, read_at = datetime('now') WHERE user_id = ? AND is_read = 0";
  var params = [userId];

  if (type) {
    sql += ' AND type = ?';
    params.push(type);
  }

  var [result] = await db.execute(sql, params);

  return c.json({
    message: '全部标记为已读',
    markedAsRead: result.affectedRows
  });
});

// ============================================================
// DELETE /:id - Delete notification
// ============================================================
router.delete('/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var notificationId = parseInt(c.req.param('id'));
  if (!notificationId || isNaN(notificationId)) {
    return c.json({ error: '无效的通知 ID' }, 400);
  }

  var [result] = await db.execute(
    'DELETE FROM notifications WHERE id = ? AND user_id = ?',
    [notificationId, userId]
  );

  if (result.affectedRows === 0) {
    return c.json({ error: '通知不存在或不属于当前用户' }, 404);
  }

  return c.json({ message: '通知已删除', id: notificationId });
});

module.exports = router;
