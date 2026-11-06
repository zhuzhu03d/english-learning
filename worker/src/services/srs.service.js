var XpService = require('./xp.service');

/**
 * SRSService — 自 server/services/srs.service.js + server/utils/srs.js 移植
 * （Wave1-泳道①）。SM-2 间隔重复（Spaced Repetition System）算法服务。
 * 管理词汇学习的复习调度。
 *
 * 移植差异：
 *   - utils/srs.js（纯算法）按泳道文件白名单内联到本文件底部的 SRS 对象，
 *     并随 SRSService.SRS 一并导出（路由 PUT /my-list/:wordId/mastery 复用）。
 *   - pool → db 首参注入（D1 shim）。
 *   - submitReview 的交互式事务（getConnection/beginTransaction，审计 Q3）在 D1
 *     不存在（shim 触碰即抛错）→ 改顺序 execute；XP 统一改走 XpService.award
 *     （旧栈因事务内不能复用 XpService 而直写，现无此约束）。
 *     原子性弱化已在 state-writer.js 头注释备案：SRS 提交非幂等协议但单行写为主，
 *     中途失败的最坏结果是"调度已更新但 XP 未发"，无脏数据残留。
 *   - NOW() → datetime('now')；DATE_ADD(NOW(), INTERVAL 7 DAY) → datetime('now', '+7 days')。
 *   - 忠实保留旧栈已知不一致（均不可达，无路由调用 submitReview/resetWordProgress/
 *     getStats）：submitReview 写 review_logs（两栈迁移均未建此表）与
 *     user_vocabulary_list.next_review_date（实际列名 next_review）——原样搬运，不擅自修语义。
 */
var SRSService = {

  /**
   * 使用 SM-2 算法计算下次复习参数
   * 审计 Q1：原代码有第二套 SM-2（无 EF 上限），改为代理 utils/srs.js 的权威实现。
   */
  calculateNextReview(quality, currentParams) {
    var state = currentParams || SRS.getInitialState();
    return SRS.calculateNextReview(quality, state);
  },

  /**
   * 提交词汇复习结果并更新 SRS 调度
   * @param {Object} db - D1 shim
   * @param {number} userId
   * @param {number} wordId
   * @param {number} quality - 回答质量（0-5）
   * @param {number} timeSpentSec - 复习该词所花时间
   * @returns {Object} 更新后的 SRS 状态
   */
  async submitReview(db, userId, wordId, quality, timeSpentSec) {
    try {
      // 获取该词当前的 SRS 状态
      var srsSql =
        'SELECT srs.id, srs.interval, srs.repetition, srs.easiness_factor, ' +
        'srs.next_review_date, srs.total_reviews, srs.correct_reviews ' +
        'FROM srs_schedule srs ' +
        'WHERE srs.user_id = ? AND srs.word_id = ?';
      var srsRows = (await db.execute(srsSql, [userId, wordId]))[0];

      var currentState = srsRows.length > 0 ? srsRows[0] : null;

      // 计算新参数
      var newState = this.calculateNextReview(quality, currentState);

      // 更新或插入 SRS 记录
      if (currentState) {
        await db.execute(
          'UPDATE srs_schedule SET ' +
          'interval = ?, repetition = ?, easiness_factor = ?, ' +
          "next_review_date = ?, last_reviewed_at = datetime('now'), " +
          'total_reviews = total_reviews + 1, ' +
          'correct_reviews = correct_reviews + ?, ' +
          "last_quality = ?, updated_at = datetime('now') " +
          'WHERE id = ?',
          [
            newState.interval, newState.repetition, newState.easinessFactor,
            newState.nextReviewDate,
            quality >= 3 ? 1 : 0,
            quality,
            currentState.id
          ]
        );
      } else {
        await db.execute(
          'INSERT INTO srs_schedule (' +
          'user_id, word_id, interval, repetition, easiness_factor, ' +
          "next_review_date, last_reviewed_at, total_reviews, " +
          "correct_reviews, last_quality, created_at" +
          ") VALUES (?, ?, ?, ?, ?, ?, datetime('now'), 1, ?, ?, datetime('now'))",
          [
            userId, wordId,
            newState.interval, newState.repetition, newState.easinessFactor,
            newState.nextReviewDate,
            quality >= 3 ? 1 : 0,
            quality
          ]
        );
      }

      // 记录复习日志（旧栈遗留：review_logs 表两栈迁移均未建，忠实保留）
      await db.execute(
        'INSERT INTO review_logs (' +
        'user_id, word_id, quality, interval_before, time_spent, created_at' +
        ") VALUES (?, ?, ?, ?, ?, datetime('now'))",
        [userId, wordId, quality, currentState ? currentState.interval : 0, timeSpentSec || 0]
      );

      // 更新词汇表中的掌握等级
      //（旧栈遗留：列名 next_review_date 在 user_vocabulary_list 实为 next_review，忠实保留）
      var masteryLevel = this._calculateMasteryLevel(newState.repetition, newState.easinessFactor);
      await db.execute(
        'UPDATE user_vocabulary_list SET ' +
        'mastery_level = ?, review_count = review_count + 1, ' +
        "last_reviewed_at = datetime('now'), next_review_date = ? " +
        'WHERE user_id = ? AND word_id = ?',
        [masteryLevel, newState.nextReviewDate, userId, wordId]
      );

      // 按回答质量发放 XP（移植：无事务约束，统一走 XpService）
      var xpEarned = quality >= 4 ? 5 : (quality >= 3 ? 3 : 1);
      await XpService.award(db, userId, xpEarned);

      return {
        success: true,
        srsState: newState,
        masteryLevel: masteryLevel,
        xpEarned: xpEarned,
        message: quality >= 3 ? 'Correct! Next review in ' + newState.interval + ' days.' : 'Needs more practice.'
      };

    } catch (err) {
      console.error('Submit review error:', err);
      return { success: false, error: 'Failed to submit review' };
    }
  },

  /**
   * 获取今日到期待复习的单词
   * @param {Object} db - D1 shim
   * @param {number} userId
   * @param {number} limit - 返回单词数上限
   * @returns {Array} 到期待复习的单词
   */
  async getDueWords(db, userId, limit) {
    try {
      limit = Math.min(limit || 20, 100);

      var sql =
        'SELECT srs.word_id, v.word, v.phonetic, v.part_of_speech, ' +
        'v.definition, v.translation, v.example_sentence, ' +
        'v.example_translation, v.level, v.category, ' +
        'srs.interval, srs.repetition, srs.easiness_factor, ' +
        'srs.last_reviewed_at, srs.total_reviews, srs.correct_reviews, ' +
        'ul.mastery_level ' +
        'FROM srs_schedule srs ' +
        'JOIN vocabulary v ON v.id = srs.word_id ' +
        'LEFT JOIN user_vocabulary_list ul ON ul.word_id = srs.word_id AND ul.user_id = srs.user_id ' +
        'WHERE srs.user_id = ? ' +
        "AND srs.next_review_date <= datetime('now') " +
        'ORDER BY srs.next_review_date ASC, srs.easiness_factor ASC ' +
        'LIMIT ?';
      var rows = (await db.execute(sql, [userId, limit]))[0];

      // 另补充从未复习过的单词（新词）
      if (rows.length < limit) {
        var remaining = limit - rows.length;
        var newWordsSql =
          'SELECT v.id as word_id, v.word, v.phonetic, v.part_of_speech, ' +
          'v.definition, v.translation, v.example_sentence, ' +
          'v.example_translation, v.level, v.category, ' +
          '0 as interval, 0 as repetition, 2.5 as easiness_factor, ' +
          'NULL as last_reviewed_at, 0 as total_reviews, 0 as correct_reviews, ' +
          'ul.mastery_level ' +
          'FROM user_vocabulary_list ul ' +
          'JOIN vocabulary v ON v.id = ul.word_id ' +
          'LEFT JOIN srs_schedule srs ON srs.user_id = ul.user_id AND srs.word_id = ul.word_id ' +
          'WHERE ul.user_id = ? AND srs.id IS NULL ' +
          'ORDER BY ul.added_at ASC ' +
          'LIMIT ?';
        var newRows = (await db.execute(newWordsSql, [userId, remaining]))[0];
        rows = rows.concat(newRows);
      }

      return {
        success: true,
        dueWords: rows,
        totalCount: rows.length,
        message: rows.length + ' words due for review'
      };

    } catch (err) {
      console.error('Get due words error:', err);
      return { success: false, error: 'Failed to get due words' };
    }
  },

  /**
   * 获取用户的 SRS 统计
   * @param {Object} db - D1 shim
   * @param {number} userId
   * @returns {Object} SRS 统计数据
   */
  async getStats(db, userId) {
    try {
      var sql =
        'SELECT ' +
        'COUNT(*) as total_words_in_srs, ' +
        "SUM(CASE WHEN next_review_date <= datetime('now') THEN 1 ELSE 0 END) as due_today, " +
        "SUM(CASE WHEN next_review_date <= datetime('now', '+7 days') THEN 1 ELSE 0 END) as due_this_week, " +
        'ROUND(AVG(easiness_factor), 2) as avg_easiness, ' +
        'ROUND(AVG(interval), 1) as avg_interval, ' +
        'SUM(total_reviews) as total_reviews, ' +
        'SUM(correct_reviews) as total_correct, ' +
        'ROUND(SUM(correct_reviews) / NULLIF(SUM(total_reviews), 0) * 100, 1) as overall_accuracy, ' +
        'MAX(repetition) as max_repetition, ' +
        '(SELECT COUNT(*) FROM srs_schedule WHERE user_id = ? AND repetition >= 5) as mastered_words ' +
        'FROM srs_schedule WHERE user_id = ?';
      var rows = (await db.execute(sql, [userId, userId]))[0];

      // 按间隔区间的分布
      var distSql =
        'SELECT ' +
        "CASE " +
        "WHEN interval = 0 THEN 'New' " +
        "WHEN interval BETWEEN 1 AND 6 THEN '1-6 days' " +
        "WHEN interval BETWEEN 7 AND 30 THEN '1-4 weeks' " +
        "WHEN interval BETWEEN 31 AND 90 THEN '1-3 months' " +
        "ELSE '3+ months' " +
        'END as bucket, ' +
        'COUNT(*) as count ' +
        'FROM srs_schedule WHERE user_id = ? ' +
        'GROUP BY bucket ORDER BY MIN(interval)';
      var distRows = (await db.execute(distSql, [userId]))[0];

      return {
        success: true,
        overview: rows[0],
        distribution: distRows
      };

    } catch (err) {
      console.error('Get SRS stats error:', err);
      return { success: false, error: 'Failed to get SRS stats' };
    }
  },

  /**
   * 重置某单词的 SRS 进度（从头开始）
   * @param {Object} db - D1 shim
   * @param {number} userId
   * @param {number} wordId
   * @returns {Object} 结果
   */
  async resetWordProgress(db, userId, wordId) {
    try {
      await db.execute(
        'UPDATE srs_schedule SET ' +
        "interval = 0, repetition = 0, easiness_factor = ?, " +
        "next_review_date = datetime('now'), total_reviews = 0, " +
        "correct_reviews = 0, last_quality = NULL, updated_at = datetime('now') " +
        'WHERE user_id = ? AND word_id = ?',
        [SRS.getInitialState().easinessFactor, userId, wordId]
      );

      await db.execute(
        'UPDATE user_vocabulary_list SET mastery_level = 1, review_count = 0 WHERE user_id = ? AND word_id = ?',
        [userId, wordId]
      );

      return { success: true, message: 'Word progress reset' };
    } catch (err) {
      console.error('Reset word progress error:', err);
      return { success: false, error: 'Failed to reset progress' };
    }
  },

  /**
   * 根据 SRS 复习次数与 EF 计算掌握等级
   * @private
   */
  _calculateMasteryLevel: function(repetition, easinessFactor) {
    if (repetition >= 8 && easinessFactor >= 2.5) return 5;
    if (repetition >= 5) return 4;
    if (repetition >= 3) return 3;
    if (repetition >= 1) return 2;
    return 1;
  }
};

/* ---------------------------------------------------------------------
 * SRS — SM-2 纯算法（自 server/utils/srs.js 原样内联，泳道文件白名单不含
 * 新建 utils/srs.js，故挂靠本服务文件；SRSService.SRS 暴露给路由层使用）。
 * ------------------------------------------------------------------- */
var SRS = {
  // 默认参数
  DEFAULT_EASINESS: 2.5,
  MIN_EASINESS: 1.3,
  MAX_EASINESS: 3.0,

  /**
   * 计算下次复习间隔与复习次数。
   * @param {number} quality - 回答质量等级（0-5）
   * @param {Object} state - 当前 SRS 状态 {interval, repetition, easinessFactor}
   * @returns {Object} 含新计算值的 SRS 状态
   */
  calculateNextReview: function(quality, state) {
    // 校验并钳制 quality
    quality = Math.max(0, Math.min(5, parseInt(quality, 10)));

    // 未提供 state 时初始化默认状态
    if (!state || typeof state !== 'object') {
      state = {
        interval: 0,
        repetition: 0,
        easinessFactor: this.DEFAULT_EASINESS
      };
    }

    var EF = state.easinessFactor || this.DEFAULT_EASINESS;
    var n = state.repetition || 0;
    var I = state.interval || 0;

    // 第 1 步：更新难易因子（EF'）
    // EF' = EF + (0.1 - (5-q)*(0.08+(5-q)*0.02))
    var qFactor = (5 - quality);
    var newEF = EF + (0.1 - qFactor * (0.08 + qFactor * 0.02));

    // 将 EF 钳制在 MIN 与 MAX 之间
    newEF = Math.max(this.MIN_EASINESS, Math.min(this.MAX_EASINESS, newEF));
    newEF = Math.round(newEF * 100) / 100;

    // 第 2 步：根据 quality 决定下次间隔与复习次数
    var newI, newN;

    if (quality < 3) {
      // 答错：复习次数清零，设为短间隔
      newN = 0;
      newI = 1; // 明天再次复习
    } else {
      switch (n) {
        case 0:
          // 首次答对：1 天后复习
          newN = 1;
          newI = 1;
          break;
        case 1:
          // 第二次答对：6 天后复习
          newN = 2;
          newI = 6;
          break;
        default:
          // 后续作答：I(n) = I(n-1) * EF
          newN = n + 1;
          newI = Math.round(I * newEF);
          break;
      }
    }

    // 保证间隔至少 1 天
    if (newI < 1) newI = 1;

    return {
      interval: newI,
      repetition: newN,
      easinessFactor: newEF,
      previousInterval: I,
      quality: quality,
      nextReviewDate: this._calculateNextReview(newI),
      isFailure: quality < 3,
      needsReview: true
    };
  },

  /**
   * 计算下次复习的时间点。
   * @private
   */
  _calculateNextReview: function(intervalDays) {
    var date = new Date();
    date.setDate(date.getDate() + intervalDays);
    return date.toISOString().slice(0, 19).replace('T', ' ');
  },

  /**
   * 获取全新条目的初始状态。
   * @returns {Object} 初始 SRS 状态
   */
  getInitialState: function() {
    return {
      interval: 0,
      repetition: 0,
      easinessFactor: this.DEFAULT_EASINESS,
      totalReviews: 0,
      correctReviews: 0,
      lastQuality: null,
      firstReviewedAt: null,
      lastReviewedAt: null
    };
  },

  /**
   * 根据 SRS 状态判定掌握等级。
   * @param {number} repetitions
   * @param {number} easinessFactor
   * @returns {number} 掌握等级（1-5）
   */
  getMasteryLevel: function(repetitions, easinessFactor) {
    if (repetitions >= 8 && easinessFactor >= 2.5) return 5;
    if (repetitions >= 5) return 4;
    if (repetitions >= 3) return 3;
    if (repetitions >= 1) return 2;
    return 1;
  }
};

SRSService.SRS = SRS;

module.exports = SRSService;
