var pool = require('../config/database');

/**
 * AIService - AI integration: chat, correction, question generation, grammar check
 */
var AIService = {

  /**
   * Save an AI chat conversation message
   * @param {number} userId
   * @param {string} role - user or assistant
   * @param {string} content
   * @param {Object} metadata
   * @returns {Object} Saved message
   */
  async saveChatMessage(userId, role, content, metadata) {
    try {
      if (!content || content.trim().length === 0) {
        return { success: false, error: 'Message cannot be empty' };
      }
      if (content.length > 10000) {
        return { success: false, error: 'Message too long (max 10000 chars)' };
      }

      var sql = `
        INSERT INTO ai_conversations (
          user_id, role, content, session_id,
          model_used, token_count, metadata, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
      `;
      var [result] = await pool.query(sql, [
        userId, role, content.trim(),
        metadata.sessionId || null,
        metadata.model || 'gpt-3.5-turbo',
        metadata.tokenCount || null,
        metadata.extra ? JSON.stringify(metadata.extra) : null
      ]);

      // Track conversation count for rate limiting
      await pool.query(
        'UPDATE user_profiles SET daily_ai_queries = COALESCE(daily_ai_queries, 0) + 1 WHERE user_id = ?',
        [userId]
      );

      return {
        success: true,
        messageId: result.insertId,
        message: 'Message saved'
      };

    } catch (err) {
      console.error('Save chat message error:', err);
      return { success: false, error: 'Failed to save message' };
    }
  },

  /**
   * Get conversation history for a user
   * @param {number} userId
   * @param {string} sessionId - Optional specific session
   * @param {number} limit
   * @returns {Array} Messages
   */
  async getConversationHistory(userId, sessionId, limit) {
    try {
      limit = Math.min(limit || 50, 200);
      var params = [userId];
      var whereClause = 'WHERE ac.user_id = ?';

      if (sessionId) {
        whereClause += ' AND ac.session_id = ?';
        params.push(sessionId);
      }

      var sql = `
        SELECT ac.id, ac.role, ac.content, ac.session_id,
               ac.model_used, ac.token_count, ac.created_at
        FROM ai_conversations ac
        ${whereClause}
        ORDER BY ac.created_at DESC
        LIMIT ?
      `;
      params.push(limit);
      var [rows] = await pool.query(sql, params);

      return { success: true, messages: rows.reverse() };
    } catch (err) {
      console.error('Get conversation history error:', err);
      return { success: false, error: 'Failed to get history' };
    }
  },

  /**
   * Save AI writing correction/feedback
   * @param {number} userId
   * @param {number} essayId
   * @param {Object} corrections - Array of correction objects
   * @returns {Object} Result
   */
  async saveWritingCorrection(userId, essayId, corrections) {
    try {
      if (!Array.isArray(corrections) || corrections.length === 0) {
        return { success: false, error: 'No corrections provided' };
      }

      var totalCorrections = 0;
      for (var i = 0; i < corrections.length; i++) {
        var c = corrections[i];

        var sql = `
          INSERT INTO ai_corrections (
            user_id, essay_id, original_text, corrected_text,
            error_type, explanation, severity, position_start,
            position_end, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `;
        await pool.query(sql, [
          userId, essayId,
          c.originalText || '',
          c.correctedText || '',
          c.errorType || 'grammar',
          c.explanation || '',
          c.severity || 'medium',
          c.positionStart || null,
          c.positionEnd || null
        ]);
        totalCorrections++;
      }

      return {
        success: true,
        totalCorrections: totalCorrections,
        message: totalCorrections + ' corrections saved'
      };

    } catch (err) {
      console.error('Save writing correction error:', err);
      return { success: false, error: 'Failed to save corrections' };
    }
  },

  /**
   * Get corrections for a specific essay
   * @param {number} userId
   * @param {number} essayId
   * @returns {Array} Corrections
   */
  async getEssayCorrections(userId, essayId) {
    try {
      var sql = `
        SELECT id, original_text, corrected_text, error_type,
               explanation, severity, position_start, position_end, created_at
        FROM ai_corrections
        WHERE user_id = ? AND essay_id = ?
        ORDER BY position_start ASC
      `;
      var [rows] = await pool.query(sql, [userId, essayId]);
      return { success: true, corrections: rows };
    } catch (err) {
      console.error('Get essay corrections error:', err);
      return { success: false, error: 'Failed to get corrections' };
    }
  },

  /**
   * Save AI-generated practice questions
   * @param {number} userId
   * @param {string} topic
   * @param {string} difficulty
   * @param {Array} questions
   * @returns {Object} Result with saved question IDs
   */
  async saveGeneratedQuestions(userId, topic, difficulty, questions) {
    try {
      if (!Array.isArray(questions) || questions.length === 0) {
        return { success: false, error: 'No questions provided' };
      }

      var savedIds = [];
      for (var i = 0; i < questions.length; i++) {
        var q = questions[i];

        var sql = `
          INSERT INTO ai_generated_questions (
            user_id, topic, difficulty, question_type,
            question_text, options, correct_answer,
            explanation, hints, created_by, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ai', NOW())
        `;
        var [result] = await pool.query(sql, [
          userId, topic || 'general', difficulty || 'medium',
          q.questionType || 'multiple_choice',
          q.questionText || '',
          q.options ? JSON.stringify(q.options) : null,
          q.correctAnswer || '',
          q.explanation || '',
          q.hints ? JSON.stringify(q.hints) : null
        ]);
        savedIds.push(result.insertId);
      }

      return {
        success: true,
        questionCount: savedIds.length,
        questionIds: savedIds,
        message: savedIds.length + ' questions generated and saved'
      };

    } catch (err) {
      console.error('Save generated questions error:', err);
      return { success: false, error: 'Failed to save questions' };
    }
  },

  /**
   * Save a grammar check result
   * @param {number} userId
   * @param {string} text - Original text that was checked
   * @param {Array} issues - Grammar issues found
   * @returns {Object} Result
   */
  async saveGrammarCheck(userId, text, issues) {
    try {
      var checkSql = `
        INSERT INTO grammar_checks (
          user_id, text, issue_count, created_at
        ) VALUES (?, ?, ?, NOW())
      `;
      var [checkResult] = await pool.query(checkSql, [userId, text, issues.length]);

      var checkId = checkResult.insertId;

      for (var j = 0; j < issues.length; j++) {
        var issue = issues[j];
        var issueSql = `
          INSERT INTO grammar_check_issues (
            check_id, issue_type, description, suggestion,
            rule_name, confidence, offset_start, offset_end, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `;
        await pool.query(issueSql, [
          checkId,
          issue.issueType || 'grammar',
          issue.description || '',
          issue.suggestion || '',
          issue.ruleName || '',
          issue.confidence || 0.8,
          issue.offsetStart || null,
          issue.offsetEnd || null
        ]);
      }

      return {
        success: true,
        checkId: checkId,
        issueCount: issues.length,
        message: 'Grammar check completed'
      };

    } catch (err) {
      console.error('Save grammar check error:', err);
      return { success: false, error: 'Failed to save grammar check' };
    }
  },

  /**
   * Get user's AI usage statistics
   * @param {number} userId
   * @returns {Object} Usage stats
   */
  async getUsageStats(userId) {
    try {
      var sql = `
        SELECT
          COUNT(*) as total_queries,
          SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as today_queries,
          SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) as week_queries,
          SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END) as user_messages,
          SUM(CASE WHEN role = 'assistant' THEN 1 ELSE 0 END) as assistant_responses,
          COALESCE(SUM(token_count), 0) as total_tokens,
          COUNT(DISTINCT session_id) as unique_sessions,
          MAX(created_at) as last_query_at
        FROM ai_conversations WHERE user_id = ?
      `;
      var [rows] = await pool.query(sql, [userId]);
      return { success: true, stats: rows[0] };
    } catch (err) {
      console.error('Get AI usage stats error:', err);
      return { success: false, error: 'Failed to get usage stats' };
    }
  },

  /**
   * Check if user has exceeded AI query limits
   * @param {number} userId
   * @param {number} dailyLimit
   * @returns {Object} Limit status
   */
  async checkRateLimit(userId, dailyLimit) {
    try {
      var sql = `
        SELECT COUNT(*) as today_count
        FROM ai_conversations
        WHERE user_id = ? AND DATE(created_at) = CURDATE()
      `;
      var [rows] = await pool.query(sql, [userId]);
      var count = parseInt(rows[0].today_count);

      return {
        success: true,
        used: count,
        limit: dailyLimit || 50,
        remaining: Math.max(0, (dailyLimit || 50) - count),
        isLimited: count >= (dailyLimit || 50)
      };

    } catch (err) {
      console.error('Check AI rate limit error:', err);
      return { success: false, error: 'Failed to check rate limit', isLimited: true };
    }
  }
};

module.exports = AIService;
