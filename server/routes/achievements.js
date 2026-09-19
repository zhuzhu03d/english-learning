/**
 * Achievement Routes
 * List all achievements with unlock status, check/unlock, stats.
 *
 * Schema 对齐说明（P1 切片：achievements 模块上线）：
 * 以下 SQL 全部按实际 migration 收缩/改写，不再引用幻影列/表：
 *   - achievements（013）实际列为 id/code/name/description/icon/category/created_at；
 *     路由原 SELECT 的 name_cn/description_cn/difficulty/points/requirements/is_hidden
 *     均不存在（seed-games 的 name/description 本身即中文，无需补列）。
 *   - 语法进度用 grammar_progress（014，无 is_mastered 列，以
 *     exercises_completed/accuracy 表达"掌握"语义）。
 *   - 阅读完成用 reading_completions（015，无 status 列，每行即一次完成）。
 *   - listening/writing 模块未上线（listening_completions/writing_essays 表不存在），
 *     对应进度分片降级为"未达标"，不发出任何 SQL，上线后再接入。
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

    // 列集收缩到 013 实际列；is_unlocked 取关联 user_achievements.id（无关联即未解锁）
    var [achievements] = await pool.execute(
      'SELECT a.id, a.code, a.name, a.description, a.icon, a.category, a.created_at, ' +
      'ua.id AS is_unlocked, ua.unlocked_at ' +
      'FROM achievements a ' +
      'LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? ' +
      whereClause + ' ORDER BY a.category ASC, a.id ASC',
      [req.userId].concat(params)
    );

    // Group by category
    var grouped = {};
    for (var i = 0; i < achievements.length; i++) {
      var ach = achievements[i];
      if (!grouped[ach.category]) grouped[ach.category] = [];
      grouped[ach.category].push(ach);
    }

    // Summary stats（achievements 表无 points 列，合计固定为 0，补列后再启用）
    var totalAchievements = achievements.length;
    var unlockedCount = achievements.filter(function(a) { return a.is_unlocked !== null; }).length;

    res.json({
      achievements: achievements,
      grouped: grouped,
      summary: {
        total: totalAchievements,
        unlocked: unlockedCount,
        progressPercent: totalAchievements > 0 ? Math.round((unlockedCount / totalAchievements) * 100) : 0,
        totalPoints: 0,
        earnedPoints: 0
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

    // mysql2 预编译协议下 LIMIT 的参数须以字符串绑定（数字会报
    // ER_WRONG_ARGUMENTS / Incorrect arguments to mysqld_stmt_execute）
    var [recentUnlocks] = await pool.execute(
      'SELECT ua.id AS unlock_id, ua.unlocked_at, a.id, a.code, a.name, a.description, a.icon, a.category ' +
      'FROM user_achievements ua INNER JOIN achievements a ON a.id = ua.achievement_id ' +
      'WHERE ua.user_id = ? ORDER BY ua.unlocked_at DESC LIMIT ?',
      [req.userId, String(limit)]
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

      var shouldUnlock = false;

      switch (ach.code) {
        case 'first_login': shouldUnlock = true; break;
        case 'first_game':
          // 语义对齐 routes/games.js 内联解锁：完成 1 局
          var [fg] = await pool.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ?', [req.userId]);
          shouldUnlock = fg[0].cnt >= 1; break;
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
          // grammar_progress（014）无 is_mastered 列：以"练习满 10 题且正确率 >= 80%"表达掌握
          var [gm] = await pool.execute(
            'SELECT COUNT(*) AS cnt FROM grammar_progress WHERE user_id = ? AND exercises_completed >= 10 AND accuracy >= 80',
            [req.userId]
          );
          shouldUnlock = gm[0].cnt >= 10; break;
        case 'reading_10':
          // reading_completions（015）每行即一次完成，无 status 列
          var [r10] = await pool.execute('SELECT COUNT(*) AS cnt FROM reading_completions WHERE user_id = ?', [req.userId]);
          shouldUnlock = r10[0].cnt >= 10; break;
        case 'reading_50':
          var [r50] = await pool.execute('SELECT COUNT(*) AS cnt FROM reading_completions WHERE user_id = ?', [req.userId]);
          shouldUnlock = r50[0].cnt >= 50; break;
        case 'listening_20':
          // listening 模块未上线（listening_completions 表不存在）：分片降级为未达标，
          // 不发 SQL；listening 上线后接入真实统计
          shouldUnlock = false; break;
        case 'streak_7':
          var s7 = await calculateStreak(req.userId);
          shouldUnlock = s7 >= 7; break;
        case 'streak_30':
          var s30 = await calculateStreak(req.userId);
          shouldUnlock = s30 >= 30; break;
        case 'games_10':
          var [g10] = await pool.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ?', [req.userId]);
          shouldUnlock = g10[0].cnt >= 10; break;
        case 'games_50':
          // 语义对齐 routes/games.js 内联解锁：完成 50 局
          var [g50] = await pool.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ?', [req.userId]);
          shouldUnlock = g50[0].cnt >= 50; break;
        case 'perfect_game':
          var [pg] = await pool.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ? AND accuracy = 100', [req.userId]);
          shouldUnlock = pg[0].cnt >= 1; break;
        case 'writing_5':
          // writing 模块未上线（writing_essays 表不存在）：分片降级为未达标，
          // 不发 SQL；writing 上线后接入真实统计
          shouldUnlock = false; break;
        case 'all_rounder':
          var [at] = await pool.execute('SELECT COUNT(DISTINCT item_type) AS types FROM learning_activities WHERE user_id = ?', [req.userId]);
          shouldUnlock = at[0].types >= 4; break;
        default: break;
      }

      if (shouldUnlock) {
        // INSERT IGNORE + affectedRows 门控：并发 /check 或与 games.js 内联解锁撞车时
        // 由 uk_user_achievement 唯一键兜底，只在实际插入时通知，绝无 ER_DUP 500
        var [insResult] = await pool.execute(
          'INSERT IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) VALUES (?, ?, NOW())',
          [req.userId, ach.id]
        );
        if (!insResult || insResult.affectedRows === 0) continue;

        newlyUnlocked.push({
          id: ach.id, code: ach.code, name: ach.name, icon: ach.icon, category: ach.category
        });

        // Send notification for each new unlock
        await NotificationService.create(req.userId, {
          type: 'achievement',
          title: '成就解锁！',
          message: '恭喜你解锁了成就：' + ach.name,
          metadata: JSON.stringify({ achievementId: ach.id, code: ach.code })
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
      // 阅读分片用 reading_completions.completed_at（015；passage_reads 表不存在）
      var [activity] = await pool.execute(
        '(SELECT 1 FROM learning_activities WHERE user_id = ? AND DATE(created_at) = ? LIMIT 1) UNION (SELECT 1 FROM reading_completions WHERE user_id = ? AND DATE(completed_at) = ? LIMIT 1) UNION (SELECT 1 FROM game_history WHERE user_id = ? AND DATE(played_at) = ? LIMIT 1)',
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
    // By category（achievements 无 points 列，积分维度收缩）
    var [categoryStats] = await pool.execute(
      'SELECT a.category, COUNT(*) AS total, COALESCE(SUM(CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END), 0) AS unlocked ' +
      'FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? GROUP BY a.category ORDER BY a.category',
      [req.userId]
    );

    // achievements（013）无 difficulty 列：难度维度暂缺，补列后再启用
    var difficultyStats = [];

    // Overall totals（积分同上收缩为 0）
    var [overallStats] = await pool.execute(
      'SELECT COUNT(*) AS total_achievements, COALESCE(SUM(CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END), 0) AS unlocked_count ' +
      'FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ?',
      [req.userId]
    );
    var overall = overallStats[0];

    // Unlock timeline (by month)
    var [timelineData] = await pool.execute(
      'SELECT DATE_FORMAT(unlocked_at, "%Y-%m") AS month, COUNT(*) AS unlocks FROM user_achievements WHERE user_id = ? GROUP BY DATE_FORMAT(unlocked_at, "%Y-%m") ORDER BY month DESC LIMIT 12',
      [req.userId]
    );

    // Next achievable hints（无 is_hidden/name_cn/difficulty 列，收缩到实际列）
    var [nextAchievable] = await pool.execute(
      'SELECT a.id, a.code, a.name, a.description, a.icon, a.category ' +
      'FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? WHERE ua.id IS NULL ORDER BY a.id ASC LIMIT 5',
      [req.userId]
    );

    res.json({
      overall: {
        total: overall.total_achievements || 0,
        unlocked: overall.unlocked_count || 0,
        progressPercent: overall.total_achievements > 0 ? Math.round((overall.unlocked_count / overall.total_achievements) * 100) : 0,
        totalPoints: 0,
        earnedPoints: 0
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
