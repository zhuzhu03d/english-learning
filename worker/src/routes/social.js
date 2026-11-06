'use strict';

/* Social Routes（自 server/routes/social.js 移植，泳道⑥ Wave 2）
 * 关注/取关/粉丝/关注列表/公开资料/用户搜索/动态流：响应键名/错误文案/状态码
 * 逐字对齐旧栈（users.nickname/avatar_url 等幻影列 → user_profiles，键名不变）。
 * 帖子端点为本次补全新增（旧栈服务层 createPost/getFeed/likePost/commentOnPost
 * 存在但从未挂载路由，posts/likes/comments 表亦从未创建——PROGRESS 在册破绽）；
 * 响应键沿用服务层返回形态（{success, postId, message} / {success, feed, pagination}）。
 * 差异：
 *   - NOW()/CURDATE()/DATE_SUB → datetime('now')/date('now','-7 days')
 *   - LIMIT/OFFSET 数字绑定（D1 原生支持，旧栈 ER_WRONG_ARGUMENTS 缺陷类不复存在）
 *   - LIKE 搜索走 escapeLike + ESCAPE '\'（审计 🟡-3 修复不回退）
 *   - 帖子/评论正文经 sanitizeInput strip 标签后入库（同旧栈 messages/groups
 *     路由的净化策略，跨用户展示内容不回退审计修复）
 *   - 限流（旧 apiLimiter/generalLimiter）未移植：Block 12 统一挂 Workers Rate Limiting
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var SocialService = require('../services/social.service');
var sanitizeInput = SocialService.sanitizeInput;
var { escapeLike } = require('../utils/escape-like');

var router = new Hono();

/* 解析路径数字 ID（对齐旧栈 parseInt 语义：NaN/0 视为无效） */
function parseId(raw) {
  var n = parseInt(raw);
  return isNaN(n) ? 0 : n;
}

// ============================================================
// POST /follow/:userId - Follow a user
// ============================================================
router.post('/follow/:userId', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var targetId = parseId(c.req.param('userId'));
    if (!targetId || targetId === userId) {
      return c.json({ error: '不能关注自己' }, 400);
    }

    // Check if target user exists
    var [target] = await db.execute('SELECT id FROM users WHERE id = ?', [targetId]);
    if (target.length === 0) {
      return c.json({ error: '用户不存在' }, 404);
    }

    // Check if already following
    var [existing] = await db.execute(
      'SELECT id FROM user_follows WHERE follower_id = ? AND following_id = ?',
      [userId, targetId]
    );
    if (existing.length > 0) {
      return c.json({ error: '已经关注了该用户' }, 409);
    }

    await db.execute(
      'INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?)',
      [userId, targetId]
    );

    return c.json({ message: '关注成功' });
  } catch (err) {
    console.error('Follow error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// DELETE /follow/:userId - Unfollow
// ============================================================
router.delete('/follow/:userId', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var targetId = parseId(c.req.param('userId'));
    var [result] = await db.execute(
      'DELETE FROM user_follows WHERE follower_id = ? AND following_id = ?',
      [userId, targetId]
    );
    if (result.affectedRows === 0) {
      return c.json({ error: '未关注该用户' }, 404);
    }
    return c.json({ message: '已取消关注' });
  } catch (err) {
    console.error('Unfollow error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /followers - List followers
// ============================================================
router.get('/followers', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var page = parseInt(c.req.query('page')) || 1;
    var limit = 20;
    var offset = (page - 1) * limit;

    var [followers] = await db.execute(
      `SELECT u.id, u.username, p.nickname, p.avatar_emoji, f.created_at as followed_at
       FROM user_follows f
       JOIN users u ON u.id = f.follower_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE f.following_id = ?
       ORDER BY f.created_at DESC LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    var [count] = await db.execute('SELECT COUNT(*) as total FROM user_follows WHERE following_id = ?', [userId]);

    return c.json({
      followers: followers.map(function(f) {
        return {
          userId: f.id,
          username: f.username,
          nickname: f.nickname,
          avatarEmoji: f.avatar_emoji,
          followedAt: f.followed_at
        };
      }),
      total: count[0].total,
      page: page
    });
  } catch (err) {
    console.error('Get followers error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /following - List following
// ============================================================
router.get('/following', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var page = parseInt(c.req.query('page')) || 1;
    var limit = 20;
    var offset = (page - 1) * limit;

    var [following] = await db.execute(
      `SELECT u.id, u.username, p.nickname, p.avatar_emoji, f.created_at as followed_at
       FROM user_follows f
       JOIN users u ON u.id = f.following_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE f.follower_id = ?
       ORDER BY f.created_at DESC LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    var [count] = await db.execute('SELECT COUNT(*) as total FROM user_follows WHERE follower_id = ?', [userId]);

    return c.json({
      following: following.map(function(f) {
        return {
          userId: f.id,
          username: f.username,
          nickname: f.nickname,
          avatarEmoji: f.avatar_emoji,
          followedAt: f.followed_at
        };
      }),
      total: count[0].total,
      page: page
    });
  } catch (err) {
    console.error('Get following error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /profile/:userId - Public profile of another user
// ============================================================
router.get('/profile/:userId', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var targetId = parseId(c.req.param('userId'));
    var [users] = await db.execute(
      `SELECT u.id, u.username, u.created_at, p.nickname, p.avatar_emoji, p.xp, p.level, p.streak,
              p.profile_public, p.anonymous_leaderboard
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = ?`,
      [targetId]
    );

    if (users.length === 0) {
      return c.json({ error: '用户不存在' }, 404);
    }

    var u = users[0];
    if (!u.profile_public && u.id !== userId) {
      return c.json({ error: '该用户的资料不公开' }, 403);
    }

    // Get public stats
    var [stats] = await db.execute(
      'SELECT COALESCE(SUM(xp_earned), 0) as total_xp, COUNT(*) as study_days FROM daily_xp_records WHERE user_id = ?',
      [targetId]
    );

    // Check follow status
    var [followStatus] = await db.execute(
      'SELECT id FROM user_follows WHERE follower_id = ? AND following_id = ?',
      [userId, targetId]
    );
    var [isFollowingBack] = await db.execute(
      'SELECT id FROM user_follows WHERE follower_id = ? AND following_id = ?',
      [targetId, userId]
    );

    // 旧栈读 u.nickname/u.avatar_emoji（幻影列）恒 undefined——键名保留，值取真实列
    return c.json({
      profile: {
        userId: u.id,
        username: u.username,
        nickname: u.nickname,
        avatarEmoji: u.avatar_emoji,
        xp: u.xp || stats[0].total_xp || 0,
        level: u.level || 1,
        streak: u.streak || 0,
        studyDays: stats[0].study_days || 0,
        joinedAt: u.created_at,
        isFollowing: followStatus.length > 0,
        isFollowedBy: isFollowingBack.length > 0
      }
    });
  } catch (err) {
    console.error('Get profile error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /search?q=keyword - Search users
// ============================================================
router.get('/search', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var query = (c.req.query('q') || '').trim();
    if (!query || query.length < 2) {
      return c.json({ error: '搜索关键词至少2个字符' }, 400);
    }

    // 审计 🟡-3：LIKE 通配符转义（成对要求：参数 escapeLike + SQL ESCAPE '\'）
    var pattern = '%' + escapeLike(query) + '%';
    var [results] = await db.execute(
      `SELECT u.id, u.username, p.nickname, p.avatar_emoji, p.profile_public
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id != ? AND (u.username LIKE ? ESCAPE '\\' OR p.nickname LIKE ? ESCAPE '\\')
       LIMIT 20`,
      [userId, pattern, pattern]
    );

    // Add follow status for each result
    var userIds = results.map(function(r) { return r.id; });
    var followMap = {};
    if (userIds.length > 0) {
      var placeholders = userIds.map(function() { return '?'; }).join(',');
      var [follows] = await db.execute(
        'SELECT following_id FROM user_follows WHERE follower_id = ? AND following_id IN (' + placeholders + ')',
        [userId].concat(userIds)
      );
      for (var i = 0; i < follows.length; i++) {
        followMap[follows[i].following_id] = true;
      }
    }

    return c.json({
      users: results.map(function(r) {
        return {
          userId: r.id,
          username: r.username,
          nickname: r.nickname,
          avatarEmoji: r.avatar_emoji,
          isFollowing: !!followMap[r.id],
          profilePublic: !!r.profile_public
        };
      })
    });
  } catch (err) {
    console.error('Search users error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /feed - Recent activity from followed users（学习动态，daily_xp_records）
// ============================================================
router.get('/feed', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  try {
    var limit = parseInt(c.req.query('limit')) || 20;

    // Get IDs of followed users
    var [followed] = await db.execute(
      'SELECT following_id FROM user_follows WHERE follower_id = ?',
      [userId]
    );

    if (followed.length === 0) {
      return c.json({ activities: [], message: '还没有关注任何用户' });
    }

    var followedIds = followed.map(function(f) { return f.following_id; });

    // Get recent activity from daily_xp_records
    var placeholders = followedIds.map(function() { return '?'; }).join(',');

    var [activities] = await db.execute(
      `SELECT d.user_id, d.date, d.xp_earned, d.questions, d.correct, d.words_learned,
              u.username, p.nickname, p.avatar_emoji
       FROM daily_xp_records d
       JOIN users u ON u.id = d.user_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE d.user_id IN (` + placeholders + `) AND d.date >= date('now', '-7 days')
       ORDER BY d.date DESC LIMIT ?`,
      followedIds.concat([limit])
    );

    return c.json({
      activities: activities.map(function(a) {
        return {
          userId: a.user_id,
          username: a.username,
          nickname: a.nickname,
          avatarEmoji: a.avatar_emoji,
          date: a.date,
          xpEarned: a.xp_earned,
          questions: a.questions,
          correct: a.correct,
          wordsLearned: a.words_learned
        };
      })
    });
  } catch (err) {
    console.error('Get feed error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// 帖子（本次补全新增端点；服务层自 server/services/social.service.js 移植）
// ============================================================

// GET /posts - Posts feed（自己 + 关注者的帖子）
router.get('/posts', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var page = parseInt(c.req.query('page')) || 1;
  var limit = parseInt(c.req.query('limit')) || 20;
  if (page < 1) page = 1;
  if (limit < 1) limit = 20;

  var result = await SocialService.getFeed(db, userId, { page: page, limit: limit });
  if (!result.success) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result);
});

// POST /posts - Create a post
router.post('/posts', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var body = await c.req.json().catch(function() { return {}; });
  var content = sanitizeInput((body.content || '').trim());
  var result = await SocialService.createPost(db, userId, {
    content: content,
    type: body.type,
    imageUrl: body.imageUrl,
    metadata: body.metadata
  });
  if (!result.success) {
    return c.json({ error: result.error }, 400);
  }
  return c.json(result, 201);
});

// POST /posts/:id/like - Toggle like（幂等：再点一次取消）
router.post('/posts/:id/like', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var postId = parseId(c.req.param('id'));
  if (!postId) {
    return c.json({ error: '无效的帖子 ID' }, 400);
  }
  var post = await SocialService.getPostById(db, postId);
  if (!post) {
    return c.json({ error: 'Post not found' }, 404);
  }
  var result = await SocialService.likePost(db, userId, postId);
  if (!result.success) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result);
});

// GET /posts/:id/comments - Comment list（评论流）
router.get('/posts/:id/comments', authenticateToken, async function(c) {
  var db = c.get('db');

  var postId = parseId(c.req.param('id'));
  if (!postId) {
    return c.json({ error: '无效的帖子 ID' }, 400);
  }
  var post = await SocialService.getPostById(db, postId);
  if (!post) {
    return c.json({ error: 'Post not found' }, 404);
  }
  var page = parseInt(c.req.query('page')) || 1;
  var limit = parseInt(c.req.query('limit')) || 30;
  if (page < 1) page = 1;
  if (limit < 1 || limit > 100) limit = 30;
  var result = await SocialService.getPostComments(db, postId, { page: page, limit: limit });
  if (!result.success) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result);
});

// POST /posts/:id/comments - Add a comment
router.post('/posts/:id/comments', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var postId = parseId(c.req.param('id'));
  if (!postId) {
    return c.json({ error: '无效的帖子 ID' }, 400);
  }
  var post = await SocialService.getPostById(db, postId);
  if (!post) {
    return c.json({ error: 'Post not found' }, 404);
  }
  var body = await c.req.json().catch(function() { return {}; });
  var content = sanitizeInput((body.content || '').trim());
  var result = await SocialService.commentOnPost(db, userId, postId, content);
  if (!result.success) {
    return c.json({ error: result.error }, 400);
  }
  return c.json(result, 201);
});

module.exports = router;
