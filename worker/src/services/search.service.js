'use strict';

/* SearchService — 全文搜索（自 server/services/search.service.js 移植，泳道④ Wave 1）。
 * 差异（相对旧栈）：
 *   - pool → db 注入（D1 shim），所有方法首参为 db
 *   - ESCAPE 子句方言：SQLite 不做字符串字面量转义处理，ESCAPE 必须直接写成
 *     单反斜杠字面量（SQL 文本 ESCAPE '\'，JS 源码 "ESCAPE '\\'"）；旧栈 MySQL
 *     是 JS 四反斜杠经 MySQL 字面量解析为单反斜杠。语义一致：转义符 = \
 *   - LIKE 大小写：SQLite LIKE 默认对 ASCII 不区分大小写，与旧栈
 *     utf8mb4_unicode_ci 的 ASCII 行为一致；非 ASCII 字符两者的 CI 行为均不保证，
 *     口径不变
 *   - 跨表依赖列名以 server/migrations/012-016 为准（与泳道①②同源翻译，列名不变）：
 *     vocabulary/user_vocabulary_list/learning_activities（012）、game_history/achievements/
 *     user_achievements（013）、grammar_topics/grammar_progress（014）、
 *     reading_passages/reading_completions（015）、writing_topics（019，泳道③）
 *   - _searchWritingTopics 沿用旧栈 SQL：其引用的 description/topic_type 列在 019
 *     实际表中不存在（旧栈即如此，Unknown column → catch → 空结果），保持行为对齐
 */

var { escapeLike } = require('../utils/escape-like');

var SearchService = {

  /**
   * Global search across all content types (route-facing adapter).
   * Route contract: GET /api/search?q=...&types=vocabulary,grammar,reading,writing,users
   * Delegates to the internal search() after mapping route type names to the
   * internal type keys; the 'users' slice is delegated to searchUsers().
   * @param {Object} db - D1 shim
   * @param {number} userId - Authenticated user id
   * @param {string} query - Search query string
   * @param {Object} options - { limit, types } with route-style type names
   * @returns {Object} Search results grouped by type
   */
  async globalSearch(db, userId, query, options) {
    options = options || {};
    var ROUTE_TYPES = ['vocabulary', 'grammar', 'reading', 'writing', 'users'];
    var TYPE_MAP = {
      vocabulary: 'vocabulary',
      grammar: 'grammar_topics',
      reading: 'reading_passages',
      writing: 'writing_topics'
    };

    var routeTypes = (options.types && options.types.length > 0) ? options.types : ROUTE_TYPES.slice();
    var internalTypes = [];
    var includeUsers = false;
    for (var i = 0; i < routeTypes.length; i++) {
      var t = routeTypes[i];
      if (t === 'users') { includeUsers = true; }
      else if (TYPE_MAP[t]) { internalTypes.push(TYPE_MAP[t]); }
    }

    var result = await this.search(db, query, { limit: options.limit, types: internalTypes, userId: userId });
    if (!result || result.success === false) {
      return result || { success: false, error: 'Search failed' };
    }

    if (includeUsers) {
      var users = await this.searchUsers(db, userId, query, { limit: options.limit });
      result.results.users = (users && users.success)
        ? { items: users.users, count: users.count }
        : { items: [], count: 0 };
      result.totalResults += result.results.users.count;
    }

    return result;
  },

  /**
   * Search grammar topics (route-facing adapter).
   * Delegates to _searchGrammarTopics(); optional level applied as a
   * post-filter on the returned items.
   * @param {Object} db - D1 shim
   * @param {number} userId - Authenticated user id (unused here, kept for the
   *   uniform (db, userId, query, opts) service signature)
   * @param {string} query - Raw search query
   * @param {Object} [opts] - { limit, level }
   * @returns {{ items: Array, count: number }}
   */
  async searchGrammar(db, userId, query, opts) {
    opts = opts || {};
    var term = (query || '').trim();
    if (!term) return { items: [], count: 0 };

    var result = await this._searchGrammarTopics(db, term, opts.limit || 15);
    var items = result.items || [];
    if (opts.level) {
      items = items.filter(function(it) { return it.level === opts.level; });
    }
    return { items: items, count: items.length };
  },

  /**
   * Search reading passages (route-facing adapter).
   * Delegates to _searchReadingPassages(); optional level/category applied as
   * post-filters on the returned items.
   * @param {Object} db - D1 shim
   * @param {number} userId - Authenticated user id (surfaces my_score/last_read)
   * @param {string} query - Raw search query
   * @param {Object} [opts] - { limit, level, category }
   * @returns {{ items: Array, count: number }}
   */
  async searchReading(db, userId, query, opts) {
    opts = opts || {};
    var term = (query || '').trim();
    if (!term) return { items: [], count: 0 };

    var result = await this._searchReadingPassages(db, term, opts.limit || 15, userId);
    var items = result.items || [];
    if (opts.level) {
      items = items.filter(function(it) { return it.level === opts.level; });
    }
    if (opts.category) {
      items = items.filter(function(it) { return it.category === opts.category; });
    }
    return { items: items, count: items.length };
  },

  /**
   * Quick autocomplete (route-facing adapter).
   * Delegates to getSuggestions().
   * @param {Object} db - D1 shim
   * @param {number} userId - Authenticated user id (unused, kept for the
   *   uniform (db, userId, query) route signature)
   * @param {string} query - Partial word to autocomplete
   * @returns {{ success: boolean, suggestions: Array, details: Array }}
   */
  async autocomplete(db, userId, query) {
    return this.getSuggestions(db, (query || '').trim(), 10);
  },

  /**
   * Global search across all content types
   * @param {Object} db - D1 shim
   * @param {string} query - Search query string
   * @param {Object} options - { types, limit, userId }
   * @returns {Object} Search results grouped by type
   */
  async search(db, query, options) {
    try {
      if (!query || query.trim().length < 1) {
        return { success: false, error: 'Search query is required' };
      }
      if (query.length > 200) {
        return { success: false, error: 'Search query too long (max 200 chars)' };
      }

      var term = query.trim();
      var limit = Math.min(options.limit || 20, 100);
      var userId = options.userId || null;
      var results = {};

      var types = options.types || ['vocabulary', 'grammar_topics', 'reading_passages', 'writing_topics'];

      if (types.indexOf('vocabulary') !== -1) {
        results.vocabulary = await this._searchVocabulary(db, term, limit, userId);
      }
      if (types.indexOf('grammar_topics') !== -1) {
        results.grammarTopics = await this._searchGrammarTopics(db, term, limit);
      }
      if (types.indexOf('reading_passages') !== -1) {
        results.readingPassages = await this._searchReadingPassages(db, term, limit, userId);
      }
      if (types.indexOf('writing_topics') !== -1) {
        results.writingTopics = await this._searchWritingTopics(db, term, limit);
      }

      var totalResults = 0;
      for (var key in results) {
        if (results[key] && results[key].items) {
          totalResults += results[key].items.length;
        }
      }

      return {
        success: true,
        query: query.trim(),
        results: results,
        totalResults: totalResults,
        searchedTypes: types
      };

    } catch (err) {
      console.error('Search error:', err);
      return { success: false, error: 'Search failed' };
    }
  },

  /**
   * Search vocabulary words only.
   * Route contract: (db, userId, query, opts) — parameter order aligned with
   * routes/search.js and routes/vocabulary.js.
   * @param {Object} db - D1 shim
   * @param {number|null} userId - For surfacing per-user mastery/favorite
   * @param {string} query - Raw search query
   * @param {Object} [opts] - { limit }
   * @returns {{ items: Array, count: number }}
   */
  async searchVocabulary(db, userId, query, opts) {
    opts = opts || {};
    try {
      if (!query || query.trim().length === 0) {
        return { items: [], count: 0 };
      }

      var term = query.trim();
      var searchTerm = '%' + escapeLike(term) + '%';
      var limit = Math.min(opts.limit || 20, 50);
      var params = [];
      var userJoin = '';

      if (userId) {
        userJoin = 'LEFT JOIN user_vocabulary_list ul ON ul.word_id = v.id AND ul.user_id = ?';
        params.push(userId);
      }

      var sql =
        'SELECT v.id, v.word, v.phonetic, v.part_of_speech, v.definition, ' +
        'v.translation, v.level, v.category, v.difficulty, v.frequency, ' +
        'COALESCE(ul.mastery_level, 0) AS user_mastery, ' +
        'COALESCE(ul.is_favorite, 0) AS is_favorite ' +
        'FROM vocabulary v ' + userJoin + ' ' +
        "WHERE v.word LIKE ? ESCAPE '\\' OR v.definition LIKE ? ESCAPE '\\' OR v.translation LIKE ? ESCAPE '\\' " +
        "ORDER BY CASE WHEN v.word = ? THEN 0 WHEN v.word LIKE ? ESCAPE '\\' THEN 1 ELSE 2 END, v.frequency DESC LIMIT ?";

      params.push(searchTerm, searchTerm, searchTerm, term.toLowerCase(), escapeLike(term) + '%', limit);
      var [rows] = await db.execute(sql, params);

      return { items: rows, count: rows.length };
    } catch (err) {
      console.error('Search vocabulary error:', err);
      return { items: [], count: 0 };
    }
  },

  /**
   * Search vocabulary words
   * @private
   * @param {Object} db - D1 shim
   * @param {string} term - Raw (unwrapped) search term; escaped here before wrapping.
   */
  async _searchVocabulary(db, term, limit, userId) {
    try {
      var searchTerm = '%' + escapeLike(term) + '%';
      var params = [searchTerm, searchTerm, searchTerm];
      var userJoin = '';
      if (userId) {
        userJoin = 'LEFT JOIN user_vocabulary_list ul ON ul.word_id = v.id AND ul.user_id = ?';
        params.unshift(userId);
      }

      var sql = `
        SELECT v.id, v.word, v.phonetic, v.part_of_speech, v.definition,
               v.translation, v.level, v.category, v.difficulty,
               COALESCE(ul.mastery_level, 0) as user_mastery,
               COALESCE(ul.is_favorite, 0) as is_favorite
        FROM vocabulary v
        ${userJoin}
        WHERE v.word LIKE ? ESCAPE '\\' OR v.definition LIKE ? ESCAPE '\\' OR v.translation LIKE ? ESCAPE '\\'
        ORDER BY
          CASE WHEN v.word = ? THEN 0 WHEN v.word LIKE ? ESCAPE '\\' THEN 1 ELSE 2 END,
          v.frequency DESC
        LIMIT ?
      `;
      // 精确命中用原始词（= 比较不走 LIKE 转义）；前缀排序用转义后的词 + % 后缀
      params.push(term.toLowerCase(), escapeLike(term) + '%', limit);
      var [rows] = await db.execute(sql, params);
      return { items: rows, count: rows.length };
    } catch (err) {
      console.error('Search vocab error:', err);
      return { items: [], count: 0 };
    }
  },

  /**
   * Search grammar topics
   * @private
   * @param {Object} db - D1 shim
   * @param {string} term - Raw (unwrapped) search term; escaped here before wrapping.
   */
  async _searchGrammarTopics(db, term, limit) {
    try {
      var searchTerm = '%' + escapeLike(term) + '%';
      var sql = `
        SELECT id, title, description, level, category, icon, exercise_count
        FROM grammar_topics
        WHERE title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\'
        ORDER BY exercise_count DESC
        LIMIT ?
      `;
      var [rows] = await db.execute(sql, [searchTerm, searchTerm, limit]);
      return { items: rows, count: rows.length };
    } catch (err) {
      return { items: [], count: 0 };
    }
  },

  /**
   * Search reading passages
   * @private
   * @param {Object} db - D1 shim
   * @param {string} term - Raw (unwrapped) search term; escaped here before wrapping.
   */
  async _searchReadingPassages(db, term, limit, userId) {
    try {
      var searchTerm = '%' + escapeLike(term) + '%';
      var params = [searchTerm, searchTerm];
      if (userId) {
        params.unshift(userId);
      }
      var userJoin = userId ? 'LEFT JOIN reading_completions rc ON rc.passage_id = rp.id AND rc.user_id = ?' : '';

      var sql = `
        SELECT rp.id, rp.title, rp.level, rp.category, rp.word_count,
               rp.reading_time_estimate, rp.topic_tags,
               COALESCE(rc.score, NULL) as my_score,
               COALESCE(rc.completed_at, NULL) as last_read
        FROM reading_passages rp
        ${userJoin}
        WHERE rp.title LIKE ? ESCAPE '\\' OR rp.content LIKE ? ESCAPE '\\'
        ORDER BY rp.level ASC
        LIMIT ?
      `;
      params.push(limit);
      var [rows] = await db.execute(sql, params);
      return { items: rows, count: rows.length };
    } catch (err) {
      return { items: [], count: 0 };
    }
  },

  /**
   * Search writing topics
   * @private
   * @param {Object} db - D1 shim
   * @param {string} term - Raw (unwrapped) search term; escaped here before wrapping.
   */
  async _searchWritingTopics(db, term, limit) {
    try {
      var searchTerm = '%' + escapeLike(term) + '%';
      var sql = `
        SELECT id, title, description, difficulty, topic_type, category, word_limit_min, word_limit_max
        FROM writing_topics
        WHERE is_active = 1 AND (title LIKE ? ESCAPE '\\' OR prompt_text LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')
        ORDER BY difficulty ASC
        LIMIT ?
      `;
      var [rows] = await db.execute(sql, [searchTerm, searchTerm, searchTerm, limit]);
      return { items: rows, count: rows.length };
    } catch (err) {
      return { items: [], count: 0 };
    }
  },

  /**
   * Get search suggestions/autocomplete
   * @param {Object} db - D1 shim
   * @param {string} prefix - Partial word to autocomplete
   * @param {number} limit
   * @returns {Array} Suggested words
   */
  async getSuggestions(db, prefix, limit) {
    try {
      if (!prefix || prefix.length < 1) return { suggestions: [] };
      limit = Math.min(limit || 10, 30);

      var sql = `
        SELECT word, translation, part_of_speech, level
        FROM vocabulary
        WHERE word LIKE ? ESCAPE '\\'
        ORDER BY frequency DESC, LENGTH(word) ASC
        LIMIT ?
      `;
      var [rows] = await db.execute(sql, [escapeLike(prefix) + '%', limit]);

      return { success: true, suggestions: rows.map(function(r) { return r.word; }), details: rows };
    } catch (err) {
      console.error('Get suggestions error:', err);
      return { success: false, suggestions: [] };
    }
  },

  /**
   * Search users (for social features)
   * Route contract: (db, userId, query, opts) — parameter order aligned with
   * routes/search.js (userId doubles as the excluded user).
   * @param {Object} db - D1 shim
   * @param {number} userId - Current user to exclude from the results
   * @param {string} query - Search query
   * @param {Object} [opts] - { limit }
   * @returns {Object} Matching users
   */
  async searchUsers(db, userId, query, opts) {
    opts = opts || {};
    try {
      var limit = Math.min(opts.limit || 20, 50);
      var searchTerm = '%' + escapeLike(query) + '%';

      var sql = `
        SELECT u.id, u.username, up.nickname, up.avatar_emoji,
               up.xp, up.level, up.streak
        FROM users u
        LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE u.id != ?
          AND (u.username LIKE ? ESCAPE '\\' OR up.nickname LIKE ? ESCAPE '\\')
        ORDER BY up.xp DESC
        LIMIT ?
      `;
      var [rows] = await db.execute(sql, [userId || 0, searchTerm, searchTerm, limit]);
      return { success: true, users: rows, count: rows.length };
    } catch (err) {
      console.error('Search users error:', err);
      return { success: false, users: [], error: 'Search failed' };
    }
  }
};

module.exports = SearchService;
