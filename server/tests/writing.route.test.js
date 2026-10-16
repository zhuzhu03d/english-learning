/**
 * Unit tests for routes/writing.js（writing 模块 HTTP 契约映射，P1 切片 3）
 *
 * 范式照抄 achievements.route.test.js:18-61：jest.mock('../config/database') +
 * jest.mock('../middleware/authMiddleware') 透传注入 req.userId=7 + supertest buildApp。
 * 另按计划 §8.3 jest.mock('../services/writing.service')——路由层只测 HTTP 契约映射，
 * service 逻辑已由 writing.service.test.js（§8.1）覆盖；rateLimiter 为内存版
 * express-rate-limit（无 redis），与 auth/data/grammar 路由测试同走真身。
 *
 * Focus areas（docs/plans/PLAN_20261015_writing-slice.md §8.3，用例 22-30）：
 *   - POST /submit：201 直发 result.data（缺陷② :106 契约断裂防回归，essayId 顶层可读）、
 *     notFound 形态 → 404 {error}、content<20 校验短路 service 零调用
 *   - GET /topics：query 参数原样透传 service options，{topics, pagination} 直通不包裹
 *   - GET /stats：res.body 就是 service data 本体（非 {success,data} 包裹）
 *   - /ai-correct 与 /evaluate 同形（缺陷⑦别名契约，响应键集相同）
 *   - GET /templates → 404（决策 D3 端点砍除防回归：404 而非 500）
 *   - GET /history 与 /history/:id：getEssays/getEssayDetail 映射（缺陷① :160 家族防回归）
 */

jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn(), getConnection: jest.fn() };
});

jest.mock('../services/writing.service', function () {
  return {
    getTopics: jest.fn(),
    getTopicDetail: jest.fn(),
    submitEssay: jest.fn(),
    evaluateText: jest.fn(),
    getEssayDetail: jest.fn(),
    getEssays: jest.fn(),
    getStats: jest.fn()
  };
});

// 路由内 authenticateToken：透传 mock，注入 userId=7（achievements.route.test.js:23-27 同款）
jest.mock('../middleware/authMiddleware', function () {
  return {
    authenticateToken: function (req, res, next) { req.userId = 7; next(); }
  };
});

var pool = require('../config/database');
var WritingService = require('../services/writing.service');
var express = require('express');
var request = require('supertest');
var writingRouter = require('../routes/writing');

// 构造已通过鉴权的 app（authenticateToken 已透传 mock）
function buildApp() {
  var app = express();
  app.use(express.json());
  app.use('/api/writing', writingRouter);
  return app;
}

// ≥20 字符，可过路由 /submit 与 /evaluate 的长度校验
var ESSAY_CONTENT = 'Learning English opens many doors for students around the world today.';

describe('routes/writing（HTTP 契约映射，service 全 mock）', function () {
  beforeEach(function () {
    pool.query.mockReset();
    pool.execute.mockReset();
    pool.getConnection.mockReset();
    Object.keys(WritingService).forEach(function (key) {
      WritingService[key].mockReset();
    });
  });

  afterEach(function () {
    jest.restoreAllMocks();
  });

  describe('POST /submit', function () {
    it('用例22 成功映射：201 直发 result.data，essayId 顶层可读（缺陷②防回归）', async function () {
      var data = {
        essayId: 42,
        status: 'evaluated',
        wordCount: 12,
        score: 80,
        evaluation: {
          score: 80,
          dimensions: { grammar: 75, vocabulary: 70, content: 85, structure: 60 },
          feedbackSummary: '作文已评分：80/100。',
          detailedFeedback: { strengths: [], weaknesses: [], suggestions: [], estimatedCEFR: 'A2' }
        },
        textAnalysis: { wordCount: 12 },
        xpEarned: 4,
        evaluationXpEarned: 8,
        message: '作文已提交并完成评分'
      };
      WritingService.submitEssay.mockResolvedValueOnce({ success: true, data: data });

      var res = await request(buildApp())
        .post('/api/writing/submit')
        .send({ topicId: 1, title: 'My Essay', content: ESSAY_CONTENT, timeSpent: 120 });

      expect(res.status).toBe(201);
      expect(res.body).toEqual(data); // 201 响应体就是 result.data 本体（旧 :106 取 undefined 防回归）
      expect(res.body.essayId).toBe(42);
      expect(WritingService.submitEssay).toHaveBeenCalledTimes(1);
      expect(WritingService.submitEssay).toHaveBeenCalledWith(7, {
        topicId: 1,
        title: 'My Essay',
        content: ESSAY_CONTENT,
        timeSpent: 120,
        type: '',
        autoEvaluate: true
      });
    });

    it('用例23 topic 不存在：service notFound 形态映射 404 {error: message}', async function () {
      WritingService.submitEssay.mockResolvedValueOnce({
        success: false, notFound: true, message: '写作题目不存在'
      });

      var res = await request(buildApp())
        .post('/api/writing/submit')
        .send({ topicId: 99999, content: ESSAY_CONTENT });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: '写作题目不存在' });
    });

    it('用例24 校验短路：content 少于 20 字符 → 400 且 service 零调用', async function () {
      var res = await request(buildApp())
        .post('/api/writing/submit')
        .send({ topicId: 1, content: 'short' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: '作文内容不能少于 20 个字符' });
      expect(WritingService.submitEssay).not.toHaveBeenCalled();
      expect(pool.query).not.toHaveBeenCalled();
      expect(pool.execute).not.toHaveBeenCalled();
    });
  });

  describe('GET /topics', function () {
    it('用例25 参数透传：query level/type/page/limit 原样进 options，200 {topics, pagination} 直通', async function () {
      var payload = {
        topics: [{ id: 1, title: 'My Hobby', level: 'A1' }],
        pagination: { page: 2, limit: 5, total: 41, totalPages: 9 }
      };
      WritingService.getTopics.mockResolvedValueOnce(payload);

      var res = await request(buildApp())
        .get('/api/writing/topics?page=2&limit=5&level=beginner&type=email');

      expect(res.status).toBe(200);
      expect(res.body).toEqual(payload); // 列表无 success 包裹，路由直发
      expect(WritingService.getTopics).toHaveBeenCalledWith({
        page: 2,
        limit: 5,
        level: 'beginner',
        category: '',
        type: 'email',
        difficulty: null
      });
    });
  });

  describe('GET /stats', function () {
    it('用例26 解包：res.body 就是 service data 本体（非 {success,data} 包裹）', async function () {
      var data = {
        totalEssays: 2,
        evaluatedCount: 1,
        avgWordCount: 90,
        totalWords: 180,
        avgScore: 78.5,
        bestScore: 85,
        totalTimeSpent: 300,
        activeDays: 1,
        recentCount: 2,
        cefrDistribution: [{ cefr_level: 'B2', count: 1 }]
      };
      WritingService.getStats.mockResolvedValueOnce({ success: true, data: data });

      var res = await request(buildApp()).get('/api/writing/stats');

      expect(res.status).toBe(200);
      expect(res.body).toEqual(data);
      expect(res.body.success).toBeUndefined(); // data 十键直发，无包裹层
      expect(WritingService.getStats).toHaveBeenCalledWith(7);
    });
  });

  describe('POST /evaluate 与 POST /ai-correct', function () {
    it('用例27 同形：同一 text 两端点均 200 且响应键集相同（缺陷⑦别名契约）', async function () {
      var data = {
        evaluation: {
          score: 76,
          dimensions: { grammar: 75, vocabulary: 65, content: 85, structure: 55 },
          feedbackSummary: '作文已评分：76/100。',
          detailedFeedback: { strengths: [], weaknesses: [], suggestions: [], estimatedCEFR: 'A2' },
          estimatedCEFR: 'A2'
        },
        textAnalysis: { wordCount: 12 },
        estimatedCEFR: 'A2'
      };
      WritingService.evaluateText
        .mockResolvedValueOnce({ success: true, data: data })
        .mockResolvedValueOnce({ success: true, data: data });

      var evaluate = await request(buildApp()).post('/api/writing/evaluate').send({ text: ESSAY_CONTENT });
      var alias = await request(buildApp()).post('/api/writing/ai-correct').send({ text: ESSAY_CONTENT });

      expect(evaluate.status).toBe(200);
      expect(alias.status).toBe(200);
      expect(Object.keys(evaluate.body).sort())
        .toEqual(['estimatedCEFR', 'evaluation', 'success', 'textAnalysis']); // data 解包四键
      expect(alias.body).toEqual(evaluate.body); // 同一 handler，响应同形同值
      expect(WritingService.evaluateText).toHaveBeenCalledTimes(2);
      expect(WritingService.evaluateText).toHaveBeenCalledWith(
        ESSAY_CONTENT, { topicId: null, level: '', type: '' }
      );
    });
  });

  describe('POST /analyze', function () {
    it('用例31 审计 🟡-15: 超过 10000 字符 → 400，与 /submit、/evaluate 同口径', async function () {
      var res = await request(buildApp())
        .post('/api/writing/analyze')
        .send({ text: 'a'.repeat(10001) });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: '文本内容不能超过 10000 个字符' });
      expect(pool.query).not.toHaveBeenCalled();
      expect(pool.execute).not.toHaveBeenCalled();
    });

    it('用例32 正常长度 → 200 本地分析（TextAnalysis 真身，无 DB）', async function () {
      var res = await request(buildApp())
        .post('/api/writing/analyze')
        .send({ text: ESSAY_CONTENT });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.analysis).toBeDefined();
      expect(res.body.topVocabulary).toBeDefined();
      expect(pool.query).not.toHaveBeenCalled();
    });
  });

  describe('GET /templates', function () {
    it('用例28 端点砍除：404 而非 500，service 与 SQL 零调用（决策 D3 防回归）', async function () {
      var res = await request(buildApp()).get('/api/writing/templates');

      expect(res.status).toBe(404);
      expect(WritingService.getTopics).not.toHaveBeenCalled();
      expect(WritingService.getTopicDetail).not.toHaveBeenCalled();
      expect(pool.query).not.toHaveBeenCalled();
      expect(pool.execute).not.toHaveBeenCalled();
    });
  });

  describe('GET /history 与 GET /history/:id', function () {
    it('用例29 /history 映射：query 原样进 getEssays options，{essays, pagination} 200 直通（缺陷① :160 防回归）', async function () {
      var payload = {
        essays: [{ id: 9, title: 'A', score: 80, feedback_summary: '好' }],
        pagination: { page: 2, limit: 15, total: 1, totalPages: 1 }
      };
      WritingService.getEssays.mockResolvedValueOnce(payload);

      var res = await request(buildApp())
        .get('/api/writing/history?page=2&limit=15&status=evaluated&type=story');

      expect(res.status).toBe(200);
      expect(res.body).toEqual(payload);
      expect(WritingService.getEssays).toHaveBeenCalledTimes(1);
      expect(WritingService.getEssays).toHaveBeenCalledWith(7, {
        page: 2,
        limit: 15,
        status: 'evaluated',
        type: 'story'
      });
    });

    it('用例30 /history/:id 映射：notFound → 404 {error}；正常 → 200 data 直发（缺陷① :160 同族防回归）', async function () {
      var data = { id: 9, title: 'A', score: 80, detailed_feedback: { strengths: ['x'] } };
      WritingService.getEssayDetail
        .mockResolvedValueOnce({ success: false, notFound: true, message: '作文不存在' })
        .mockResolvedValueOnce({ success: true, data: data });

      var missing = await request(buildApp()).get('/api/writing/history/999');
      expect(missing.status).toBe(404);
      expect(missing.body).toEqual({ error: '作文不存在' });
      expect(WritingService.getEssayDetail).toHaveBeenNthCalledWith(1, 7, 999); // (userId, essayId)

      var found = await request(buildApp()).get('/api/writing/history/9');
      expect(found.status).toBe(200);
      expect(found.body).toEqual(data);
      expect(WritingService.getEssayDetail).toHaveBeenNthCalledWith(2, 7, 9);
    });
  });
});
