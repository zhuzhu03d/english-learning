var express = require('express');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');

var router = express.Router();

// POST /api/social/follow/:userId - Follow a user
router.post('/follow/:userId', authenticateToken, async function(req, res, next) {
  try {
    var targetId = parseInt(req.params.userId);
    if (!targetId || targetId === req.userId) {
      return res.status(400).json({ error: '不能关注自己' });
    }

    // Check if target user exists
    var [target] = await pool.execute('SELECT id FROM users WHERE id = ?', [targetId]);
    if (target.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // Check if already following
    var [existing] = await pool.execute(
      'SELECT id FROM user_follows WHERE follower_id = ? AND following_id = ?',
      [req.userId, targetId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: '已经关注了该用户' });
    }

    await pool.execute(
      'INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?)',
      [req.userId, targetId]
    );

    res.json({ message: '关注成功' });
  } catch (err) { next(err); }
});

// DELETE /api/social/follow/:userId - Unfollow
router.delete('/follow/:userId', authenticateToken, async function(req, res, next) {
  try {
    var targetId = parseInt(req.params.userId);
    var [result] = await pool.execute(
      'DELETE FROM user_follows WHERE follower_id = ? AND following_id = ?',
      [req.userId, targetId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '未关注该用户' });
    }
    res.json({ message: '已取消关注' });
  } catch (err) { next(err); }
});

// GET /api/social/followers - List followers
router.get('/followers', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = 20;
    var offset = (page - 1) * limit;

    var [followers] = await pool.execute(
      `SELECT u.id, u.username, p.nickname, p.avatar_emoji, f.created_at as followed_at
       FROM user_follows f
       JOIN users u ON u.id = f.follower_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE f.following_id = ?
       ORDER BY f.created_at DESC LIMIT ? OFFSET ?`,
      [req.userId, limit, offset]
    );
    var [count] = await pool.execute('SELECT COUNT(*) as total FROM user_follows WHERE following_id = ?', [req.userId]);

    res.json({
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
  } catch (err) { next(err); }
});

// GET /api/social/following - List following
router.get('/following', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = 20;
    var offset = (page - 1) * limit;

    var [following] = await pool.execute(
      `SELECT u.id, u.username, p.nickname, p.avatar_emoji, f.created_at as followed_at
       FROM user_follows f
       JOIN users u ON u.id = f.following_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE f.follower_id = ?
       ORDER BY f.created_at DESC LIMIT ? OFFSET ?`,
      [req.userId, limit, offset]
    );
    var [count] = await pool.execute('SELECT COUNT(*) as total FROM user_follows WHERE follower_id = ?', [req.userId]);

    res.json({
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
  } catch (err) { next(err); }
});

// GET /api/social/profile/:userId - Public profile of another user
router.get('/profile/:userId', authenticateToken, async function(req, res, next) {
  try {
    var targetId = parseInt(req.params.userId);
    var [users] = await pool.execute(
      `SELECT u.id, u.username, u.created_at, p.nickname, p.avatar_emoji, p.xp, p.level, p.streak,
              p.profile_public, p.anonymous_leaderboard
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = ?`,
      [targetId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }

    var u = users[0];
    if (!u.profile_public && u.id !== req.userId) {
      return res.status(403).json({ error: '该用户的资料不公开' });
    }

    // Get public stats
    var [stats] = await pool.execute(
      'SELECT COALESCE(SUM(xp_earned), 0) as total_xp, COUNT(*) as study_days FROM daily_xp_records WHERE user_id = ?',
      [targetId]
    );

    // Check follow status
    var [followStatus] = await pool.execute(
      'SELECT id FROM user_follows WHERE follower_id = ? AND following_id = ?',
      [req.userId, targetId]
    );
    var [isFollowingBack] = await pool.execute(
      'SELECT id FROM user_follows WHERE follower_id = ? AND following_id = ?',
      [targetId, req.userId]
    );

    res.json({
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
  } catch (err) { next(err); }
});

// GET /api/social/search?q=keyword - Search users
router.get('/search', authenticateToken, async function(req, res, next) {
  try {
    var query = (req.query.q || '').trim();
    if (!query || query.length < 2) {
      return res.status(400).json({ error: '搜索关键词至少2个字符' });
    }

    var [results] = await pool.execute(
      `SELECT u.id, u.username, p.nickname, p.avatar_emoji, p.profile_public
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id != ? AND (u.username LIKE ? OR p.nickname LIKE ?)
       LIMIT 20`,
      [req.userId, '%' + query + '%', '%' + query + '%']
    );

    // Add follow status for each result
    var userIds = results.map(function(r) { return r.id; });
    var followMap = {};
    if (userIds.length > 0) {
      var placeholders = userIds.map(function() { return '?'; }).join(',');
      var [follows] = await pool.execute(
        'SELECT following_id FROM user_follows WHERE follower_id = ? AND following_id IN (' + placeholders + ')',
        [req.userId].concat(userIds)
      );
      for (var i = 0; i < follows.length; i++) {
        followMap[follows[i].following_id] = true;
      }
    }

    res.json({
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
  } catch (err) { next(err); }
});

// GET /api/social/feed - Recent activity from followed users
router.get('/feed', authenticateToken, async function(req, res, next) {
  try {
    var limit = parseInt(req.query.limit) || 20;

    // Get IDs of followed users
    var [followed] = await pool.execute(
      'SELECT following_id FROM user_follows WHERE follower_id = ?',
      [req.userId]
    );

    if (followed.length === 0) {
      return res.json({ activities: [], message: '还没有关注任何用户' });
    }

    var followedIds = followed.map(function(f) { return f.following_id; });

    // Get recent activity from daily_xp_records and operation_logs
    var placeholders = followedIds.map(function() { return '?'; }).join(',');

    var [activities] = await pool.execute(
      `SELECT d.user_id, d.date, d.xp_earned, d.questions, d.correct, d.words_learned,
              u.username, p.nickname, p.avatar_emoji
       FROM daily_xp_records d
       JOIN users u ON u.id = d.user_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE d.user_id IN (` + placeholders + `) AND d.date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
       ORDER BY d.date DESC LIMIT ?`,
      followedIds.concat([limit])
    );

    res.json({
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
  } catch (err) { next(err); }
});

module.exports = router;
