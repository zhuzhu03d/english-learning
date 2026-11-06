/**
 * GameService — 自 server/services/game.service.js 移植（Wave1-泳道①）。
 * 按游戏类型生成题目、查询游戏历史（P1 games 上线，路由 B 代调用）。
 *
 * 移植差异：
 *   - pool 依赖删除，全部函数加 db 首参（D1 shim）
 *   - ORDER BY RAND() → RANDOM()
 *   - 另含自 server/services/leaderboard.service.js 内联的 getLeaderboard
 *     （排行榜服务整体属后续泳道，此处仅 /api/games/leaderboard 所需切片；
 *     DATE_SUB(NOW(), INTERVAL n DAY) → datetime('now', '-n days')）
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
  async generateQuestions(db, gameTypeId, difficulty, count, userId) {
    try {
      // 查游戏类型名称决定题型
      var gtRows = (await db.execute('SELECT name, category FROM game_types WHERE id = ?', [gameTypeId]))[0];
      if (gtRows.length === 0) return [];
      var gameName = (gtRows[0].name || '').toLowerCase();
      var clampedCount = Math.min(Math.max(count || 10, 1), 50);

      // 从 vocabulary 随机取词（按难度过滤 CEFR level）
      var levelMap = { 1: ['A1'], 2: ['A1', 'A2'], 3: ['A2', 'B1'], 4: ['B1', 'B2'], 5: ['C1', 'C2'] };
      var levels = levelMap[difficulty] || ['A2', 'B1'];
      var levelPh = levels.map(function () { return '?'; }).join(',');
      var words = (await db.execute(
        'SELECT id, word, translation, definition, phonetic, part_of_speech, level FROM vocabulary WHERE level IN (' + levelPh + ') ORDER BY RANDOM() LIMIT ?',
        levels.concat([clampedCount])
      ))[0];
      if (words.length === 0) {
        // 回退：不按难度，取任意词
        var words2 = (await db.execute('SELECT id, word, translation, definition, phonetic, part_of_speech, level FROM vocabulary ORDER BY RANDOM() LIMIT ?', [clampedCount]))[0];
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
  async getHistory(db, userId, options) {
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

      var rows = (await db.execute(
        'SELECT gh.id, gh.game_type_id, gh.score, gh.correct_answers, gh.total_questions, gh.accuracy, gh.difficulty, gh.mode, gh.time_spent, gh.played_at, gt.name AS game_name, gt.icon AS game_icon FROM game_history gh LEFT JOIN game_types gt ON gt.id = gh.game_type_id ' + where + ' ORDER BY gh.played_at DESC LIMIT ? OFFSET ?',
        params.concat([limit, offset])
      ))[0];
      var countRows = (await db.execute('SELECT COUNT(*) AS total FROM game_history gh ' + where, params))[0];

      return {
        history: rows,
        pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) }
      };
    } catch (err) {
      console.error('getHistory error:', err.message);
      return { history: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } };
    }
  },

  /**
   * 游戏排行榜（自 server/services/leaderboard.service.js 的 getLeaderboard 内联）。
   * weekly/monthly 过滤：DATE_SUB(NOW(), INTERVAL n DAY) → datetime('now', '-n days')。
   */
  async getLeaderboard(db, options) {
    try {
      var limit = Math.min(Math.max(options.limit || 20, 1), 100);
      var period = options.period || 'all';

      var where = '';
      var params = [];
      if (period === 'weekly') {
        where += " AND gh.played_at >= datetime('now', '-7 days')";
      } else if (period === 'monthly') {
        where += " AND gh.played_at >= datetime('now', '-30 days')";
      }
      if (options.gameTypeId) {
        where += ' AND gh.game_type_id = ?';
        params.push(options.gameTypeId);
      }

      var sql =
        'SELECT u.id, u.username, up.nickname, up.avatar_emoji, up.level, ' +
        'up.anonymous_leaderboard, ' +
        'COUNT(*) AS games_played, ' +
        'COALESCE(SUM(gh.score), 0) AS total_score, ' +
        'MAX(gh.score) AS best_score, ' +
        'ROUND(AVG(gh.score), 1) AS avg_score, ' +
        'ROUND(AVG(gh.accuracy), 1) AS avg_accuracy ' +
        'FROM game_history gh ' +
        'JOIN users u ON u.id = gh.user_id ' +
        'LEFT JOIN user_profiles up ON up.user_id = u.id ' +
        'WHERE 1=1 ' + where + ' ' +
        'GROUP BY u.id ' +
        'ORDER BY total_score DESC, avg_accuracy DESC ' +
        'LIMIT ?';
      params.push(limit);
      var rows = (await db.execute(sql, params))[0];

      var leaderboard = [];
      for (var i = 0; i < rows.length; i++) {
        var anon = !!rows[i].anonymous_leaderboard;
        leaderboard.push({
          rank: i + 1,
          userId: anon ? null : rows[i].id,
          username: anon ? '匿名用户' : rows[i].username,
          nickname: anon ? null : rows[i].nickname,
          avatarEmoji: rows[i].avatar_emoji,
          level: rows[i].level,
          gamesPlayed: rows[i].games_played,
          totalScore: rows[i].total_score,
          bestScore: rows[i].best_score,
          avgScore: parseFloat(rows[i].avg_score) || 0,
          avgAccuracy: parseFloat(rows[i].avg_accuracy) || 0,
          isCurrentUser: rows[i].id === options.userId
        });
      }

      return {
        success: true,
        leaderboard: leaderboard,
        period: period,
        gameTypeId: options.gameTypeId || null,
        totalEntries: leaderboard.length
      };
    } catch (err) {
      console.error('Get game leaderboard error:', err);
      return { success: false, error: 'Failed to get leaderboard' };
    }
  }
};

module.exports = GameService;
