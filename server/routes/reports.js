/**
 * Reports Routes
 * Weekly/monthly/custom reports, history, PDF download.
 * Target: ~200 lines
 */

var express = require('express');
var pool = require('../config/database');
var ReportService = require('../services/report.service');
var PdfGenerator = require('../utils/pdf-generator');
var { authenticateToken } = require('../middleware/authMiddleware');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET /weekly - Weekly learning report with comparison
// ============================================================
router.get('/weekly', authenticateToken, async function(req, res, next) {
  try {
    var offsetWeeks = parseInt(req.query.weeksAgo) || 0;
    if (offsetWeeks < 0) offsetWeeks = 0;

    var result = await ReportService.generateWeeklyReport(req.userId, offsetWeeks);

    // Generate HTML report for potential download
    var htmlContent = PdfGenerator.generateWeeklyReportHTML(result);

    res.json({
      period: 'weekly',
      data: result,
      htmlReport: htmlContent,
      generatedAt: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /monthly - Monthly learning report with skill breakdown
// ============================================================
router.get('/monthly', authenticateToken, async function(req, res, next) {
  try {
    var offsetMonths = parseInt(req.query.monthsAgo) || 0;
    if (offsetMonths < 0) offsetMonths = 0;

    var result = await ReportService.generateMonthlyReport(req.userId, offsetMonths);

    // Generate HTML report for potential download
    var htmlContent = PdfGenerator.generateMonthlyReportHTML(result);

    res.json({
      period: 'monthly',
      data: result,
      htmlReport: htmlContent,
      generatedAt: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /custom - Custom date range report
// ============================================================
router.post('/custom', authenticateToken, async function(req, res, next) {
  try {
    var startDate = (req.body.startDate || '').trim();
    var endDate = (req.body.endDate || '').trim();

    if (!startDate || !endDate) {
      return res.status(400).json({ error: '请提供开始和结束日期' });
    }

    var dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
      return res.status(400).json({ error: '日期格式应为 YYYY-MM-DD' });
    }

    if (new Date(startDate) > new Date(endDate)) {
      return res.status(400).json({ error: '开始日期不能晚于结束日期' });
    }

    var diffTime = Math.abs(new Date(endDate) - new Date(startDate));
    var diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays > 365) {
      return res.status(400).json({ error: '日期范围不能超过 365 天' });
    }

    var fullEndDate = endDate + ' 23:59:59';

    // Total activities
    var [totalActivities] = await pool.execute(
      'SELECT COUNT(*) AS total, COUNT(DISTINCT DATE(created_at)) AS active_days FROM learning_activities WHERE user_id = ? AND created_at >= ? AND created_at <= ?',
      [req.userId, startDate, fullEndDate]
    );

    // By activity type
    var [byType] = await pool.execute(
      'SELECT activity_type, item_type, COUNT(*) AS count FROM learning_activities WHERE user_id = ? AND created_at >= ? AND created_at <= ? GROUP BY activity_type, item_type ORDER BY count DESC',
      [req.userId, startDate, fullEndDate]
    );

    // By day chart data
    var [dailyChart] = await pool.execute(
      'SELECT DATE(created_at) AS date, COUNT(*) AS count FROM learning_activities WHERE user_id = ? AND created_at >= ? AND created_at <= ? GROUP BY DATE(created_at) ORDER BY date',
      [req.userId, startDate, fullEndDate]
    );

    // Vocabulary stats
    var [vocabStats] = await pool.execute(
      'SELECT COUNT(CASE WHEN added_at >= ? AND added_at <= ? THEN 1 END) AS words_added, COUNT(CASE WHEN last_reviewed_at >= ? AND last_reviewed_at <= ? THEN 1 END) AS words_reviewed, AVG(CASE WHEN last_reviewed_at >= ? AND last_reviewed_at <= ? THEN mastery_level END) AS avg_mastery FROM user_vocabulary_list WHERE user_id = ?',
      [startDate, fullEndDate, startDate, fullEndDate, startDate, fullEndDate, req.userId]
    );

    // Games summary
    var [gamesSummary] = await pool.execute(
      'SELECT COUNT(*) AS games_played, SUM(score) AS total_score, MAX(score) AS best_score, ROUND(AVG(accuracy)) AS avg_accuracy, SUM(time_spent) AS total_time FROM game_history WHERE user_id = ? AND played_at >= ? AND played_at <= ?',
      [req.userId, startDate, fullEndDate]
    );

    // Reading summary
    var [readingSummary] = await pool.execute(
      'SELECT COUNT(*) AS passages_completed, SUM(p.word_count) AS total_words, AVG(pr.accuracy) AS avg_accuracy, SUM(pr.read_duration) AS total_time FROM passage_reads pr INNER JOIN reading_passages p ON p.id = pr.passage_id WHERE pr.user_id = ? AND pr.status = "completed" AND pr.completed_at >= ? AND pr.completed_at <= ?',
      [req.userId, startDate, fullEndDate]
    );

    res.json({
      period: 'custom',
      dateRange: { start: startDate, end: endDate },
      overview: totalActivities[0],
      byActivityType: byType,
      dailyChart: dailyChart,
      vocabulary: vocabStats[0],
      games: gamesSummary[0],
      reading: readingSummary[0]
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /history - Saved reports list
// ============================================================
router.get('/history', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 10;

    if (page < 1) page = 1;
    if (limit < 1 || limit > 30) limit = 10;
    var offset = (page - 1) * limit;

    var [reports] = await pool.execute(
      'SELECT id, report_type, title, description, date_start, date_end, file_path, is_downloaded, created_at FROM user_reports WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [req.userId, limit, offset]
    );

    var [countResult] = await pool.execute('SELECT COUNT(*) AS total FROM user_reports WHERE user_id = ?', [req.userId]);

    res.json({
      reports: reports,
      pagination: { page: page, limit: limit, total: countResult[0].total, totalPages: Math.ceil(countResult[0].total / limit) }
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /:id/download - Download/generate report as HTML/PDF
// ============================================================
router.get('/:id/download', authenticateToken, async function(req, res, next) {
  try {
    var reportId = parseInt(req.params.id);
    if (!reportId || isNaN(reportId)) {
      return res.status(400).json({ error: '无效的报告 ID' });
    }

    var [reportCheck] = await pool.execute(
      'SELECT id, report_type, title, date_start, date_end, file_path, content_json, created_at FROM user_reports WHERE id = ? AND user_id = ?',
      [reportId, req.userId]
    );

    if (!reportCheck[0]) {
      return res.status(404).json({ error: '报告不存在' });
    }

    var report = reportCheck[0];

    // Mark as downloaded
    await pool.execute('UPDATE user_reports SET is_downloaded = 1, downloaded_at = NOW() WHERE id = ?', [reportId]);

    // Generate fresh report content based on type and date range
    var reportData;

    if (report.report_type === 'weekly') {
      reportData = await ReportService.generateWeeklyReport(req.userId, 0); // Use latest week
      reportData.period = { start: report.date_start, end: report.date_end };
    } else if (report.report_type === 'monthly') {
      reportData = await ReportService.generateMonthlyReport(req.userId, 0);
      reportData.period = { start: report.date_start, end: report.date_end };
    } else {
      try { reportData = JSON.parse(report.content_json || '{}'); } catch (e) { reportData = {}; }
    }

    // Generate HTML
    var htmlContent = report.report_type === 'monthly'
      ? PdfGenerator.generateMonthlyReportHTML(reportData)
      : PdfGenerator.generateWeeklyReportHTML(reportData);

    // Save to file
    var saveResult = PdfGenerator.saveToFile(htmlContent, 'report_' + reportId + '.html');

    res.json({
      message: '报告已生成',
      reportInfo: {
        id: report.id,
        title: report.title,
        type: report.report_type,
        dateRange: { start: report.date_start, end: report.date_end },
        createdAt: report.created_at
      },
      filePath: saveResult.success ? saveResult.path : null,
      htmlContent: htmlContent
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
