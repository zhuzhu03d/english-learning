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

      var userXPSql = `SELECT COALESCE(SUM(amount), 0) as total_xp FROM xp_transactions WHERE user_id = ? ${dateFilter}`;
      var [userXPRows] = await pool.query(userXPSql, [userId]);
      var userTotalXP = parseInt(userXPRows[0].total_xp);

      var allUsersSql = `
        SELECT user_id, COALESCE(SUM(amount), 0) as xp_total
        FROM xp_transactions WHERE 1=1 ${dateFilter}
        GROUP BY user_id ORDER BY xp_total DESC
      `;
      var [allUsers] = await pool.query(allUsersSql);

      var userRank = null;
      for (var i = 0; i < allUsers.length; i++) {
        if (parseInt(allUsers[i].user_id) === userId) { userRank = i + 1; break; }
      }
      if (userRank === null && allUsers.length > 0) userRank = allUsers.length + 1;
      else if (userRank === null) userRank = 1;

      // Get neighbors around this rank
      var startIdx = Math.max(0, userRank - 3);
      var endIdx = Math.min(allUsers.length, userRank + 2);
      var neighborIds = [];
      for (var j = startIdx; j < endIdx; j++) {
        if (allUsers[j]) neighborIds.push(allUsers[j].user_id);
      }
      var neighbors = [];
      if (neighborIds.length > 0) {
        var placeholders = neighborIds.map(function() { return '?'; }).join(',');
        var neighborSql = `
          SELECT u.id, u.username, u.nickname, u.avatar_url, up.level, tmp.xp_total
          FROM (
            SELECT user_id, COALESCE(SUM(amount), 0) as xp_total
            FROM xp_transactions WHERE 1=1 ${dateFilter}
            GROUP BY user_id HAVING user_id IN (${placeholders})
            ORDER BY xp_total DESC
          ) tmp
          JOIN users u ON u.id = tmp.user_id
          LEFT JOIN user_profiles up ON up.user_id = u.id
          ORDER BY tmp.xp_total DESC
        `;
        var [neighborRows] = await pool.query(neighborSql, neighborIds);
        neighbors = neighborRows;
        for (var k = 0; k < neighbors.length; k++) {
          if (neighbors[k].id === userId) neighbors[k].isCurrentUser = true;
          for (var m = 0; m < allUsers.length; m++) {
            if (parseInt(allUsers[m].user_id) === neighbors[k].id) { neighbors[k].rank = m + 1; break; }
          }
        }
      }

      return {
        success: true, rank: userRank, totalXP: userTotalXP,
        totalParticipants: allUsers.length, neighbors: neighbors,
        percentile: allUsers.length > 0 ? Math.round((1 - (userRank - 1) / allUsers.length) * 100) : 100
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
