'use strict';

/* ===== /api/listening 路由 — 自 server/routes/listening.js 移植（Hono）=====
 * 响应键名/错误文案/状态码与旧栈逐字对齐；SQL 全在 service（listening.service.js）。
 * 差异：express req.query/req.params/req.body → Hono c.req.*；req.userId → c.get('userId')；
 * apiLimiter 暂缺（Workers Rate Limiting 为 Block 12 TODO，与 auth/state 路由同口径）。
 */

var { Hono } = require('hono');
var ListeningService = require('../services/listening.service');
var { authenticateToken } = require('../middleware/auth');

var router = new Hono();

// GET /dialogues - 对话列表（支持筛选）
router.get('/dialogues', authenticateToken, async function(c) {
  var db = c.get('db');
  var q = c.req.query.bind(c.req);
  var page = parseInt(q('page')) || 1;
  var limit = parseInt(q('limit')) || 10;
  var level = q('level') || '';
  var category = q('category') || '';
  var difficulty = q('difficulty') ? parseInt(q('difficulty')) : null;
  var sortBy = q('sortBy') || 'created_at';
  var sortOrder = q('sortOrder') === 'asc' ? 'ASC' : 'DESC';

  if (page < 1) page = 1;
  if (limit < 1 || limit > 30) limit = 10;

  var result = await ListeningService.listDialogues(db, c.get('userId'), {
    page: page,
    limit: limit,
    level: level,
    category: category,
    difficulty: difficulty,
    sortBy: sortBy,
    sortOrder: sortOrder
  });

  return c.json(result);
});

// GET /dialogues/:id - Dialogue detail with questions（correct_index 不下发，service 剥离）
router.get('/dialogues/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var dialogueId = parseInt(c.req.param('id'));
  if (!dialogueId || isNaN(dialogueId)) {
    return c.json({ error: '无效的听力对话 ID' }, 400);
  }

  var result = await ListeningService.getDialogueDetail(db, c.get('userId'), dialogueId);
  if (!result.success) {
    return c.json({ error: result.message }, 404);
  }

  return c.json(result.data);
});

// GET /scripts - 听力脚本列表
router.get('/scripts', authenticateToken, async function(c) {
  var db = c.get('db');
  var q = c.req.query.bind(c.req);
  var page = parseInt(q('page')) || 1;
  var limit = parseInt(q('limit')) || 10;
  var level = q('level') || '';
  var category = q('category') || '';

  if (page < 1) page = 1;
  if (limit < 1 || limit > 30) limit = 10;

  var result = await ListeningService.listScripts(db, c.get('userId'), {
    page: page,
    limit: limit,
    level: level,
    category: category
  });

  return c.json(result);
});

// GET /scripts/:id - 脚本详情（含段落与题目）
router.get('/scripts/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var scriptId = parseInt(c.req.param('id'));
  if (!scriptId || isNaN(scriptId)) {
    return c.json({ error: '无效的听力脚本 ID' }, 400);
  }

  var result = await ListeningService.getScriptDetail(db, c.get('userId'), scriptId);
  if (!result.success) {
    return c.json({ error: result.message }, 404);
  }

  return c.json(result.data);
});

// POST /submit - 提交听力理解答案
router.post('/submit', authenticateToken, async function(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });
  var itemType = body.itemType; // 'dialogue' or 'script'
  var itemId = parseInt(body.itemId);
  var answers = body.answers;
  var timeSpent = parseInt(body.timeSpent) || 0;

  if (!itemType || ['dialogue', 'script'].indexOf(itemType) === -1) {
    return c.json({ error: 'itemType 必须为 dialogue 或 script' }, 400);
  }
  if (!itemId || isNaN(itemId)) {
    return c.json({ error: '无效的项目 ID' }, 400);
  }
  if (!Array.isArray(answers) || answers.length === 0) {
    return c.json({ error: '请提供答案' }, 400);
  }
  // 硬上限（对齐 games/grammar 口径）：拒超长数组，防构造巨型 body 拖垮判分循环
  if (answers.length > 50) {
    return c.json({ error: '答案数量超过上限（50 条）' }, 400);
  }

  var result = await ListeningService.submitAnswers(db, c.get('userId'), itemType, itemId, answers, timeSpent);

  if (!result.success) {
    return c.json({ error: result.message }, result.notFound ? 404 : 400);
  }

  return c.json(result.data, 201);
});

// POST /dictation - 提交听写结果（逐词比对）
router.post('/dictation', authenticateToken, async function(c) {
  var db = c.get('db');
  var body = await c.req.json().catch(function() { return {}; });
  var scriptId = parseInt(body.scriptId);
  var paragraphIndex = parseInt(body.paragraphIndex);
  var userText = (body.userText || '').trim();
  var timeSpent = parseInt(body.timeSpent) || 0;

  if (!scriptId || isNaN(scriptId)) {
    return c.json({ error: '无效的脚本 ID' }, 400);
  }
  if (isNaN(paragraphIndex) || paragraphIndex < 0) {
    return c.json({ error: '无效的段落索引' }, 400);
  }
  if (!userText || userText.length < 3) {
    return c.json({ error: '听写内容不能少于 3 个字符' }, 400);
  }

  // 比对/落库/XP 全部在 service（_compareTranscripts 统一口径，XpService 统一发 XP）
  var result = await ListeningService.submitDictation(db, c.get('userId'), scriptId, paragraphIndex, userText, timeSpent);

  if (!result.success) {
    return c.json({ error: result.message }, result.notFound ? 404 : 400);
  }

  return c.json(result.data, 201);
});

// GET /stats - Listening statistics dashboard（SQL 全在 service，UNION ALL 两分支均完整）
router.get('/stats', authenticateToken, async function(c) {
  var db = c.get('db');
  var result = await ListeningService.getUserStats(db, c.get('userId'));
  return c.json(result.data);
});

// GET /history - Listening practice history（双族 UNION ALL + 内联分页，实现体在 service）
router.get('/history', authenticateToken, async function(c) {
  var db = c.get('db');
  var q = c.req.query.bind(c.req);
  var page = parseInt(q('page')) || 1;
  var limit = parseInt(q('limit')) || 15;
  var type = q('type') || ''; // dialogue, script

  if (page < 1) page = 1;
  if (limit < 1 || limit > 50) limit = 15;

  var result = await ListeningService.getHistory(db, c.get('userId'), { page: page, limit: limit, type: type });
  return c.json(result);
});

module.exports = router;
