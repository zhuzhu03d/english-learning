var pool = require('../config/database');

/**
 * WritingService - Essay submission, AI scoring, correction feedback
 */
var WritingService = {

  /**
   * Get writing topics/prompts list
   * @param {Object} options - { page, limit, difficulty, type }
   * @returns {Object} Paginated writing topics
   */
  async getTopics(options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 15, 50);
      var offset = (page - 1) * limit;
      var params = [];
      var conditions = ["wt.is_active = 1"];

      if (options.difficulty && ['easy','medium','hard'].indexOf(options.difficulty) !== -1) {
        conditions.push('wt.difficulty = ?'); params.push(options.difficulty);
      }
      if (options.type && ['essay','email','story','summary','opinion'].indexOf(options.type) !== -1) {
        conditions.push('wt.topic_type = ?'); params.push(options.type);
      }

      var countSql = 'SELECT COUNT(*) as total FROM writing_topics wt WHERE ' + conditions.join(' AND ');
      var [countRows] = await pool.query(countSql, params);
      var total = countRows[0].total;

      var dataSql = `
        SELECT wt.id, wt.title, wt.description, wt.prompt_text,
               wt.word_limit_min, wt.word_limit_max,
               wt.time_limit_min, wt.difficulty, wt.topic_type,
               wt.sample_essay, wt.hints, wt.category
        FROM writing_topics wt
        WHERE ${conditions.join(' AND ')}
        ORDER BY RAND()
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var [rows] = await pool.query(dataSql, params);

      return {
        success: true, topics: rows,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('Get writing topics error:', err);
      return { success: false, error: 'Failed to get topics' };
    }
  },

  /**
   * Submit an essay for evaluation
   * @param {number} userId
   * @param {Object} essayData - { topicId, title, content, wordCount, timeSpent }
   * @returns {Object} Submission result with ID
   */
  async submitEssay(userId, essayData) {
    try {
      if (!essayData.content || essayData.content.trim().length < 10) {
        return { success: false, error: 'Essay content must be at least 10 characters' };
      }
      if (essayData.content.length > 50000) {
        return { success: false, error: 'Essay content exceeds maximum length (50000 chars)' };
      }

      // Basic text analysis before saving
      var analysis = this._analyzeText(essayData.content);
      var wordCount = analysis.wordCount;

      var sql = `
        INSERT INTO essays (
          user_id, topic_id, title, content, word_count,
          sentence_count, paragraph_count, time_spent,
          status, submitted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())
      `;
      var [result] = await pool.query(sql, [
        userId, essayData.topicId || null,
        essayData.title || '',
        essayData.content.trim(),
        wordCount,
        analysis.sentenceCount,
        analysis.paragraphCount,
        essayData.timeSpent || 0
      ]);

      var essayId = result.insertId;

      // Award base XP for submission
      var xpEarned = Math.min(20, Math.floor(wordCount / 20));
      await pool.query(
        'UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?, daily_xp_earned = COALESCE(daily_xp_earned, 0) + ? WHERE user_id = ?',
        [xpEarned, xpEarned, userId]
      );

      return {
        success: true,
        essayId: essayId,
        preliminaryAnalysis: analysis,
        xpEarned: xpEarned,
        message: 'Essay submitted successfully. Awaiting AI evaluation.'
      };

    } catch (err) {
      console.error('Submit essay error:', err);
      return { success: false, error: 'Failed to submit essay' };
    }
  },

  /**
   * Save AI evaluation results for an essay
   * @param {number} userId
   * @param {number} essayId
   * @param {Object} evaluation - Full evaluation object from AI
   * @returns {Object} Evaluation result
   */
  async saveEvaluation(userId, essayId, evaluation) {
    try {
      // Verify ownership
      var [rows] = await pool.query(
        'SELECT id FROM essays WHERE id = ? AND user_id = ?', [essayId, userId]
      );
      if (rows.length === 0) {
        return { success: false, error: 'Essay not found or access denied' };
      }

      var evalSql = `
        INSERT INTO essay_evaluations (
          essay_id, user_id, overall_score, content_score,
          organization_score, grammar_score, vocabulary_score,
          coherence_score, task_response_score,
          feedback_summary, strengths, weaknesses,
          corrections, suggestions, evaluated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `;
      await pool.query(evalSql, [
        essayId, userId,
        evaluation.overallScore || 0,
        evaluation.contentScore || 0,
        evaluation.organizationScore || 0,
        evaluation.grammarScore || 0,
        evaluation.vocabularyScore || 0,
        evaluation.coherenceScore || 0,
        evaluation.taskResponseScore || 0,
        evaluation.feedbackSummary || '',
        JSON.stringify(evaluation.strengths || []),
        JSON.stringify(evaluation.weaknesses || []),
        JSON.stringify(evaluation.corrections || []),
        JSON.stringify(evaluation.suggestions || [])
      ]);

      // Update essay status
      await pool.query(
        "UPDATE essays SET status = 'evaluated', score = ?, evaluated_at = NOW() WHERE id = ?",
        [evaluation.overallScore || 0, essayId]
      );

      // Award additional XP based on score
      var scoreXP = Math.floor((evaluation.overallScore || 0) / 5);
      await pool.query(
        'UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?, daily_xp_earned = COALESCE(daily_xp_earned, 0) + ? WHERE user_id = ?',
        [scoreXP, scoreXP, userId]
      );

      return {
        success: true,
        evaluation: evaluation,
        xpEarned: scoreXP,
        message: 'Essay evaluated! Score: ' + (evaluation.overallScore || 0) + '/100'
      };

    } catch (err) {
      console.error('Save evaluation error:', err);
      return { success: false, error: 'Failed to save evaluation' };
    }
  },

  /**
   * Get a specific essay with its evaluation
   * @param {number} userId
   * @param {number} essayId
   * @returns {Object} Essay detail with evaluation
   */
  async getEssayDetail(userId, essayId) {
    try {
      var sql = `
        SELECT e.*, ee.overall_score, ee.content_score, ee.organization_score,
               ee.grammar_score, ee.vocabulary_score, ee.coherence_score,
               ee.task_response_score, ee.feedback_summary, ee.strengths,
               ee.weaknesses, ee.corrections, ee.suggestions, ee.evaluated_at
        FROM essays e
        LEFT JOIN essay_evaluations ee ON ee.essay_id = e.id
        WHERE e.id = ? AND e.user_id = ?
      `;
      var [rows] = await pool.query(sql, [essayId, userId]);

      if (rows.length === 0) {
        return { success: false, error: 'Essay not found' };
      }

      return { success: true, essay: rows[0] };
    } catch (err) {
      console.error('Get essay detail error:', err);
      return { success: false, error: 'Failed to get essay' };
    }
  },

  /**
   * Get user's essay history
   * @param {number} userId
   * @param {Object} options - { page, limit, status }
   * @returns {Object} Paginated essays
   */
  async getEssays(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 15, 50);
      var offset = (page - 1) * limit;
      var params = [userId];
      var whereClause = 'WHERE e.user_id = ?';

      if (options.status && ['pending','evaluated'].indexOf(options.status) !== -1) {
        whereClause += ' AND e.status = ?';
        params.push(options.status);
      }

      var countSql = 'SELECT COUNT(*) as total FROM essays e ' + whereClause;
      var [countRows] = await pool.query(countSql, params);
      var total = countRows[0].total;

      var dataSql = `
        SELECT e.id, e.title, e.word_count, e.status, e.score,
               e.submitted_at, e.evaluated_at,
               ee.overall_score, ee.feedback_summary
        FROM essays e
        LEFT JOIN essay_evaluations ee ON ee.essay_id = e.id
        ${whereClause}
        ORDER BY e.submitted_at DESC
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var [rows] = await pool.query(dataSql, params);

      return {
        success: true, essays: rows,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('Get essays error:', err);
      return { success: false, error: 'Failed to get essays' };
    }
  },

  /**
   * Get writing statistics for a user
   * @param {number} userId
   * @returns {Object} Writing statistics
   */
  async getStats(userId) {
    try {
      var sql = `
        SELECT
          COUNT(*) as total_essays,
          SUM(CASE WHEN status = 'evaluated' THEN 1 ELSE 0 END) as evaluated_count,
          ROUND(AVG(word_count), 0) as avg_word_count,
          SUM(word_count) as total_words_written,
          ROUND(AVG(score), 1) as avg_score,
          MAX(score) as best_score,
          MIN(score) as worst_score,
          SUM(time_spent) as total_time_spent,
          COUNT(DISTINCT DATE(submitted_at)) as active_days,
          (SELECT COUNT(*) FROM essays WHERE user_id = ? AND submitted_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) as recent_count
        FROM essays WHERE user_id = ?
      `;
      var [rows] = await pool.query(sql, [userId, userId]);
      return { success: true, stats: rows[0] };
    } catch (err) {
      console.error('Get writing stats error:', err);
      return { success: false, error: 'Failed to get writing stats' };
    }
  },

  /**
   * Basic text analysis for preliminary metrics
   * @private
   */
  _analyzeText: function(text) {
    if (!text) return { wordCount: 0, sentenceCount: 0, paragraphCount: 0 };

    var words = text.trim().split(/\s+/).filter(function(w) { return w.length > 0; });
    var sentences = text.split(/[.!?]+/).filter(function(s) { return s.trim().length > 0; });
    var paragraphs = text.split(/\n\s*\n/).filter(function(p) { return p.trim().length > 0; });

    // Calculate average word length
    var totalChars = words.reduce(function(sum, w) { return sum + w.length; }, 0);
    var avgWordLength = words.length > 0 ? Math.round((totalChars / words.length) * 10) / 10 : 0;

    // Estimate reading level using simple formula
    var avgSentenceLength = sentences.length > 0 ? words.length / sentences.length : 0;
    var estimatedLevel = this._estimateReadingLevel(avgSentenceLength, avgWordLength);

    return {
      wordCount: words.length,
      sentenceCount: sentences.length,
      paragraphCount: paragraphs.length > 0 ? paragraphs.length : 1,
      avgWordLength: avgWordLength,
      avgSentenceLength: Math.round(avgSentenceLength * 10) / 10,
      estimatedReadingLevel: estimatedLevel
    };
  },

  /**
   * Estimate CEFR reading level based on sentence/word complexity
   * @private
   */
  _estimateReadingLevel: function(avgSentenceLen, avgWordLen) {
    var complexity = (avgSentenceLen * 2) + avgWordLen;
    if (complexity < 20) return 'A1';
    if (complexity < 30) return 'A2';
    if (complexity < 45) return 'B1';
    if (complexity < 60) return 'B2';
    if (complexity < 80) return 'C1';
    return 'C2';
  }
};

module.exports = WritingService;
