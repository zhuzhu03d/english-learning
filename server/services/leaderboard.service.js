var pool = require('../config/database');

/**
 * LeaderboardService - 游戏排行榜（/api/games/leaderboard 使用）
 *
 * 修复记录：原实现查 xp_transactions 表（无任何 migration 建表，真实 DB 下恒报错
 * 返回 success:false）。migration 009 建的 leaderboard_snapshots 也没有任何写入方，
 * 指过去只会永远空榜。改为从 game_history（POST /api/games/submit 实际写入）+
 * users + user_profiles 真实表聚合。原文件中 getUserRank/getTopByMetric 经全仓
 * grep 验证零引用，一并移除。
 */
var LeaderboardService = {

  /**
   * Get global game leaderboard
   * @param {Object} options - { userId, gameTypeId, period, limit }
   *   period: 'all' | 'weekly' | 'monthly'
   * @returns {Object} Leaderboard entries
   */
  async getLeaderboard(options) {
    try {
      var limit = Math.min(Math.max(options.limit || 20, 1), 100);
      var period = options.period || 'all';

      var where = '';
      var params = [];
      if (period === 'weekly') {
        where += ' AND gh.played_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
      } else if (period === 'monthly') {
        where += ' AND gh.played_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
      }
      if (options.gameTypeId) {
        where += ' AND gh.game_type_id = ?';
        params.push(options.gameTypeId);
      }

      // 注：用 pool.query 而非 execute——mysql2 预编译模式对 LIMIT ? 占位符支持不稳（Incorrect arguments）
      var sql = `
        SELECT u.id, u.username, up.nickname, up.avatar_emoji, up.level,
               up.anonymous_leaderboard,
               COUNT(*) AS games_played,
               COALESCE(SUM(gh.score), 0) AS total_score,
               MAX(gh.score) AS best_score,
               ROUND(AVG(gh.score), 1) AS avg_score,
               ROUND(AVG(gh.accuracy), 1) AS avg_accuracy
        FROM game_history gh
        JOIN users u ON u.id = gh.user_id
        LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE 1=1 ${where}
        GROUP BY u.id
        ORDER BY total_score DESC, avg_accuracy DESC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, params.concat([limit]));

      var leaderboard = [];
      for (var i = 0; i < rows.length; i++) {
        var anon = !!rows[i].anonymous_leaderboard;
        leaderboard.push({
          rank: i + 1,
          userId: anon ? null : rows[i].id,
          username: anon ? '匿名用户' : rows[i].username,
          nickname: anon ? null : rows[i].nickname,
          avatarEmoji: rows[i].avatar_emoji,
          level: rows[i].level,
          gamesPlayed: rows[i].games_played,
          totalScore: rows[i].total_score,
          bestScore: rows[i].best_score,
          avgScore: parseFloat(rows[i].avg_score) || 0,
          avgAccuracy: parseFloat(rows[i].avg_accuracy) || 0,
          isCurrentUser: rows[i].id === options.userId
        });
      }

      return {
        success: true,
        leaderboard: leaderboard,
        period: period,
        gameTypeId: options.gameTypeId || null,
        totalEntries: leaderboard.length
      };
    } catch (err) {
      console.error('Get game leaderboard error:', err);
      return { success: false, error: 'Failed to get leaderboard' };
    }
  }
};

module.exports = LeaderboardService;
