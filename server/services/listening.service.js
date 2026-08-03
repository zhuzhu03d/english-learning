var pool = require('../config/database');
var XpService = require('./xp.service');

/**
 * ListeningService - Listening exercises, dictation, audio materials
 */
var ListeningService = {

  /**
   * Get listening materials list with filtering
   * @param {number} userId
   * @param {Object} options - { page, limit, level, category, type }
   * @returns {Object} Paginated listening materials
   */
  async getMaterials(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 15, 50);
      var offset = (page - 1) * limit;
      var params = [userId];
      var conditions = [];

      if (options.level && ['A1','A2','B1','B2','C1','C2'].indexOf(options.level) !== -1) {
        conditions.push('lm.level = ?'); params.push(options.level);
      }
      if (options.category) {
        conditions.push('lm.category = ?'); params.push(options.category);
      }
      if (options.type && ['dialogue','monologue','news','story','lecture'].indexOf(options.type) !== -1) {
        conditions.push('lm.audio_type = ?'); params.push(options.type);
      }

      var whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

      var countSql = 'SELECT COUNT(*) as total FROM listening_materials lm ' + whereClause;
      var [countRows] = await pool.query(countSql, params);
      var total = countRows[0].total;

      var dataSql = `
        SELECT lm.id, lm.title, lm.level, lm.category, lm.audio_type,
               lm.duration_sec, lm.speaker_count, lm.speed,
               lm.topic_tags, lm.transcript_preview, lm.created_at,
               COALESCE(ll.id IS NOT NULL, 0) as is_completed,
               ll.completed_at, ll.score, ll.dictation_accuracy
        FROM listening_materials lm
        LEFT JOIN listening_logs ll ON ll.material_id = lm.id AND ll.user_id = ?
        ${whereClause}
        ORDER BY lm.level ASC, lm.created_at DESC
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var [rows] = await pool.query(dataSql, params);

      return {
        success: true, materials: rows,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('Get listening materials error:', err);
      return { success: false, error: 'Failed to get materials' };
    }
  },

  /**
   * Get a specific listening material with full transcript and questions
   * @param {number} materialId
   * @param {number} userId
   * @returns {Object} Material detail
   */
  async getMaterialDetail(materialId, userId) {
    var conn;
    try {
      conn = await pool.getConnection();

      var matSql = `
        SELECT lm.*, COALESCE(ll.score, NULL) as previous_score,
               COALESCE(ll.dictation_accuracy, NULL) as prev_dictation_acc,
               COALESCE(ll.completed_at, NULL) as last_completed_at
        FROM listening_materials lm
        LEFT JOIN listening_logs ll ON ll.material_id = lm.id AND ll.user_id = ?
        WHERE lm.id = ?
      `;
      var [matRows] = await conn.query(matSql, [userId, materialId]);
      if (matRows.length === 0) {
        return { success: false, error: 'Listening material not found' };
      }

      var material = matRows[0];

      // Get comprehension questions for this material
      var qSql = `
        SELECT lq.id, lq.question_text, lq.options, lq.correct_answer,
               lq.explanation, lq.order_index, lq.difficulty
        FROM listening_questions lq
        WHERE lq.material_id = ? AND lq.is_active = 1
        ORDER BY lq.order_index ASC
      `;
      var [qRows] = await conn.query(qSql, [materialId]);
      material.questions = qRows;
      for (var i = 0; i < material.questions.length; i++) {
        delete material.questions[i].correct_answer;
      }

      // Get vocabulary from this material
      var vocabSql = `
        SELECT lv.word, lv.phonetic, lv.definition, lv.translation,
               lv.timestamp_start, lv.timestamp_end
        FROM listening_vocabulary lv WHERE lv.material_id = ?
        ORDER BY lv.timestamp_start ASC
      `;
      var [vocabRows] = await conn.query(vocabSql, [materialId]);
      material.vocabulary = vocabRows;

      await conn.query(
        'UPDATE listening_materials SET play_count = COALESCE(play_count, 0) + 1 WHERE id = ?',
        [materialId]
      );

      return { success: true, material: material };
    } catch (err) {
      console.error('Get material detail error:', err);
      return { success: false, error: 'Failed to get material detail' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Submit dictation results (user types what they hear)
   * @param {number} userId
   * @param {number} materialId
   * @param {string} userTranscript - What the user typed/heard
   * @param {Object} metadata - { timeSpent, attempts }
   * @returns {Object} Dictation result with accuracy analysis
   */
  async submitDictation(userId, materialId, userTranscript, metadata) {
    try {
      // Get the correct transcript
      var [matRows] = await pool.query(
        'SELECT id, title, transcript, level FROM listening_materials WHERE id = ?', [materialId]
      );
      if (matRows.length === 0) {
        return { success: false, error: 'Material not found' };
      }

      var material = matRows[0];
      var correctTranscript = material.transcript || '';

      // Calculate word-level accuracy
      var correctWords = this._compareTranscripts(correctTranscript, userTranscript);
      var totalWords = correctTranscript.split(/\s+/).filter(function(w) { return w.length > 0; }).length;
      var userWordCount = userTranscript.split(/\s+/).filter(function(w) { return w.length > 0; }).length;
      var accuracy = totalWords > 0 ? Math.round((correctWords.match / totalWords) * 100) : 0;

      // Record the result
      var logSql = `
        INSERT INTO listening_logs (
          user_id, material_id, activity_type, user_transcript,
          word_accuracy, correct_words, total_words, time_spent, created_at
        ) VALUES (?, ?, 'dictation', ?, ?, ?, ?, ?, NOW())
      `;
      await pool.query(logSql, [
        userId, materialId, userTranscript,
        accuracy, correctWords.match, totalWords, metadata.timeSpent || 0
      ]);

      // Award XP
      var xpEarned = Math.max(5, Math.floor(accuracy / 10) * 3);
      await XpService.award(userId, xpEarned); // 审计 Q2：统一走 XpService

      return {
        success: true,
        accuracy: accuracy,
        correctWords: correctWords.match,
        totalWords: totalWords,
        errors: correctWords.errors,
        xpEarned: xpEarned,
        message: 'Dictation completed! Accuracy: ' + accuracy + '%'
      };

    } catch (err) {
      console.error('Submit dictation error:', err);
      return { success: false, error: 'Failed to submit dictation' };
    }
  },

  /**
   * Submit listening comprehension answers
   * @param {number} userId
   * @param {number} materialId
   * @param {Array} answers - Array of {questionId, answer}
   * @returns {Object} Comprehension results
   */
  async submitComprehension(userId, materialId, answers) {
    var conn;
    try {
      conn = await pool.getConnection();
      await conn.beginTransaction(); // 复审 Q1-new：原代码多写操作无事务（Q3 同类 bug）

      var [matRows] = await conn.query(
        'SELECT id, title, level FROM listening_materials WHERE id = ?', [materialId]
      );
      if (matRows.length === 0) {
        return { success: false, error: 'Material not found' };
      }

      var material = matRows[0];
      var results = [];
      var totalCorrect = 0;

      for (var i = 0; i < answers.length; i++) {
        var ans = answers[i];
        var qSql = `SELECT correct_answer, explanation FROM listening_questions WHERE id = ? AND material_id = ?`;
        var [qRows] = await conn.query(qSql, [ans.questionId, materialId]);
        if (qRows.length === 0) continue;

        var question = qRows[0];
        var isCorrect = String(ans.answer).trim().toLowerCase() === String(question.correct_answer).trim().toLowerCase();
        if (isCorrect) totalCorrect++;

        results.push({
          questionId: ans.questionId, userAnswer: ans.answer, correct: isCorrect,
          correctAnswer: question.correct_answer, explanation: question.explanation
        });

        await conn.query(
          'INSERT INTO listening_answers (user_id, material_id, question_id, user_answer, is_correct, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
          [userId, materialId, ans.questionId, ans.answer, isCorrect ? 1 : 0]
        );
      }

      var accuracy = answers.length > 0 ? Math.round((totalCorrect / answers.length) * 100) : 0;

      // Update or create log entry
      var logSql = `
        INSERT INTO listening_logs (user_id, material_id, activity_type, score, created_at)
        VALUES (?, ?, 'comprehension', ?, NOW())
        ON DUPLICATE KEY UPDATE score = GREATEST(?, score), completed_at = NOW()
      `;
      await conn.query(logSql, [userId, materialId, accuracy, accuracy]);

      var xpEarned = 10 + Math.floor(accuracy / 10) * 2;
      // 注：此处 conn.query 在事务内，不能用 XpService（pool 会脱离事务），保留 conn 直写
      await conn.query(
        'UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?, daily_xp_earned = COALESCE(daily_xp_earned, 0) + ? WHERE user_id = ?',
        [xpEarned, xpEarned, userId]
      );

      await conn.commit();
      return {
        success: true, results: results,
        summary: { totalQuestions: answers.length, correct: totalCorrect, accuracy: accuracy, xpEarned: xpEarned },
        message: 'Comprehension complete! Score: ' + accuracy + '%'
      };

    } catch (err) {
      console.error('Submit comprehension error:', err);
      if (conn) { try { await conn.rollback(); } catch (rbErr) {} } // 复审 Q1-new
      return { success: false, error: 'Failed to submit comprehension' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Get listening progress statistics
   * @param {number} userId
   * @returns {Object} Listening statistics
   */
  async getProgress(userId) {
    try {
      var sql = `
        SELECT
          COUNT(*) as total_listened,
          SUM(CASE WHEN activity_type = 'dictation' THEN 1 ELSE 0 END) as dictations,
          SUM(CASE WHEN activity_type = 'comprehension' THEN 1 ELSE 0 END) as comprehensions,
          ROUND(AVG(word_accuracy), 1) as avg_dictation_accuracy,
          ROUND(AVG(score), 1) as avg_comprehension_score,
          SUM(time_spent) as total_time_spent,
          COUNT(DISTINCT DATE(created_at)) as active_days
        FROM listening_logs WHERE user_id = ?
      `;
      var [rows] = await pool.query(sql, [userId]);
      return { success: true, data: rows[0] };
    } catch (err) {
      console.error('Get listening progress error:', err);
      return { success: false, error: 'Failed to get listening progress' };
    }
  },

  /**
   * Compare two transcripts and calculate word-level accuracy
   * @private
   */
  _compareTranscripts: function(correct, user) {
    var correctWords = correct.toLowerCase().split(/\s+/).filter(function(w) { return w.replace(/[^\w]/g, '').length > 0; });
    var userWords = user.toLowerCase().split(/\s+/).filter(function(w) { return w.replace(/[^\w]/g, '').length > 0; });
    var matchCount = 0;
    var errors = [];

    var maxLen = Math.max(correctWords.length, userWords.length);
    for (var i = 0; i < maxLen; i++) {
      if (i < correctWords.length && i < userWords.length) {
        var cw = correctWords[i].replace(/[^\w']/g, '');
        var uw = userWords[i].replace(/[^\w']/g, '');
        if (cw === uw) {
          matchCount++;
        } else {
          errors.push({ position: i, expected: cw, got: uw });
        }
      } else if (i < correctWords.length) {
        errors.push({ position: i, expected: correctWords[i], got: '(missing)' });
      }
    }

    return { match: matchCount, errors: errors, total: correctWords.length };
  }
};

module.exports = ListeningService;
