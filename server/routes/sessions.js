var express = require('express');
var crypto = require('crypto');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');

var router = express.Router();

// GET /api/sessions - List all active sessions for user
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var [sessions] = await pool.execute(
      'SELECT id, token_hash, device_info, ip_address, created_at, last_active, expires_at FROM user_sessions WHERE user_id = ? AND expires_at > NOW() ORDER BY created_at DESC',
      [req.userId]
    );

    // 审计 🟡-11：isCurrent 原实现恒 false。user_sessions 落库时已存 token_hash
    // （见 authMiddleware.generateToken），此处按当前请求 token 的 sha256 比对，
    // 命中的行即当前会话。token_hash 仅用于服务端比对，不随响应下发。
    var authHeader = req.headers['authorization'];
    var currentToken = authHeader && authHeader.split(' ')[1];
    var currentTokenHash = currentToken ? crypto.createHash('sha256').update(currentToken).digest('hex') : null;

    var result = sessions.map(function(s) {
      return {
        id: s.id,
        deviceInfo: s.device_info,
        ipAddress: s.ip_address,
        createdAt: s.created_at,
        lastActive: s.last_active,
        expiresAt: s.expires_at,
        isCurrent: !!(currentTokenHash && s.token_hash === currentTokenHash)
      };
    });

    res.json({ sessions: result });
  } catch (err) { next(err); }
});

// DELETE /api/sessions/:id - Delete specific session
router.delete('/:id', authenticateToken, async function(req, res, next) {
  try {
    var sessionId = parseInt(req.params.id);
    if (!sessionId || sessionId < 1) {
      return res.status(400).json({ error: '无效的会话ID' });
    }

    var [result] = await pool.execute(
      'DELETE FROM user_sessions WHERE id = ? AND user_id = ?',
      [sessionId, req.userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '会话不存在或不属于当前用户' });
    }

    res.json({ message: '会话已删除' });
  } catch (err) { next(err); }
});

// DELETE /api/sessions - Delete all sessions except current
router.delete('/', authenticateToken, async function(req, res, next) {
  try {
    var authHeader = req.headers['authorization'];
    var currentToken = authHeader && authHeader.split(' ')[1];
    var currentTokenHash = currentToken ? crypto.createHash('sha256').update(currentToken).digest('hex') : null;

    if (currentTokenHash) {
      await pool.execute(
        'DELETE FROM user_sessions WHERE user_id = ? AND token_hash != ?',
        [req.userId, currentTokenHash]
      );
    } else {
      // If no current token hash available, keep the most recent session
      await pool.execute(
        'DELETE FROM user_sessions WHERE user_id = ? AND id NOT IN (SELECT id FROM (SELECT id FROM user_sessions WHERE user_id = ? ORDER BY last_active DESC LIMIT 1) AS t)',
        [req.userId, req.userId]
      );
    }

    res.json({ message: '其他会话已清除' });
  } catch (err) { next(err); }
});

module.exports = router;
