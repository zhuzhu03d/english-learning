/**
 * Unit tests for services/writing.service.js（writing 模块 B 代实现契约，P1 切片 3）
 *
 * 范式照抄 listening.service.test.js：mock pool（execute/query/getConnection）与
 * XpService.award，service 逻辑无库运行。EssayEvaluator/TextAnalysis 为纯函数走真身
 * （用例 12 以 jest.spyOn 注入抛错）。Focus areas（docs/plans/PLAN_20261015_writing-slice.md §8.1）：
 *   - getTopics: 分页结构 + LIMIT/OFFSET 内联不绑定（ER_WRONG_ARGUMENTS 防回归）、
 *     ORDER BY RAND() 不可复现排序防回归、level 别名/白名单过滤
 *   - getTopicDetail / getEssayDetail: notFound 形态、JSON 列还原、归属校验（user_id 绑定顺序）
 *   - submitEssay: 服务端重算 word_count、'submitted' 字面量、data.essayId 顶层契约
 *     （缺陷② :106 契约断裂防回归）、XP 基础分 min(20, floor(words/20))、
 *     autoEvaluate 全链（评价列 UPDATE + bonus XP + commit/release）、
 *     topic 缺失回滚不发 XP、<20 字符校验零 SQL、评估器抛错不回滚提交
 *   - getEssays: 白名单过滤 + ORDER BY submitted_at DESC + LIMIT 内联 + 不下发 content 大列
 *   - getStats: data 十键钉死（camelCase 键名漂移防回归）+ 占位符/参数数对齐
 */

jest.mock('../config/database', function () {
  return {
    execute: jest.fn(),
    query: jest.fn(),
    getConnection: jest.fn()
  };
});

jest.mock('../services/xp.service', function () {
  return { award: jest.fn() };
});

var pool = require('../config/database');
var XpService = require('../services/xp.service');
var WritingService = require('../services/writing.service');
var EssayEvaluator = require('../utils/essay-evaluator');
var TextAnalysis = require('../utils/text-analysis');

function ok(rows) {
  return Promise.resolve([rows, []]);
}

function createMockConn() {
  return {
    query: jest.fn(),
    beginTransaction: jest.fn(function () { return Promise.resolve(); }),
    commit: jest.fn(function () { return Promise.resolve(); }),
    rollback: jest.fn(function () { return Promise.resolve(); }),
    release: jest.fn()
  };
}

function countPlaceholders(sql) {
  return (String(sql).match(/\?/g) || []).length;
}

/** Assert every recorded (sql, params) call binds exactly one param per '?'. */
function expectPlaceholderParity(calls) {
  for (var i = 0; i < calls.length; i++) {
    var sql = calls[i][0];
    var params = calls[i][1] || [];
    expect({ call: i, placeholders: countPlaceholders(sql), params: params.length })
      .toEqual({ call: i, placeholders: params.length, params: params.length });
  }
}

/** Build n-word content (≥20 chars for n ≥ 4) with a deterministic word count. */
function contentWithWords(n) {
  var words = [];
  for (var i = 0; i < n; i++) {
    words.push('word' + (i % 10));
  }
  return words.join(' ') + '.';
}

/** Stub the transaction for a successful submit: topic exists + INSERT returns insertId. */
function stubSubmitConn(conn, insertId, topicRow) {
  conn.query.mockImplementation(function (sql, params) {
    if (sql.indexOf('FROM writing_topics WHERE id') !== -1) {
      return ok([topicRow || { id: 1, type: 'essay', word_limit_min: 50, word_limit_max: 200 }]);
    }
    // 审计 🟡-2 当日 XP 额度查询：默认返回"当日零发放"（mock 形态与 mysql2 SUM 字符串兼容）
    if (sql.indexOf('COUNT(*)') !== -1 && sql.indexOf('FROM writing_essays') !== -1) {
      return ok([{ cnt: 0, base_xp: 0, bonus_xp: 0 }]);
    }
    // INSERT 的 mysql2 结果首元素是 ResultSetHeader 对象（非行数组）
    return ok({ insertId: insertId });
  });
}

describe('WritingService', function () {
  beforeEach(function () {
    pool.query.mockReset();
    pool.execute.mockReset();
    pool.getConnection.mockReset();
    XpService.award.mockReset();
  });

  afterEach(function () {
    jest.restoreAllMocks();
  });

  describe('getTopics', function () {
    it('returns the paginated structure and inlines LIMIT/OFFSET with a deterministic ORDER BY', async function () {
      pool.query
        .mockImplementationOnce(function () { return ok([{ total: 41 }]); })
        .mockImplementationOnce(function (sql) {
          expect(sql).toContain('LIMIT 20 OFFSET 20');
          expect(sql).not.toContain('LIMIT ?'); // 数字绑定 LIMIT 的 ER_WRONG_ARGUMENTS 防回归
          expect(sql).not.toContain('ORDER BY RAND()'); // 分页不可复现防回归
          expect(sql).toContain('ORDER BY wt.level ASC, wt.id ASC');
          expect(sql).toContain('wt.is_active = 1');
          return ok([{ id: 1, title: 'My Hobby' }]);
        });

      var result = await WritingService.getTopics({ page: 2, limit: 20 });

      expect(result.topics.length).toBe(1);
      expect(result.pagination).toEqual({ page: 2, limit: 20, total: 41, totalPages: 3 });
    });

    it('translates the level alias, and drops out-of-whitelist level/type filters', async function () {
      pool.query
        .mockImplementationOnce(function (sql, params) {
          expect(sql).toContain("level IN ('A1','A2')"); // beginner 别名内联为字面量
          expect(params).toEqual([]);
          return ok([{ total: 10 }]);
        })
        .mockImplementationOnce(function () { return ok([]); })
        .mockImplementationOnce(function (sql) {
          expect(sql).not.toContain("IN ('A1','A2')");
          expect(sql).not.toContain('level = ?'); // Z9 不在白名单，过滤整段丢弃
          return ok([{ total: 0 }]);
        })
        .mockImplementationOnce(function () { return ok([]); })
        .mockImplementationOnce(function (sql) {
          expect(sql).not.toContain('type = ?'); // 'hack' 不在 TOPIC_TYPES
          expect(sql).not.toContain('level = ?');
          return ok([{ total: 0 }]);
        })
        .mockImplementationOnce(function () { return ok([]); });

      await WritingService.getTopics({ page: 1, limit: 20, level: 'beginner' });
      await WritingService.getTopics({ page: 1, limit: 20, level: 'Z9' });
      await WritingService.getTopics({ page: 1, limit: 20, type: 'hack' });

      expect(pool.query).toHaveBeenCalledTimes(6); // 3 次 × (COUNT + SELECT)
    });
  });

  describe('getTopicDetail', function () {
    it('returns notFound for a missing topic', async function () {
      pool.query.mockImplementationOnce(function () { return ok([]); });

      var result = await WritingService.getTopicDetail(99999);

      expect(result.success).toBe(false);
      expect(result.notFound).toBe(true);
    });

    it('parses JSON columns and includes sample_essay in data', async function () {
      pool.query.mockImplementationOnce(function () {
        return ok([{
          id: 1,
          title: 'My Hobby',
          level: 'A1',
          type: 'essay',
          tips: '["Use simple present tense","Write 3 paragraphs","Check spelling"]',
          tags: '["descriptive"]',
          vocabulary: '[{"word":"hobby","meaning":"爱好"}]',
          scoring_criteria: '{"content":50}',
          sample_essay: 'I have a hobby. It is reading books.'
        }]);
      });

      var result = await WritingService.getTopicDetail(1);

      expect(result.success).toBe(true);
      expect(result.data.tips).toEqual(['Use simple present tense', 'Write 3 paragraphs', 'Check spelling']);
      expect(result.data.vocabulary).toEqual([{ word: 'hobby', meaning: '爱好' }]);
      expect(result.data.scoring_criteria).toEqual({ content: 50 });
      expect(result.data.tags).toEqual(['descriptive']);
      expect(result.data.sample_essay).toContain('reading books');
    });
  });

  describe('getEssayDetail', function () {
    it('enforces ownership: empty set (someone else\u2019s essay) is notFound, id bound before user_id', async function () {
      pool.query.mockImplementationOnce(function (sql, params) {
        expect(sql).toContain('FROM writing_essays');
        expect(sql).toContain('id = ? AND user_id = ?'); // WHERE id 在前 user_id 在后
        expect(params).toEqual([999, 7]); // [essayId, userId] 顺序
        return ok([]);
      });

      var result = await WritingService.getEssayDetail(7, 999);

      expect(result.success).toBe(false);
      expect(result.notFound).toBe(true);
    });
  });

  describe('submitEssay', function () {
    it('recomputes word_count server-side and inserts with the status literal', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      stubSubmitConn(conn, 77);

      var content = contentWithWords(11); // 词数 11，由 TextAnalysis 服务端重算
      var result = await WritingService.submitEssay(7, {
        topicId: 1,
        title: 'My Essay',
        content: content,
        timeSpent: 120,
        type: 'essay',
        autoEvaluate: false
      });

      expect(result.success).toBe(true);
      // calls: [0] topic SELECT → [1] 当日 XP COUNT/SUM（审计 🟡-2）→ [2] INSERT
      var insertCall = conn.query.mock.calls[2];
      expect(insertCall[0]).toContain('INTO writing_essays');
      expect(insertCall[0]).toContain("'submitted'"); // status 字面量在 SQL 中
      expect(insertCall[1][0]).toBe(7); // user_id
      expect(insertCall[1][1]).toBe(1); // topic_id
      expect(insertCall[1][4]).toBe(11); // word_count = 服务端 TextAnalysis.analyze 重算值
      expect(insertCall[1][4]).toBe(TextAnalysis.analyze(content).wordCount);
      expect(insertCall[1][7]).toBe(120); // time_spent
      expect(insertCall[1][8]).toBe('essay'); // type
    });

    it('returns data.essayId at the top of data (contract-break regression, defect #2)', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      stubSubmitConn(conn, 77);

      var result = await WritingService.submitEssay(7, {
        topicId: 1,
        title: 'T',
        content: contentWithWords(30),
        timeSpent: 60,
        type: '',
        autoEvaluate: false
      });

      expect(result.success).toBe(true);
      expect(result.data.essayId).toBe(77); // 路由 201 读 result.data.essayId —— 旧 :106 断裂防回归
      expect(typeof result.data.essayId).toBe('number');
      expect(result.data.status).toBe('submitted');
      expect(result.data.evaluation).toBeNull();
      expect(result.data.message).toBe('作文已提交');
    });

    it('awards the base XP min(20, floor(words/20)) exactly once when autoEvaluate=false', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      stubSubmitConn(conn, 1);

      var result = await WritingService.submitEssay(7, {
        topicId: 1,
        title: 'T',
        content: contentWithWords(460), // floor(460/20)=23 → min(20, 23)=20
        timeSpent: 300,
        type: 'essay',
        autoEvaluate: false
      });

      expect(result.success).toBe(true);
      expect(result.data.xpEarned).toBe(20);
      expect(XpService.award).toHaveBeenCalledTimes(1);
      expect(XpService.award).toHaveBeenCalledWith(7, 20);
    });

    it('runs the full evaluate chain: evaluation UPDATE, bonus XP, commit and release', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      stubSubmitConn(conn, 77);

      var result = await WritingService.submitEssay(7, {
        topicId: 1,
        title: 'T',
        content: contentWithWords(80),
        timeSpent: 600,
        type: 'essay',
        autoEvaluate: true
      });

      expect(result.success).toBe(true);
      expect(result.data.status).toBe('evaluated');
      expect(result.data.message).toBe('作文已提交并完成评分');
      expect(result.data.wordCount).toBe(80);
      expect(result.data.score).toBe(result.data.evaluation.score);
      expect(result.data.evaluation.dimensions).toEqual({
        grammar: expect.any(Number),
        vocabulary: expect.any(Number),
        content: expect.any(Number),
        structure: expect.any(Number)
      });

      var updateCall = conn.query.mock.calls.concat(pool.query.mock.calls).find(function (c) {
        return c[0].indexOf('UPDATE writing_essays') !== -1;
      });
      expect(updateCall).toBeDefined();
      expect(updateCall[0]).toContain('score = ?');
      expect(updateCall[0]).toContain('grammar_score = ?');
      expect(updateCall[0]).toContain('vocabulary_score = ?');
      expect(updateCall[0]).toContain('content_score = ?');
      expect(updateCall[0]).toContain('structure_score = ?');
      expect(updateCall[0]).toContain('feedback_summary = ?');
      expect(updateCall[0]).toContain('detailed_feedback = ?');
      expect(updateCall[0]).toContain("status = 'evaluated'");
      expect(updateCall[0]).toContain('evaluated_at = NOW()');
      expect(updateCall[1][updateCall[1].length - 1]).toBe(77); // WHERE id = ?

      var jsonParam = updateCall[1].filter(function (p) {
        return typeof p === 'string' && p.charAt(0) === '{';
      })[0];
      var detailed = JSON.parse(jsonParam); // detailed_feedback 以 JSON.stringify 落列
      expect(Array.isArray(detailed.strengths)).toBe(true);
      expect(Array.isArray(detailed.weaknesses)).toBe(true);
      expect(Array.isArray(detailed.suggestions)).toBe(true);

      var bonus = Math.floor(result.data.score / 10);
      expect(result.data.evaluationXpEarned).toBe(bonus);
      expect(XpService.award).toHaveBeenCalledTimes(2);
      expect(XpService.award).toHaveBeenNthCalledWith(1, 7, 4); // base: floor(80/20)
      expect(XpService.award).toHaveBeenNthCalledWith(2, 7, bonus);
      expect(conn.commit).toHaveBeenCalled();
      expect(conn.release).toHaveBeenCalled();
    });

    it('rolls back and awards no XP when the topic does not exist', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      conn.query.mockImplementation(function (sql) {
        if (sql.indexOf('FROM writing_topics WHERE id') !== -1) { return ok([]); }
        return ok([{ insertId: 1 }]);
      });

      var result = await WritingService.submitEssay(7, {
        topicId: 99999,
        title: 'T',
        content: contentWithWords(30),
        timeSpent: 0,
        type: 'essay',
        autoEvaluate: true
      });

      expect(result.success).toBe(false);
      expect(result.notFound).toBe(true);
      expect(conn.rollback).toHaveBeenCalled();
      expect(conn.commit).not.toHaveBeenCalled();
      expect(XpService.award).not.toHaveBeenCalled();
    });

    it('rejects content under 20 chars with zero SQL (validation before any query)', async function () {
      var result = await WritingService.submitEssay(7, {
        topicId: 1,
        title: 'T',
        content: 'short',
        timeSpent: 0,
        type: 'essay',
        autoEvaluate: true
      });

      expect(result.success).toBe(false);
      expect(result.message).toBe('作文内容不能少于 20 个字符');
      expect(pool.query).not.toHaveBeenCalled();
      expect(pool.execute).not.toHaveBeenCalled();
      expect(pool.getConnection).not.toHaveBeenCalled();
      expect(XpService.award).not.toHaveBeenCalled();
    });

    it('keeps the submission when the evaluator throws: status submitted, evaluation null, base XP only', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      stubSubmitConn(conn, 88);
      jest.spyOn(EssayEvaluator, 'evaluateEssay').mockImplementationOnce(function () {
        throw new Error('evaluator boom');
      });

      var result = await WritingService.submitEssay(7, {
        topicId: 1,
        title: 'T',
        content: contentWithWords(60),
        timeSpent: 60,
        type: 'essay',
        autoEvaluate: true
      });

      expect(result.success).toBe(true); // 评估器抛错不回滚提交
      expect(result.data.essayId).toBe(88);
      expect(result.data.status).toBe('submitted');
      expect(result.data.evaluation).toBeNull();
      expect(result.data.score).toBeNull();
      expect(result.data.message).toBe('作文已提交');
      expect(XpService.award).toHaveBeenCalledTimes(1); // 仅基础分，无 bonus
      expect(conn.commit).toHaveBeenCalled();
      expect(conn.query.mock.calls.concat(pool.query.mock.calls).find(function (c) {
        return c[0].indexOf('UPDATE writing_essays') !== -1;
      })).toBeUndefined();
    });

    it('审计 🟡-2: 当日 essay XP 已达 100 上限 → 仍保存仍评估但不发任何 XP', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      conn.query.mockImplementation(function (sql) {
        if (sql.indexOf('FROM writing_topics WHERE id') !== -1) {
          return ok([{ id: 1, type: 'essay', word_limit_min: 50, word_limit_max: 200 }]);
        }
        if (sql.indexOf('COUNT(*)') !== -1 && sql.indexOf('FROM writing_essays') !== -1) {
          // 当日已发 95 + 20 = 115 ≥ 100 → 额度耗尽
          return ok([{ cnt: 5, base_xp: 95, bonus_xp: 20 }]);
        }
        return ok({ insertId: 66 });
      });

      var result = await WritingService.submitEssay(7, {
        topicId: 1,
        title: 'T',
        content: contentWithWords(80),
        timeSpent: 60,
        type: 'essay',
        autoEvaluate: true
      });

      expect(result.success).toBe(true); // 超限仍保存
      expect(result.data.essayId).toBe(66);
      expect(result.data.status).toBe('evaluated'); // 仍评估
      expect(result.data.xpEarned).toBe(0); // 但零 XP
      expect(result.data.evaluationXpEarned).toBe(0);
      expect(XpService.award).not.toHaveBeenCalled();
      expect(conn.commit).toHaveBeenCalled();
    });

    it('审计 🟡-2: 额度只剩 2 → 基础分按剩余额度截断发放（award 收到 2 而非 4）', async function () {
      var conn = createMockConn();
      pool.getConnection.mockReturnValue(conn);
      conn.query.mockImplementation(function (sql) {
        if (sql.indexOf('FROM writing_topics WHERE id') !== -1) {
          return ok([{ id: 1, type: 'essay', word_limit_min: 50, word_limit_max: 200 }]);
        }
        if (sql.indexOf('COUNT(*)') !== -1 && sql.indexOf('FROM writing_essays') !== -1) {
          return ok([{ cnt: 5, base_xp: 98, bonus_xp: 0 }]); // 当日已发 98，剩 2
        }
        return ok({ insertId: 67 });
      });

      var result = await WritingService.submitEssay(7, {
        topicId: 1,
        title: 'T',
        content: contentWithWords(80), // 基础分应为 floor(80/20)=4
        timeSpent: 60,
        type: 'essay',
        autoEvaluate: false
      });

      expect(result.success).toBe(true);
      expect(result.data.xpEarned).toBe(2); // min(4, 剩余 2)
      expect(XpService.award).toHaveBeenCalledTimes(1);
      expect(XpService.award).toHaveBeenCalledWith(7, 2);
    });
  });

  describe('getEssays', function () {
    it('applies whitelisted status/type filters, orders by submitted_at and inlines pagination without content', async function () {
      pool.query
        .mockImplementationOnce(function (sql, params) {
          expect(sql).toContain('FROM writing_essays');
          expect(sql).toContain('e.status = ?');
          expect(sql).toContain('e.type = ?');
          expect(params).toEqual([7, 'evaluated', 'story']);
          return ok([{ total: 5 }]);
        })
        .mockImplementationOnce(function (sql, params) {
          expect(sql).toContain('ORDER BY e.submitted_at DESC');
          expect(sql).toContain('LIMIT 10 OFFSET 0');
          expect(sql).not.toMatch(/\bcontent\b/); // 列表不下发 content 大字段
          expect(sql).toContain('user_id = ?');
          expect(params).toEqual([7, 'evaluated', 'story']); // WHERE user_id 在前（§5.6）
          return ok([{ id: 1, title: 'A', feedback_summary: '好' }]);
        });

      var result = await WritingService.getEssays(7, { page: 1, limit: 10, status: 'evaluated', type: 'story' });

      expect(result.essays.length).toBe(1);
      expect(result.pagination).toEqual({ page: 1, limit: 10, total: 5, totalPages: 1 });
    });
  });

  describe('getStats', function () {
    it('returns exactly the ten camelCase data keys with placeholder parity', async function () {
      pool.query
        .mockImplementationOnce(function () {
          return ok([{
            totalEssays: 3,
            evaluatedCount: 2,
            avgWordCount: 120,
            totalWords: 360,
            avgScore: 78.5,
            bestScore: 92,
            totalTimeSpent: 600,
            activeDays: 2,
            recentCount: 1
          }]);
        })
        .mockImplementationOnce(function (sql) {
          expect(sql).toContain('cefr_level');
          expect(sql).toContain('FIELD(cefr_level');
          return ok([{ cefr_level: 'B2', count: 2 }]);
        });

      var result = await WritingService.getStats(7);

      expect(result.success).toBe(true);
      // 十键逐键钉死（§5.7 键名漂移防回归）
      expect(Object.keys(result.data).sort()).toEqual([
        'activeDays', 'avgScore', 'avgWordCount', 'bestScore', 'cefrDistribution',
        'evaluatedCount', 'recentCount', 'totalEssays', 'totalTimeSpent', 'totalWords'
      ]);
      expect(result.data.cefrDistribution).toEqual([{ cefr_level: 'B2', count: 2 }]);
      expect(result.data.totalEssays).toBe(3);
      expect(result.data.bestScore).toBe(92);
      expectPlaceholderParity(pool.query.mock.calls);
    });
  });
});
