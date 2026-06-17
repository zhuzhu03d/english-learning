var pool = require('../config/database');

/**
 * VocabularyService - Manages vocabulary words, word lists, and user word progress
 */
var VocabularyService = {

  /**
   * Get paginated list of vocabulary words by difficulty level
   * @param {string} level - Difficulty level: beginner, intermediate, advanced
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Object} Paginated word list with metadata
   */
  async getWordsByLevel(level, page, limit) {
    try {
      var offset = (page - 1) * limit;
      var validLevels = ['beginner', 'intermediate', 'advanced', 'all'];

      if (validLevels.indexOf(level) === -1) {
        level = 'all';
      }

      var whereClause = level !== 'all' ? 'WHERE w.difficulty_level = ?' : '';
      var params = level !== 'all' ? [level] : [];

      // Get total count for pagination
      var countSql = 'SELECT COUNT(*) as total FROM words w ' + whereClause;
      var [countRows] = await pool.query(countSql, params);
      var total = countRows[0].total;

      // Get paginated words
      var sql = `
        SELECT w.id, w.word, w.phonetic, w.part_of_speech,
               w.definition, w.translation, w.example_sentence,
               w.example_translation, w.difficulty_level, w.frequency,
               w.category_id, c.name as category_name,
               w.image_url, w.audio_url,
               w.word_family, w.synonyms, w.antonyms,
               w.collocations, w.etymology, w.tags,
               w.created_at, w.updated_at
        FROM words w
        LEFT JOIN word_categories c ON w.category_id = c.id
        ${whereClause}
        ORDER BY w.frequency DESC, w.word ASC
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var [rows] = await pool.query(sql, params);

      return {
        success: true,
        data: rows,
        pagination: {
          page: page,
          limit: limit,
          total: total,
          totalPages: Math.ceil(total / limit)
        }
      };

    } catch (err) {
      console.error('Get words by level error:', err);
      return { success: false, error: 'Failed to fetch words' };
    }
  },

  /**
   * Search vocabulary by query string with optional level filter
   * @param {string} query - Search term
   * @param {string} [level] - Optional level filter
   * @returns {Array} Matching words
   */
  async searchWords(query, level) {
    try {
      if (!query || query.trim().length === 0) {
        return { success: false, error: 'Search query is required' };
      }

      var searchTerm = '%' + query.trim() + '%';
      var params = [searchTerm, searchTerm, searchTerm, searchTerm];
      var whereSql = '';

      if (level && ['beginner', 'intermediate', 'advanced'].indexOf(level) !== -1) {
        whereSql += ' AND w.difficulty_level = ?';
        params.push(level);
      }

      var sql = `
        SELECT w.id, w.word, w.phonetic, w.part_of_speech,
               w.definition, w.translation, w.difficulty_level,
               w.category_id, c.name as category_name,
               w.example_sentence, w.frequency
        FROM words w
        LEFT JOIN word_categories c ON w.category_id = c.id
        WHERE (w.word LIKE ?
           OR w.definition LIKE ?
           OR w.translation LIKE ?
           OR w.example_sentence LIKE ?)
           ${whereSql}
        ORDER BY
          CASE WHEN w.word LIKE ? THEN 0 ELSE 1 END,
          w.frequency DESC
        LIMIT 50
      `;
      // Add exact match parameter for ordering
      params.push(query.trim() + '%');
      var [rows] = await pool.query(sql, params);

      return {
        success: true,
        data: rows,
        query: query,
        count: rows.length
      };

    } catch (err) {
      console.error('Search words error:', err);
      return { success: false, error: 'Search failed' };
    }
  },

  /**
   * Get detailed information about a specific word
   * @param {number} wordId
   * @returns {Object} Complete word details
   */
  async getWordDetail(wordId) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Get main word info
      var sql = `
        SELECT w.*,
               c.name as category_name
        FROM words w
        LEFT JOIN word_categories c ON w.category_id = c.id
        WHERE w.id = ?
      `;
      var [rows] = await conn.query(sql, [wordId]);

      if (rows.length === 0) {
        return { success: false, error: 'Word not found' };
      }

      var word = rows[0];

      // Parse JSON fields if they are strings
      if (typeof word.synonyms === 'string') {
        try { word.synonyms = JSON.parse(word.synonyms); } catch(e) { word.synonyms = []; }
      }
      if (typeof word.antonyms === 'string') {
        try { word.antonyms = JSON.parse(word.antonyms); } catch(e) { word.antonyms = []; }
      }
      if (typeof word.collocations === 'string') {
        try { word.collocations = JSON.parse(word.collocations); } catch(e) { word.collocations = []; }
      }
      if (typeof word.word_family === 'string') {
        try { word.word_family = JSON.parse(word.word_family); } catch(e) { word.word_family = []; }
      }
      if (typeof word.tags === 'string') {
        try { word.tags = JSON.parse(word.tags); } catch(e) { word.tags = []; }
      }

      // Get example sentences for this word
      var examplesSql = `
        SELECT id, sentence, translation, source, difficulty
        FROM word_examples
        WHERE word_id = ?
        ORDER BY id ASC
        LIMIT 10
      `;
      var [examplesRows] = await conn.query(examplesSql, [wordId]);
      word.examples = examplesRows;

      // Get related words (same category, similar difficulty)
      var relatedSql = `
        SELECT id, word, part_of_speech, definition, translation
        FROM words
        WHERE category_id = ?
          AND id != ?
          AND difficulty_level = ?
        ORDER BY RAND()
        LIMIT 5
      `;
      var [relatedRows] = await conn.query(relatedSql, [
        word.category_id || 1, wordId, word.difficulty_level
      ]);
      word.related_words = relatedRows;

      return { success: true, data: word };

    } catch (err) {
      console.error('Get word detail error:', err);
      return { success: false, error: 'Failed to get word detail' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Get random words for quizzes or daily practice
   * @param {string} level - Difficulty level filter
   * @param {number} count - Number of random words to return
   * @returns {Array} Random word objects
   */
  async getRandomWords(level, count) {
    try {
      if (!count || count < 1) count = 10;
      if (count > 50) count = 50; // Safety limit

      var validLevels = ['beginner', 'intermediate', 'advanced'];
      var whereClause = '';
      var params = [];

      if (level && validLevels.indexOf(level) !== -1) {
        whereClause = 'WHERE difficulty_level = ?';
        params.push(level);
      }

      var sql = `
        SELECT id, word, phonetic, part_of_speech,
               definition, translation, example_sentence,
               example_translation, difficulty_level, image_url
        FROM words
        ${whereClause}
        ORDER BY RAND()
        LIMIT ?
      `;
      params.push(count);
      var [rows] = await pool.query(sql, params);

      return {
        success: true,
        data: rows,
        count: rows.length
      };

    } catch (err) {
      console.error('Get random words error:', err);
      return { success: false, error: 'Failed to get random words' };
    }
  },

  /**
   * Count total words by difficulty level
   * @param {string} [level] - Optional level filter
   * @returns {Object} Word counts
   */
  async getWordCount(level) {
    try {
      if (level && ['beginner', 'intermediate', 'advanced'].indexOf(level) !== -1) {
        var sql = `SELECT COUNT(*) as count FROM words WHERE difficulty_level = ?`;
        var [rows] = await pool.query(sql, [level]);
        return { success: true, count: rows[0].count, level: level };
      }

      // Return breakdown by all levels
      var sql = `
        SELECT
          difficulty_level,
          COUNT(*) as count
        FROM words
        GROUP BY difficulty_level
        ORDER BY FIELD(difficulty_level, 'beginner', 'intermediate', 'advanced')
      `;
      var [rows] = await pool.query(sql);

      var result = { total: 0, byLevel: {} };
      for (var i = 0; i < rows.length; i++) {
        result.byLevel[rows[i].difficulty_level] = parseInt(rows[i].count);
        result.total += parseInt(rows[i].count);
      }

      return { success: true, data: result };

    } catch (err) {
      console.error('Get word count error:', err);
      return { success: false, error: 'Failed to get word count' };
    }
  },

  /**
   * Get all available word categories
   * @returns {Array} Category list with word counts
   */
  async getCategories() {
    try {
      var sql = `
        SELECT c.id, c.name, c.description, c.icon, c.color,
               COUNT(w.id) as word_count
        FROM word_categories c
        LEFT JOIN words w ON c.id = w.category_id
        GROUP BY c.id, c.name, c.description, c.icon, c.color
        ORDER BY c.name ASC
      `;
      var [rows] = await pool.query(sql);

      return { success: true, data: rows };

    } catch (err) {
      console.error('Get categories error:', err);
      return { success: false, error: 'Failed to get categories' };
    }
  },

  /**
   * Get paginated words from a specific category
   * @param {number|string} categoryId - Category ID or name
   * @param {number} page
   * @param {number} limit
   * @returns {Object} Paginated results
   */
  async getWordsByCategory(category, page, limit) {
    try {
      var offset = (page - 1) * limit;
      var whereClause = '';
      var params = [];

      // Check if category is numeric ID or name
      if (!isNaN(parseInt(category))) {
        whereClause = 'WHERE w.category_id = ?';
        params.push(parseInt(category));
      } else {
        whereClause = 'WHERE c.name = ?';
        params.push(category);
      }

      // Total count
      var countSql = `
        SELECT COUNT(*) as total
        FROM words w
        LEFT JOIN word_categories c ON w.category_id = c.id
        ${whereClause}
      `;
      var [countRows] = await pool.query(countSql, params);
      var total = countRows[0].total;

      // Paginated results
      var sql = `
        SELECT w.id, w.word, w.phonetic, w.part_of_speech,
               w.definition, w.translation, w.example_sentence,
               w.difficulty_level, w.frequency, w.image_url,
               c.name as category_name
        FROM words w
        LEFT JOIN word_categories c ON w.category_id = c.id
        ${whereClause}
        ORDER BY w.frequency DESC, w.word ASC
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var [rows] = await pool.query(sql, params);

      return {
        success: true,
        data: rows,
        pagination: {
          page: page,
          limit: limit,
          total: total,
          totalPages: Math.ceil(total / limit)
        }
      };

    } catch (err) {
      console.error('Get words by category error:', err);
      return { success: false, error: 'Failed to get words by category' };
    }
  },

  /**
   * Add a word to the user's personal word list
   * @param {number} userId
   * @param {number} wordId - Word ID to add
   * @returns {Object} Result of addition
   */
  async addToUserWordList(userId, wordId) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Verify the word exists
      var wordSql = 'SELECT id, word FROM words WHERE id = ?';
      var [wordRows] = await conn.query(wordSql, [wordId]);

      if (wordRows.length === 0) {
        return { success: false, error: 'Word not found' };
      }

      // Check if already in list
      var checkSql = `
        SELECT id FROM user_word_list
        WHERE user_id = ? AND word_id = ?
      `;
      var [checkRows] = await conn.query(checkSql, [userId, wordId]);

      if (checkRows.length > 0) {
        return { success: false, error: 'Word already in your list' };
      }

      // Add to word list
      var insertSql = `
        INSERT INTO user_word_list (
          user_id, word_id, status, mastery_level,
          times_reviewed, times_correct, added_at, next_review
        ) VALUES (?, ?, 'learning', 0, 0, 0, NOW(), NOW())
      `;
      var [result] = await conn.query(insertSql, [userId, wordId]);

      // Update stats
      var statsSql = `
        UPDATE user_stats
        SET words_learned = COALESCE(words_learned, 0) + 1,
            updated_at = NOW()
        WHERE user_id = ?
      `;
      await conn.query(statsSql, [userId]);

      await conn.commit();

      return {
        success: true,
        message: 'Word added to your list',
        entryId: result.insertId
      };

    } catch (err) {
      console.error('Add to word list error:', err);
      return { success: false, error: 'Failed to add word to list' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Remove a word from the user's personal word list
   * @param {number} userId
   * @param {number} wordId
   * @returns {Object} Result of removal
   */
  async removeFromUserWordList(userId, wordId) {
    try {
      var sql = `
        DELETE FROM user_word_list
        WHERE user_id = ? AND word_id = ?
      `;
      var [result] = await pool.query(sql, [userId, wordId]);

      if (result.affectedRows === 0) {
        return { success: false, error: 'Word not found in your list' };
      }

      // Update stats
      var statsSql = `
        UPDATE user_stats
        SET words_learned = GREATEST(COALESCE(words_learned, 0) - 1, 0),
            updated_at = NOW()
        WHERE user_id = ?
      `;
      await pool.query(statsSql, [userId]);

      return {
        success: true,
        message: 'Word removed from your list'
      };

    } catch (err) {
      console.error('Remove from word list error:', err);
      return { success: false, error: 'Failed to remove word from list' };
    }
  },

  /**
   * Get the user's personal word list with optional filtering
   * @param {number} userId
   * @param {number} page
   * @param {number} limit
   * @param {string} [status] - Filter by status: learning, reviewing, mastered
   * @returns {Object} Paginated word list
   */
  async getUserWordList(userId, page, limit, status) {
    try {
      var offset = (page - 1) * limit;
      var params = [userId];
      var whereClause = 'WHERE uwl.user_id = ?';

      if (status && ['learning', 'reviewing', 'mastered'].indexOf(status) !== -1) {
        whereClause += ' AND uwl.status = ?';
        params.push(status);
      }

      // Total count
      var countSql = `
        SELECT COUNT(*) as total
        FROM user_word_list uwl
        ${whereClause}
      `;
      var [countRows] = await pool.query(countSql, params);
      var total = countRows[0].total;

      // Word list with full word details
      var sql = `
        SELECT uwl.id as entry_id, uwl.status, uwl.mastery_level,
               uwl.times_reviewed, uwl.times_correct, uwl.added_at,
               uwl.last_reviewed, uwl.next_review, uwl.notes,
               w.id as word_id, w.word, w.phonetic, w.part_of_speech,
               w.definition, w.translation, w.example_sentence,
               w.difficulty_level, w.image_url, w.audio_url
        FROM user_word_list uwl
        JOIN words w ON uwl.word_id = w.id
        ${whereClause}
        ORDER BY uwl.added_at DESC
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var [rows] = await pool.query(sql, params);

      return {
        success: true,
        data: rows,
        pagination: {
          page: page,
          limit: limit,
          total: total,
          totalPages: Math.ceil(total / limit)
        },
        filters: { status: status || 'all' }
      };

    } catch (err) {
      console.error('Get user word list error:', err);
      return { success: false, error: 'Failed to get word list' };
    }
  },

  /**
   * Update mastery level for a word in user's list
   * @param {number} userId
   * @param {number} wordId
   * @param {number} masteryLevel - 0-5 scale
   * @returns {Object} Updated entry
   */
  async updateWordMastery(userId, wordId, masteryLevel) {
    try {
      if (masteryLevel < 0 || masteryLevel > 5) {
        return { success: false, error: 'Mastery level must be between 0 and 5' };
      }

      // Determine status based on mastery level
      var newStatus = 'learning';
      if (masteryLevel >= 4) {
        newStatus = 'mastered';
      } else if (masteryLevel >= 2) {
        newStatus = 'reviewing';
      }

      var sql = `
        UPDATE user_word_list
        SET mastery_level = ?,
            status = ?,
            last_reviewed = NOW(),
            times_reviewed = COALESCE(times_reviewed, 0) + 1,
            updated_at = NOW()
        WHERE user_id = ? AND word_id = ?
      `;
      var [result] = await pool.query(sql, [masteryLevel, newStatus, userId, wordId]);

      if (result.affectedRows === 0) {
        return { success: false, error: 'Word not found in your list' };
      }

      // Award XP based on mastery improvement
      var xpAward = masteryLevel >= 3 ? 5 : 2;
      var xpSql = `
        UPDATE user_stats
        SET total_xp = COALESCE(total_xp, 0) + ?,
            updated_at = NOW()
        WHERE user_id = ?
      `;
      await pool.query(xpSql, [xpAward, userId]);

      // Log XP transaction
      var xpLogSql = `
        INSERT INTO xp_transactions (user_id, amount, reason, reference_id, created_at)
        VALUES (?, ?, 'word_mastery', ?, NOW())
      `;
      await pool.query(xpLogSql, [userId, xpAward, wordId]);

      // Get updated entry
      var getSql = `
        SELECT uwl.*, w.word, w.definition, w.translation
        FROM user_word_list uwl
        JOIN words w ON uwl.word_id = w.id
        WHERE uwl.user_id = ? AND uwl.word_id = ?
      `;
      var [updatedRows] = await pool.query(getSql, [userId, wordId]);

      return {
        success: true,
        data: updatedRows[0],
        xpEarned: xpAward,
        message: 'Mastery level updated'
      };

    } catch (err) {
      console.error('Update word mastery error:', err);
      return { success: false, error: 'Failed to update mastery level' };
    }
  },

  /**
   * Get words that are due for review using SRS algorithm
   * @param {number} userId
   * @param {number} count - Maximum number of words to return
   * @returns {Array} Words due for review
   */
  async getWordsForReview(userId, count) {
    try {
      if (!count || count < 1) count = 20;
      if (count > 100) count = 100;

      var sql = `
        SELECT uwl.id as entry_id, uwl.word_id, uwl.mastery_level,
               uwl.times_reviewed, uwl.times_correct, uwl.last_reviewed,
               uwl.next_review, uwl.ease_factor, uwl.interval,
               uwl.repetitions,
               w.word, w.phonetic, w.part_of_speech,
               w.definition, w.translation, w.example_sentence,
               w.example_translation, w.difficulty_level, w.image_url,
               w.audio_url, w.synonyms, w.antonyms
        FROM user_word_list uwl
        JOIN words w ON uwl.word_id = w.id
        WHERE uwl.user_id = ?
          AND (uwl.next_review IS NULL OR uwl.next_review <= NOW())
          AND uwl.status != 'mastered'
        ORDER BY
          CASE WHEN uwl.next_review IS NULL THEN 0 ELSE 1 END,
          uwl.next_review ASC,
          uwl.mastery_level ASC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, [userId, count]);

      return {
        success: true,
        data: rows,
        count: rows.length,
        message: rows.length > 0
          ? rows.length + ' words ready for review'
          : 'No words due for review right now'
      };

    } catch (err) {
      console.error('Get words for review error:', err);
      return { success: false, error: 'Failed to get review words' };
    }
  },

  /**
   * Get comprehensive vocabulary statistics for a user
   * @param {number} userId
   * @returns {Object} Vocabulary statistics
   */
  async getWordStats(userId) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Overall word list stats
      var overallSql = `
        SELECT
          COUNT(*) as total_words,
          SUM(CASE WHEN status = 'learning' THEN 1 ELSE 0 END) as learning_count,
          SUM(CASE WHEN status = 'reviewing' THEN 1 ELSE 0 END) as reviewing_count,
          SUM(CASE WHEN status = 'mastered' THEN 1 ELSE 0 END) as mastered_count,
          AVG(mastery_level) as avg_mastery,
          MAX(mastery_level) as max_mastery,
          SUM(times_reviewed) as total_reviews,
          SUM(times_correct) as total_correct,
          ROUND(AVG(times_correct) / NULLIF(AVG(times_reviewed), 0) * 100, 1) as accuracy_rate
        FROM user_word_list
        WHERE user_id = ?
      `;
      var [overallRows] = await conn.query(overallSql, [userId]);
      var overall = overallRows[0];

      // Stats by difficulty level
      var byLevelSql = `
        SELECT
          w.difficulty_level,
          COUNT(*) as count,
          AVG(uwl.mastery_level) as avg_mastery,
          ROUND(SUM(uwl.times_correct) / NULLIF(SUM(uwl.times_reviewed), 0) * 100, 1) as accuracy
        FROM user_word_list uwl
        JOIN words w ON uwl.word_id = w.id
        WHERE uwl.user_id = ?
        GROUP BY w.difficulty_level
      `;
      var [byLevelRows] = await conn.query(byLevelSql, [userId]);

      // Stats by part of speech
      var byPosSql = `
        SELECT
          w.part_of_speech,
          COUNT(*) as count,
          AVG(uwl.mastery_level) as avg_mastery
        FROM user_word_list uwl
        JOIN words w ON uwl.word_id = w.id
        WHERE uwl.user_id = ?
        GROUP BY w.part_of_speech
        ORDER BY COUNT(*) DESC
        LIMIT 10
      `;
      var [byPosRows] = await conn.query(byPosSql, [userId]);

      // Recent activity (words added in last 7 days)
      var recentSql = `
        SELECT DATE(added_at) as date, COUNT(*) as count
        FROM user_word_list
        WHERE user_id = ?
          AND added_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        GROUP BY DATE(added_at)
        ORDER BY date ASC
      `;
      var [recentRows] = await conn.query(recentSql, [userId]);

      // Streak info
      var streakSql = `
        SELECT
          COUNT(DISTINCT DATE(added_at)) as active_days_7,
          COUNT(DISTINCT DATE(added_at)) as active_days_30
        FROM user_word_list
        WHERE user_id = ?
          AND added_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      `;
      var [streakRows] = await conn.query(streakSql, [userId]);

      // Words needing review
      var dueSql = `
        SELECT COUNT(*) as due_count
        FROM user_word_list
        WHERE user_id = ?
          AND (next_review IS NULL OR next_review <= NOW())
          AND status != 'mastered'
      `;
      var [dueRows] = await conn.query(dueSql, [userId]);

      return {
        success: true,
        data: {
          overview: overall,
          byLevel: byLevelRows,
          byPartOfSpeech: byPosRows,
          recentActivity: recentRows,
          streak: streakRows[0],
          dueForReview: dueRows[0].due_count
        }
      };

    } catch (err) {
      console.error('Get word stats error:', err);
      return { success: false, error: 'Failed to get word statistics' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Batch import multiple words into user's word list
   * @param {number} userId
   * @param {Array} words - Array of word IDs or word strings
   * @returns {Object} Import result summary
   */
  async batchImportWords(userId, words) {
    var conn;
    try {
      conn = await pool.getConnection();
      await conn.beginTransaction();

      if (!words || !Array.isArray(words) || words.length === 0) {
        return { success: false, error: 'No words provided for import' };
      }

      if (words.length > 100) {
        return { success: false, error: 'Maximum 100 words per batch import' };
      }

      var imported = 0;
      var skipped = 0;
      var errors = [];

      for (var i = 0; i < words.length; i++) {
        var wordItem = words[i];
        var wordId = null;

        // Support both numeric IDs and word strings
        if (typeof wordItem === 'number') {
          wordId = wordItem;
        } else if (typeof wordItem === 'string') {
          // Look up word by string
          var lookupSql = 'SELECT id FROM words WHERE word = ? LIMIT 1';
          var [lookupRows] = await conn.query(lookupSql, [wordItem]);
          if (lookupRows.length > 0) {
            wordId = lookupRows[0].id;
          } else {
            skipped++;
            errors.push({ word: wordItem, reason: 'Word not found in database' });
            continue;
          }
        } else if (typeof wordItem === 'object' && wordItem.id) {
          wordId = wordItem.id;
        } else {
          skipped++;
          continue;
        }

        // Check if already exists
        var checkSql = `
          SELECT id FROM user_word_list
          WHERE user_id = ? AND word_id = ?
        `;
        var [checkRows] = await conn.query(checkSql, [userId, wordId]);

        if (checkRows.length > 0) {
          skipped++;
          continue;
        }

        // Insert into word list
        var insertSql = `
          INSERT INTO user_word_list (
            user_id, word_id, status, mastery_level,
            times_reviewed, times_correct, added_at, next_review
          ) VALUES (?, ?, 'learning', 0, 0, 0, NOW(), NOW())
        `;
        await conn.query(insertSql, [userId, wordId]);
        imported++;
      }

      // Update total stats
      if (imported > 0) {
        var statsSql = `
          UPDATE user_stats
          SET words_learned = COALESCE(words_learned, 0) + ?,
              updated_at = NOW()
          WHERE user_id = ?
        `;
        await conn.query(statsSql, [imported, userId]);
      }

      await conn.commit();

      return {
        success: true,
        imported: imported,
        skipped: skipped,
        errors: errors,
        message: 'Imported ' + imported + ' words (' + skipped + ' skipped)'
      };

    } catch (err) {
      if (conn) await conn.rollback();
      console.error('Batch import words error:', err);
      return { success: false, error: 'Batch import failed' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Add notes to a word in user's list
   * @param {number} userId
   * @param {number} wordId
   * @param {string} notes
   * @returns {Object} Result
   */
  async addWordNotes(userId, wordId, notes) {
    try {
      var sql = `
        UPDATE user_word_list
        SET notes = ?, updated_at = NOW()
        WHERE user_id = ? AND word_id = ?
      `;
      var [result] = await pool.query(sql, [notes, userId, wordId]);

      if (result.affectedRows === 0) {
        return { success: false, error: 'Word not found in your list' };
      }

      return { success: true, message: 'Notes saved' };

    } catch (err) {
      console.error('Add word notes error:', err);
      return { success: false, error: 'Failed to save notes' };
    }
  },

  /**
   * Get words that the user has marked as difficult
   * @param {number} userId
   * @param {number} limit
   * @returns {Array} Difficult words sorted by low accuracy
   */
  async getDifficultWords(userId, limit) {
    try {
      var sql = `
        SELECT uwl.entry_id, uwl.word_id, uwl.mastery_level,
               uwl.times_reviewed, uwl.times_correct,
               ROUND(
                 CASE WHEN uwl.times_reviewed > 0
                   THEN (uwl.times_correct / uwl.times_reviewed) * 100
                   ELSE 0
                 END, 1
               ) as accuracy_rate,
               w.word, w.phonetic, w.part_of_speech,
               w.definition, w.translation, w.difficulty_level
        FROM user_word_list uwl
        JOIN words w ON uwl.word_id = w.id
        WHERE uwl.user_id = ?
          AND uwl.times_reviewed >= 3
        ORDER BY
          CASE WHEN uwl.times_reviewed > 0
            THEN (uwl.times_correct / uwl.times_reviewed)
            ELSE 0
          END ASC,
          uwl.times_reviewed DESC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, [userId, limit || 20]);

      return { success: true, data: rows };

    } catch (err) {
      console.error('Get difficult words error:', err);
      return { success: false, error: 'Failed to get difficult words' };
    }
  },

  /**
   * Get today's new words (words added today)
   * @param {number} userId
   * @returns {Array} Today's new words
   */
  async getTodaysNewWords(userId) {
    try {
      var sql = `
        SELECT uwl.id as entry_id, uwl.word_id, uwl.added_at,
               w.word, w.phonetic, w.part_of_speech,
               w.definition, w.translation, w.example_sentence,
               w.difficulty_level, w.image_url
        FROM user_word_list uwl
        JOIN words w ON uwl.word_id = w.id
        WHERE uwl.user_id = ?
          AND DATE(uwl.added_at) = CURDATE()
        ORDER BY uwl.added_at DESC
      `;
      var [rows] = await pool.query(sql, [userId]);

      return {
        success: true,
        data: rows,
        count: rows.length
      };

    } catch (err) {
      console.error("Get today's new words error:", err);
      return { success: false, error: "Failed to get today's words" };
    }
  },

  /**
   * Record a review session result for a word
   * @param {number} userId
   * @param {number} wordId
   * @param {boolean} correct - Whether the answer was correct
   * @param {number} timeSpent - Seconds spent on this word
   * @returns {Object} Review result
   */
  async recordReviewResult(userId, wordId, correct, timeSpent) {
    try {
      var sql = `
        UPDATE user_word_list
        SET times_reviewed = COALESCE(times_reviewed, 0) + 1,
            times_correct = COALESCE(times_correct, 0) + ?,
            last_reviewed = NOW(),
            total_time_spent = COALESCE(total_time_spent, 0) + ?,
            updated_at = NOW()
        WHERE user_id = ? AND word_id = ?
      `;
      var correctInt = correct ? 1 : 0;
      await pool.query(sql, [correctInt, timeSpent || 0, userId, wordId]);

      // Award XP
      var xpAmount = correct ? 3 : 1;
      var xpSql = `
        UPDATE user_stats
        SET total_xp = COALESCE(total_xp, 0) + ?,
            updated_at = NOW()
        WHERE user_id = ?
      `;
      await pool.query(xpSql, [xpAmount, userId]);

      // Log the review
      var logSql = `
        INSERT INTO review_logs (
          user_id, word_id, is_correct, time_spent, created_at
        ) VALUES (?, ?, ?, ?, NOW())
      `;
      await pool.query(logSql, [userId, wordId, correctInt, timeSpent || 0]);

      return {
        success: true,
        correct: correct,
        xpEarned: xpAmount
      };

    } catch (err) {
      console.error('Record review result error:', err);
      return { success: false, error: 'Failed to record review' };
    }
  },

  /**
   * Get word of the day for the user
   * @param {number} userId
   * @returns {Object} Word of the day
   */
  async getWordOfTheDay(userId) {
    try {
      // Use date-based seed for consistent "random" word per day
      var seedDate = new Date().toISOString().split('T')[0];

      // Check if user has already seen this word
      var seenSql = `
        SELECT wotd.*
        FROM word_of_the_day wotd
        WHERE wotd.date = CURDATE()
        LIMIT 1
      `;
      var [seenRows] = await pool.query(seenSql);

      if (seenRows.length > 0) {
        // Get the pre-set word of the day
        var wordSql = `
          SELECT w.*, wc.name as category_name
          FROM words w
          LEFT JOIN word_categories wc ON w.category_id = wc.id
          WHERE w.id = ?
        `;
        var [wordRows] = await pool.query(wordSql, [seenRows[0].word_id]);

        if (wordRows.length > 0) {
          return { success: true, data: wordRows[0], isDaily: true };
        }
      }

      // Fallback: pick a pseudo-random word based on date
      var fallbackSql = `
        SELECT w.*, wc.name as category_name
        FROM words w
        LEFT JOIN word_categories wc ON w.category_id = wc.id
        ORDER BY MD5(CONCAT(w.id, ?))
        LIMIT 1
      `;
      var [fallbackRows] = await pool.query(fallbackSql, [seedDate]);

      if (fallbackRows.length > 0) {
        return { success: true, data: fallbackRows[0], isDaily: true };
      }

      return { success: false, error: 'No words available' };

    } catch (err) {
      console.error('Get word of the day error:', err);
      return { success: false, error: 'Failed to get word of the day' };
    }
  },

  /**
   * Search within user's personal word list
   * @param {number} userId
   * @param {string} query
   * @returns {Array} Matching words from user's list
   */
  async searchUserWordList(userId, query) {
    try {
      var searchTerm = '%' + query + '%';
      var sql = `
        SELECT uwl.id as entry_id, uwl.status, uwl.mastery_level,
               uwl.notes, uwl.added_at,
               w.id as word_id, w.word, w.phonetic, w.part_of_speech,
               w.definition, w.translation, w.difficulty_level
        FROM user_word_list uwl
        JOIN words w ON uwl.word_id = w.id
        WHERE uwl.user_id = ?
          AND (w.word LIKE ? OR w.definition LIKE ?
               OR w.translation LIKE ? OR uwl.notes LIKE ?)
        ORDER BY w.word ASC
        LIMIT 50
      `;
      var [rows] = await pool.query(sql, [
        userId, searchTerm, searchTerm, searchTerm, searchTerm
      ]);

      return {
        success: true,
        data: rows,
        count: rows.length
      };

    } catch (err) {
      console.error('Search user word list error:', err);
      return { success: false, error: 'Search failed' };
    }
  },

  /**
   * Get word progress over time for charts
   * @param {number} userId
   * @param {number} days - Number of days to look back
   * @returns {Array} Daily progress data points
   */
  async getWordProgressOverTime(userId, days) {
    try {
      var sql = `
        SELECT
          DATE(added_at) as date,
          COUNT(*) as words_added,
          SUM(CASE WHEN status = 'mastered' THEN 1 ELSE 0 END) as mastered
        FROM user_word_list
        WHERE user_id = ?
          AND added_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(added_at)
        ORDER BY date ASC
      `;
      var [rows] = await pool.query(sql, [userId, days || 30]);

      return { success: true, data: rows };

    } catch (err) {
      console.error('Get word progress over time error:', err);
      return { success: false, error: 'Failed to get progress data' };
    }
  },

  /**
   * Clear all words from user's word list
   * @param {number} userId
   * @param {string} password - Must verify password before clearing
   * @returns {Object} Result
   */
  async clearWordList(userId, password) {
    var bcrypt = require('bcryptjs');
    try {
      // Verify password first
      var pwdSql = 'SELECT password_hash FROM users WHERE id = ?';
      var [pwdRows] = await pool.query(pwdSql, [userId]);

      if (pwdRows.length === 0) {
        return { success: false, error: 'User not found' };
      }

      var match = await bcrypt.compare(password, pwdRows[0].password_hash);
      if (!match) {
        return { success: false, error: 'Incorrect password' };
      }

      // Delete all words from list
      var deleteSql = 'DELETE FROM user_word_list WHERE user_id = ?';
      var [result] = await pool.query(deleteSql, [userId]);

      // Reset word count in stats
      var statsSql = `
        UPDATE user_stats SET words_learned = 0, updated_at = NOW()
        WHERE user_id = ?
      `;
      await pool.query(statsSql, [userId]);

      return {
        success: true,
        deletedCount: result.affectedRows,
        message: 'Word list cleared successfully'
      };

    } catch (err) {
      console.error('Clear word list error:', err);
      return { success: false, error: 'Failed to clear word list' };
    }
  },

  /**
   * Export user's word list as structured data
   * @param {number} userId
   * @param {string} format - 'json' or 'csv'
   * @returns {Object} Exported data
   */
  async exportWordList(userId, format) {
    try {
      var sql = `
        SELECT w.word, w.phonetic, w.part_of_speech,
               w.definition, w.translation, w.example_sentence,
               w.example_translation, w.difficulty_level,
               uwl.mastery_level, uwl.status, uwl.notes,
               uwl.added_at, uwl.last_reviewed
        FROM user_word_list uwl
        JOIN words w ON uwl.word_id = w.id
        WHERE uwl.user_id = ?
        ORDER BY uwl.added_at DESC
      `;
      var [rows] = await pool.query(sql, [userId]);

      if (format === 'csv') {
        // Build CSV content
        var headers = [
          'Word', 'Phonetic', 'Part of Speech', 'Definition',
          'Translation', 'Example', 'Example Translation',
          'Difficulty', 'Mastery', 'Status', 'Notes',
          'Added At', 'Last Reviewed'
        ];
        var csvLines = [headers.join(',')];

        for (var i = 0; i < rows.length; i++) {
          var row = rows[i];
          var values = [
            this._escapeCsv(row.word),
            this._escapeCsv(row.phonetic),
            this._escapeCsv(row.part_of_speech),
            this._escapeCsv(row.definition),
            this._escapeCsv(row.translation),
            this._escapeCsv(row.example_sentence),
            this._escapeCsv(row.example_translation),
            row.difficulty_level,
            row.mastery_level,
            row.status,
            this._escapeCsv(row.notes || ''),
            row.added_at,
            row.last_reviewed || ''
          ];
          csvLines.push(values.join(','));
        }

        return {
          success: true,
          format: 'csv',
          data: csvLines.join('\n'),
          count: rows.length
        };
      }

      // Default: JSON format
      return {
        success: true,
        format: 'json',
        data: rows,
        count: rows.length,
        exportedAt: new Date().toISOString()
      };

    } catch (err) {
      console.error('Export word list error:', err);
      return { success: false, error: 'Export failed' };
    }
  },

  /**
   * Helper: Escape value for CSV output
   * @private
   */
  _escapeCsv: function(value) {
    if (value === null || value === undefined) return '';
    var str = String(value);
    if (str.indexOf(',') !== -1 || str.indexOf('"') !== -1 || str.indexOf('\n') !== -1) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }
};

module.exports = VocabularyService;
