var pool = require('../config/database');
var { escapeLike } = require('../utils/escape-like');

/**
 * VocabularyService
 *
 * Operates on the canonical B-generation schema:
 *   vocabulary, user_vocabulary_list, user_profiles, learning_activities
 *
 * Method names and return shapes are aligned with routes/vocabulary.js so that
 * every endpoint that delegates to this service works end-to-end.
 */
var VocabularyService = {

  /**
   * List words from the dictionary with pagination + filtering.
   * GET /api/vocabulary
   */
  async listWords(userId, opts) {
    opts = opts || {};
    var page = parseInt(opts.page, 10) || 1;
    var limit = parseInt(opts.limit, 10) || 20;
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 20;
    var offset = (page - 1) * limit;

    var where = [];
    var params = [];

    if (opts.level) {
      where.push('v.level = ?');
      params.push(opts.level);
    }
    if (opts.category) {
      where.push('v.category = ?');
      params.push(opts.category);
    }
    if (opts.search) {
      // 审计 🟡-3：LIKE 通配符转义 + ESCAPE 子句（SQL 文本 '\\' 即单反斜杠转义符）
      where.push("(v.word LIKE ? ESCAPE '\\\\' OR v.definition LIKE ? ESCAPE '\\\\' OR v.translation LIKE ? ESCAPE '\\\\')");
      var term = '%' + escapeLike(opts.search) + '%';
      params.push(term, term, term);
    }

    var whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    var allowedSorts = { created_at: 'v.created_at', word: 'v.word', frequency: 'v.frequency', level: 'v.level' };
    var sortCol = allowedSorts[opts.sortBy] || 'v.created_at';
    var sortDir = opts.sortOrder === 'asc' ? 'ASC' : 'DESC';

    var countSql = 'SELECT COUNT(*) AS total FROM vocabulary v ' + whereClause;
    var [countRows] = await pool.query(countSql, params);
    var total = countRows[0].total;

    var sql = 'SELECT v.id, v.word, v.phonetic, v.part_of_speech, v.definition, ' +
      'v.translation, v.example_sentence, v.example_translation, v.level, ' +
      'v.category, v.difficulty, v.frequency, v.created_at ' +
      'FROM vocabulary v ' + whereClause + ' ' +
      'ORDER BY ' + sortCol + ' ' + sortDir + ', v.word ASC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    var [rows] = await pool.query(sql, params);

    return {
      words: rows,
      pagination: {
        page: page,
        limit: limit,
        total: total,
        totalPages: Math.ceil(total / limit)
      }
    };
  },

  /**
   * Get full detail for a single word.
   * GET /api/vocabulary/:id
   */
  async getWordDetail(userId, wordId) {
    var [rows] = await pool.query(
      'SELECT id, word, phonetic, part_of_speech, definition, translation, ' +
      'example_sentence, example_translation, level, category, difficulty, ' +
      'frequency, created_at FROM vocabulary WHERE id = ?',
      [wordId]
    );

    if (rows.length === 0) {
      return { success: false, notFound: true, message: '单词不存在' };
    }

    return { success: true, data: rows[0] };
  },

  /**
   * Get random words for quizzes.
   * GET /api/vocabulary/random
   */
  async getRandomWords(userId, opts) {
    opts = opts || {};
    var count = parseInt(opts.count, 10) || 10;
    if (count < 1) count = 10;
    if (count > 50) count = 50;

    var where = [];
    var params = [];

    if (opts.level) {
      where.push('level = ?');
      params.push(opts.level);
    }
    if (opts.category) {
      where.push('category = ?');
      params.push(opts.category);
    }
    if (opts.excludeLearned && userId) {
      where.push('id NOT IN (SELECT word_id FROM user_vocabulary_list WHERE user_id = ?)');
      params.push(userId);
    }

    var whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    var sql = 'SELECT id, word, phonetic, part_of_speech, definition, translation, ' +
      'example_sentence, example_translation, level, category, difficulty ' +
      'FROM vocabulary ' + whereClause + ' ORDER BY RAND() LIMIT ?';
    params.push(count);
    var [rows] = await pool.query(sql, params);

    return { success: true, data: { words: rows } };
  },

  /**
   * Get available categories with word counts.
   * GET /api/vocabulary/categories
   */
  async getCategories(level) {
    var params = [];
    var levelClause = '';
    if (level) {
      levelClause = 'WHERE level = ?';
      params.push(level);
    }

    var sql = 'SELECT category, COUNT(*) AS word_count FROM vocabulary ' +
      levelClause + ' GROUP BY category ORDER BY word_count DESC, category ASC';
    var [rows] = await pool.query(sql, params);

    return { categories: rows };
  },

  /**
   * Add a word to the user's personal list.
   * POST /api/vocabulary/my-list
   * Returns {success, message, data:{listId}} on success,
   * {success:false, code:'EXISTS'} if already present.
   */
  async addToList(userId, wordId) {
    var [wordRows] = await pool.query('SELECT id FROM vocabulary WHERE id = ?', [wordId]);
    if (wordRows.length === 0) {
      return { success: false, code: 'NOT_FOUND', message: '单词不存在' };
    }

    var [existing] = await pool.query(
      'SELECT id FROM user_vocabulary_list WHERE user_id = ? AND word_id = ?',
      [userId, wordId]
    );
    if (existing.length > 0) {
      return { success: false, code: 'EXISTS', message: '该单词已在你的词汇表中' };
    }

    // Ensure the user has a profile row so XP updates later succeed.
    await pool.query(
      'INSERT IGNORE INTO user_profiles (user_id, xp, daily_xp_earned) VALUES (?, 0, 0)',
      [userId]
    );

    var [result] = await pool.query(
      'INSERT INTO user_vocabulary_list (user_id, word_id, mastery_level, ease_factor, ' +
      '`interval`, repetition_count, next_review, review_count, is_favorite, added_at) ' +
      'VALUES (?, ?, 1, 2.50, 1, 0, NOW(), 0, 0, NOW())',
      [userId, wordId]
    );

    return {
      success: true,
      message: '已添加到词汇表',
      data: { listId: result.insertId }
    };
  },

  /**
   * Remove a word from the user's personal list.
   * DELETE /api/vocabulary/my-list/:wordId
   */
  async removeFromList(userId, wordId) {
    var [result] = await pool.query(
      'DELETE FROM user_vocabulary_list WHERE user_id = ? AND word_id = ?',
      [userId, wordId]
    );

    if (result.affectedRows === 0) {
      return { success: false, message: '该单词不在你的词汇表中' };
    }

    return { success: true, message: '已从词汇表移除' };
  },

  /**
   * Get the user's personal word list with pagination + filtering.
   * GET /api/vocabulary/my-list
   */
  async getMyList(userId, opts) {
    opts = opts || {};
    var page = parseInt(opts.page, 10) || 1;
    var limit = parseInt(opts.limit, 10) || 20;
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 20;
    var offset = (page - 1) * limit;

    var where = ['ul.user_id = ?'];
    var params = [userId];

    if (opts.masteryLevel != null && !isNaN(opts.masteryLevel)) {
      where.push('ul.mastery_level = ?');
      params.push(opts.masteryLevel);
    }
    if (opts.favoritesOnly) {
      where.push('ul.is_favorite = 1');
    }
    var whereClause = 'WHERE ' + where.join(' AND ');

    var allowedSorts = {
      added_at: 'ul.added_at',
      mastery_level: 'ul.mastery_level',
      last_reviewed_at: 'ul.last_reviewed_at',
      word: 'v.word'
    };
    var sortCol = allowedSorts[opts.sortBy] || 'ul.added_at';
    var sortDir = opts.sortOrder === 'asc' ? 'ASC' : 'DESC';

    var countSql = 'SELECT COUNT(*) AS total FROM user_vocabulary_list ul ' + whereClause;
    var [countRows] = await pool.query(countSql, params);
    var total = countRows[0].total;

    var sql = 'SELECT ul.id AS list_id, ul.mastery_level, ul.ease_factor, ul.`interval`, ' +
      'ul.repetition_count, ul.next_review, ul.review_count, ul.last_reviewed_at, ' +
      'ul.streak, ul.is_favorite, ul.added_at, ' +
      'v.id AS word_id, v.word, v.phonetic, v.part_of_speech, v.definition, ' +
      'v.translation, v.example_sentence, v.example_translation, v.level, v.category ' +
      'FROM user_vocabulary_list ul ' +
      'INNER JOIN vocabulary v ON v.id = ul.word_id ' +
      whereClause + ' ORDER BY ' + sortCol + ' ' + sortDir + ' LIMIT ? OFFSET ?';
    params.push(limit, offset);
    var [rows] = await pool.query(sql, params);

    return {
      words: rows,
      pagination: {
        page: page,
        limit: limit,
        total: total,
        totalPages: Math.ceil(total / limit)
      }
    };
  },

  /**
   * Batch import words into the user's personal list.
   * Each entry may be a number (word id), a string (word text), or an object
   * {word, definition, translation, partOfSpeech, level, category} (from CSV import).
   * POST /api/vocabulary/import and /api/vocabulary/import/csv
   */
  async batchImport(userId, words) {
    var imported = 0;
    var skipped = 0;
    var errors = [];

    if (!Array.isArray(words) || words.length === 0) {
      return { imported: 0, skipped: 0, errors: errors, message: '没有可导入的单词' };
    }

    // Ensure profile row exists for later XP updates.
    await pool.query(
      'INSERT IGNORE INTO user_profiles (user_id, xp, daily_xp_earned) VALUES (?, 0, 0)',
      [userId]
    );

    // 审计 P3b：原代码每个词单独 SELECT vocabulary 查 id（N 次往返）。
    // 改为：先收集所有需要查 word 的字符串，一次 WHERE word IN (...) 批量解析成 Map。
    var wordsToLookup = [];
    for (var w = 0; w < words.length; w++) {
      var it = words[w];
      if (typeof it === 'string') {
        wordsToLookup.push(it);
      } else if (it && typeof it === 'object' && !it.id && it.word) {
        wordsToLookup.push(it.word);
      }
    }
    var vocabIdMap = new Map(); // word -> id
    if (wordsToLookup.length > 0) {
      // 分批查避免 IN 列表过长（每批 500）
      for (var b = 0; b < wordsToLookup.length; b += 500) {
        var batch = wordsToLookup.slice(b, b + 500);
        var ph = batch.map(function() { return '?'; }).join(',');
        var [rows] = await pool.query('SELECT id, word FROM vocabulary WHERE word IN (' + ph + ')', batch);
        for (var r = 0; r < rows.length; r++) {
          vocabIdMap.set(rows[r].word, rows[r].id);
        }
      }
    }

    for (var i = 0; i < words.length; i++) {
      var item = words[i];
      var wordId = null;

      try {
        if (typeof item === 'number') {
          wordId = item;
        } else if (typeof item === 'string') {
          wordId = vocabIdMap.get(item) || null;
          if (!wordId) {
            skipped++;
            errors.push({ word: item, reason: '词汇库中不存在该单词' });
            continue;
          }
        } else if (item && typeof item === 'object') {
          if (item.id) {
            wordId = item.id;
          } else if (item.word) {
            // 先查批量 Map，不存在则单独 INSERT 创建
            wordId = vocabIdMap.get(item.word) || null;
            if (!wordId) {
              var [ins] = await pool.query(
                'INSERT INTO vocabulary (word, definition, translation, part_of_speech, level, category, difficulty, frequency) ' +
                'VALUES (?, ?, ?, ?, ?, ?, 1, 0)',
                [
                  item.word,
                  item.definition || '',
                  item.translation || '',
                  item.partOfSpeech || 'noun',
                  (item.level || 'A2').toUpperCase(),
                  item.category || 'general'
                ]
              );
              wordId = ins.insertId;
              vocabIdMap.set(item.word, wordId); // 后续重复词直接命中
            }
          }
        }

        if (!wordId) {
          skipped++;
          continue;
        }

        // 注：user_vocabulary_list 查重保留单条（需按 word_id 判断），但 INSERT 用 IGNORE 防重复
        await pool.query(
          'INSERT IGNORE INTO user_vocabulary_list (user_id, word_id, mastery_level, ease_factor, ' +
          '`interval`, repetition_count, next_review, review_count, is_favorite, added_at) ' +
          'VALUES (?, ?, 1, 2.50, 1, 0, NOW(), 0, 0, NOW())',
          [userId, wordId]
        );
        imported++;
      } catch (err) {
        skipped++;
        errors.push({ item: item, reason: err.message });
      }
    }

    return {
      imported: imported,
      skipped: skipped,
      errors: errors,
      message: '已导入 ' + imported + ' 个单词（跳过 ' + skipped + ' 个）'
    };
  }
};

module.exports = VocabularyService;
