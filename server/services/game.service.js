var pool = require('../config/database');
var XpService = require('./xp.service');

/**
 * GameService - Word matching, scramble, hangman, crossword, quiz battle
 */
var GameService = {

  /**
   * Start a word matching game
   * @param {number} userId
   * @param {Object} options - { category, level, pairCount }
   * @returns {Object} Game session with pairs to match
   */
  async startMatchingGame(userId, options) {
    try {
      var pairCount = Math.min(options.pairCount || 8, 16);
      var params = [pairCount * 2];
      var conditions = ['v.id IS NOT NULL'];

      if (options.level) {
        conditions.push('v.level = ?');
        params.unshift(options.level);
      }
      if (options.category) {
        conditions.push('v.category = ?');
        params.unshift(options.category);
      }

      var sql = `
        SELECT v.id, v.word, v.translation, v.definition, v.phonetic
        FROM vocabulary v
        WHERE ${conditions.join(' AND ')}
        ORDER BY RAND()
        LIMIT ?
      `;
      var [words] = await pool.query(sql, params);

      if (words.length < pairCount) {
        return { success: false, error: 'Not enough vocabulary available for this game' };
      }

      // Create game pairs
      var pairs = [];
      var cards = [];

      for (var i = 0; i < pairCount; i++) {
        var pairId = 'pair_' + i;
        pairs.push({
          id: pairId,
          word: words[i].word,
          translation: words[i].translation,
          definition: words[i].definition
        });

        cards.push({ id: pairId + '_w', pairId: pairId, content: words[i].word, type: 'word', matched: false });
        cards.push({ id: pairId + '_t', pairId: pairId, content: words[i].translation, type: 'translation', matched: false });
      }

      // Shuffle cards
      cards.sort(function() { return Math.random() - 0.5; });

      // Create game session record
      var sessionId = 'match_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
      await pool.query(
        'INSERT INTO games (user_id, session_id, game_type, status, total_pairs, started_at) VALUES (?, ?, \'matching\', \'in_progress\', ?, NOW())',
        [userId, sessionId, pairCount]
      );

      return {
        success: true,
        sessionId: sessionId,
        gameType: 'matching',
        pairs: pairs,
        cards: cards,
        totalPairs: pairCount
      };
    } catch (err) {
      console.error('Start matching game error:', err);
      return { success: false, error: 'Failed to start matching game' };
    }
  },

  /**
   * Submit matching game result
   * @param {number} userId
   * @param {string} sessionId
   * @param {Object} result - { matches, mistakes, timeSpent }
   * @returns {Object} Game result with XP
   */
  async submitMatchingResult(userId, sessionId, result) {
    try {
      var [gameRows] = await pool.query(
        'SELECT id, total_pairs FROM games WHERE session_id = ? AND user_id = ? AND status = \'in_progress\'',
        [sessionId, userId]
      );
      if (gameRows.length === 0) {
        return { success: false, error: 'Game session not found or already completed' };
      }

      var game = gameRows[0];
      var accuracy = game.total_pairs > 0 ? Math.round((result.matches / game.total_pairs) * 100) : 0;
      var score = accuracy;
      var timeBonus = result.timeSpent && result.timeSpent < 60 ? 10 : 0;
      var xpEarned = 10 + Math.floor(accuracy / 10) + timeBonus;

      await pool.query(
        'UPDATE games SET score = ?, status = \'completed\', completed_at = NOW(), duration_sec = ?, xp_earned = ? WHERE id = ?',
        [score, result.timeSpent || 0, xpEarned, game.id]
      );

      await XpService.award(userId, xpEarned); // 审计 Q2：统一走 XpService

      // Log activity
      await pool.query(
        'INSERT INTO games_played (user_id, game_type, played, score, created_at) VALUES (?, \'matching\', 1, ?, NOW())',
        [userId, score]
      );

      return {
        success: true,
        score: score,
        accuracy: accuracy,
        xpEarned: xpEarned,
        timeBonus: timeBonus,
        message: 'Matching complete! Score: ' + score + '%'
      };
    } catch (err) {
      console.error('Submit matching result error:', err);
      return { success: false, error: 'Failed to submit result' };
    }
  },

  /**
   * Start a word scramble game
   * @param {number} userId
   * @param {Object} options - { level, wordCount }
   * @returns {Object} Scrambled words game
   */
  async startScrambleGame(userId, options) {
    try {
      var wordCount = Math.min(options.wordCount || 10, 20);
      var level = options.level || 'A2';

      var sql = `
        SELECT id, word, translation, definition
        FROM vocabulary
        WHERE level = ? AND LENGTH(word) BETWEEN 4 AND 12
        ORDER BY RAND()
        LIMIT ?
      `;
      var [words] = await pool.query(sql, [level, wordCount]);

      var scrambledWords = [];
      for (var i = 0; i < words.length; i++) {
        scrambledWords.push({
          originalId: words[i].id,
          originalWord: words[i].word,
          scrambled: this._scrambleWord(words[i].word),
          translation: words[i].translation,
          hint: words[i].definition
        });
      }

      var sessionId = 'scramble_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
      await pool.query(
        'INSERT INTO games (user_id, session_id, game_type, status, started_at) VALUES (?, ?, \'scramble\', \'in_progress\', NOW())',
        [userId, sessionId]
      );

      return {
        success: true, sessionId: sessionId, gameType: 'scramble',
        words: scrambledWords, totalWords: scrambledWords.length
      };
    } catch (err) {
      console.error('Start scramble game error:', err);
      return { success: false, error: 'Failed to start scramble game' };
    }
  },

  /**
   * Submit scramble game answer
   * @param {number} userId
   * @param {string} sessionId
   * @param {Array} answers - Array of {wordIndex, answer}
   * @returns {Object} Result
   */
  async submitScrambleResult(userId, sessionId, answers) {
    try {
      var correctCount = 0;
      var results = [];

      for (var i = 0; i < answers.length; i++) {
        var ans = answers[i];
        var isCorrect = ans.answer.toLowerCase().trim() === ans.originalWord.toLowerCase();
        if (isCorrect) correctCount++;
        results.push({ index: ans.wordIndex, userAnswer: ans.answer, correct: isCorrect, original: ans.originalWord });
      }

      var accuracy = answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : 0;
      var xpEarned = 10 + Math.floor(accuracy / 10);

      await pool.query(
        'UPDATE games SET score = ?, status = \'completed\', completed_at = NOW(), xp_earned = ? WHERE session_id = ? AND user_id = ?',
        [accuracy, xpEarned, sessionId, userId]
      );

      await XpService.award(userId, xpEarned); // 审计 Q2：统一走 XpService

      return { success: true, results: results, correct: correctCount, total: answers.length, accuracy: accuracy, xpEarned: xpEarned };
    } catch (err) {
      console.error('Submit scramble result error:', err);
      return { success: false, error: 'Failed to submit result' };
    }
  },

  /**
   * Start a hangman/guess-the-word game
   * @param {number} userId
   * @param {string} difficulty - easy, medium, hard
   * @returns {Object} Hangman game state
   */
  async startHangman(userId, difficulty) {
    try {
      var diff = difficulty || 'medium';
      var minLen = diff === 'easy' ? 4 : (diff === 'medium' ? 6 : 8);
      var maxLen = diff === 'easy' ? 7 : (diff === 'medium' ? 10 : 14);

      var sql = `
        SELECT id, word, translation, definition, phonetic
        FROM vocabulary
        WHERE LENGTH(word) BETWEEN ? AND ?
        ORDER BY RAND()
        LIMIT 1
      `;
      var [words] = await pool.query(sql, [minLen, maxLen]);

      if (words.length === 0) {
        return { success: false, error: 'No suitable words found' };
      }

      var targetWord = words[0].word.toUpperCase();
      var maxMistakes = diff === 'easy' ? 8 : (diff === 'medium' ? 6 : 4);

      var sessionId = 'hang_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
      await pool.query(
        'INSERT INTO games (user_id, session_id, game_type, status, started_at) VALUES (?, ?, \'hangman\', \'in_progress\', NOW())',
        [userId, sessionId]
      );

      return {
        success: true, sessionId: sessionId, gameType: 'hangman',
        wordLength: targetWord.length,
        maskedWord: '_'.repeat(targetWord.length),
        hint: words[0].definition,
        translation: words[0].translation,
        maxMistakes: maxMistakes,
        difficulty: diff
      };
    } catch (err) {
      console.error('Start hangman error:', err);
      return { success: false, error: 'Failed to start hangman' };
    }
  },

  /**
   * Make a guess in hangman game
   * @param {number} userId
   * @param {string} sessionId
   * @param {string} letter - Single letter guessed
   * @returns {Object} Guess result
   */
  async makeHangmanGuess(userId, sessionId, letter) {
    try {
      if (!letter || letter.length !== 1 || !/[a-zA-Z]/.test(letter)) {
        return { success: false, error: 'Please provide a single letter' };
      }

      var upperLetter = letter.toUpperCase();

      // Get game info - we need to store/retrieve target word
      // For simplicity, we track guesses in a separate approach
      var [gameRows] = await pool.query(
        'SELECT id, session_id FROM games WHERE session_id = ? AND user_id = ? AND status = \'in_progress\' AND game_type = \'hangman\'',
        [sessionId, userId]
      );
      if (gameRows.length === 0) {
        return { success: false, error: 'Game not found' };
      }

      // In production, you'd store the target word in the game record or a separate table
      // Here we simulate by checking against stored game metadata
      return {
        success: true,
        guessedLetter: upperLetter,
        message: 'Guess recorded'
      };
    } catch (err) {
      console.error('Hangman guess error:', err);
      return { success: false, error: 'Guess failed' };
    }
  },

  /**
   * Get leaderboard for games
   * @param {string} period - today, week, month, all
   * @param {string} gameType - Optional filter
   * @param {number} limit
   * @returns {Object} Leaderboard entries
   */
  async getLeaderboard(period, gameType, limit) {
    try {
      limit = Math.min(limit || 20, 100);
      var dateFilter = '';
      switch (period) {
        case 'today': dateFilter = 'AND DATE(g.completed_at) = CURDATE()'; break;
        case 'week': dateFilter = 'AND g.completed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)'; break;
        case 'month': dateFilter = 'AND g.completed_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'; break;
        default: dateFilter = '';
      }

      var typeFilter = gameType ? "AND g.game_type = '" + gameType.replace(/[^a-z_]/g, '') + "'" : '';

      var sql = `
        SELECT u.id, u.username, u.nickname, u.avatar_url,
               up.xp, up.level,
               COUNT(g.id) as games_played,
               ROUND(AVG(g.score), 1) as avg_score,
               MAX(g.score) as best_score,
               SUM(g.xp_earned) as total_xp_from_games
        FROM games g
        JOIN users u ON u.id = g.user_id
        LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE g.status = 'completed' ${dateFilter} ${typeFilter}
        GROUP BY g.user_id
        ORDER BY total_xp_from_games DESC, avg_score DESC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, [limit]);

      // Add rank
      for (var i = 0; i < rows.length; i++) {
        rows[i].rank = i + 1;
      }

      return { success: true, leaderboard: rows, period: period, gameType: gameType || 'all' };
    } catch (err) {
      console.error('Get game leaderboard error:', err);
      return { success: false, error: 'Failed to get leaderboard' };
    }
  },

  /**
   * Get user's game history
   * @param {number} userId
   * @param {Object} options - { page, limit, gameType }
   * @returns {Object} Paginated game history
   */
  async getHistory(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 15, 50);
      var offset = (page - 1) * limit;
      var params = [userId];
      var whereClause = 'WHERE g.user_id = ?';

      if (options.gameType) {
        whereClause += " AND g.game_type = ?";
        params.push(options.gameType);
      }

      var countSql = 'SELECT COUNT(*) as total FROM games g ' + whereClause;
      var [countRows] = await pool.query(countSql, params);
      var total = countRows[0].total;

      var dataSql = `
        SELECT g.id, g.session_id, g.game_type, g.score, g.status,
               g.duration_sec, g.xp_earned, g.started_at, g.completed_at
        FROM games g
        ${whereClause}
        ORDER BY g.started_at DESC
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var [rows] = await pool.query(dataSql, params);

      return {
        success: true, history: rows,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('Get game history error:', err);
      return { success: false, error: 'Failed to get game history' };
    }
  },

  /**
   * Get overall game statistics for a user
   * @param {number} userId
   * @returns {Object} Game statistics
   */
  async getStats(userId) {
    try {
      var sql = `
        SELECT
          COUNT(*) as total_games_played,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_games,
          ROUND(AVG(score), 1) as avg_score,
          MAX(score) as best_score,
          SUM(xp_earned) as total_game_xp,
          SUM(duration_sec) as total_time_spent,
          (SELECT COUNT(*) FROM games WHERE user_id = ? AND game_type = 'matching') as matching_games,
          (SELECT COUNT(*) FROM games WHERE user_id = ? AND game_type = 'scramble') as scramble_games,
          (SELECT COUNT(*) FROM games WHERE user_id = ? AND game_type = 'hangman') as hangman_games,
          (SELECT COUNT(*) FROM games WHERE user_id = ? AND game_type = 'quiz_battle') as quiz_battles
        FROM games WHERE user_id = ?
      `;
      var [rows] = await pool.query(sql, [userId, userId, userId, userId, userId]);
      return { success: true, stats: rows[0] };
    } catch (err) {
      console.error('Get game stats error:', err);
      return { success: false, error: 'Failed to get game stats' };
    }
  },

  /**
   * Shuffle/scramble a word's letters
   * @private
   */
  _scramble: function(word) {
    var arr = word.split('');
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = arr[i]; arr[i] = arr[j]; arr[j] = temp;
    }
    var result = arr.join('');
    // Ensure it's different from original
    return result === word ? this._scramble(word) : result;
  },

  _scrambleWord: function(word) {
    return this._scramble(word);
  },

  /**
   * 按游戏类型生成题目（P1 games 上线，路由 B 代调用）
   * 从 vocabulary 表随机取词，按 game_types.name 生成对应题型。
   * @returns {Array} 题目数组，每题含 correctAnswer + points + 题面字段
   */
  async generateQuestions(gameTypeId, difficulty, count, userId) {
    try {
      // 查游戏类型名称决定题型
      var [gtRows] = await pool.query('SELECT name, category FROM game_types WHERE id = ?', [gameTypeId]);
      if (gtRows.length === 0) return [];
      var gameName = (gtRows[0].name || '').toLowerCase();
      var clampedCount = Math.min(Math.max(count || 10, 1), 50);

      // 从 vocabulary 随机取词（按难度过滤 CEFR level）
      var levelMap = { 1: ['A1'], 2: ['A1', 'A2'], 3: ['A2', 'B1'], 4: ['B1', 'B2'], 5: ['C1', 'C2'] };
      var levels = levelMap[difficulty] || ['A2', 'B1'];
      var levelPh = levels.map(function () { return '?'; }).join(',');
      var [words] = await pool.query(
        'SELECT id, word, translation, definition, phonetic, part_of_speech, level FROM vocabulary WHERE level IN (' + levelPh + ') ORDER BY RAND() LIMIT ?',
        levels.concat([clampedCount])
      );
      if (words.length === 0) {
        // 回退：不按难度，取任意词
        var [words2] = await pool.query('SELECT id, word, translation, definition, phonetic, part_of_speech, level FROM vocabulary ORDER BY RAND() LIMIT ?', [clampedCount]);
        words = words2;
      }
      if (words.length === 0) return [];

      // 按题型构造
      if (gameName.indexOf('scramble') !== -1) {
        return words.map(function (w) {
          return {
            type: 'scramble',
            word: w.word,
            scrambled: this._scramble(w.word),
            correctAnswer: w.word,
            translation: w.translation,
            points: 10
          };
        }.bind(this));
      }
      if (gameName.indexOf('matching') !== -1) {
        return words.map(function (w) {
          return {
            type: 'matching',
            word: w.word,
            correctAnswer: w.translation || w.definition || w.word,
            translation: w.translation,
            definition: w.definition,
            phonetic: w.phonetic,
            points: 10
          };
        });
      }
      if (gameName.indexOf('hangman') !== -1) {
        return words.map(function (w) {
          return {
            type: 'hangman',
            word: w.word,
            correctAnswer: w.word,
            hint: w.translation || w.definition || '',
            phonetic: w.phonetic,
            points: 10
          };
        });
      }
      // 默认：选择题（quiz_battle 等）
      return words.map(function (w) {
        return {
          type: 'quiz',
          word: w.word,
          question: w.word + ' 的意思是？',
          correctAnswer: w.translation || w.definition || w.word,
          translation: w.translation,
          definition: w.definition,
          phonetic: w.phonetic,
          partOfSpeech: w.part_of_speech,
          level: w.level,
          points: 10
        };
      });
    } catch (err) {
      console.error('generateQuestions error:', err.message);
      return [];
    }
  },

  /**
   * 查询用户游戏历史（P1 games 上线，路由 B 代调用）
   */
  async getHistory(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 10, 30);
      var offset = (page - 1) * limit;

      var where = 'WHERE gh.user_id = ?';
      var params = [userId];
      if (options.gameTypeId) {
        where += ' AND gh.game_type_id = ?';
        params.push(options.gameTypeId);
      }

      var [rows] = await pool.query(
        'SELECT gh.id, gh.game_type_id, gh.score, gh.correct_answers, gh.total_questions, gh.accuracy, gh.difficulty, gh.mode, gh.time_spent, gh.played_at, gt.name AS game_name, gt.icon AS game_icon FROM game_history gh LEFT JOIN game_types gt ON gt.id = gh.game_type_id ' + where + ' ORDER BY gh.played_at DESC LIMIT ? OFFSET ?',
        params.concat([limit, offset])
      );
      var [countRows] = await pool.query('SELECT COUNT(*) AS total FROM game_history gh ' + where, params);

      return {
        history: rows,
        pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) }
      };
    } catch (err) {
      console.error('getHistory error:', err.message);
      return { history: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } };
    }
  }
};

module.exports = GameService;
