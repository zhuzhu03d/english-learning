'use strict';

/* Groups (Study Groups) Routes（自 server/routes/groups.js 移植，泳道⑥ Wave 2）
 * 列表/创建/详情/加入/退出/成员/群内排行榜/设置更新。
 * 响应键名/错误文案/状态码逐字对齐旧栈；差异备案：
 *   - 旧栈路由依赖的 SocialService.listGroups/createGroup/getGroupDetail/joinGroup/
 *     leaveGroup 在旧服务层不存在（server.js:144 注释未挂载，调用即 TypeError→500）
 *     → 服务层按路由契约补齐（status 映射 NOT_FOUND→404 / ALREADY_MEMBER→409 /
 *       FULL→400 / NOT_MEMBER→404 / OWNER_CANT_LEAVE→400）
 *   - users.display_name/avatar_url/level 幻影列 → user_profiles（键名不变）；
 *     SQL 内 "active" 双引号字符串字面量 → 单引号（SQLite 规范写法）
 *   - NOW()/CURDATE()/DATE_SUB(NOW(), INTERVAL n DAY) → datetime('now')/
 *     date('now')/datetime('now','-n days')
 *   - LIKE 搜索走 escapeLike + ESCAPE '\'（审计 🟡-3 修复不回退）
 *   - 限流（旧 apiLimiter）未移植：Block 12 统一挂 Workers Rate Limiting
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var SocialService = require('../services/social.service');
var sanitizeInput = SocialService.sanitizeInput;

var router = new Hono();

function parseId(raw) {
  var n = parseInt(raw);
  return isNaN(n) ? 0 : n;
}

// ============================================================
// GET / - List study groups with filtering
// ============================================================
router.get('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var page = parseInt(c.req.query('page')) || 1;
    var limit = parseInt(c.req.query('limit')) || 15;
    var category = c.req.query('category') || '';
    var search = sanitizeInput((c.req.query('search') || '').trim());
    var myGroups = c.req.query('myGroups') === 'true';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 15;

    var result = await SocialService.listGroups(db, userId, {
      page: page,
      limit: limit,
      category: category,
      search: search,
      myGroups: myGroups
    });
    if (!result.success) {
      return c.json({ error: result.error || '服务器内部错误' }, 500);
    }
    return c.json(result);
  } catch (err) {
    console.error('List groups error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// POST / - Create a new study group
// ============================================================
router.post('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var body = await c.req.json().catch(function() { return {}; });
    var name = sanitizeInput((body.name || '').trim());
    var description = sanitizeInput((body.description || '').trim());
    var category = body.category || 'general';
    var maxMembers = parseInt(body.maxMembers) || 50;
    var isPublic = body.isPublic !== false;

    if (!name || name.length < 2 || name.length > 50) {
      return c.json({ error: '群组名称长度必须在 2-50 个字符之间' }, 400);
    }
    if (description.length > 500) {
      return c.json({ error: '群组描述不能超过 500 个字符' }, 400);
    }
    if (maxMembers < 2 || maxMembers > 500) {
      return c.json({ error: '成员数量限制在 2-500 人之间' }, 400);
    }

    var result = await SocialService.createGroup(db, userId, {
      name: name,
      description: description,
      category: category,
      maxMembers: maxMembers,
      isPublic: isPublic
    });

    if (!result.success) {
      return c.json({ error: result.message }, 400);
    }

    return c.json({
      message: '学习群组创建成功',
      groupId: result.data.groupId
    }, 201);
  } catch (err) {
    console.error('Create group error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /:id - Group detail with announcements and activity
// ============================================================
router.get('/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var groupId = parseId(c.req.param('id'));
    if (!groupId || isNaN(groupId)) {
      return c.json({ error: '无效的群组 ID' }, 400);
    }

    var result = await SocialService.getGroupDetail(db, groupId, userId);

    if (!result.success) {
      return c.json({ error: result.message }, 404);
    }

    return c.json(result.data);
  } catch (err) {
    console.error('Get group detail error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// POST /:id/join - Join a group (public=immediate, private=pending)
// ============================================================
router.post('/:id/join', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var groupId = parseId(c.req.param('id'));
    if (!groupId || isNaN(groupId)) {
      return c.json({ error: '无效的群组 ID' }, 400);
    }

    var result = await SocialService.joinGroup(db, userId, groupId);

    if (!result.success) {
      var status = result.code === 'FULL' ? 400 : result.code === 'ALREADY_MEMBER' ? 409 : result.code === 'NOT_FOUND' ? 404 : 400;
      return c.json({ error: result.message }, status);
    }

    return c.json({
      message: result.data.status === 'active' ? '已成功加入群组' : '申请已提交，等待管理员审核',
      status: result.data.status
    }, 201);
  } catch (err) {
    console.error('Join group error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// POST /:id/leave - Leave a group
// ============================================================
router.post('/:id/leave', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var groupId = parseId(c.req.param('id'));
    if (!groupId || isNaN(groupId)) {
      return c.json({ error: '无效的群组 ID' }, 400);
    }

    var result = await SocialService.leaveGroup(db, userId, groupId);

    if (!result.success) {
      var status = result.code === 'NOT_MEMBER' ? 404 : result.code === 'OWNER_CANT_LEAVE' ? 400 : 400;
      return c.json({ error: result.message }, status);
    }

    return c.json({ message: '已退出群组' });
  } catch (err) {
    console.error('Leave group error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /:id/members - Group members list with stats
// ============================================================
router.get('/:id/members', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var groupId = parseId(c.req.param('id'));
    var page = parseInt(c.req.query('page')) || 1;
    var limit = parseInt(c.req.query('limit')) || 20;
    var role = c.req.query('role') || '';

    if (!groupId || isNaN(groupId)) {
      return c.json({ error: '无效的群组 ID' }, 400);
    }
    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 20;

    // Verify user is member
    var [membershipCheck] = await db.execute(
      "SELECT id FROM group_members WHERE group_id = ? AND user_id = ? AND status = 'active'",
      [groupId, userId]
    );
    if (!membershipCheck[0]) {
      return c.json({ error: '你需要先加入该群才能查看成员列表' }, 403);
    }

    var conditions = ['gm.group_id = ?', "gm.status = 'active'"];
    var params = [groupId];
    if (role) { conditions.push('gm.role = ?'); params.push(role); }
    var whereClause = 'WHERE ' + conditions.join(' AND ');

    var [countResult] = await db.execute('SELECT COUNT(*) AS total FROM group_members gm ' + whereClause, params);
    var total = countResult[0].total;
    var offset = (page - 1) * limit;
    params.push(limit, offset);

    // 旧栈 users.display_name/avatar_url/level 幻影列 → user_profiles（键名不变）；
    // CURDATE() → date('now')
    var [members] = await db.execute(
      'SELECT gm.user_id, u.username, p.nickname AS display_name, p.avatar_url, p.level AS level, gm.role, gm.joined_at, ' +
      '(SELECT SUM(score) FROM game_history WHERE user_id = gm.user_id) AS total_game_score, ' +
      "(SELECT COUNT(*) FROM learning_activities WHERE user_id = gm.user_id AND date(created_at) = date('now')) AS today_activity " +
      'FROM group_members gm INNER JOIN users u ON u.id = gm.user_id ' +
      'LEFT JOIN user_profiles p ON p.user_id = gm.user_id ' +
      whereClause + " ORDER BY CASE WHEN gm.role = 'owner' THEN 0 WHEN gm.role = 'admin' THEN 1 ELSE 2 END, gm.joined_at ASC LIMIT ? OFFSET ?",
      params
    );

    return c.json({
      members: members,
      pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
    });
  } catch (err) {
    console.error('Get members error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /:id/leaderboard - Group leaderboard by activity/score
// ============================================================
router.get('/:id/leaderboard', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var groupId = parseId(c.req.param('id'));
    var period = c.req.query('period') || 'all';
    var limit = parseInt(c.req.query('limit')) || 20;

    if (!groupId || isNaN(groupId)) {
      return c.json({ error: '无效的群组 ID' }, 400);
    }
    if (limit < 1 || limit > 100) limit = 20;

    // Verify membership
    var [membershipCheck] = await db.execute(
      "SELECT id FROM group_members WHERE group_id = ? AND user_id = ? AND status = 'active'",
      [groupId, userId]
    );
    if (!membershipCheck[0]) {
      return c.json({ error: '你需要先加入该群才能查看排行榜' }, 403);
    }

    var timeCondition = '';
    if (period === 'weekly') timeCondition = "AND la.created_at >= datetime('now', '-7 days')";
    else if (period === 'monthly') timeCondition = "AND la.created_at >= datetime('now', '-30 days')";

    var gameScoreCondition = '';
    if (period === 'weekly') gameScoreCondition = "AND played_at >= datetime('now', '-7 days')";
    else if (period === 'monthly') gameScoreCondition = "AND played_at >= datetime('now', '-30 days')";

    var [leaderboard] = await db.execute(
      'SELECT gm.user_id, u.username, p.nickname AS display_name, p.avatar_url, p.level AS level, gm.role, ' +
      'COUNT(DISTINCT la.id) AS activity_count, ' +
      "SUM(CASE WHEN la.activity_type = 'complete_reading' THEN 1 ELSE 0 END) AS readings, " +
      "SUM(CASE WHEN la.activity_type = 'submit_grammar' THEN 1 ELSE 0 END) AS grammar_exercises, " +
      "SUM(CASE WHEN la.activity_type = 'complete_game' THEN 1 ELSE 0 END) AS games_played, " +
      "COALESCE((SELECT SUM(score) FROM game_history WHERE user_id = gm.user_id " + gameScoreCondition + "), 0) AS game_score " +
      'FROM group_members gm INNER JOIN users u ON u.id = gm.user_id ' +
      'LEFT JOIN user_profiles p ON p.user_id = gm.user_id ' +
      'LEFT JOIN learning_activities la ON la.user_id = gm.user_id ' + timeCondition + ' ' +
      "WHERE gm.group_id = ? AND gm.status = 'active' " +
      'GROUP BY gm.user_id ORDER BY game_score DESC, activity_count DESC LIMIT ?',
      [groupId, limit]
    );

    var currentUserRank = null;
    for (var i = 0; i < leaderboard.length; i++) {
      if (leaderboard[i].user_id === userId) { currentUserRank = i + 1; break; }
    }

    return c.json({ leaderboard: leaderboard, currentUserRank: currentUserRank, period: period });
  } catch (err) {
    console.error('Group leaderboard error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// PUT /:id - Update group settings (admin/owner only)
// ============================================================
router.put('/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var groupId = parseId(c.req.param('id'));
    if (!groupId || isNaN(groupId)) {
      return c.json({ error: '无效的群组 ID' }, 400);
    }

    // Check admin role
    var [memberCheck] = await db.execute(
      "SELECT role FROM group_members WHERE group_id = ? AND user_id = ? AND status = 'active'",
      [groupId, userId]
    );
    if (!memberCheck[0] || ['admin', 'owner'].indexOf(memberCheck[0].role) === -1) {
      return c.json({ error: '只有管理员可以修改群组设置' }, 403);
    }

    var body = await c.req.json().catch(function() { return {}; });
    var updates = [];
    var params = [];

    if (body.name !== undefined) {
      var name = sanitizeInput((body.name || '').trim());
      if (name.length < 2 || name.length > 50) return c.json({ error: '群组名称长度必须在 2-50 个字符之间' }, 400);
      updates.push('name = ?'); params.push(name);
    }
    if (body.description !== undefined) {
      var desc = sanitizeInput((body.description || '').trim());
      if (desc.length > 500) return c.json({ error: '群组描述不能超过 500 个字符' }, 400);
      updates.push('description = ?'); params.push(desc);
    }
    if (body.category !== undefined) { updates.push('category = ?'); params.push(body.category || 'general'); }
    if (body.maxMembers !== undefined) {
      var maxM = parseInt(body.maxMembers);
      if (isNaN(maxM) || maxM < 2 || maxM > 500) return c.json({ error: '成员数量限制在 2-500 人之间' }, 400);
      updates.push('max_members = ?'); params.push(maxM);
    }
    if (body.isPublic !== undefined) { updates.push('is_public = ?'); params.push(body.isPublic ? 1 : 0); }
    if (body.avatarUrl !== undefined) { updates.push('avatar_url = ?'); params.push(body.avatarUrl || null); }

    if (updates.length === 0) return c.json({ error: '没有提供需要更新的字段' }, 400);

    params.push(groupId);
    await db.execute("UPDATE study_groups SET " + updates.join(', ') + ", updated_at = datetime('now') WHERE id = ?", params);

    return c.json({ message: '群组设置已更新' });
  } catch (err) {
    console.error('Update group error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

module.exports = router;
