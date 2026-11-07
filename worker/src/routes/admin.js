'use strict';

/* ===== Admin Routes（自 server/routes/admin.js 移植，Wave2-⑧）=====
 * 七端点：users 列表 / users/:id 详情 / ban / unban / 删号 / stats / logs。
 * 全路由挂 authenticateToken + requireAdmin（DB role 实时校验，审计 H2），
 * 对齐旧栈 server.js 的 app.use('/api/admin', authenticateToken, adminMiddleware, ...)。
 *
 * 方言差异：
 *   - mysql2 LIMIT/OFFSET 字符串绑定缺陷类不复存在，D1 原生数字绑定
 *   - DATE_ADD(NOW(), INTERVAL ? DAY) → 封禁到期时间在 JS 侧以 UTC 毫秒计算后
 *     msToSqlite 落库（locked_until 为 UTC 'YYYY-MM-DD HH:MM:SS' 字符串，登录侧
 *     比较走 sqliteDateToMs，语义与 datetime('now', '+N days') 一致）
 *   - DATE_SUB(NOW(), INTERVAL 7 DAY) → datetime('now', '-7 days')；CURDATE() → date('now')
 *   - 删号级联：D1 与 MySQL 同有 FK ON DELETE CASCADE；admin_actions 先写后删（防 FK）
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var { requireAdmin } = require('../middleware/admin');
var { msToSqlite } = require('../utils/sqlite-date');
var { escapeLike } = require('../utils/escape-like'); // 审计 🟡-3 同款：LIKE 通配符转义成对出现

var router = new Hono();

/* 全路由：认证 + DB role 校验（响应文案逐字对齐 adminMiddleware/adminMiddleware 500 分支） */
router.use('*', authenticateToken, requireAdmin);

// GET /api/admin/users - 用户列表（分页 + 搜索）
router.get('/users', async function(c) {
  var db = c.get('db');

  var page = parseInt(c.req.query('page')) || 1;
  var limit = 20;
  var offset = (page - 1) * limit;
  var search = (c.req.query('search') || '').trim();
  var roleFilter = c.req.query('role');

  var whereClause = 'WHERE 1=1';
  var params = [];

  if (search) {
    whereClause += " AND (u.username LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\')";
    var safeSearch = escapeLike(search);
    params.push('%' + safeSearch + '%', '%' + safeSearch + '%');
  }
  if (roleFilter && ['user', 'admin'].indexOf(roleFilter) !== -1) {
    whereClause += ' AND u.role = ?';
    params.push(roleFilter);
  }

  var users = await db.execute(
    `SELECT u.id, u.username, u.email, u.role, u.email_verified, u.created_at, u.last_login_at,
            u.login_attempts, u.locked_until, p.xp, p.level, p.streak
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     ${whereClause}
     ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
    params.concat([limit, offset])
  );
  var count = await db.execute(
    'SELECT COUNT(*) as total FROM users u ' + whereClause,
    params
  );

  return c.json({
    users: users[0].map(function(u) {
      return {
        id: u.id,
        username: u.username,
        email: u.email,
        role: u.role,
        emailVerified: !!u.email_verified,
        createdAt: u.created_at,
        lastLoginAt: u.last_login_at,
        loginAttempts: u.login_attempts,
        lockedUntil: u.locked_until,
        xp: u.xp || 0,
        level: u.level || 1,
        streak: u.streak || 0
      };
    }),
    total: count[0][0].total,
    page: page
  });
});

// GET /api/admin/users/:id - 用户详情
router.get('/users/:id', async function(c) {
  var db = c.get('db');

  var userId = parseInt(c.req.param('id'));
  // 审计 H1：显式列名，排除 password_hash/legacy_hash/legacy_salt/glm_api_key_enc 等敏感字段
  var users = await db.execute(
    `SELECT u.id, u.username, u.email, u.role, u.email_verified, u.created_at, u.last_login_at,
            u.login_attempts, u.locked_until, p.xp, p.level, p.streak, p.nickname, p.avatar_emoji
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE u.id = ?`,
    [userId]
  );
  if (users[0].length === 0) {
    return c.json({ error: '用户不存在' }, 404);
  }
  var u = users[0][0];
  return c.json({
    user: {
      id: u.id,
      username: u.username,
      email: u.email,
      role: u.role,
      emailVerified: !!u.email_verified,
      createdAt: u.created_at,
      lastLoginAt: u.last_login_at,
      loginAttempts: u.login_attempts,
      lockedUntil: u.locked_until,
      xp: u.xp || 0,
      level: u.level || 1,
      streak: u.streak || 0,
      nickname: u.nickname,
      avatarEmoji: u.avatar_emoji
    }
  });
});

// POST /api/admin/users/:id/ban - 封禁用户
router.post('/users/:id/ban', async function(c) {
  var db = c.get('db');
  var adminId = c.get('userId');

  var userId = parseInt(c.req.param('id'));
  if (userId == adminId) {
    return c.json({ error: '不能封禁自己' }, 400);
  }

  var body = await c.req.json().catch(function() { return {}; });
  var reason = (body.reason || '').trim();
  // 钳制到 [1, 3650] 天：负数/0 归 1（不再产生过去时间的 locked_until），
  // 超大值归 3650（防 banDays*86400000 溢出/RangeError 与 10 年起步的失控封禁）
  var banDays = Math.min(3650, Math.max(1, parseInt(body.days) || 30));

  // 目标存在性校验（ban/unban 与 delete 行为对齐；此前零命中也返回 200）
  var target = (await db.execute('SELECT id FROM users WHERE id = ?', [userId]))[0];
  if (!target.length) {
    return c.json({ error: '用户不存在' }, 404);
  }

  await db.execute(
    'UPDATE users SET locked_until = ?, login_attempts = 5 WHERE id = ?',
    [msToSqlite(Date.now() + banDays * 24 * 60 * 60 * 1000), userId]
  );
  // 复审 S1：封禁后撤销该用户全部 session（立即生效，不让旧 token 用到过期）
  await db.execute('DELETE FROM user_sessions WHERE user_id = ?', [userId]);

  // 记录管理员操作
  await db.execute(
    'INSERT INTO admin_actions (admin_id, target_user_id, action, detail) VALUES (?, ?, ?, ?)',
    [adminId, userId, 'ban_user', '封禁 ' + banDays + ' 天. 原因: ' + (reason || '未提供')]
  );

  return c.json({ message: '用户已封禁' });
});

// POST /api/admin/users/:id/unban - 解封用户
router.post('/users/:id/unban', async function(c) {
  var db = c.get('db');
  var adminId = c.get('userId');

  var userId = parseInt(c.req.param('id'));

  // 目标存在性校验（与 ban/delete 行为对齐）
  var target = (await db.execute('SELECT id FROM users WHERE id = ?', [userId]))[0];
  if (!target.length) {
    return c.json({ error: '用户不存在' }, 404);
  }

  await db.execute(
    'UPDATE users SET locked_until = NULL, login_attempts = 0 WHERE id = ?',
    [userId]
  );

  await db.execute(
    'INSERT INTO admin_actions (admin_id, target_user_id, action, detail) VALUES (?, ?, ?, ?)',
    [adminId, userId, 'unban_user', '解除封禁']
  );

  return c.json({ message: '用户已解封' });
});

// DELETE /api/admin/users/:id - 强制删除用户
router.delete('/users/:id', async function(c) {
  var db = c.get('db');
  var adminId = c.get('userId');

  var userId = parseInt(c.req.param('id'));
  if (userId == adminId) {
    return c.json({ error: '不能删除自己的账号（请使用账户删除功能）' }, 400);
  }

  // 删除会因外键约束级联清理关联数据
  // 在删除用户之前先记录管理员操作（避免 FK 问题）
  await db.execute(
    'INSERT INTO admin_actions (admin_id, target_user_id, action, detail) VALUES (?, ?, ?, ?)',
    [adminId, null, 'delete_user', '强制删除用户 ID: ' + userId]
  );

  var result = await db.execute('DELETE FROM users WHERE id = ?', [userId]);
  if (result[0].affectedRows === 0) {
    return c.json({ error: '用户不存在' }, 404);
  }

  return c.json({ message: '用户已删除' });
});

// GET /api/admin/stats - 平台统计
router.get('/stats', async function(c) {
  var db = c.get('db');

  var userCount = await db.execute(
    "SELECT COUNT(*) as total, SUM(CASE WHEN role='admin' THEN 1 ELSE 0 END) as admins, SUM(CASE WHEN created_at >= datetime('now', '-7 days') THEN 1 ELSE 0 END) as new_week FROM users"
  );
  var activeToday = await db.execute(
    "SELECT COUNT(DISTINCT user_id) as active_today FROM daily_xp_records WHERE date = date('now')"
  );
  var activeWeek = await db.execute(
    "SELECT COUNT(DISTINCT user_id) as active_week FROM daily_xp_records WHERE date >= date('now', '-7 days')"
  );
  var totalXp = await db.execute('SELECT COALESCE(SUM(xp_earned), 0) as total_xp FROM daily_xp_records');
  var totalQuestions = await db.execute('SELECT COALESCE(SUM(questions), 0) as total_questions FROM daily_xp_records');

  return c.json({
    totalUsers: userCount[0][0].total || 0,
    adminUsers: userCount[0][0].admins || 0,
    newUsersThisWeek: userCount[0][0].new_week || 0,
    activeUsersToday: activeToday[0][0].active_today || 0,
    activeUsersThisWeek: activeWeek[0][0].active_week || 0,
    totalXPEarned: totalXp[0][0].total_xp || 0,
    totalQuestionsAnswered: totalQuestions[0][0].total_questions || 0
  });
});

// GET /api/admin/logs - 全部操作日志（支持筛选）
router.get('/logs', async function(c) {
  var db = c.get('db');

  var page = parseInt(c.req.query('page')) || 1;
  var limit = 50;
  var offset = (page - 1) * limit;
  var actionFilter = c.req.query('action');
  var userIdFilter = c.req.query('userId');

  var whereClause = 'WHERE 1=1';
  var params = [];

  if (actionFilter) {
    whereClause += " AND action LIKE ? ESCAPE '\\'";
    params.push('%' + escapeLike(actionFilter) + '%');
  }
  if (userIdFilter) {
    whereClause += ' AND user_id = ?';
    params.push(parseInt(userIdFilter));
  }

  var logs = await db.execute(
    'SELECT * FROM operation_logs ' + whereClause + ' ORDER BY created_at DESC LIMIT ? OFFSET ?',
    params.concat([limit, offset])
  );
  var count = await db.execute(
    'SELECT COUNT(*) as total FROM operation_logs ' + whereClause,
    params
  );

  return c.json({
    logs: logs[0],
    total: count[0][0].total,
    page: page
  });
});

module.exports = router;
