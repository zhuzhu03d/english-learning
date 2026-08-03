var pool = require('../config/database');

/**
 * LeaderboardService - Daily/weekly/all-time leaderboards
 */
var LeaderboardService = {

  /**
   * Get leaderboard by time period
   * @param {string} period - daily, weekly, monthly, all_time
   * @param {Object} options - { limit, category, anonymous }
   * @returns {Object} Leaderboard data
   */
  async getLeaderboard(period, options) {
    try {
      var limit = Math.min(options.limit || 50, 200);
      var dateFilter = '';
      var periodLabel = '';

      switch (period) {
        case 'daily':
          dateFilter = "AND DATE(xp.created_at) = CURDATE()";
          periodLabel = 'Today';
          break;
        case 'weekly':
          dateFilter = 'AND xp.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
          periodLabel = 'This Week';
          break;
        case 'monthly':
          dateFilter = 'AND xp.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
          periodLabel = 'This Month';
          break;
        case 'all_time':
        default:
          dateFilter = '';
          periodLabel = 'All Time';
          break;
      }

      var categoryFilter = '';
      if (options.category && ['vocabulary','grammar','reading','writing','games'].indexOf(options.category) !== -1) {
        categoryFilter = " AND xp.reason LIKE '%" + options.category + "%'";
      }

      var sql = `
        SELECT u.id,
               ${options.anonymous ? 'NULL' : 'u.username'} as username,
               ${options.anonymous ? 'NULL' : 'u.nickname'} as nickname,
               u.avatar_url, up.level,
               COALESCE(SUM(xp.amount), 0) as total_xp,
               COUNT(*) as transactions
        FROM users u
        JOIN xp_transactions xp ON xp.user_id = u.id
        LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE u.status = 'active'
          ${dateFilter}
          ${categoryFilter}
        GROUP BY u.id
        ORDER BY total_xp DESC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, [limit]);

      for (var i = 0; i < rows.length; i++) {
        rows[i].rank = i + 1;
        if (options.currentUserId && rows[i].id === options.currentUserId) {
          rows[i].isCurrentUser = true;
        }
      }

      return {
        success: true, leaderboard: rows, period: period,
        periodLabel: periodLabel, category: options.category || 'all',
        totalEntries: rows.length
      };
    } catch (err) {
      console.error('Get leaderboard error:', err);
      return { success: false, error: 'Failed to get leaderboard' };
    }
  },

  /**
   * Get current user's rank position
   * @param {number} userId
   * @param {string} period
   * @returns {Object} User's rank info
   */
  async getUserRank(userId, period) {
    try {
      var dateFilter = '';
      switch (period) {
        case 'daily': dateFilter = "AND DATE(created_at) = CURDATE()"; break;
        case 'weekly': dateFilter = 'AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)'; break;
        case 'monthly': dateFilter = 'AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'; break;
        default: break;
      }

      // 审计 P5：原代码 SELECT 全平台用户 GROUP BY 加载进内存再 JS 线性扫描找排名（O(N) 内存 + O(N) 扫描）。
      // 改为 SQL 直接算排名：COUNT 比我 XP 高的用户数 +1，单行返回。
      var userXPSql = `SELECT COALESCE(SUM(amount), 0) as total_xp FROM xp_transactions WHERE user_id = ? ${dateFilter}`;
      var [userXPRows] = await pool.query(userXPSql, [userId]);
      var userTotalXP = parseInt(userXPRows[0].total_xp);

      // 排名 = XP比我高的用户数 + 1（SQL 算，不全表加载）
      var higherSql = `
        SELECT COUNT(*) + 1 as rank
        FROM (
          SELECT user_id, COALESCE(SUM(amount), 0) as xp_total
          FROM xp_transactions WHERE 1=1 ${dateFilter}
          GROUP BY user_id
          HAVING xp_total > ?
        ) AS higher
      `;
      var totalSql = `
        SELECT COUNT(DISTINCT user_id) as total FROM xp_transactions WHERE 1=1 ${dateFilter}
      `;
      var [rankRows] = await pool.query(higherSql, [userTotalXP]);
      var [totalRows] = await pool.query(totalSql);
      var userRank = rankRows[0] ? rankRows[0].rank : 1;
      var totalParticipants = totalRows[0] ? totalRows[0].total : 0;
      if (userTotalXP === 0 && userRank === 1) userRank = totalParticipants > 0 ? totalParticipants + 1 : 1;

      // 邻居：用 SQL 窗口取排名附近的用户（不全表加载进内存）
      // 取总 XP 接近当前用户的 5 个（含自己）：比我高的 2 个 + 我 + 比我低的 2 个
      var neighborsSql = `
        SELECT u.id, u.username, u.nickname, u.avatar_url, up.level, ranked.xp_total, ranked.rnk as rank
        FROM (
          SELECT user_id, COALESCE(SUM(amount), 0) as xp_total,
                 RANK() OVER (ORDER BY COALESCE(SUM(amount), 0) DESC) as rnk
          FROM xp_transactions WHERE 1=1 ${dateFilter}
          GROUP BY user_id
        ) ranked
        JOIN users u ON u.id = ranked.user_id
        LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE ranked.rnk BETWEEN ? AND ?
        ORDER BY ranked.xp_total DESC
      `;
      var neighbors = [];
      if (totalParticipants > 0) {
        var neighborStart = Math.max(1, userRank - 2);
        var neighborEnd = userRank + 2;
        var [neighborRows] = await pool.query(neighborsSql, [neighborStart, neighborEnd]);
        neighbors = neighborRows;
        for (var k = 0; k < neighbors.length; k++) {
          if (neighbors[k].id === userId) neighbors[k].isCurrentUser = true;
        }
      }

      return {
        success: true, rank: userRank, totalXP: userTotalXP,
        totalParticipants: totalParticipants, neighbors: neighbors,
        percentile: totalParticipants > 0 ? Math.round((1 - (userRank - 1) / totalParticipants) * 100) : 100
      };
    } catch (err) {
      console.error('Get user rank error:', err);
      return { success: false, error: 'Failed to get user rank' };
    }
  },

  /**
   * Get top learners by specific metric
   * @param {string} metric - words_learned, exercises_completed, streak, accuracy
   * @param {number} limit
   * @returns {Object} Top performers
   */
  async getTopByMetric(metric, limit) {
    try {
      limit = Math.min(limit || 20, 100);
      var sql = '';

      switch (metric) {
        case 'words_learned':
          sql = `SELECT u.id, u.username, u.nickname, u.avatar_url, up.level, COUNT(lw.id) as value FROM users u JOIN learned_words lw ON lw.user_id = u.id LEFT JOIN user_profiles up ON up.user_id = u.id WHERE u.status = 'active' GROUP BY u.id ORDER BY value DESC LIMIT ?`;
          break;
        case 'exercises_completed':
          sql = `SELECT u.id, u.username, u.nickname, u.avatar_url, up.level, COUNT(qr.id) as value FROM users u JOIN question_records qr ON qr.user_id = u.id LEFT JOIN user_profiles up ON up.user_id = u.id WHERE u.status = 'active' GROUP BY u.id ORDER BY value DESC LIMIT ?`;
          break;
        case 'streak':
          sql = `SELECT u.id, u.username, u.nickname, u.avatar_url, up.level, COALESCE(up.streak, 0) as value FROM users u LEFT JOIN user_profiles up ON up.user_id = u.id WHERE u.status = 'active' ORDER BY value DESC LIMIT ?`;
          break;
        case 'accuracy':
          sql = `SELECT u.id, u.username, u.nickname, u.avatar_url, up.level, ROUND(AVG(CASE WHEN qr.correct = 1 THEN 100 ELSE 0 END), 1) as value, COUNT(qr.id) as attempts FROM users u JOIN question_records qr ON qr.user_id = u.id LEFT JOIN user_profiles up ON up.user_id = u.id WHERE u.status = 'active' GROUP BY u.id HAVING attempts >= 10 ORDER BY value DESC LIMIT ?`;
          break;
        default:
          return { success: false, error: 'Invalid metric' };
      }

      var [rows] = await pool.query(sql, [limit]);
      for (var i = 0; i < rows.length; i++) rows[i].rank = i + 1;
      return { success: true, metric: metric, topPerformers: rows };
    } catch (err) {
      console.error('Get top by metric error:', err);
      return { success: false, error: 'Failed to get top performers' };
    }
  }
};

module.exports = LeaderboardService;
