var pool = require('../config/database');

/**
 * StatsService - Comprehensive learning statistics, analytics, and reporting
 */
var StatsService = {

  /**
   * Get dashboard overview statistics for a user
   * @param {number} userId
   * @returns {Object} Complete dashboard data
   */
  async getDashboardStats(userId) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Core user stats
      var coreSql = `
        SELECT
          us.*,
          u.username, u.nickname, u.avatar_url,
          u.target_level, u.last_login_at,
          u.created_at as member_since
        FROM user_stats us
        JOIN users u ON us.user_id = u.id
        WHERE us.user_id = ?
      `;
      var [coreRows] = await conn.query(coreSql, [userId]);
      var core = coreRows[0] || {};

      // Today's activity
      var todaySql = `
        SELECT
          (SELECT COUNT(*) FROM exercise_results
           WHERE user_id = ? AND DATE(created_at) = CURDATE()) as exercises_today,
          (SELECT COUNT(*) FROM reading_completions
           WHERE user_id = ? AND DATE(completed_at) = CURDATE()) as readings_today,
          (SELECT COUNT(*) FROM games
           WHERE user_id = ? AND status = 'completed'
           AND DATE(completed_at) = CURDATE()) as games_today,
          (SELECT COUNT(*) FROM review_logs
           WHERE user_id = ? AND DATE(created_at) = CURDATE()) as reviews_today,
          (SELECT COALESCE(SUM(xp.amount), 0) FROM xp_transactions xp
           WHERE xp.user_id = ? AND DATE(xp.created_at) = CURDATE()) as xp_today
      `;
      var [todayRows] = await conn.query(todaySql, [
        userId, userId, userId, userId, userId
      ]);
      var today = todayRows[0];

      // Weekly progress comparison
      var weeklySql = `
        SELECT
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions
           WHERE user_id = ?
           AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as xp_this_week,
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions
           WHERE user_id = ?
           AND created_at BETWEEN DATE_SUB(NOW(), INTERVAL 14 DAY)
           AND DATE_SUB(NOW(), INTERVAL 7 DAY)) as xp_last_week,
          (SELECT COUNT(*) FROM exercise_results
           WHERE user_id = ?
           AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as exercises_this_week,
          (SELECT COUNT(*) FROM reading_completions
           WHERE user_id = ?
           AND completed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as readings_this_week
      `;
      var [weeklyRows] = await conn.query(weeklySql, [
        userId, userId, userId, userId
      ]);
      var weekly = weeklyRows[0];

      // Streak info
      var streakSql = `
        SELECT current_streak, best_streak, last_game_played, last_study_date
        FROM user_stats WHERE user_id = ?
      `;
      var [streakRows] = await conn.query(streakSql, [userId]);

      // Level progress
      var levelProgress = this._calculateLevel(core.total_xp || 0);

      // Recent achievements
      var achievementsSql = `
        SELECT ua.achievement_id, a.name, a.description, a.icon,
               a.xp_reward, ua.unlocked_at
        FROM user_achievements ua
        JOIN achievements a ON ua.achievement_id = a.id
        WHERE ua.user_id = ? AND ua.unlocked_at IS NOT NULL
        ORDER BY ua.unlocked_at DESC
        LIMIT 5
      `;
      var [achRows] = await conn.query(achievementsSql, [userId]);

      // Goals progress
      var goalsSql = `
        SELECT id, goal_type, target_value, current_value,
               unit, deadline, is_completed, created_at
        FROM user_goals
        WHERE user_id = ? AND is_completed = 0
        ORDER BY deadline ASC
        LIMIT 5
      `;
      var [goalsRows] = await conn.query(goalsSql, [userId]);

      return {
        success: true,
        data: {
          core: core,
          today: today,
          weekly: weekly,
          streak: streakRows[0],
          levelProgress: levelProgress,
          recentAchievements: achRows,
          activeGoals: goalsRows
        }
      };

    } catch (err) {
      console.error('Get dashboard stats error:', err);
      return { success: false, error: 'Failed to load dashboard' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Get daily statistics trend over specified number of days
   * @param {number} userId
   * @param {number} days - Number of days to look back
   * @returns {Array} Daily stats data points
   */
  async getDailyStats(userId, days) {
    try {
      var sql = `
        SELECT
          d.date,
          COALESCE(ex.exercises_count, 0) as exercises,
          COALESCE(rc.readings_count, 0) as readings,
          COALESCE(g.games_count, 0) as games,
          COALESCE(rev.reviews_count, 0) as reviews,
          COALESCE(xp.xp_amount, 0) as xp,
          COALESCE(ex.correct_count, 0) as correct_answers,
          COALESCE(ex.total_count, 0) as total_answers
        FROM (
          SELECT DATE(DATE_SUB(CURDATE(), INTERVAL n DAY)) as date
          FROM (SELECT 0 n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4
                UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9
                UNION SELECT 10 UNION SELECT 11 UNION SELECT 12 UNION SELECT 13 UNION SELECT 14
                UNION SELECT 15 UNION SELECT 16 UNION SELECT 17 UNION SELECT 18 UNION SELECT 19
                UNION SELECT 20 UNION SELECT 21 UNION SELECT 22 UNION SELECT 23 UNION SELECT 24
                UNION SELECT 25 UNION SELECT 26 UNION SELECT 27 UNION SELECT 28 UNION SELECT 29) numbers
          WHERE n < ?
        ) d
        LEFT JOIN (
          SELECT DATE(created_at) as dt,
                 COUNT(*) as exercises_count,
                 SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) as correct_count,
                 COUNT(*) as total_count
          FROM exercise_results
          WHERE user_id = ?
          GROUP BY DATE(created_at)
        ) ex ON d.date = ex.dt
        LEFT JOIN (
          SELECT DATE(completed_at) as dt, COUNT(*) as readings_count
          FROM reading_completions
          WHERE user_id = ?
          GROUP BY DATE(completed_at)
        ) rc ON d.date = rc.dt
        LEFT JOIN (
          SELECT DATE(completed_at) as dt, COUNT(*) as games_count
          FROM games
          WHERE user_id = ? AND status = 'completed'
          GROUP BY DATE(completed_at)
        ) g ON d.date = g.dt
        LEFT JOIN (
          SELECT DATE(created_at) as dt, COUNT(*) as reviews_count
          FROM review_logs
          WHERE user_id = ?
          GROUP BY DATE(created_at)
        ) rev ON d.date = rev.dt
        LEFT JOIN (
          SELECT DATE(created_at) as dt, SUM(amount) as xp_amount
          FROM xp_transactions
          WHERE user_id = ?
          GROUP BY DATE(created_at)
        ) xp ON d.date = xp.dt
        ORDER BY d.date DESC
      `;
      var [rows] = await pool.query(sql, [
        days || 30, userId, userId, userId, userId, userId
      ]);

      return { success: true, data: rows, period: days + ' days' };

    } catch (err) {
      console.error('Get daily stats error:', err);
      return { success: false, error: 'Failed to get daily stats' };
    }
  },

  /**
   * Get weekly summary with comparisons to previous week
   * @param {number} userId
   * @returns {Object} Weekly summary
   */
  async getWeeklySummary(userId) {
    try {
      var sql = `
        SELECT
          -- This week's data
          (SELECT COUNT(*) FROM exercise_results er
           WHERE er.user_id = ?
           AND er.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as week_exercises,
          (SELECT SUM(CASE WHEN er.is_correct = 1 THEN 1 ELSE 0 END) FROM exercise_results er
           WHERE er.user_id = ?
           AND er.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as week_correct,
          (SELECT COUNT(*) FROM reading_completions rc
           WHERE rc.user_id = ?
           AND rc.completed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as week_readings,
          (SELECT COUNT(*) FROM games g
           WHERE g.user_id = ? AND g.status = 'completed'
           AND g.completed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as week_games,
          (SELECT COALESCE(SUM(score), 0) FROM games g
           WHERE g.user_id = ? AND g.status = 'completed'
           AND g.completed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as week_game_score,
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions xp
           WHERE xp.user_id = ?
           AND xp.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as week_xp,
          -- Previous week for comparison
          (SELECT COUNT(*) FROM exercise_results er
           WHERE er.user_id = ?
           AND er.created_at BETWEEN DATE_SUB(NOW(), INTERVAL 14 DAY)
           AND DATE_SUB(NOW(), INTERVAL 7 DAY)) as prev_exercises,
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions xp
           WHERE xp.user_id = ?
           AND xp.created_at BETWEEN DATE_SUB(NOW(), INTERVAL 14 DAY)
           AND DATE_SUB(NOW(), INTERVAL 7 DAY)) as prev_xp,
          -- Active days this week
          (SELECT COUNT(DISTINCT DATE(er.created_at)) FROM exercise_results er
           WHERE er.user_id = ?
           AND er.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as active_days
      `;
      var [rows] = await pool.query(sql, [
        userId, userId, userId, userId, userId, userId,
        userId, userId, userId
      ]);

      var data = rows[0];
      var weekTotal = parseInt(data.week_exercises || 0) +
                      parseInt(data.week_readings || 0) +
                      parseInt(data.week_games || 0);
      var prevTotal = parseInt(data.prev_exercises || 0);

      return {
        success: true,
        data: {
          thisWeek: {
            exercises: parseInt(data.week_exercises || 0),
            correctAnswers: parseInt(data.week_correct || 0),
            readings: parseInt(data.week_readings || 0),
            games: parseInt(data.week_games || 0),
            gameScore: parseInt(data.week_game_score || 0),
            xpEarned: parseInt(data.week_xp || 0),
            totalActivities: weekTotal,
            activeDays: parseInt(data.active_days || 0)
          },
          previousWeek: {
            exercises: parseInt(data.prev_exercises || 0),
            xpEarned: parseInt(data.prev_xp || 0),
            totalActivities: prevTotal
          },
          change: {
            activities: prevTotal > 0
              ? Math.round(((weekTotal - prevTotal) / prevTotal) * 100)
              : (weekTotal > 0 ? 100 : 0),
            xp: parseInt(data.prev_xp || 0) > 0
              ? Math.round(((parseInt(data.week_xp || 0) - parseInt(data.prev_xp || 0)) / parseInt(data.prev_xp || 0)) * 100)
              : (parseInt(data.week_xp || 0) > 0 ? 100 : 0)
          }
        }
      };

    } catch (err) {
      console.error('Get weekly summary error:', err);
      return { success: false, error: 'Failed to generate weekly summary' };
    }
  },

  /**
   * Get monthly summary with detailed breakdowns
   * @param {number} userId
   * @param {string} month - YYYY-MM format, or null for current month
   * @returns {Object} Monthly summary
   */
  async getMonthlySummary(userId, month) {
    try {
      var targetMonth = month || new Date().toISOString().slice(0, 7);
      var startDate = targetMonth + '-01';
      var endDate = targetMonth + '-31';

      var sql = `
        SELECT
          -- Monthly totals
          (SELECT COUNT(*) FROM exercise_results
           WHERE user_id = ? AND created_at >= ? AND created_at < ?) as total_exercises,
          (SELECT SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) FROM exercise_results
           WHERE user_id = ? AND created_at >= ? AND created_at < ?) as total_correct,
          (SELECT COUNT(*) FROM reading_completions
           WHERE user_id = ? AND completed_at >= ? AND completed_at < ?) as total_readings,
          (SELECT COUNT(*) FROM games
           WHERE user_id = ? AND status = 'completed'
           AND completed_at >= ? AND completed_at < ?) as total_games,
          (SELECT COALESCE(SUM(score), 0) FROM games
           WHERE user_id = ? AND status = 'completed'
           AND completed_at >= ? AND completed_at < ?) as total_game_score,
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions
           WHERE user_id = ? AND created_at >= ? AND created_at < ?) as total_xp,
          (SELECT COUNT(DISTINCT DATE(created_at)) FROM exercise_results
           WHERE user_id = ? AND created_at >= ? AND created_at < ?) as study_days,
          -- Best day
          (SELECT DATE(created_at) as best_day FROM exercise_results
           WHERE user_id = ? AND created_at >= ? AND created_at < ?
           GROUP BY DATE(created_at)
           ORDER BY COUNT(*) DESC LIMIT 1) as best_day_info
      `;
      var [rows] = await pool.query(sql, [
        startDate, endDate, startDate, endDate,
        startDate, endDate, startDate, endDate,
        startDate, endDate, startDate, endDate,
        startDate, endDate, startDate, endDate,
        startDate, endDate, startDate, endDate,
        startDate, endDate, startDate, endDate
      ]);

      var data = rows[0];

      // Daily breakdown for the month
      var dailySql = `
        SELECT
          DATE(d.day) as date,
          COALESCE(ex.cnt, 0) as exercises,
          COALESCE(rc.cnt, 0) as readings,
          COALESCE(g.cnt, 0) as games,
          COALESCE(xp.amt, 0) as xp
        FROM (
          SELECT DATE_ADD(?, INTERVAL seq DAY) as day
          FROM (
            SELECT 0 seq UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4
            UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9
            UNION SELECT 10 UNION SELECT 11 UNION SELECT 12 UNION SELECT 13 UNION SELECT 14
            UNION SELECT 15 UNION SELECT 16 UNION SELECT 17 UNION SELECT 18 UNION SELECT 19
            UNION SELECT 20 UNION SELECT 21 UNION SELECT 22 UNION SELECT 23 UNION SELECT 24
            UNION SELECT 25 UNION SELECT 26 UNION SELECT 27 UNION SELECT 28 UNION SELECT 29
            UNION SELECT 30
          ) seq
          WHERE DATE_ADD(?, INTERVAL seq DAY) <= LAST_DAY(?)
        ) d
        LEFT JOIN (
          SELECT DATE(created_at) as dt, COUNT(*) as cnt
          FROM exercise_results WHERE user_id = ?
          AND created_at >= ? AND created_at < ?
          GROUP BY DATE(created_at)
        ) ex ON DATE(d.day) = ex.dt
        LEFT JOIN (
          SELECT DATE(completed_at) as dt, COUNT(*) as cnt
          FROM reading_completions WHERE user_id = ?
          AND completed_at >= ? AND completed_at < ?
          GROUP BY DATE(completed_at)
        ) rc ON DATE(d.day) = rc.dt
        LEFT JOIN (
          SELECT DATE(completed_dt) as dt, COUNT(*) as cnt
          FROM (SELECT completed_at as completed_dt FROM games
                WHERE user_id = ? AND status = 'completed'
                AND completed_at >= ? AND completed_at < ?) sub
          GROUP BY DATE(completed_dt)
        ) g ON DATE(d.day) = g.dt
        LEFT JOIN (
          SELECT DATE(created_at) as dt, SUM(amount) as amt
          FROM xp_transactions WHERE user_id = ?
          AND created_at >= ? AND created_at < ?
          GROUP BY DATE(created_at)
        ) xp ON DATE(d.day) = xp.dt
        ORDER BY d.day ASC
      `;
      var [dailyRows] = await pool.query(dailySql, [
        startDate, startDate, startDate,
        userId, startDate, endDate,
        userId, startDate, endDate,
        userId, startDate, endDate,
        userId, startDate, endDate
      ]);

      return {
        success: true,
        data: {
          summary: data,
          dailyBreakdown: dailyRows,
          month: targetMonth
        }
      };

    } catch (err) {
      console.error('Get monthly summary error:', err);
      return { success: false, error: 'Failed to generate monthly summary' };
    }
  },

  /**
   * Get streak information (current and best streak)
   * @param {number} userId
   * @returns {Object} Streak details
   */
  async getStreakInfo(userId) {
    try {
      // Get current stored streak values
      var currentSql = `
        SELECT current_streak, best_streak, last_study_date,
               last_game_played
        FROM user_stats
        WHERE user_id = ?
      `;
      var [currentRows] = await pool.query(currentSql, [userId]);
      var current = currentRows[0] || { current_streak: 0, best_streak: 0 };

      // Calculate actual streak from activity log
      var activityDatesSql = `
        SELECT DISTINCT DATE(activity_date) as active_date
        FROM (
          SELECT created_at as activity_date FROM exercise_results
          WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 365 DAY)
          UNION ALL
          SELECT completed_at FROM reading_completions
          WHERE user_id = ? AND completed_at >= DATE_SUB(CURDATE(), INTERVAL 365 DAY)
          UNION ALL
          SELECT completed_at FROM games
          WHERE user_id = ? AND status = 'completed'
          AND completed_at >= DATE_SUB(CURDATE(), INTERVAL 365 DAY)
          UNION ALL
          SELECT created_at FROM review_logs
          WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 365 DAY)
        ) all_activities
        ORDER BY active_date DESC
      `;
      var [dateRows] = await pool.query(activityDatesSql, [
        userId, userId, userId, userId
      ]);

      // Calculate consecutive streak
      var calculatedStreak = 0;
      var calculatedBestStreak = 0;
      var tempStreak = 0;

      if (dateRows.length > 0) {
        // Check if today or yesterday was active
        var latestDate = new Date(dateRows[0].active_date);
        var today = new Date();
        today.setHours(0, 0, 0, 0);
        var yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (latestDate.getTime() === today.getTime() ||
            latestDate.getTime() === yesterday.getTime()) {
          calculatedStreak = 1;
          for (var i = 1; i < dateRows.length; i++) {
            var currDate = new Date(dateRows[i].active_date);
            var prevDate = new Date(dateRows[i - 1].active_date);
            var diffDays = Math.round((prevDate - currDate) / (1000 * 60 * 60 * 24));
            if (diffDays === 1) {
              calculatedStreak++;
            } else {
              break;
            }
          }
        }

        // Find best streak
        tempStreak = 1;
        for (var j = 1; j < dateRows.length; j++) {
          var cDate = new Date(dateRows[j].active_date);
          var pDate = new Date(dateRows[j - 1].active_date);
          var diff = Math.round((pDate - cDate) / (1000 * 60 * 60 * 24));
          if (diff === 1) {
            tempStreak++;
            if (tempStreak > calculatedBestStreak) {
              calculatedBestStreak = tempStreak;
            }
          } else {
            tempStreak = 1;
          }
        }
        if (tempStreak > calculatedBestStreak) {
          calculatedBestStreak = tempStreak;
        }
      }

      // Update stored values if different
      if (calculatedStreak !== current.current_streak ||
          calculatedBestStreak > current.best_streak) {
        var updateSql = `
          UPDATE user_stats SET
            current_streak = ?,
            best_streak = GREATEST(best_streak, ?),
            updated_at = NOW()
          WHERE user_id = ?
        `;
        await pool.query(updateSql, [
          calculatedStreak, calculatedBestStreak, userId
        ]);
      }

      return {
        success: true,
        data: {
          currentStreak: calculatedStreak,
          bestStreak: Math.max(calculatedBestStreak, current.best_streak || 0),
          lastActiveDate: dateRows.length > 0 ? dateRows[0].active_date : null,
          totalActiveDays: dateRows.length
        }
      };

    } catch (err) {
      console.error('Get streak info error:', err);
      return { success: false, error: 'Failed to get streak info' };
    }
  },

  /**
   * Get heatmap data for GitHub-style activity visualization
   * @param {number} userId
   * @param {number} year - Year for heatmap (default current year)
   * @returns {Array} Heatmap data points
   */
  async getHeatmapData(userId, year) {
    try {
      var targetYear = year || new Date().getFullYear();
      var startDate = targetYear + '-01-01';
      var endDate = (targetYear + 1) + '-01-01';

      var sql = `
        SELECT
          DATE(activity_date) as date,
          COUNT(*) as count,
          COALESCE(SUM(xp_amount), 0) as total_xp
        FROM (
          SELECT created_at as activity_date, 0 as xp_amount
          FROM exercise_results
          WHERE user_id = ? AND created_at >= ? AND created_at < ?

          UNION ALL

          SELECT completed_at, 0
          FROM reading_completions
          WHERE user_id = ? AND completed_at >= ? AND completed_at < ?

          UNION ALL

          SELECT completed_at, 0
          FROM games
          WHERE user_id = ? AND status = 'completed'
          AND completed_at >= ? AND completed_at < ?

          UNION ALL

          SELECT created_at, amount
          FROM xp_transactions
          WHERE user_id = ? AND created_at >= ? AND created_at < ?
        ) all_activity
        GROUP BY DATE(activity_date)
        ORDER BY date ASC
      `;
      var [rows] = await pool.query(sql, [
        startDate, endDate,
        startDate, endDate,
        startDate, endDate,
        startDate, endDate
      ]);

      // Determine intensity levels (0-4) based on count distribution
      var counts = rows.map(function(r) { return r.count; });
      counts.sort(function(a, b) { return a - b; });

      var level1 = counts[Math.floor(counts.length * 0.25)] || 1;
      var level2 = counts[Math.floor(counts.length * 0.5)] || 2;
      var level3 = counts[Math.floor(counts.length * 0.75)] || 3;

      var heatmapData = [];
      for (var i = 0; i < rows.length; i++) {
        var intensity = 0;
        if (rows[i].count >= level3) intensity = 4;
        else if (rows[i].count >= level2) intensity = 3;
        else if (rows[i].count >= level1) intensity = 2;
        else if (rows[i].count > 0) intensity = 1;

        heatmapData.push({
          date: rows[i].date,
          count: rows[i].count,
          xp: rows[i].total_xp,
          intensity: intensity
        });
      }

      return {
        success: true,
        data: heatmapData,
        year: targetYear,
        totalActiveDays: rows.length,
        thresholds: { level1: level1, level2: level2, level3: level3 }
      };

    } catch (err) {
      console.error('Get heatmap data error:', err);
      return { success: false, error: 'Failed to get heatmap data' };
    }
  },

  /**
   * Get XP earning history over time
   * @param {number} userId
   * @param {number} days
   * @returns {Array} XP history data points
   */
  async getXPHistory(userId, days) {
    try {
      var sql = `
        SELECT
          DATE(created_at) as date,
          SUM(amount) as total_xp,
          reason,
          COUNT(*) as transactions
        FROM xp_transactions
        WHERE user_id = ?
          AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(created_at), reason
        ORDER BY date DESC
      `;
      var [rows] = await pool.query(sql, [userId, days || 30]);

      // Aggregate by date
      var byDate = {};
      var reasons = [];

      for (var i = 0; i < rows.length; i++) {
        var row = rows[i];
        if (!byDate[row.date]) {
          byDate[row.date] = { date: row.date, total: 0, breakdown: {} };
        }
        byDate[row.date].total += parseInt(row.total_xp);
        byDate[row.date].breakdown[row.reason] = parseInt(row.total_xp);

        if (reasons.indexOf(row.reason) === -1) {
          reasons.push(row.reason);
        }
      }

      var result = Object.values(byDate).sort(function(a, b) {
        return new Date(a.date) - new Date(b.date);
      });

      // Running total
      var runningTotal = 0;
      for (var j = 0; j < result.length; j++) {
        runningTotal += result[j].total;
        result[j].runningTotal = runningTotal;
      }

      return {
        success: true,
        data: result,
        reasons: reasons,
        period: days + ' days',
        grandTotal: runningTotal
      };

    } catch (err) {
      console.error('Get XP history error:', err);
      return { success: false, error: 'Failed to get XP history' };
    }
  },

  /**
   * Get category-wise breakdown of learning activity
   * @param {number} userId
   * @returns {Object} Category breakdown
   */
  async getCategoryBreakdown(userId) {
    try {
      var sql = `
        SELECT
          'vocabulary' as category,
          (SELECT COUNT(*) FROM review_logs
           WHERE user_id = ?) as activity_count,
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions
           WHERE user_id = ? AND reason IN ('word_mastery', 'review')) as xp_earned,

          UNION ALL

        SELECT
          'grammar' as category,
          (SELECT COUNT(*) FROM exercise_results er
           JOIN grammar_exercises ge ON er.exercise_id = ge.id
           WHERE er.user_id = ?) as activity_count,
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions
           WHERE user_id = ? AND reason = 'grammar_exercise') as xp_earned,

          UNION ALL

        SELECT
          'reading' as category,
          (SELECT COUNT(*) FROM reading_completions
           WHERE user_id = ?) as activity_count,
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions
           WHERE user_id = ? AND reason = 'reading_passage') as xp_earned,

          UNION ALL

        SELECT
          'writing' as category,
          (SELECT COUNT(*) FROM essays
           WHERE user_id = ?) as activity_count,
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions
           WHERE user_id = ? AND reason = 'writing_essay') as xp_earned,

          UNION ALL

        SELECT
          'games' as category,
          (SELECT COUNT(*) FROM games
           WHERE user_id = ? AND status = 'completed') as activity_count,
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions
           WHERE user_id = ? AND reason = 'game_completion') as xp_earned
      `;
      var [rows] = await pool.query(sql, [
        userId, userId,
        userId, userId,
        userId, userId,
        userId, userId,
        userId, userId
      ]);

      var totalActivity = 0;
      var totalXP = 0;
      for (var k = 0; k < rows.length; k++) {
        totalActivity += parseInt(rows[k].activity_count || 0);
        totalXP += parseInt(rows[k].xp_earned || 0);
        rows[k].activityPercent = totalActivity > 0
          ? Math.round((parseInt(rows[k].activity_count || 0) / totalActivity) * 100)
          : 0;
        rows[k].xpPercent = totalXP > 0
          ? Math.round((parseInt(rows[k].xp_earned || 0) / totalXP) * 100)
          : 0;
      }

      return {
        success: true,
        data: rows,
        totals: { activity: totalActivity, xp: totalXP }
      };

    } catch (err) {
      console.error('Get category breakdown error:', err);
      return { success: false, error: 'Failed to get category breakdown' };
    }
  },

  /**
   * Get accuracy trend over time
   * @param {number} userId
   * @param {number} days
   * @returns {Array} Accuracy trend data
   */
  async getAccuracyTrend(userId, days) {
    try {
      var sql = `
        SELECT
          DATE(created_at) as date,
          COUNT(*) as total_attempts,
          SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) as correct,
          ROUND(
            SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) /
            NULLIF(COUNT(*), 0) * 100, 1
          ) as accuracy
        FROM exercise_results
        WHERE user_id = ?
          AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(created_at)
        ORDER BY date ASC
      `;
      var [rows] = await pool.query(sql, [userId, days || 30]);

      // Calculate moving average (7-day window)
      var movingAvg = [];
      var windowSize = 7;

      for (var i = 0; i < rows.length; i++) {
        var sum = 0;
        var count = 0;
        var startIdx = Math.max(0, i - windowSize + 1);

        for (var j = startIdx; j <= i; j++) {
          sum += parseFloat(rows[j].accuracy || 0);
          count++;
        }

        rows[i].movingAverage = count > 0 ? Math.round((sum / count) * 10) / 10 : 0;
      }

      // Overall average
      var totalCorrect = 0;
      var totalAttempts = 0;
      for (var m = 0; m < rows.length; m++) {
        totalCorrect += parseInt(rows[m].correct || 0);
        totalAttempts += parseInt(rows[m].total_attempts || 0);
      }
      var overallAccuracy = totalAttempts > 0
        ? Math.round((totalCorrect / totalAttempts) * 100)
        : 0;

      return {
        success: true,
        data: rows,
        overallAccuracy: overallAccuracy,
        period: days + ' days'
      };

    } catch (err) {
      console.error('Get accuracy trend error:', err);
      return { success: false, error: 'Failed to get accuracy trend' };
    }
  },

  /**
   * Generate a comprehensive report (weekly/monthly/custom)
   * @param {number} userId
   * @param {string} type - weekly, monthly, custom
   * @param {Object} options - Custom date range for custom reports
   * @returns {Object} Generated report
   */
  async generateReport(userId, type, options) {
    var conn;
    try {
      conn = await pool.getConnection();

      var reportData = {};
      var startDate, endDate, title;

      switch (type) {
        case 'weekly':
          startDate = new Date();
          startDate.setDate(startDate.getDate() - 7);
          endDate = new Date();
          title = 'Weekly Learning Report';
          break;
        case 'monthly':
          startDate = new Date();
          startDate.setDate(1);
          endDate = new Date();
          title = 'Monthly Learning Report';
          break;
        case 'custom':
          if (!options || !options.startDate || !options.endDate) {
            return { success: false, error: 'Start and end dates required for custom report' };
          }
          startDate = new Date(options.startDate);
          endDate = new Date(options.endDate);
          title = 'Custom Learning Report (' +
            options.startDate + ' to ' + options.endDate + ')';
          break;
        default:
          return { success: false, error: 'Invalid report type' };
      }

      var startStr = startDate.toISOString().slice(0, 19).replace('T', ' ');
      var endStr = endDate.toISOString().slice(0, 19).replace('T', ' ');

      // User info
      var userSql = `
        SELECT username, nickname, avatar_url, target_level,
               created_at as member_since
        FROM users WHERE id = ?
      `;
      var [userRows] = await conn.query(userSql, [userId]);
      reportData.user = userRows[0];

      // Period overview
      var overviewSql = `
        SELECT
          (SELECT COUNT(*) FROM exercise_results
           WHERE user_id = ? AND created_at BETWEEN ? AND ?) as total_exercises,
          (SELECT SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) FROM exercise_results
           WHERE user_id = ? AND created_at BETWEEN ? AND ?) as correct_exercises,
          (SELECT COUNT(*) FROM reading_completions
           WHERE user_id = ? AND completed_at BETWEEN ? AND ?) as passages_read,
          (SELECT COUNT(*) FROM games
           WHERE user_id = ? AND status = 'completed'
           AND completed_at BETWEEN ? AND ?) as games_played,
          (SELECT COALESCE(SUM(amount), 0) FROM xp_transactions
           WHERE user_id = ? AND created_at BETWEEN ? AND ?) as xp_earned,
          (SELECT COUNT(*) FROM essays
           WHERE user_id = ? AND created_at BETWEEN ? AND ?) as essays_written,
          (SELECT COUNT(DISTINCT DATE(created_at)) FROM exercise_results
           WHERE user_id = ? AND created_at BETWEEN ? AND ?) as study_days
      `;
      var [overviewRows] = await conn.query(overviewSql, [
        userId, startStr, endStr,
        userId, startStr, endStr,
        userId, startStr, endStr,
        userId, startStr, endStr,
        userId, startStr, endStr,
        userId, startStr, endStr,
        userId, startStr, endStr
      ]);
      reportData.overview = overviewRows[0];

      // Category breakdown
      var catBreakdown = await this.getCategoryBreakdown(userId);
      reportData.categoryBreakdown = catBreakdown.data;

      // Accuracy analysis
      var accSql = `
        SELECT
          ROUND(AVG(CASE WHEN is_correct = 1 THEN 100 ELSE 0 END), 1) as avg_accuracy,
          ROUND(MIN(CASE WHEN is_correct = 1 THEN 100 ELSE 0 END), 1) as worst_day,
          ROUND(MAX(CASE WHEN is_correct = 1 THEN 100 ELSE 0 END), 1) as best_day
        FROM exercise_results
        WHERE user_id = ? AND created_at BETWEEN ? AND ?
      `;
      var [accRows] = await conn.query(accSql, [userId, startStr, endStr]);
      reportData.accuracyAnalysis = accRows[0];

      // Strengths and weaknesses
      var strengthsSql = `
        SELECT gt.title as topic, gp.exercises_correct, gp.exercises_attempted,
               ROUND(gp.exercises_correct / NULLIF(gp.exercises_attempted, 0) * 100, 1) as accuracy
        FROM grammar_progress gp
        JOIN grammar_topics gt ON gp.topic_id = gt.id
        WHERE gp.user_id = ?
          AND gp.last_practiced BETWEEN ? AND ?
          AND gp.exercises_attempted >= 3
        ORDER BY accuracy DESC
        LIMIT 5
      `;
      var [strengthRows] = await conn.query(strengthsSql, [userId, startStr, endStr]);
      reportData.strengths = strengthRows;

      var weaknessesSql = `
        SELECT gt.title as topic, gp.exercises_correct, gp.exercises_attempted,
               ROUND(gp.exercises_correct / NULLIF(gp.exercises_attempted, 0) * 100, 1) as accuracy
        FROM grammar_progress gp
        JOIN grammar_topics gt ON gp.topic_id = gt.id
        WHERE gp.user_id = ?
          AND gp.last_practiced BETWEEN ? AND ?
          AND gp.exercises_attempted >= 3
        ORDER BY accuracy ASC
        LIMIT 5
      `;
      var [weakRows] = await conn.query(weaknessesSql, [userId, startStr, endStr]);
      reportData.weaknesses = weakRows;

      // Recommendations
      reportData.recommendations = this._generateRecommendations(reportData);

      // Save report record
      var saveSql = `
        INSERT INTO reports (
          user_id, report_type, title, start_date, end_date,
          report_data, generated_at
        ) VALUES (?, ?, ?, ?, ?, ?, NOW())
      `;
      var jsonData = JSON.stringify(reportData);
      await conn.query(saveSql, [userId, type, title, startStr, endStr, jsonData]);

      return {
        success: true,
        title: title,
        generatedAt: new Date().toISOString(),
        period: { start: startStr, end: endStr },
        data: reportData
      };

    } catch (err) {
      console.error('Generate report error:', err);
      return { success: false, error: 'Failed to generate report' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Calculate level from XP
   * @private
   */
  _calculateLevel: function(totalXP) {
    // Level formula: each level requires progressively more XP
    // Level 1: 0-99, Level 2: 100-299, Level 3: 300-599, etc.
    var level = 1;
    var xpForCurrentLevel = 0;
    var xpForNextLevel = 100;

    while (totalXP >= xpForNextLevel) {
      level++;
      xpForCurrentLevel = xpForNextLevel;
      xpForNextLevel = xpForCurrentLevel + (level * 100);
      if (level > 100) break; // Safety cap
    }

    var progress = xpForNextLevel > xpForCurrentLevel
      ? Math.round(((totalXP - xpForCurrentLevel) / (xpForNextLevel - xpForCurrentLevel)) * 100)
      : 0;

    return {
      level: level,
      currentXP: totalXP,
      xpForCurrentLevel: xpForCurrentLevel,
      xpForNextLevel: xpForNextLevel,
      progress: progress,
      title: this._getLevelTitle(level)
    };
  },

  /**
   * Get level title/rank name
   * @private
   */
  _getLevelTitle: function(level) {
    var titles = [
      'Newcomer', 'Beginner', 'Learner', 'Student', 'Scholar',
      'Apprentice', 'Practitioner', 'Skilled', 'Proficient', 'Advanced',
      'Expert', 'Master', 'Scholar', 'Sage', 'Guru',
      'Legend', 'Champion', 'Hero', 'Virtuoso', 'Maestro',
      'Grandmaster', 'Supreme', 'Ultimate', 'Transcendent', 'Enlightened'
    ];
    if (level <= 1) return titles[0];
    if (level >= titles.length) return titles[titles.length - 1];
    return titles[level - 1];
  },

  /**
   * Generate personalized recommendations based on report data
   * @private
   */
  _generateRecommendations: function(reportData) {
    var recommendations = [];
    var ov = reportData.overview || {};

    if (ov.study_days < 3) {
      recommendations.push({
        type: 'consistency',
        priority: 'high',
        message: 'Try to study at least 3-4 days per week for better retention.'
      });
    }

    if (ov.total_exercises > 0 && ov.correct_exercises !== undefined) {
      var accRate = ov.total_exercises > 0
        ? (parseInt(ov.correct_exercises || 0) / parseInt(ov.total_exercises)) * 100
        : 0;
      if (accRate < 60) {
        recommendations.push({
          type: 'accuracy',
          priority: 'high',
          message: 'Your accuracy is below 60%. Review your weak areas and practice more before moving on.'
        });
      } else if (accRate > 90 && ov.total_exercises > 20) {
        recommendations.push({
          type: 'challenge',
          priority: 'medium',
          message: 'Great accuracy! Consider increasing difficulty for more challenging content.'
        });
      }
    }

    if (parseInt(ov.passages_read || 0) === 0) {
      recommendations.push({
        type: 'reading',
        priority: 'medium',
        message: 'You haven\'t done any reading practice. Try reading at least one passage this week.'
      });
    }

    if (parseInt(ov.games_played || 0) === 0) {
      recommendations.push({
        type: 'engagement',
        priority: 'low',
        message: 'Games make learning fun! Try a word match or quiz battle to mix things up.'
      });
    }

    if (reportData.weaknesses && reportData.weaknesses.length > 0) {
      recommendations.push({
        type: 'focus_area',
        priority: 'high',
        message: 'Focus on improving in: ' +
          reportData.weaknesses.map(function(w) { return w.topic; }).join(', ')
      });
    }

    if (recommendations.length === 0) {
      recommendations.push({
        type: 'general',
        priority: 'low',
        message: 'Keep up the great work! You\'re making solid progress.'
      });
    }

    return recommendations;
  }
};

module.exports = StatsService;
