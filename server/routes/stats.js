var express = require('express');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');

var router = express.Router();

// GET /api/stats/daily?days=30 - Daily stats for past N days
router.get('/daily', authenticateToken, async function(req, res, next) {
  try {
    var days = parseInt(req.query.days) || 30;
    if (days > 365) days = 365;

    var [records] = await pool.execute(
      'SELECT date, xp_earned, questions, correct, words_learned FROM daily_xp_records WHERE user_id = ? AND date >= DATE_SUB(CURDATE(), INTERVAL ? DAY) ORDER BY date ASC',
      [req.userId, days]
    );

    // Fill in missing dates
    var result = [];
    var recordMap = {};
    for (var i = 0; i < records.length; i++) {
      var d = records[i];
      recordMap[d.date] = d;
    }

    for (var offset = days - 1; offset >= 0; offset--) {
      var dateStr = new Date(Date.now() - offset * 86400000).toISOString().split('T')[0];
      if (recordMap[dateStr]) {
        var r = recordMap[dateStr];
        result.push({
          date: r.date,
          xpEarned: r.xp_earned,
          questions: r.questions,
          correct: r.correct,
          accuracy: r.questions > 0 ? Math.round((r.correct / r.questions) * 10000) / 100 : 0,
          wordsLearned: r.words_learned
        });
      } else {
        result.push({
          date: dateStr,
          xpEarned: 0,
          questions: 0,
          correct: 0,
          accuracy: 0,
          wordsLearned: 0
        });
      }
    }

    res.json({ dailyStats: result });
  } catch (err) { next(err); }
});

// GET /api/stats/summary - Overall stats summary
router.get('/summary', authenticateToken, async function(req, res, next) {
  try {
    var [totalXp] = await pool.execute(
      'SELECT COALESCE(SUM(xp_earned), 0) as total_xp, COUNT(*) as study_days FROM daily_xp_records WHERE user_id = ? AND xp_earned > 0',
      [req.userId]
    );
    var [totalQuestions] = await pool.execute(
      'SELECT COALESCE(SUM(questions), 0) as total_questions, COALESCE(SUM(correct), 0) as total_correct FROM daily_xp_records WHERE user_id = ?',
      [req.userId]
    );
    var [totalWords] = await pool.execute(
      'SELECT COALESCE(SUM(words_learned), 0) as total_words FROM daily_xp_records WHERE user_id = ?',
      [req.userId]
    );

    // Calculate best streak (consecutive days with activity)
    var [streakData] = await pool.execute(
      "SELECT date FROM daily_xp_records WHERE user_id = ? AND xp_earned > 0 ORDER BY date ASC",
      [req.userId]
    );

    var bestStreak = 0;
    var currentStreak = 0;
    var prevDate = null;
    for (var i = 0; i < streakData.length; i++) {
      var sd = new Date(streakData[i].date);
      if (prevDate) {
        // Compare by calendar date difference (1 day = 1-2 or 0-1 due to DST)
        var diffDays = Math.round((sd - prevDate) / 86400000);
        if (diffDays === 1) {
          currentStreak++;
        } else {
          currentStreak = 1;
        }
      } else {
        currentStreak = 1;
      }
      if (currentStreak > bestStreak) bestStreak = currentStreak;
      prevDate = sd;
    }

    var totalQ = totalQuestions[0].total_questions || 0;
    var totalC = totalQuestions[0].total_correct || 0;

    res.json({
      totalXP: totalXp[0].total_xp || 0,
      totalStudyDays: totalXp[0].study_days || 0,
      totalQuestions: totalQ,
      totalCorrect: totalC,
      avgAccuracy: totalQ > 0 ? Math.round((totalC / totalQ) * 10000) / 100 : 0,
      totalWordsLearned: totalWords[0].total_words || 0,
      bestStreak: bestStreak
    });
  } catch (err) { next(err); }
});

module.exports = router;
