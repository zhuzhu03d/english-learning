/**
 * Messages Routes
 * Conversations list, message history, send, mark read, delete.
 * Target: ~300 lines
 */

var express = require('express');
var pool = require('../config/database');
var SocialService = require('../services/social.service');
var NotificationService = require('../services/notification.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET /conversations - List conversations with unread counts
// ============================================================
router.get('/conversations', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 20;

    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 20;

    var result = await SocialService.listConversations(req.userId, { page: page, limit: limit });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /conversations/:userId - Get conversation with specific user
// ============================================================
router.get('/conversations/:userId', authenticateToken, async function(req, res, next) {
  try {
    var otherUserId = parseInt(req.params.userId);
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 30;

    if (!otherUserId || isNaN(otherUserId)) {
      return res.status(400).json({ error: '无效的用户 ID' });
    }
    if (otherUserId === req.userId) {
      return res.status(400).json({ error: '不能与自己的对话' });
    }
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 30;

    var result = await SocialService.getConversation(req.userId, otherUserId, { page: page, limit: limit });

    // Mark messages from other user as read
    await SocialService.markMessagesRead(req.userId, otherUserId);

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /send - Send a private message
// ============================================================
router.post('/send', authenticateToken, async function(req, res, next) {
  try {
    var receiverId = parseInt(req.body.receiverId);
    var content = sanitizeInput((req.body.content || '').trim());
    var messageType = req.body.type || 'text'; // text, image, file

    if (!receiverId || isNaN(receiverId)) {
      return res.status(400).json({ error: '请提供接收者 ID' });
    }
    if (receiverId === req.userId) {
      return res.status(400).json({ error: '不能给自己发送消息' });
    }
    if (!content && messageType === 'text') {
      return res.status(400).json({ error: '消息内容不能为空' });
    }
    if (content.length > 5000) {
      return res.status(400).json({ error: '消息内容不能超过 5000 个字符' });
    }
    if (!['text', 'image', 'file'].includes(messageType)) {
      return res.status(400).json({ error: '无效的消息类型' });
    }

    var result = await SocialService.sendMessage(req.userId, receiverId, content, messageType);

    if (!result.success) {
      var status = result.code === 'BLOCKED' ? 403 : result.code === 'NOT_FOUND' ? 404 : 400;
      return res.status(status).json({ error: result.message });
    }

    // Create notification for receiver
    await NotificationService.create(receiverId, {
      type: 'message',
      title: '新消息',
      message: '你收到了一条新消息',
      metadata: JSON.stringify({
        conversationId: result.data.conversationId,
        senderId: req.userId,
        preview: content.substring(0, 50)
      })
    });

    res.status(201).json({
      message: '消息已发送',
      messageId: result.data.messageId,
      conversationId: result.data.conversationId
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// PUT /:id/read - Mark single message as read
// ============================================================
router.put('/:id/read', authenticateToken, async function(req, res, next) {
  try {
    var messageId = parseInt(req.params.id);
    if (!messageId || isNaN(messageId)) {
      return res.status(400).json({ error: '无效的消息 ID' });
    }

    var [result] = await pool.execute(
      'UPDATE messages SET is_read = 1, read_at = NOW() WHERE id = ? AND receiver_id = ? AND is_deleted = 0',
      [messageId, req.userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '消息不存在或不属于当前用户' });
    }

    res.json({ message: '已标记为已读', id: messageId });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// DELETE /:id - Soft delete a message (sender only)
// ============================================================
router.delete('/:id', authenticateToken, async function(req, res, next) {
  try {
    var messageId = parseInt(req.params.id);
    if (!messageId || isNaN(messageId)) {
      return res.status(400).json({ error: '无效的消息 ID' });
    }

    var [result] = await pool.execute(
      'UPDATE messages SET is_deleted = 1, deleted_at = NOW() WHERE id = ? AND sender_id = ?',
      [messageId, req.userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '消息不存在或无权删除' });
    }

    res.json({ message: '消息已删除', id: messageId });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /unread-summary - Quick summary of all unread messages
// ============================================================
router.get('/unread-summary', authenticateToken, async function(req, res, next) {
  try {
    var [summary] = await pool.execute(
      'SELECT COUNT(*) AS total_unread FROM messages m INNER JOIN conversations c ON c.id = m.conversation_id ' +
      'WHERE (c.user1_id = ? OR c.user2_id = ?) AND m.sender_id != ? AND m.is_read = 0 AND m.is_deleted = 0',
      [req.userId, req.userId, req.userId]
    );

    // Unread per conversation
    var [perConv] = await pool.execute(
      'SELECT c.id AS conversation_id, ' +
      'CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END AS other_user_id, ' +
      'u.username, u.display_name, u.avatar_url, COUNT(m.id) AS unread_count, MAX(m.created_at) AS last_message_time, c.last_message ' +
      'FROM conversations c INNER JOIN users u ON u.id = CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END ' +
      'INNER JOIN messages m ON m.conversation_id = c.id AND m.sender_id != ? AND m.is_read = 0 AND m.is_deleted = 0 ' +
      'WHERE (c.user1_id = ? OR c.user2_id = ?) AND c.is_deleted = 0 GROUP BY c.id ORDER BY last_message_time DESC LIMIT 10',
      [req.userId, req.userId, req.userId, req.userId, req.userId, req.userId]
    );

    res.json({
      totalUnread: summary[0].total_unread || 0,
      conversations: perConv
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
