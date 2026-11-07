'use strict';

/* worker/tests/speaking.test.js — speaking 模块首次上线测试（Wave2-泳道⑦）
 *
 * 范式对齐 worker/tests/listening.test.js（mock 按 SQL 正则路由 + 真实 shim
 * createDb + Hono app.request + 真实 authenticateToken）。覆盖：
 *  - 场景列表/详情：RANDOM() LIMIT 10 方言、过滤绑定顺序、sample_answer_start
 *    （评分参照）任何端点不下发
 *  - 提交→本地评分→历史链路：INSERT recording → 本地 Pronunciation.analyze →
 *    batch 原子写 [evaluation + status='evaluated'] → history 可查
 *  - XP 口径：基础 5/条 + 评估奖励 floor(overall/10)，走 XpService.award(db,userId,amt)；
 *    每日 10 条封顶（审计 🟡-2）：第 11 条起仍落库仍评分但 xpEarned=0 零发放
 *  - 重复提交：append-only（每次新行），无 upsert；评估表 UNIQUE(recording_id) 去重
 *  - SQL 方言断言（无 NOW()/DATE_SUB/ON DUPLICATE/RAND() 残留；date('now')/
 *    datetime('now','-7 days') 形态）
 *  - 迁移文件 schema 断言（FK users、CHECK 约束、6 类场景矩阵种子）
 */

var fs = require('fs');
var path = require('path');

jest.mock('../src/services/xp.service', function() {
  return { award: jest.fn() };
});

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var XpService = require('../src/services/xp.service');
var SpeakingService = require('../src/services/speaking.service');
var speakingRoutes = require('../src/routes/speaking');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function countPlaceholders(sql) {
  return (String(sql).match(/\?/g) || []).length;
}

function expectPlaceholderParity(sqls) {
  for (var i = 0; i < sqls.length; i++) {
    expect({ call: i, placeholders: countPlaceholders(sqls[i].sql), params: sqls[i].params.length })
      .toEqual({ call: i, placeholders: sqls[i].params.length, params: sqls[i].params.length });
  }
}

/* 提交链路 mock（可注入当日提交计数与题目行） */
function submitRoutes(dailyCount, promptRow) {
  return [
    { match: /FROM speaking_prompts WHERE id = \? AND is_active/, result: ok.select(promptRow === undefined ? [
      { id: 5, title: 'My Morning Routine', sample_answer_start: 'the cat sat on the mat' }
    ] : promptRow) },
    { match: /SELECT COUNT\(\*\) AS cnt FROM speaking_recordings/, result: ok.select([{ cnt: dailyCount === undefined ? 0 : dailyCount }]) },
    { match: /INSERT INTO speaking_recordings/, result: ok.insert(101) },
    { match: /INSERT INTO speaking_evaluations/, result: ok.insert(201) },
    { match: /UPDATE speaking_recordings SET status/, result: ok.update(1) }
  ];
}

/* 构造挂载真实路由的 Hono app（db 每请求注入，同 smoke-app 范式） */
function makeApp(routes) {
  var made = makeEnv(routes);
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', made.db);
    await next();
  });
  app.route('/api/speaking', speakingRoutes);
  app.onError(function(err, c) {
    console.error('[test:speaking]', c.req.method, c.req.path, err && err.stack || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return { app: app, env: made.env, binding: made.binding, db: made.db };
}

function authedRequest(method, path, body) {
  return signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600).then(function(token) {
    var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    return init;
  });
}

beforeEach(function() {
  XpService.award.mockClear();
});

afterEach(function() {
  jest.restoreAllMocks();
});

describe('SpeakingService（D1 shim）', function() {
  describe('listPrompts / getPromptDetail 场景列表与详情', function() {
    it('列表：RANDOM() LIMIT 10 方言、is_active 恒真、sample_answer_start 不进 SELECT', async function() {
      var made = makeEnv([
        { match: /FROM speaking_prompts/, result: ok.select([{ id: 1, title: 'T', hints: '["a","b"]' }]) }
      ]);
      var result = await SpeakingService.listPrompts(made.db, {});

      expect(result.success).toBe(true);
      expect(result.prompts[0].hints).toEqual(['a', 'b']);
      var sql = made.binding.calls[0].sql;
      expect(sql).toContain('ORDER BY RANDOM() LIMIT 10');
      expect(sql).toContain('sp.is_active = 1');
      expect(sql).not.toContain('sample_answer_start');
      expect(sql).not.toMatch(/RAND\(\)/);
      expect(made.binding.calls[0].params).toEqual([]);
    });

    it('过滤：difficulty 白名单 + level 白名单 + type/category 直绑，参数随 WHERE 顺序', async function() {
      var made = makeEnv([
        { match: /FROM speaking_prompts/, result: ok.select([]) }
      ]);
      await SpeakingService.listPrompts(made.db, { difficulty: 'easy', level: 'B1', type: 'opinion', category: 'visa' });
      var sql = made.binding.calls[0].sql;
      expect(sql).toContain('sp.difficulty = ?');
      expect(sql).toContain('sp.level = ?');
      expect(sql).toContain('sp.prompt_type = ?');
      expect(sql).toContain('sp.topic_category = ?');
      expect(made.binding.calls[0].params).toEqual(['easy', 'B1', 'opinion', 'visa']);

      // 白名单外不进 WHERE（旧 routes parseInt('easy')→NaN 使过滤永远失效的修正）
      var made2 = makeEnv([{ match: /FROM speaking_prompts/, result: ok.select([]) }]);
      await SpeakingService.listPrompts(made2.db, { difficulty: '超级难', level: 'Z9' });
      expect(made2.binding.calls[0].sql).not.toContain('sp.difficulty = ?');
      expect(made2.binding.calls[0].sql).not.toContain('sp.level = ?');
    });

    it('详情：camel 键形态 + hints 还原，sample_answer_start 不下发', async function() {
      var made = makeEnv([
        { match: /FROM speaking_prompts/, result: ok.select([{
          id: 5, title: 'My Morning Routine', description: 'd', prompt_text: 'p',
          example_response: 'e', hints: '["h1"]', duration_target_sec: 60,
          difficulty: 'easy', level: 'A1', prompt_type: 'description',
          topic_category: 'daily', created_at: '2026-11-06 08:00:00'
        }]) }
      ]);
      var result = await SpeakingService.getPromptDetail(made.db, 5);

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({ id: 5, promptText: 'p', exampleResponse: 'e', topicCategory: 'daily' });
      expect(result.data.hints).toEqual(['h1']);
      expect(JSON.stringify(result.data)).not.toContain('sample_answer_start');
      expect(made.binding.calls[0].sql).not.toContain('sample_answer_start');
    });

    it('详情不存在 → notFound 口语题目不存在', async function() {
      var made = makeEnv([{ match: /FROM speaking_prompts/, result: ok.select([]) }]);
      var result = await SpeakingService.getPromptDetail(made.db, 999);
      expect(result).toEqual({ success: false, notFound: true, message: '口语题目不存在' });
    });
  });

  describe('submitRecording 提交→本地评分（batch 原子评估写）', function() {
    it('全对转写：overall=100，XP=基础5+floor(100/10)=15，两次 award，状态 evaluated', async function() {
      var made = makeEnv(submitRoutes());
      var result = await SpeakingService.submitRecording(made.db, 7, {
        promptId: 5, audioUrl: '/uploads/a.webm', duration: 30, transcript: 'The cat sat on the mat.'
      });

      expect(result.success).toBe(true);
      expect(result.data.message).toBe('录音已提交');
      expect(result.data.recordId).toBe(101);
      expect(result.data.status).toBe('evaluated');
      expect(result.data.localAnalysis.overallScore).toBe(100);
      expect(result.data.xpEarned).toBe(15);
      expect(result.data.note).toContain('本地分析结果仅供参考');
      expect(XpService.award).toHaveBeenNthCalledWith(1, made.db, 7, 5);
      expect(XpService.award).toHaveBeenNthCalledWith(2, made.db, 7, 10);

      // 写阶段：INSERT recording 散执行（需 insertId）→ 评估对走单次 batch 原子
      expect(made.binding.batchCalls.length).toBe(2);
      expect(made.binding.batchCalls[0].sql).toContain('INSERT INTO speaking_evaluations');
      expect(made.binding.batchCalls[1].sql).toContain("UPDATE speaking_recordings SET status = 'evaluated'");
      // 评估列映射：overall=100, pronunciation=accuracy=100, fluency=100, g/v/c=0
      expect(made.binding.batchCalls[0].params).toEqual([101, 7, 100, 100, 100, 0, 0, 0, result.data.localAnalysis.feedback]);
      expectPlaceholderParity(made.binding.batchCalls.concat(made.binding.calls));
    });

    it('部分命中：overall=50 → 奖励 floor(50/10)=5；评估分映射 pronunciation=accuracy=33', async function() {
      var made = makeEnv(submitRoutes());
      var result = await SpeakingService.submitRecording(made.db, 7, {
        promptId: 5, audioUrl: '/uploads/a.webm', duration: 20, transcript: 'the cat'
      });

      expect(result.data.localAnalysis.overallScore).toBe(50);
      expect(result.data.localAnalysis.accuracy).toBe(33);
      expect(result.data.xpEarned).toBe(10);
      expect(XpService.award).toHaveBeenNthCalledWith(2, made.db, 7, 5);
      expect(made.binding.batchCalls[0].params[2]).toBe(50);
      expect(made.binding.batchCalls[0].params[3]).toBe(33);
    });

    it('INSERT recording 绑定：transcript/exerciseType/difficulty/language 缺省收敛（undefined 禁绑）', async function() {
      var made = makeEnv(submitRoutes());
      await SpeakingService.submitRecording(made.db, 7, { promptId: 5, audioUrl: '/u/a.webm', duration: 30 });

      var ins = made.binding.calls.filter(function(x) { return /INSERT INTO speaking_recordings/.test(x.sql); })[0];
      expect(ins.params).toEqual([7, 5, '/u/a.webm', 30, null, 'free_speaking', 'intermediate', 'en']);
      expect(ins.sql).toContain("datetime('now')");
      expect(ins.params).not.toContain(undefined);
    });

    it('无转写：pending_evaluation 原貌（旧响应键不变），零评估写，只发基础 5', async function() {
      var made = makeEnv(submitRoutes());
      var result = await SpeakingService.submitRecording(made.db, 7, {
        promptId: 5, audioUrl: '/uploads/a.webm', duration: 30
      });

      expect(result.data.status).toBe('pending_evaluation');
      expect(result.data.localAnalysis).toBeNull();
      expect(result.data.note).toBe('等待 AI 语音评估');
      expect(result.data.xpEarned).toBe(5);
      expect(made.binding.batchCalls.length).toBe(0);
      expect(XpService.award).toHaveBeenCalledTimes(1);
      expect(XpService.award).toHaveBeenCalledWith(made.db, 7, 5);
    });

    it('题目无 sample_answer_start：同样降级为 pending（无参照不可评）', async function() {
      var made = makeEnv(submitRoutes(0, [{ id: 5, title: 'T', sample_answer_start: null }]));
      var result = await SpeakingService.submitRecording(made.db, 7, {
        promptId: 5, audioUrl: '/u/a.webm', duration: 30, transcript: 'hello world'
      });
      expect(result.data.status).toBe('pending_evaluation');
      expect(made.binding.batchCalls.length).toBe(0);
    });

    it('题目不存在：notFound 形态，零写零 XP', async function() {
      var made = makeEnv([
        { match: /FROM speaking_prompts WHERE id = \? AND is_active/, result: ok.select([]) }
      ]);
      var result = await SpeakingService.submitRecording(made.db, 7, {
        promptId: 999, audioUrl: '/u/a.webm', duration: 30, transcript: 'x'
      });

      expect(result).toEqual({ success: false, notFound: true, message: '口语题目不存在' });
      expect(made.binding.batchCalls.length).toBe(0);
      expect(XpService.award).not.toHaveBeenCalled();
    });

    it('每日封顶（审计 🟡-2）：当日第 11 条 → xpEarned=0、零 award，仍落库仍评分', async function() {
      var made = makeEnv(submitRoutes(10));
      var result = await SpeakingService.submitRecording(made.db, 7, {
        promptId: 5, audioUrl: '/u/a.webm', duration: 30, transcript: 'The cat sat on the mat.'
      });

      expect(result.data.status).toBe('evaluated'); // 评分链路照常
      expect(result.data.xpEarned).toBe(0);
      expect(XpService.award).not.toHaveBeenCalled();
      expect(made.binding.batchCalls.length).toBe(2); // 评估照写
      var countCall = made.binding.calls.filter(function(x) { return /SELECT COUNT\(\*\) AS cnt FROM speaking_recordings/.test(x.sql); })[0];
      // 北京日界 cutoff 绑定（北京今天零点的 UTC 时刻字符串）
      expect(countCall.sql).toContain("created_at >= ?");
      expect(countCall.params[1]).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    });

    it('重复提交：append-only 两次独立 INSERT（无 upsert），当日额度内各发各的 XP', async function() {
      var made = makeEnv(submitRoutes());
      await SpeakingService.submitRecording(made.db, 7, { promptId: 5, audioUrl: '/u/a.webm', duration: 30, transcript: 'The cat sat on the mat.' });
      await SpeakingService.submitRecording(made.db, 7, { promptId: 5, audioUrl: '/u/b.webm', duration: 25, transcript: 'the cat' });

      var inserts = made.binding.calls.filter(function(x) { return /INSERT INTO speaking_recordings/.test(x.sql); });
      expect(inserts.length).toBe(2);
      expect(made.binding.calls.filter(function(x) { return /ON CONFLICT|ON DUPLICATE/.test(x.sql); }).length).toBe(0);
      expect(XpService.award).toHaveBeenNthCalledWith(1, made.db, 7, 5);
      expect(XpService.award).toHaveBeenNthCalledWith(2, made.db, 7, 10);
      expect(XpService.award).toHaveBeenNthCalledWith(3, made.db, 7, 5);
      expect(XpService.award).toHaveBeenNthCalledWith(4, made.db, 7, 5);
    });
  });

  describe('getHistory / getRecordingDetail 历史', function() {
    it('history：LEFT JOIN 评估 + 内联分页 + status/promptId 过滤绑定顺序', async function() {
      var made = makeEnv([
        { match: /SELECT COUNT\(\*\) AS total FROM speaking_recordings/, result: ok.select([{ total: 21 }]) },
        { match: /FROM speaking_recordings sr LEFT JOIN speaking_evaluations/, result: ok.select([{ id: 101, status: 'evaluated' }]) }
      ]);
      var result = await SpeakingService.getHistory(made.db, 7, { page: 2, limit: 10, status: 'evaluated', promptId: 5 });

      expect(result.recordings.length).toBe(1);
      expect(result.pagination).toEqual({ page: 2, limit: 10, total: 21, totalPages: 3 });
      var countSql = made.binding.calls[0].sql;
      var dataSql = made.binding.calls[1].sql;
      expect(countSql).toContain('WHERE sr.user_id = ? AND sr.status = ? AND sr.prompt_id = ?');
      expect(made.binding.calls[0].params).toEqual([7, 'evaluated', 5]);
      expect(dataSql).toContain('LIMIT 10 OFFSET 10');
      expect(dataSql).not.toContain('LIMIT ?');
      expect(made.binding.calls[1].params).toEqual([7, 'evaluated', 5]);
    });

    it('history：无过滤时仅 user_id 绑定，limit 钳制 30', async function() {
      var made = makeEnv([
        { match: /SELECT COUNT\(\*\) AS total FROM speaking_recordings/, result: ok.select([{ total: 0 }]) },
        { match: /FROM speaking_recordings sr LEFT JOIN speaking_evaluations/, result: ok.select([]) }
      ]);
      var result = await SpeakingService.getHistory(made.db, 7, { page: 1, limit: 99 });
      expect(result.pagination).toEqual({ page: 1, limit: 30, total: 0, totalPages: 0 });
      expect(made.binding.calls[0].params).toEqual([7]);
    });

    it('详情：evaluated + 转写 + 参照 → localReAnalysis（overall=50）', async function() {
      var made = makeEnv([
        { match: /FROM speaking_recordings sr LEFT JOIN speaking_prompts/, result: ok.select([{
          id: 101, user_id: 7, prompt_id: 5, audio_url: '/u/a.webm', duration_sec: 30,
          transcript: 'the cat', status: 'evaluated', created_at: '2026-11-06 08:00:00',
          prompt_title: 'My Morning Routine', prompt_type: 'description', prompt_level: 'A1',
          prompt_category: 'daily', reference_text: 'the cat sat on the mat'
        }]) }
      ]);
      var result = await SpeakingService.getRecordingDetail(made.db, 7, 101);

      expect(result.success).toBe(true);
      expect(result.data.prompt_title).toBe('My Morning Routine');
      expect(result.data.localReAnalysis.overallScore).toBe(50);
      expect(result.data.localReAnalysis.missedWords.length).toBe(4);
    });

    it('详情：pending 或无转写 → 无 localReAnalysis', async function() {
      var made = makeEnv([
        { match: /FROM speaking_recordings sr LEFT JOIN speaking_prompts/, result: ok.select([{
          id: 102, transcript: null, status: 'pending_evaluation',
          reference_text: 'the cat sat on the mat'
        }]) }
      ]);
      var result = await SpeakingService.getRecordingDetail(made.db, 7, 102);
      expect(result.data.localReAnalysis).toBeUndefined();
    });

    it('详情：不存在或非本人 → notFound 记录不存在或不属于当前用户', async function() {
      var made = makeEnv([{ match: /FROM speaking_recordings sr LEFT JOIN speaking_prompts/, result: ok.select([]) }]);
      var result = await SpeakingService.getRecordingDetail(made.db, 7, 404);
      expect(result).toEqual({ success: false, notFound: true, message: '记录不存在或不属于当前用户' });
    });
  });

  describe('getUserStats 统计', function() {
    it('stats：聚合形态 + 7 日内嵌子查询方言', async function() {
      var made = makeEnv([
        { match: /FROM speaking_recordings sr LEFT JOIN speaking_evaluations/, result: ok.select([{
          total_recordings: 3, avg_duration: 25.3, total_recording_time: 76,
          active_days: 2, avg_overall_score: 75, avg_pronunciation: 66.7,
          avg_fluency: 100, avg_grammar: null, avg_vocabulary: null, recent_count: 2
        }]) }
      ]);
      var result = await SpeakingService.getUserStats(made.db, 7);

      expect(result.success).toBe(true);
      expect(result.stats.total_recordings).toBe(3);
      expect(result.stats.avg_overall_score).toBe(75);
      expect(result.stats.recent_count).toBe(2);
      var sql = made.binding.calls[0].sql;
      expect(sql).toContain("datetime('now', '-7 days')");
      expect(sql).not.toMatch(/DATE_SUB|NOW\(\)/);
      expect(sql).toContain('COUNT(DISTINCT date(sr.created_at))');
      // userId 两处绑定：内联子查询 + 外层 WHERE
      expect(made.binding.calls[0].params).toEqual([7, 7]);
    });
  });
});

describe('/api/speaking/*（HTTP 契约，真实 authenticateToken）', function() {
  function sessionRoutes() {
    return [
      { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) }
    ];
  }

  it('POST /evaluate：201 直发 data；四级校验 400 文案逐字；题目不存在 404', async function() {
    var made = makeApp(sessionRoutes().concat(submitRoutes()));
    var init = await authedRequest('POST', '/api/speaking/evaluate',
      { promptId: 5, audioUrl: '/uploads/a.webm', duration: 30, transcript: 'The cat sat on the mat.' });
    var res = await made.app.request('/api/speaking/evaluate', init, made.env);

    expect(res.status).toBe(201);
    var data = await res.json();
    expect(data).toMatchObject({ message: '录音已提交', recordId: 101, status: 'evaluated', xpEarned: 15 });
    expect(data.localAnalysis.overallScore).toBe(100);

    var cases = [
      [{ audioUrl: '/u/a.webm', duration: 30 }, '请提供有效的口语题目 ID'],
      [{ promptId: 5, duration: 30 }, '请提供录音文件'],
      [{ promptId: 5, audioUrl: '/u/a.webm', duration: 4 }, '录音时长不能少于 5 秒'],
      [{ promptId: 5, audioUrl: '/u/a.webm', duration: 601 }, '录音时长不能超过 10 分钟']
    ];
    for (var i = 0; i < cases.length; i++) {
      var m = makeApp(sessionRoutes());
      var badInit = await authedRequest('POST', '/api/speaking/evaluate', cases[i][0]);
      var badRes = await m.app.request('/api/speaking/evaluate', badInit, m.env);
      expect(badRes.status).toBe(400);
      expect((await badRes.json()).error).toBe(cases[i][1]);
    }

    var nf = makeApp(sessionRoutes().concat([
      { match: /FROM speaking_prompts WHERE id = \? AND is_active/, result: ok.select([]) }
    ]));
    var nfInit = await authedRequest('POST', '/api/speaking/evaluate', { promptId: 999, audioUrl: '/u/a.webm', duration: 30 });
    var nfRes = await nf.app.request('/api/speaking/evaluate', nfInit, nf.env);
    expect(nfRes.status).toBe(404);
    expect(await nfRes.json()).toEqual({ error: '口语题目不存在' });
  });

  it('GET /prompts：{ success, prompts } 直发，参照文本不泄漏；GET /prompts/:id 400/404/200', async function() {
    var made = makeApp(sessionRoutes().concat([
      { match: /FROM speaking_prompts/, result: ok.select([{ id: 1, title: 'T', hints: '[]' }]) }
    ]));
    var init = await authedRequest('GET', '/api/speaking/prompts?category=daily&difficulty=easy');
    var res = await made.app.request('/api/speaking/prompts', init, made.env);
    expect(res.status).toBe(200);
    var data = await res.json();
    expect(data.success).toBe(true);
    expect(data.prompts.length).toBe(1);
    expect(JSON.stringify(data)).not.toContain('sample_answer_start');

    var bad = makeApp(sessionRoutes());
    var badInit = await authedRequest('GET', '/api/speaking/prompts/abc');
    var badRes = await bad.app.request('/api/speaking/prompts/abc', badInit, bad.env);
    expect(badRes.status).toBe(400);
    expect((await badRes.json()).error).toBe('无效的口语题目 ID');

    var nf = makeApp(sessionRoutes().concat([{ match: /FROM speaking_prompts/, result: ok.select([]) }]));
    var nfInit = await authedRequest('GET', '/api/speaking/prompts/999');
    var nfRes = await nf.app.request('/api/speaking/prompts/999', nfInit, nf.env);
    expect(nfRes.status).toBe(404);
    expect((await nfRes.json()).error).toBe('口语题目不存在');
  });

  it('POST /quick-score 与 /score-word：纯函数端点（零 DB 写）+ 400 文案', async function() {
    var made = makeApp(sessionRoutes());
    var init = await authedRequest('POST', '/api/speaking/quick-score',
      { expectedText: 'the cat sat', spokenText: 'the cat sat' });
    var res = await made.app.request('/api/speaking/quick-score', init, made.env);
    expect(res.status).toBe(200);
    var data = await res.json();
    expect(data.quickScore).toBe(100);
    expect(data.detailedAnalysis.overallScore).toBe(100);
    // 零 speaking 业务写（session last_active 异步刷新不算）
    expect(made.binding.calls.filter(function(x) { return /INSERT INTO speaking|UPDATE speaking|DELETE FROM speaking/.test(x.sql); }).length).toBe(0);

    var missing = makeApp(sessionRoutes());
    var missingInit = await authedRequest('POST', '/api/speaking/quick-score', { expectedText: 'x' });
    var missingRes = await missing.app.request('/api/speaking/quick-score', missingInit, missing.env);
    expect(missingRes.status).toBe(400);
    expect((await missingRes.json()).error).toBe('请提供期望文本和识别文本');

    var word = makeApp(sessionRoutes());
    var wordInit = await authedRequest('POST', '/api/speaking/score-word', { expectedWord: 'cat', spokenWord: 'cat' });
    var wordRes = await word.app.request('/api/speaking/score-word', wordInit, word.env);
    expect(await wordRes.json()).toEqual({ score: 100, match: true, exact: true });

    var wordBad = makeApp(sessionRoutes());
    var wordBadInit = await authedRequest('POST', '/api/speaking/score-word', { expectedWord: 'cat' });
    var wordBadRes = await wordBad.app.request('/api/speaking/score-word', wordBadInit, wordBad.env);
    expect(wordBadRes.status).toBe(400);
    expect((await wordBadRes.json()).error).toBe('请提供期望单词和发音单词');

    // 输入钳制：超长输入 400 拒绝（Levenshtein O(n²) 防计算放大）
    var huge = new Array(10001).join('a');
    var hugeEnv = makeApp(sessionRoutes());
    var hugeInit = await authedRequest('POST', '/api/speaking/score-word', { expectedWord: 'cat', spokenWord: huge });
    var hugeRes = await hugeEnv.app.request('/api/speaking/score-word', hugeInit, hugeEnv.env);
    expect(hugeRes.status).toBe(400);
    expect((await hugeRes.json()).error).toBe('单词长度不能超过 200 个字符');

    // 边界内 200 字符仍正常评分
    var edgeEnv = makeApp(sessionRoutes());
    var edgeInit = await authedRequest('POST', '/api/speaking/score-word', { expectedWord: 'cat', spokenWord: new Array(201).join('a') });
    var edgeRes = await edgeEnv.app.request('/api/speaking/score-word', edgeInit, edgeEnv.env);
    expect(edgeRes.status).toBe(200);
  });

  it('GET /history、GET /history/:id、GET /stats：契约形态', async function() {
    var made = makeApp(sessionRoutes().concat([
      { match: /SELECT COUNT\(\*\) AS total FROM speaking_recordings/, result: ok.select([{ total: 1 }]) },
      /* stats SQL 与 history 数据 SQL 同前缀（LEFT JOIN evaluations），recent_count
       * 为 stats 独有片段，须排在通配 LEFT JOIN 路由之前（mock 首个命中生效） */
      { match: /recent_count/, result: ok.select([{
        total_recordings: 1, avg_duration: 30, total_recording_time: 30, active_days: 1,
        avg_overall_score: 100, avg_pronunciation: 100, avg_fluency: 100,
        avg_grammar: null, avg_vocabulary: null, recent_count: 1
      }]) },
      { match: /FROM speaking_recordings sr LEFT JOIN speaking_evaluations/, result: ok.select([{ id: 101, status: 'evaluated', overall_score: 100 }]) },
      { match: /FROM speaking_recordings sr LEFT JOIN speaking_prompts/, result: ok.select([{
        id: 101, transcript: 'the cat', status: 'evaluated', reference_text: 'the cat sat on the mat'
      }]) }
    ]));

    var historyInit = await authedRequest('GET', '/api/speaking/history?page=1&limit=10&status=evaluated');
    var historyRes = await made.app.request('/api/speaking/history', historyInit, made.env);
    expect(historyRes.status).toBe(200);
    var history = await historyRes.json();
    expect(history.success).toBe(true);
    expect(history.recordings.length).toBe(1);
    expect(history.pagination).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });

    var detailInit = await authedRequest('GET', '/api/speaking/history/101');
    var detailRes = await made.app.request('/api/speaking/history/101', detailInit, made.env);
    expect(detailRes.status).toBe(200);
    var detail = await detailRes.json();
    expect(detail.localReAnalysis.overallScore).toBe(50);

    var badDetail = makeApp(sessionRoutes());
    var badDetailInit = await authedRequest('GET', '/api/speaking/history/abc');
    var badDetailRes = await badDetail.app.request('/api/speaking/history/abc', badDetailInit, badDetail.env);
    expect(badDetailRes.status).toBe(400);
    expect((await badDetailRes.json()).error).toBe('无效的记录 ID');

    var nfDetail = makeApp(sessionRoutes().concat([
      { match: /FROM speaking_recordings sr LEFT JOIN speaking_prompts/, result: ok.select([]) }
    ]));
    var nfDetailInit = await authedRequest('GET', '/api/speaking/history/404');
    var nfDetailRes = await nfDetail.app.request('/api/speaking/history/404', nfDetailInit, nfDetail.env);
    expect(nfDetailRes.status).toBe(404);
    expect((await nfDetailRes.json()).error).toBe('记录不存在或不属于当前用户');

    var statsInit = await authedRequest('GET', '/api/speaking/stats');
    var statsRes = await made.app.request('/api/speaking/stats', statsInit, made.env);
    expect(statsRes.status).toBe(200);
    // 旧路由 result.data || result × service {success, stats} → 原样 {success, stats}
    var stats = await statsRes.json();
    expect(stats.success).toBe(true);
    expect(stats.stats.total_recordings).toBe(1);
    expect(stats.stats.recent_count).toBe(1);
  });

  it('未带 token → 401', async function() {
    var made = makeApp([]);
    var res = await made.app.request('/api/speaking/prompts', { method: 'GET' }, made.env);
    expect(res.status).toBe(401);
  });
});

describe('Pronunciation（逐字节拷贝 + 1 处标注修复）', function() {
  it('scoreWord 非全等路径：ship/sheep → distance 2 / similarity 60（旧栈内层循环少一列恒返 undefined，冒烟必修）', function() {
    var Pronunciation = require('../src/utils/pronunciation');
    expect(Pronunciation.scoreWord('ship', 'sheep'))
      .toEqual({ score: 60, match: false, levenshteinDistance: 2, similarity: 60 });
    expect(Pronunciation.scoreWord('cat', 'cat')).toEqual({ score: 100, match: true, exact: true });
    expect(Pronunciation.scoreWord('', 'cat')).toEqual({ score: 0, match: false });
  });
});

describe('SQL 方言与迁移 schema 断言', function() {
  var migrationSql = fs.readFileSync(path.join(__dirname, '../migrations/0026_speaking_schema.sql'), 'utf8');
  /* 剥掉 -- 注释行（头注释含"AUTO_INCREMENT"等映射说明词，方言断言只看 DDL 本体） */
  var migrationDdl = migrationSql.split('\n').filter(function(l) { return l.trim().indexOf('--') !== 0; }).join('\n');

  it('迁移：AUTOINCREMENT 方言 + FK users CASCADE + CHECK/UNIQUE 约束', function() {
    expect(migrationDdl).toMatch(/id INTEGER PRIMARY KEY AUTOINCREMENT/);
    expect(migrationDdl).toMatch(/FOREIGN KEY \(user_id\) REFERENCES users\(id\) ON DELETE CASCADE/);
    expect(migrationDdl).toMatch(/CHECK \(status IN \('pending_evaluation', 'evaluated'\)\)/);
    expect(migrationDdl).toContain('CONSTRAINT uk_recording_eval UNIQUE (recording_id)');
    expect(migrationDdl).toMatch(/CHECK \(difficulty IN \('easy', 'medium', 'hard'\)\)/);
    expect(migrationDdl).toMatch(/CHECK \(prompt_type IN \('description', 'opinion', 'conversation', 'presentation'\)\)/);
    expect(migrationDdl).toMatch(/CHECK \(topic_category IN \('daily', 'business', 'travel', 'academic', 'social', 'visa'\)\)/);
    expect(migrationDdl).not.toMatch(/AUTO_INCREMENT|ENGINE=|CHARSET|ENUM\(|ON DUPLICATE/i);
  });

  it('迁移：6 类场景 × 5 条 = 30 条种子矩阵', function() {
    var seeds = migrationDdl.match(/INSERT INTO speaking_prompts/g) || [];
    expect(seeds.length).toBe(1); // 单条多 VALUES 语句
    var rows = (migrationDdl.match(/\n  \('/g) || []).length;
    expect(rows).toBe(30);
    ['daily', 'business', 'travel', 'academic', 'social', 'visa'].forEach(function(cat) {
      expect(migrationDdl).toContain("'" + cat + "'");
    });
  });

  it('服务层 SQL 无 MySQL 方言残留', async function() {
    var made = makeEnv(submitRoutes().concat([
      { match: /recent_count/, result: ok.select([{
        total_recordings: 0, avg_duration: null, total_recording_time: null, active_days: 0,
        avg_overall_score: null, avg_pronunciation: null, avg_fluency: null,
        avg_grammar: null, avg_vocabulary: null, recent_count: 0
      }]) }
    ]));
    await SpeakingService.submitRecording(made.db, 7, { promptId: 5, audioUrl: '/u/a.webm', duration: 30, transcript: 'The cat sat on the mat.' });
    await SpeakingService.getUserStats(made.db, 7);
    var allSql = made.binding.batchCalls.concat(made.binding.calls).map(function(x) { return x.sql; }).join('\n');
    expect(allSql).not.toMatch(/NOW\(\)|DATE_SUB|ON DUPLICATE KEY|RAND\(\)|CURDATE|GREATEST/);
    // 北京日界后每日判定走绑定 cutoff；datetime('now') 仍在插入语句中
    expect(allSql).toContain("datetime('now')");
    expect(allSql).toContain("created_at >= ?");
    expect(allSql).toContain("datetime('now')");
  });
});
