/**
 * Grammar Routes
 * Grammar topics, exercises, quiz sessions, answer submission, progress tracking.
 * Target: ~400 lines
 */

var express = require('express');
var pool = require('../config/database');
var GrammarService = require('../services/grammar.service');
var SearchService = require('../services/search.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { sanitizeInput } = require('../middleware/sanitizer');
var { apiLimiter } = require('../middleware/rateLimiter');
var router = express.Router();

router.use(apiLimiter);

// ============================================================
// GET /topics - Grammar topics list with filtering
// ============================================================
router.get('/topics', authenticateToken, async function(req, res, next) {
  try {
    var level = req.query.level || '';
    var category = req.query.category || '';
    var difficulty = req.query.difficulty ? parseInt(req.query.difficulty) : null;
    var search = sanitizeInput((req.query.search || '').trim());

    // P1 grammar 上线：service 方法是 getTopics(userId, level)，适配调用
    var result = await GrammarService.getTopics(req.userId, level);

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /topics/:id - Topic detail with exercises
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

    // Get user's exercise history for this topic（用 grammar_results，P1 上线适配）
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
// ============================================================
router.get('/categories', authenticateToken, async function(req, res, next) {
  try {
    var [categories] = await pool.execute(
      'SELECT gc.id, gc.name, gc.description, gc.icon, COUNT(gt.id) AS topic_count, ' +
      'MIN(gt.level) AS min_level, MAX(gt.level) AS max_level ' +
      'FROM grammar_categories gc LEFT JOIN grammar_topics gt ON gt.category_id = gc.id AND gt.is_active = 1 ' +
      'GROUP BY gc.id ORDER BY gc.sort_order ASC'
    );

    res.json({ categories: categories });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /exercises - Exercise listing (optionally filtered by topic)
// ============================================================
router.get('/exercises', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 15;
    var topicId = req.query.topicId ? parseInt(req.query.topicId) : null;
    var type = req.query.type || ''; // fill_blank, multiple_choice, sentence_ordering, error_correction
    var difficulty = req.query.difficulty ? parseInt(req.query.difficulty) : null;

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
      conditions.push('ge.exercise_type = ?');
      params.push(type);
    }
    if (difficulty !== null && !isNaN(difficulty)) {
      conditions.push('ge.difficulty = ?');
      params.push(difficulty);
    }

    var whereClause = 'WHERE ' + conditions.join(' AND ');

    var countSql = 'SELECT COUNT(*) AS total FROM grammar_exercises ge ' + whereClause;
    var [countResult] = await pool.execute(countSql, params);
    var total = countResult[0].total;

    var dataSql =
      'SELECT ge.id, ge.question_text, ge.exercise_type, ge.difficulty, ge.points, ge.topic_id, ' +
      'gt.title AS topic_title, gt.category_id, ' +
      'COALESCE(ua.is_correct, NULL) AS user_answered_correctly, ua.selected_answer AS user_last_answer ' +
      'FROM grammar_exercises ge ' +
      'LEFT JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
      'LEFT JOIN user_answers ua ON ua.exercise_id = ge.id AND ua.item_type = "grammar" AND ua.user_id = ? ' +
      whereClause + ' ORDER BY ge.difficulty ASC, ge.id ASC LIMIT ? OFFSET ?';

    // mysql2 预编译协议下 LIMIT/OFFSET 的参数须以字符串绑定（数字会报
    // ER_WRONG_ARGUMENTS / Incorrect arguments to mysqld_stmt_execute）
    params.unshift(req.userId);
    params.push(String(limit), String(offset));

    var [exercises] = await pool.execute(dataSql, params);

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
// ============================================================
router.post('/quiz/start', authenticateToken, async function(req, res, next) {
  try {
    var topicId = req.body.topicId ? parseInt(req.body.topicId) : null;
    var questionCount = parseInt(req.body.questionCount) || 10;
    var difficulty = req.body.difficulty || ''; // easy, medium, hard, mixed
    var types = req.body.types; // Array of exercise types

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

    if (difficulty === 'easy') {
      conditions.push('ge.difficulty <= 2');
    } else if (difficulty === 'medium') {
      conditions.push('ge.difficulty >= 2 AND ge.difficulty <= 4');
    } else if (difficulty === 'hard') {
      conditions.push('ge.difficulty >= 4');
    }
    // mixed = no filter

    if (Array.isArray(types) && types.length > 0) {
      var placeholders = types.map(function() { return '?'; }).join(',');
      conditions.push('ge.exercise_type IN (' + placeholders + ')');
      params = params.concat(types);
    }

    var whereClause = 'WHERE ' + conditions.join(' AND ');
    // mysql2 预编译协议下 LIMIT 的参数须以字符串绑定（数字会报
    // ER_WRONG_ARGUMENTS / Incorrect arguments to mysqld_stmt_execute）
    params.push(String(questionCount));

    var [questions] = await pool.execute(
      'SELECT ge.* FROM grammar_exercises ge ' + whereClause + ' ORDER BY RAND() LIMIT ?',
      params
    );

    if (questions.length < Math.min(questionCount, 5)) {
      return res.status(400).json({ error: '没有足够的题目来生成测验，请调整筛选条件' });
    }

    // Create quiz session record
    var [sessionResult] = await pool.execute(
      'INSERT INTO quiz_sessions (user_id, session_type, topic_id, total_questions, status, started_at) VALUES (?, "grammar", ?, ?, "in_progress", NOW())',
      [req.userId, topicId, questions.length]
    );
    var sessionId = sessionResult.insertId;

    // Map questions to session
    for (var i = 0; i < questions.length; i++) {
      await pool.execute(
        'INSERT INTO session_questions (session_id, question_id, item_type, sort_order) VALUES (?, ?, "grammar", ?)',
        [sessionId, questions[i].id, i + 1]
      );
    }

    // Strip correct answers from response
    var safeQuestions = questions.map(function(q) {
      return {
        id: q.id,
        questionText: q.question_text,
        exerciseType: q.exercise_type,
        difficulty: q.difficulty,
        points: q.points,
        options: q.options,
        blanksCount: q.blanks_count,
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

    // Verify session ownership and status
    var [sessionRows] = await pool.execute(
      'SELECT * FROM quiz_sessions WHERE id = ? AND user_id = ? AND session_type = "grammar" AND status = "in_progress"',
      [sessionId, req.userId]
    );

    if (!sessionRows[0]) {
      return res.status(404).json({ error: '测验会话不存在或已结束' });
    }

    var session = sessionRows[0];
    var totalPoints = 0;
    var earnedPoints = 0;
    var correctCount = 0;
    var detailedResults = [];
    var conn;

    try {
      conn = await pool.getConnection();
      await conn.beginTransaction();

      // 审计 P3c：原代码每题单独 SELECT correct_answer（N 次往返）。
      // 改为：先收集所有 questionId，一次 WHERE id IN (...) 批量查，建 Map。
      var validQuestionIds = [];
      for (var q = 0; q < answers.length; q++) {
        var qid = parseInt(answers[q].questionId);
        if (qid && !isNaN(qid)) validQuestionIds.push(qid);
      }
      var questionMap = new Map(); // id -> {correct_answer, points}
      if (validQuestionIds.length > 0) {
        var uniqIds = Array.from(new Set(validQuestionIds));
        var ph = uniqIds.map(function() { return '?'; }).join(',');
        var [qRows] = await conn.query(
          'SELECT id, correct_answer, points FROM grammar_exercises WHERE id IN (' + ph + ')',
          uniqIds
        );
        for (var qr = 0; qr < qRows.length; qr++) {
          questionMap.set(qRows[qr].id, qRows[qr]);
        }
      }

      for (var i = 0; i < answers.length; i++) {
        var answer = answers[i];
        var questionId = parseInt(answer.questionId);

        if (!questionId || isNaN(questionId)) continue;

        var question = questionMap.get(questionId);
        if (!question) continue;

        totalPoints += question.points || 1;

        var isCorrect = _compareGrammarAnswer(answer.selectedAnswer, question.correct_answer, answer.exerciseType);

        if (isCorrect) {
          earnedPoints += question.points || 1;
          correctCount++;
        }

        // Save individual answer
        await conn.execute(
          'INSERT INTO user_answers (user_id, exercise_id, item_type, selected_answer, is_correct, submitted_at, session_id) VALUES (?, ?, "grammar", ?, ?, NOW(), ?) ON DUPLICATE KEY UPDATE selected_answer = ?, is_correct = ?, submitted_at = NOW()',
          [req.userId, questionId, answer.selectedAnswer || '', isCorrect, sessionId, answer.selectedAnswer || '', isCorrect]
        );

        detailedResults.push({
          questionId: questionId,
          isCorrect: isCorrect,
          correctAnswer: question.correct_answer,
          userAnswer: answer.selectedAnswer,
          points: isCorrect ? (question.points || 1) : 0
        });
      }

      var accuracy = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;

      // Update session
      await conn.execute(
        'UPDATE quiz_sessions SET score = ?, accuracy = ?, correct_count = ?, time_spent = ?, status = "completed", completed_at = NOW() WHERE id = ?',
        [earnedPoints, accuracy, correctCount, timeSpent, sessionId]
      );

      // Award XP
      var xpEarned = earnedPoints + (accuracy >= 80 ? 10 : accuracy >= 50 ? 5 : 2);
      await conn.execute(
        'UPDATE user_profiles SET xp = xp + ?, daily_xp_earned = daily_xp_earned + ? WHERE user_id = ?',
        [xpEarned, xpEarned, req.userId]
      );

      // Update grammar stats
      await conn.execute(
        'INSERT INTO user_grammar_stats (user_id, exercises_completed, correct_count, total_points, last_activity) VALUES (?, 1, ?, ?, NOW()) ' +
        'ON DUPLICATE KEY UPDATE exercises_completed = exercises_completed + 1, correct_count = correct_count + ?, total_points = total_points + ?, last_activity = NOW()',
        [req.userId, correctCount, earnedPoints, correctCount, earnedPoints]
      );

      // Log activity
      await conn.execute(
        'INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [req.userId, 'complete_grammar_quiz', 'quiz_session', sessionId, JSON.stringify({ score: earnedPoints, accuracy: accuracy, correctCount: correctCount, xpEarned: xpEarned })]
      );

      await conn.commit();
    } finally {
      if (conn) conn.release();
    }

    res.json({
      message: '测验提交完成',
      score: earnedPoints,
      totalPoints: totalPoints,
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
 * Compare user answer with correct answer based on exercise type.
 */
function _compareGrammarAnswer(userAnswer, correctAnswer, exerciseType) {
  if (!userAnswer || !correctAnswer) return false;

  switch (exerciseType) {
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
      // Compare as arrays
      var userOrder = typeof userAnswer === 'string' ? JSON.parse(userAnswer) : userAnswer;
      var correctOrder = typeof correctAnswer === 'string' ? JSON.parse(correctAnswer) : correctAnswer;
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
// ============================================================
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    // Overall stats from user_grammar_stats
    var [statsRow] = await pool.execute(
      'SELECT * FROM user_grammar_stats WHERE user_id = ?',
      [req.userId]
    );

    var stats = statsRow[0] || { exercises_completed: 0, correct_count: 0, total_points: 0 };

    // By topic performance
    var [topicStats] = await pool.execute(
      'SELECT gt.id, gt.title, gt.category_id, gc.name AS category_name, ' +
      'COUNT(DISTINCT ua.exercise_id) AS attempts, SUM(CASE WHEN ua.is_correct = 1 THEN 1 ELSE 0 END) AS correct, ' +
      'AVG(ua.score) AS avg_score, MAX(ua.score) AS best_score ' +
      'FROM grammar_exercises ge ' +
      'INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
      'INNER JOIN grammar_categories gc ON gc.id = gt.category_id ' +
      'LEFT JOIN user_answers ua ON ua.exercise_id = ge.id AND ua.item_type = "grammar" AND ua.user_id = ? ' +
      'WHERE ge.is_active = 1 GROUP BY gt.id ORDER BY correct DESC LIMIT 20',
      [req.userId]
    );

    // By exercise type breakdown
    var [typeStats] = await pool.execute(
      'SELECT ge.exercise_type, COUNT(*) AS total, SUM(CASE WHEN ua.is_correct = 1 THEN 1 ELSE 0 END) AS correct, ' +
      'ROUND(AVG(CASE WHEN ua.is_correct = 1 THEN 100 ELSE 0 END), 1) AS accuracy_rate ' +
      'FROM grammar_exercises ge LEFT JOIN user_answers ua ON ua.exercise_id = ge.id AND ua.item_type = "grammar" AND ua.user_id = ? ' +
      'WHERE ge.is_active = 1 GROUP BY ge.exercise_type',
      [req.userId]
    );

    // By difficulty distribution
    var [diffStats] = await pool.execute(
      'SELECT ge.difficulty, COUNT(*) AS total, SUM(CASE WHEN ua.is_correct = 1 THEN 1 ELSE 0 END) AS correct ' +
      'FROM grammar_exercises ge LEFT JOIN user_answers ua ON ua.exercise_id = ge.id AND ua.item_type = "grammar" AND ua.user_id = ? ' +
      'WHERE ge.is_active = 1 GROUP BY ge.difficulty ORDER BY ge.difficulty',
      [req.userId]
    );

    // Recent quiz sessions
    var [recentQuizzes] = await pool.execute(
      'SELECT qs.id, qs.total_questions, qs.score, qs.accuracy, qs.correct_count, qs.time_spent, qs.completed_at, qs.status ' +
      'FROM quiz_sessions qs WHERE qs.user_id = ? AND qs.session_type = "grammar" ORDER BY qs.completed_at DESC LIMIT 10',
      [req.userId]
    );

    // Weak areas (lowest accuracy topics with at least 3 attempts)
    var [weakAreas] = await pool.execute(
      'SELECT gt.title, gc.name AS category_name, COUNT(*) AS attempts, ' +
      'ROUND(SUM(CASE WHEN ua.is_correct = 1 THEN 1 ELSE 0 END) / COUNT(*) * 100, 1) AS accuracy ' +
      'FROM user_answers ua INNER JOIN grammar_exercises ge ON ge.id = ua.exercise_id ' +
      'INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
      'INNER JOIN grammar_categories gc ON gc.id = gt.category_id ' +
      'WHERE ua.user_id = ? AND ua.item_type = "grammar" GROUP BY gt.id HAVING attempts >= 3 ORDER BY accuracy ASC LIMIT 5',
      [req.userId]
    );

    // Streak data
    var [streakData] = await pool.execute(
      'SELECT COUNT(DISTINCT DATE(submitted_at)) AS active_days FROM user_answers WHERE user_id = ? AND item_type = "grammar" AND submitted_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)',
      [req.userId]
    );

    res.json({
      exercisesCompleted: stats.exercises_completed || 0,
      correctAnswers: stats.correct_count || 0,
      totalPoints: stats.total_points || 0,
      overallAccuracy: stats.exercises_completed > 0 ? Math.round((stats.correct_count / stats.exercises_completed) * 100) : 0,
      activeDaysLast30: streakData[0].active_days || 0,
      byTopic: topicStats,
      byExerciseType: typeStats,
      byDifficulty: diffStats,
      recentQuizzes: recentQuizzes,
      weakAreas: weakAreas
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /progress - Detailed progress tracking over time
// ============================================================
router.get('/progress', authenticateToken, async function(req, res, next) {
  try {
    var range = req.query.range || '90days'; // 30days, 90days, 180days

    var dateFilter = '';
    switch (range) {
      case '30days': dateFilter = 'AND submitted_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'; break;
      case '90days': dateFilter = 'AND submitted_at >= DATE_SUB(NOW(), INTERVAL 90 DAY)'; break;
      case '180days': dateFilter = 'AND submitted_at >= DATE_SUB(NOW(), INTERVAL 180 DAY)'; break;
      default: dateFilter = ''; break;
    }

    // Daily accuracy trend
    var [dailyTrend] = await pool.execute(
      'SELECT DATE(submitted_at) AS date, COUNT(*) AS attempts, SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct, ' +
      'ROUND(AVG(CASE WHEN is_correct = 1 THEN 100 ELSE 0 END), 1) AS accuracy ' +
      'FROM user_answers WHERE user_id = ? AND item_type = "grammar" ' + dateFilter +
      ' GROUP BY DATE(submitted_at) ORDER BY date',
      [req.userId]
    );

    // Topic mastery progression
    var [topicMastery] = await pool.execute(
      'SELECT gt.title, gc.name AS category, ' +
      'COUNT(*) AS total_attempts, ROUND(AVG(CASE WHEN is_correct = 1 THEN 100 ELSE 0 END), 1) AS overall_accuracy, ' +
      'COUNT(DISTINCT CASE WHEN is_correct = 1 THEN exercise_id END) AS mastered_exercises, ' +
      '(SELECT COUNT(*) FROM grammar_exercises WHERE topic_id = gt.id AND is_active = 1) AS total_exercises_in_topic ' +
      'FROM user_answers ua INNER JOIN grammar_exercises ge ON ge.id = ua.exercise_id ' +
      'INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
      'INNER JOIN grammar_categories gc ON gc.id = gt.category_id ' +
      'WHERE ua.user_id = ? AND ua.item_type = "grammar" ' + dateFilter +
      ' GROUP BY gt.id ORDER BY overall_accuracy DESC',
      [req.userId]
    );

    // First attempt vs retry improvement
    var [improvementData] = await pool.execute(
      'SELECT ge.exercise_type, ' +
      'AVG(CASE WHEN ua.attempt_number = 1 THEN CASE WHEN ua.is_correct = 1 THEN 100 ELSE 0 END END) AS first_attempt_acc, ' +
      'AVG(CASE WHEN ua.attempt_number > 1 THEN CASE WHEN ua.is_correct = 1 THEN 100 ELSE 0 END END) AS retry_acc ' +
      'FROM user_answers ua INNER JOIN grammar_exercises ge ON ge.id = ua.exercise_id ' +
      'WHERE ua.user_id = ? AND ua.item_type = "grammar" GROUP BY ge.exercise_type',
      [req.userId]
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
// ============================================================
router.get('/recommendations', authenticateToken, async function(req, res, next) {
  try {
    var limit = parseInt(req.query.limit) || 8;
    if (limit < 1 || limit > 20) limit = 8;

    // Find weak areas (low accuracy topics)
    var [weakTopics] = await pool.execute(
      'SELECT gt.id AS topic_id, gt.title, gt.level, gt.category_id, ' +
      'COUNT(*) AS attempts, SUM(CASE WHEN ua.is_correct = 1 THEN 1 ELSE 0 END) AS correct, ' +
      'ROUND(SUM(CASE WHEN ua.is_correct = 1 THEN 1 ELSE 0 END) / COUNT(*) * 100, 1) AS accuracy ' +
      'FROM user_answers ua INNER JOIN grammar_exercises ge ON ge.id = ua.exercise_id ' +
      'INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
      'WHERE ua.user_id = ? AND ua.item_type = "grammar" GROUP BY gt.id ' +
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
        'SELECT ge.id, ge.question_text, ge.exercise_type, ge.difficulty, ge.points, ge.topic_id, gt.title AS topic_title ' +
        'FROM grammar_exercises ge INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
        'WHERE ge.topic_id IN (' + placeholders + ') AND ge.is_active = 1 AND ge.id NOT IN ' +
        '(SELECT exercise_id FROM user_answers WHERE user_id = ? AND item_type = "grammar" AND is_correct = 1) ' +
        'ORDER BY RAND() LIMIT ?',
        weakTopicIds.concat([req.userId, String(limit)])
      );

      recommendedExercises = newExercises;
      recommendedTopics = weakTopics;
    } else {
      // No weakness data yet - recommend beginner-friendly topics
      var [starterExercises] = await pool.execute(
        'SELECT ge.id, ge.question_text, ge.exercise_type, ge.difficulty, ge.points, ge.topic_id, gt.title AS topic_title ' +
        'FROM grammar_exercises ge INNER JOIN grammar_topics gt ON gt.id = ge.topic_id ' +
        'WHERE ge.is_active = 1 AND ge.difficulty <= 2 AND ge.id NOT IN ' +
        '(SELECT exercise_id FROM user_answers WHERE user_id = ? AND item_type = "grammar") ' +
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
// ============================================================
router.get('/search', authenticateToken, async function(req, res, next) {
  try {
    var query = sanitizeInput((req.query.q || '').trim());
    var limit = parseInt(req.query.limit) || 20;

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
