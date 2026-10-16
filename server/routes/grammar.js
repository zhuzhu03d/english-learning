/**
 * Grammar Routes
 * Grammar topics, exercises, quiz sessions, answer submission, progress tracking.
 *
 * P2 schema 对齐（修复真实 DB 下 500）：
 *   - 幻影表 user_answers / user_grammar_stats / grammar_categories / session_questions
 *     分别以真实表 grammar_results / grammar_progress(+grammar_stats) /
 *     grammar_topics.category(VARCHAR) / （删除，submit 直查题目）替代。
 *   - 幻影列 exercise_type/points/category_id → 真实 question_type/xp_reward/category。
 *   - quiz_sessions 真实列为 session_id/quiz_type/score/correct_count（无
 *     session_type/accuracy/time_spent）。
 *   - grammar_exercises.difficulty 为 VARCHAR('easy'/'medium'/'hard')，非数字。
 */

var express = require('express');
var pool = require('../config/database');
var GrammarService = require('../services/grammar.service');
var SearchService = require('../services/search.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

// grammar_exercises.difficulty 真实取值域（VARCHAR，014 DDL + seed-grammar）
var DIFFICULTIES = ['easy', 'medium', 'hard'];

// quiz start 的 types 白名单（question_type 真实取值域 + error_correction 判分分支）
var QUESTION_TYPES = ['multiple_choice', 'fill_blank', 'sentence_ordering', 'error_correction'];

// quiz submit 的 answers 硬上限（014 schema 下 quiz_sessions.total_questions ≤ 50，
// 且 start 的 questionCount 已限 3-50；超长数组在事务内逐条 INSERT 会拖死连接池）
var QUIZ_MAX_ANSWERS = 50;

router.use(apiLimiter);

// ============================================================
// GET /topics - Grammar topics list with filtering
// （委托 GrammarService.getTopics：grammar_topics + grammar_progress 真实表）
// ============================================================
router.get('/topics', authenticateToken, async function(req, res, next) {
  try {
    var level = req.query.level || '';

    // P1 grammar 上线：service 方法是 getTopics(userId, level)，适配调用
    var result = await GrammarService.getTopics(req.userId, level);

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /topics/:id - Topic detail with exercises
// （委托 GrammarService.getTopicDetail；进度用 grammar_results 真实表）
// ============================================================
router.get('/topics/:id', authenticateToken, async function(req, res, next) {
  try {
    var topicId = parseInt(req.params.id);
    if (!topicId || isNaN(topicId)) {
      return res.status(400).json({ error: '无效的语法主题 ID' });
    }

    var result = await GrammarService.getTopicDetail(topicId, req.userId);
    if (!result.success) {
      return res.status(404).json({ error: result.error || 'Topic not found' });
    }

    // Get user's exercise history for this topic（grammar_results 为 014 真实表）
    var [userProgress] = await pool.execute(
      'SELECT COUNT(*) AS total_attempts, ' +
      'ROUND(AVG(CASE WHEN is_correct = 1 THEN 100 ELSE 0 END), 1) AS avg_score, ' +
      'SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct_count ' +
      'FROM grammar_results WHERE user_id = ? AND topic_id = ?',
      [req.userId, topicId]
    );

    var data = result.topic || result;
    data.userProgress = userProgress[0] || { total_attempts: 0, avg_score: 0, correct_count: 0 };

    res.json(data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /categories - Grammar categories with counts
// （真实 schema 无 grammar_categories 表；grammar_topics.category 为 VARCHAR，
//  按 category 分组聚合出同等信息）
// ============================================================
router.get('/categories', authenticateToken, async function(req, res, next) {
  try {
    var [categories] = await pool.execute(
      'SELECT gt.category, COUNT(gt.id) AS topic_count, ' +
      'MIN(gt.level) AS min_level, MAX(gt.level) AS max_level ' +
      'FROM grammar_topics gt GROUP BY gt.category ORDER BY gt.category ASC'
    );

    res.json({ categories: categories });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /exercises - Exercise listing (optionally filtered by topic)
// （列名对齐真实 schema：question_type/xp_reward/category；
//  用户答题情况以 grammar_results 关联子查询表达）
// ============================================================
router.get('/exercises', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 15;
    var topicId = req.query.topicId ? parseInt(req.query.topicId) : null;
    var type = req.query.type || ''; // multiple_choice, fill_blank, sentence_ordering
    var difficulty = req.query.difficulty || ''; // easy / medium / hard（VARCHAR）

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
    var [countResult] = await pool.execute(countSql, params);
    var total = countResult[0].total;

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
      ' ORDER BY FIELD(ge.difficulty, "easy", "medium", "hard"), ge.id ASC LIMIT ? OFFSET ?';

    // mysql2 预编译协议下 LIMIT/OFFSET 的参数须以字符串绑定（数字会报
    // ER_WRONG_ARGUMENTS / Incorrect arguments to mysqld_stmt_execute）
    var dataParams = [req.userId, req.userId].concat(params, [String(limit), String(offset)]);

    var [exercises] = await pool.execute(dataSql, dataParams);

    res.json({
      exercises: exercises,
      pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /quiz/start - Start a new quiz session
// （service.startQuiz 不支持 types 过滤且不带 xp_reward，此处内联对齐真实 schema：
//   quiz_sessions.session_id/quiz_type；题目列 question_type/xp_reward；
//   无 session_questions 表——submit 时按 id 直查直判）
// ============================================================
router.post('/quiz/start', authenticateToken, async function(req, res, next) {
  try {
    var topicId = req.body.topicId ? parseInt(req.body.topicId) : null;
    var questionCount = parseInt(req.body.questionCount) || 10;
    var difficulty = req.body.difficulty || ''; // easy, medium, hard, mixed
    var types = req.body.types; // Array of question types

    if (questionCount < 3 || questionCount > 50) {
      return res.status(400).json({ error: '题目数量必须在 3-50 之间' });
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
        return res.status(400).json({ error: '题目类型数量必须在 1-10 之间' });
      }
      for (var ti = 0; ti < types.length; ti++) {
        if (QUESTION_TYPES.indexOf(types[ti]) === -1) {
          return res.status(400).json({ error: '无效的题目类型' });
        }
      }
    }

    if (Array.isArray(types) && types.length > 0) {
      var placeholders = types.map(function() { return '?'; }).join(',');
      conditions.push('ge.question_type IN (' + placeholders + ')');
      params = params.concat(types);
    }

    var whereClause = 'WHERE ' + conditions.join(' AND ');
    // mysql2 预编译协议下 LIMIT 的参数须以字符串绑定（数字会报
    // ER_WRONG_ARGUMENTS / Incorrect arguments to mysqld_stmt_execute）
    params.push(String(questionCount));

    var [questions] = await pool.execute(
      'SELECT ge.id, ge.question_text, ge.question_type, ge.difficulty, ge.xp_reward, ge.options, ge.topic_id ' +
      'FROM grammar_exercises ge ' + whereClause + ' ORDER BY RAND() LIMIT ?',
      params
    );

    if (questions.length < Math.min(questionCount, 5)) {
      return res.status(400).json({ error: '没有足够的题目来生成测验，请调整筛选条件' });
    }

    // Create quiz session record（quiz_sessions 真实列：session_id 字符串唯一键 + quiz_type）
    var sessionIdStr = 'gq_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
    var [sessionResult] = await pool.execute(
      'INSERT INTO quiz_sessions (user_id, session_id, quiz_type, topic_id, total_questions, status, started_at) ' +
      'VALUES (?, ?, "grammar", ?, ?, "in_progress", NOW())',
      [req.userId, sessionIdStr, topicId, questions.length]
    );
    var sessionId = sessionResult.insertId;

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

    res.status(201).json({
      sessionId: sessionId,
      totalQuestions: questions.length,
      timeLimit: questions.length * 60, // 1 minute per question
      questions: safeQuestions
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// POST /quiz/:sessionId/submit - Submit quiz answers
// （对齐真实 schema：每题结果落 grammar_results（含 NOT NULL topic_id）；
//  汇总进度落 grammar_progress（014）与 grammar_stats（001，topic 存主题 id 字符串，
//  与 service.submitAnswer 一致）；会话列用 quiz_type/score/correct_count）
// ============================================================
router.post('/quiz/:sessionId/submit', authenticateToken, async function(req, res, next) {
  try {
    var sessionId = parseInt(req.params.sessionId);
    var answers = req.body.answers;
    var timeSpent = parseInt(req.body.timeSpent) || 0;

    if (!sessionId || isNaN(sessionId)) {
      return res.status(400).json({ error: '无效的测验会话 ID' });
    }
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: '请提供答案' });
    }
    // 审计 🟠-3：answers 硬上限（连接池仅 10，超长数组在单事务内逐条 INSERT 会
    // 长事务占死全部连接 → 全站 API 阻塞）
    if (answers.length > QUIZ_MAX_ANSWERS) {
      return res.status(400).json({ error: '答案数量超过上限（' + QUIZ_MAX_ANSWERS + ' 条）' });
    }
    // 审计 🟠-4：按 questionId 去重——同一题重复提交可重复领 xp_reward 刷分
    var seenQuestionIds = {};
    var uniqueQuestionIds = [];
    for (var a = 0; a < answers.length; a++) {
      var aid = parseInt(answers[a] && answers[a].questionId);
      if (!aid || isNaN(aid)) continue; // 非法条目沿用"跳过"语义
      if (seenQuestionIds[aid]) {
        return res.status(400).json({ error: '答案与题目数不符（存在重复题目）' });
      }
      seenQuestionIds[aid] = true;
      uniqueQuestionIds.push(aid);
    }

    var totalXpPool = 0; // 可得 XP 总额（xp_reward 之和，仅按去重后合法题目计）
    var earnedXp = 0;
    var correctCount = 0;
    var detailedResults = [];
    var topicDelta = {}; // topic_id -> { total, correct }（进度聚合用）
    var conn;

    try {
      conn = await pool.getConnection();
      await conn.beginTransaction();

      // 审计 🟠-4：会话行校验移入事务并 FOR UPDATE 行锁——旧代码校验在事务外且
      // UPDATE 无状态守卫，并发双提交可各领一份 XP。行锁后二次提交在此即 404。
      var [sessionRows] = await conn.query(
        'SELECT * FROM quiz_sessions WHERE id = ? AND user_id = ? AND quiz_type = "grammar" AND status = "in_progress" FOR UPDATE',
        [sessionId, req.userId]
      );

      if (!sessionRows[0]) {
        await conn.rollback();
        return res.status(404).json({ error: '测验会话不存在或已结束' });
      }
      var session = sessionRows[0];

      // 审计 🟠-4（降级校验）：014 schema 的 quiz_sessions 无题目清单列（只有
      // total_questions），无法严格校验 questionId ∈ 会话抽题集合。降级为：
      // 去重后数量 ≤ total_questions + 会话按主题抽题时 topic_id 必须一致。
      // 这两条 + 404 一次性消费已封死"单题重复刷 XP"与"大批量塞题"两条路。
      if (uniqueQuestionIds.length > session.total_questions) {
        await conn.rollback();
        return res.status(400).json({ error: '答案与题目数不符' });
      }

      // 审计 P3c：一次 WHERE id IN (...) 批量查题目，替代每题一查。
      var questionMap = new Map(); // id -> { topic_id, correct_answer, xp_reward }
      if (uniqueQuestionIds.length > 0) {
        var ph = uniqueQuestionIds.map(function() { return '?'; }).join(',');
        var [qRows] = await conn.query(
          'SELECT id, topic_id, correct_answer, xp_reward FROM grammar_exercises WHERE id IN (' + ph + ')',
          uniqueQuestionIds
        );
        for (var qr = 0; qr < qRows.length; qr++) {
          questionMap.set(qRows[qr].id, qRows[qr]);
        }
      }

      for (var i = 0; i < answers.length; i++) {
        var answer = answers[i];
        var questionId = parseInt(answer && answer.questionId);

        if (!questionId || isNaN(questionId)) continue;

        var question = questionMap.get(questionId);
        if (!question) continue;

        // 降级归属校验：会话按主题抽题时，丢弃不属于该主题的题目
        if (session.topic_id && question.topic_id !== session.topic_id) continue;

        var xpReward = question.xp_reward || 5;
        totalXpPool += xpReward;

        var isCorrect = _compareGrammarAnswer(answer.selectedAnswer, question.correct_answer, answer.questionType || answer.exerciseType);

        if (isCorrect) {
          earnedXp += xpReward;
          correctCount++;
        }

        // Save individual answer（grammar_results.topic_id 为 NOT NULL）
        await conn.execute(
          'INSERT INTO grammar_results (user_id, exercise_id, topic_id, user_answer, is_correct, time_spent, created_at) ' +
          'VALUES (?, ?, ?, ?, ?, ?, NOW())',
          [req.userId, questionId, question.topic_id, answer.selectedAnswer || '', isCorrect ? 1 : 0, parseInt(answer.timeSpent) || 0]
        );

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

      // Update session（quiz_sessions 真实列 score/correct_count；无 accuracy/time_spent 列）
      // 审计 🟠-4：UPDATE 加状态守卫 + affectedRows 校验（FOR UPDATE 行锁外的二道防线，
      // 万一行锁失效（如隔离级别异常）也不会对已完结会话二次发 XP）
      var [sessionUpd] = await conn.execute(
        'UPDATE quiz_sessions SET score = ?, correct_count = ?, status = "completed", completed_at = NOW() WHERE id = ? AND status = "in_progress"',
        [earnedXp, correctCount, sessionId]
      );
      if (!sessionUpd || sessionUpd.affectedRows !== 1) {
        await conn.rollback();
        return res.status(409).json({ error: '测验会话状态已变更，请勿重复提交' });
      }

      // Award XP
      var xpEarned = earnedXp + (accuracy >= 80 ? 10 : accuracy >= 50 ? 5 : 2);
      await conn.execute(
        'UPDATE user_profiles SET xp = xp + ?, daily_xp_earned = daily_xp_earned + ? WHERE user_id = ?',
        [xpEarned, xpEarned, req.userId]
      );

      // Update per-topic progress（grammar_progress，014 真实表；uk_user_topic 唯一键）
      var touchedTopicIds = [];
      for (var tId in topicDelta) {
        if (!Object.prototype.hasOwnProperty.call(topicDelta, tId)) continue;
        var delta = topicDelta[tId];
        var tid = parseInt(tId);
        touchedTopicIds.push(tid);
        await conn.execute(
          'INSERT INTO grammar_progress (user_id, topic_id, exercises_completed, correct_count, accuracy, last_practiced, updated_at) ' +
          'VALUES (?, ?, ?, ?, 0, NOW(), NOW()) ' +
          'ON DUPLICATE KEY UPDATE exercises_completed = exercises_completed + ?, correct_count = correct_count + ?, ' +
          'last_practiced = NOW(), updated_at = NOW()',
          [req.userId, tid, delta.total, delta.correct, delta.total, delta.correct]
        );
        await conn.execute(
          'INSERT INTO grammar_stats (user_id, topic, correct, total) VALUES (?, ?, ?, ?) ' +
          'ON DUPLICATE KEY UPDATE total = total + ?, correct = correct + ?',
          [req.userId, String(tid), delta.correct, delta.total, delta.total, delta.correct]
        );
      }
      // 重算所触及主题的 accuracy（与增量更新分离，避免 ODKU 赋值顺序歧义）
      if (touchedTopicIds.length > 0) {
        var accPh = touchedTopicIds.map(function() { return '?'; }).join(',');
        await conn.execute(
          'UPDATE grammar_progress SET accuracy = ROUND(correct_count * 100.0 / NULLIF(exercises_completed, 0), 1) ' +
          'WHERE user_id = ? AND topic_id IN (' + accPh + ')',
          [req.userId].concat(touchedTopicIds)
        );
      }

      // Log activity（timeSpent 一并入 metadata：quiz_sessions 无 time_spent 列）
      await conn.execute(
        'INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [req.userId, 'complete_grammar_quiz', 'quiz_session', sessionId, JSON.stringify({ score: earnedXp, accuracy: accuracy, correctCount: correctCount, xpEarned: xpEarned, timeSpent: timeSpent })]
      );

      await conn.commit();
    } catch (txErr) {
      if (conn) { try { await conn.rollback(); } catch (rbErr) { /* 连接归还时兜底 */ } }
      throw txErr;
    } finally {
      if (conn) conn.release();
    }

    res.json({
      message: '测验提交完成',
      score: earnedXp,
      totalPoints: totalXpPool, // 旧契约键名保留（即可得 xp_reward 总额）
      accuracy: accuracy,
      correctCount: correctCount,
      totalQuestions: answers.length,
      xpEarned: xpEarned,
      results: detailedResults
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Compare user answer with correct answer based on question type.
 */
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
      // 按"答错"处理，而非抛 500 导致整笔事务回滚）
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

// ============================================================
// GET /stats - Grammar learning statistics
// （委托 GrammarService.getStats：grammar_stats/grammar_results/grammar_exercises/
//   grammar_topics 全真实表；返回结构对齐 service：overview/byTopic/recentActivity/
//   accuracyTrend/weakAreas）
// ============================================================
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    var result = await GrammarService.getStats(req.userId);
    if (!result.success) {
      return res.status(500).json({ error: result.error || '获取语法统计失败' });
    }

    res.json(result.data);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /progress - Detailed progress tracking over time
// （改写为 grammar_results 真实表；首答/重试对比以每题 MIN(id) 判定首答）
// ============================================================
router.get('/progress', authenticateToken, async function(req, res, next) {
  try {
    var range = req.query.range || '90days'; // 30days, 90days, 180days

    var dateFilter = '';
    switch (range) {
      case '30days': dateFilter = 'AND gr.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'; break;
      case '90days': dateFilter = 'AND gr.created_at >= DATE_SUB(NOW(), INTERVAL 90 DAY)'; break;
      case '180days': dateFilter = 'AND gr.created_at >= DATE_SUB(NOW(), INTERVAL 180 DAY)'; break;
      default: dateFilter = ''; break;
    }

    // Daily accuracy trend
    var [dailyTrend] = await pool.execute(
      'SELECT DATE(gr.created_at) AS date, COUNT(*) AS attempts, SUM(gr.is_correct) AS correct, ' +
      'ROUND(AVG(gr.is_correct) * 100, 1) AS accuracy ' +
      'FROM grammar_results gr WHERE gr.user_id = ? ' + dateFilter +
      ' GROUP BY DATE(gr.created_at) ORDER BY date',
      [req.userId]
    );

    // Topic mastery progression
    var [topicMastery] = await pool.execute(
      'SELECT gt.title, gt.category AS category, ' +
      'COUNT(*) AS total_attempts, ROUND(AVG(gr.is_correct) * 100, 1) AS overall_accuracy, ' +
      'COUNT(DISTINCT CASE WHEN gr.is_correct = 1 THEN gr.exercise_id END) AS mastered_exercises, ' +
      '(SELECT COUNT(*) FROM grammar_exercises ge2 WHERE ge2.topic_id = gt.id AND ge2.is_active = 1) AS total_exercises_in_topic ' +
      'FROM grammar_results gr INNER JOIN grammar_exercises ge ON ge.id = gr.exercise_id ' +
      'INNER JOIN grammar_topics gt ON gt.id = gr.topic_id ' +
      'WHERE gr.user_id = ? ' + dateFilter +
      ' GROUP BY gt.id ORDER BY overall_accuracy DESC',
      [req.userId]
    );

    // First attempt vs retry improvement（MIN(id) = 最早一次作答记录）
    var [improvementData] = await pool.execute(
      'SELECT ge.question_type, ' +
      'ROUND(100 * AVG(CASE WHEN gr.id = fa.first_id THEN gr.is_correct END), 1) AS first_attempt_acc, ' +
      'ROUND(100 * AVG(CASE WHEN gr.id > fa.first_id THEN gr.is_correct END), 1) AS retry_acc ' +
      'FROM grammar_results gr INNER JOIN grammar_exercises ge ON ge.id = gr.exercise_id ' +
      'INNER JOIN (SELECT exercise_id, MIN(id) AS first_id FROM grammar_results WHERE user_id = ? GROUP BY exercise_id) fa ' +
      'ON fa.exercise_id = gr.exercise_id ' +
      'WHERE gr.user_id = ? GROUP BY ge.question_type',
      [req.userId, req.userId]
    );

    res.json({
      range: range,
      dailyTrend: dailyTrend,
      topicMastery: topicMastery,
      improvementByType: improvementData
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /recommendations - Personalized grammar recommendations
// （改写为 grammar_results 真实表；difficulty 用真实取值 'easy'）
// ============================================================
router.get('/recommendations', authenticateToken, async function(req, res, next) {
  try {
    var limit = parseInt(req.query.limit) || 8;
    if (limit < 1 || limit > 20) limit = 8;

    // Find weak areas (low accuracy topics)
    var [weakTopics] = await pool.execute(
      'SELECT gt.id AS topic_id, gt.title, gt.level, gt.category, ' +
      'COUNT(*) AS attempts, SUM(gr.is_correct) AS correct, ' +
      'ROUND(SUM(gr.is_correct) / COUNT(*) * 100, 1) AS accuracy ' +
      'FROM grammar_results gr INNER JOIN grammar_exercises ge ON ge.id = gr.exercise_id ' +
      'INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
      'WHERE gr.user_id = ? GROUP BY gt.id ' +
      'HAVING attempts >= 3 AND accuracy < 70 ORDER BY accuracy ASC LIMIT 5',
      [req.userId]
    );

    var recommendedTopics = [];
    var recommendedExercises = [];

    if (weakTopics.length > 0) {
      // Recommend exercises from weak topics that haven't been answered correctly yet
      var weakTopicIds = weakTopics.map(function(t) { return t.topic_id; });
      var placeholders = weakTopicIds.map(function() { return '?'; }).join(',');

      var [newExercises] = await pool.execute(
        'SELECT ge.id, ge.question_text, ge.question_type, ge.difficulty, ge.xp_reward, ge.topic_id, gt.title AS topic_title ' +
        'FROM grammar_exercises ge INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
        'WHERE ge.topic_id IN (' + placeholders + ') AND ge.is_active = 1 AND ge.id NOT IN ' +
        '(SELECT exercise_id FROM grammar_results WHERE user_id = ? AND is_correct = 1) ' +
        'ORDER BY RAND() LIMIT ?',
        weakTopicIds.concat([req.userId, String(limit)])
      );

      recommendedExercises = newExercises;
      recommendedTopics = weakTopics;
    } else {
      // No weakness data yet - recommend beginner-friendly topics
      var [starterExercises] = await pool.execute(
        'SELECT ge.id, ge.question_text, ge.question_type, ge.difficulty, ge.xp_reward, ge.topic_id, gt.title AS topic_title ' +
        'FROM grammar_exercises ge INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
        'WHERE ge.is_active = 1 AND ge.difficulty = "easy" AND ge.id NOT IN ' +
        '(SELECT exercise_id FROM grammar_results WHERE user_id = ?) ' +
        'ORDER BY ge.difficulty ASC, RAND() LIMIT ?',
        [req.userId, String(limit)]
      );
      recommendedExercises = starterExercises;
    }

    res.json({
      weakTopics: recommendedTopics,
      recommendedExercises: recommendedExercises,
      message: recommendedExercises.length > 0
        ? '根据你的学习情况，推荐以下练习'
        : '太棒了！你已经完成了所有推荐的语法练习。'
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /search - Search grammar content
// （SearchService.searchGrammar 走 grammar_topics 真实表，P1 已核对）
// ============================================================
router.get('/search', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());
    var limit = parseInt(req.query.limit) || 20;
    // 审计 🟡-15：limit 钳制 ≤ 50（对齐同文件 /exercises 的口径）
    if (limit < 1 || limit > 50) limit = 20;

    if (!query || query.length < 1) {
      return res.status(400).json({ error: '请输入搜索内容' });
    }

    var result = await SearchService.searchGrammar(req.userId, query, { limit: limit });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
