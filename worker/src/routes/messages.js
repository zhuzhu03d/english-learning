'use strict';

/* Messages Routes（自 server/routes/messages.js 移植，泳道⑥ Wave 2）
 * 会话列表/历史会话/发送/单条已读/删除/未读摘要。
 * 响应键名/错误文案/状态码逐字对齐旧栈；差异备案：
 *   - 旧栈路由依赖的 SocialService.listConversations/markMessagesRead 在旧服务层
 *     不存在（server.js:143 注释未挂载，调用即 TypeError→500）→ 服务层按路由
 *     契约补齐（sendMessage 返回 {success, data:{messageId, conversationId}}）
 *   - users.display_name/avatar_url/nickname 幻影列 → user_profiles（键名不变）；
 *     getConversation 顺带过滤 is_deleted（软删行不再出现在历史中）
 *   - NOW() → datetime('now')；unread-summary 的 conversations JOIN 改 LEFT JOIN
 *     user_profiles（users 无 display_name 列）
 *   - 限流（旧 apiLimiter）未移植：Block 12 统一挂 Workers Rate Limiting
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var SocialService = require('../services/social.service');
var NotificationService = require('../services/notification.service');
var sanitizeInput = SocialService.sanitizeInput;

var router = new Hono();

function parseId(raw) {
  var n = parseInt(raw);
  return isNaN(n) ? 0 : n;
}

// ============================================================
// GET /conversations - List conversations with unread counts
// ============================================================
router.get('/conversations', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var page = parseInt(c.req.query('page')) || 1;
    var limit = parseInt(c.req.query('limit')) || 20;

    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 20;

    var result = await SocialService.listConversations(db, userId, { page: page, limit: limit });
    return c.json(result);
  } catch (err) {
    console.error('List conversations error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /conversations/:userId - Get conversation with specific user
// ============================================================
router.get('/conversations/:userId', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var otherUserId = parseId(c.req.param('userId'));
    var page = parseInt(c.req.query('page')) || 1;
    var limit = parseInt(c.req.query('limit')) || 30;

    if (!otherUserId || isNaN(otherUserId)) {
      return c.json({ error: '无效的用户 ID' }, 400);
    }
    if (otherUserId === userId) {
      return c.json({ error: '不能与自己的对话' }, 400);
    }
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 30;

    var result = await SocialService.getConversation(db, userId, otherUserId, { page: page, limit: limit });

    // Mark messages from other user as read
    await SocialService.markMessagesRead(db, userId, otherUserId);

    return c.json(result);
  } catch (err) {
    console.error('Get conversation error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// POST /send - Send a private message
// ============================================================
router.post('/send', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var body = await c.req.json().catch(function() { return {}; });
    var receiverId = parseId(body.receiverId);
    var content = sanitizeInput((body.content || '').trim());
    var messageType = body.type || 'text'; // text, image, file

    if (!receiverId || isNaN(receiverId)) {
      return c.json({ error: '请提供接收者 ID' }, 400);
    }
    if (receiverId === userId) {
      return c.json({ error: '不能给自己发送消息' }, 400);
    }
    if (!content && messageType === 'text') {
      return c.json({ error: '消息内容不能为空' }, 400);
    }
    if (content.length > 5000) {
      return c.json({ error: '消息内容不能超过 5000 个字符' }, 400);
    }
    if (['text', 'image', 'file'].indexOf(messageType) === -1) {
      return c.json({ error: '无效的消息类型' }, 400);
    }

    var result = await SocialService.sendMessage(db, userId, receiverId, content, messageType);

    if (!result.success) {
      var status = result.code === 'BLOCKED' ? 403 : result.code === 'NOT_FOUND' ? 404 : 400;
      return c.json({ error: result.message }, status);
    }

    // Create notification for receiver
    await NotificationService.create(db, receiverId, {
      type: 'message',
      title: '新消息',
      message: '你收到了一条新消息',
      metadata: JSON.stringify({
        conversationId: result.data.conversationId,
        senderId: userId,
        preview: content.substring(0, 50)
      })
    });

    return c.json({
      message: '消息已发送',
      messageId: result.data.messageId,
      conversationId: result.data.conversationId
    }, 201);
  } catch (err) {
    console.error('Send message error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// PUT /:id/read - Mark single message as read
// ============================================================
router.put('/:id/read', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var messageId = parseId(c.req.param('id'));
    if (!messageId || isNaN(messageId)) {
      return c.json({ error: '无效的消息 ID' }, 400);
    }

    var [result] = await db.execute(
      "UPDATE messages SET is_read = 1, read_at = datetime('now') WHERE id = ? AND receiver_id = ? AND is_deleted = 0",
      [messageId, userId]
    );

    if (result.affectedRows === 0) {
      return c.json({ error: '消息不存在或不属于当前用户' }, 404);
    }

    return c.json({ message: '已标记为已读', id: messageId });
  } catch (err) {
    console.error('Mark read error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// DELETE /:id - Soft delete a message (sender only)
// ============================================================
router.delete('/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var messageId = parseId(c.req.param('id'));
    if (!messageId || isNaN(messageId)) {
      return c.json({ error: '无效的消息 ID' }, 400);
    }

    var [result] = await db.execute(
      "UPDATE messages SET is_deleted = 1, deleted_at = datetime('now') WHERE id = ? AND sender_id = ?",
      [messageId, userId]
    );

    if (result.affectedRows === 0) {
      return c.json({ error: '消息不存在或无权删除' }, 404);
    }

    return c.json({ message: '消息已删除', id: messageId });
  } catch (err) {
    console.error('Delete message error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /unread-summary - Quick summary of all unread messages
// ============================================================
router.get('/unread-summary', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var [summary] = await db.execute(
      'SELECT COUNT(*) AS total_unread FROM messages m INNER JOIN conversations c ON c.id = m.conversation_id ' +
      'WHERE (c.user1_id = ? OR c.user2_id = ?) AND m.sender_id != ? AND m.is_read = 0 AND m.is_deleted = 0',
      [userId, userId, userId]
    );

    // Unread per conversation（旧栈 users.display_name/avatar_url 幻影列 → user_profiles，键名不变）
    var [perConv] = await db.execute(
      'SELECT c.id AS conversation_id, ' +
      'CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END AS other_user_id, ' +
      'u.username, p.nickname AS display_name, p.avatar_url, COUNT(m.id) AS unread_count, MAX(m.created_at) AS last_message_time, c.last_message ' +
      'FROM conversations c ' +
      'INNER JOIN users u ON u.id = CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END ' +
      'LEFT JOIN user_profiles p ON p.user_id = CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END ' +
      'INNER JOIN messages m ON m.conversation_id = c.id AND m.sender_id != ? AND m.is_read = 0 AND m.is_deleted = 0 ' +
      'WHERE (c.user1_id = ? OR c.user2_id = ?) AND c.is_deleted = 0 GROUP BY c.id ORDER BY last_message_time DESC LIMIT 10',
      [userId, userId, userId, userId, userId, userId]
    );

    return c.json({
      totalUnread: summary[0].total_unread || 0,
      conversations: perConv
    });
  } catch (err) {
    console.error('Unread summary error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

module.exports = router;
