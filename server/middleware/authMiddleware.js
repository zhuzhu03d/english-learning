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

    // Update session last_active
    var tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    pool.execute(
      'UPDATE user_sessions SET last_active = NOW() WHERE token_hash = ? AND user_id = ?',
      [tokenHash, decoded.userId]
    ).catch(function() {});

    next();
  });
}

function generateToken(userId, username, role, req) {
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

    ipAddress = req.headers['x-forwarded-for'] || req.connection.remoteAddress || null;
  }

  var expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  pool.execute(
    'INSERT INTO user_sessions (user_id, token_hash, device_info, ip_address, expires_at) VALUES (?, ?, ?, ?, ?)',
    [userId, tokenHash, deviceInfo, ipAddress, expiresAt]
  ).catch(function(err) { console.warn('Session save error:', err.message); });

  return token;
}

module.exports = { authenticateToken: authenticateToken, generateToken: generateToken };
