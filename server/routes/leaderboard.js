var express = require('express');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');

var router = express.Router();

// GET /api/leaderboard?type=weekly&limit=50
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var type = req.query.type || 'weekly';
    var limit = parseInt(req.query.limit) || 50;
    if (limit > 100) limit = 100;

    // Validate type
    if (['weekly', 'monthly', 'all_time'].indexOf(type) === -1) {
      return res.status(400).json({ error: '无效的排行榜类型' });
    }

    var periodStart;
    if (type === 'weekly') {
      periodStart = new Date();
      periodStart.setDate(periodStart.getDate() - periodStart.getDay()); // Start of this week
      periodStart = periodStart.toISOString().split('T')[0];
    } else if (type === 'monthly') {
      periodStart = new Date();
      periodStart.setDate(1); // Start of this month
      periodStart = periodStart.toISOString().split('T')[0];
    } else {
      periodStart = '1970-01-01'; // All time
    }

    // Get user's anonymous preference
    var [userProfile] = await pool.execute(
      'SELECT anonymous_leaderboard FROM user_profiles WHERE user_id = ?',
      [req.userId]
    );
    var isAnonymous = userProfile.length > 0 && !!userProfile[0].anonymous_leaderboard;

    // Build leaderboard from daily_xp_records and user_profiles
    // 注：用 pool.query 而非 execute——mysql2 预编译模式对 LIMIT ? 占位符支持不稳（Incorrect arguments）
    if (type === 'all_time') {
      var [leaders] = await pool.query(
        `SELECT u.id, u.username, p.nickname, p.avatar_emoji, p.anonymous_leaderboard,
                COALESCE(SUM(d.xp_earned), 0) as total_xp,
                COALESCE(SUM(d.questions), 0) as total_questions,
                CASE WHEN SUM(d.questions) > 0 THEN ROUND(COALESCE(SUM(d.correct), 0) / SUM(d.questions) * 100, 2) ELSE NULL END as accuracy
         FROM users u
         JOIN user_profiles p ON p.user_id = u.id
         LEFT JOIN daily_xp_records d ON d.user_id = u.id
         GROUP BY u.id
         HAVING total_xp > 0
         ORDER BY total_xp DESC LIMIT ?`,
        [limit]
      );
    } else {
      var [leaders] = await pool.query(
        `SELECT u.id, u.username, p.nickname, p.avatar_emoji, p.anonymous_leaderboard,
                COALESCE(SUM(d.xp_earned), 0) as total_xp,
                COALESCE(SUM(d.questions), 0) as total_questions,
                CASE WHEN SUM(d.questions) > 0 THEN ROUND(COALESCE(SUM(d.correct), 0) / SUM(d.questions) * 100, 2) ELSE NULL END as accuracy
         FROM users u
         JOIN user_profiles p ON p.user_id = u.id
         LEFT JOIN daily_xp_records d ON d.user_id = u.id AND d.date >= ?
         GROUP BY u.id
         HAVING total_xp > 0
         ORDER BY total_xp DESC LIMIT ?`,
        [periodStart, limit]
      );
    }

    // Find current user's rank
    var currentUserRank = null;
    for (var i = 0; i < leaders.length; i++) {
      if (leaders[i].id === req.userId) {
        currentUserRank = i + 1;
        break;
      }
    }

    // If current user not in top list but not anonymous, add them at their actual rank
    if (!currentUserRank && !isAnonymous) {
      if (type === 'all_time') {
        var [myRank] = await pool.execute(
          `SELECT COUNT(*)+1 as ` + '`rank`' + ` FROM (
            SELECT u.id, COALESCE(SUM(d.xp_earned), 0) as total_xp
            FROM users u
            LEFT JOIN daily_xp_records d ON d.user_id = u.id
            GROUP BY u.id HAVING total_xp > 0 AND total_xp > (
              SELECT COALESCE(SUM(dx.xp_earned), 0) FROM daily_xp_records dx WHERE dx.user_id = ?
            )
          ) AS sub`,
          [req.userId]
        );
      } else {
        var [myRank] = await pool.execute(
          `SELECT COUNT(*)+1 as ` + '`rank`' + ` FROM (
            SELECT u.id, COALESCE(SUM(d.xp_earned), 0) as total_xp
            FROM users u
            LEFT JOIN daily_xp_records d ON d.user_id = u.id AND d.date >= ?
            GROUP BY u.id HAVING total_xp > 0 AND total_xp > (
              SELECT COALESCE(SUM(dx.xp_earned), 0) FROM daily_xp_records dx WHERE dx.user_id = ? AND dx.date >= ?
            )
          ) AS sub`,
          [periodStart, req.userId, periodStart]
        );
      }
      currentUserRank = myRank[0] ? myRank[0].rank : null;
    }

    res.json({
      type: type,
      leaders: leaders.map(function(l, idx) {
        return {
          rank: idx + 1,
          userId: l.anonymous_leaderboard ? null : l.id,
          username: l.anonymous_leaderboard ? '匿名用户' : l.username,
          nickname: l.anonymous_leaderboard ? null : l.nickname,
          avatarEmoji: l.avatar_emoji,
          totalXP: l.total_xp,
          questionsDone: l.total_questions,
          accuracy: l.accuracy !== null ? parseFloat(l.accuracy) : null,
          isCurrentUser: l.id === req.userId
        };
      }),
      myRank: currentUserRank,
      isAnonymous: isAnonymous
    });
  } catch (err) { next(err); }
});

// PUT /api/leaderboard/privacy - Toggle anonymous mode
router.put('/privacy', authenticateToken, async function(req, res, next) {
  try {
    var anonymous = req.body.anonymous ? 1 : 0;
    await pool.execute(
      'UPDATE user_profiles SET anonymous_leaderboard = ? WHERE user_id = ?',
      [anonymous, req.userId]
    );
    res.json({ message: anonymous ? '已开启匿名模式' : '已关闭匿名模式', anonymous: !!anonymous });
  } catch (err) { next(err); }
});

module.exports = router;
