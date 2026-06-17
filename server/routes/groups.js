/**
 * Groups (Study Groups) Routes
 * List, create, detail, join/leave, members, leaderboard, settings.
 * Target: ~300 lines
 */

var express = require('express');
var pool = require('../config/database');
var SocialService = require('../services/social.service');
var NotificationService = require('../services/notification.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET / - List study groups with filtering
// ============================================================
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 15;
    var category = req.query.category || '';
    var search = sanitizeInput((req.query.search || '').trim());
    var myGroups = req.query.myGroups === 'true';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 15;

    var result = await SocialService.listGroups(req.userId, {
      page: page,
      limit: limit,
      category: category,
      search: search,
      myGroups: myGroups
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST / - Create a new study group
// ============================================================
router.post('/', authenticateToken, async function(req, res, next) {
  try {
    var name = sanitizeInput((req.body.name || '').trim());
    var description = sanitizeInput((req.body.description || '').trim());
    var category = req.body.category || 'general';
    var maxMembers = parseInt(req.body.maxMembers) || 50;
    var isPublic = req.body.isPublic !== false;

    if (!name || name.length < 2 || name.length > 50) {
      return res.status(400).json({ error: '群组名称长度必须在 2-50 个字符之间' });
    }
    if (description.length > 500) {
      return res.status(400).json({ error: '群组描述不能超过 500 个字符' });
    }
    if (maxMembers < 2 || maxMembers > 500) {
      return res.status(400).json({ error: '成员数量限制在 2-500 人之间' });
    }

    var result = await SocialService.createGroup(req.userId, {
      name: name,
      description: description,
      category: category,
      maxMembers: maxMembers,
      isPublic: isPublic
    });

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    res.status(201).json({
      message: '学习群组创建成功',
      groupId: result.data.groupId
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /:id - Group detail with announcements and activity
// ============================================================
router.get('/:id', authenticateToken, async function(req, res, next) {
  try {
    var groupId = parseInt(req.params.id);
    if (!groupId || isNaN(groupId)) {
      return res.status(400).json({ error: '无效的群组 ID' });
    }

    var result = await SocialService.getGroupDetail(groupId, req.userId);

    if (!result.success) {
      return res.status(404).json({ error: result.message });
    }

    res.json(result.data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /:id/join - Join a group (public=immediate, private=pending)
// ============================================================
router.post('/:id/join', authenticateToken, async function(req, res, next) {
  try {
    var groupId = parseInt(req.params.id);
    if (!groupId || isNaN(groupId)) {
      return res.status(400).json({ error: '无效的群组 ID' });
    }

    var result = await SocialService.joinGroup(req.userId, groupId);

    if (!result.success) {
      var status = result.code === 'FULL' ? 400 : result.code === 'ALREADY_MEMBER' ? 409 : result.code === 'NOT_FOUND' ? 404 : 400;
      return res.status(status).json({ error: result.message });
    }

    res.status(201).json({
      message: result.data.status === 'active' ? '已成功加入群组' : '申请已提交，等待管理员审核',
      status: result.data.status
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /:id/leave - Leave a group
// ============================================================
router.post('/:id/leave', authenticateToken, async function(req, res, next) {
  try {
    var groupId = parseInt(req.params.id);
    if (!groupId || isNaN(groupId)) {
      return res.status(400).json({ error: '无效的群组 ID' });
    }

    var result = await SocialService.leaveGroup(req.userId, groupId);

    if (!result.success) {
      var status = result.code === 'NOT_MEMBER' ? 404 : result.code === 'OWNER_CANT_LEAVE' ? 400 : 400;
      return res.status(status).json({ error: result.message });
    }

    res.json({ message: '已退出群组' });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /:id/members - Group members list with stats
// ============================================================
router.get('/:id/members', authenticateToken, async function(req, res, next) {
  try {
    var groupId = parseInt(req.params.id);
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 20;
    var role = req.query.role || '';

    if (!groupId || isNaN(groupId)) {
      return res.status(400).json({ error: '无效的群组 ID' });
    }
    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 20;

    // Verify user is member
    var [membershipCheck] = await pool.execute(
      'SELECT id FROM group_members WHERE group_id = ? AND user_id = ? AND status = "active"',
      [groupId, req.userId]
    );
    if (!membershipCheck[0]) {
      return res.status(403).json({ error: '你需要先加入该群才能查看成员列表' });
    }

    var conditions = ['gm.group_id = ?', 'gm.status = "active"'];
    var params = [groupId];
    if (role) { conditions.push('gm.role = ?'); params.push(role); }
    var whereClause = 'WHERE ' + conditions.join(' AND ');

    var [countResult] = await pool.execute('SELECT COUNT(*) AS total FROM group_members gm ' + whereClause, params);
    var total = countResult[0].total;
    var offset = (page - 1) * limit;
    params.push(limit, offset);

    var [members] = await pool.execute(
      'SELECT gm.user_id, u.username, u.display_name, u.avatar_url, u.level, gm.role, gm.joined_at, ' +
      '(SELECT SUM(score) FROM game_history WHERE user_id = gm.user_id) AS total_game_score, ' +
      '(SELECT COUNT(*) FROM learning_activities WHERE user_id = gm.user_id AND DATE(created_at) = CURDATE()) AS today_activity ' +
      'FROM group_members gm INNER JOIN users u ON u.id = gm.user_id ' +
      whereClause + ' ORDER BY CASE WHEN gm.role = "owner" THEN 0 WHEN gm.role = "admin" THEN 1 ELSE 2 END, gm.joined_at ASC LIMIT ? OFFSET ?',
      params
    );

    res.json({
      members: members,
      pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /:id/leaderboard - Group leaderboard by activity/score
// ============================================================
router.get('/:id/leaderboard', authenticateToken, async function(req, res, next) {
  try {
    var groupId = parseInt(req.params.id);
    var period = req.query.period || 'all';
    var limit = parseInt(req.query.limit) || 20;

    if (!groupId || isNaN(groupId)) {
      return res.status(400).json({ error: '无效的群组 ID' });
    }
    if (limit < 1 || limit > 100) limit = 20;

    // Verify membership
    var [membershipCheck] = await pool.execute(
      'SELECT id FROM group_members WHERE group_id = ? AND user_id = ? AND status = "active"',
      [groupId, req.userId]
    );
    if (!membershipCheck[0]) {
      return res.status(403).json({ error: '你需要先加入该群才能查看排行榜' });
    }

    var timeCondition = '';
    if (period === 'weekly') timeCondition = 'AND la.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
    else if (period === 'monthly') timeCondition = 'AND la.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';

    var [leaderboard] = await pool.execute(
      'SELECT gm.user_id, u.username, u.display_name, u.avatar_url, u.level, gm.role, ' +
      'COUNT(DISTINCT la.id) AS activity_count, ' +
      'SUM(CASE WHEN la.activity_type = "complete_reading" THEN 1 ELSE 0 END) AS readings, ' +
      'SUM(CASE WHEN la.activity_type = "submit_grammar" THEN 1 ELSE 0 END) AS grammar_exercises, ' +
      'SUM(CASE WHEN la.activity_type = "complete_game" THEN 1 ELSE 0 END) AS games_played, ' +
      'COALESCE((SELECT SUM(score) FROM game_history WHERE user_id = gm.user_id ' + (period === 'weekly' ? 'AND played_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)' : period === 'monthly' ? 'AND played_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)' : '') + '), 0) AS game_score ' +
      'FROM group_members gm INNER JOIN users u ON u.id = gm.user_id ' +
      'LEFT JOIN learning_activities la ON la.user_id = gm.user_id ' + timeCondition + ' ' +
      'WHERE gm.group_id = ? AND gm.status = "active" ' +
      'GROUP BY gm.user_id ORDER BY game_score DESC, activity_count DESC LIMIT ?',
      [groupId, limit]
    );

    var currentUserRank = null;
    for (var i = 0; i < leaderboard.length; i++) {
      if (leaderboard[i].user_id === req.userId) { currentUserRank = i + 1; break; }
    }

    res.json({ leaderboard: leaderboard, currentUserRank: currentUserRank, period: period });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// PUT /:id - Update group settings (admin/owner only)
// ============================================================
router.put('/:id', authenticateToken, async function(req, res, next) {
  try {
    var groupId = parseInt(req.params.id);
    if (!groupId || isNaN(groupId)) {
      return res.status(400).json({ error: '无效的群组 ID' });
    }

    // Check admin role
    var [memberCheck] = await pool.execute(
      'SELECT role FROM group_members WHERE group_id = ? AND user_id = ? AND status = "active"',
      [groupId, req.userId]
    );
    if (!memberCheck[0] || !['admin', 'owner'].includes(memberCheck[0].role)) {
      return res.status(403).json({ error: '只有管理员可以修改群组设置' });
    }

    var updates = [];
    var params = [];

    if (req.body.name !== undefined) {
      var name = sanitizeInput((req.body.name || '').trim());
      if (name.length < 2 || name.length > 50) return res.status(400).json({ error: '群组名称长度必须在 2-50 个字符之间' });
      updates.push('name = ?'); params.push(name);
    }
    if (req.body.description !== undefined) {
      var desc = sanitizeInput((req.body.description || '').trim());
      if (desc.length > 500) return res.status(400).json({ error: '群组描述不能超过 500 个字符' });
      updates.push('description = ?'); params.push(desc);
    }
    if (req.body.category !== undefined) { updates.push('category = ?'); params.push(req.body.category || 'general'); }
    if (req.body.maxMembers !== undefined) {
      var maxM = parseInt(req.body.maxMembers);
      if (isNaN(maxM) || maxM < 2 || maxM > 500) return res.status(400).json({ error: '成员数量限制在 2-500 人之间' });
      updates.push('max_members = ?'); params.push(maxM);
    }
    if (req.body.isPublic !== undefined) { updates.push('is_public = ?'); params.push(req.body.isPublic ? 1 : 0); }
    if (req.body.avatarUrl !== undefined) { updates.push('avatar_url = ?'); params.push(req.body.avatarUrl || null); }

    if (updates.length === 0) return res.status(400).json({ error: '没有提供需要更新的字段' });

    params.push(groupId);
    await pool.execute('UPDATE study_groups SET ' + updates.join(', ') + ', updated_at = NOW() WHERE id = ?', params);

    res.json({ message: '群组设置已更新' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
