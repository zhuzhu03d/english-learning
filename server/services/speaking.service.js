var pool = require('../config/database');

/**
 * SpeakingService - Recording, pronunciation scoring, feedback
 */
var SpeakingService = {

  /**
   * Save a speaking recording
   * @param {number} userId
   * @param {Object} data - { text, audioUrl, durationSec, exerciseType, difficulty }
   * @returns {Object} Saved recording info
   */
  async saveRecording(userId, data) {
    try {
      if (!data.text || !data.audioUrl) {
        return { success: false, error: 'Text and audio URL are required' };
      }
      if (!data.exerciseType) data.exerciseType = 'free_speaking';
      if (!data.difficulty) data.difficulty = 'intermediate';

      var sql = `
        INSERT INTO speaking_recordings (
          user_id, text, audio_url, duration_sec,
          exercise_type, difficulty, language, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'en', NOW())
      `;
      var [result] = await pool.query(sql, [
        userId, data.text, data.audioUrl, data.durationSec || 0,
        data.exerciseType, data.difficulty
      ]);

      // Award base XP for recording
      var xpEarned = 5;
      await pool.query(
        'UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?, daily_xp_earned = COALESCE(daily_xp_earned, 0) + ? WHERE user_id = ?',
        [xpEarned, xpEarned, userId]
      );

      return {
        success: true,
        recordingId: result.insertId,
        xpEarned: xpEarned,
        message: 'Recording saved successfully'
      };

    } catch (err) {
      console.error('Save recording error:', err);
      return { success: false, error: 'Failed to save recording' };
    }
  },

  /**
   * Submit a recording for AI scoring/evaluation
   * @param {number} userId
   * @param {number} recordingId
   * @param {Object} evaluation - { overallScore, pronunciation, fluency, grammar, vocabulary, feedback }
   * @returns {Object} Evaluation result
   */
  async submitForEvaluation(userId, recordingId, evaluation) {
    try {
      // Verify recording belongs to this user
      var [recRows] = await pool.query(
        'SELECT id, text, exercise_type FROM speaking_recordings WHERE id = ? AND user_id = ?',
        [recordingId, userId]
      );
      if (recRows.length === 0) {
        return { success: false, error: 'Recording not found or access denied' };
      }

      var recording = recRows[0];

      // Save evaluation result
      var evalSql = `
        INSERT INTO speaking_evaluations (
          recording_id, user_id, overall_score, pronunciation_score,
          fluency_score, grammar_score, vocabulary_score,
          content_score, feedback, evaluated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `;
      await pool.query(evalSql, [
        recordingId, userId,
        evaluation.overallScore || 0,
        evaluation.pronunciationScore || 0,
        evaluation.fluencyScore || 0,
        evaluation.grammarScore || 0,
        evaluation.vocabularyScore || 0,
        evaluation.contentScore || 0,
        evaluation.feedback || ''
      ]);

      // Award XP based on score
      var scoreXP = Math.floor((evaluation.overallScore || 0) / 10);
      await pool.query(
        'UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?, daily_xp_earned = COALESCE(daily_xp_earned, 0) + ? WHERE user_id = ?',
        [scoreXP, scoreXP, userId]
      );

      return {
        success: true,
        evaluation: evaluation,
        xpEarned: scoreXP,
        message: 'Evaluation complete! Score: ' + (evaluation.overallScore || 0) + '/100'
      };

    } catch (err) {
      console.error('Submit for evaluation error:', err);
      return { success: false, error: 'Failed to evaluate recording' };
    }
  },

  /**
   * Get user's speaking recordings history
   * @param {number} userId
   * @param {Object} options - { page, limit, exerciseType }
   * @returns {Object} Paginated recordings
   */
  async getRecordings(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 15, 50);
      var offset = (page - 1) * limit;
      var params = [userId];
      var whereClause = 'WHERE sr.user_id = ?';

      if (options.exerciseType) {
        whereClause += ' AND sr.exercise_type = ?';
        params.push(options.exerciseType);
      }

      var countSql = 'SELECT COUNT(*) as total FROM speaking_recordings sr ' + whereClause;
      var [countRows] = await pool.query(countSql, params);
      var total = countRows[0].total;

      var dataSql = `
        SELECT sr.id, sr.text, sr.duration_sec, sr.exercise_type,
               sr.difficulty, sr.created_at,
               se.overall_score, se.pronunciation_score, se.fluency_score,
               se.grammar_score, se.vocabulary_score, se.feedback, se.evaluated_at
        FROM speaking_recordings sr
        LEFT JOIN speaking_evaluations se ON se.recording_id = sr.id
        ${whereClause}
        ORDER BY sr.created_at DESC
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var [rows] = await pool.query(dataSql, params);

      return {
        success: true, recordings: rows,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('Get recordings error:', err);
      return { success: false, error: 'Failed to get recordings' };
    }
  },

  /**
   * Get speaking practice prompts/topics
   * @param {string} difficulty - easy, medium, hard
   * @param {string} type - free_speaking, read_aloud, describe_image, conversation
   * @returns {Array} Practice prompts
   */
  async getPrompts(difficulty, type) {
    try {
      var params = [];
      var whereClauses = ["sp.is_active = 1"];

      if (difficulty && ['easy','medium','hard'].indexOf(difficulty) !== -1) {
        whereClauses.push('sp.difficulty = ?');
        params.push(difficulty);
      }
      if (type) {
        whereClauses.push('sp.prompt_type = ?');
        params.push(type);
      }

      var sql = `
        SELECT sp.id, sp.title, sp.description, sp.prompt_text,
               sp.example_response, sp.hints, sp.duration_target_sec,
               sp.difficulty, sp.prompt_type, sp.topic_category
        FROM speaking_prompts sp
        WHERE ${whereClauses.join(' AND ')}
        ORDER BY RAND()
        LIMIT 10
      `;
      var [rows] = await pool.query(sql, params);

      return { success: true, prompts: rows };
    } catch (err) {
      console.error('Get prompts error:', err);
      return { success: false, error: 'Failed to get prompts' };
    }
  },

  /**
   * Get speaking statistics for a user
   * @param {number} userId
   * @returns {Object} Speaking stats
   */
  async getStats(userId) {
    try {
      var sql = `
        SELECT
          COUNT(DISTINCT sr.id) as total_recordings,
          ROUND(AVG(sr.duration_sec), 1) as avg_duration,
          SUM(sr.duration_sec) as total_recording_time,
          COUNT(DISTINCT DATE(sr.created_at)) as active_days,
          ROUND(AVG(se.overall_score), 1) as avg_overall_score,
          ROUND(AVG(se.pronunciation_score), 1) as avg_pronunciation,
          ROUND(AVG(se.fluency_score), 1) as avg_fluency,
          ROUND(AVG(se.grammar_score), 1) as avg_grammar,
          ROUND(AVG(se.vocabulary_score), 1) as avg_vocabulary,
          (SELECT COUNT(*) FROM speaking_recordings WHERE user_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as recent_count
        FROM speaking_recordings sr
        LEFT JOIN speaking_evaluations se ON se.recording_id = sr.id
        WHERE sr.user_id = ?
      `;
      var [rows] = await pool.query(sql, [userId, userId]);
      return { success: true, stats: rows[0] };
    } catch (err) {
      console.error('Get speaking stats error:', err);
      return { success: false, error: 'Failed to get speaking stats' };
    }
  },

  /**
   * Calculate local pronunciation score (basic algorithm without external API)
   * @param {string} expectedText - The target text
   * @param {string} recognizedText - ASR-recognized text from speech
   * @returns {Object} Pronunciation scores
   */
  analyzePronunciation(expectedText, recognizedText) {
    if (!expectedText || !recognizedText) {
      return { overallScore: 0, details: 'Missing input text' };
    }

    var expectedWords = expectedText.toLowerCase().split(/\s+/).filter(function(w) { return w.length > 0; });
    var recognizedWords = recognizedText.toLowerCase().split(/\s+/).filter(function(w) { return w.length > 0; });

    var totalExpected = expectedWords.length;
    var correctCount = 0;
    var missedWords = [];
    var extraWords = [];

    // Simple word-by-word comparison
    for (var i = 0; i < expectedWords.length; i++) {
      if (i < recognizedWords.length) {
        if (expectedWords[i] === recognizedWords[i]) {
          correctCount++;
        } else {
          missedWords.push({ expected: expectedWords[i], heard: recognizedWords[i] || '' });
        }
      } else {
        missedWords.push({ expected: expectedWords[i], heard: '(not spoken)' });
      }
    }

    // Extra words at end
    for (var j = expectedWords.length; j < recognizedWords.length; j++) {
      extraWords.push(recognizedWords[j]);
    }

    var accuracy = totalExpected > 0 ? Math.round((correctCount / totalExpected) * 100) : 0;
    var completeness = totalExpected > 0 ? Math.round((recognizedWords.length / totalExpected) * 100) : 0;

    // Fluency estimate based on extra words ratio
    var fluencyPenalty = extraWords.length > 0 ? Math.min(extraWords.length * 5, 30) : 0;
    var fluency = Math.max(0, 100 - fluencyPenalty);

    var overallScore = Math.round((accuracy * 0.4) + (completeness * 0.3) + (fluency * 0.3));

    return {
      overallScore: overallScore,
      accuracy: accuracy,
      completeness: completeness,
      fluency: fluency,
      correctWords: correctCount,
      totalWords: totalExpected,
      missedWords: missedWords.slice(0, 10),
      extraWords: extraWords.slice(0, 5),
      details: 'Local analysis only - use external API for accurate scoring'
    };
  }
};

module.exports = SpeakingService;
