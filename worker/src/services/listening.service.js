'use strict';

/* ===== ListeningService — 自 server/services/listening.service.js 移植（D1 版）=====
 * 行为对齐准绳：server/tests/listening.service.test.js 断言（HTTP 契约与响应键不变）。
 *
 * 与旧栈差异（D1 无交互式事务，按 state-writer 范式重设计，PLAN §二.2）：
 *  - pool → db 注入（config/database createDb 产物），方法签名统一 (db, userId, ...)；
 *  - submitAnswers 旧「conn 事务」拆为：读阶段（item 存在 / 当日提交计数 / 题目答案）
 *    全部 db.execute → 判分在 JS 完成 → 写阶段一次 db.d1.batch 原子写
 *    completions upsert（汇总）+ learning_activities（明细）。重复提交语义由
 *    UNIQUE(user_id, dialogue_id|script_id) + ON CONFLICT DO UPDATE 承担：
 *    attempts 累加、score/accuracy 取本次、best_score 取 MAX(=GREATEST)、time_spent 累加；
 *  - submitDictation 旧为两条独立 INSERT（无事务），收敛进单次 batch（原子性只增不减）；
 *  - XP 统一走 XpService.award(db, userId, amount)，口径不变：
 *      理解题  10 + floor(accuracy/10) * 2（同 (user,item) 当日第 21 次起 XP=0，仍判分落库）
 *      听写    max(2, round(accuracy/10))
 *  - 方言改写：NOW()→datetime('now')；CURDATE()→date('now')；
 *    GREATEST(a,b)→MAX(a,b)；ON DUPLICATE KEY→ON CONFLICT(...) DO UPDATE；
 *    LIMIT/OFFSET 仍钳制后内联（D1 原生支持绑定，但保持与旧栈逐字对齐的 SQL 形态）；
 *    mysql2 的 SUM 字符串陷阱不复存在（D1 返回 number），Number() 强转保留为无害兜底。
 */

var XpService = require('./xp.service');
var { beijingTodayUtcStart } = require('../utils/sqlite-date');

var LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
var SORT_COLUMNS = { created_at: 'd.created_at', title: 'd.title', duration: 'd.duration', difficulty: 'd.difficulty' };

// 同一 (userId, itemId) 每日理解题提交 XP 上限（审计 🟡-2）：第 21 次起仍判分但不发 XP
var DAILY_SUBMIT_XP_LIMIT = 20;

// 听写每日发 XP 的提交条数上限（审计 🟡-2 同款补齐（Workflow 猎扫））：
// 以提交次数代理 XP 额度——单次 XP = max(2, round(acc/10)) ∈ [2,10]，典型均值 ≈4，
// 8 次 ≈ 30 XP/日；第 9 次起仍判分仍落库仍回显但不发 XP（comprehension xpCapped 同款）。
// 日界：北京（UTC+8），cutoff = beijingTodayUtcStart()。
var DAILY_DICTATION_XP_LIMIT = 8;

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
  async listDialogues(db, userId, options) {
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
    var countRows = await db.execute(countSql, countParams);
    var total = countRows[0][0].total;

    var dataSql =
      'SELECT d.id, d.title, d.level, d.category, d.difficulty, d.duration, d.play_count, d.created_at, ' +
      '(SELECT COUNT(*) FROM listening_questions q WHERE q.item_type = \'dialogue\' AND q.item_id = d.id) AS question_count, ' +
      'lc.status AS user_status, lc.best_score AS user_best_score, lc.attempts AS user_attempts ' +
      'FROM listening_dialogues d ' +
      'LEFT JOIN listening_completions lc ON lc.dialogue_id = d.id AND lc.user_id = ? ' +
      whereClause + ' ' +
      'ORDER BY ' + sortColumn + ' ' + sortOrder + ' ' +
      'LIMIT ' + limit + ' OFFSET ' + offset;
    // 绑定顺序对齐 SQL 占位符：lc.user_id = ?（JOIN 段）在 WHERE 段之前出现，
    // 故 userId 必须排最前（旧栈 params.concat([userId]) 在带过滤时错位——潜在缺陷，
    // 旧测试未覆盖"过滤+数据查询"组合，本移植按占位符顺序修正并在 worker 测试钉死）
    var rows = await db.execute(dataSql, [userId].concat(params));

    return {
      dialogues: rows[0],
      pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
    };
  },

  /**
   * 对话详情（GET /dialogues/:id），剥掉 correct_index 不下发
   * @returns {Object} { success, notFound?, message?, data }
   */
  async getDialogueDetail(db, userId, dialogueId) {
    var rows = await db.execute(
      'SELECT d.*, lc.status AS user_status, lc.best_score AS user_best_score, ' +
      'lc.attempts AS user_attempts, lc.last_practiced AS user_last_practiced ' +
      'FROM listening_dialogues d ' +
      'LEFT JOIN listening_completions lc ON lc.dialogue_id = d.id AND lc.user_id = ? ' +
      'WHERE d.id = ?',
      [userId, dialogueId]
    );
    if (rows[0].length === 0) {
      return { success: false, notFound: true, message: '听力对话不存在' };
    }

    var dialogue = rows[0][0];
    var questionRows = await db.execute(
      'SELECT id, question_text, options, order_index FROM listening_questions ' +
      'WHERE item_type = \'dialogue\' AND item_id = ? ORDER BY order_index ASC',
      [dialogueId]
    );

    await db.execute('UPDATE listening_dialogues SET play_count = play_count + 1 WHERE id = ?', [dialogueId]);

    var questions = questionRows[0].map(function (q) {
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
  },

  /**
   * 短文/听写材料列表（GET /scripts）
   * @returns {Object} { scripts, pagination }
   */
  async listScripts(db, userId, options) {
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
    var countRows = await db.execute(countSql, countParams);
    var total = countRows[0][0].total;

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
    // 同 listDialogues：JOIN 段占位符在前，userId 绑定最前（旧栈错位修正）
    var rows = await db.execute(dataSql, [userId].concat(params));

    return {
      scripts: rows[0],
      pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
    };
  },

  /**
   * 短文详情含段落与题目（GET /scripts/:id），题目剥掉 correct_index
   * @returns {Object} { success, notFound?, message?, data }
   */
  async getScriptDetail(db, userId, scriptId) {
    var rows = await db.execute(
      'SELECT s.*, sc.status AS user_status, sc.best_score AS user_best_score, ' +
      'sc.attempts AS user_attempts, sc.last_practiced AS user_last_practiced ' +
      'FROM listening_scripts s ' +
      'LEFT JOIN script_completions sc ON sc.script_id = s.id AND sc.user_id = ? ' +
      'WHERE s.id = ?',
      [userId, scriptId]
    );
    if (rows[0].length === 0) {
      return { success: false, notFound: true, message: '听力短文不存在' };
    }

    var script = rows[0][0];
    var paragraphRows = await db.execute(
      'SELECT id, paragraph_order, speaker, english_text, cn_text FROM script_paragraphs ' +
      'WHERE script_id = ? ORDER BY paragraph_order ASC',
      [scriptId]
    );
    var questionRows = await db.execute(
      'SELECT id, question_text, options, order_index FROM listening_questions ' +
      'WHERE item_type = \'script\' AND item_id = ? ORDER BY order_index ASC',
      [scriptId]
    );

    await db.execute('UPDATE listening_scripts SET play_count = play_count + 1 WHERE id = ?', [scriptId]);

    var questions = questionRows[0].map(function (q) {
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
      paragraphs: paragraphRows[0],
      questions: questions,
      userProgress: {
        status: script.user_status,
        bestScore: script.user_best_score,
        attempts: script.user_attempts,
        lastPracticed: script.user_last_practiced
      }
    };
    return { success: true, data: data };
  },

  /**
   * 理解题提交（POST /submit，itemType = dialogue | script）
   * 判分（JS）→ 单次 batch 原子写 completions upsert + learning_activities → XpService 发 XP。
   * @returns {Object} { success, notFound?, message?, data }
   */
  async submitAnswers(db, userId, itemType, itemId, answers, timeSpent) {
    var table = itemType === 'dialogue' ? 'listening_dialogues' : 'listening_scripts';
    var completionTable = itemType === 'dialogue' ? 'listening_completions' : 'script_completions';
    var fkColumn = itemType === 'dialogue' ? 'dialogue_id' : 'script_id';
    var activityItemType = itemType === 'dialogue' ? 'listening_dialogue' : 'listening_script';

    var itemRows = await db.execute('SELECT id, title, level FROM ' + table + ' WHERE id = ?', [itemId]);
    if (itemRows[0].length === 0) {
      return { success: false, notFound: true, message: itemType === 'dialogue' ? '听力对话不存在' : '听力短文不存在' };
    }

    // 每日提交计数（审计 🟡-2，XP 防刷）：同一 (userId, itemId) 当日已提交次数，
    // 超过 20 次后（第 21 次起）仍判分仍落库但不发 XP。一条 COUNT 查询实现。
    // 日界：北京（UTC+8），cutoff = 北京今天零点的 UTC 时刻（对齐 games/stats 先例）。
    var attemptRows = await db.execute(
      "SELECT COUNT(*) AS cnt FROM learning_activities " +
      "WHERE user_id = ? AND activity_type = 'comprehension' AND item_type = ? AND item_id = ? " +
      "AND created_at >= ?",
      [userId, activityItemType, itemId, beijingTodayUtcStart()]
    );
    var xpCapped = !!(attemptRows[0][0] && Number(attemptRows[0][0].cnt) >= DAILY_SUBMIT_XP_LIMIT);

    var questionRows = await db.execute(
      'SELECT id, correct_index, options FROM listening_questions WHERE item_type = ? AND item_id = ?',
      [itemType, itemId]
    );
    var questionMap = {};
    for (var qi = 0; qi < questionRows[0].length; qi++) {
      questionMap[questionRows[0][qi].id] = questionRows[0][qi];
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

    // 写阶段：单次 batch 原子写两条（completions upsert + 活动明细）。
    // 重复提交 = UNIQUE(user_id, dialogue_id|script_id) 命中 → ON CONFLICT DO UPDATE：
    // attempts 累加、best_score MAX(旧值, 本次)（MySQL GREATEST 的 SQLite 等价）。
    var upsertSql =
      'INSERT INTO ' + completionTable + ' (user_id, ' + fkColumn + ', status, score, accuracy, attempts, best_score, time_spent, last_practiced) ' +
      'VALUES (?, ?, \'completed\', ?, ?, 1, ?, ?, datetime(\'now\')) ' +
      'ON CONFLICT(user_id, ' + fkColumn + ') DO UPDATE SET ' +
      'attempts = attempts + 1, score = excluded.score, accuracy = excluded.accuracy, ' +
      'best_score = MAX(best_score, excluded.score), status = \'completed\', last_practiced = datetime(\'now\'), ' +
      'time_spent = time_spent + excluded.time_spent';
    var activitySql =
      'INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) ' +
      'VALUES (?, \'comprehension\', ?, ?, ?, datetime(\'now\'))';
    await db.d1.batch([
      db.d1.prepare(upsertSql).bind(userId, itemId, accuracy, accuracy, accuracy, timeSpentSec),
      db.d1.prepare(activitySql).bind(userId, activityItemType, itemId,
        JSON.stringify({ accuracy: accuracy, correct: correctCount, total: totalQuestions }))
    ]);

    // XP 在写阶段后统一走 XpService（同旧栈事务外发放）；
    // 超每日上限（审计 🟡-2）：仍返回判分结果，但 xpEarned 归零不发 XP
    var xpEarned = xpCapped ? 0 : 10 + Math.floor(accuracy / 10) * 2;
    if (!xpCapped) {
      await XpService.award(db, userId, xpEarned);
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
  },

  /**
   * 听写提交（POST /dictation 的实现体）
   * 比对统一 _compareTranscripts；两条 INSERT 收敛进单次 batch 原子写；
   * XP 口径 max(2, acc/10) 走 XpService。
   * @returns {Object} { success, notFound?, message?, data }
   */
  async submitDictation(db, userId, scriptId, paragraphIndex, userText, timeSpent) {
    var paragraphRows = await db.execute(
      'SELECT english_text FROM script_paragraphs WHERE script_id = ? AND paragraph_order = ?',
      [scriptId, paragraphIndex]
    );
    if (paragraphRows[0].length === 0) {
      return { success: false, notFound: true, message: '段落不存在' };
    }

    var correctText = paragraphRows[0][0].english_text;
    var comparison = this._compareTranscripts(correctText, userText);
    var accuracy = comparison.total > 0 ? Math.round((comparison.match / comparison.total) * 100) : 0;
    var timeSpentSec = clampInt(timeSpent, 0, 86400, 0);

    // 每日提交计数（审计 🟡-2 同款补齐（Workflow 猎扫），XP 防刷）：达到
    // DAILY_DICTATION_XP_LIMIT 后（第 9 次起）仍判分仍落库但不发 XP（xpCapped 先例）。
    var countRows = await db.execute(
      'SELECT COUNT(*) AS cnt FROM dictation_results WHERE user_id = ? AND created_at >= ?',
      [userId, beijingTodayUtcStart()]
    );
    var xpCapped = !!(countRows[0][0] && Number(countRows[0][0].cnt) >= DAILY_DICTATION_XP_LIMIT);

    await db.d1.batch([
      db.d1.prepare(
        'INSERT INTO dictation_results (user_id, script_id, paragraph_index, user_text, correct_text, accuracy, correct_count, total_words, time_spent, created_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime(\'now\'))'
      ).bind(userId, scriptId, paragraphIndex, userText, correctText, accuracy, comparison.match, comparison.total, timeSpentSec),
      db.d1.prepare(
        'INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) ' +
        'VALUES (?, \'dictation\', \'listening_script\', ?, ?, datetime(\'now\'))'
      ).bind(userId, scriptId, JSON.stringify({ accuracy: accuracy, correctCount: comparison.match, totalWords: comparison.total }))
    ]);

    var xpEarned = xpCapped ? 0 : Math.max(2, Math.round(accuracy / 10));
    if (!xpCapped) {
      await XpService.award(db, userId, xpEarned);
    }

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
  },

  /**
   * 听力统计（GET /stats，含时长富化与分族最高分；
   * UNION ALL 两分支均为完整 SELECT，SQLite/D1 原生支持）
   * @returns {Object} { success, data }
   */
  async getUserStats(db, userId) {
    var dialogueRows = await db.execute(
      "SELECT COUNT(*) AS completions, COALESCE(SUM(attempts), 0) AS attempts, " +
      "COALESCE(ROUND(AVG(score), 1), 0) AS avg_score, COALESCE(ROUND(AVG(accuracy), 1), 0) AS avg_accuracy " +
      "FROM listening_completions WHERE user_id = ? AND status = 'completed'",
      [userId]
    );
    var scriptRows = await db.execute(
      "SELECT COUNT(*) AS completions, COALESCE(SUM(attempts), 0) AS attempts, " +
      "COALESCE(ROUND(AVG(score), 1), 0) AS avg_score, COALESCE(ROUND(AVG(accuracy), 1), 0) AS avg_accuracy " +
      "FROM script_completions WHERE user_id = ? AND status = 'completed'",
      [userId]
    );
    var dictationRows = await db.execute(
      'SELECT COUNT(*) AS completions, COALESCE(ROUND(AVG(accuracy), 1), 0) AS avg_accuracy ' +
      'FROM dictation_results WHERE user_id = ?',
      [userId]
    );
    var dialogueDurationRows = await db.execute(
      "SELECT COALESCE(SUM(d.duration), 0) AS dialogue_duration FROM listening_dialogues d " +
      "INNER JOIN listening_completions lc ON lc.dialogue_id = d.id " +
      "WHERE lc.user_id = ? AND lc.status = 'completed'",
      [userId]
    );
    var scriptDurationRows = await db.execute(
      "SELECT COALESCE(SUM(ls.duration), 0) AS script_duration FROM listening_scripts ls " +
      "INNER JOIN script_completions sc ON sc.script_id = ls.id " +
      "WHERE sc.user_id = ? AND sc.status = 'completed'",
      [userId]
    );
    // D1 限制：语句不得以 "(" 开头（旧栈 MySQL 的括号分支写法去掉括号，语义不变）
    var bestScoreRows = await db.execute(
      "SELECT 'dialogue' AS type, MAX(lc.best_score) AS best_score FROM listening_completions lc WHERE lc.user_id = ? " +
      "UNION ALL SELECT 'script' AS type, MAX(sc.best_score) AS best_score FROM script_completions sc WHERE sc.user_id = ?",
      [userId, userId]
    );

    var totalSeconds = Number(dialogueDurationRows[0][0].dialogue_duration || 0) +
      Number(scriptDurationRows[0][0].script_duration || 0);

    return {
      success: true,
      data: {
        dialoguesCompleted: dialogueRows[0][0].completions,
        dialogueAttempts: dialogueRows[0][0].attempts,
        dialoguesAvgScore: dialogueRows[0][0].avg_score,
        dialoguesAvgAccuracy: dialogueRows[0][0].avg_accuracy,
        scriptsCompleted: scriptRows[0][0].completions,
        scriptAttempts: scriptRows[0][0].attempts,
        scriptsAvgScore: scriptRows[0][0].avg_score,
        scriptsAvgAccuracy: scriptRows[0][0].avg_accuracy,
        dictationsCompleted: dictationRows[0][0].completions,
        dictationsAvgAccuracy: dictationRows[0][0].avg_accuracy,
        totalListeningMinutes: Math.round(totalSeconds / 60),
        bestScoresByType: bestScoreRows[0]
      }
    };
  },

  /**
   * 练习历史（GET /history 的实现体；双族 UNION ALL + 内联分页）
   * @returns {Object} { history, pagination }
   */
  async getHistory(db, userId, options) {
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
        "SELECT 'dialogue' AS type, lc.dialogue_id AS item_id, d.title, lc.score, lc.accuracy, lc.attempts, lc.last_practiced AS date " +
        'FROM listening_completions lc INNER JOIN listening_dialogues d ON d.id = lc.dialogue_id WHERE lc.user_id = ?'
      );
      unionParams.push(userId);
    }
    if (scriptFilter) {
      unionParts.push(
        "SELECT 'script' AS type, sc.script_id AS item_id, s.title, sc.score, sc.accuracy, sc.attempts, sc.last_practiced AS date " +
        'FROM script_completions sc INNER JOIN listening_scripts s ON s.id = sc.script_id WHERE sc.user_id = ?'
      );
      unionParams.push(userId);
    }
    if (unionParts.length === 0) {
      return { history: [], pagination: { page: page, limit: limit, total: 0, totalPages: 0 } };
    }

    var historySql = unionParts.join(' UNION ALL ') + ' ORDER BY date DESC LIMIT ' + limit + ' OFFSET ' + offset;
    var history = await db.execute(historySql, unionParams);

    var total = 0;
    if (dialogueFilter) {
      var dcRows = await db.execute('SELECT COUNT(*) AS cnt FROM listening_completions WHERE user_id = ?', [userId]);
      total += dcRows[0][0].cnt;
    }
    if (scriptFilter) {
      var scRows = await db.execute('SELECT COUNT(*) AS cnt FROM script_completions WHERE user_id = ?', [userId]);
      total += scRows[0][0].cnt;
    }

    return {
      history: history[0],
      pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
    };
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
