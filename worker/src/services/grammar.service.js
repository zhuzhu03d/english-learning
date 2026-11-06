'use strict';

/* ===== GrammarService（自 server/services/grammar.service.js 移植，Wave1-②）=====
 * 差异：
 *   - db 依赖注入（D1 shim，execute/query 契约同 mysql2 pool 的 [rows, fields] 形态）
 *   - 交互式事务（getConnection/beginTransaction，审计 Q3 修复点）按 state-writer
 *     范式重设计：读段照旧单发 execute；写段收拢为一次 db.d1.batch()（原子语句组，
 *     spike S2 已证原子回滚），XP 改走 XpService.award（审计 Q2：禁散写 user_profiles）
 *   - 方言：RAND()→RANDOM()；NOW()→datetime('now')；ON DUPLICATE KEY→
 *     ON CONFLICT DO UPDATE；CAST(x AS UNSIGNED)→CAST(x AS INTEGER)；
 *     整数除法改 * 1.0 / * 100.0（SQLite / 对 INTEGER 截断，MySQL 为浮点除）
 *   - 日期列返回 UTC 字符串（utils/sqlite-date 处理语义），无 mysql2 Date 对象
 */

var XpService = require('./xp.service');

var GrammarService = {

  /**
   * Get grammar topics list with user progress
   * @param {Object} db - D1 shim
   * @param {number} userId
   * @param {string} level - Difficulty filter
   * @returns {Object} { success, topics }
   */
  async getTopics(db, userId, level) {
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
      var result = await db.query(sql, params);

      return { success: true, topics: result[0] };

    } catch (err) {
      console.error('Get grammar topics error:', err);
      return { success: false, error: 'Failed to get topics' };
    }
  },

  /**
   * Get a specific grammar topic with details
   * @param {Object} db
   * @param {number} topicId
   * @param {number} userId
   * @returns {Object} Topic details and exercises
   */
  async getTopicDetail(db, topicId, userId) {
    try {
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
      var topicResult = await db.query(topicSql, [userId, topicId]);
      var topicRows = topicResult[0];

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
      var rulesResult = await db.query(rulesSql, [topicId]);
      topic.rules = rulesResult[0];

      // Get sample exercises for this topic
      var exSql = `
        SELECT id, question_type, question_text, options, correct_answer,
               explanation, difficulty, hint
        FROM grammar_exercises
        WHERE topic_id = ?
          AND is_active = 1
        ORDER BY difficulty ASC, RANDOM()
        LIMIT 10
      `;
      var exResult = await db.query(exSql, [topicId]);
      var exRows = exResult[0];
      // 审计 🟠-7：sampleExercises 剥离 correct_answer（与 getExercises 的
      // delete rows[i].correct_answer 同款）——否则按 id 建映射后 quiz 可提交全对刷 XP
      for (var ex = 0; ex < exRows.length; ex++) {
        delete exRows[ex].correct_answer;
      }
      topic.sampleExercises = exRows;

      return { success: true, topic: topic };

    } catch (err) {
      console.error('Get topic detail error:', err);
      return { success: false, error: 'Failed to get topic detail' };
    }
  },

  /**
   * Get exercises for a grammar topic (quiz mode)
   * @param {Object} db
   * @param {number} topicId
   * @param {number} count - Number of exercises to fetch
   * @param {string} difficulty - Optional difficulty filter
   * @returns {Object} Exercise objects
   */
  async getExercises(db, topicId, count, difficulty) {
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
        ORDER BY RANDOM()
        LIMIT ?
      `;
      params.push(count);
      var result = await db.query(sql, params);
      var rows = result[0];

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
   * 事务重设计（原 beginTransaction/commit，审计 Q3）：读题单发 execute，
   * 四条写语句（明细/两聚合/兼容日志）一次 batch 原子写；XP 走 XpService（其失败
   * 被吞不回滚——XpService 契约，与旧栈"XP 失败整事务回滚 500"的偏差见迁移报告）。
   * @param {Object} db
   * @param {number} userId
   * @param {number} exerciseId
   * @param {string|number} userAnswer
   * @param {number} timeSpent - Seconds spent on this question
   * @returns {Object} Result with correctness and explanation
   */
  async submitAnswer(db, userId, exerciseId, userAnswer, timeSpent) {
    try {
      // Get the exercise with correct answer
      var exSql = `
        SELECT id, topic_id, question_type, question_text, options,
               correct_answer, explanation, difficulty, xp_reward
        FROM grammar_exercises
        WHERE id = ? AND is_active = 1
      `;
      var exResult = await db.execute(exSql, [exerciseId]);
      var exRows = exResult[0];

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

      var isCorrectInt = isCorrect ? 1 : 0;
      var xpEarned = isCorrect ? (exercise.xp_reward || 5) : 1;

      // 原子写段：明细 + grammar_stats 聚合 + grammar_progress 聚合 + 兼容日志
      await db.d1.batch([
        db.d1.prepare(
          'INSERT INTO grammar_results (user_id, exercise_id, topic_id, user_answer, is_correct, time_spent, created_at) ' +
          "VALUES (?, ?, ?, ?, ?, ?, datetime('now'))"
        ).bind(userId, exerciseId, exercise.topic_id, userAnswer, isCorrectInt, timeSpent || 0),
        db.d1.prepare(
          'INSERT INTO grammar_stats (user_id, topic, correct, total) VALUES (?, ?, ?, 1) ' +
          'ON CONFLICT(user_id, topic) DO UPDATE SET total = total + 1, correct = correct + ?'
        ).bind(userId, exercise.topic_id || 'general', isCorrectInt, isCorrectInt),
        db.d1.prepare(
          "INSERT INTO grammar_progress (user_id, topic_id, exercises_completed, correct_count, accuracy, last_practiced, updated_at) " +
          "VALUES (?, ?, 1, ?, ?, datetime('now'), datetime('now')) " +
          'ON CONFLICT(user_id, topic_id) DO UPDATE SET ' +
          'exercises_completed = exercises_completed + 1, correct_count = correct_count + ?, ' +
          "accuracy = ROUND((correct_count + ?) / (exercises_completed + 1.0) * 100, 1), " +
          "last_practiced = datetime('now'), updated_at = datetime('now')"
        ).bind(userId, exercise.topic_id, isCorrectInt, isCorrectInt, isCorrectInt, isCorrectInt),
        db.d1.prepare(
          "INSERT INTO question_records (user_id, type, word, question, topic, level, correct, xp, score, total, user_answer, created_at) " +
          "VALUES (?, 'grammar', ?, ?, ?, ?, ?, ?, ?, 100, ?, datetime('now'))"
        ).bind(userId, exercise.question_type || '', exercise.question_text,
          exercise.topic_id || 'general', exercise.difficulty || 'medium',
          isCorrectInt, xpEarned, isCorrect ? 100 : 0, userAnswer)
      ]);

      // Award XP（审计 Q2：统一走 XpService）
      await XpService.award(db, userId, xpEarned);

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
      return { success: false, error: 'Failed to submit answer' };
    }
  },

  /**
   * Start a grammar quiz session (multiple exercises)
   * @param {Object} db
   * @param {number} userId
   * @param {number} topicId
   * @param {number} exerciseCount
   * @param {string} difficulty
   * @returns {Object} Quiz session data
   */
  async startQuiz(db, userId, topicId, exerciseCount, difficulty) {
    try {
      exerciseCount = Math.min(exerciseCount || 10, 20);

      // Generate session ID
      var sessionId = 'gq_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8);

      // Get exercises
      var result = await this.getExercises(db, topicId, exerciseCount, difficulty);
      if (!result.success) {
        return result;
      }

      // Create session record
      var sessionSql = `
        INSERT INTO quiz_sessions (
          user_id, session_id, quiz_type, topic_id,
          total_questions, status, started_at
        ) VALUES (?, ?, 'grammar', ?, ?, 'in_progress', datetime('now'))
      `;
      await db.execute(sessionSql, [userId, sessionId, topicId, result.exercises.length]);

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
   * 事务重设计：先条件 UPDATE 占位（status='in_progress' 守卫 + affectedRows 检查，
   * 防重复提交），再一次 batch 原子写答题明细；XP 走 XpService。
   * @param {Object} db
   * @param {number} userId
   * @param {string} sessionId
   * @param {Array} answers - Array of {exerciseId, answer, timeSpent}
   * @returns {Object} Quiz results summary
   */
  async submitQuizResults(db, userId, sessionId, answers) {
    try {
      // Verify session belongs to this user
      var sessionSql = `
        SELECT * FROM quiz_sessions
        WHERE session_id = ? AND user_id = ? AND status = 'in_progress'
      `;
      var sessionResult = await db.execute(sessionSql, [sessionId, userId]);
      var sessionRows = sessionResult[0];

      if (sessionRows.length === 0) {
        return { success: false, error: 'Invalid or expired quiz session' };
      }

      var session = sessionRows[0];
      var totalCorrect = 0;
      var totalXP = 0;
      var results = [];

      // 一次 WHERE id IN (...) 批量查题（替代旧栈事务内每题一查）
      var exerciseIds = [];
      for (var a = 0; a < answers.length; a++) {
        if (answers[a] && answers[a].exerciseId) exerciseIds.push(answers[a].exerciseId);
      }
      var exMap = {};
      if (exerciseIds.length > 0) {
        var ph = exerciseIds.map(function() { return '?'; }).join(',');
        var exResult = await db.execute(
          'SELECT id, correct_answer, topic_id, difficulty FROM grammar_exercises WHERE id IN (' + ph + ')',
          exerciseIds
        );
        for (var er = 0; er < exResult[0].length; er++) {
          exMap[exResult[0][er].id] = exResult[0][er];
        }
      }

      var stmts = [];
      for (var i = 0; i < answers.length; i++) {
        var ans = answers[i];
        var ex = exMap[ans.exerciseId];
        if (!ex) continue;

        var isCorrect = String(ans.answer).trim().toLowerCase() === String(ex.correct_answer).trim().toLowerCase();
        var isCorrectInt = isCorrect ? 1 : 0;

        if (isCorrect) totalCorrect++;
        var xpForThis = isCorrect ? 5 : 1;
        totalXP += xpForThis;

        // Record individual result（grammar_results 无 session_id 列，0014 DDL）
        stmts.push(db.d1.prepare(
          'INSERT INTO grammar_results (user_id, exercise_id, topic_id, user_answer, is_correct, time_spent, created_at) ' +
          "VALUES (?, ?, ?, ?, ?, ?, datetime('now'))"
        ).bind(userId, ans.exerciseId, ex.topic_id, ans.answer, isCorrectInt, ans.timeSpent || 0));

        results.push({
          exerciseId: ans.exerciseId,
          correct: isCorrect,
          correctAnswer: ex.correct_answer
        });
      }

      // Update session status（quiz_sessions 真实列为 correct_count，无 total_correct/duration_sec）
      // 条件 UPDATE 占位：status 守卫 + affectedRows 检查（乐观并发替代 FOR UPDATE 行锁）
      var sessionUpd = await db.execute(
        "UPDATE quiz_sessions SET score = ?, correct_count = ?, status = 'completed', completed_at = datetime('now') " +
        "WHERE id = ? AND user_id = ? AND status = 'in_progress'",
        [Math.round((totalCorrect / answers.length) * 100), totalCorrect, session.id, userId]
      );
      if (!sessionUpd[0] || sessionUpd[0].affectedRows !== 1) {
        return { success: false, error: 'Invalid or expired quiz session' };
      }

      if (stmts.length > 0) {
        await db.d1.batch(stmts);
      }

      // Award bonus XP for good performance
      var bonusXP = 0;
      var accuracy = totalCorrect / answers.length;
      if (accuracy >= 0.9) bonusXP = 15;
      else if (accuracy >= 0.7) bonusXP = 10;
      else if (accuracy >= 0.5) bonusXP = 5;
      totalXP += bonusXP;

      // Award XP（审计 Q2：统一走 XpService）
      await XpService.award(db, userId, totalXP);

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
      console.error('Submit quiz results error:', err);
      return { success: false, error: 'Failed to submit quiz results' };
    }
  },

  /**
   * Get grammar statistics for a user
   * @param {Object} db
   * @param {number} userId
   * @returns {Object} Grammar statistics
   */
  async getStats(db, userId) {
    try {
      // Overall stats from grammar_stats table
      var overallSql = `
        SELECT
          SUM(correct) as total_correct,
          SUM(total) as total_attempted,
          COUNT(*) as topics_practiced,
          ROUND(SUM(correct) * 100.0 / NULLIF(SUM(total), 0), 1) as overall_accuracy
        FROM grammar_stats WHERE user_id = ?
      `;
      var overallResult = await db.execute(overallSql, [userId]);
      var overall = overallResult[0][0];

      // Stats by topic
      var byTopicSql = `
        SELECT gs.topic, gs.correct, gs.total,
               ROUND(gs.correct * 100.0 / NULLIF(gs.total, 0), 1) as accuracy,
               gt.title, gt.category, gt.level
        FROM grammar_stats gs
        LEFT JOIN grammar_topics gt ON gt.title = gs.topic OR gt.id = CAST(gs.topic AS INTEGER)
        WHERE gs.user_id = ?
        ORDER BY gs.total DESC
        LIMIT 15
      `;
      var byTopicResult = await db.execute(byTopicSql, [userId]);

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
      var recentResult = await db.execute(recentSql, [userId]);

      // Accuracy trend over last 14 days
      var trendSql = `
        SELECT date(gr.created_at) as date,
               COUNT(*) as attempts,
               SUM(gr.is_correct) as correct,
               ROUND(SUM(gr.is_correct) * 100.0 / COUNT(*), 1) as accuracy
        FROM grammar_results gr
        WHERE gr.user_id = ?
          AND gr.created_at >= datetime('now', '-14 days')
        GROUP BY date(gr.created_at)
        ORDER BY date ASC
      `;
      var trendResult = await db.execute(trendSql, [userId]);

      // Weak areas (topics with lowest accuracy, min 3 attempts)
      var weakSql = `
        SELECT gs.topic, gs.correct, gs.total,
               ROUND(gs.correct * 100.0 / NULLIF(gs.total, 0), 1) as accuracy
        FROM grammar_stats gs
        WHERE gs.user_id = ? AND gs.total >= 3
        ORDER BY accuracy ASC
        LIMIT 5
      `;
      var weakResult = await db.execute(weakSql, [userId]);

      return {
        success: true,
        data: {
          overview: overall,
          byTopic: byTopicResult[0],
          recentActivity: recentResult[0],
          accuracyTrend: trendResult[0],
          weakAreas: weakResult[0]
        }
      };

    } catch (err) {
      console.error('Get grammar stats error:', err);
      return { success: false, error: 'Failed to get grammar stats' };
    }
  },

  /**
   * Get recommended next topic based on user's weak areas
   * @param {Object} db
   * @param {number} userId
   * @returns {Object} Recommended topic
   */
  async getRecommendation(db, userId) {
    try {
      var sql = `
        SELECT gs.topic, gs.total, gs.correct,
               ROUND(gs.correct * 100.0 / NULLIF(gs.total, 0), 1) as accuracy,
               gt.id as topic_id, gt.title, gt.level, gt.category,
               gt.exercise_count
        FROM grammar_stats gs
        LEFT JOIN grammar_topics gt ON gt.title = gs.topic
        WHERE gs.user_id = ?
          AND gs.total >= 2
          AND (gs.correct * 1.0 / NULLIF(gs.total, 0)) < 0.7
        ORDER BY accuracy ASC, gs.total DESC
        LIMIT 1
      `;
      var rowsResult = await db.query(sql, [userId]);
      var rows = rowsResult[0];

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
      var newRowsResult = await db.query(newTopicSql, [userId]);

      if (newRowsResult[0].length > 0) {
        return {
          success: true,
          recommendation: newRowsResult[0][0],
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
