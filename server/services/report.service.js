var pool = require('../config/database');

/**
 * ReportService - Weekly/monthly/custom report generation
 */
var ReportService = {

  /**
   * Generate a weekly learning report for a user
   * @param {number} userId
   * @returns {Object} Complete weekly report
   */
  async generateWeeklyReport(userId) {
    var conn;
    try {
      conn = await pool.getConnection();

      var startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      var startStr = startDate.toISOString().slice(0, 19).replace('T', ' ');
      var endStr = new Date().toISOString().slice(0, 19).replace('T', ' ');

      // User info
      var [userRows] = await conn.query('SELECT username, nickname, target_level, created_at FROM users WHERE id = ?', [userId]);
      var user = userRows[0] || {};

      // Overview stats
      var overviewSql = `
        SELECT
          (SELECT COUNT(*) FROM exercise_results WHERE user_id = ? AND created_at BETWEEN ? AND ?) as total_exercises,
          (SELECT SUM(CASE WHEN is_correct=1 THEN 1 ELSE 0 END) FROM exercise_results WHERE user_id=? AND created_at BETWEEN ? AND ?) as correct,
          (SELECT COUNT(*) FROM reading_completions WHERE user_id=? AND completed_at BETWEEN ? AND ?) as readings,
          (SELECT COUNT(*) FROM games WHERE user_id=? AND status='completed' AND completed_at BETWEEN ? AND ?) as games,
          (SELECT COALESCE(SUM(amount),0) FROM xp_transactions WHERE user_id=? AND created_at BETWEEN ? AND ?) as xp,
          (SELECT COUNT(DISTINCT DATE(created_at)) FROM exercise_results WHERE user_id=? AND created_at BETWEEN ? AND ?) as study_days
      `;
      var [overviewRows] = await conn.query(overviewSql, [
        userId, startStr, endStr, userId, startStr, endStr, userId, startStr, endStr,
        userId, startStr, endStr, userId, startStr, endStr, userId, startStr, endStr, userId, startStr, endStr
      ]);
      var ov = overviewRows[0];

      // Daily breakdown
      var dailySql = `
        SELECT DATE(d.day) as dt,
               COALESCE(ex.cnt, 0) as exercises,
               COALESCE(rc.cnt, 0) as readings,
               COALESCE(g.cnt, 0) as games,
               COALESCE(xp.amt, 0) as xp
        FROM (
          SELECT DATE_ADD(?, INTERVAL n DAY) as day
          FROM (SELECT 0 n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) nums
        ) d
        LEFT JOIN (SELECT DATE(created_at) as dt, COUNT(*) as cnt FROM exercise_results WHERE user_id=? AND created_at BETWEEN ? AND ? GROUP BY DATE(created_at)) ex ON d.day = ex.dt
        LEFT JOIN (SELECT DATE(completed_at) as dt, COUNT(*) as cnt FROM reading_completions WHERE user_id=? AND completed_at BETWEEN ? AND ? GROUP BY DATE(completed_at)) rc ON d.day = rc.dt
        LEFT JOIN (SELECT DATE(completed_at) as dt, COUNT(*) as cnt FROM games WHERE user_id=? AND status='completed' AND completed_at BETWEEN ? AND ? GROUP BY DATE(completed_at)) g ON d.day = g.dt
        LEFT JOIN (SELECT DATE(created_at) as dt, SUM(amount) as amt FROM xp_transactions WHERE user_id=? AND created_at BETWEEN ? AND ? GROUP BY DATE(created_at)) xp ON d.day = xp.dt
        ORDER BY d.day ASC
      `;
      var params = [startStr];
      for (var i = 0; i < 8; i++) { params.push(userId); }
      params.push(startStr, endStr);
      for (var j = 0; j < 6; j++) { params.push(userId); }
      params.push(startStr, endStr);
      for (var k = 0; k < 4; k++) { params.push(userId); }
      params.push(startStr, endStr);
      params.push(userId);
      params.push(startStr, endStr);

      var [dailyRows] = await conn.query(dailySql, params);

      // Accuracy by category
      var catSql = `
        SELECT 'vocabulary' as cat, COALESCE(SUM(correct)/NULLIF(SUM(total),0)*100,0) as acc FROM grammar_stats WHERE user_id=? AND topic LIKE '%vocab%'
        UNION SELECT 'grammar' as cat, COALESCE(SUM(correct)/NULLIF(SUM(total),0)*100,0) as acc FROM grammar_stats WHERE user_id=? AND updated_at >= ?
        UNION SELECT 'reading' as cat, ROUND(AVG(score),1) as acc FROM reading_completions WHERE user_id=? AND completed_at BETWEEN ? AND ?
        UNION SELECT 'games' as cat, ROUND(AVG(score),1) as acc FROM games WHERE user_id=? AND status='completed' AND completed_at BETWEEN ? AND ?
      `;
      var [catRows] = await conn.query(catSql, [
        userId, userId, startStr, userId, startStr, endStr, userId, startStr, endStr
      ]);

      // Save report
      var reportData = JSON.stringify({ user: user, overview: ov, dailyBreakdown: dailyRows, categories: catRows });
      await conn.query(
        'INSERT INTO reports (user_id, report_type, title, start_date, end_date, report_data, generated_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
        [userId, 'weekly', 'Weekly Learning Report', startStr, endStr, reportData]
      );

      return {
        success: true,
        type: 'weekly',
        period: { start: startStr, end: endStr },
        data: {
          user: user,
          overview: ov,
          dailyBreakdown: dailyRows,
          categories: catRows
        },
        generatedAt: new Date().toISOString()
      };

    } catch (err) {
      console.error('Generate weekly report error:', err);
      return { success: false, error: 'Failed to generate weekly report' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Generate a monthly learning report
   */
  async generateMonthlyReport(userId) {
    try {
      var startDate = new Date();
      startDate.setDate(1);
      var startStr = startDate.toISOString().slice(0, 19).replace('T', ' ');
      var endStr = new Date().toISOString().slice(0, 19).replace('T', ' ');

      var sql = `
        SELECT
          (SELECT COUNT(*) FROM exercise_results WHERE user_id=? AND created_at BETWEEN ? AND ?) as total_exercises,
          (SELECT SUM(CASE WHEN is_correct=1 THEN 1 ELSE 0 END) FROM exercise_results WHERE user_id=? AND created_at BETWEEN ? AND ?) as correct,
          (SELECT COUNT(*) FROM reading_completions WHERE user_id=? AND completed_at BETWEEN ? AND ?) as readings,
          (SELECT COUNT(*) FROM essays WHERE user_id=? AND submitted_at BETWEEN ? AND ?) as essays,
          (SELECT COALESCE(SUM(amount),0) FROM xp_transactions WHERE user_id=? AND created_at BETWEEN ? AND ?) as xp,
          (SELECT COUNT(DISTINCT DATE(created_at)) FROM exercise_results WHERE user_id=? AND created_at BETWEEN ? AND ?) as study_days,
          (SELECT MAX(streak) FROM user_stats WHERE user_id=?) as best_streak
      `;
      var [rows] = await pool.query(sql, [
        userId, startStr, endStr, userId, startStr, endStr, userId, startStr, endStr,
        userId, startStr, endStr, userId, startStr, endStr, userId, startStr, endStr,
        userId, startStr, endStr, userId
      ]);
      var data = rows[0];

      data.accuracy = data.total_exercises > 0 ? Math.round((data.correct / data.total_exercises) * 100) : 0;

      await pool.query(
        'INSERT INTO reports (user_id, report_type, title, start_date, end_date, report_data, generated_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
        [userId, 'monthly', 'Monthly Learning Report', startStr, endStr, JSON.stringify(data)]
      );

      return { success: true, type: 'monthly', period: { start: startStr, end: endStr }, data: data };
    } catch (err) {
      console.error('Generate monthly report error:', err);
      return { success: false, error: 'Failed to generate monthly report' };
    }
  },

  /**
   * Get saved reports for a user
   */
  async getReports(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 10, 50);
      var offset = (page - 1) * limit;
      var whereClause = 'WHERE user_id = ?';
      if (options.type) whereClause += " AND report_type = '" + options.type.replace(/[^a-z_]/g, '') + "'";

      var countSql = 'SELECT COUNT(*) as total FROM reports ' + whereClause;
      var [countRows] = await pool.query(countSql, [userId]);

      var dataSql = `SELECT id, report_type, title, start_date, end_date, generated_at FROM reports ${whereClause} ORDER BY generated_at DESC LIMIT ? OFFSET ?`;
      var [rows] = await pool.query(dataSql, [userId, limit, offset]);

      return { success: true, reports: rows, pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) } };
    } catch (err) {
      console.error('Get reports error:', err);
      return { success: false, error: 'Failed to get reports' };
    }
  },

  /**
   * Get a specific report with full data
   */
  async getReportDetail(userId, reportId) {
    try {
      var [rows] = await pool.query('SELECT * FROM reports WHERE id = ? AND user_id = ?', [reportId, userId]);
      if (rows.length === 0) return { success: false, error: 'Report not found' };

      var report = rows[0];
      report.data = typeof report.report_data === 'string' ? JSON.parse(report.report_data) : report.report_data;
      delete report.report_data;
      return { success: true, report: report };
    } catch (err) {
      console.error('Get report detail error:', err);
      return { success: false, error: 'Failed to get report detail' };
    }
  },

  /**
   * Delete a report
   */
  async deleteReport(userId, reportId) {
    try {
      var [result] = await pool.query('DELETE FROM reports WHERE id = ? AND user_id = ?', [reportId, userId]);
      if (result.affectedRows === 0) return { success: false, error: 'Report not found' };
      return { success: true, message: 'Report deleted' };
    } catch (err) {
      console.error('Delete report error:', err);
      return { success: false, error: 'Failed to delete report' };
    }
  }
};

module.exports = ReportService;
