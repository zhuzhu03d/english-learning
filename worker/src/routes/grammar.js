'use strict';

/* ===== /api/grammar 路由（自 server/routes/grammar.js 移植，Wave1-②）=====
 * 方言/运行时差异：
 *   - mysql2 LIMIT 字符串绑定的 ER_WRONG_ARGUMENTS 缺陷类在 D1 不存在，LIMIT/OFFSET
 *     直接绑数字
 *   - RAND()→RANDOM()；FIELD(a,b,c)→CASE WHEN；NOW()→datetime('now')；
 *     ON DUPLICATE KEY→ON CONFLICT DO UPDATE；MySQL 双引号字面量→单引号
 *   - 整数除法改 * 100.0 / * 1.0（SQLite / 对 INTEGER 截断）
 *
 * POST /quiz/:sessionId/submit 事务重设计（原 beginTransaction + FOR UPDATE 行锁，
 * 审计 🟠-4）：D1 无交互式事务——
 *   1. 读段单发：会话校验（in_progress）→ 题目 IN 批查 → JS 判分
 *   2. 占位：条件 UPDATE quiz_sessions ... WHERE ... AND status='in_progress'，
 *      affectedRows!==1 → 409（并发双提交的第二笔在此被拒，等价旧行锁语义）
 *   3. batch 原子写：grammar_results 明细 + grammar_progress/grammar_stats 聚合 +
 *      accuracy 重算 + learning_activities 日志（spike S2 已证 batch 原子回滚）
 *   4. 补偿：batch 失败时回退会话状态（in_progress），整笔提交恢复可重试，
 *      等价旧栈 rollback 的可观察行为
 *   5. XP 走 XpService.award（审计 Q2）
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var GrammarService = require('../services/grammar.service');
var XpService = require('../services/xp.service');
var { escapeLike } = require('../utils/escape-like');

var router = new Hono();

// grammar_exercises.difficulty 真实取值域（0014 DDL + seed-grammar）
var DIFFICULTIES = ['easy', 'medium', 'hard'];

// quiz start 的 types 白名单（question_type 真实取值域 + error_correction 判分分支）
var QUESTION_TYPES = ['multiple_choice', 'fill_blank', 'sentence_ordering', 'error_correction'];

// quiz submit 的 answers 硬上限（0014 schema 下 quiz_sessions.total_questions ≤ 50，
// 超长数组在写段会拖死 D1 单请求的语句数预算）
var QUIZ_MAX_ANSWERS = 50;

/* 自 server/middleware/sanitizer.js sanitizeInput 内联（strip 标签 + trim） */
function sanitizeInput(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return String(value);
  return value.trim().replace(/<[^>]*>/g, '');
}

/* 自 server/services/search.service.js _searchGrammarTopics 内联
 * （泳道文件白名单不含 search.service.js；仅本路由使用） */
async function _searchGrammarTopics(db, term, limit) {
  try {
    var searchTerm = '%' + escapeLike(term) + '%';
    var result = await db.query(
      "SELECT id, title, description, level, category, icon, exercise_count FROM grammar_topics " +
      "WHERE title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' " +
      'ORDER BY exercise_count DESC LIMIT ?',
      [searchTerm, searchTerm, limit]
    );
    return { items: result[0], count: result[0].length };
  } catch (err) {
    return { items: [], count: 0 };
  }
}

/* Compare user answer with correct answer based on question type. */
function _compareGrammarAnswer(userAnswer, correctAnswer, questionType) {
  if (!userAnswer || !correctAnswer) return false;

  switch (questionType) {
    case 'multiple_choice':
      return String(userAnswer).trim().toLowerCase() === String(correctAnswer).trim().toLowerCase();

    case 'fill_blank':
      // For fill-in-the-blank, allow minor variations
      var userClean = String(userAnswer).trim().toLowerCase().replace(/[^a-z\s]/g, '');
      var correctClean = String(correctAnswer).trim().toLowerCase().replace(/[^a-z\s]/g, '');
      return userClean === correctClean ||
             correctClean.indexOf(userClean) !== -1 ||
             userClean.indexOf(correctClean) !== -1;

    case 'error_correction':
      // User should identify the error position/type
      return String(userAnswer).trim().toLowerCase() === String(correctAnswer).trim().toLowerCase();

    case 'sentence_ordering':
      // Compare as arrays（审计 🟡-15：JSON.parse 包 try/catch——畸形 userAnswer/correctAnswer
      // 按"答错"处理，而非抛 500 导致整笔提交失败）
      var userOrder, correctOrder;
      try {
        userOrder = typeof userAnswer === 'string' ? JSON.parse(userAnswer) : userAnswer;
        correctOrder = typeof correctAnswer === 'string' ? JSON.parse(correctAnswer) : correctAnswer;
      } catch (parseErr) {
        return false;
      }
      if (Array.isArray(userOrder) && Array.isArray(correctOrder)) {
        return JSON.stringify(userOrder) === JSON.stringify(correctOrder);
      }
      return false;

    default:
      return String(userAnswer).trim().toLowerCase() === String(correctAnswer).trim().toLowerCase();
  }
}

/* quiz submit 失败补偿：占位 UPDATE 已把会话置 completed，batch 失败后回退，
 * 等价旧栈 rollback（会话恢复可重试、未发 XP、未写明细） */
async function _restoreQuizSession(db, sessionId, userId) {
  try {
    await db.execute(
      "UPDATE quiz_sessions SET status = 'in_progress', score = NULL, correct_count = NULL, completed_at = NULL " +
      "WHERE id = ? AND user_id = ? AND status = 'completed'",
      [sessionId, userId]
    );
  } catch (rbErr) { /* 补偿失败时保留 completed 状态（保守：不重开放 XP 口子） */ }
}

// ============================================================
// GET /topics - Grammar topics list with filtering
// ============================================================
router.get('/topics', authenticateToken, async function(c) {
  var db = c.get('db');
  var level = c.req.query('level') || '';

  var result = await GrammarService.getTopics(db, c.get('userId'), level);
  return c.json(result);
});

// ============================================================
// GET /topics/:id - Topic detail with exercises
// ============================================================
router.get('/topics/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var topicId = parseInt(c.req.param('id'));
  if (!topicId || isNaN(topicId)) {
    return c.json({ error: '无效的语法主题 ID' }, 400);
  }

  var result = await GrammarService.getTopicDetail(db, topicId, c.get('userId'));
  if (!result.success) {
    return c.json({ error: result.error || 'Topic not found' }, 404);
  }

  // Get user's exercise history for this topic（grammar_results 为 0014 真实表）
  var userProgressResult = await db.execute(
    'SELECT COUNT(*) AS total_attempts, ' +
    'ROUND(AVG(CASE WHEN is_correct = 1 THEN 100 ELSE 0 END), 1) AS avg_score, ' +
    'SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct_count ' +
    'FROM grammar_results WHERE user_id = ? AND topic_id = ?',
    [c.get('userId'), topicId]
  );

  var data = result.topic || result;
  data.userProgress = userProgressResult[0][0] || { total_attempts: 0, avg_score: 0, correct_count: 0 };

  return c.json(data);
});

// ============================================================
// GET /categories - Grammar categories with counts
// ============================================================
router.get('/categories', authenticateToken, async function(c) {
  var db = c.get('db');
  var categoriesResult = await db.execute(
    'SELECT gt.category, COUNT(gt.id) AS topic_count, ' +
    'MIN(gt.level) AS min_level, MAX(gt.level) AS max_level ' +
    'FROM grammar_topics gt GROUP BY gt.category ORDER BY gt.category ASC',
    []
  );

  return c.json({ categories: categoriesResult[0] });
});

// ============================================================
// GET /exercises - Exercise listing (optionally filtered by topic)
// ============================================================
router.get('/exercises', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var page = parseInt(c.req.query('page')) || 1;
  var limit = parseInt(c.req.query('limit')) || 15;
  var topicId = c.req.query('topicId') ? parseInt(c.req.query('topicId')) : null;
  var type = c.req.query('type') || ''; // multiple_choice, fill_blank, sentence_ordering
  var difficulty = c.req.query('difficulty') || ''; // easy / medium / hard

  if (page < 1) page = 1;
  if (limit < 1 || limit > 50) limit = 15;
  var offset = (page - 1) * limit;

  var conditions = ['ge.is_active = 1'];
  var params = [];

  if (topicId && !isNaN(topicId)) {
    conditions.push('ge.topic_id = ?');
    params.push(topicId);
  }
  if (type) {
    conditions.push('ge.question_type = ?');
    params.push(type);
  }
  if (DIFFICULTIES.indexOf(difficulty) !== -1) {
    conditions.push('ge.difficulty = ?');
    params.push(difficulty);
  }

  var whereClause = 'WHERE ' + conditions.join(' AND ');

  var countSql = 'SELECT COUNT(*) AS total FROM grammar_exercises ge ' + whereClause;
  var countResult = await db.execute(countSql, params);
  var total = countResult[0][0].total;

  var dataSql =
    'SELECT ge.id, ge.question_text, ge.question_type, ge.difficulty, ge.xp_reward, ge.topic_id, ' +
    'gt.title AS topic_title, gt.category AS topic_category, ' +
    '(SELECT gr.is_correct FROM grammar_results gr WHERE gr.user_id = ? AND gr.exercise_id = ge.id ' +
    '  ORDER BY gr.created_at DESC, gr.id DESC LIMIT 1) AS user_answered_correctly, ' +
    '(SELECT gr.user_answer FROM grammar_results gr WHERE gr.user_id = ? AND gr.exercise_id = ge.id ' +
    '  ORDER BY gr.created_at DESC, gr.id DESC LIMIT 1) AS user_last_answer ' +
    'FROM grammar_exercises ge ' +
    'LEFT JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
    whereClause +
    " ORDER BY CASE ge.difficulty WHEN 'easy' THEN 0 WHEN 'medium' THEN 1 WHEN 'hard' THEN 2 ELSE 3 END, ge.id ASC LIMIT ? OFFSET ?";

  // D1 原生支持数字绑定（旧栈 LIMIT/OFFSET 须字符串绑定的缺陷类不复存在）
  var dataParams = [userId, userId].concat(params, [limit, offset]);

  var exercisesResult = await db.execute(dataSql, dataParams);

  return c.json({
    exercises: exercisesResult[0],
    pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
  });
});

// ============================================================
// POST /quiz/start - Start a new quiz session
// ============================================================
router.post('/quiz/start', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var body = await c.req.json().catch(function() { return {}; });
  var topicId = body.topicId ? parseInt(body.topicId) : null;
  var questionCount = parseInt(body.questionCount) || 10;
  var difficulty = body.difficulty || ''; // easy, medium, hard, mixed
  var types = body.types; // Array of question types

  if (questionCount < 3 || questionCount > 50) {
    return c.json({ error: '题目数量必须在 3-50 之间' }, 400);
  }

  // Build query for random exercises
  var conditions = ['ge.is_active = 1'];
  var params = [];

  if (topicId && !isNaN(topicId)) {
    conditions.push('ge.topic_id = ?');
    params.push(topicId);
  }

  if (DIFFICULTIES.indexOf(difficulty) !== -1) {
    // mixed 或未知值 = 不过滤
    conditions.push('ge.difficulty = ?');
    params.push(difficulty);
  }

  // 审计 🟡-15：types 白名单 + 长度上限，防构造超长 IN 列表或塞入任意值
  if (Array.isArray(types) && types.length > 0) {
    if (types.length > 10) {
      return c.json({ error: '题目类型数量必须在 1-10 之间' }, 400);
    }
    for (var ti = 0; ti < types.length; ti++) {
      if (QUESTION_TYPES.indexOf(types[ti]) === -1) {
        return c.json({ error: '无效的题目类型' }, 400);
      }
    }
  }

  if (Array.isArray(types) && types.length > 0) {
    var placeholders = types.map(function() { return '?'; }).join(',');
    conditions.push('ge.question_type IN (' + placeholders + ')');
    params = params.concat(types);
  }

  var whereClause = 'WHERE ' + conditions.join(' AND ');
  params.push(questionCount);

  var questionsResult = await db.execute(
    'SELECT ge.id, ge.question_text, ge.question_type, ge.difficulty, ge.xp_reward, ge.options, ge.topic_id ' +
    'FROM grammar_exercises ge ' + whereClause + ' ORDER BY RANDOM() LIMIT ?',
    params
  );
  var questions = questionsResult[0];

  if (questions.length < Math.min(questionCount, 5)) {
    return c.json({ error: '没有足够的题目来生成测验，请调整筛选条件' }, 400);
  }

  // Create quiz session record（quiz_sessions 真实列：session_id 字符串唯一键 + quiz_type）
  var sessionIdStr = 'gq_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
  var sessionResult = await db.execute(
    "INSERT INTO quiz_sessions (user_id, session_id, quiz_type, topic_id, total_questions, status, started_at) " +
    "VALUES (?, ?, 'grammar', ?, ?, 'in_progress', datetime('now'))",
    [userId, sessionIdStr, topicId || null, questions.length]
  );
  var sessionId = sessionResult[0].insertId;

  // Strip correct answers from response
  var safeQuestions = questions.map(function(q) {
    return {
      id: q.id,
      questionText: q.question_text,
      questionType: q.question_type,
      difficulty: q.difficulty,
      xpReward: q.xp_reward,
      options: q.options,
      topicId: q.topic_id
    };
  });

  return c.json({
    sessionId: sessionId,
    totalQuestions: questions.length,
    timeLimit: questions.length * 60, // 1 minute per question
    questions: safeQuestions
  }, 201);
});

// ============================================================
// POST /quiz/:sessionId/submit - Submit quiz answers（事务重设计，见文件头）
// ============================================================
router.post('/quiz/:sessionId/submit', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var sessionId = parseInt(c.req.param('sessionId'));
  var body = await c.req.json().catch(function() { return {}; });
  var answers = body.answers;
  var timeSpent = parseInt(body.timeSpent) || 0;

  if (!sessionId || isNaN(sessionId)) {
    return c.json({ error: '无效的测验会话 ID' }, 400);
  }
  if (!Array.isArray(answers) || answers.length === 0) {
    return c.json({ error: '请提供答案' }, 400);
  }
  // 审计 🟠-3：answers 硬上限
  if (answers.length > QUIZ_MAX_ANSWERS) {
    return c.json({ error: '答案数量超过上限（' + QUIZ_MAX_ANSWERS + ' 条）' }, 400);
  }
  // 审计 🟠-4：按 questionId 去重——同一题重复提交可重复领 xp_reward 刷分
  var seenQuestionIds = {};
  var uniqueQuestionIds = [];
  for (var a = 0; a < answers.length; a++) {
    var aid = parseInt(answers[a] && answers[a].questionId);
    if (!aid || isNaN(aid)) continue; // 非法条目沿用"跳过"语义
    if (seenQuestionIds[aid]) {
      return c.json({ error: '答案与题目数不符（存在重复题目）' }, 400);
    }
    seenQuestionIds[aid] = true;
    uniqueQuestionIds.push(aid);
  }

  // ---- 读段 1：会话校验（旧栈为事务内 FOR UPDATE 行锁，D1 无行锁；
  //      一次性消费由下方占位条件 UPDATE 的 status 守卫承担）----
  var sessionResult = await db.execute(
    "SELECT * FROM quiz_sessions WHERE id = ? AND user_id = ? AND quiz_type = 'grammar' AND status = 'in_progress'",
    [sessionId, userId]
  );
  var session = sessionResult[0][0];

  if (!session) {
    // 已完结/不存在会话的重复提交在此被拒（旧栈 404 同款）
    return c.json({ error: '测验会话不存在或已结束' }, 404);
  }

  // 审计 🟠-4（降级校验）：0014 schema 的 quiz_sessions 无题目清单列（只有
  // total_questions），无法严格校验 questionId ∈ 会话抽题集合。降级为：
  // 去重后数量 ≤ total_questions + 会话按主题抽题时 topic_id 必须一致。
  if (uniqueQuestionIds.length > session.total_questions) {
    return c.json({ error: '答案与题目数不符' }, 400);
  }

  // ---- 读段 2：一次 WHERE id IN (...) 批量查题目（审计 P3c）----
  var questionMap = {}; // id -> { topic_id, correct_answer, xp_reward }
  if (uniqueQuestionIds.length > 0) {
    var ph = uniqueQuestionIds.map(function() { return '?'; }).join(',');
    var qResult = await db.execute(
      'SELECT id, topic_id, correct_answer, xp_reward FROM grammar_exercises WHERE id IN (' + ph + ')',
      uniqueQuestionIds
    );
    for (var qr = 0; qr < qResult[0].length; qr++) {
      questionMap[qResult[0][qr].id] = qResult[0][qr];
    }
  }

  var totalXpPool = 0; // 可得 XP 总额（xp_reward 之和，仅按去重后合法题目计）
  var earnedXp = 0;
  var correctCount = 0;
  var detailedResults = [];
  var topicDelta = {}; // topic_id -> { total, correct }（进度聚合用）
  var resultStmts = [];

  for (var i = 0; i < answers.length; i++) {
    var answer = answers[i];
    var questionId = parseInt(answer && answer.questionId);

    if (!questionId || isNaN(questionId)) continue;

    var question = questionMap[questionId];
    if (!question) continue;

    // 降级归属校验：会话按主题抽题时，丢弃不属于该主题的题目
    if (session.topic_id && question.topic_id !== session.topic_id) continue;

    var xpReward = question.xp_reward || 5;
    totalXpPool += xpReward;

    var isCorrect = _compareGrammarAnswer(answer.selectedAnswer, question.correct_answer, answer.questionType || answer.exerciseType);
    var isCorrectInt = isCorrect ? 1 : 0;

    if (isCorrect) {
      earnedXp += xpReward;
      correctCount++;
    }

    // Save individual answer（grammar_results.topic_id 为 NOT NULL）
    resultStmts.push(db.d1.prepare(
      'INSERT INTO grammar_results (user_id, exercise_id, topic_id, user_answer, is_correct, time_spent, created_at) ' +
      "VALUES (?, ?, ?, ?, ?, ?, datetime('now'))"
    ).bind(userId, questionId, question.topic_id, answer.selectedAnswer || '', isCorrectInt, parseInt(answer.timeSpent) || 0));

    if (!topicDelta[question.topic_id]) {
      topicDelta[question.topic_id] = { total: 0, correct: 0 };
    }
    topicDelta[question.topic_id].total++;
    if (isCorrect) topicDelta[question.topic_id].correct++;

    detailedResults.push({
      questionId: questionId,
      isCorrect: isCorrect,
      correctAnswer: question.correct_answer,
      userAnswer: answer.selectedAnswer,
      xpEarned: isCorrect ? xpReward : 0
    });
  }

  var accuracy = totalXpPool > 0 ? Math.round((earnedXp / totalXpPool) * 100) : 0;
  // XP 总额（正确 XP + 准确率加成）在日志语句构造前算好（旧栈顺序：xpEarned 先于
  // learning_activities metadata；var 提升 + JSON.stringify 会静默丢 undefined）
  var xpEarned = earnedXp + (accuracy >= 80 ? 10 : accuracy >= 50 ? 5 : 2);

  // ---- 占位：条件 UPDATE + affectedRows 检查（旧栈行锁外的二道防线，
  //      乐观并发语义：并发双提交的第二笔在此 409，不对已完结会话二次发 XP）----
  var sessionUpd = await db.execute(
    "UPDATE quiz_sessions SET score = ?, correct_count = ?, status = 'completed', completed_at = datetime('now') " +
    "WHERE id = ? AND user_id = ? AND quiz_type = 'grammar' AND status = 'in_progress'",
    [earnedXp, correctCount, sessionId, userId]
  );
  if (!sessionUpd[0] || sessionUpd[0].affectedRows !== 1) {
    return c.json({ error: '测验会话状态已变更，请勿重复提交' }, 409);
  }

  // ---- batch 原子写：明细 + 每主题聚合 + accuracy 重算 + 活动日志 ----
  var batchStmts = resultStmts.slice();
  var touchedTopicIds = [];
  for (var tId in topicDelta) {
    if (!Object.prototype.hasOwnProperty.call(topicDelta, tId)) continue;
    var delta = topicDelta[tId];
    var tid = parseInt(tId);
    touchedTopicIds.push(tid);
    batchStmts.push(db.d1.prepare(
      "INSERT INTO grammar_progress (user_id, topic_id, exercises_completed, correct_count, accuracy, last_practiced, updated_at) " +
      "VALUES (?, ?, ?, ?, 0, datetime('now'), datetime('now')) " +
      'ON CONFLICT(user_id, topic_id) DO UPDATE SET exercises_completed = exercises_completed + ?, correct_count = correct_count + ?, ' +
      "last_practiced = datetime('now'), updated_at = datetime('now')"
    ).bind(userId, tid, delta.total, delta.correct, delta.total, delta.correct));
    batchStmts.push(db.d1.prepare(
      'INSERT INTO grammar_stats (user_id, topic, correct, total) VALUES (?, ?, ?, ?) ' +
      'ON CONFLICT(user_id, topic) DO UPDATE SET total = total + ?, correct = correct + ?'
    ).bind(userId, String(tid), delta.correct, delta.total, delta.total, delta.correct));
  }
  // 重算所触及主题的 accuracy（与增量更新分离，避免 DO UPDATE 赋值顺序歧义）
  if (touchedTopicIds.length > 0) {
    var accPh = touchedTopicIds.map(function() { return '?'; }).join(',');
    var accStmt = db.d1.prepare(
      'UPDATE grammar_progress SET accuracy = ROUND(correct_count * 100.0 / NULLIF(exercises_completed, 0), 1) ' +
      'WHERE user_id = ? AND topic_id IN (' + accPh + ')'
    );
    batchStmts.push(accStmt.bind.apply(accStmt, [userId].concat(touchedTopicIds)));
  }
  // Log activity（timeSpent 一并入 metadata：quiz_sessions 无 time_spent 列）
  batchStmts.push(db.d1.prepare(
    "INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))"
  ).bind(userId, 'complete_grammar_quiz', 'quiz_session', sessionId, JSON.stringify({ score: earnedXp, accuracy: accuracy, correctCount: correctCount, xpEarned: xpEarned, timeSpent: timeSpent })));

  try {
    await db.d1.batch(batchStmts);
  } catch (txErr) {
    // 补偿：回退占位 UPDATE，等价旧栈 rollback（会话可重试、无明细无 XP）
    await _restoreQuizSession(db, sessionId, userId);
    throw txErr;
  }

  // Award XP（审计 Q2：统一走 XpService）
  await XpService.award(db, userId, xpEarned);

  return c.json({
    message: '测验提交完成',
    score: earnedXp,
    totalPoints: totalXpPool, // 旧契约键名保留（即可得 xp_reward 总额）
    accuracy: accuracy,
    correctCount: correctCount,
    totalQuestions: answers.length,
    xpEarned: xpEarned,
    results: detailedResults
  });
});

// ============================================================
// GET /stats - Grammar learning statistics
// ============================================================
router.get('/stats', authenticateToken, async function(c) {
  var db = c.get('db');
  var result = await GrammarService.getStats(db, c.get('userId'));
  if (!result.success) {
    return c.json({ error: result.error || '获取语法统计失败' }, 500);
  }

  return c.json(result.data);
});

// ============================================================
// GET /progress - Detailed progress tracking over time
// ============================================================
router.get('/progress', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var range = c.req.query('range') || '90days'; // 30days, 90days, 180days

  var dateFilter = '';
  switch (range) {
    case '30days': dateFilter = "AND gr.created_at >= datetime('now', '-30 days')"; break;
    case '90days': dateFilter = "AND gr.created_at >= datetime('now', '-90 days')"; break;
    case '180days': dateFilter = "AND gr.created_at >= datetime('now', '-180 days')"; break;
    default: dateFilter = ''; break;
  }

  // Daily accuracy trend
  var dailyTrendResult = await db.execute(
    'SELECT date(gr.created_at) AS date, COUNT(*) AS attempts, SUM(gr.is_correct) AS correct, ' +
    'ROUND(AVG(gr.is_correct) * 100, 1) AS accuracy ' +
    'FROM grammar_results gr WHERE gr.user_id = ? ' + dateFilter +
    ' GROUP BY date(gr.created_at) ORDER BY date',
    [userId]
  );

  // Topic mastery progression
  var topicMasteryResult = await db.execute(
    'SELECT gt.title, gt.category AS category, ' +
    'COUNT(*) AS total_attempts, ROUND(AVG(gr.is_correct) * 100, 1) AS overall_accuracy, ' +
    'COUNT(DISTINCT CASE WHEN gr.is_correct = 1 THEN gr.exercise_id END) AS mastered_exercises, ' +
    '(SELECT COUNT(*) FROM grammar_exercises ge2 WHERE ge2.topic_id = gt.id AND ge2.is_active = 1) AS total_exercises_in_topic ' +
    'FROM grammar_results gr INNER JOIN grammar_exercises ge ON ge.id = gr.exercise_id ' +
    'INNER JOIN grammar_topics gt ON gt.id = gr.topic_id ' +
    'WHERE gr.user_id = ? ' + dateFilter +
    ' GROUP BY gt.id ORDER BY overall_accuracy DESC',
    [userId]
  );

  // First attempt vs retry improvement（MIN(id) = 最早一次作答记录）
  var improvementDataResult = await db.execute(
    'SELECT ge.question_type, ' +
    'ROUND(100 * AVG(CASE WHEN gr.id = fa.first_id THEN gr.is_correct END), 1) AS first_attempt_acc, ' +
    'ROUND(100 * AVG(CASE WHEN gr.id > fa.first_id THEN gr.is_correct END), 1) AS retry_acc ' +
    'FROM grammar_results gr INNER JOIN grammar_exercises ge ON ge.id = gr.exercise_id ' +
    'INNER JOIN (SELECT exercise_id, MIN(id) AS first_id FROM grammar_results WHERE user_id = ? GROUP BY exercise_id) fa ' +
    'ON fa.exercise_id = gr.exercise_id ' +
    'WHERE gr.user_id = ? GROUP BY ge.question_type',
    [userId, userId]
  );

  return c.json({
    range: range,
    dailyTrend: dailyTrendResult[0],
    topicMastery: topicMasteryResult[0],
    improvementByType: improvementDataResult[0]
  });
});

// ============================================================
// GET /recommendations - Personalized grammar recommendations
// ============================================================
router.get('/recommendations', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var limit = parseInt(c.req.query('limit')) || 8;
  if (limit < 1 || limit > 20) limit = 8;

  // Find weak areas (low accuracy topics)
  var weakTopicsResult = await db.execute(
    'SELECT gt.id AS topic_id, gt.title, gt.level, gt.category, ' +
    'COUNT(*) AS attempts, SUM(gr.is_correct) AS correct, ' +
    'ROUND(SUM(gr.is_correct) * 100.0 / COUNT(*), 1) AS accuracy ' +
    'FROM grammar_results gr INNER JOIN grammar_exercises ge ON ge.id = gr.exercise_id ' +
    'INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
    'WHERE gr.user_id = ? GROUP BY gt.id ' +
    'HAVING attempts >= 3 AND accuracy < 70 ORDER BY accuracy ASC LIMIT 5',
    [userId]
  );
  var weakTopics = weakTopicsResult[0];

  var recommendedTopics = [];
  var recommendedExercises = [];

  if (weakTopics.length > 0) {
    // Recommend exercises from weak topics that haven't been answered correctly yet
    var weakTopicIds = weakTopics.map(function(t) { return t.topic_id; });
    var placeholders = weakTopicIds.map(function() { return '?'; }).join(',');

    var newExercisesResult = await db.execute(
      'SELECT ge.id, ge.question_text, ge.question_type, ge.difficulty, ge.xp_reward, ge.topic_id, gt.title AS topic_title ' +
      'FROM grammar_exercises ge INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
      'WHERE ge.topic_id IN (' + placeholders + ') AND ge.is_active = 1 AND ge.id NOT IN ' +
      '(SELECT exercise_id FROM grammar_results WHERE user_id = ? AND is_correct = 1) ' +
      'ORDER BY RANDOM() LIMIT ?',
      weakTopicIds.concat([userId, limit])
    );

    recommendedExercises = newExercisesResult[0];
    recommendedTopics = weakTopics;
  } else {
    // No weakness data yet - recommend beginner-friendly topics
    var starterExercisesResult = await db.execute(
      "SELECT ge.id, ge.question_text, ge.question_type, ge.difficulty, ge.xp_reward, ge.topic_id, gt.title AS topic_title " +
      'FROM grammar_exercises ge INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
      "WHERE ge.is_active = 1 AND ge.difficulty = 'easy' AND ge.id NOT IN " +
      '(SELECT exercise_id FROM grammar_results WHERE user_id = ?) ' +
      'ORDER BY ge.difficulty ASC, RANDOM() LIMIT ?',
      [userId, limit]
    );
    recommendedExercises = starterExercisesResult[0];
  }

  return c.json({
    weakTopics: recommendedTopics,
    recommendedExercises: recommendedExercises,
    message: recommendedExercises.length > 0
      ? '根据你的学习情况，推荐以下练习'
      : '太棒了！你已经完成了所有推荐的语法练习。'
  });
});

// ============================================================
// GET /search - Search grammar content
// ============================================================
router.get('/search', authenticateToken, async function(c) {
  var db = c.get('db');
  var query = sanitizeInput((c.req.query('q') || '').trim());
  var limit = parseInt(c.req.query('limit')) || 20;
  // 审计 🟡-15：limit 钳制 ≤ 50（对齐同文件 /exercises 的口径）
  if (limit < 1 || limit > 50) limit = 20;

  if (!query || query.length < 1) {
    return c.json({ error: '请输入搜索内容' }, 400);
  }

  var result = await _searchGrammarTopics(db, query, limit);
  return c.json(result);
});

module.exports = router;
