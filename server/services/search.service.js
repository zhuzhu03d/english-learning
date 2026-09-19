var pool = require('../config/database');

/**
 * SearchService - Full-text search across vocabulary, passages, topics
 */
var SearchService = {

  /**
   * Global search across all content types (route-facing adapter).
   * Route contract: GET /api/search?q=...&types=vocabulary,grammar,reading,writing,users
   * Delegates to the internal search() after mapping route type names to the
   * internal type keys; the 'users' slice is delegated to searchUsers().
   * @param {number} userId - Authenticated user id (from req.userId)
   * @param {string} query - Search query string
   * @param {Object} options - { limit, types } with route-style type names
   * @returns {Object} Search results grouped by type
   */
  async globalSearch(userId, query, options) {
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

    var result = await this.search(query, { limit: options.limit, types: internalTypes, userId: userId });
    if (!result || result.success === false) {
      return result || { success: false, error: 'Search failed' };
    }

    if (includeUsers) {
      var users = await this.searchUsers(userId, query, { limit: options.limit });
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
   * @param {number} userId - Authenticated user id (unused here, kept for the
   *   uniform (userId, query, opts) service signature)
   * @param {string} query - Raw search query
   * @param {Object} [opts] - { limit, level }
   * @returns {{ items: Array, count: number }}
   */
  async searchGrammar(userId, query, opts) {
    opts = opts || {};
    var term = (query || '').trim();
    if (!term) return { items: [], count: 0 };

    var result = await this._searchGrammarTopics('%' + term + '%', opts.limit || 15);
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
   * @param {number} userId - Authenticated user id (surfaces my_score/last_read)
   * @param {string} query - Raw search query
   * @param {Object} [opts] - { limit, level, category }
   * @returns {{ items: Array, count: number }}
   */
  async searchReading(userId, query, opts) {
    opts = opts || {};
    var term = (query || '').trim();
    if (!term) return { items: [], count: 0 };

    var result = await this._searchReadingPassages('%' + term + '%', opts.limit || 15, userId);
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
   * @param {number} userId - Authenticated user id (unused, kept for the
   *   uniform (userId, query) route signature)
   * @param {string} query - Partial word to autocomplete
   * @returns {{ success: boolean, suggestions: Array, details: Array }}
   */
  async autocomplete(userId, query) {
    return this.getSuggestions((query || '').trim(), 10);
  },

  /**
   * Global search across all content types
   * @param {string} query - Search query string
   * @param {Object} options - { types, limit, userId }
   * @returns {Object} Search results grouped by type
   */
  async search(query, options) {
    try {
      if (!query || query.trim().length < 1) {
        return { success: false, error: 'Search query is required' };
      }
      if (query.length > 200) {
        return { success: false, error: 'Search query too long (max 200 chars)' };
      }

      var searchTerm = '%' + query.trim() + '%';
      var limit = Math.min(options.limit || 20, 100);
      var userId = options.userId || null;
      var results = {};

      var types = options.types || ['vocabulary', 'grammar_topics', 'reading_passages', 'writing_topics'];

      if (types.indexOf('vocabulary') !== -1) {
        results.vocabulary = await this._searchVocabulary(searchTerm, limit, userId);
      }
      if (types.indexOf('grammar_topics') !== -1) {
        results.grammarTopics = await this._searchGrammarTopics(searchTerm, limit);
      }
      if (types.indexOf('reading_passages') !== -1) {
        results.readingPassages = await this._searchReadingPassages(searchTerm, limit, userId);
      }
      if (types.indexOf('writing_topics') !== -1) {
        results.writingTopics = await this._searchWritingTopics(searchTerm, limit);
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
   * Route contract: (userId, query, opts) — parameter order aligned with
   * routes/search.js and routes/vocabulary.js.
   * @param {number|null} userId - For surfacing per-user mastery/favorite
   * @param {string} query - Raw search query
   * @param {Object} [opts] - { limit }
   * @returns {{ items: Array, count: number }}
   */
  async searchVocabulary(userId, query, opts) {
    opts = opts || {};
    try {
      if (!query || query.trim().length === 0) {
        return { items: [], count: 0 };
      }

      var term = query.trim();
      var searchTerm = '%' + term + '%';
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
        'WHERE v.word LIKE ? OR v.definition LIKE ? OR v.translation LIKE ? ' +
        'ORDER BY CASE WHEN v.word = ? THEN 0 WHEN v.word LIKE ? THEN 1 ELSE 2 END, v.frequency DESC LIMIT ?';

      params.push(searchTerm, searchTerm, searchTerm, term.toLowerCase(), term + '%', limit);
      var [rows] = await pool.query(sql, params);

      return { items: rows, count: rows.length };
    } catch (err) {
      console.error('Search vocabulary error:', err);
      return { items: [], count: 0 };
    }
  },

  /**
   * Search vocabulary words
   * @private
   */
  async _searchVocabulary(searchTerm, limit, userId) {
    try {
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
        WHERE v.word LIKE ? OR v.definition LIKE ? OR v.translation LIKE ?
        ORDER BY
          CASE WHEN v.word = ? THEN 0 WHEN v.word LIKE ? THEN 1 ELSE 2 END,
          v.frequency DESC
        LIMIT ?
      `;
      // searchTerm wraps the raw term in '%...%': strip the wildcards back off
      // so the relevance-sort bind params get the plain term.
      var term = searchTerm.slice(1, -1);
      params.push(term.toLowerCase(), term + '%', limit);
      var [rows] = await pool.query(sql, params);
      return { items: rows, count: rows.length };
    } catch (err) {
      console.error('Search vocab error:', err);
      return { items: [], count: 0 };
    }
  },

  /**
   * Search grammar topics
   * @private
   */
  async _searchGrammarTopics(searchTerm, limit) {
    try {
      var sql = `
        SELECT id, title, description, level, category, icon, exercise_count
        FROM grammar_topics
        WHERE title LIKE ? OR description LIKE ?
        ORDER BY exercise_count DESC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, [searchTerm, searchTerm, limit]);
      return { items: rows, count: rows.length };
    } catch (err) {
      return { items: [], count: 0 };
    }
  },

  /**
   * Search reading passages
   * @private
   */
  async _searchReadingPassages(searchTerm, limit, userId) {
    try {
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
        WHERE rp.title LIKE ? OR rp.content LIKE ?
        ORDER BY rp.level ASC
        LIMIT ?
      `;
      params.push(limit);
      var [rows] = await pool.query(sql, params);
      return { items: rows, count: rows.length };
    } catch (err) {
      return { items: [], count: 0 };
    }
  },

  /**
   * Search writing topics
   * @private
   */
  async _searchWritingTopics(searchTerm, limit) {
    try {
      var sql = `
        SELECT id, title, description, difficulty, topic_type, category, word_limit_min, word_limit_max
        FROM writing_topics
        WHERE is_active = 1 AND (title LIKE ? OR prompt_text LIKE ? OR description LIKE ?)
        ORDER BY difficulty ASC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, [searchTerm, searchTerm, searchTerm, limit]);
      return { items: rows, count: rows.length };
    } catch (err) {
      return { items: [], count: 0 };
    }
  },

  /**
   * Get search suggestions/autocomplete
   * @param {string} prefix - Partial word to autocomplete
   * @param {number} limit
   * @returns {Array} Suggested words
   */
  async getSuggestions(prefix, limit) {
    try {
      if (!prefix || prefix.length < 1) return { suggestions: [] };
      limit = Math.min(limit || 10, 30);

      var sql = `
        SELECT word, translation, part_of_speech, level
        FROM vocabulary
        WHERE word LIKE ?
        ORDER BY frequency DESC, LENGTH(word) ASC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, [prefix + '%', limit]);

      return { success: true, suggestions: rows.map(function(r) { return r.word; }), details: rows };
    } catch (err) {
      console.error('Get suggestions error:', err);
      return { success: false, suggestions: [] };
    }
  },

  /**
   * Search users (for social features)
   * Route contract: (userId, query, opts) — parameter order aligned with
   * routes/search.js (userId doubles as the excluded user).
   * @param {number} userId - Current user to exclude from the results
   * @param {string} query - Search query
   * @param {Object} [opts] - { limit }
   * @returns {Object} Matching users
   */
  async searchUsers(userId, query, opts) {
    opts = opts || {};
    try {
      var limit = Math.min(opts.limit || 20, 50);
      var searchTerm = '%' + query + '%';

      var sql = `
        SELECT u.id, u.username, up.nickname, up.avatar_emoji,
               up.xp, up.level, up.streak
        FROM users u
        LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE u.id != ?
          AND (u.username LIKE ? OR up.nickname LIKE ?)
        ORDER BY up.xp DESC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, [userId || 0, searchTerm, searchTerm, limit]);
      return { success: true, users: rows, count: rows.length };
    } catch (err) {
      console.error('Search users error:', err);
      return { success: false, users: [], error: 'Search failed' };
    }
  }
};

module.exports = SearchService;
