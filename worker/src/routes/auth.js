'use strict';

/* ===== /api/auth 路由 =====
 * 自 server/routes/auth.js 移植（Hono），行为逐端点对齐：
 * register / login / change-password / me / profile / account / logout。
 * 方言差异：DATE_ADD(NOW(), INTERVAL ? SECOND) → datetime('now', ?)；
 * locked_until 为 UTC 字符串，比较经 sqliteDateToMs。
 */

var { Hono } = require('hono');
var { authenticateToken, generateToken } = require('../middleware/auth');
var { createRateLimiter, clientIp } = require('../middleware/ratelimit');
var { hashPassword, verifyPassword } = require('../utils/password');
var { sha256Hex } = require('../utils/jwt');
var { logOperation } = require('../utils/logger');
var { validatePasswordStrength } = require('../utils/password-policy');
var StateService = require('../services/state.service');

var router = new Hono();

/* ===== 限流（Block 12 落地，额度对齐旧栈 rateLimiter.js）=====
 * login：5 次/分钟/IP（旧 loginLimiter）；register：15 次/分钟/IP（旧 authLimiter 同量级）。
 * 实现为内存固定窗口（每 isolate 一份，多实例放大 N 倍），Block 14 切官方
 * Rate Limiting binding（详见 src/middleware/ratelimit.js 选型注释 / wrangler.toml TODO）。
 * 限流器排在 handler 之前、不读请求体，超限请求在业务逻辑前即被 429 短路。 */
var loginLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 5,
  key: function(c) { return 'login:' + clientIp(c); },
  message: '登录尝试过多，请稍后再试'
});
var registerLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  key: function(c) { return 'register:' + clientIp(c); },
  message: '注册请求过于频繁，请稍后再试'
});

/* SQLite datetime('now') 为 UTC 'YYYY-MM-DD HH:MM:SS' 字符串；
 * 锁定比较统一走 UTC 毫秒，避免依赖引擎对非 ISO 格式的解析行为 */
function sqliteDateToMs(s) {
  if (!s) return 0;
  return Date.parse(String(s).replace(' ', 'T') + 'Z') || 0;
}

function requestInfo(c) {
  return { ip: c.req.header('cf-connecting-ip') || null, ua: c.req.header('user-agent') || null };
}

/* POST /api/auth/register */
router.post('/register', registerLimiter, async function(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });
  var username = (body.username || '').trim();
  var password = body.password || '';

  if (!username || username.length < 3 || username.length > 20) {
    return c.json({ error: '用户名需要3-20个字符' }, 400);
  }
  if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/.test(username)) {
    return c.json({ error: '用户名只能包含字母、数字、下划线或中文' }, 400);
  }
  // 密码策略（审计 🟡-6）：与改密/重置三处同口径
  var strength = validatePasswordStrength(password);
  if (!strength.valid) {
    return c.json({ error: strength.error }, 400);
  }

  var existing = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
  if (existing[0].length > 0) {
    return c.json({ error: '用户名已存在' }, 409);
  }

  var hash = await hashPassword(password);
  var ins = await db.execute('INSERT INTO users (username, password_hash) VALUES (?, ?)', [username, hash]);
  var userId = ins[0].insertId;

  await db.execute('INSERT INTO user_profiles (user_id) VALUES (?)', [userId]);

  var token = await generateToken(c, db, userId, username, 'user');
  logOperation(db, userId, 'register', '用户注册', requestInfo(c));

  return c.json({
    token: token,
    user: { id: userId, username: username },
    state: null  // 新用户无状态；state 组装服务归 Block 3
  });
});

/* POST /api/auth/login */
router.post('/login', loginLimiter, async function(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });
  var username = (body.username || '').trim();
  var password = body.password || '';

  if (!username || !password) {
    return c.json({ error: '请输入用户名和密码' }, 400);
  }

  var users = await db.execute(
    'SELECT id, username, password_hash, legacy_hash, legacy_salt, login_attempts, locked_until, role FROM users WHERE username = ?',
    [username]
  );
  if (users[0].length === 0) {
    return c.json({ error: '用户名或密码错误' }, 401);
  }
  var user = users[0][0];

  // 锁定判定（分段退避写入见下方失败分支）
  var lockedUntilMs = sqliteDateToMs(user.locked_until);
  if (lockedUntilMs > Date.now()) {
    var waitSec = Math.ceil((lockedUntilMs - Date.now()) / 1000);
    return c.json({ error: '登录尝试过多，请 ' + waitSec + ' 秒后再试' }, 429);
  }

  var matched = await verifyPassword(password, user.password_hash);

  // 审计 C2：不接受 FNV-1a 遗留弱哈希作为凭证，引导走重置流程
  if (!matched && user.legacy_hash) {
    return c.json({
      error: '该账号使用旧版密码格式，需重置密码后才能登录',
      requirePasswordReset: true
    }, 401);
  }

  if (!matched) {
    var attempts = (user.login_attempts || 0) + 1;
    if (attempts >= 5) {
      // 分段退避（审计 🟡-5）：5-9 次 30s；10-19 次 5min；≥20 次 30min
      var lockSeconds = attempts >= 20 ? 1800 : attempts >= 10 ? 300 : 30;
      await db.execute(
        "UPDATE users SET login_attempts = ?, locked_until = datetime('now', ?) WHERE id = ?",
        [attempts, '+' + lockSeconds + ' seconds', user.id]
      );
      return c.json({ error: '登录尝试过多，请 ' + lockSeconds + ' 秒后再试' }, 429);
    }
    await db.execute('UPDATE users SET login_attempts = ? WHERE id = ?', [attempts, user.id]);
    return c.json({ error: '用户名或密码错误' }, 401);
  }

  await db.execute(
    "UPDATE users SET login_attempts = 0, locked_until = NULL, last_login_at = datetime('now') WHERE id = ?",
    [user.id]
  );

  var token = await generateToken(c, db, user.id, user.username, user.role || 'user');
  logOperation(db, user.id, 'login', '用户登录', requestInfo(c));

  // 全量状态组装（与旧栈一致；首次登录无数据时各查询返回空 → 默认值形态）
  var state = await StateService.assembleState(db, user.id);

  return c.json({
    token: token,
    user: { id: user.id, username: user.username, role: user.role || 'user' },
    state: state
  });
});

/* POST /api/auth/change-password */
router.post('/change-password', authenticateToken, async function(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });
  var oldPassword = body.oldPassword || '';
  var newPassword = body.newPassword || '';

  if (!oldPassword || !newPassword) {
    return c.json({ error: '请输入旧密码和新密码' }, 400);
  }
  var strength = validatePasswordStrength(newPassword);
  if (!strength.valid) {
    return c.json({ error: '新' + strength.error }, 400);
  }

  var userId = c.get('userId');
  var users = await db.execute('SELECT password_hash FROM users WHERE id = ?', [userId]);
  if (!users[0].length) {
    return c.json({ error: '用户不存在' }, 404);
  }
  var matched = await verifyPassword(oldPassword, users[0][0].password_hash);
  if (!matched) {
    return c.json({ error: '旧密码错误' }, 401);
  }

  var newHash = await hashPassword(newPassword);
  await db.execute('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?', [newHash, userId]);

  // 复审 S1：改密后撤销其他 session（保留当前 token）
  var authHeader = c.req.header('authorization') || '';
  var currentToken = authHeader.split(' ')[1];
  var currentTokenHash = currentToken ? await sha256Hex(currentToken) : null;
  await db.execute(
    'DELETE FROM user_sessions WHERE user_id = ? AND token_hash != ?',
    [userId, currentTokenHash]
  );

  logOperation(db, userId, 'change_password', '修改密码', requestInfo(c));
  return c.json({ message: '密码修改成功' });
});

/* GET /api/auth/me */
router.get('/me', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var rows = await db.execute(
    'SELECT u.id, u.username, u.role, u.created_at, u.last_login_at, p.nickname, p.avatar_emoji FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id WHERE u.id = ?',
    [userId]
  );
  if (!rows[0].length) {
    return c.json({ error: '用户不存在' }, 404);
  }
  var u = rows[0][0];
  return c.json({
    user: {
      id: u.id,
      username: u.username,
      role: u.role || 'user',
      nickname: u.nickname,
      avatarEmoji: u.avatar_emoji
    }
  });
});

/* PUT /api/auth/profile */
router.put('/profile', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var body = await c.req.json().catch(function() { return {}; });
  var nickname = body.nickname;
  var avatarEmoji = body.avatarEmoji;

  if (nickname !== undefined && (typeof nickname !== 'string' || nickname.length > 30)) {
    return c.json({ error: '昵称最多30个字符' }, 400);
  }
  // 昵称跨用户下发，必须是纯文本（审计 🔴-2）
  if (nickname && !/^[a-zA-Z0-9_\u4e00-\u9fa5·\-\s]+$/.test(nickname)) {
    return c.json({ error: '昵称只能包含中文、字母、数字、空格、下划线、连字符' }, 400);
  }
  if (avatarEmoji !== undefined && (typeof avatarEmoji !== 'string' || avatarEmoji.length > 10)) {
    return c.json({ error: '头像表情最多10个字符' }, 400);
  }
  if (avatarEmoji && /[<>"'`]/.test(avatarEmoji)) {
    return c.json({ error: '头像表情包含非法字符' }, 400);
  }

  await db.execute(
    'UPDATE user_profiles SET nickname = ?, avatar_emoji = ? WHERE user_id = ?',
    [nickname || null, avatarEmoji || null, userId]
  );

  logOperation(db, userId, 'update_profile', '更新个人资料', requestInfo(c));
  return c.json({ message: '个人资料更新成功' });
});

/* DELETE /api/auth/account */
router.delete('/account', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var body = await c.req.json().catch(function() { return {}; });
  var password = body.password || '';
  if (!password) {
    return c.json({ error: '请输入密码确认删除' }, 400);
  }

  var users = await db.execute('SELECT password_hash FROM users WHERE id = ?', [userId]);
  if (!users[0].length) {
    return c.json({ error: '用户不存在' }, 404);
  }
  var matched = await verifyPassword(password, users[0][0].password_hash);
  if (!matched) {
    return c.json({ error: '密码错误，无法删除账户' }, 401);
  }

  logOperation(db, userId, 'delete_account', '用户主动删除账户', requestInfo(c));
  // FK ON DELETE CASCADE 级联清理（D1 默认启用外键）
  await db.execute('DELETE FROM users WHERE id = ?', [userId]);
  return c.json({ message: '账户已成功删除' });
});

/* POST /api/auth/logout（审计 H3：删 session 行使 token 立即失效） */
router.post('/logout', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var authHeader = c.req.header('authorization') || '';
  var token = authHeader.split(' ')[1];
  var tokenHash = await sha256Hex(token);
  await db.execute(
    'DELETE FROM user_sessions WHERE token_hash = ? AND user_id = ?',
    [tokenHash, userId]
  );
  logOperation(db, userId, 'logout', '用户登出', requestInfo(c));
  return c.json({ message: '已登出' });
});

module.exports = router;
