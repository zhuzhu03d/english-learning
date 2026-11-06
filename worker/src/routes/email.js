'use strict';

/* ===== Email Routes（自 server/routes/email.js 移植，Wave2-⑧）=====
 * 五端点：bind / verify / forgot-password / reset-password / status。
 * token 生成 / sha256 入库 / 24h 过期 / 一次性使用逻辑照旧栈；唯一变化是
 * "发信"一步走 utils/mailer.js（Resend）——RESEND_TOKEN 未配置时 bind 与
 * forgot-password 返回 503 {error:'邮件服务未配置（管理员尚未接入 Resend）'}，
 * 其余 DB 逻辑不受影响（token 已入库、email 已预写，桩激活前即可验证全链路）。
 *
 * 差异备案：
 *   - crypto.randomBytes/createHash → WebCrypto getRandomValues + utils/jwt.sha256Hex
 *   - bcrypt → utils/password.js PBKDF2（hashPassword，格式自描述可平滑迁移）
 *   - 旧栈 reset-password 的 MySQL 事务（SELECT ... FOR UPDATE 防令牌复用竞态）
 *     → D1 无交互式事务，改乐观并发：条件 UPDATE ... AND used_at IS NULL 抢占，
 *     affectedRows===0 视为令牌已被消费（Wave 1 事务重设计范式）
 *   - process.env.APP_URL → c.env.APP_URL（缺省同旧栈 http://localhost:3000）
 *   - 限流未移植：Workers Rate Limiting 由 Block 12 统一挂载
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var { sha256Hex } = require('../utils/jwt');
var { hashPassword } = require('../utils/password');
var { sendMail } = require('../utils/mailer');
var { logOperation } = require('../utils/logger');
var { validatePasswordStrength } = require('../utils/password-policy');
var { msToSqlite } = require('../utils/sqlite-date');

var router = new Hono();

var TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function requestInfo(c) {
  return { ip: c.req.header('cf-connecting-ip') || null, ua: c.req.header('user-agent') || null };
}

/* 32 随机字节的 hex（等价旧栈 crypto.randomBytes(32).toString('hex')） */
function randomToken() {
  var bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  var out = '';
  for (var i = 0; i < bytes.length; i++) {
    out += ('0' + bytes[i].toString(16)).slice(-2);
  }
  return out;
}

/* 发信统一出口：桩未配置 → 503 明确文案（MAIL_NOT_CONFIGURED）；
 * 其余发信失败照旧栈语义冒泡为 500（交 app.onError） */
async function deliver(c, to, subject, html) {
  try {
    await sendMail(to, subject, html, c.env);
  } catch (err) {
    if (err && err.code === 'MAIL_NOT_CONFIGURED') {
      return c.json({ error: '邮件服务未配置（管理员尚未接入 Resend）' }, 503);
    }
    throw err;
  }
  return null;
}

// POST /api/email/bind - Bind email address (authenticated)
router.post('/bind', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var body = await c.req.json().catch(function() { return {}; });

  var email = (body.email || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: '请输入有效的邮箱地址' }, 400);
  }

  // Check if email is already used by another user.
  // 审计 🟡-17（防枚举）：冲突时不再回 409"已被其他用户绑定"，改为与成功一致的
  // 响应文案（不发邮件、不写库），避免借此探测某邮箱是否已被注册。
  var existing = await db.execute('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId]);
  var emailTaken = existing[0].length > 0;

  if (!emailTaken) {
    // Generate token
    var token = randomToken();
    var tokenHash = await sha256Hex(token);
    var expiresAt = msToSqlite(Date.now() + TOKEN_TTL_MS);

    // Store token and update email
    // （审计 🟡-17 遗留：email 仍在验证前写入 users，验证成功前不占用唯一性的
    // 完整方案需 pending_email 暂存列，改动大列遗留；此处至少保证冲突路径零写入。）
    await db.execute(
      'INSERT INTO email_verification_tokens (user_id, token_hash, type, expires_at) VALUES (?, ?, ?, ?)',
      [userId, tokenHash, 'verify_email', expiresAt]
    );
    await db.execute('UPDATE users SET email = ?, email_verified = 0 WHERE id = ?', [email, userId]);

    // Send verification email（未配置 Resend 时此处 503 桩文案，DB 写入不受影响）
    var verifyUrl = (c.env.APP_URL || 'http://localhost:3000') + '/verify-email?token=' + token;
    var stub = await deliver(c, email, '验证您的邮箱地址',
      '<p>您好！</p><p>请点击以下链接验证您的邮箱：</p>' +
      '<p><a href="' + verifyUrl + '">' + verifyUrl + '</a></p>' +
      '<p>此链接24小时内有效。</p>'
    );
    if (stub) return stub;

    logOperation(db, userId, 'bind_email', '绑定邮箱: ' + email, requestInfo(c));
  }

  return c.json({ message: '验证邮件已发送，请查收' });
});

// POST /api/email/verify - Verify email token
router.post('/verify', async function(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });

  var token = body.token;
  if (!token) {
    return c.json({ error: '请提供验证令牌' }, 400);
  }

  var tokenHash = await sha256Hex(token);

  var tokens = await db.execute(
    "SELECT * FROM email_verification_tokens WHERE token_hash = ? AND type = 'verify_email' AND used_at IS NULL AND expires_at > datetime('now')",
    [tokenHash]
  );

  if (tokens[0].length === 0) {
    return c.json({ error: '验证令牌无效或已过期' }, 400);
  }

  var t = tokens[0][0];

  // Mark token as used
  await db.execute("UPDATE email_verification_tokens SET used_at = datetime('now') WHERE id = ?", [t.id]);

  // Verify email
  await db.execute('UPDATE users SET email_verified = 1 WHERE id = ?', [t.user_id]);

  logOperation(db, t.user_id, 'verify_email', '邮箱验证成功', null);

  return c.json({ message: '邮箱验证成功' });
});

// POST /api/email/forgot-password - Request password reset
router.post('/forgot-password', async function(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });

  var email = (body.email || '').trim().toLowerCase();
  if (!email) {
    return c.json({ error: '请输入邮箱地址' }, 400);
  }

  var users = await db.execute('SELECT id, username FROM users WHERE email = ?', [email]);
  if (users[0].length === 0) {
    // Don't reveal whether email exists
    return c.json({ message: '如果该邮箱已注册，重置邮件将发送到您的邮箱' });
  }

  var user = users[0][0];

  // Generate token
  var token = randomToken();
  var tokenHash = await sha256Hex(token);
  var expiresAt = msToSqlite(Date.now() + TOKEN_TTL_MS);

  await db.execute(
    'INSERT INTO email_verification_tokens (user_id, token_hash, type, expires_at) VALUES (?, ?, ?, ?)',
    [user.id, tokenHash, 'reset_password', expiresAt]
  );

  // Send simulated reset email（未配置 Resend 时此处 503 桩文案）
  var resetUrl = (c.env.APP_URL || 'http://localhost:3000') + '/reset-password?token=' + token;
  var stub = await deliver(c, email, '重置您的密码',
    '<p>您好 ' + user.username + '！</p><p>请点击以下链接重置密码：</p>' +
    '<p><a href="' + resetUrl + '">' + resetUrl + '</a></p>' +
    '<p>此链接24小时内有效。如果您没有请求重置密码，请忽略此邮件。</p>'
  );
  if (stub) return stub;

  // 审计 L1：日志不记录完整邮箱（PII 扩散），只记脱敏前缀
  var maskedEmail = email ? email.charAt(0) + '***@' + email.split('@')[1] : '';
  logOperation(db, user.id, 'forgot_password', '请求密码重置: ' + maskedEmail, null);

  return c.json({ message: '重置邮件已发送，请查收' });
});

// POST /api/email/reset-password - Reset password with token
router.post('/reset-password', async function(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });

  var token = body.token;
  var newPassword = body.newPassword;

  if (!token) {
    return c.json({ error: '请提供重置令牌' }, 400);
  }
  // 密码策略（审计 🟡-6）：与注册/改密三处同口径
  var strength = validatePasswordStrength(newPassword);
  if (!strength.valid) {
    return c.json({ error: '新' + strength.error }, 400);
  }

  var tokenHash = await sha256Hex(token);

  var tokens = await db.execute(
    "SELECT * FROM email_verification_tokens WHERE token_hash = ? AND type = 'reset_password' AND used_at IS NULL AND expires_at > datetime('now')",
    [tokenHash]
  );

  if (tokens[0].length === 0) {
    return c.json({ error: '重置令牌无效或已过期' }, 400);
  }

  var t = tokens[0][0];

  // Hash new password
  var newHash = await hashPassword(newPassword);

  // Update password and mark token as used atomically.
  // 旧栈 MySQL 事务 + FOR UPDATE → D1 乐观并发：先条件抢占令牌（一次性使用的
  // 唯一写入口），affectedRows===0 说明并发方已消费，拒绝；随后补齐改密与撤会话。
  var claim = await db.execute(
    'UPDATE email_verification_tokens SET used_at = datetime(\'now\') WHERE id = ? AND used_at IS NULL',
    [t.id]
  );
  if (claim[0].affectedRows === 0) {
    return c.json({ error: '重置令牌无效或已过期' }, 400);
  }

  await db.execute(
    'UPDATE users SET password_hash = ?, login_attempts = 0, locked_until = NULL WHERE id = ?',
    [newHash, t.user_id]
  );
  // 复审 S1：重置密码后撤销全部 session（强制重新登录）
  await db.execute('DELETE FROM user_sessions WHERE user_id = ?', [t.user_id]);

  logOperation(db, t.user_id, 'reset_password', '密码重置成功', null);

  return c.json({ message: '密码重置成功，请使用新密码登录' });
});

// GET /api/email/status - Get email status (authenticated)
router.get('/status', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var users = await db.execute('SELECT email, email_verified FROM users WHERE id = ?', [userId]);
  if (users[0].length === 0) {
    return c.json({ error: '用户不存在' }, 404);
  }
  var u = users[0][0];
  return c.json({
    email: u.email,
    emailVerified: !!u.email_verified
  });
});

module.exports = router;
