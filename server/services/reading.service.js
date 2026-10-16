var pool = require('../config/database');
var { escapeLike } = require('../utils/escape-like');

/**
 * ReadingService - Reading comprehension, passages, progress tracking
 */
var ReadingService = {

  /**
   * Get list of reading passages with pagination and filtering
   * @param {number} userId
   * @param {Object} options - { page, limit, level, category, search }
   * @returns {Object} Paginated passages list
   */
  async getPassages(userId, options) {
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
        // 审计 🟡-3：LIKE 通配符转义 + ESCAPE 子句（SQL 文本 '\\' 即单反斜杠转义符）
        conditions.push("(rp.title LIKE ? ESCAPE '\\\\' OR rp.content LIKE ? ESCAPE '\\\\')");
        var searchTerm = '%' + escapeLike(options.search) + '%';
        params.push(searchTerm, searchTerm);
      }

      var whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

      // The COUNT query has no LEFT JOIN, so it must not receive the userId
      // reserved for the join condition in the data query.
      var countParams = params.slice(1);
      var countSql = 'SELECT COUNT(*) as total FROM reading_passages rp ' + whereClause;
      var [countRows] = await pool.query(countSql, countParams);
      var total = countRows[0].total;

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
      var [rows] = await pool.query(dataSql, params);

      return {
        success: true,
        passages: rows,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('Get passages error:', err);
      return { success: false, error: 'Failed to get passages' };
    }
  },

  /**
   * Get a specific passage with full content and questions
   * @param {number} passageId
   * @param {number} userId
   * @returns {Object} Passage detail with questions
   */
  async getPassageDetail(passageId, userId) {
    var conn;
    try {
      conn = await pool.getConnection();

      var passageSql = `
        SELECT rp.*, COALESCE(rc.score, NULL) as previous_score,
               COALESCE(rc.accuracy, NULL) as previous_accuracy,
               COALESCE(rc.completed_at, NULL) as last_completed_at
        FROM reading_passages rp
        LEFT JOIN reading_completions rc ON rc.passage_id = rp.id AND rc.user_id = ?
        WHERE rp.id = ?
      `;
      var [passageRows] = await conn.query(passageSql, [userId, passageId]);

      if (passageRows.length === 0) {
        return { success: false, error: 'Passage not found' };
      }

      var passage = passageRows[0];

      await conn.query(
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
      var [questionRows] = await conn.query(questionsSql, [passageId]);
      passage.questions = questionRows;

      for (var i = 0; i < passage.questions.length; i++) {
        delete passage.questions[i].correct_answer;
      }

      var vocabSql = `
        SELECT rv.word, rv.definition, rv.translation, rv.position_start, rv.position_end
        FROM reading_vocabulary rv WHERE rv.passage_id = ?
        ORDER BY rv.position_start ASC
      `;
      var [vocabRows] = await conn.query(vocabSql, [passageId]);
      passage.vocabularyHighlights = vocabRows;

      return { success: true, passage: passage };
    } catch (err) {
      console.error('Get passage detail error:', err);
      return { success: false, error: 'Failed to get passage detail' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Submit answers for a reading comprehension passage
   */
  async submitAnswers(userId, passageId, answers, totalTimeSpent) {
    var conn;
    try {
      conn = await pool.getConnection();
      await conn.beginTransaction();

      var [passageRows] = await conn.query(
        'SELECT id, title, level, category FROM reading_passages WHERE id = ?', [passageId]
      );
      if (passageRows.length === 0) {
        return { success: false, error: 'Passage not found' };
      }

      var passage = passageRows[0];
      var results = [];
      var totalCorrect = 0;
      var totalPoints = 0;
      var maxPoints = 0;

      for (var i = 0; i < answers.length; i++) {
        var ans = answers[i];
        var qSql = `SELECT correct_answer, explanation, points FROM reading_questions WHERE id = ? AND passage_id = ?`;
        var [qRows] = await conn.query(qSql, [ans.questionId, passageId]);
        if (qRows.length === 0) continue;

        var question = qRows[0];
        maxPoints += question.points || 1;

        var isCorrect = String(ans.answer).trim().toLowerCase() === String(question.correct_answer).trim().toLowerCase();
        if (isCorrect) { totalCorrect++; totalPoints += question.points || 1; }

        results.push({
          questionId: ans.questionId, userAnswer: ans.answer, correct: isCorrect,
          correctAnswer: question.correct_answer, explanation: question.explanation,
          points: isCorrect ? (question.points || 1) : 0
        });

        var recordSql = `INSERT INTO reading_answers (user_id, passage_id, question_id, user_answer, is_correct, points_earned, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())`;
        await conn.query(recordSql, [userId, passageId, ans.questionId, ans.answer, isCorrect ? 1 : 0, isCorrect ? (question.points || 1) : 0]);
      }

      var accuracy = answers.length > 0 ? Math.round((totalCorrect / answers.length) * 100) : 0;
      var scorePercent = maxPoints > 0 ? Math.round((totalPoints / maxPoints) * 100) : 0;

      var completionSql = `
        INSERT INTO reading_completions (user_id, passage_id, score, accuracy, total_questions, correct_answers, time_spent, completed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE score = GREATEST(?, score), accuracy = GREATEST(?, accuracy), attempt_count = attempt_count + 1, completed_at = NOW()
      `;
      await conn.query(completionSql, [userId, passageId, scorePercent, accuracy, answers.length, totalCorrect, totalTimeSpent || 0, scorePercent, accuracy]);

      var baseXP = 15;
      var accuracyBonus = Math.floor(accuracy / 10) * 2;
      var totalXP = baseXP + accuracyBonus;

      // 注：conn.query 在事务内，不能用 XpService（pool 脱离事务），保留 conn 直写
      await conn.query('UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?, daily_xp_earned = COALESCE(daily_xp_earned, 0) + ? WHERE user_id = ?', [totalXP, totalXP, userId]);

      var logSql = `INSERT INTO question_records (user_id, type, word, question, topic, level, correct, xp, score, total, created_at) VALUES (?, 'reading', ?, ?, ?, ?, ?, ?, ?, ?, NOW())`;
      await conn.query(logSql, [userId, passage.title, 'reading_passage', passage.category || 'general', passage.level || 'B1', totalCorrect >= answers.length / 2 ? 1 : 0, totalXP, scorePercent, 100]);

      await conn.commit();

      return {
        success: true, results: results,
        summary: { passageTitle: passage.title, totalQuestions: answers.length, correct: totalCorrect, accuracy: accuracy, score: scorePercent, xpEarned: totalXP, timeSpent: totalTimeSpent || 0 },
        message: 'Reading completed! Score: ' + scorePercent + '%'
      };
    } catch (err) {
      if (conn) await conn.rollback();
      console.error('Submit reading answers error:', err);
      return { success: false, error: 'Failed to submit answers' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Get reading progress and statistics for a user
   */
  async getProgress(userId) {
    var conn;
    try {
      conn = await pool.getConnection();

      var overallSql = `
        SELECT COUNT(*) as total_read, SUM(CASE WHEN score >= 80 THEN 1 ELSE 0 END) as excellent_count,
               SUM(CASE WHEN score >= 60 THEN 1 ELSE 0 END) as passing_count,
               ROUND(AVG(score), 1) as avg_score, ROUND(AVG(accuracy), 1) as avg_accuracy,
               SUM(time_spent) as total_time_spent, COUNT(DISTINCT DATE(completed_at)) as active_days
        FROM reading_completions WHERE user_id = ?
      `;
      var [overallRows] = await conn.query(overallSql, [userId]);
      var overall = overallRows[0];

      var byLevelSql = `
        SELECT rp.level, COUNT(*) as count, ROUND(AVG(rc.score), 1) as avg_score, ROUND(AVG(rc.accuracy), 1) as avg_accuracy
        FROM reading_completions rc JOIN reading_passages rp ON rp.id = rc.passage_id
        WHERE rc.user_id = ? GROUP BY rp.level ORDER BY FIELD(rp.level, 'A1','A2','B1','B2','C1','C2')
      `;
      var [byLevelRows] = await conn.query(byLevelSql, [userId]);

      var recentSql = `
        SELECT rc.score, rc.accuracy, rc.time_spent, rc.completed_at, rp.title, rp.level, rp.word_count
        FROM reading_completions rc JOIN reading_passages rp ON rp.id = rc.passage_id
        WHERE rc.user_id = ? ORDER BY rc.completed_at DESC LIMIT 10
      `;
      var [recentRows] = await conn.query(recentSql, [userId]);

      var streakSql = `SELECT DISTINCT DATE(completed_at) as read_date FROM reading_completions WHERE user_id = ? AND completed_at >= DATE_SUB(CURDATE(), INTERVAL 60 DAY) ORDER BY read_date DESC`;
      var [streakRows] = await conn.query(streakSql, [userId]);
      var currentStreak = this._calculateStreak(streakRows);

      return { success: true, data: { overview: overall, byLevel: byLevelRows, recentCompletions: recentRows, currentStreak: currentStreak } };
    } catch (err) {
      console.error('Get reading progress error:', err);
      return { success: false, error: 'Failed to get reading progress' };
    } finally {
      if (conn) conn.release();
    }
  },

  async getRecommendation(userId, limit) {
    try {
      var maxResults = parseInt(limit, 10);
      if (isNaN(maxResults) || maxResults < 1) maxResults = 3;
      if (maxResults > 20) maxResults = 20;

      var levelSql = `SELECT rp.level, COUNT(*) as cnt FROM reading_completions rc JOIN reading_passages rp ON rp.id = rc.passage_id WHERE rc.user_id = ? GROUP BY rp.level ORDER BY cnt DESC LIMIT 1`;
      var [levelRows] = await pool.query(levelSql, [userId]);
      var suggestedLevel = levelRows.length > 0 ? levelRows[0].level : 'B1';

      var levels = this._getAdjacentLevels(suggestedLevel);
      var recSql = `SELECT rp.* FROM reading_passages rp LEFT JOIN reading_completions rc ON rc.passage_id = rp.id AND rc.user_id = ? WHERE rc.id IS NULL AND rp.level IN (?, ?) ORDER BY FIELD(rp.level, ?, ?), RAND() LIMIT ?`;
      var [recRows] = await pool.query(recSql, [userId, levels.current, levels.next, levels.current, levels.next, maxResults]);

      if (recRows.length > 0) {
        return { success: true, recommendations: recRows, reason: 'Based on your reading level (' + suggestedLevel + ')' };
      }

      var fallbackSql = `SELECT rp.* FROM reading_passages rp LEFT JOIN reading_completions rc ON rc.passage_id = rp.id AND rc.user_id = ? WHERE rc.id IS NULL ORDER BY RAND() LIMIT ?`;
      var [fallbackRows] = await pool.query(fallbackSql, [userId, maxResults]);
      return { success: true, recommendations: fallbackRows, reason: 'New passages for you to explore' };
    } catch (err) {
      console.error('Get reading recommendation error:', err);
      return { success: false, error: 'Failed to get recommendation' };
    }
  },

  async getCategories() {
    try {
      var sql = `SELECT category, COUNT(*) as count, MIN(level) as min_level, MAX(level) as max_level FROM reading_passages GROUP BY category ORDER BY count DESC`;
      var [rows] = await pool.query(sql);
      return { success: true, categories: rows };
    } catch (err) {
      return { success: false, error: 'Failed to get categories' };
    }
  },

  _calculateStreak: function(dateRows) {
    if (!dateRows || dateRows.length === 0) return 0;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
    var latestDate = new Date(dateRows[0].read_date); latestDate.setHours(0, 0, 0, 0);
    if (latestDate.getTime() !== today.getTime() && latestDate.getTime() !== yesterday.getTime()) return 0;
    var streak = 1;
    for (var i = 1; i < dateRows.length; i++) {
      var curr = new Date(dateRows[i].read_date); curr.setHours(0, 0, 0, 0);
      var prev = new Date(dateRows[i - 1].read_date); prev.setHours(0, 0, 0, 0);
      if (Math.round((prev - curr) / (1000 * 60 * 60 * 24)) === 1) streak++; else break;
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
