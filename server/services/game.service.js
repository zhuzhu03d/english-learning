var pool = require('../config/database');

/**
 * GameService - 按游戏类型生成题目、查询游戏历史（P1 games 上线，路由 B 代调用）
 */
var GameService = {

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
