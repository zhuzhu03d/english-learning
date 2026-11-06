'use strict';

/* ===== /api/sessions 路由 =====
 * 自 server/routes/sessions.js 移植（Wave2-泳道⑤）。user_sessions 表已在
 * migrations/0001（server 004 的等价物），本模块不建表。
 * 对齐说明：
 *   - NOW() → datetime('now')；响应键名/错误文案/状态码逐字对齐旧栈
 *   - isCurrent 按当前请求 token 的 sha256 与 user_sessions.token_hash 比对
 *     （审计 🟡-11 修复随移植保留）；token_hash 仅服务端比对，不下发
 *   - 旧栈 DELETE / 兜底分支的双层派生表包裹是 MySQL"不能 update 目标表子查询"
 *     限制的绕法；SQLite 无此限制，展开为单层 NOT IN (... LIMIT 1)，语义不变
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var { sha256Hex } = require('../utils/jwt');

var router = new Hono();

// GET /api/sessions - List all active sessions for user
router.get('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var sessions = (await db.execute(
    "SELECT id, token_hash, device_info, ip_address, created_at, last_active, expires_at FROM user_sessions WHERE user_id = ? AND expires_at > datetime('now') ORDER BY created_at DESC",
    [userId]
  ))[0];

  var authHeader = c.req.header('authorization') || '';
  var currentToken = authHeader.split(' ')[1];
  var currentTokenHash = currentToken ? await sha256Hex(currentToken) : null;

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

  return c.json({ sessions: result });
});

// DELETE /api/sessions/:id - Delete specific session
router.delete('/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var sessionId = parseInt(c.req.param('id'));
  if (!sessionId || sessionId < 1) {
    return c.json({ error: '无效的会话ID' }, 400);
  }

  var result = await db.execute(
    'DELETE FROM user_sessions WHERE id = ? AND user_id = ?',
    [sessionId, userId]
  );

  if (result[0].affectedRows === 0) {
    return c.json({ error: '会话不存在或不属于当前用户' }, 404);
  }

  return c.json({ message: '会话已删除' });
});

// DELETE /api/sessions - Delete all sessions except current
router.delete('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var authHeader = c.req.header('authorization') || '';
  var currentToken = authHeader.split(' ')[1];
  var currentTokenHash = currentToken ? await sha256Hex(currentToken) : null;

  if (currentTokenHash) {
    await db.execute(
      'DELETE FROM user_sessions WHERE user_id = ? AND token_hash != ?',
      [userId, currentTokenHash]
    );
  } else {
    // If no current token hash available, keep the most recent session
    await db.execute(
      'DELETE FROM user_sessions WHERE user_id = ? AND id NOT IN (SELECT id FROM user_sessions WHERE user_id = ? ORDER BY last_active DESC LIMIT 1)',
      [userId, userId]
    );
  }

  return c.json({ message: '其他会话已清除' });
});

module.exports = router;
