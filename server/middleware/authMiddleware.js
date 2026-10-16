var jwt = require('jsonwebtoken');
var crypto = require('crypto');
var pool = require('../config/database');

function authenticateToken(req, res, next) {
  var authHeader = req.headers['authorization'];
  var token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: '未提供认证令牌' });
  }
  // 审计 M4：显式固定算法为 HS256，防止 alg:none / 算法混淆攻击
  jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }, function(err, decoded) {
    if (err) {
      return res.status(403).json({ error: '令牌无效或已过期' });
    }
    req.userId = decoded.userId;
    req.username = decoded.username;
    req.userRole = decoded.role || 'user';

    // 审计 H3：校验 session 行是否仍存在（实现真正的令牌撤销）。
    // 登出/删 session/封禁后，对应 token_hash 的行被删除，此处查询返回空即拒绝。
    // 原代码只 UPDATE last_active 从不校验行存在，导致 stolen token 7 天内一直可用。
    var tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    pool.execute(
      'SELECT id FROM user_sessions WHERE token_hash = ? AND user_id = ? AND expires_at > NOW() LIMIT 1',
      [tokenHash, decoded.userId]
    ).then(function(result) {
      if (result[0].length === 0) {
        return res.status(401).json({ error: '会话已失效，请重新登录' });
      }
      // Session 有效，异步更新 last_active（不阻塞请求）
      pool.execute(
        'UPDATE user_sessions SET last_active = NOW() WHERE token_hash = ? AND user_id = ?',
        [tokenHash, decoded.userId]
      ).catch(function() {});
      next();
    }).catch(function() {
      res.status(500).json({ error: '会话校验失败' });
    });
  });
}

async function generateToken(userId, username, role, req) {
  var token = jwt.sign(
    { userId: userId, username: username, role: role || 'user' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRY || '7d' }
  );

  // Store session in database
  var tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  var deviceInfo = null;
  var ipAddress = null;
  if (req) {
    var ua = req.headers['user-agent'] || '';
    // Parse user-agent for basic device info
    if (ua.includes('Mobile') || ua.includes('Android') || ua.includes('iPhone')) {
      deviceInfo = 'Mobile';
    } else if (ua.includes('Tablet') || ua.includes('iPad')) {
      deviceInfo = 'Tablet';
    } else {
      deviceInfo = 'Desktop';
    }
    if (ua.includes('Chrome')) deviceInfo += '/Chrome';
    else if (ua.includes('Firefox')) deviceInfo += '/Firefox';
    else if (ua.includes('Safari')) deviceInfo += '/Safari';
    else if (ua.includes('Edge')) deviceInfo += '/Edge';

    // 审计 🟠-5：改用 req.ip（受 trust proxy 设置约束）而非裸读 X-Forwarded-For，
    // TRUST_PROXY 未开启时 XFF 伪造无法污染 session 审计记录
    ipAddress = req.ip || null;
  }

  var expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  // 审计 Q10/A2：必须 await session INSERT。
  // Block 3 的 H3 修复让 authenticateToken 校验 session 行存在——
  // 若此处 INSERT 是 fire-and-forget 且失败，用户登录成功但下个请求会 401"会话已失效"。
  // 现在 await：INSERT 失败则登录失败（向上抛错），而非返回无效 token。
  await pool.execute(
    'INSERT INTO user_sessions (user_id, token_hash, device_info, ip_address, expires_at) VALUES (?, ?, ?, ?, ?)',
    [userId, tokenHash, deviceInfo, ipAddress, expiresAt]
  );

  return token;
}

module.exports = { authenticateToken: authenticateToken, generateToken: generateToken };
