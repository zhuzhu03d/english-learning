var pool = require('../config/database');

/**
 * SRSService - SM-2 Spaced Repetition System algorithm service
 * Manages review scheduling for vocabulary learning
 */
var SRSService = {

  // SM-2 Algorithm parameters
  DEFAULT_EASINESS: 2.5,
  MIN_EASINESS: 1.3,

  /**
   * Calculate next review parameters using SM-2 algorithm
   * @param {number} quality - Response quality (0-5): 0=complete blackout, 5=perfect recall
   * @param {Object} currentParams - Current SRS state { interval, repetition, easinessFactor, nextReviewDate }
   * @returns {Object} New SRS parameters
   */
  calculateNextReview(quality, currentParams) {
    var params = currentParams || {
      interval: 0,
      repetition: 0,
      easinessFactor: this.DEFAULT_EASINESS,
      nextReviewDate: new Date()
    };

    quality = Math.max(0, Math.min(5, quality));

    // Update easiness factor (EF')
    var newEF = params.easinessFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    newEF = Math.max(this.MIN_EASINESS, newEF);

    var newRepetition;
    var newInterval;

    if (quality < 3) {
      // Reset on failure
      newRepetition = 0;
      newInterval = 1;
    } else {
      switch (params.repetition) {
        case 0:
          newRepetition = 1;
          newInterval = 1;
          break;
        case 1:
          newRepetition = 2;
          newInterval = 6;
          break;
        default:
          newRepetition = params.repetition + 1;
          newInterval = Math.round(params.interval * newEF);
          break;
      }
    }

    // Calculate next review date
    var nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + newInterval);

    return {
      interval: newInterval,
      repetition: newRepetition,
      easinessFactor: Math.round(newEF * 100) / 100,
      nextReviewDate: nextDate.toISOString().slice(0, 19).replace('T', ' '),
      quality: quality,
      previousInterval: params.interval
    };
  },

  /**
   * Submit a vocabulary review result and update SRS schedule
   * @param {number} userId
   * @param {number} wordId
   * @param {number} quality - Response quality (0-5)
   * @param {number} timeSpentSec - Time spent reviewing this word
   * @returns {Object} Updated SRS state
   */
  async submitReview(userId, wordId, quality, timeSpentSec) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Get current SRS state for this word
      var srsSql = `
        SELECT srs.id, srs.\`interval\`, srs.repetition, srs.easiness_factor,
               srs.next_review_date, srs.total_reviews, srs.correct_reviews
        FROM srs_schedule srs
        WHERE srs.user_id = ? AND srs.word_id = ?
      `;
      var [srsRows] = await conn.query(srsSql, [userId, wordId]);

      var currentState = srsRows.length > 0 ? srsRows[0] : null;

      // Calculate new parameters
      var newState = this.calculateNextReview(quality, currentState);

      // Update or insert SRS record
      if (currentState) {
        await conn.query(`
          UPDATE srs_schedule SET
            \`interval\` = ?, repetition = ?, easiness_factor = ?,
            next_review_date = ?, last_reviewed_at = NOW(),
            total_reviews = total_reviews + 1,
            correct_reviews = correct_reviews + ?,
            last_quality = ?, updated_at = NOW()
          WHERE id = ?
        `, [
          newState.interval, newState.repetition, newState.easinessFactor,
          newState.nextReviewDate,
          quality >= 3 ? 1 : 0,
          quality,
          currentState.id
        ]);
      } else {
        await conn.query(`
          INSERT INTO srs_schedule (
            user_id, word_id, \`interval\`, repetition, easiness_factor,
            next_review_date, last_reviewed_at, total_reviews,
            correct_reviews, last_quality, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, NOW(), 1, ?, ?, NOW())
        `, [
          userId, wordId,
          newState.interval, newState.repetition, newState.easinessFactor,
          newState.nextReviewDate,
          quality >= 3 ? 1 : 0,
          quality
        ]);
      }

      // Log the review
      await conn.query(`
        INSERT INTO review_logs (
          user_id, word_id, quality, interval_before, time_spent, created_at
        ) VALUES (?, ?, ?, ?, ?, NOW())
      `, [userId, wordId, quality, currentState ? currentState.interval : 0, timeSpentSec || 0]);

      // Update mastery level in vocabulary list
      var masteryLevel = this._calculateMasteryLevel(newState.repetition, newState.easinessFactor);
      await conn.query(`
        UPDATE user_vocabulary_list SET
          mastery_level = ?, review_count = review_count + 1,
          last_reviewed_at = NOW(), next_review_date = ?
        WHERE user_id = ? AND word_id = ?
      `, [masteryLevel, newState.nextReviewDate, userId, wordId]);

      // Award XP based on quality
      var xpEarned = quality >= 4 ? 5 : (quality >= 3 ? 3 : 1);
      await conn.query(
        'UPDATE user_profiles SET xp = COALESCE(xp, 0) + ? WHERE user_id = ?',
        [xpEarned, userId]
      );

      await conn.commit();

      return {
        success: true,
        srsState: newState,
        masteryLevel: masteryLevel,
        xpEarned: xpEarned,
        message: quality >= 3 ? 'Correct! Next review in ' + newState.interval + ' days.' : 'Needs more practice.'
      };

    } catch (err) {
      console.error('Submit review error:', err);
      return { success: false, error: 'Failed to submit review' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Get words due for review today
   * @param {number} userId
   * @param {number} limit - Max number of words to return
   * @returns {Array} Words due for review
   */
  async getDueWords(userId, limit) {
    try {
      limit = Math.min(limit || 20, 100);

      var sql = `
        SELECT srs.word_id, v.word, v.phonetic, v.part_of_speech,
               v.definition, v.translation, v.example_sentence,
               v.example_translation, v.level, v.category,
               srs.\`interval\`, srs.repetition, srs.easiness_factor,
               srs.last_reviewed_at, srs.total_reviews, srs.correct_reviews,
               ul.mastery_level
        FROM srs_schedule srs
        JOIN vocabulary v ON v.id = srs.word_id
        LEFT JOIN user_vocabulary_list ul ON ul.word_id = srs.word_id AND ul.user_id = srs.user_id
        WHERE srs.user_id = ?
          AND srs.next_review_date <= NOW()
        ORDER BY srs.next_review_date ASC, srs.easiness_factor ASC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, [userId, limit]);

      // Also include words never reviewed (new words)
      if (rows.length < limit) {
        var remaining = limit - rows.length;
        var newWordsSql = `
          SELECT v.id as word_id, v.word, v.phonetic, v.part_of_speech,
                 v.definition, v.translation, v.example_sentence,
                 v.example_translation, v.level, v.category,
                  0 as \`interval\`, 0 as repetition, 2.5 as easiness_factor,
                 NULL as last_reviewed_at, 0 as total_reviews, 0 as correct_reviews,
                 ul.mastery_level
          FROM user_vocabulary_list ul
          JOIN vocabulary v ON v.id = ul.word_id
          LEFT JOIN srs_schedule srs ON srs.user_id = ul.user_id AND srs.word_id = ul.word_id
          WHERE ul.user_id = ? AND srs.id IS NULL
          ORDER BY ul.added_at ASC
          LIMIT ?
        `;
        var [newRows] = await pool.query(newWordsSql, [userId, remaining]);
        rows = rows.concat(newRows);
      }

      return {
        success: true,
        dueWords: rows,
        totalCount: rows.length,
        message: rows.length + ' words due for review'
      };

    } catch (err) {
      console.error('Get due words error:', err);
      return { success: false, error: 'Failed to get due words' };
    }
  },

  /**
   * Get SRS statistics for a user
   * @param {number} userId
   * @returns {Object} SRS statistics
   */
  async getStats(userId) {
    try {
      var sql = `
        SELECT
          COUNT(*) as total_words_in_srs,
          SUM(CASE WHEN next_review_date <= NOW() THEN 1 ELSE 0 END) as due_today,
          SUM(CASE WHEN next_review_date <= DATE_ADD(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) as due_this_week,
          ROUND(AVG(easiness_factor), 2) as avg_easiness,
          ROUND(AVG(\`interval\`), 1) as avg_interval,
          SUM(total_reviews) as total_reviews,
          SUM(correct_reviews) as total_correct,
          ROUND(SUM(correct_reviews) / NULLIF(SUM(total_reviews), 0) * 100, 1) as overall_accuracy,
          MAX(repetition) as max_repetition,
          (SELECT COUNT(*) FROM srs_schedule WHERE user_id = ? AND repetition >= 5) as mastered_words
        FROM srs_schedule WHERE user_id = ?
      `;
      var [rows] = await pool.query(sql, [userId, userId]);

      // Distribution by interval buckets
      var distSql = `
        SELECT
          CASE
            WHEN \`interval\` = 0 THEN 'New'
            WHEN \`interval\` BETWEEN 1 AND 6 THEN '1-6 days'
            WHEN \`interval\` BETWEEN 7 AND 30 THEN '1-4 weeks'
            WHEN \`interval\` BETWEEN 31 AND 90 THEN '1-3 months'
            ELSE '3+ months'
          END as bucket,
          COUNT(*) as count
        FROM srs_schedule WHERE user_id = ?
        GROUP BY bucket ORDER BY MIN(\`interval\`)
      `;
      var [distRows] = await pool.query(distSql, [userId]);

      return {
        success: true,
        overview: rows[0],
        distribution: distRows
      };

    } catch (err) {
      console.error('Get SRS stats error:', err);
      return { success: false, error: 'Failed to get SRS stats' };
    }
  },

  /**
   * Reset SRS progress for a word (start over)
   * @param {number} userId
   * @param {number} wordId
   * @returns {Object} Result
   */
  async resetWordProgress(userId, wordId) {
    try {
      await pool.query(`
        UPDATE srs_schedule SET
          \`interval\` = 0, repetition = 0, easiness_factor = ?,
          next_review_date = NOW(), total_reviews = 0,
          correct_reviews = 0, last_quality = NULL, updated_at = NOW()
        WHERE user_id = ? AND word_id = ?
      `, [this.DEFAULT_EASINESS, userId, wordId]);

      await pool.query(
        'UPDATE user_vocabulary_list SET mastery_level = 1, review_count = 0 WHERE user_id = ? AND word_id = ?',
        [userId, wordId]
      );

      return { success: true, message: 'Word progress reset' };
    } catch (err) {
      console.error('Reset word progress error:', err);
      return { success: false, error: 'Failed to reset progress' };
    }
  },

  /**
   * Calculate mastery level from SRS repetition count and EF
   * @private
   */
  _calculateMasteryLevel: function(repetition, easinessFactor) {
    if (repetition >= 8 && easinessFactor >= 2.5) return 5;
    if (repetition >= 5) return 4;
    if (repetition >= 3) return 3;
    if (repetition >= 1) return 2;
    return 1;
  }
};

module.exports = SRSService;
