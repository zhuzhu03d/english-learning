var express = require('express');
var bcrypt = require('bcryptjs');
var crypto = require('crypto');
var pool = require('../config/database');
var { authenticateToken, generateToken } = require('../middleware/authMiddleware');
var logger = require('../utils/logger');
var StateService = require('../services/state.service');
var { validatePasswordStrength } = require('../utils/password-policy');

var router = express.Router();

// POST /api/auth/register
router.post('/register', async function(req, res, next) {
  try {
    var username = (req.body.username || '').trim();
    var password = req.body.password || '';

    // Validation
    if (!username || username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: '用户名需要3-20个字符' });
    }
    if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/.test(username)) {
      return res.status(400).json({ error: '用户名只能包含字母、数字、下划线或中文' });
    }
    // 密码策略（审计 🟡-6）：≥8 字符 + 常见弱口令黑名单，与改密/重置三处同口径
    var strength = validatePasswordStrength(password);
    if (!strength.valid) {
      return res.status(400).json({ error: strength.error });
    }

    // Check if user exists
    var [existing] = await pool.execute('SELECT id FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(409).json({ error: '用户名已存在' });
    }

    // Hash password
    var salt = await bcrypt.genSalt(12);
    var hash = await bcrypt.hash(password, salt);

    // Create user
    var [result] = await pool.execute(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [username, hash]
    );
    var userId = result.insertId;

    // Create profile with defaults
    await pool.execute(
      'INSERT INTO user_profiles (user_id) VALUES (?)',
      [userId]
    );

    // Generate token
    var token = await generateToken(userId, username, 'user', req);

    logger.logOperation(userId, 'register', '用户注册', req);

    res.json({
      token: token,
      user: { id: userId, username: username },
      state: null  // New user, no state yet
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async function(req, res, next) {
  try {
    var username = (req.body.username || '').trim();
    var password = req.body.password || '';

    if (!username || !password) {
      return res.status(400).json({ error: '请输入用户名和密码' });
    }

    // Get user
    var [users] = await pool.execute(
      'SELECT id, username, password_hash, legacy_hash, legacy_salt, login_attempts, locked_until, role FROM users WHERE username = ?',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    var user = users[0];

    // Check lockout
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      var waitSec = Math.ceil((new Date(user.locked_until) - new Date()) / 1000);
      return res.status(429).json({ error: '登录尝试过多，请 ' + waitSec + ' 秒后再试' });
    }

    var matched = false;

    // Try bcrypt first
    matched = await bcrypt.compare(password, user.password_hash);

    // 审计 C2：不再接受 FNV-1a 遗留弱哈希作为有效凭证。
    // 遗留账号（legacy_hash 非空）必须通过密码重置流程设置新密码，而非用 32 位弱哈希登录。
    if (!matched && user.legacy_hash) {
      return res.status(401).json({
        error: '该账号使用旧版密码格式，需重置密码后才能登录',
        requirePasswordReset: true
      });
    }

    if (!matched) {
      // Increment login attempts
      var attempts = (user.login_attempts || 0) + 1;
      if (attempts >= 5) {
        // 分段退避（审计 🟡-5）：5-9 次 30 秒；10-19 次 5 分钟；≥20 次 30 分钟。
        // 锁定判定仍读 locked_until（分支上方），此处只负责写入新的锁定时长。
        var lockSeconds = attempts >= 20 ? 1800 : attempts >= 10 ? 300 : 30;
        await pool.execute(
          'UPDATE users SET login_attempts = ?, locked_until = DATE_ADD(NOW(), INTERVAL ? SECOND) WHERE id = ?',
          [attempts, lockSeconds, user.id]
        );
        return res.status(429).json({ error: '登录尝试过多，请 ' + lockSeconds + ' 秒后再试' });
      } else {
        await pool.execute(
          'UPDATE users SET login_attempts = ? WHERE id = ?',
          [attempts, user.id]
        );
      }
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    // Reset login attempts on success
    await pool.execute(
      'UPDATE users SET login_attempts = 0, locked_until = NULL, last_login_at = NOW() WHERE id = ?',
      [user.id]
    );

    // Generate token
    var token = await generateToken(user.id, user.username, user.role || 'user', req);

    logger.logOperation(user.id, 'login', '用户登录', req);

    // Load full state (shared implementation in services/state.service.js)
    var state = await StateService.assembleState(user.id);

    res.json({
      token: token,
      user: { id: user.id, username: user.username, role: user.role || 'user' },
      state: state
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/change-password
router.post('/change-password', authenticateToken, async function(req, res, next) {
  try {
    var oldPassword = req.body.oldPassword || '';
    var newPassword = req.body.newPassword || '';

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ error: '请输入旧密码和新密码' });
    }
    // 密码策略（审计 🟡-6）：与注册/重置三处同口径
    var strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return res.status(400).json({ error: '新' + strength.error });
    }

    var [users] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [req.userId]);
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }

    var matched = await bcrypt.compare(oldPassword, users[0].password_hash);
    if (!matched) {
      return res.status(401).json({ error: '旧密码错误' });
    }

    var newHash = await bcrypt.hash(newPassword, 12);
    await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.userId]);

    // 复审 S1：改密后撤销其他 session（保留当前 token，踢掉可能的被盗 session）
    var currentTokenHash = null;
    var authHeader = req.headers['authorization'];
    var currentToken = authHeader && authHeader.split(' ')[1];
    if (currentToken) currentTokenHash = crypto.createHash('sha256').update(currentToken).digest('hex');
    await pool.execute(
      'DELETE FROM user_sessions WHERE user_id = ? AND token_hash != ?',
      [req.userId, currentTokenHash]
    );

    logger.logOperation(req.userId, 'change_password', '修改密码', req);

    res.json({ message: '密码修改成功' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async function(req, res, next) {
  try {
    var [users] = await pool.execute(
      'SELECT u.id, u.username, u.role, u.created_at, u.last_login_at, p.nickname, p.avatar_emoji FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id WHERE u.id = ?',
      [req.userId]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    var u = users[0];
    res.json({
      user: {
        id: u.id,
        username: u.username,
        role: u.role || 'user',
        nickname: u.nickname,
        avatarEmoji: u.avatar_emoji
      }
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/profile - Update profile (authenticated)
router.put('/profile', authenticateToken, async function(req, res, next) {
  try {
    var nickname = req.body.nickname;
    var avatarEmoji = req.body.avatarEmoji;

    if (nickname !== undefined && (typeof nickname !== 'string' || nickname.length > 30)) {
      return res.status(400).json({ error: '昵称最多30个字符' });
    }
    // 昵称会经排行榜/好友列表下发到其他用户的页面，必须是纯文本（审计 🔴-2）
    if (nickname && !/^[a-zA-Z0-9_\u4e00-\u9fa5·\-\s]+$/.test(nickname)) {
      return res.status(400).json({ error: '昵称只能包含中文、字母、数字、空格、下划线、连字符' });
    }
    if (avatarEmoji !== undefined && (typeof avatarEmoji !== 'string' || avatarEmoji.length > 10)) {
      return res.status(400).json({ error: '头像表情最多10个字符' });
    }
    // 头像表情同样跨用户展示，拒绝标记字符（emoji 本身允许）
    if (avatarEmoji && /[<>"'`]/.test(avatarEmoji)) {
      return res.status(400).json({ error: '头像表情包含非法字符' });
    }

    await pool.execute(
      'UPDATE user_profiles SET nickname = ?, avatar_emoji = ? WHERE user_id = ?',
      [nickname || null, avatarEmoji || null, req.userId]
    );

    logger.logOperation(req.userId, 'update_profile', '更新个人资料', req);

    res.json({ message: '个人资料更新成功' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/account - Delete account (authenticated)
router.delete('/account', authenticateToken, async function(req, res, next) {
  try {
    var password = req.body.password || '';
    if (!password) {
      return res.status(400).json({ error: '请输入密码确认删除' });
    }

    var [users] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [req.userId]);
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }

    var matched = await bcrypt.compare(password, users[0].password_hash);
    if (!matched) {
      return res.status(401).json({ error: '密码错误，无法删除账户' });
    }

    // Log the deletion before actually deleting
    logger.logOperation(req.userId, 'delete_account', '用户主动删除账户', req);

    // Delete user (cascades to all related tables)
    await pool.execute('DELETE FROM users WHERE id = ?', [req.userId]);

    res.json({ message: '账户已成功删除' });
  } catch (err) {
    next(err);
  }
});

// Legacy FNV-1a hash verification
function verifyLegacyHash(password, storedHash, salt) {
  var raw = password + ':' + salt;
  var h = 0x811c9dc5;
  for (var i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  var computed = 'v2$' + salt + '$' + ('00000000' + (h >>> 0).toString(16)).slice(-8);
  return computed === storedHash;
}

// Full state assembly is provided by services/state.service.js (shared with state routes).

// POST /api/auth/logout - 登出当前会话（审计 H3：删 session 行使 token 立即失效）
router.post('/logout', authenticateToken, async function(req, res, next) {
  try {
    var authHeader = req.headers['authorization'];
    var token = authHeader && authHeader.split(' ')[1];
    var tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await pool.execute(
      'DELETE FROM user_sessions WHERE token_hash = ? AND user_id = ?',
      [tokenHash, req.userId]
    );
    logger.logOperation(req.userId, 'logout', '用户登出', req);
    res.json({ message: '已登出' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
