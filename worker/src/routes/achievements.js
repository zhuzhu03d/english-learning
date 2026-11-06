'use strict';

/* Achievement Routes（自 server/routes/achievements.js 移植，泳道④ Wave 1）
 * List all achievements with unlock status, check/unlock, stats.
 *
 * Schema 对齐说明（沿旧栈 P1 切片注释 + D1 方言差异）：
 * 以下 SQL 全部按实际 migration 收缩/改写，不引用幻影列/表：
 *   - achievements（server 013 / 泳道①迁移）实际列为 id/code/name/description/icon/
 *     category/created_at；原 SELECT 的 name_cn/description_cn/difficulty/points/
 *     requirements/is_hidden 均不存在（seed-games 的 name/description 本身即中文）。
 *   - 语法进度用 grammar_progress（server 014，无 is_mastered 列，以
 *     exercises_completed/accuracy 表达"掌握"语义）。
 *   - 阅读完成用 reading_completions（server 015，无 status 列，每行即一次完成）。
 *   - listening/writing 模块未上线（listening_completions/writing_essays 表不存在），
 *     对应进度分片降级为"未达标"，不发出任何 SQL，上线后再接入。
 * 方言差异：
 *   - INSERT IGNORE → INSERT OR IGNORE（UNIQUE 约束 uk_user_achievement 保留是前提；
 *     并发 /check 或与 games 路由内联解锁撞车时唯一键兜底，affectedRows=0 → 不通知，
 *     绝无 ER_DUP 500）
 *   - DATE_FORMAT(x, "%Y-%m") → strftime('%Y-%m', x)
 *   - DATE(x) 两栈通用（SQLite date() 函数名大小写不敏感）
 *   - LIMIT ? 数字绑定（旧栈 String(limit) 是 mysql2 预编译协议缺陷的规避，D1 不需要）
 * 限流未移植：Workers Rate Limiting 由 Block 12 统一挂载。
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var NotificationService = require('../services/notification.service');
var { sqliteDateToMs, msToSqlite, beijingDateFromMs, countStreakDays } = require('../utils/sqlite-date');

var router = new Hono();

// ============================================================
// GET / - All achievements with unlock status
// ============================================================
router.get('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var category = c.req.query('category') || '';

  var conditions = [];
  var params = [];

  if (category) {
    conditions.push('a.category = ?');
    params.push(category);
  }

  var whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

  // 列集收缩到 013 实际列；is_unlocked 取关联 user_achievements.id（无关联即未解锁）
  var [achievements] = await db.execute(
    'SELECT a.id, a.code, a.name, a.description, a.icon, a.category, a.created_at, ' +
    'ua.id AS is_unlocked, ua.unlocked_at ' +
    'FROM achievements a ' +
    'LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? ' +
    whereClause + ' ORDER BY a.category ASC, a.id ASC',
    [userId].concat(params)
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

  return c.json({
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
});

// ============================================================
// GET /recent - Recently unlocked achievements
// ============================================================
router.get('/recent', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var limit = parseInt(c.req.query('limit')) || 10;
  if (limit < 1 || limit > 50) limit = 10;

  // LIMIT 数字绑定（旧栈 String(limit) 规避 mysql2 ER_WRONG_ARGUMENTS，D1 不需要）
  var [recentUnlocks] = await db.execute(
    'SELECT ua.id AS unlock_id, ua.unlocked_at, a.id, a.code, a.name, a.description, a.icon, a.category ' +
    'FROM user_achievements ua INNER JOIN achievements a ON a.id = ua.achievement_id ' +
    'WHERE ua.user_id = ? ORDER BY ua.unlocked_at DESC LIMIT ?',
    [userId, limit]
  );

  return c.json({ recent: recentUnlocks });
});

// ============================================================
// POST /check - Check and unlock new achievements
// ============================================================
router.post('/check', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var newlyUnlocked = [];

  // Get all achievement definitions that user hasn't unlocked yet
  var [lockedAchievements] = await db.execute(
    'SELECT a.* FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? WHERE ua.id IS NULL',
    [userId]
  );

  for (var i = 0; i < lockedAchievements.length; i++) {
    var ach = lockedAchievements[i];

    var shouldUnlock = false;

    switch (ach.code) {
      case 'first_login': shouldUnlock = true; break;
      case 'first_game':
        // 语义对齐 games 路由内联解锁：完成 1 局
        var [fg] = await db.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ?', [userId]);
        shouldUnlock = fg[0].cnt >= 1; break;
      case 'vocabulary_50':
        var [vc] = await db.execute('SELECT COUNT(*) AS cnt FROM user_vocabulary_list WHERE user_id = ?', [userId]);
        shouldUnlock = vc[0].cnt >= 50; break;
      case 'vocabulary_200':
        var [v200] = await db.execute('SELECT COUNT(*) AS cnt FROM user_vocabulary_list WHERE user_id = ?', [userId]);
        shouldUnlock = v200[0].cnt >= 200; break;
      case 'vocabulary_500':
        var [v500] = await db.execute('SELECT COUNT(*) AS cnt FROM user_vocabulary_list WHERE user_id = ?', [userId]);
        shouldUnlock = v500[0].cnt >= 500; break;
      case 'grammar_master':
        // grammar_progress（014）无 is_mastered 列：以"练习满 10 题且正确率 >= 80%"表达掌握
        var [gm] = await db.execute(
          'SELECT COUNT(*) AS cnt FROM grammar_progress WHERE user_id = ? AND exercises_completed >= 10 AND accuracy >= 80',
          [userId]
        );
        shouldUnlock = gm[0].cnt >= 10; break;
      case 'reading_10':
        // reading_completions（015）每行即一次完成，无 status 列
        var [r10] = await db.execute('SELECT COUNT(*) AS cnt FROM reading_completions WHERE user_id = ?', [userId]);
        shouldUnlock = r10[0].cnt >= 10; break;
      case 'reading_50':
        var [r50] = await db.execute('SELECT COUNT(*) AS cnt FROM reading_completions WHERE user_id = ?', [userId]);
        shouldUnlock = r50[0].cnt >= 50; break;
      case 'listening_20':
        // listening 模块未上线（listening_completions 表不存在）：分片降级为未达标，
        // 不发 SQL；listening 上线后接入真实统计
        shouldUnlock = false; break;
      case 'streak_7':
        var s7 = await calculateStreak(db, userId);
        shouldUnlock = s7 >= 7; break;
      case 'streak_30':
        var s30 = await calculateStreak(db, userId);
        shouldUnlock = s30 >= 30; break;
      case 'games_10':
        var [g10] = await db.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ?', [userId]);
        shouldUnlock = g10[0].cnt >= 10; break;
      case 'games_50':
        // 语义对齐 games 路由内联解锁：完成 50 局
        var [g50] = await db.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ?', [userId]);
        shouldUnlock = g50[0].cnt >= 50; break;
      case 'perfect_game':
        var [pg] = await db.execute('SELECT COUNT(*) AS cnt FROM game_history WHERE user_id = ? AND accuracy = 100', [userId]);
        shouldUnlock = pg[0].cnt >= 1; break;
      case 'writing_5':
        // writing 模块未上线（writing_essays 表不存在）：分片降级为未达标，
        // 不发 SQL；writing 上线后接入真实统计
        shouldUnlock = false; break;
      case 'all_rounder':
        var [at] = await db.execute('SELECT COUNT(DISTINCT item_type) AS types FROM learning_activities WHERE user_id = ?', [userId]);
        shouldUnlock = at[0].types >= 4; break;
      default: break;
    }

    if (shouldUnlock) {
      // INSERT OR IGNORE + affectedRows 门控：并发 /check 或与 games 内联解锁撞车时
      // 由 uk_user_achievement 唯一键兜底，只在实际插入时通知，绝无 ER_DUP 500
      var [insResult] = await db.execute(
        "INSERT OR IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) VALUES (?, ?, datetime('now'))",
        [userId, ach.id]
      );
      if (!insResult || insResult.affectedRows === 0) continue;

      newlyUnlocked.push({
        id: ach.id, code: ach.code, name: ach.name, icon: ach.icon, category: ach.category
      });

      // Send notification for each new unlock
      await NotificationService.create(db, userId, {
        type: 'achievement',
        title: '成就解锁！',
        message: '恭喜你解锁了成就：' + ach.name,
        metadata: JSON.stringify({ achievementId: ach.id, code: ach.code })
      });
    }
  }

  return c.json({ message: '检查完成', newlyUnlocked: newlyUnlocked, count: newlyUnlocked.length });
});

async function calculateStreak(db, userId) {
  try {
    // 单查三表窗口内时间戳（UNION ALL 一条语句），JS 侧转北京日期后从"今天(北京)"
    // 往回数（旧版逐日三表 UNION 为每日一查，最长 365 次往返）。
    // 阅读分片用 reading_completions.completed_at（015；passage_reads 表不存在）。
    // 库内存 UTC 时刻不改，北京日界（UTC+8）在 JS 侧定。
    var cutoff = msToSqlite(Date.now() - 371 * 86400000);
    var [rows] = await db.execute(
      'SELECT created_at AS ts FROM learning_activities WHERE user_id = ? AND created_at >= ? ' +
      'UNION ALL SELECT completed_at FROM reading_completions WHERE user_id = ? AND completed_at >= ? ' +
      'UNION ALL SELECT played_at FROM game_history WHERE user_id = ? AND played_at >= ?',
      [userId, cutoff, userId, cutoff, userId, cutoff]
    );
    var dates = [];
    for (var i = 0; i < rows.length; i++) {
      dates.push(beijingDateFromMs(sqliteDateToMs(rows[i].ts)));
    }
    return countStreakDays(dates, 365);
  } catch (e) { return 0; }
}

// ============================================================
// GET /stats - Achievement statistics with progress tracking
// ============================================================
router.get('/stats', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  // By category（achievements 无 points 列，积分维度收缩）
  var [categoryStats] = await db.execute(
    'SELECT a.category, COUNT(*) AS total, COALESCE(SUM(CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END), 0) AS unlocked ' +
    'FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? GROUP BY a.category ORDER BY a.category',
    [userId]
  );

  // achievements（013）无 difficulty 列：难度维度暂缺，补列后再启用
  var difficultyStats = [];

  // Overall totals（积分同上收缩为 0）
  var [overallStats] = await db.execute(
    'SELECT COUNT(*) AS total_achievements, COALESCE(SUM(CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END), 0) AS unlocked_count ' +
    'FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ?',
    [userId]
  );
  var overall = overallStats[0];

  // Unlock timeline (by month)——DATE_FORMAT → strftime（方言改写，输出同为 'YYYY-MM'）
  var [timelineData] = await db.execute(
    "SELECT strftime('%Y-%m', unlocked_at) AS month, COUNT(*) AS unlocks FROM user_achievements WHERE user_id = ? GROUP BY strftime('%Y-%m', unlocked_at) ORDER BY month DESC LIMIT 12",
    [userId]
  );

  // Next achievable hints（无 is_hidden/name_cn/difficulty 列，收缩到实际列）
  var [nextAchievable] = await db.execute(
    'SELECT a.id, a.code, a.name, a.description, a.icon, a.category ' +
    'FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ? WHERE ua.id IS NULL ORDER BY a.id ASC LIMIT 5',
    [userId]
  );

  return c.json({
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
});

module.exports = router;
