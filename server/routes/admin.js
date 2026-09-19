var express = require('express');
var bcrypt = require('bcryptjs');
var pool = require('../config/database');
var router = express.Router();

// GET /api/admin/users - List users with pagination and search
router.get('/users', async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = 20;
    var offset = (page - 1) * limit;
    var search = (req.query.search || '').trim();
    var roleFilter = req.query.role;

    var whereClause = 'WHERE 1=1';
    var params = [];

    if (search) {
      whereClause += ' AND (u.username LIKE ? OR u.email LIKE ?)';
      params.push('%' + search + '%', '%' + search + '%');
    }
    if (roleFilter && ['user', 'admin'].indexOf(roleFilter) !== -1) {
      whereClause += ' AND u.role = ?';
      params.push(roleFilter);
    }

    // mysql2 预编译协议下 LIMIT/OFFSET 的参数须以字符串绑定（数字会报
    // ER_WRONG_ARGUMENTS / Incorrect arguments to mysqld_stmt_execute）
    var [users] = await pool.execute(
      `SELECT u.id, u.username, u.email, u.role, u.email_verified, u.created_at, u.last_login_at,
              u.login_attempts, u.locked_until, p.xp, p.level, p.streak
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       ${whereClause}
       ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
      params.concat([String(limit), String(offset)])
    );
    var [count] = await pool.execute(
      'SELECT COUNT(*) as total FROM users u ' + whereClause,
      params
    );

    res.json({
      users: users.map(function(u) {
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
      total: count[0].total,
      page: page
    });
  } catch (err) { next(err); }
});

// GET /api/admin/users/:id - User detail
router.get('/users/:id', async function(req, res, next) {
  try {
    var userId = parseInt(req.params.id);
    // 审计 H1：显式列名，排除 password_hash/legacy_hash/legacy_salt/glm_api_key_enc 等敏感字段
    var [users] = await pool.execute(
      `SELECT u.id, u.username, u.email, u.role, u.email_verified, u.created_at, u.last_login_at,
              u.login_attempts, u.locked_until, p.xp, p.level, p.streak, p.nickname, p.avatar_emoji
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = ?`,
      [userId]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    var u = users[0];
    res.json({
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
  } catch (err) { next(err); }
});

// POST /api/admin/users/:id/ban - Ban user
router.post('/users/:id/ban', async function(req, res, next) {
  try {
    var userId = parseInt(req.params.id);
    if (userId == req.userId) {
      return res.status(400).json({ error: '不能封禁自己' });
    }

    var reason = (req.body.reason || '').trim();
    var banDays = parseInt(req.body.days) || 30;

    await pool.execute(
      'UPDATE users SET locked_until = DATE_ADD(NOW(), INTERVAL ? DAY), login_attempts = 5 WHERE id = ?',
      [banDays, userId]
    );
    // 复审 S1：封禁后撤销该用户全部 session（立即生效，不让旧 token 用到过期）
    await pool.execute('DELETE FROM user_sessions WHERE user_id = ?', [userId]);

    // Log admin action
    await pool.execute(
      'INSERT INTO admin_actions (admin_id, target_user_id, action, detail) VALUES (?, ?, ?, ?)',
      [req.userId, userId, 'ban_user', '封禁 ' + banDays + ' 天. 原因: ' + (reason || '未提供')]
    );

    res.json({ message: '用户已封禁' });
  } catch (err) { next(err); }
});

// POST /api/admin/users/:id/unban - Unban user
router.post('/users/:id/unban', async function(req, res, next) {
  try {
    var userId = parseInt(req.params.id);
    await pool.execute(
      'UPDATE users SET locked_until = NULL, login_attempts = 0 WHERE id = ?',
      [userId]
    );

    await pool.execute(
      'INSERT INTO admin_actions (admin_id, target_user_id, action, detail) VALUES (?, ?, ?, ?)',
      [req.userId, userId, 'unban_user', '解除封禁']
    );

    res.json({ message: '用户已解封' });
  } catch (err) { next(err); }
});

// DELETE /api/admin/users/:id - Force delete user
router.delete('/users/:id', async function(req, res, next) {
  try {
    var userId = parseInt(req.params.id);
    if (userId == req.userId) {
      return res.status(400).json({ error: '不能删除自己的账号（请使用账户删除功能）' });
    }

    // Delete will cascade due to foreign keys
    // Log admin action BEFORE deleting user (to avoid FK issues)
    await pool.execute(
      'INSERT INTO admin_actions (admin_id, target_user_id, action, detail) VALUES (?, ?, ?, ?)',
      [req.userId, null, 'delete_user', '强制删除用户 ID: ' + userId]
    );

    var [result] = await pool.execute('DELETE FROM users WHERE id = ?', [userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }

    res.json({ message: '用户已删除' });
  } catch (err) { next(err); }
});

// GET /api/admin/stats - Platform stats
router.get('/stats', async function(req, res, next) {
  try {
    var [userCount] = await pool.execute(
      "SELECT COUNT(*) as total, SUM(CASE WHEN role='admin' THEN 1 ELSE 0 END) as admins, SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) as new_week FROM users"
    );
    var [activeToday] = await pool.execute(
      'SELECT COUNT(DISTINCT user_id) as active_today FROM daily_xp_records WHERE date = CURDATE()'
    );
    var [activeWeek] = await pool.execute(
      'SELECT COUNT(DISTINCT user_id) as active_week FROM daily_xp_records WHERE date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)'
    );
    var [totalXp] = await pool.execute('SELECT COALESCE(SUM(xp_earned), 0) as total_xp FROM daily_xp_records');
    var [totalQuestions] = await pool.execute('SELECT COALESCE(SUM(questions), 0) as total_questions FROM daily_xp_records');

    res.json({
      totalUsers: userCount[0].total || 0,
      adminUsers: userCount[0].admins || 0,
      newUsersThisWeek: userCount[0].new_week || 0,
      activeUsersToday: activeToday[0].active_today || 0,
      activeUsersThisWeek: activeWeek[0].active_week || 0,
      totalXPEarned: totalXp[0].total_xp || 0,
      totalQuestionsAnswered: totalQuestions[0].total_questions || 0
    });
  } catch (err) { next(err); }
});

// GET /api/admin/logs - All operation logs with filters
router.get('/logs', async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = 50;
    var offset = (page - 1) * limit;
    var actionFilter = req.query.action;
    var userIdFilter = req.query.userId;

    var whereClause = 'WHERE 1=1';
    var params = [];

    if (actionFilter) {
      whereClause += ' AND action LIKE ?';
      params.push('%' + actionFilter + '%');
    }
    if (userIdFilter) {
      whereClause += ' AND user_id = ?';
      params.push(parseInt(userIdFilter));
    }

    var [logs] = await pool.execute(
      'SELECT * FROM operation_logs ' + whereClause + ' ORDER BY created_at DESC LIMIT ? OFFSET ?',
      params.concat([String(limit), String(offset)])
    );
    var [count] = await pool.execute(
      'SELECT COUNT(*) as total FROM operation_logs ' + whereClause,
      params
    );

    res.json({
      logs: logs,
      total: count[0].total,
      page: page
    });
  } catch (err) { next(err); }
});

module.exports = router;
