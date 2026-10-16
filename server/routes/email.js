var express = require('express');
var crypto = require('crypto');
var bcrypt = require('bcryptjs');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sendMail } = require('../utils/mailer');
var logger = require('../utils/logger');
var { validatePasswordStrength } = require('../utils/password-policy');

var router = express.Router();

// POST /api/email/bind - Bind email address (authenticated)
router.post('/bind', authenticateToken, async function(req, res, next) {
  try {
    var email = (req.body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: '请输入有效的邮箱地址' });
    }

    // Check if email is already used by another user.
    // 审计 🟡-17（防枚举）：冲突时不再回 409"已被其他用户绑定"，改为与成功一致的
    // 响应文案（不发邮件、不写库），避免借此探测某邮箱是否已被注册。
    var [existing] = await pool.execute('SELECT id FROM users WHERE email = ? AND id != ?', [email, req.userId]);
    var emailTaken = existing.length > 0;

    if (!emailTaken) {
      // Generate token
      var token = crypto.randomBytes(32).toString('hex');
      var tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      var expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      // Store token and update email
      // （审计 🟡-17 遗留：email 仍在验证前写入 users，验证成功前不占用唯一性的
      // 完整方案需 pending_email 暂存列，改动大列遗留；此处至少保证冲突路径零写入。）
      await pool.execute(
        'INSERT INTO email_verification_tokens (user_id, token_hash, type, expires_at) VALUES (?, ?, ?, ?)',
        [req.userId, tokenHash, 'verify_email', expiresAt]
      );
      await pool.execute('UPDATE users SET email = ?, email_verified = 0 WHERE id = ?', [email, req.userId]);

      // Send simulated verification email
      var verifyUrl = (process.env.APP_URL || 'http://localhost:3000') + '/verify-email?token=' + token;
      await sendMail(email, '验证您的邮箱地址',
        '<p>您好！</p><p>请点击以下链接验证您的邮箱：</p>' +
        '<p><a href="' + verifyUrl + '">' + verifyUrl + '</a></p>' +
        '<p>此链接24小时内有效。</p>'
      );

      logger.logOperation(req.userId, 'bind_email', '绑定邮箱: ' + email, req);
    }

    res.json({ message: '验证邮件已发送，请查收' });
  } catch (err) { next(err); }
});

// POST /api/email/verify - Verify email token
router.post('/verify', async function(req, res, next) {
  try {
    var token = req.body.token;
    if (!token) {
      return res.status(400).json({ error: '请提供验证令牌' });
    }

    var tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    var [tokens] = await pool.execute(
      'SELECT * FROM email_verification_tokens WHERE token_hash = ? AND type = ? AND used_at IS NULL AND expires_at > NOW()',
      [tokenHash, 'verify_email']
    );

    if (tokens.length === 0) {
      return res.status(400).json({ error: '验证令牌无效或已过期' });
    }

    var t = tokens[0];

    // Mark token as used
    await pool.execute('UPDATE email_verification_tokens SET used_at = NOW() WHERE id = ?', [t.id]);

    // Verify email
    await pool.execute('UPDATE users SET email_verified = 1 WHERE id = ?', [t.user_id]);

    logger.logOperation(t.user_id, 'verify_email', '邮箱验证成功', null);

    res.json({ message: '邮箱验证成功' });
  } catch (err) { next(err); }
});

// POST /api/email/forgot-password - Request password reset
router.post('/forgot-password', async function(req, res, next) {
  try {
    var email = (req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ error: '请输入邮箱地址' });
    }

    var [users] = await pool.execute('SELECT id, username FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      // Don't reveal whether email exists
      return res.json({ message: '如果该邮箱已注册，重置邮件将发送到您的邮箱' });
    }

    var user = users[0];

    // Generate token
    var token = crypto.randomBytes(32).toString('hex');
    var tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    var expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await pool.execute(
      'INSERT INTO email_verification_tokens (user_id, token_hash, type, expires_at) VALUES (?, ?, ?, ?)',
      [user.id, tokenHash, 'reset_password', expiresAt]
    );

    // Send simulated reset email
    var resetUrl = (process.env.APP_URL || 'http://localhost:3000') + '/reset-password?token=' + token;
    await sendMail(email, '重置您的密码',
      '<p>您好 ' + user.username + '！</p><p>请点击以下链接重置密码：</p>' +
      '<p><a href="' + resetUrl + '">' + resetUrl + '</a></p>' +
      '<p>此链接24小时内有效。如果您没有请求重置密码，请忽略此邮件。</p>'
    );

    // 审计 L1：日志不记录完整邮箱（PII 扩散），只记脱敏前缀
    var maskedEmail = email ? email.charAt(0) + '***@' + email.split('@')[1] : '';
    logger.logOperation(user.id, 'forgot_password', '请求密码重置: ' + maskedEmail, null);

    res.json({ message: '重置邮件已发送，请查收' });
  } catch (err) { next(err); }
});

// POST /api/email/reset-password - Reset password with token
router.post('/reset-password', async function(req, res, next) {
  try {
    var token = req.body.token;
    var newPassword = req.body.newPassword;

    if (!token) {
      return res.status(400).json({ error: '请提供重置令牌' });
    }
    // 密码策略（审计 🟡-6）：与注册/改密三处同口径
    var strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return res.status(400).json({ error: '新' + strength.error });
    }

    var tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Use transaction to prevent race condition on token reuse
    var conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      var [tokens] = await conn.execute(
        'SELECT * FROM email_verification_tokens WHERE token_hash = ? AND type = ? AND used_at IS NULL AND expires_at > NOW() FOR UPDATE',
        [tokenHash, 'reset_password']
      );

      if (tokens.length === 0) {
        await conn.rollback();
        return res.status(400).json({ error: '重置令牌无效或已过期' });
      }

      var t = tokens[0];

      // Hash new password
      var newHash = await bcrypt.hash(newPassword, 12);

      // Update password and mark token as used atomically
      await conn.execute('UPDATE users SET password_hash = ?, login_attempts = 0, locked_until = NULL WHERE id = ?', [newHash, t.user_id]);
      await conn.execute('UPDATE email_verification_tokens SET used_at = NOW() WHERE id = ?', [t.id]);
      // 复审 S1：重置密码后撤销全部 session（强制重新登录）
      await conn.execute('DELETE FROM user_sessions WHERE user_id = ?', [t.user_id]);

      await conn.commit();

      logger.logOperation(t.user_id, 'reset_password', '密码重置成功', null);

      res.json({ message: '密码重置成功，请使用新密码登录' });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) { next(err); }
});

// GET /api/email/status - Get email status (authenticated)
router.get('/status', authenticateToken, async function(req, res, next) {
  try {
    var [users] = await pool.execute('SELECT email, email_verified FROM users WHERE id = ?', [req.userId]);
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    var u = users[0];
    res.json({
      email: u.email,
      emailVerified: !!u.email_verified
    });
  } catch (err) { next(err); }
});

module.exports = router;
