var pool = require('../config/database');
var XpService = require('./xp.service');
var TextAnalysis = require('../utils/text-analysis');
var EssayEvaluator = require('../utils/essay-evaluator');

/**
 * WritingService — B 线实现，契约唯一准绳 docs/plans/PLAN_20261015_writing-slice.md §5。
 *
 * 口径约定（全模块唯一）：
 * - 表模型：writing_topics + writing_essays 两表（迁移 019），评价列内嵌 writing_essays，
 *   无独立评价表；旧 service 的 essays/essay_evaluations 双评价 schema 废弃（在册缺陷③⑥）；
 * - AI 评估降级为本地规则评估器 utils/essay-evaluator.js，全模块不 require ai.service（缺陷④）；
 * - 提交校验阈值 20/10000 字符（与路由同常数，废旧 10/50000，缺陷⑥）；
 * - word/sentence/paragraph count 服务端以 TextAnalysis.analyze 统一重算，
 *   不信任客户端 wordCount（缺陷⑥）；
 * - LIMIT/OFFSET 一律经 clampInt 钳制后内联，不做占位符绑定
 *   （mysql2 execute 数字绑定 LIMIT 报 ER_WRONG_ARGUMENTS，listening 同款）；
 * - ORDER BY 固定确定列（废除 ORDER BY RAND()，分页可复现）；
 * - DB 错一律 console.error + throw 交路由 next(err)，禁止吞错返 200（缺陷⑥）；
 * - XP 统一走 XpService.award，在事务外发放（listening 同款）；
 * - 事务内一律 conn.query，禁用 conn.execute（listening 先例；测试 mock 只覆 query）；
 * - 返回形态：{success, data} 或 {success:false, notFound?, message}；列表端点无包裹直返。
 */

var TOPIC_TYPES = ['essay', 'email', 'story', 'summary', 'opinion'];
var ESSAY_STATUSES = ['submitted', 'evaluated'];
var LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
var LEVEL_ALIASES = { beginner: ['A1', 'A2'], intermediate: ['B1', 'B2'], advanced: ['C1', 'C2'] };
var MIN_CONTENT_LENGTH = 20;    // 与路由同常数（销缺陷⑥阈值漂移：废 10/50000）
var MAX_CONTENT_LENGTH = 10000;

// 同一用户每日 essay 提交的 XP 上限（审计 🟡-2，XP 防刷）：超出后仍保存仍评估但不发 XP
var DAILY_ESSAY_XP_CAP = 100;

// listening.service.js:19-25 原样复制
function clampInt(value, min, max, fallback) {
  var n = parseInt(value, 10);
  if (isNaN(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

// listening.service.js:27-35 原样复制
function parseJsonField(text, fallback) {
  if (text === null || text === undefined) return fallback;
  try {
    var parsed = JSON.parse(text);
    return parsed === null ? fallback : parsed;
  } catch (err) {
    return fallback;
  }
}

var WritingService = {

  /**
   * 写作题目列表（GET /topics 的实现体；无 success 包裹，listening listDialogues 同款）
   * @param {Object} options - { page, limit, level, category, type, difficulty }
   * @returns {Object} { topics, pagination }
   */
  async getTopics(options) {
    try {
      options = options || {};
      var page = clampInt(options.page, 1, 100000, 1);
      var limit = clampInt(options.limit, 1, 50, 20);
      var offset = (page - 1) * limit;

      var conditions = ['wt.is_active = 1'];
      var params = [];

      // level 过滤：CEFR 六档直认；beginner/intermediate/advanced 别名翻译为 IN；其余丢弃（白名单）
      var levelFilter = null;
      if (options.level && LEVELS.indexOf(options.level) !== -1) {
        levelFilter = options.level;
      } else if (options.level && LEVEL_ALIASES[options.level]) {
        levelFilter = LEVEL_ALIASES[options.level];
      }
      if (levelFilter !== null) {
        if (typeof levelFilter === 'string') {
          conditions.push('wt.level = ?');
          params.push(levelFilter);
        } else {
          // 白名单常量内联，非用户输入；'A1','A2' 无空格连接与计划 §5.1 文面一致
          var quoted = [];
          for (var li = 0; li < levelFilter.length; li++) {
            quoted.push("'" + levelFilter[li] + "'");
          }
          conditions.push('wt.level IN (' + quoted.join(',') + ')');
        }
      }
      if (options.type && TOPIC_TYPES.indexOf(options.type) !== -1) {
        conditions.push('wt.type = ?');
        params.push(options.type);
      }
      if (options.category) {
        conditions.push('wt.category = ?');
        params.push(options.category);
      }
      var difficulty = options.difficulty === null || options.difficulty === undefined || options.difficulty === ''
        ? null : parseInt(options.difficulty, 10);
      if (difficulty !== null && !isNaN(difficulty) && difficulty >= 1 && difficulty <= 3) {
        conditions.push('wt.difficulty = ?');
        params.push(difficulty);
      }

      var whereClause = ' WHERE ' + conditions.join(' AND ');

      var countSql = 'SELECT COUNT(*) AS total FROM writing_topics wt' + whereClause;
      var [countRows] = await pool.query(countSql, params);
      var total = countRows[0].total;

      var dataSql =
        'SELECT wt.id, wt.source_id, wt.title, wt.level, wt.difficulty, wt.type, wt.category, ' +
        'wt.word_limit_min, wt.word_limit_max, LEFT(wt.prompt_text, 200) AS prompt_text ' +
        'FROM writing_topics wt' + whereClause + ' ' +
        'ORDER BY wt.level ASC, wt.id ASC ' +
        'LIMIT ' + limit + ' OFFSET ' + offset;
      var [rows] = await pool.query(dataSql, params);

      return {
        topics: rows,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('Get writing topics error:', err);
      throw err;
    }
  },

  /**
   * 写作题目详情（GET /topics/:id 的实现体），JSON 列还原，含 sample_essay
   * @returns {Object} { success, data } | { success:false, notFound:true, message }
   */
  async getTopicDetail(topicId) {
    try {
      var [rows] = await pool.query('SELECT * FROM writing_topics WHERE id = ?', [topicId]);
      if (rows.length === 0) {
        return { success: false, notFound: true, message: '写作题目不存在' };
      }

      var topic = rows[0];
      topic.tips = parseJsonField(topic.tips, []);
      topic.tags = parseJsonField(topic.tags, []);
      topic.vocabulary = parseJsonField(topic.vocabulary, []);
      topic.scoring_criteria = parseJsonField(topic.scoring_criteria, {});

      return { success: true, data: topic };
    } catch (err) {
      console.error('Get writing topic detail error:', err);
      throw err;
    }
  },

  /**
   * 作文提交（POST /submit 的实现体）：事务落库 → 事务外基础 XP → 本地规则评估（可关）。
   * 契约本体（销缺陷②）：返回 { success, data:{ essayId, ... } }，路由 201 读 result.data。
   * @param {number} userId
   * @param {Object} payload - { topicId, title, content, timeSpent, type, autoEvaluate }
   * @returns {Object} { success, data } | { success:false, notFound?, message }
   */
  async submitEssay(userId, payload) {
    payload = payload || {};
    var content = String(payload.content || '').trim();

    // 校验（service 权威，与路由同常数双保险）；校验失败零 SQL
    if (content.length < MIN_CONTENT_LENGTH) {
      return { success: false, message: '作文内容不能少于 20 个字符' };
    }
    if (content.length > MAX_CONTENT_LENGTH) {
      return { success: false, message: '作文内容不能超过 10000 个字符' };
    }

    var topicId = parseInt(payload.topicId, 10);
    if (isNaN(topicId)) {
      return { success: false, notFound: true, message: '写作题目不存在' };
    }

    // 输入钳制（堵 500 路径，落库前）
    var timeSpent = clampInt(payload.timeSpent, 0, 86400, 0);
    var title = String(payload.title || '').trim().slice(0, 200);

    var conn;
    try {
      conn = await pool.getConnection();
      await conn.beginTransaction();

      var [topicRows] = await conn.query(
        'SELECT id, type, word_limit_min, word_limit_max FROM writing_topics WHERE id = ?',
        [topicId]
      );
      if (topicRows.length === 0) {
        await conn.rollback();
        return { success: false, notFound: true, message: '写作题目不存在' };
      }
      var topic = topicRows[0];

      // 当日已发 essay XP 估算（审计 🟡-2，XP 防刷）：从 writing_essays 一条
      // COUNT/SUM 查询重算当日全部提交的 base+bonus（与本 service 的发放口径同公式），
      // 达到 DAILY_ESSAY_XP_CAP 后本次提交不再发 XP（仍保存仍评估）。
      var [todayRows] = await conn.query(
        'SELECT COUNT(*) AS cnt, ' +
        'COALESCE(SUM(LEAST(20, FLOOR(word_count / 20))), 0) AS base_xp, ' +
        "COALESCE(SUM(CASE WHEN status = 'evaluated' AND score IS NOT NULL THEN FLOOR(score / 10) ELSE 0 END), 0) AS bonus_xp " +
        'FROM writing_essays WHERE user_id = ? AND submitted_at >= CURDATE()',
        [userId]
      );
      var xpAwardedToday = Number(todayRows[0] && todayRows[0].base_xp || 0) +
        Number(todayRows[0] && todayRows[0].bonus_xp || 0);
      var xpRemaining = Math.max(0, DAILY_ESSAY_XP_CAP - xpAwardedToday);

      // 服务端统一重算指标，不信任客户端 wordCount（销缺陷⑥重算漂移）
      var analysis = TextAnalysis.analyze(content);
      var essayType = TOPIC_TYPES.indexOf(payload.type) !== -1 ? payload.type : topic.type;

      var [insertResult] = await conn.query(
        'INSERT INTO writing_essays (user_id, topic_id, title, content, word_count, sentence_count, ' +
        'paragraph_count, time_spent, type, status, submitted_at) ' +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', NOW())",
        [userId, topicId, title, content, analysis.wordCount, analysis.sentenceCount,
          analysis.paragraphCount, timeSpent, essayType]
      );
      // mysql2 真身：INSERT 首元素为 ResultSetHeader 对象（.insertId 直取）；
      // 测试 mock 的 ok([{insertId}]) 首元素是数组 —— 两种形态都兼容
      var essayId = Array.isArray(insertResult) ? insertResult[0].insertId : insertResult.insertId;

      await conn.commit();

      // 基础 XP（事务外，统一走 XpService；保留旧口径 min(20, floor(wordCount/20))）；
      // 每日封顶（审计 🟡-2）：只发当日剩余额度内的部分，额度耗尽则不发
      var baseXp = Math.min(20, Math.floor(analysis.wordCount / 20));
      var baseAward = Math.min(baseXp, xpRemaining);
      if (baseAward > 0) {
        await XpService.award(userId, baseAward);
      }
      xpRemaining -= baseAward;

      // 本地规则评估降级（autoEvaluate !== false 时执行）；评估段异常不回滚提交（销缺陷④）
      var evaluation = null;
      var status = 'submitted';
      var score = null;
      var bonusXp = 0;
      if (payload.autoEvaluate !== false) {
        try {
          var evaluated = EssayEvaluator.evaluateEssay(content, analysis, {
            minWords: topic.word_limit_min,
            maxWords: topic.word_limit_max
          });
          // 评价列 UPDATE 走同一 conn（commit 后、release 前；§8.1 用例在 conn.query 里检 this UPDATE）
          await conn.query(
            'UPDATE writing_essays SET score = ?, grammar_score = ?, vocabulary_score = ?, ' +
            'content_score = ?, structure_score = ?, feedback_summary = ?, detailed_feedback = ?, ' +
            "status = 'evaluated', evaluated_at = NOW() WHERE id = ?",
            [evaluated.score, evaluated.dimensions.grammar, evaluated.dimensions.vocabulary,
              evaluated.dimensions.content, evaluated.dimensions.structure,
              evaluated.feedbackSummary, JSON.stringify(evaluated.detailedFeedback), essayId]
          );
          evaluation = {
            score: evaluated.score,
            dimensions: evaluated.dimensions,
            feedbackSummary: evaluated.feedbackSummary,
            detailedFeedback: evaluated.detailedFeedback
          };
          status = 'evaluated';
          score = evaluated.score;
          // 评分加成同样受每日封顶约束（审计 🟡-2）：只发剩余额度内的部分
          bonusXp = Math.min(Math.floor(evaluated.score / 10), xpRemaining);
          if (bonusXp > 0) {
            await XpService.award(userId, bonusXp);
          }
          xpRemaining -= bonusXp;
        } catch (evalErr) {
          console.error('Local essay evaluation failed for essay', essayId, ':', evalErr);
          // 作文保留 status='submitted'，响应 evaluation:null
        }
      }

      return {
        success: true,
        data: {
          essayId: essayId,
          status: status,
          wordCount: analysis.wordCount,
          score: score,
          evaluation: evaluation,
          textAnalysis: analysis,
          xpEarned: baseAward,
          evaluationXpEarned: bonusXp,
          message: status === 'evaluated' ? '作文已提交并完成评分' : '作文已提交'
        }
      };
    } catch (err) {
      console.error('Submit writing essay error:', err);
      if (conn) {
        try { await conn.rollback(); } catch (rbErr) { /* rollback 失败仅记日志 */ }
      }
      throw err;
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * 独立文本评估（POST /evaluate 与 /ai-correct 共用实现体）：纯本地无 DB（销缺陷④）
   * @param {string} text
   * @param {Object} options - { level, minWords, maxWords, type } 全可缺省（缺省 50/200）
   * @returns {Object} { success, data:{ evaluation, textAnalysis, estimatedCEFR } }
   */
  async evaluateText(text, options) {
    try {
      options = options || {};
      var analysis = TextAnalysis.analyze(text);
      var evaluation = EssayEvaluator.evaluateEssay(text, analysis, options);
      return {
        success: true,
        data: {
          evaluation: evaluation,
          textAnalysis: analysis,
          estimatedCEFR: analysis.estimatedCEFR
        }
      };
    } catch (err) {
      console.error('Evaluate writing text error:', err);
      throw err;
    }
  },

  /**
   * 作文详情（GET /history/:id 的实现体）：归属校验，他人作文同走 404 形态
   * @returns {Object} { success, data } | { success:false, notFound:true, message:'作文不存在' }
   */
  async getEssayDetail(userId, essayId) {
    try {
      // WHERE id 在前 user_id 在后（params 顺序 [essayId, userId]），归属校验进 SQL
      var [rows] = await pool.query(
        'SELECT * FROM writing_essays WHERE id = ? AND user_id = ?',
        [essayId, userId]
      );
      if (rows.length === 0) {
        return { success: false, notFound: true, message: '作文不存在' };
      }

      var essay = rows[0];
      essay.detailed_feedback = parseJsonField(essay.detailed_feedback, {});

      return { success: true, data: essay };
    } catch (err) {
      console.error('Get writing essay detail error:', err);
      throw err;
    }
  },

  /**
   * 作文历史列表（GET /history 的实现体；无 success 包裹；列表不下发 content 大字段）
   * @param {Object} options - { page, limit, status, type }
   * @returns {Object} { essays, pagination }
   */
  async getEssays(userId, options) {
    try {
      options = options || {};
      var page = clampInt(options.page, 1, 100000, 1);
      var limit = clampInt(options.limit, 1, 50, 10);
      var offset = (page - 1) * limit;

      var conditions = ['e.user_id = ?'];
      var params = [userId];
      if (options.status && ESSAY_STATUSES.indexOf(options.status) !== -1) {
        conditions.push('e.status = ?');
        params.push(options.status);
      }
      if (options.type && TOPIC_TYPES.indexOf(options.type) !== -1) {
        conditions.push('e.type = ?');
        params.push(options.type);
      }
      var whereClause = ' WHERE ' + conditions.join(' AND ');

      var countSql = 'SELECT COUNT(*) AS total FROM writing_essays e' + whereClause;
      var [countRows] = await pool.query(countSql, params.slice());
      var total = countRows[0].total;

      var dataSql =
        'SELECT e.id, e.topic_id, e.title, e.type, e.status, e.score, e.word_count, e.time_spent, ' +
        'e.feedback_summary, e.submitted_at, e.evaluated_at ' +
        'FROM writing_essays e' + whereClause + ' ' +
        'ORDER BY e.submitted_at DESC ' +
        'LIMIT ' + limit + ' OFFSET ' + offset;
      var [rows] = await pool.query(dataSql, params);

      return {
        essays: rows,
        pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
      };
    } catch (err) {
      console.error('Get writing essays error:', err);
      throw err;
    }
  },

  /**
   * 写作统计（GET /stats 的实现体）：聚合 + CEFR 分布两查询，SQL 别名即响应键名（全 camelCase）
   * @returns {Object} { success, data } — data 恰十键，键名由计划 §5.7 钉死
   */
  async getStats(userId) {
    try {
      var summarySql =
        'SELECT COUNT(*) AS totalEssays, ' +
        "SUM(CASE WHEN status = 'evaluated' THEN 1 ELSE 0 END) AS evaluatedCount, " +
        'ROUND(AVG(word_count), 0) AS avgWordCount, ' +
        'SUM(word_count) AS totalWords, ' +
        'ROUND(AVG(score), 1) AS avgScore, ' +
        'MAX(score) AS bestScore, ' +
        'SUM(time_spent) AS totalTimeSpent, ' +
        'COUNT(DISTINCT DATE(submitted_at)) AS activeDays, ' +
        '(SELECT COUNT(*) FROM writing_essays WHERE user_id = ? AND ' +
        'submitted_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) AS recentCount ' +
        'FROM writing_essays WHERE user_id = ?';
      var [summaryRows] = await pool.query(summarySql, [userId, userId]);

      // CEFR 分布：旧路由 :185 的 SQL 原样迁入 service（销缺陷①:178 路由内联 SQL）
      var cefrSql =
        "SELECT CASE WHEN score >= 90 THEN 'C2' WHEN score >= 80 THEN 'C1' " +
        "WHEN score >= 70 THEN 'B2' WHEN score >= 60 THEN 'B1' " +
        "WHEN score >= 50 THEN 'A2' ELSE 'A1' END AS cefr_level, COUNT(*) AS count " +
        "FROM writing_essays WHERE user_id = ? AND status = 'evaluated' AND score IS NOT NULL " +
        "GROUP BY cefr_level ORDER BY FIELD(cefr_level,'A1','A2','B1','B2','C1','C2')";
      var [cefrRows] = await pool.query(cefrSql, [userId]);

      var summary = summaryRows[0];
      return {
        success: true,
        data: {
          totalEssays: summary.totalEssays,
          evaluatedCount: summary.evaluatedCount,
          avgWordCount: summary.avgWordCount,
          totalWords: summary.totalWords,
          avgScore: summary.avgScore,
          bestScore: summary.bestScore,
          totalTimeSpent: summary.totalTimeSpent,
          activeDays: summary.activeDays,
          recentCount: summary.recentCount,
          cefrDistribution: cefrRows
        }
      };
    } catch (err) {
      console.error('Get writing stats error:', err);
      throw err;
    }
  }
};

module.exports = WritingService;
