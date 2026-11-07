'use strict';

/* ===== SpeakingService — 自 server/services/speaking.service.js 移植（D1 版）=====
 * 首次上线（Wave2-泳道⑦）：旧栈 routes/speaking.js 从未挂载且与 service 互不咬合
 * （routes 调 listPrompts/getHistory/getUserStats，service 只定义 getPrompts/
 *   getRecordings/getStats；routes /history/:id 引 service 模型里不存在的
 *   speaking_history 表）。本移植以 service 数据模型为建表准绳（0026 迁移），
 *   以 routes 的端点与响应键为 HTTP 契约，把两半拼成自洽实现。
 *
 * 与旧栈差异：
 *  - pool → db 注入（config/database createDb 产物），方法签名统一 (db, userId, ...)；
 *  - 方法名对齐 routes 的调用面：listPrompts/getHistory/getUserStats 为契约本体，
 *    旧 getPrompts/getRecordings/getStats 的查询语义并入其中；
 *  - AI 评估缺口降级（既定策略，同 writing 本地批改先例）：旧 /evaluate 返回
 *    status=pending_evaluation 后永远无人补评——本版在落库后立即用本地纯函数
 *    Pronunciation.analyze(prompt.sample_answer_start, transcript) 产出评估并写
 *    speaking_evaluations、status='evaluated'，提交→评分→历史链路自洽；
 *    评估异常不回滚提交（旧栈即评估在保存之后，语义一致）；
 *  - XP 统一走 XpService.award(db, userId, amount)，口径沿用旧 service 两段：
 *      录音基础 5 / 条；评估奖励 floor(overall/10)；
 *      防刷封顶（审计 🟡-2 同款，listening 20 次/日、writing 100 XP/日先例）：
 *      每日前 10 条提交发 XP，之后仍落库仍评分但 xpEarned=0；
 *  - 方言改写：NOW()→datetime('now')；DATE_SUB(NOW(),INTERVAL 7 DAY)→
 *    datetime('now','-7 days')；ORDER BY RAND()→ORDER BY RANDOM()；
 *    DATE(col)→date(col)（SQLite 同名函数语义一致）；
 *    LIMIT/OFFSET 钳制后内联（listening 同款）。
 *  - 不写 learning_activities（旧 service 模型无此写入，stats 只聚合 speaking 表）。
 */

var XpService = require('./xp.service');
var Pronunciation = require('../utils/pronunciation');
var { beijingTodayUtcStart } = require('../utils/sqlite-date');

var LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
var DIFFICULTIES = ['easy', 'medium', 'hard'];

// 每日发 XP 的提交条数上限（审计 🟡-2，XP 防刷）：第 11 条起仍保存仍评分但不发 XP
var DAILY_XP_RECORD_LIMIT = 10;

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

var SpeakingService = {

  /**
   * 口语题目/场景列表（GET /prompts；旧 getPrompts 语义并入）。
   * sample_answer_start 为服务端评分参照，任何端点不下发（listening 剥
   * correct_index 同款防泄漏）。
   * @returns {Object} { success, prompts }
   */
  async listPrompts(db, options) {
    options = options || {};
    var conditions = ['sp.is_active = 1'];
    var params = [];
    if (options.difficulty && DIFFICULTIES.indexOf(options.difficulty) !== -1) {
      conditions.push('sp.difficulty = ?'); params.push(options.difficulty);
    }
    if (options.level && LEVELS.indexOf(options.level) !== -1) {
      conditions.push('sp.level = ?'); params.push(options.level);
    }
    if (options.type) {
      conditions.push('sp.prompt_type = ?'); params.push(options.type);
    }
    if (options.category) {
      conditions.push('sp.topic_category = ?'); params.push(options.category);
    }

    var rows = await db.execute(
      'SELECT sp.id, sp.title, sp.description, sp.prompt_text, sp.example_response, sp.hints, ' +
      'sp.duration_target_sec, sp.difficulty, sp.level, sp.prompt_type, sp.topic_category ' +
      'FROM speaking_prompts sp WHERE ' + conditions.join(' AND ') + ' ' +
      'ORDER BY RANDOM() LIMIT 10',
      params
    );

    var prompts = rows[0].map(function(p) {
      return Object.assign({}, p, { hints: parseJsonField(p.hints, []) });
    });
    return { success: true, prompts: prompts };
  },

  /**
   * 题目详情（GET /prompts/:id，REST 补全端点；旧栈无此路由）。
   * @returns {Object} { success, notFound?, message?, data }
   */
  async getPromptDetail(db, promptId) {
    var rows = await db.execute(
      'SELECT sp.id, sp.title, sp.description, sp.prompt_text, sp.example_response, sp.hints, ' +
      'sp.duration_target_sec, sp.difficulty, sp.level, sp.prompt_type, sp.topic_category, sp.created_at ' +
      'FROM speaking_prompts sp WHERE sp.id = ? AND sp.is_active = 1',
      [promptId]
    );
    if (rows[0].length === 0) {
      return { success: false, notFound: true, message: '口语题目不存在' };
    }
    var p = rows[0][0];
    return {
      success: true,
      data: {
        id: p.id,
        title: p.title,
        description: p.description,
        promptText: p.prompt_text,
        exampleResponse: p.example_response,
        hints: parseJsonField(p.hints, []),
        durationTargetSec: p.duration_target_sec,
        difficulty: p.difficulty,
        level: p.level,
        promptType: p.prompt_type,
        topicCategory: p.topic_category,
        createdAt: p.created_at
      }
    };
  },

  /**
   * 提交录音 + 本地评估降级（POST /evaluate 实现体）。
   * 流程：题目校验 → 当日提交计数（XP 封顶）→ INSERT recording（单语句原子）
   * → 本地分析（纯函数，失败不影响已保存的录音）→ batch 原子写
   *   [INSERT evaluation + UPDATE status='evaluated'] → XP（基础 + 评估奖励）。
   * 重复提交语义：append-only（每次 /evaluate 新增一行 recording，与旧栈一致，
   * 无 UNIQUE 去重需求——去重由评估表的 UNIQUE(recording_id) 承担）。
   * @param {Object} data - { promptId, audioUrl, duration, transcript }
   * @returns {Object} { success, notFound?, message?, data }
   */
  async submitRecording(db, userId, data) {
    if (!data || !data.audioUrl) {
      return { success: false, message: '请提供录音文件' };
    }

    var promptRows = await db.execute(
      'SELECT id, title, sample_answer_start FROM speaking_prompts WHERE id = ? AND is_active = 1',
      [data.promptId]
    );
    if (promptRows[0].length === 0) {
      return { success: false, notFound: true, message: '口语题目不存在' };
    }
    var prompt = promptRows[0][0];

    // 每日提交计数（审计 🟡-2，XP 防刷）：当日第 11 条起不发 XP，仍落库仍评分。
    // 日界：北京（UTC+8），cutoff = 北京今天零点的 UTC 时刻。
    var countRows = await db.execute(
      'SELECT COUNT(*) AS cnt FROM speaking_recordings WHERE user_id = ? AND created_at >= ?',
      [userId, beijingTodayUtcStart()]
    );
    var xpCapped = !!(countRows[0][0] && Number(countRows[0][0].cnt) >= DAILY_XP_RECORD_LIMIT);

    var insertResult = await db.execute(
      'INSERT INTO speaking_recordings (user_id, prompt_id, audio_url, duration_sec, transcript, ' +
      'exercise_type, difficulty, language, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime(\'now\'))',
      [userId, data.promptId, data.audioUrl, clampInt(data.duration, 0, 86400, 0),
        data.transcript || null,
        data.exerciseType || 'free_speaking',
        data.difficulty || 'intermediate',
        data.language || 'en']
    );
    var recordId = insertResult[0].insertId;

    var baseXp = xpCapped ? 0 : 5;
    if (baseXp > 0) {
      await XpService.award(db, userId, baseXp);
    }

    // 本地评估降级：有转写文本且有参照开头才可评（旧 routes /evaluate 同条件）
    var localAnalysis = null;
    if (data.transcript && prompt.sample_answer_start) {
      try {
        localAnalysis = Pronunciation.analyze(prompt.sample_answer_start, data.transcript, {
          mode: 'speaking'
        });
      } catch (evalErr) {
        console.error('Local speaking evaluation failed for recording', recordId, ':', evalErr);
        localAnalysis = null;
      }
    }

    var status = 'pending_evaluation';
    var scoreXp = 0;
    if (localAnalysis && !localAnalysis.error) {
      // 评估映射：overall=总评；pronunciation=词命中 accuracy；fluency 直取；
      // grammar/vocabulary/content 需语义级 AI，本地不可得 → 0（列先行，AI 上线回填）
      var overall = Math.min(100, Math.max(0, localAnalysis.overallScore || 0));
      await db.d1.batch([
        db.d1.prepare(
          'INSERT INTO speaking_evaluations (recording_id, user_id, overall_score, pronunciation_score, ' +
          'fluency_score, grammar_score, vocabulary_score, content_score, feedback) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(recordId, userId, overall,
          localAnalysis.accuracy || 0, localAnalysis.fluency || 0, 0, 0, 0,
          localAnalysis.feedback || ''),
        db.d1.prepare(
          "UPDATE speaking_recordings SET status = 'evaluated' WHERE id = ?"
        ).bind(recordId)
      ]);
      status = 'evaluated';
      scoreXp = xpCapped ? 0 : Math.floor(overall / 10);
      if (scoreXp > 0) {
        await XpService.award(db, userId, scoreXp);
      }
    }

    return {
      success: true,
      data: {
        message: '录音已提交',
        recordId: recordId,
        status: status,
        localAnalysis: localAnalysis,
        xpEarned: baseXp + scoreXp,
        note: localAnalysis
          ? '本地分析结果仅供参考，AI 评估完成后将更新详细评分'
          : '等待 AI 语音评估'
      }
    };
  },

  /**
   * 练习历史（GET /history；旧 getRecordings 语义并入 + status/promptId 过滤）。
   * @returns {Object} { success, recordings, pagination }
   */
  async getHistory(db, userId, options) {
    options = options || {};
    var page = clampInt(options.page, 1, 100000, 1);
    var limit = clampInt(options.limit, 1, 30, 10);
    var offset = (page - 1) * limit;

    var conditions = ['sr.user_id = ?'];
    var params = [userId];
    if (options.status) {
      conditions.push('sr.status = ?'); params.push(options.status);
    }
    var promptId = options.promptId === null || options.promptId === undefined || options.promptId === ''
      ? null : parseInt(options.promptId, 10);
    if (promptId !== null && !isNaN(promptId)) {
      conditions.push('sr.prompt_id = ?'); params.push(promptId);
    }
    var whereClause = 'WHERE ' + conditions.join(' AND ');

    var countRows = await db.execute(
      'SELECT COUNT(*) AS total FROM speaking_recordings sr ' + whereClause, params);
    var total = countRows[0][0].total;

    var rows = await db.execute(
      'SELECT sr.id, sr.prompt_id, sr.audio_url, sr.duration_sec, sr.transcript, sr.exercise_type, ' +
      'sr.difficulty, sr.language, sr.status, sr.created_at, ' +
      'se.overall_score, se.pronunciation_score, se.fluency_score, se.grammar_score, ' +
      'se.vocabulary_score, se.content_score, se.feedback, se.evaluated_at ' +
      'FROM speaking_recordings sr LEFT JOIN speaking_evaluations se ON se.recording_id = sr.id ' +
      whereClause + ' ORDER BY sr.created_at DESC LIMIT ' + limit + ' OFFSET ' + offset,
      params
    );

    return {
      success: true,
      recordings: rows[0],
      pagination: { page: page, limit: limit, total: total, totalPages: Math.ceil(total / limit) }
    };
  },

  /**
   * 单条录音详情（GET /history/:id 实现体；旧 routes 内联 SQL 引不存在的
   * speaking_history 表——按 service 模型改写为 recordings+prompts JOIN）。
   * status='evaluated' 且有转写+参照时补 localReAnalysis（旧 routes 同条件）。
   * @returns {Object} { success, notFound?, message?, data }
   */
  async getRecordingDetail(db, userId, recordId) {
    var rows = await db.execute(
      'SELECT sr.*, sp.title AS prompt_title, sp.prompt_type AS prompt_type, sp.level AS prompt_level, ' +
      'sp.topic_category AS prompt_category, sp.sample_answer_start AS reference_text ' +
      'FROM speaking_recordings sr LEFT JOIN speaking_prompts sp ON sp.id = sr.prompt_id ' +
      'WHERE sr.id = ? AND sr.user_id = ?',
      [recordId, userId]
    );
    if (rows[0].length === 0) {
      return { success: false, notFound: true, message: '记录不存在或不属于当前用户' };
    }
    var rec = rows[0][0];
    if (rec.transcript && rec.reference_text && rec.status === 'evaluated') {
      rec.localReAnalysis = Pronunciation.analyze(rec.reference_text, rec.transcript);
    }
    return { success: true, data: rec };
  },

  /**
   * 口语统计（GET /stats；旧 getStats 语义并入，内联标量子查询保留单语句形态，
   * 方言：DATE_SUB(NOW(), INTERVAL 7 DAY) → datetime('now', '-7 days')）。
   * @returns {Object} { success, stats }
   */
  async getUserStats(db, userId) {
    var rows = await db.execute(
      'SELECT COUNT(DISTINCT sr.id) AS total_recordings, ' +
      'ROUND(AVG(sr.duration_sec), 1) AS avg_duration, ' +
      'SUM(sr.duration_sec) AS total_recording_time, ' +
      'COUNT(DISTINCT date(sr.created_at)) AS active_days, ' +
      'ROUND(AVG(se.overall_score), 1) AS avg_overall_score, ' +
      'ROUND(AVG(se.pronunciation_score), 1) AS avg_pronunciation, ' +
      'ROUND(AVG(se.fluency_score), 1) AS avg_fluency, ' +
      'ROUND(AVG(se.grammar_score), 1) AS avg_grammar, ' +
      'ROUND(AVG(se.vocabulary_score), 1) AS avg_vocabulary, ' +
      '(SELECT COUNT(*) FROM speaking_recordings WHERE user_id = ? AND created_at >= datetime(\'now\', \'-7 days\')) AS recent_count ' +
      'FROM speaking_recordings sr LEFT JOIN speaking_evaluations se ON se.recording_id = sr.id ' +
      'WHERE sr.user_id = ?',
      [userId, userId]
    );
    return { success: true, stats: rows[0][0] };
  }
};

module.exports = SpeakingService;
