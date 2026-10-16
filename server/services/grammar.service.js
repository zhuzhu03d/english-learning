var pool = require('../config/database');

/**
 * GrammarService - Grammar exercises, practice, progress tracking
 */
var GrammarService = {

  /**
   * Get grammar topics list with user progress
   * @param {number} userId
   * @param {string} level - Difficulty filter
   * @returns {Array} Topics with progress info
   */
  async getTopics(userId, level) {
    try {
      var params = [userId];
      var levelClause = '';
      if (level && ['beginner', 'intermediate', 'advanced'].indexOf(level) !== -1) {
        levelClause = 'WHERE gt.level = ?';
        params.push(level);
      }

      var sql = `
        SELECT gt.id, gt.title, gt.description, gt.level, gt.category,
               gt.icon, gt.exercise_count,
               COALESCE(gp.exercises_completed, 0) as exercises_completed,
               COALESCE(gp.correct_count, 0) as correct_count,
               COALESCE(gp.accuracy, 0) as accuracy,
               gp.last_practiced
        FROM grammar_topics gt
        LEFT JOIN grammar_progress gp ON gp.topic_id = gt.id AND gp.user_id = ?
        ${levelClause}
        ORDER BY gt.level ASC, gt.category ASC, gt.title ASC
      `;
      var [rows] = await pool.query(sql, params);

      return { success: true, topics: rows };

    } catch (err) {
      console.error('Get grammar topics error:', err);
      return { success: false, error: 'Failed to get topics' };
    }
  },

  /**
   * Get a specific grammar topic with details
   * @param {number} topicId
   * @param {number} userId
   * @returns {Object} Topic details and exercises
   */
  async getTopicDetail(topicId, userId) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Get topic info
      var topicSql = `
        SELECT gt.*, COALESCE(gp.exercises_completed, 0) as exercises_completed,
               COALESCE(gp.correct_count, 0) as correct_count,
               COALESCE(gp.accuracy, 0) as accuracy,
               gp.last_practiced
        FROM grammar_topics gt
        LEFT JOIN grammar_progress gp ON gp.topic_id = gt.id AND gp.user_id = ?
        WHERE gt.id = ?
      `;
      var [topicRows] = await conn.query(topicSql, [userId, topicId]);

      if (topicRows.length === 0) {
        return { success: false, error: 'Topic not found' };
      }

      var topic = topicRows[0];

      // Get explanation/rules for this topic
      var rulesSql = `
        SELECT id, title, content, example, order_index
        FROM grammar_rules
        WHERE topic_id = ?
        ORDER BY order_index ASC
      `;
      var [rulesRows] = await conn.query(rulesSql, [topicId]);
      topic.rules = rulesRows;

      // Get sample exercises for this topic
      var exSql = `
        SELECT id, question_type, question_text, options, correct_answer,
               explanation, difficulty, hint
        FROM grammar_exercises
        WHERE topic_id = ?
          AND is_active = 1
        ORDER BY difficulty ASC, RAND()
        LIMIT 10
      `;
      var [exRows] = await conn.query(exSql, [topicId]);
      // 审计 🟠-7：sampleExercises 剥离 correct_answer（与下方 getExercises 的
      // delete rows[i].correct_answer 同款）——否则按 id 建映射后 quiz 可提交全对刷 XP
      for (var ex = 0; ex < exRows.length; ex++) {
        delete exRows[ex].correct_answer;
      }
      topic.sampleExercises = exRows;

      return { success: true, topic: topic };

    } catch (err) {
      console.error('Get topic detail error:', err);
      return { success: false, error: 'Failed to get topic detail' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Get exercises for a grammar topic (quiz mode)
   * @param {number} topicId
   * @param {number} count - Number of exercises to fetch
   * @param {string} difficulty - Optional difficulty filter
   * @returns {Array} Exercise objects
   */
  async getExercises(topicId, count, difficulty) {
    try {
      count = Math.min(count || 10, 30);
      var params = [topicId];
      var whereClauses = ['ge.topic_id = ?', 'ge.is_active = 1'];

      if (difficulty && ['easy', 'medium', 'hard'].indexOf(difficulty) !== -1) {
        whereClauses.push('ge.difficulty = ?');
        params.push(difficulty);
      }

      var sql = `
        SELECT ge.id, ge.question_type, ge.question_text, ge.options,
               ge.correct_answer, ge.explanation, ge.difficulty, ge.hint,
               ge.time_limit
        FROM grammar_exercises ge
        WHERE ${whereClauses.join(' AND ')}
        ORDER BY RAND()
        LIMIT ?
      `;
      params.push(count);
      var [rows] = await pool.query(sql, params);

      // Shuffle options for each exercise (don't reveal which is correct)
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].options) {
          rows[i].shuffledOptions = this._shuffleOptions(rows[i].options);
        }
        delete rows[i].correct_answer;
      }

      return { success: true, exercises: rows, total: rows.length };

    } catch (err) {
      console.error('Get exercises error:', err);
      return { success: false, error: 'Failed to get exercises' };
    }
  },

  /**
   * Submit answer for a grammar exercise
   * @param {number} userId
   * @param {number} exerciseId
   * @param {string|number} userAnswer
   * @param {number} timeSpent - Seconds spent on this question
   * @returns {Object} Result with correctness and explanation
   */
  async submitAnswer(userId, exerciseId, userAnswer, timeSpent) {
    var conn;
    try {
      conn = await pool.getConnection();
      await conn.beginTransaction(); // 审计 Q3：原代码 commit 无 begin（无原子性）

      // Get the exercise with correct answer
      var exSql = `
        SELECT id, topic_id, question_type, question_text, options,
               correct_answer, explanation, difficulty, xp_reward
        FROM grammar_exercises
        WHERE id = ? AND is_active = 1
      `;
      var [exRows] = await conn.query(exSql, [exerciseId]);

      if (exRows.length === 0) {
        return { success: false, error: 'Exercise not found' };
      }

      var exercise = exRows[0];

      // Normalize and compare answers
      var normalizedUserAnswer = String(userAnswer).trim().toLowerCase();
      var normalizedCorrect = String(exercise.correct_answer).trim().toLowerCase();
      var isCorrect = normalizedUserAnswer === normalizedCorrect;

      // For multiple choice, also check by index
      if (!isCorrect && !isNaN(parseInt(userAnswer))) {
        var options = exercise.options;
        if (options) {
          try {
            if (typeof options === 'string') options = JSON.parse(options);
            var selectedIndex = parseInt(userAnswer);
            if (selectedIndex >= 0 && selectedIndex < options.length) {
              isCorrect = options[selectedIndex].trim().toLowerCase() === normalizedCorrect;
            }
          } catch (e) { /* ignore parse error */ }
        }
      }

      // Record the result
      var recordSql = `
        INSERT INTO grammar_results (
          user_id, exercise_id, topic_id, user_answer,
          is_correct, time_spent, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, NOW())
      `;
      await conn.query(recordSql, [
        userId, exerciseId, exercise.topic_id,
        userAnswer, isCorrect ? 1 : 0, timeSpent || 0
      ]);

      // Update grammar stats（001 的 grammar_stats 仅 user_id/topic/correct/total，无时间列）
      var statsUpdateSql = `
        INSERT INTO grammar_stats (user_id, topic, correct, total)
        VALUES (?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE
          total = total + 1,
          correct = correct + ?
      `;
      await conn.query(statsUpdateSql, [
        userId, exercise.topic_id || 'general',
        isCorrect ? 1 : 0
      ]);

      // Update topic-level progress
      var progressSql = `
        INSERT INTO grammar_progress (
          user_id, topic_id, exercises_completed, correct_count,
          accuracy, last_practiced, updated_at
        ) VALUES (?, ?, 1, ?, ?, NOW(), NOW())
        ON DUPLICATE KEY UPDATE
          exercises_completed = exercises_completed + 1,
          correct_count = correct_count + ?,
          accuracy = ROUND((correct_count + ?) / (exercises_completed + 1.0) * 100, 1),
          last_practiced = NOW(),
          updated_at = NOW()
      `;
      await conn.query(progressSql, [
        userId, exercise.topic_id,
        isCorrect ? 1 : 0,
        isCorrect ? 1 : 0,
        isCorrect ? 1 : 0
      ]);

      // Award XP（注：conn 事务内，不能用 XpService，保留 conn 直写；
      //   user_profiles 无 updated_at 列，001 DDL）
      var xpEarned = isCorrect ? (exercise.xp_reward || 5) : 1;
      var xpSql = `
        UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?,
            daily_xp_earned = COALESCE(daily_xp_earned, 0) + ?
        WHERE user_id = ?
      `;
      await conn.query(xpSql, [xpEarned, xpEarned, userId]);

      // Log to question_records for compatibility
      var logSql = `
        INSERT INTO question_records (
          user_id, type, word, question, topic, level,
          correct, xp, score, total, user_answer, created_at
        ) VALUES (?, 'grammar', ?, ?, ?, ?, ?, ?, ?, 100, ?, NOW())
      `;
      await conn.query(logSql, [
        userId,
        exercise.question_type || '',
        exercise.question_text,
        exercise.topic_id || 'general',
        exercise.difficulty || 'medium',
        isCorrect ? 1 : 0,
        xpEarned,
        isCorrect ? 100 : 0,
        userAnswer
      ]);

      await conn.commit();

      return {
        success: true,
        correct: isCorrect,
        correctAnswer: exercise.correct_answer,
        explanation: exercise.explanation,
        xpEarned: xpEarned,
        message: isCorrect ? 'Correct! +' + xpEarned + ' XP' : 'Incorrect. The answer was: ' + exercise.correct_answer
      };

    } catch (err) {
      console.error('Submit answer error:', err);
      if (conn) { try { await conn.rollback(); } catch (rbErr) {} } // 审计 Q3：补 rollback
      return { success: false, error: 'Failed to submit answer' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Start a grammar quiz session (multiple exercises)
   * @param {number} userId
   * @param {number} topicId
   * @param {number} exerciseCount
   * @param {string} difficulty
   * @returns {Object} Quiz session data
   */
  async startQuiz(userId, topicId, exerciseCount, difficulty) {
    try {
      exerciseCount = Math.min(exerciseCount || 10, 20);

      // Generate session ID
      var sessionId = 'gq_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8);

      // Get exercises
      var result = await this.getExercises(topicId, exerciseCount, difficulty);
      if (!result.success) {
        return result;
      }

      // Create session record
      var sessionSql = `
        INSERT INTO quiz_sessions (
          user_id, session_id, quiz_type, topic_id,
          total_questions, status, started_at
        ) VALUES (?, ?, 'grammar', ?, ?, 'in_progress', NOW())
      `;
      await pool.query(sessionSql, [userId, sessionId, topicId, result.exercises.length]);

      return {
        success: true,
        sessionId: sessionId,
        exercises: result.exercises,
        totalQuestions: result.exercises.length,
        timeLimit: result.exercises.length * 60
      };

    } catch (err) {
      console.error('Start quiz error:', err);
      return { success: false, error: 'Failed to start quiz' };
    }
  },

  /**
   * Submit complete quiz results
   * @param {number} userId
   * @param {string} sessionId
   * @param {Array} answers - Array of {exerciseId, answer, timeSpent}
   * @returns {Object} Quiz results summary
   */
  async submitQuizResults(userId, sessionId, answers) {
    var conn;
    try {
      conn = await pool.getConnection();
      await conn.beginTransaction();

      // Verify session belongs to this user
      var sessionSql = `
        SELECT * FROM quiz_sessions
        WHERE session_id = ? AND user_id = ? AND status = 'in_progress'
      `;
      var [sessionRows] = await conn.query(sessionSql, [sessionId, userId]);

      if (sessionRows.length === 0) {
        return { success: false, error: 'Invalid or expired quiz session' };
      }

      var session = sessionRows[0];
      var totalCorrect = 0;
      var totalXP = 0;
      var results = [];

      for (var i = 0; i < answers.length; i++) {
        var ans = answers[i];

        // Get correct answer
        var exSql = `SELECT correct_answer, topic_id, difficulty FROM grammar_exercises WHERE id = ?`;
        var [exRows] = await conn.query(exSql, [ans.exerciseId]);
        if (exRows.length === 0) continue;

        var ex = exRows[0];
        var isCorrect = String(ans.answer).trim().toLowerCase() === String(ex.correct_answer).trim().toLowerCase();

        if (isCorrect) totalCorrect++;
        var xpForThis = isCorrect ? 5 : 1;
        totalXP += xpForThis;

        // Record individual result（grammar_results 无 session_id 列，014 DDL）
        var recordSql = `
          INSERT INTO grammar_results (
            user_id, exercise_id, topic_id,
            user_answer, is_correct, time_spent, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, NOW())
        `;
        await conn.query(recordSql, [
          userId, ans.exerciseId, ex.topic_id,
          ans.answer, isCorrect ? 1 : 0, ans.timeSpent || 0
        ]);

        results.push({
          exerciseId: ans.exerciseId,
          correct: isCorrect,
          correctAnswer: ex.correct_answer
        });
      }

      // Update session status（quiz_sessions 真实列为 correct_count，无 total_correct/duration_sec）
      var updateSessionSql = `
        UPDATE quiz_sessions SET
          score = ?,
          correct_count = ?,
          status = 'completed',
          completed_at = NOW()
        WHERE id = ?
      `;
      await conn.query(updateSessionSql, [
        Math.round((totalCorrect / answers.length) * 100),
        totalCorrect, session.id
      ]);

      // Award bonus XP for good performance
      var bonusXP = 0;
      var accuracy = totalCorrect / answers.length;
      if (accuracy >= 0.9) bonusXP = 15;
      else if (accuracy >= 0.7) bonusXP = 10;
      else if (accuracy >= 0.5) bonusXP = 5;
      totalXP += bonusXP;

      // Update user XP（注：conn 事务内，不能用 XpService，保留 conn 直写）
      await conn.query(
        'UPDATE user_profiles SET xp = COALESCE(xp, 0) + ?, daily_xp_earned = COALESCE(daily_xp_earned, 0) + ? WHERE user_id = ?',
        [totalXP, totalXP, userId]
      );

      await conn.commit();

      return {
        success: true,
        results: results,
        summary: {
          totalQuestions: answers.length,
          correct: totalCorrect,
          accuracy: Math.round(accuracy * 100),
          xpEarned: totalXP,
          bonusXP: bonusXP
        },
        message: 'Quiz completed! You got ' + totalCorrect + '/' + answers.length + ' correct.'
      };

    } catch (err) {
      if (conn) await conn.rollback();
      console.error('Submit quiz results error:', err);
      return { success: false, error: 'Failed to submit quiz results' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Get grammar statistics for a user
   * @param {number} userId
   * @returns {Object} Grammar statistics
   */
  async getStats(userId) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Overall stats from grammar_stats table
      var overallSql = `
        SELECT
          SUM(correct) as total_correct,
          SUM(total) as total_attempted,
          COUNT(*) as topics_practiced,
          ROUND(SUM(correct) / NULLIF(SUM(total), 0) * 100, 1) as overall_accuracy
        FROM grammar_stats WHERE user_id = ?
      `;
      var [overallRows] = await conn.query(overallSql, [userId]);
      var overall = overallRows[0];

      // Stats by topic
      var byTopicSql = `
        SELECT gs.topic, gs.correct, gs.total,
               ROUND(gs.correct / NULLIF(gs.total, 0) * 100, 1) as accuracy,
               gt.title, gt.category, gt.level
        FROM grammar_stats gs
        LEFT JOIN grammar_topics gt ON gt.title = gs.topic OR gt.id = CAST(gs.topic AS UNSIGNED)
        WHERE gs.user_id = ?
        ORDER BY gs.total DESC
        LIMIT 15
      `;
      var [byTopicRows] = await conn.query(byTopicSql, [userId]);

      // Recent exercise history
      var recentSql = `
        SELECT gr.id, gr.is_correct, gr.time_spent, gr.created_at,
               ge.question_type, ge.difficulty, gt.title as topic_title
        FROM grammar_results gr
        LEFT JOIN grammar_exercises ge ON ge.id = gr.exercise_id
        LEFT JOIN grammar_topics gt ON gt.id = ge.topic_id
        WHERE gr.user_id = ?
        ORDER BY gr.created_at DESC
        LIMIT 20
      `;
      var [recentRows] = await conn.query(recentSql, [userId]);

      // Accuracy trend over last 14 days
      var trendSql = `
        SELECT DATE(gr.created_at) as date,
               COUNT(*) as attempts,
               SUM(gr.is_correct) as correct,
               ROUND(SUM(gr.is_correct) / COUNT(*) * 100, 1) as accuracy
        FROM grammar_results gr
        WHERE gr.user_id = ?
          AND gr.created_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)
        GROUP BY DATE(gr.created_at)
        ORDER BY date ASC
      `;
      var [trendRows] = await conn.query(trendSql, [userId]);

      // Weak areas (topics with lowest accuracy, min 3 attempts)
      var weakSql = `
        SELECT gs.topic, gs.correct, gs.total,
               ROUND(gs.correct / NULLIF(gs.total, 0) * 100, 1) as accuracy
        FROM grammar_stats gs
        WHERE gs.user_id = ? AND gs.total >= 3
        ORDER BY accuracy ASC
        LIMIT 5
      `;
      var [weakRows] = await conn.query(weakSql, [userId]);

      return {
        success: true,
        data: {
          overview: overall,
          byTopic: byTopicRows,
          recentActivity: recentRows,
          accuracyTrend: trendRows,
          weakAreas: weakRows
        }
      };

    } catch (err) {
      console.error('Get grammar stats error:', err);
      return { success: false, error: 'Failed to get grammar stats' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Get recommended next topic based on user's weak areas
   * @param {number} userId
   * @returns {Object} Recommended topic
   */
  async getRecommendation(userId) {
    try {
      var sql = `
        SELECT gs.topic, gs.total, gs.correct,
               ROUND(gs.correct / NULLIF(gs.total, 0) * 100, 1) as accuracy,
               gt.id as topic_id, gt.title, gt.level, gt.category,
               gt.exercise_count
        FROM grammar_stats gs
        LEFT JOIN grammar_topics gt ON gt.title = gs.topic
        WHERE gs.user_id = ?
          AND gs.total >= 2
          AND (gs.correct / NULLIF(gs.total, 0)) < 0.7
        ORDER BY accuracy ASC, gs.total DESC
        LIMIT 1
      `;
      var [rows] = await pool.query(sql, [userId]);

      if (rows.length > 0) {
        return {
          success: true,
          recommendation: rows[0],
          reason: 'Focus on your weakest area'
        };
      }

      // If no weak areas, suggest unpracticed topic
      var newTopicSql = `
        SELECT gt.* FROM grammar_topics gt
        LEFT JOIN grammar_stats gs ON gs.user_id = ? AND gs.topic = gt.title
        WHERE gs.topic IS NULL
        ORDER BY gt.level ASC, gt.exercise_count DESC
        LIMIT 1
      `;
      var [newRows] = await pool.query(newTopicSql, [userId]);

      if (newRows.length > 0) {
        return {
          success: true,
          recommendation: newRows[0],
          reason: 'Try a new topic you haven\'t practiced yet'
        };
      }

      return {
        success: true,
        recommendation: null,
        message: 'Great job! All topics are well-practiced.'
      };

    } catch (err) {
      console.error('Get recommendation error:', err);
      return { success: false, error: 'Failed to get recommendation' };
    }
  },

  /**
   * Shuffle array of options (Fisher-Yates)
   * @private
   */
  _shuffleOptions: function(options) {
    if (!options) return [];
    if (typeof options === 'string') {
      try { options = JSON.parse(options); } catch(e) { return []; }
    }
    var arr = options.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
    }
    return arr;
  }
};

module.exports = GrammarService;
