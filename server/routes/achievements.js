/**
 * Achievement Routes
 * List all achievements with unlock status, check/unlock, stats.
 * Target: ~200 lines
 */

var express = require('express');
var pool = require('../config/database');
var NotificationService = require('../services/notification.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET / - All achievements with unlock status
// ============================================================
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var category = req.query.category || '';

    var conditions = [];
    var params = [];

    if (category) {
      conditions.push('a.category = ?');
      params.push(category);
    }

    var whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    var [achievements] = await pool.execute(
      'SELECT a.id, a.code, a.name, a.name_cn, a.description, a.description_cn, a.icon, ' +
      'a.category, a.difficulty, a.points, a.requirements, a.is_hidden, a.created_at, ' +
      'COALESCE(ua.id, NULL) AS is_unlocked, ua.unlocked_at ' +
      'FROM achievements a ' +
      'LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? ' +
      whereClause + ' ORDER BY a.category ASC, a.difficulty ASC, a.id ASC',
      [req.userId]
    );

    // Group by category
    var grouped = {};
    for (var i = 0; i < achievements.length; i++) {
      var ach = achievements[i];
      if (!grouped[ach.category]) grouped[ach.category] = [];
      grouped[ach.category].push(ach);
    }

    // Summary stats
    var totalAchievements = achievements.length;
    var unlockedCount = achievements.filter(function(a) { return a.is_unlocked !== null; }).length;
    var totalPoints = achievements.reduce(function(sum, a) { return sum + (a.points || 0); }, 0);
    var earnedPoints = achievements.reduce(function(sum, a) { return sum + (a.is_unlocked ? (a.points || 0) : 0); }, 0);

    res.json({
      achievements: achievements,
      grouped: grouped,
      summary: {
        total: totalAchievements,
        unlocked: unlockedCount,
        progressPercent: totalAchievements > 0 ? Math.round((unlockedCount / totalAchievements) * 100) : 0,
        totalPoints: totalPoints,
        earnedPoints: earnedPoints
      }
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /recent - Recently unlocked achievements
// ============================================================
router.get('/recent', authenticateToken, async function(req, res, next) {
  try {
    var limit = parseInt(req.query.limit) || 10;
    if (limit < 1 || limit > 50) limit = 10;

    var [recentUnlocks] = await pool.execute(
      'SELECT ua.id AS unlock_id, ua.unlocked_at, a.id, a.code, a.name, a.name_cn, a.description, a.description_cn, a.icon, a.category, a.difficulty, a.points ' +
      'FROM user_achievements ua INNER JOIN achievements a ON a.id = ua.achievement_id ' +
      'WHERE ua.user_id = ? ORDER BY ua.unlocked_at DESC LIMIT ?',
      [req.userId, limit]
    );

    res.json({ recent: recentUnlocks });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /check - Check and unlock new achievements
// ============================================================
router.post('/check', authenticateToken, async function(req, res, next) {
  try {
    var newlyUnlocked = [];

    // Get all achievement definitions that user hasn't unlocked yet
    var [lockedAchievements] = await pool.execute(
      'SELECT a.* FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? WHERE ua.id IS NULL',
      [req.userId]
    );

    for (var i = 0; i < lockedAchievements.length; i++) {
      var ach = lockedAchievements[i];
      var requirements = {};
      try { requirements = JSON.parse(ach.requirements || '{}'); } catch (e) { requirements = {}; }

      var shouldUnlock = false;

      switch (ach.code) {
        case 'first_login': shouldUnlock = true; break;
        case 'vocabulary_50':
          var [vc] = await pool.execute('SELECT COUNT(*) AS cnt FROM user_vocabulary_list WHERE user_id = ?', [req.userId]);
          shouldUnlock = vc[0].cnt >= 50; break;
        case 'vocabulary_200':
          var [v200] = await pool.execute('SELECT COUNT(*) AS cnt FROM user_vocabulary_list WHERE user_id = ?', [req.userId]);
          shouldUnlock = v200[0].cnt >= 200; break;
        case 'vocabulary_500':
          var [v500] = await pool.execute('SELECT COUNT(*) AS cnt FROM user_vocabulary_list WHERE user_id = ?', [req.userId]);
          shouldUnlock = v500[0].cnt >= 500; break;
        case 'grammar_master':
          var [gm] = await pool.execute('SELECT COUNT(*) AS cnt FROM user_grammar_progress WHERE user_id = ? AND is_mastered = 1', [req.userId]);
          shouldUnlock = gm[0].cnt >= 10; break;
        case 'reading_10':
          var [r10] = await pool.execute('SELECT COUNT(*) AS cnt FROM passage_reads WHERE user_id = ? AND status = "completed"', [req.userId]);
          shouldUnlock = r10[0].cnt >= 10; break;
        case 'reading_50':
          var [r50] = await pool.execute('SELECT COUNT(*) AS cnt FROM passage_reads WHERE user_id = ? AND status = "completed"', [req.userId]);
          shouldUnlock = r50[0].cnt >= 50; break;
        case 'listening_20':
          var [l20] = await pool.execute('SELECT COUNT(*) AS cnt FROM listening_completions WHERE user_id = ? AND status = "completed"', [req.userId]);
          shouldUnlock = l20[0].cnt >= 20; break;
        case 'streak_7':
          var s7 = await calculateStreak(req.userId);
          shouldUnlock = s7 >= 7; break;
        case 'streak_30':
          var s30 = await calculateStreak(req.userId);
          shouldUnlock = s30 >= 30; break;
        case 'games_10':
          var [g10] = await pool.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ?', [req.userId]);
          shouldUnlock = g10[0].cnt >= 10; break;
        case 'perfect_game':
          var [pg] = await pool.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ? AND accuracy = 100', [req.userId]);
          shouldUnlock = pg[0].cnt >= 1; break;
        case 'writing_5':
          var [w5] = await pool.execute('SELECT COUNT(*) AS cnt FROM writing_essays WHERE user_id = ?', [req.userId]);
          shouldUnlock = w5[0].cnt >= 5; break;
        case 'all_rounder':
          var [at] = await pool.execute('SELECT COUNT(DISTINCT item_type) AS types FROM learning_activities WHERE user_id = ?', [req.userId]);
          shouldUnlock = at[0].types >= 4; break;
        default: break;
      }

      if (shouldUnlock) {
        await pool.execute(
          'INSERT INTO user_achievements (user_id, achievement_id, unlocked_at) VALUES (?, ?, NOW())',
          [req.userId, ach.id]
        );
        newlyUnlocked.push({
          id: ach.id, code: ach.code, name: ach.name_cn || ach.name,
          icon: ach.icon, points: ach.points, difficulty: ach.difficulty
        });

        // Send notification for each new unlock
        await NotificationService.create(req.userId, {
          type: 'achievement',
          title: '成就解锁！',
          message: '恭喜你解锁了成就：' + (ach.name_cn || ach.name),
          metadata: JSON.stringify({ achievementId: ach.id, code: ach.code, points: ach.points })
        });
      }
    }

    res.json({ message: '检查完成', newlyUnlocked: newlyUnlocked, count: newlyUnlocked.length });
  } catch (err) {
    next(err);
  }
});

async function calculateStreak(userId) {
  try {
    var streak = 0;
    var checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);
    while (streak < 365) {
      var dateStr = checkDate.toISOString().split('T')[0];
      var [activity] = await pool.execute(
        '(SELECT 1 FROM learning_activities WHERE user_id = ? AND DATE(created_at) = ? LIMIT 1) UNION (SELECT 1 FROM passage_reads WHERE user_id = ? AND DATE(completed_at) = ? LIMIT 1) UNION (SELECT 1 FROM game_history WHERE user_id = ? AND DATE(played_at) = ? LIMIT 1)',
        [userId, dateStr, userId, dateStr, userId, dateStr]
      );
      if (activity.length > 0) { streak++; checkDate.setDate(checkDate.getDate() - 1); }
      else { break; }
    }
    return streak;
  } catch (e) { return 0; }
}

// ============================================================
// GET /stats - Achievement statistics with progress tracking
// ============================================================
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    // By category
    var [categoryStats] = await pool.execute(
      'SELECT a.category, COUNT(*) AS total, COALESCE(SUM(CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END), 0) AS unlocked, SUM(a.points) AS total_points, COALESCE(SUM(CASE WHEN ua.id IS NOT NULL THEN a.points ELSE 0 END), 0) AS earned_points ' +
      'FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? GROUP BY a.category ORDER BY a.category',
      [req.userId]
    );

    // By difficulty
    var [difficultyStats] = await pool.execute(
      'SELECT a.difficulty, COUNT(*) AS total, COALESCE(SUM(CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END), 0) AS unlocked ' +
      'FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? GROUP BY a.difficulty ORDER BY a.difficulty',
      [req.userId]
    );

    // Overall totals
    var [overallStats] = await pool.execute(
      'SELECT COUNT(*) AS total_achievements, COALESCE(SUM(CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END), 0) AS unlocked_count, SUM(a.points) AS total_points, COALESCE(SUM(CASE WHEN ua.id IS NOT NULL THEN a.points ELSE 0 END), 0) AS earned_points ' +
      'FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ?',
      [req.userId]
    );
    var overall = overallStats[0];

    // Unlock timeline (by month)
    var [timelineData] = await pool.execute(
      'SELECT DATE_FORMAT(unlocked_at, "%Y-%m") AS month, COUNT(*) AS unlocks FROM user_achievements WHERE user_id = ? GROUP BY DATE_FORMAT(unlocked_at, "%Y-%m") ORDER BY month DESC LIMIT 12',
      [req.userId]
    );

    // Next achievable hints
    var [nextAchievable] = await pool.execute(
      'SELECT a.id, a.code, a.name, a.name_cn, a.icon, a.difficulty, a.points, a.description_cn ' +
      'FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? WHERE ua.id IS NULL AND a.is_hidden = 0 ORDER BY a.difficulty ASC LIMIT 5',
      [req.userId]
    );

    res.json({
      overall: {
        total: overall.total_achievements || 0,
        unlocked: overall.unlocked_count || 0,
        progressPercent: overall.total_achievements > 0 ? Math.round((overall.unlocked_count / overall.total_achievements) * 100) : 0,
        totalPoints: overall.total_points || 0,
        earnedPoints: overall.earned_points || 0
      },
      byCategory: categoryStats,
      byDifficulty: difficultyStats,
      unlockTimeline: timelineData,
      nextAchievable: nextAchievable
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
