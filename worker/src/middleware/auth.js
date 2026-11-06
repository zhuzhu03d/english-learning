'use strict';

/* ===== 认证中间件 + 签发 =====
 * 自 server/middleware/authMiddleware.js 移植，行为对齐：
 *   - authenticateToken：Bearer token → HS256 校验（审计 M4）→ session 行存在性
 *     校验（审计 H3：登出/撤销即刻生效）→ 异步刷新 last_active
 *   - generateToken：签发 + await session INSERT（审计 Q10/A2：INSERT 失败即登录失败）
 * 差异：req.ip → CF-Connecting-IP；JWT_EXPIRY → env.JWT_EXPIRY_SECONDS（默认 7d）。
 */

var { signToken, verifyToken, sha256Hex } = require('../utils/jwt');

function detectDeviceInfo(ua) {
  var deviceInfo = 'Desktop';
  if (/Mobile|Android|iPhone/.test(ua)) deviceInfo = 'Mobile';
  else if (/Tablet|iPad/.test(ua)) deviceInfo = 'Tablet';
  if (/Chrome/.test(ua)) deviceInfo += '/Chrome';
  else if (/Firefox/.test(ua)) deviceInfo += '/Firefox';
  else if (/Safari/.test(ua)) deviceInfo += '/Safari';
  else if (/Edge/.test(ua)) deviceInfo += '/Edge';
  return deviceInfo;
}

/* Hono 中间件：c.set('userId'/'username'/'userRole') 供路由读取 */
async function authenticateToken(c, next) {
  var authHeader = c.req.header('authorization') || '';
  var token = authHeader.split(' ')[1];
  if (!token) {
    return c.json({ error: '未提供认证令牌' }, 401);
  }
  var decoded = await verifyToken(token, c.env.JWT_SECRET);
  if (!decoded) {
    return c.json({ error: '令牌无效或已过期' }, 403);
  }
  var db = c.get('db');
  var tokenHash = await sha256Hex(token);
  var result = await db.execute(
    "SELECT id FROM user_sessions WHERE token_hash = ? AND user_id = ? AND expires_at > datetime('now') LIMIT 1",
    [tokenHash, decoded.userId]
  );
  if (!result[0].length) {
    return c.json({ error: '会话已失效，请重新登录' }, 401);
  }
  // 异步刷新 last_active（不阻塞；失败可容忍，同旧栈）
  db.execute(
    "UPDATE user_sessions SET last_active = datetime('now') WHERE token_hash = ? AND user_id = ?",
    [tokenHash, decoded.userId]
  ).catch(function() {});

  c.set('userId', decoded.userId);
  c.set('username', decoded.username);
  c.set('userRole', decoded.role || 'user');
  await next();
}

async function generateToken(c, db, userId, username, role) {
  var expirySeconds = parseInt(c.env.JWT_EXPIRY_SECONDS, 10) || 7 * 24 * 60 * 60;
  var token = await signToken(
    { userId: userId, username: username, role: role || 'user' },
    c.env.JWT_SECRET,
    expirySeconds
  );

  var tokenHash = await sha256Hex(token);
  var ua = c.req.header('user-agent') || '';
  // CF-Connecting-IP 由边缘写入，客户端伪造会被覆盖（审计 🟠-5 的 Workers 等价物）
  var ipAddress = c.req.header('cf-connecting-ip') || null;

  await db.execute(
    "INSERT INTO user_sessions (user_id, token_hash, device_info, ip_address, expires_at) VALUES (?, ?, ?, ?, datetime('now', ?))",
    [userId, tokenHash, detectDeviceInfo(ua), ipAddress, '+' + expirySeconds + ' seconds']
  );

  return token;
}

module.exports = { authenticateToken: authenticateToken, generateToken: generateToken, detectDeviceInfo: detectDeviceInfo };
