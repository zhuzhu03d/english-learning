'use strict';

/* ===== /api/stats 路由 =====
 * 自 server/routes/stats.js 移植（Wave2-泳道⑤）。daily_xp_records 已在
 * migrations/0002（server 006 的等价物），本模块不建表。
 * 对齐说明：
 *   - DATE_SUB(CURDATE(), INTERVAL ? DAY) → JS 计算截止日绑参；填充循环同构。
 *     日界为北京（UTC+8，todayBeijing/addDays）：UTC+8 用户本地 0-8 点的学习
 *     计入"今天"，不再被 UTC 口径记到"昨天"（daily_xp_records 的 date 由
 *     state-writer 以同一北京日界写入，两侧口径一致）
 *   - SUM()/COUNT() 聚合统一 Number() 强转：旧栈 mysql2 对 SUM 返回字符串，
 *     `|| 0` 拦不住 '0'/'123' 拼接（旧栈 bug 教训）；D1 原生返回数字，强转为双保险
 *   - 防御性钳制（任务规程）：days 负数时旧栈 JS 填充循环按 |days| 迭代，
 *     极端负值（如 -1e9）会挂死循环——钳为 0（空结果），正常负值行为归零同呈空
 *   - 响应键名/精度口径逐字对齐：accuracy = round(correct/questions*10000)/100
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var { todayBeijing, addDays } = require('../utils/sqlite-date');

var router = new Hono();

// GET /api/stats/daily?days=30 - Daily stats for past N days
router.get('/daily', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var days = parseInt(c.req.query('days')) || 30;
  if (days > 365) days = 365;
  if (days < 0) days = 0; // 防御性：负数天填充循环在旧栈按 |days| 迭代（可挂死），归 0

  // 北京日界：窗口以"今天(北京)"为基准（旧 UTC 口径把 UTC+8 用户 0-8 点的学习记到昨天）
  var today = todayBeijing();
  var cutoff = addDays(today, -days);
  var records = (await db.execute(
    'SELECT date, xp_earned, questions, correct, words_learned FROM daily_xp_records WHERE user_id = ? AND date >= ? ORDER BY date ASC',
    [userId, cutoff]
  ))[0];

  // Fill in missing dates
  var result = [];
  var recordMap = {};
  for (var i = 0; i < records.length; i++) {
    var d = records[i];
    recordMap[d.date] = d;
  }

  for (var offset = days - 1; offset >= 0; offset--) {
    var dateStr = addDays(today, -offset);
    if (recordMap[dateStr]) {
      var r = recordMap[dateStr];
      var questions = Number(r.questions) || 0;
      var correct = Number(r.correct) || 0;
      result.push({
        date: r.date,
        xpEarned: Number(r.xp_earned) || 0,
        questions: questions,
        correct: correct,
        accuracy: questions > 0 ? Math.round((correct / questions) * 10000) / 100 : 0,
        wordsLearned: Number(r.words_learned) || 0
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

  return c.json({ dailyStats: result });
});

// GET /api/stats/summary - Overall stats summary
router.get('/summary', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var totalXp = (await db.execute(
    'SELECT COALESCE(SUM(xp_earned), 0) as total_xp, COUNT(*) as study_days FROM daily_xp_records WHERE user_id = ? AND xp_earned > 0',
    [userId]
  ))[0];
  var totalQuestions = (await db.execute(
    'SELECT COALESCE(SUM(questions), 0) as total_questions, COALESCE(SUM(correct), 0) as total_correct FROM daily_xp_records WHERE user_id = ?',
    [userId]
  ))[0];
  var totalWords = (await db.execute(
    'SELECT COALESCE(SUM(words_learned), 0) as total_words FROM daily_xp_records WHERE user_id = ?',
    [userId]
  ))[0];

  // Calculate best streak (consecutive days with activity)
  var streakData = (await db.execute(
    'SELECT date FROM daily_xp_records WHERE user_id = ? AND xp_earned > 0 ORDER BY date ASC',
    [userId]
  ))[0];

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

  var totalQ = Number(totalQuestions[0].total_questions) || 0;
  var totalC = Number(totalQuestions[0].total_correct) || 0;

  return c.json({
    totalXP: Number(totalXp[0].total_xp) || 0,
    totalStudyDays: Number(totalXp[0].study_days) || 0,
    totalQuestions: totalQ,
    totalCorrect: totalC,
    avgAccuracy: totalQ > 0 ? Math.round((totalC / totalQ) * 10000) / 100 : 0,
    totalWordsLearned: Number(totalWords[0].total_words) || 0,
    bestStreak: bestStreak
  });
});

module.exports = router;
