var pool = require('../config/database');
var XpService = require('./xp.service');

/**
 * ListeningService — B 代实现，与 routes/listening.js 契约对齐（schema 018）。
 *
 * 口径约定（全模块唯一）：
 * - 听写比对统一走 _compareTranscripts（词序对齐的词级比对）；
 * - XP 统一走 XpService.award，禁止直写 user_profiles：
 *     · 理解题提交 submitAnswers:      xp = 10 + floor(accuracy/10) * 2   （10~30）
 *     · 听写提交 submitDictation:      xp = max(2, round(accuracy/10))    （2~10）
 * - LIMIT/OFFSET 一律经 parseInt 钳制后内联，不做占位符绑定
 *   （mysql2 execute 数字绑定 LIMIT 报 ER_WRONG_ARGUMENTS，见 block4 复盘）。
 */

var LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
var SORT_COLUMNS = { created_at: 'd.created_at', title: 'd.title', duration: 'd.duration', difficulty: 'd.difficulty' };

// 同一 (userId, itemId) 每日理解题提交 XP 上限（审计 🟡-2）：第 21 次起仍判分但不发 XP
var DAILY_SUBMIT_XP_LIMIT = 20;

function clampInt(value, min, max, fallback) {
  var n = parseInt(value, 10);
  if (isNaN(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

function parseJsonField(text, fallback) {
  if (text === null || text === undefined) return fallback;
  try {
    var parsed = JSON.parse(text);
    return parsed === null ? fallback : parsed;
  } catch (err) {
    return fallback;
  }
}

var ListeningService = {

  /**
   * 对话列表（GET /dialogues）
   * @returns {Object} { dialogues, pagination }
   */
  async listDialogues(userId, options) {
    try {
      var page = clampInt(options.page, 1, 100000, 1);
      var limit = clampInt(options.limit, 1, 50, 10);
      var offset = (page - 1) * limit;

      var conditions = [];
      var params = [];
      if (options.level && LEVELS.indexOf(options.level) !== -1) {
        conditions.push('d.level = ?'); params.push(options.level);
      }
      if (options.category) {
        conditions.push('d.category = ?'); params.push(options.category);
      }
      var difficulty = options.difficulty === null || options.difficulty === undefined || options.difficulty === ''
        ? null : parseInt(options.difficulty, 10);
      if (difficulty !== null && !isNaN(difficulty) && difficulty >= 1 && difficulty <= 3) {
        conditions.push('d.difficulty = ?'); params.push(difficulty);
      }
      var whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
      var countParams = params.slice();

      var sortColumn = SORT_COLUMNS[options.sortBy] || SORT_COLUMNS.created_at;
      var sortOrder = options.sortOrder === 'asc' ? 'ASC' : 'DESC';

      var countSql = 'SELECT COUNT(*) AS total FROM listening_dialogues d ' + whereClause;
      var [countRows] = await pool.query(countSql, countParams);
      var total = countRows[0].total;

      var dataSql =
        'SELECT d.id, d.title, d.level, d.category, d.difficulty, d.duration, d.play_count, d.created_at, ' +
        '(SELECT COUNT(*) FROM listening_questions q WHERE q.item_type = \'dialogue\' AND q.item_id = d.id) AS question_count, ' +
        'lc.status AS user_status, lc.best_score AS user_best_score, lc.attempts AS user_attempts ' +
        'FROM listening_dialogues d ' +
        'LEFT JOIN listening_completions lc ON lc.dialogue_id = d.id AND lc.user_id = ? ' +
        whereClause + ' ' +
        'ORDER BY ' + sortColumn + ' ' + sortOrder + ' ' +
        'LIMIT ' + limit + ' OFFSET ' + offset;
      var [rows] = await pool.query(dataSql, params.concat([userId]));

      return {
        dialogues: rows,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('List listening dialogues error:', err);
      throw err;
    }
  },

  /**
   * 对话详情（GET /dialogues/:id），剥掉 correct_index 不下发
   * @returns {Object} { success, notFound?, message?, data }
   */
  async getDialogueDetail(userId, dialogueId) {
    try {
      var [rows] = await pool.query(
        'SELECT d.*, lc.status AS user_status, lc.best_score AS user_best_score, ' +
        'lc.attempts AS user_attempts, lc.last_practiced AS user_last_practiced ' +
        'FROM listening_dialogues d ' +
        'LEFT JOIN listening_completions lc ON lc.dialogue_id = d.id AND lc.user_id = ? ' +
        'WHERE d.id = ?',
        [userId, dialogueId]
      );
      if (rows.length === 0) {
        return { success: false, notFound: true, message: '听力对话不存在' };
      }

      var dialogue = rows[0];
      var [questionRows] = await pool.query(
        'SELECT id, question_text, options, order_index FROM listening_questions ' +
        'WHERE item_type = \'dialogue\' AND item_id = ? ORDER BY order_index ASC',
        [dialogueId]
      );

      await pool.query('UPDATE listening_dialogues SET play_count = play_count + 1 WHERE id = ?', [dialogueId]);

      var questions = questionRows.map(function (q) {
        return {
          id: q.id,
          questionText: q.question_text,
          options: parseJsonField(q.options, []),
          orderIndex: q.order_index
        };
      });

      var data = {
        id: dialogue.id,
        title: dialogue.title,
        level: dialogue.level,
        category: dialogue.category,
        difficulty: dialogue.difficulty,
        duration: dialogue.duration,
        lines: parseJsonField(dialogue.dialogue_lines, []),
        translation: dialogue.translation,
        keyPhrases: parseJsonField(dialogue.key_phrases, []),
        questions: questions,
        userProgress: {
          status: dialogue.user_status,
          bestScore: dialogue.user_best_score,
          attempts: dialogue.user_attempts,
          lastPracticed: dialogue.user_last_practiced
        }
      };
      return { success: true, data: data };
    } catch (err) {
      console.error('Get listening dialogue detail error:', err);
      throw err;
    }
  },

  /**
   * 短文/听写材料列表（GET /scripts）
   * @returns {Object} { scripts, pagination }
   */
  async listScripts(userId, options) {
    try {
      var page = clampInt(options.page, 1, 100000, 1);
      var limit = clampInt(options.limit, 1, 50, 10);
      var offset = (page - 1) * limit;

      var conditions = [];
      var params = [];
      if (options.level && LEVELS.indexOf(options.level) !== -1) {
        conditions.push('s.level = ?'); params.push(options.level);
      }
      if (options.category) {
        conditions.push('s.category = ?'); params.push(options.category);
      }
      var whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
      var countParams = params.slice();

      var countSql = 'SELECT COUNT(*) AS total FROM listening_scripts s ' + whereClause;
      var [countRows] = await pool.query(countSql, countParams);
      var total = countRows[0].total;

      var dataSql =
        'SELECT s.id, s.title, s.level, s.category, s.difficulty, s.duration, s.play_count, s.created_at, ' +
        '(SELECT COUNT(*) FROM script_paragraphs p WHERE p.script_id = s.id) AS paragraph_count, ' +
        '(SELECT COUNT(*) FROM listening_questions q WHERE q.item_type = \'script\' AND q.item_id = s.id) AS question_count, ' +
        'sc.status AS user_status, sc.best_score AS user_best_score, sc.attempts AS user_attempts ' +
        'FROM listening_scripts s ' +
        'LEFT JOIN script_completions sc ON sc.script_id = s.id AND sc.user_id = ? ' +
        whereClause + ' ' +
        'ORDER BY s.created_at DESC ' +
        'LIMIT ' + limit + ' OFFSET ' + offset;
      var [rows] = await pool.query(dataSql, params.concat([userId]));

      return {
        scripts: rows,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('List listening scripts error:', err);
      throw err;
    }
  },

  /**
   * 短文详情含段落与题目（GET /scripts/:id），题目剥掉 correct_index
   * @returns {Object} { success, notFound?, message?, data }
   */
  async getScriptDetail(userId, scriptId) {
    try {
      var [rows] = await pool.query(
        'SELECT s.*, sc.status AS user_status, sc.best_score AS user_best_score, ' +
        'sc.attempts AS user_attempts, sc.last_practiced AS user_last_practiced ' +
        'FROM listening_scripts s ' +
        'LEFT JOIN script_completions sc ON sc.script_id = s.id AND sc.user_id = ? ' +
        'WHERE s.id = ?',
        [userId, scriptId]
      );
      if (rows.length === 0) {
        return { success: false, notFound: true, message: '听力短文不存在' };
      }

      var script = rows[0];
      var [paragraphRows] = await pool.query(
        'SELECT id, paragraph_order, speaker, english_text, cn_text FROM script_paragraphs ' +
        'WHERE script_id = ? ORDER BY paragraph_order ASC',
        [scriptId]
      );
      var [questionRows] = await pool.query(
        'SELECT id, question_text, options, order_index FROM listening_questions ' +
        'WHERE item_type = \'script\' AND item_id = ? ORDER BY order_index ASC',
        [scriptId]
      );

      await pool.query('UPDATE listening_scripts SET play_count = play_count + 1 WHERE id = ?', [scriptId]);

      var questions = questionRows.map(function (q) {
        return {
          id: q.id,
          questionText: q.question_text,
          options: parseJsonField(q.options, []),
          orderIndex: q.order_index
        };
      });

      var data = {
        id: script.id,
        title: script.title,
        level: script.level,
        category: script.category,
        difficulty: script.difficulty,
        duration: script.duration,
        paragraphs: paragraphRows,
        questions: questions,
        userProgress: {
          status: script.user_status,
          bestScore: script.user_best_score,
          attempts: script.user_attempts,
          lastPracticed: script.user_last_practiced
        }
      };
      return { success: true, data: data };
    } catch (err) {
      console.error('Get listening script detail error:', err);
      throw err;
    }
  },

  /**
   * 理解题提交（POST /submit，itemType = dialogue | script）
   * 判分 + completions upsert（attempts 累加、best_score 取 GREATEST）+ XpService 发 XP。
   * @returns {Object} { success, notFound?, message?, data }
   */
  async submitAnswers(userId, itemType, itemId, answers, timeSpent) {
    var conn;
    try {
      var table = itemType === 'dialogue' ? 'listening_dialogues' : 'listening_scripts';
      var completionTable = itemType === 'dialogue' ? 'listening_completions' : 'script_completions';
      var fkColumn = itemType === 'dialogue' ? 'dialogue_id' : 'script_id';

      conn = await pool.getConnection();
      await conn.beginTransaction();

      var [itemRows] = await conn.query('SELECT id, title, level FROM ' + table + ' WHERE id = ?', [itemId]);
      if (itemRows.length === 0) {
        await conn.rollback();
        return { success: false, notFound: true, message: itemType === 'dialogue' ? '听力对话不存在' : '听力短文不存在' };
      }

      // 每日提交计数（审计 🟡-2，XP 防刷）：同一 (userId, itemId) 当日已提交次数，
      // 超过 20 次后（第 21 次起）仍判分仍落库但不发 XP。一条 COUNT 查询实现。
      var [attemptRows] = await conn.query(
        "SELECT COUNT(*) AS cnt FROM learning_activities " +
        "WHERE user_id = ? AND activity_type = 'comprehension' AND item_type = ? AND item_id = ? " +
        "AND created_at >= CURDATE()",
        [userId, itemType === 'dialogue' ? 'listening_dialogue' : 'listening_script', itemId]
      );
      var xpCapped = !!(attemptRows[0] && Number(attemptRows[0].cnt) >= DAILY_SUBMIT_XP_LIMIT);

      var [questionRows] = await conn.query(
        'SELECT id, correct_index, options FROM listening_questions WHERE item_type = ? AND item_id = ?',
        [itemType, itemId]
      );
      var questionMap = {};
      for (var qi = 0; qi < questionRows.length; qi++) {
        questionMap[questionRows[qi].id] = questionRows[qi];
      }

      var results = [];
      var correctCount = 0;
      for (var i = 0; i < answers.length; i++) {
        var ans = answers[i];
        var questionId = parseInt(ans.questionId, 10);
        var question = questionMap[questionId];
        var userIndex = parseInt(ans.answer, 10);
        var isCorrect = question ? userIndex === question.correct_index : false;
        if (isCorrect) correctCount++;

        // 审计 🟡-2（答案泄露）：响应只保留对错与用户答案，不下发 correctIndex/correctAnswer
        // ——前端逐题回顾只需要对错；详情端点本就不含答案，提交端点补齐同口径。
        results.push({
          questionId: questionId,
          userAnswer: ans.answer,
          correct: isCorrect
        });
      }

      var totalQuestions = answers.length;
      var accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
      var timeSpentSec = clampInt(timeSpent, 0, 86400, 0);

      var upsertSql =
        'INSERT INTO ' + completionTable + ' (user_id, ' + fkColumn + ', status, score, accuracy, attempts, best_score, time_spent, last_practiced) ' +
        'VALUES (?, ?, \'completed\', ?, ?, 1, ?, ?, NOW()) ' +
        'ON DUPLICATE KEY UPDATE attempts = attempts + 1, score = VALUES(score), accuracy = VALUES(accuracy), ' +
        'best_score = GREATEST(best_score, VALUES(score)), status = \'completed\', last_practiced = NOW(), ' +
        'time_spent = time_spent + VALUES(time_spent)';
      await conn.query(upsertSql, [userId, itemId, accuracy, accuracy, accuracy, timeSpentSec]);

      await conn.query(
        'INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) ' +
        'VALUES (?, \'comprehension\', ?, ?, ?, NOW())',
        [userId, itemType === 'dialogue' ? 'listening_dialogue' : 'listening_script', itemId,
          JSON.stringify({ accuracy: accuracy, correct: correctCount, total: totalQuestions })]
      );

      await conn.commit();

      // XP 在事务外统一走 XpService（pool 连接会脱离事务）；
      // 超每日上限（审计 🟡-2）：仍返回判分结果，但 xpEarned 归零不发 XP
      var xpEarned = xpCapped ? 0 : 10 + Math.floor(accuracy / 10) * 2;
      if (!xpCapped) {
        await XpService.award(userId, xpEarned);
      }

      return {
        success: true,
        data: {
          results: results,
          summary: {
            totalQuestions: totalQuestions,
            correct: correctCount,
            accuracy: accuracy,
            xpEarned: xpEarned
          }
        }
      };
    } catch (err) {
      console.error('Submit listening answers error:', err);
      if (conn) { try { await conn.rollback(); } catch (rbErr) { /* rollback 失败仅记日志 */ } }
      throw err;
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * 听写提交（POST /dictation 的实现体）
   * 比对统一 _compareTranscripts；/dictation 的 XP 口径（max(2, acc/10)）保留但走 XpService。
   * @returns {Object} { success, notFound?, message?, data }
   */
  async submitDictation(userId, scriptId, paragraphIndex, userText, timeSpent) {
    try {
      var [paragraphRows] = await pool.query(
        'SELECT english_text FROM script_paragraphs WHERE script_id = ? AND paragraph_order = ?',
        [scriptId, paragraphIndex]
      );
      if (paragraphRows.length === 0) {
        return { success: false, notFound: true, message: '段落不存在' };
      }

      var correctText = paragraphRows[0].english_text;
      var comparison = this._compareTranscripts(correctText, userText);
      var accuracy = comparison.total > 0 ? Math.round((comparison.match / comparison.total) * 100) : 0;
      var timeSpentSec = clampInt(timeSpent, 0, 86400, 0);

      await pool.query(
        'INSERT INTO dictation_results (user_id, script_id, paragraph_index, user_text, correct_text, accuracy, correct_count, total_words, time_spent, created_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
        [userId, scriptId, paragraphIndex, userText, correctText, accuracy, comparison.match, comparison.total, timeSpentSec]
      );

      await pool.query(
        'INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) ' +
        'VALUES (?, \'dictation\', \'listening_script\', ?, ?, NOW())',
        [userId, scriptId, JSON.stringify({ accuracy: accuracy, correctCount: comparison.match, totalWords: comparison.total })]
      );

      var xpEarned = Math.max(2, Math.round(accuracy / 10));
      await XpService.award(userId, xpEarned);

      return {
        success: true,
        data: {
          message: '听写结果已保存',
          accuracy: accuracy,
          correctCount: comparison.match,
          totalWords: comparison.total,
          xpEarned: xpEarned,
          wordResults: comparison.wordResults
        }
      };
    } catch (err) {
      console.error('Submit listening dictation error:', err);
      throw err;
    }
  },

  /**
   * 听力统计（GET /stats，含原路由内的时长富化与分族最高分；
   * 原 UNION ALL 第二分支缺 SELECT 的语法错误一并修复）
   * @returns {Object} { success, data }
   */
  async getUserStats(userId) {
    try {
      var [dialogueRows] = await pool.query(
        "SELECT COUNT(*) AS completions, COALESCE(SUM(attempts), 0) AS attempts, " +
        "COALESCE(ROUND(AVG(score), 1), 0) AS avg_score, COALESCE(ROUND(AVG(accuracy), 1), 0) AS avg_accuracy " +
        "FROM listening_completions WHERE user_id = ? AND status = 'completed'",
        [userId]
      );
      var [scriptRows] = await pool.query(
        "SELECT COUNT(*) AS completions, COALESCE(SUM(attempts), 0) AS attempts, " +
        "COALESCE(ROUND(AVG(score), 1), 0) AS avg_score, COALESCE(ROUND(AVG(accuracy), 1), 0) AS avg_accuracy " +
        "FROM script_completions WHERE user_id = ? AND status = 'completed'",
        [userId]
      );
      var [dictationRows] = await pool.query(
        'SELECT COUNT(*) AS completions, COALESCE(ROUND(AVG(accuracy), 1), 0) AS avg_accuracy ' +
        'FROM dictation_results WHERE user_id = ?',
        [userId]
      );
      var [dialogueDurationRows] = await pool.query(
        "SELECT COALESCE(SUM(d.duration), 0) AS dialogue_duration FROM listening_dialogues d " +
        "INNER JOIN listening_completions lc ON lc.dialogue_id = d.id " +
        "WHERE lc.user_id = ? AND lc.status = 'completed'",
        [userId]
      );
      var [scriptDurationRows] = await pool.query(
        "SELECT COALESCE(SUM(ls.duration), 0) AS script_duration FROM listening_scripts ls " +
        "INNER JOIN script_completions sc ON sc.script_id = ls.id " +
        "WHERE sc.user_id = ? AND sc.status = 'completed'",
        [userId]
      );
      var [bestScoreRows] = await pool.query(
        "(SELECT 'dialogue' AS type, MAX(lc.best_score) AS best_score FROM listening_completions lc WHERE lc.user_id = ?) " +
        "UNION ALL (SELECT 'script' AS type, MAX(sc.best_score) AS best_score FROM script_completions sc WHERE sc.user_id = ?)",
        [userId, userId]
      );

      // SUM() 在 mysql2 里返回字符串，必须 Number() 强转，否则 "35"+"45"="3545"
      var totalSeconds = Number(dialogueDurationRows[0].dialogue_duration || 0) +
        Number(scriptDurationRows[0].script_duration || 0);

      return {
        success: true,
        data: {
          dialoguesCompleted: dialogueRows[0].completions,
          dialogueAttempts: dialogueRows[0].attempts,
          dialoguesAvgScore: dialogueRows[0].avg_score,
          dialoguesAvgAccuracy: dialogueRows[0].avg_accuracy,
          scriptsCompleted: scriptRows[0].completions,
          scriptAttempts: scriptRows[0].attempts,
          scriptsAvgScore: scriptRows[0].avg_score,
          scriptsAvgAccuracy: scriptRows[0].avg_accuracy,
          dictationsCompleted: dictationRows[0].completions,
          dictationsAvgAccuracy: dictationRows[0].avg_accuracy,
          totalListeningMinutes: Math.round(totalSeconds / 60),
          bestScoresByType: bestScoreRows
        }
      };
    } catch (err) {
      console.error('Get listening stats error:', err);
      throw err;
    }
  },

  /**
   * 练习历史（GET /history 的实现体；修复原路由 UNION 第二分支缺 SELECT 的语法错误）
   * @returns {Object} { history, pagination }
   */
  async getHistory(userId, options) {
    try {
      var page = clampInt(options.page, 1, 100000, 1);
      var limit = clampInt(options.limit, 1, 50, 15);
      var offset = (page - 1) * limit;
      var type = options.type === 'dialogue' || options.type === 'script' ? options.type : '';

      var dialogueFilter = type === '' || type === 'dialogue';
      var scriptFilter = type === '' || type === 'script';

      var unionParts = [];
      var unionParams = [];
      if (dialogueFilter) {
        unionParts.push(
          "(SELECT 'dialogue' AS type, lc.dialogue_id AS item_id, d.title, lc.score, lc.accuracy, lc.attempts, lc.last_practiced AS date " +
          'FROM listening_completions lc INNER JOIN listening_dialogues d ON d.id = lc.dialogue_id WHERE lc.user_id = ?)'
        );
        unionParams.push(userId);
      }
      if (scriptFilter) {
        unionParts.push(
          "(SELECT 'script' AS type, sc.script_id AS item_id, s.title, sc.score, sc.accuracy, sc.attempts, sc.last_practiced AS date " +
          'FROM script_completions sc INNER JOIN listening_scripts s ON s.id = sc.script_id WHERE sc.user_id = ?)'
        );
        unionParams.push(userId);
      }
      if (unionParts.length === 0) {
        return { history: [], pagination: { page: page, limit: limit, total: 0, totalPages: 0 } };
      }

      var historySql = unionParts.join(' UNION ALL ') + ' ORDER BY date DESC LIMIT ' + limit + ' OFFSET ' + offset;
      var [history] = await pool.query(historySql, unionParams);

      var total = 0;
      if (dialogueFilter) {
        var [dcRows] = await pool.query(
          'SELECT COUNT(*) AS cnt FROM listening_completions WHERE user_id = ?', [userId]);
        total += dcRows[0].cnt;
      }
      if (scriptFilter) {
        var [scRows] = await pool.query(
          'SELECT COUNT(*) AS cnt FROM script_completions WHERE user_id = ?', [userId]);
        total += scRows[0].cnt;
      }

      return {
        history: history,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('Get listening history error:', err);
      throw err;
    }
  },

  /**
   * 词序对齐的词级听写比对（全模块唯一比对口径）
   * @returns {Object} { match, total, wordResults } — wordResults 元素: { index, expected, spoken, isCorrect }
   */
  _compareTranscripts: function (correct, user) {
    var correctWords = String(correct).toLowerCase().split(/\s+/).filter(function (w) { return w.length > 0; });
    var userWords = String(user).toLowerCase().split(/\s+/).filter(function (w) { return w.length > 0; });
    var strip = function (w) { return w.replace(/[^\w']/g, ''); };

    var matchCount = 0;
    var wordResults = [];
    var maxLen = Math.max(correctWords.length, userWords.length);
    for (var i = 0; i < maxLen; i++) {
      var expected = i < correctWords.length ? correctWords[i] : '';
      var spoken = i < userWords.length ? userWords[i] : '';
      var isMatch = expected !== '' && spoken !== '' && strip(expected) === strip(spoken);
      if (isMatch) matchCount++;
      wordResults.push({ index: i + 1, expected: expected, spoken: spoken, isCorrect: isMatch });
    }

    return { match: matchCount, total: correctWords.length, wordResults: wordResults };
  }
};

module.exports = ListeningService;
