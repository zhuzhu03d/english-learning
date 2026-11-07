'use strict';

/* ===== ReadingService（自 server/services/reading.service.js 移植，Wave1-②）=====
 * 差异：
 *   - db 依赖注入（D1 shim）
 *   - submitAnswers 交互式事务按 state-writer 范式重设计：读段（文章 + 题目 IN 批查）
 *     单发 execute；写段（reading_answers 明细 + reading_completions upsert +
 *     question_records 兼容日志）一次 db.d1.batch() 原子写；XP 走 XpService.award
 *   - 方言：NOW()→datetime('now')；ON DUPLICATE KEY→ON CONFLICT DO UPDATE；
 *     GREATEST(a,b)→MAX(a,b)（SQLite 标量 max 双参形态，非 NULL 场景等价）；
 *     RAND()→RANDOM()；FIELD(...)→CASE WHEN；DATE_SUB(CURDATE(),INTERVAL n DAY)
 *     →date('now','-n days')；LIKE ESCAPE '\\' → LIKE ESCAPE '\'（SQLite 字符串
 *     字面量无反斜杠转义，单反斜杠即转义符）
 *   - _calculateStreak 基于 UTC 日期字符串（D1 datetime('now') 产 UTC，workerd 时区
 *     即 UTC；旧栈为服务器本地时区，语义偏差记录于迁移报告）
 */

var XpService = require('./xp.service');
var { escapeLike } = require('../utils/escape-like');
var { beijingTodayUtcStart } = require('../utils/sqlite-date');

// 每日发 XP 的提交次数上限（审计 🟡-2 同款补齐（Workflow 猎扫），speaking 10 次/日、
// listening 20 次/日先例）：当日第 6 次提交起仍判分仍落库仍回显但不发 XP。
// 日界：北京（UTC+8），cutoff = beijingTodayUtcStart()（北京今天零点的 UTC 时刻）。
var DAILY_XP_SUBMIT_LIMIT = 5;

var ReadingService = {

  /**
   * Get list of reading passages with pagination and filtering
   * @param {Object} db
   * @param {number} userId
   * @param {Object} options - { page, limit, level, category, search }
   * @returns {Object} Paginated passages list
   */
  async getPassages(db, userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 10, 50);
      var offset = (page - 1) * limit;
      var params = [userId];
      var conditions = [];

      if (options.level && ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(options.level) !== -1) {
        conditions.push('rp.level = ?');
        params.push(options.level);
      }
      if (options.category) {
        conditions.push('rp.category = ?');
        params.push(options.category);
      }
      if (options.search) {
        // 审计 🟡-3：LIKE 通配符转义 + ESCAPE 子句（SQL 文本 '\' 即单反斜杠转义符，
        // SQLite 字符串字面量不解析反斜杠，故与 MySQL 的 '\\' 写法不同）
        conditions.push("(rp.title LIKE ? ESCAPE '\\' OR rp.content LIKE ? ESCAPE '\\')");
        var searchTerm = '%' + escapeLike(options.search) + '%';
        params.push(searchTerm, searchTerm);
      }

      var whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

      // The COUNT query has no LEFT JOIN, so it must not receive the userId
      // reserved for the join condition in the data query.
      var countParams = params.slice(1);
      var countSql = 'SELECT COUNT(*) as total FROM reading_passages rp ' + whereClause;
      var countResult = await db.query(countSql, countParams);
      var total = countResult[0][0].total;

      var dataSql = `
        SELECT rp.id, rp.title, rp.level, rp.category, rp.word_count,
               rp.reading_time_estimate, rp.difficulty_score,
               rp.topic_tags, rp.created_at,
               COALESCE(rc.id IS NOT NULL, 0) as is_completed,
               rc.completed_at, rc.score, rc.accuracy
        FROM reading_passages rp
        LEFT JOIN reading_completions rc ON rc.passage_id = rp.id AND rc.user_id = ?
        ${whereClause}
        ORDER BY rp.level ASC, rp.created_at DESC
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var dataResult = await db.query(dataSql, params);

      return {
        success: true,
        passages: dataResult[0],
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('Get passages error:', err);
      return { success: false, error: 'Failed to get passages' };
    }
  },

  /**
   * Get a specific passage with full content and questions
   * @param {Object} db
   * @param {number} passageId
   * @param {number} userId
   * @returns {Object} Passage detail with questions
   */
  async getPassageDetail(db, passageId, userId) {
    try {
      var passageSql = `
        SELECT rp.*, COALESCE(rc.score, NULL) as previous_score,
               COALESCE(rc.accuracy, NULL) as previous_accuracy,
               COALESCE(rc.completed_at, NULL) as last_completed_at
        FROM reading_passages rp
        LEFT JOIN reading_completions rc ON rc.passage_id = rp.id AND rc.user_id = ?
        WHERE rp.id = ?
      `;
      var passageResult = await db.query(passageSql, [userId, passageId]);
      var passageRows = passageResult[0];

      if (passageRows.length === 0) {
        return { success: false, error: 'Passage not found' };
      }

      var passage = passageRows[0];

      await db.execute(
        'UPDATE reading_passages SET view_count = COALESCE(view_count, 0) + 1 WHERE id = ?',
        [passageId]
      );

      var questionsSql = `
        SELECT rq.id, rq.question_type, rq.question_text, rq.options,
               rq.correct_answer, rq.explanation, rq.order_index, rq.points
        FROM reading_questions rq
        WHERE rq.passage_id = ? AND rq.is_active = 1
        ORDER BY rq.order_index ASC
      `;
      var questionResult = await db.query(questionsSql, [passageId]);
      passage.questions = questionResult[0];

      for (var i = 0; i < passage.questions.length; i++) {
        delete passage.questions[i].correct_answer;
      }

      var vocabSql = `
        SELECT rv.word, rv.definition, rv.translation, rv.position_start, rv.position_end
        FROM reading_vocabulary rv WHERE rv.passage_id = ?
        ORDER BY rv.position_start ASC
      `;
      var vocabResult = await db.query(vocabSql, [passageId]);
      passage.vocabularyHighlights = vocabResult[0];

      return { success: true, passage: passage };
    } catch (err) {
      console.error('Get passage detail error:', err);
      return { success: false, error: 'Failed to get passage detail' };
    }
  },

  /**
   * Submit answers for a reading comprehension passage
   * 事务重设计（原 beginTransaction/commit）：写段（答题明细 + 完成记录 upsert +
   * 兼容日志）一次 batch 原子写；重复提交依旧放行（完成记录 upsert +1 尝试次数，
   * 分数取历史最高——与旧栈语义一致）；XP 走 XpService。
   */
  async submitAnswers(db, userId, passageId, answers, totalTimeSpent) {
    try {
      var passageResult = await db.execute(
        'SELECT id, title, level, category FROM reading_passages WHERE id = ?', [passageId]
      );
      var passageRows = passageResult[0];
      if (passageRows.length === 0) {
        return { success: false, error: 'Passage not found' };
      }

      var passage = passageRows[0];
      var results = [];
      var totalCorrect = 0;
      var totalPoints = 0;
      var maxPoints = 0;

      // 每日提交计数（审计 🟡-2 同款补齐（Workflow 猎扫），XP 防刷）：question_records
      // 每次提交恰好落一条 type='reading' 日志，以其为当日提交次数口径。达到
      // DAILY_XP_SUBMIT_LIMIT 后（当日第 6 次起）仍判分仍落库仍回显但不发 XP
      // （speaking xpCapped 先例）。
      var countRows = await db.execute(
        "SELECT COUNT(*) AS cnt FROM question_records WHERE user_id = ? AND type = 'reading' AND created_at >= ?",
        [userId, beijingTodayUtcStart()]
      );
      var xpCapped = !!(countRows[0][0] && Number(countRows[0][0].cnt) >= DAILY_XP_SUBMIT_LIMIT);

      // 一次 WHERE id IN (...) 批量查题（替代旧栈事务内每题一查；
      // 重复 questionId 保留旧栈语义：每条 answer 独立计分/计 maxPoints）
      var questionIds = [];
      for (var a = 0; a < answers.length; a++) {
        if (answers[a] && answers[a].questionId) questionIds.push(answers[a].questionId);
      }
      var questionMap = {};
      if (questionIds.length > 0) {
        var ph = questionIds.map(function() { return '?'; }).join(',');
        var qResult = await db.execute(
          'SELECT id, correct_answer, explanation, points FROM reading_questions WHERE id IN (' + ph + ') AND passage_id = ?',
          questionIds.concat([passageId])
        );
        for (var qr = 0; qr < qResult[0].length; qr++) {
          questionMap[qResult[0][qr].id] = qResult[0][qr];
        }
      }

      var stmts = [];
      for (var i = 0; i < answers.length; i++) {
        var ans = answers[i];
        var question = questionMap[ans.questionId];
        if (!question) continue;

        var points = question.points || 1;
        maxPoints += points;

        var isCorrect = String(ans.answer).trim().toLowerCase() === String(question.correct_answer).trim().toLowerCase();
        var isCorrectInt = isCorrect ? 1 : 0;
        if (isCorrect) { totalCorrect++; totalPoints += points; }

        results.push({
          questionId: ans.questionId, userAnswer: ans.answer, correct: isCorrect,
          correctAnswer: question.correct_answer, explanation: question.explanation,
          points: isCorrect ? points : 0
        });

        stmts.push(db.d1.prepare(
          "INSERT INTO reading_answers (user_id, passage_id, question_id, user_answer, is_correct, points_earned, created_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, datetime('now'))"
        ).bind(userId, passageId, ans.questionId, ans.answer, isCorrectInt, isCorrect ? points : 0));
      }

      var accuracy = answers.length > 0 ? Math.round((totalCorrect / answers.length) * 100) : 0;
      var scorePercent = maxPoints > 0 ? Math.round((totalPoints / maxPoints) * 100) : 0;

      // 完成记录 upsert（历史最高分保留 + 尝试次数 +1）
      stmts.push(db.d1.prepare(
        'INSERT INTO reading_completions (user_id, passage_id, score, accuracy, total_questions, correct_answers, time_spent, completed_at) ' +
        "VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now')) " +
        'ON CONFLICT(user_id, passage_id) DO UPDATE SET score = MAX(?, score), accuracy = MAX(?, accuracy), ' +
        "attempt_count = attempt_count + 1, completed_at = datetime('now')"
      ).bind(userId, passageId, scorePercent, accuracy, answers.length, totalCorrect, totalTimeSpent || 0, scorePercent, accuracy));

      var baseXP = 15;
      var accuracyBonus = Math.floor(accuracy / 10) * 2;
      var totalXP = xpCapped ? 0 : baseXP + accuracyBonus;

      // 兼容日志（question_records，9 绑定与占位严格对齐——server 期阻断性 bug 的防回归点）
      stmts.push(db.d1.prepare(
        "INSERT INTO question_records (user_id, type, word, question, topic, level, correct, xp, score, total, created_at) " +
        "VALUES (?, 'reading', ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))"
      ).bind(userId, passage.title, 'reading_passage', passage.category || 'general', passage.level || 'B1',
        totalCorrect >= answers.length / 2 ? 1 : 0, totalXP, scorePercent, 100));

      // 原子写段
      await db.d1.batch(stmts);

      // Award XP（审计 Q2：统一走 XpService）；当日超限（xpCapped）不发
      if (!xpCapped) {
        await XpService.award(db, userId, totalXP);
      }

      return {
        success: true, results: results,
        summary: { passageTitle: passage.title, totalQuestions: answers.length, correct: totalCorrect, accuracy: accuracy, score: scorePercent, xpEarned: totalXP, timeSpent: totalTimeSpent || 0 },
        message: 'Reading completed! Score: ' + scorePercent + '%'
      };
    } catch (err) {
      console.error('Submit reading answers error:', err);
      return { success: false, error: 'Failed to submit answers' };
    }
  },

  /**
   * Get reading progress and statistics for a user
   */
  async getProgress(db, userId) {
    try {
      var overallSql = `
        SELECT COUNT(*) as total_read, SUM(CASE WHEN score >= 80 THEN 1 ELSE 0 END) as excellent_count,
               SUM(CASE WHEN score >= 60 THEN 1 ELSE 0 END) as passing_count,
               ROUND(AVG(score), 1) as avg_score, ROUND(AVG(accuracy), 1) as avg_accuracy,
               SUM(time_spent) as total_time_spent, COUNT(DISTINCT date(completed_at)) as active_days
        FROM reading_completions WHERE user_id = ?
      `;
      var overallResult = await db.execute(overallSql, [userId]);
      var overall = overallResult[0][0];

      var byLevelSql = `
        SELECT rp.level, COUNT(*) as count, ROUND(AVG(rc.score), 1) as avg_score, ROUND(AVG(rc.accuracy), 1) as avg_accuracy
        FROM reading_completions rc JOIN reading_passages rp ON rp.id = rc.passage_id
        WHERE rc.user_id = ? GROUP BY rp.level
        ORDER BY CASE rp.level WHEN 'A1' THEN 0 WHEN 'A2' THEN 1 WHEN 'B1' THEN 2 WHEN 'B2' THEN 3 WHEN 'C1' THEN 4 WHEN 'C2' THEN 5 ELSE 6 END
      `;
      var byLevelResult = await db.execute(byLevelSql, [userId]);

      var recentSql = `
        SELECT rc.score, rc.accuracy, rc.time_spent, rc.completed_at, rp.title, rp.level, rp.word_count
        FROM reading_completions rc JOIN reading_passages rp ON rp.id = rc.passage_id
        WHERE rc.user_id = ? ORDER BY rc.completed_at DESC LIMIT 10
      `;
      var recentResult = await db.execute(recentSql, [userId]);

      var streakSql = "SELECT DISTINCT date(completed_at) as read_date FROM reading_completions WHERE user_id = ? AND completed_at >= date('now', '-60 days') ORDER BY read_date DESC";
      var streakResult = await db.execute(streakSql, [userId]);
      var currentStreak = this._calculateStreak(streakResult[0]);

      return { success: true, data: { overview: overall, byLevel: byLevelResult[0], recentCompletions: recentResult[0], currentStreak: currentStreak } };
    } catch (err) {
      console.error('Get reading progress error:', err);
      return { success: false, error: 'Failed to get reading progress' };
    }
  },

  async getRecommendation(db, userId, limit) {
    try {
      var maxResults = parseInt(limit, 10);
      if (isNaN(maxResults) || maxResults < 1) maxResults = 3;
      if (maxResults > 20) maxResults = 20;

      var levelSql = 'SELECT rp.level, COUNT(*) as cnt FROM reading_completions rc JOIN reading_passages rp ON rp.id = rc.passage_id WHERE rc.user_id = ? GROUP BY rp.level ORDER BY cnt DESC LIMIT 1';
      var levelResult = await db.query(levelSql, [userId]);
      var suggestedLevel = levelResult[0].length > 0 ? levelResult[0][0].level : 'B1';

      var levels = this._getAdjacentLevels(suggestedLevel);
      // 旧栈 FIELD(rp.level, ?, ?)：非 current/next 的 level 返回 0 排最前，
      // current=1、next=2；CASE 形态逐值对齐
      var recSql = "SELECT rp.* FROM reading_passages rp LEFT JOIN reading_completions rc ON rc.passage_id = rp.id AND rc.user_id = ? WHERE rc.id IS NULL AND rp.level IN (?, ?) ORDER BY CASE WHEN rp.level = ? THEN 1 WHEN rp.level = ? THEN 2 ELSE 0 END, RANDOM() LIMIT ?";
      var recResult = await db.query(recSql, [userId, levels.current, levels.next, levels.current, levels.next, maxResults]);

      if (recResult[0].length > 0) {
        return { success: true, recommendations: recResult[0], reason: 'Based on your reading level (' + suggestedLevel + ')' };
      }

      var fallbackSql = 'SELECT rp.* FROM reading_passages rp LEFT JOIN reading_completions rc ON rc.passage_id = rp.id AND rc.user_id = ? WHERE rc.id IS NULL ORDER BY RANDOM() LIMIT ?';
      var fallbackResult = await db.query(fallbackSql, [userId, maxResults]);
      return { success: true, recommendations: fallbackResult[0], reason: 'New passages for you to explore' };
    } catch (err) {
      console.error('Get reading recommendation error:', err);
      return { success: false, error: 'Failed to get recommendation' };
    }
  },

  async getCategories(db) {
    try {
      var sql = 'SELECT category, COUNT(*) as count, MIN(level) as min_level, MAX(level) as max_level FROM reading_passages GROUP BY category ORDER BY count DESC';
      var result = await db.query(sql, []);
      return { success: true, categories: result[0] };
    } catch (err) {
      return { success: false, error: 'Failed to get categories' };
    }
  },

  /* 旧栈按服务器本地时区取"今日/昨日"；D1 日期列为 UTC 字符串、workerd 时区即
   * UTC，这里以 UTC 日序号做同构比较 */
  _calculateStreak: function(dateRows) {
    if (!dateRows || dateRows.length === 0) return 0;
    var dayNum = function(s) {
      return Math.floor(Date.parse(String(s).slice(0, 10) + 'T00:00:00Z') / 86400000);
    };
    var todayNum = Math.floor(Date.now() / 86400000);
    var latestNum = dayNum(dateRows[0].read_date);
    if (latestNum !== todayNum && latestNum !== todayNum - 1) return 0;
    var streak = 1;
    for (var i = 1; i < dateRows.length; i++) {
      if (dayNum(dateRows[i - 1].read_date) - dayNum(dateRows[i].read_date) === 1) streak++;
      else break;
    }
    return streak;
  },

  _getAdjacentLevels: function(currentLevel) {
    var levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    var idx = levels.indexOf(currentLevel);
    if (idx === -1) idx = 2;
    return { current: levels[idx], next: levels[Math.min(idx + 1, levels.length - 1)] };
  }
};

module.exports = ReadingService;
