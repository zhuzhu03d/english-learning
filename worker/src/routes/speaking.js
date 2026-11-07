'use strict';

/* ===== /api/speaking 路由 — 自 server/routes/speaking.js 移植（Hono，首次上线）=====
 * 响应键名/错误文案/状态码与旧路由逐字对齐；SQL 全在 service（speaking.service.js）。
 * 契约背景：前端口语模块（js/modules/speaking/* + speaking-scenario-ui.js）纯离线
 * （Web Speech API + localStorage，零 /api/speaking 调用），故契约以旧路由端点为准。
 * 旧 routes 内联 SQL 引用的 speaking_history 表不存在（service 模型里是
 * speaking_recordings）——/history/:id 由 service.getRecordingDetail 按 service
 * 模型重写，端点路径与响应形态保持旧貌。
 * 差异：express req.query/req.params/req.body → Hono c.req.*；req.userId →
 * c.get('userId')；apiLimiter 暂缺（Workers Rate Limiting 为 Block 12 TODO，
 * 与其余已移植路由同口径）。
 */

var { Hono } = require('hono');
var SpeakingService = require('../services/speaking.service');
var Pronunciation = require('../utils/pronunciation');
var { authenticateToken } = require('../middleware/auth');

var router = new Hono();

// GET /prompts - 口语题目列表（按分类/等级/类型）
router.get('/prompts', authenticateToken, async function(c) {
  var db = c.get('db');
  var q = c.req.query.bind(c.req);
  var category = q('category') || '';
  var level = q('level') || '';
  // 旧 routes 对 difficulty 做 parseInt（传入 service 后必被 easy/medium/hard
  // 白名单拒掉，过滤永远失效）——本版原样传字符串，service 白名单真正生效
  var difficulty = q('difficulty') || '';
  var type = q('type') || ''; // description, opinion, conversation, presentation

  var result = await SpeakingService.listPrompts(db, {
    category: category,
    level: level,
    difficulty: difficulty,
    type: type
  });

  return c.json(result);
});

// GET /prompts/:id - Prompt detail（评分参照 sample_answer_start 不下发）
router.get('/prompts/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var promptId = parseInt(c.req.param('id'));
  if (!promptId || isNaN(promptId)) {
    return c.json({ error: '无效的口语题目 ID' }, 400);
  }

  var result = await SpeakingService.getPromptDetail(db, promptId);
  if (!result.success) {
    return c.json({ error: result.message }, 404);
  }

  return c.json(result.data);
});

// POST /evaluate - Submit recording for evaluation（本地评估降级，见 service）
router.post('/evaluate', authenticateToken, async function(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });
  var promptId = parseInt(body.promptId);
  var audioUrl = (body.audioUrl || '').trim();
  var duration = parseInt(body.duration) || 0; // 单位为秒
  var transcript = (body.transcript || '').trim(); // 可选的 ASR 识别文本

  if (!promptId || isNaN(promptId)) {
    return c.json({ error: '请提供有效的口语题目 ID' }, 400);
  }
  if (!audioUrl) {
    return c.json({ error: '请提供录音文件' }, 400);
  }
  if (duration < 5) {
    return c.json({ error: '录音时长不能少于 5 秒' }, 400);
  }
  if (duration > 600) {
    return c.json({ error: '录音时长不能超过 10 分钟' }, 400);
  }

  var result = await SpeakingService.submitRecording(db, c.get('userId'), {
    promptId: promptId,
    audioUrl: audioUrl,
    duration: duration,
    transcript: transcript
  });

  if (!result.success) {
    return c.json({ error: result.message }, result.notFound ? 404 : 400);
  }

  return c.json(result.data, 201);
});

// POST /quick-score - 快速本地发音评分（不保存录音）
router.post('/quick-score', authenticateToken, async function(c) {
  var body = await c.req.json().catch(function() { return {}; });
  var expectedText = (body.expectedText || '').trim();
  var spokenText = (body.spokenText || '').trim();

  if (!expectedText || !spokenText) {
    return c.json({ error: '请提供期望文本和识别文本' }, 400);
  }

  var score = Pronunciation.quickScore(expectedText, spokenText);
  var detailedAnalysis = Pronunciation.analyze(expectedText, spokenText);

  return c.json({
    quickScore: score,
    detailedAnalysis: detailedAnalysis
  });
});

// POST /score-word - 单个单词发音评分
router.post('/score-word', authenticateToken, async function(c) {
  var body = await c.req.json().catch(function() { return {}; });
  var expectedWord = (body.expectedWord || '').trim();
  var spokenWord = (body.spokenWord || '').trim();

  if (!expectedWord || !spokenWord) {
    return c.json({ error: '请提供期望单词和发音单词' }, 400);
  }
  // 输入钳制：Levenshtein 为 O(n²)，超长输入直接 400 拒绝，
  // 防构造巨型字符串放大计算（单词语义 200 字符已远超所需）
  if (expectedWord.length > 200 || spokenWord.length > 200) {
    return c.json({ error: '单词长度不能超过 200 个字符' }, 400);
  }

  var result = Pronunciation.scoreWord(expectedWord, spokenWord);
  return c.json(result);
});

// GET /history - 口语练习历史
router.get('/history', authenticateToken, async function(c) {
  var db = c.get('db');
  var q = c.req.query.bind(c.req);
  var page = parseInt(q('page')) || 1;
  var limit = parseInt(q('limit')) || 10;
  var status = q('status') || '';
  var promptId = q('promptId') ? parseInt(q('promptId')) : null;

  if (page < 1) page = 1;
  if (limit < 1 || limit > 30) limit = 10;

  var result = await SpeakingService.getHistory(db, c.get('userId'), {
    page: page,
    limit: limit,
    status: status,
    promptId: promptId
  });

  return c.json(result);
});

// GET /stats - Speaking statistics dashboard（SQL 全在 service）
router.get('/stats', authenticateToken, async function(c) {
  var db = c.get('db');
  var result = await SpeakingService.getUserStats(db, c.get('userId'));
  return c.json(result.data || result);
});

// GET /history/:id - 单条录音详情（含完整反馈）
router.get('/history/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var recordId = parseInt(c.req.param('id'));
  if (!recordId || isNaN(recordId)) {
    return c.json({ error: '无效的记录 ID' }, 400);
  }

  var result = await SpeakingService.getRecordingDetail(db, c.get('userId'), recordId);
  if (!result.success) {
    return c.json({ error: result.message }, 404);
  }

  return c.json(result.data);
});

module.exports = router;
