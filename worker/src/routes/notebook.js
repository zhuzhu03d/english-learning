'use strict';

/* Notebook Routes — 错题本（自 server/routes/notebook.js 移植，泳道④ Wave 1）
 * 对齐说明：
 *   - 响应键名/错误文案/状态码逐字对齐旧栈（含 review 对不存在 id 也返回成功的旧语义）
 *   - NOW() → datetime('now')
 *   - 差异（防御性钳制，任务规程要求）：旧栈 GET / 对 page/limit 不钳制，负数 offset
 *     在 MySQL 下报错 500、SQLite 下按 0 处理；本移植对 page<1 归 1、limit 钳到
 *     1..100（默认 20），正常请求行为不变
 *   - 限流未移植：Workers Rate Limiting 由 Block 12 统一挂载
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');

var router = new Hono();

// POST /api/notebook/auto-collect - Auto-collect wrong answers
router.post('/auto-collect', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var items = await c.req.json().catch(function() { return null; });
  if (!Array.isArray(items) || items.length === 0) {
    return c.json({ error: '请提供错题数据' }, 400);
  }

  // 审计 P3a：原代码每条错词 1 SELECT + 1 INSERT（2N 查询）。改为批量查询已存在 + 批量 INSERT 差集。
  var inserted = 0;
  // 一次性查出该用户已有的所有错词记录的 word+question 组合
  var [existing] = await db.execute(
    'SELECT word, question FROM wrong_answer_notes WHERE user_id = ?',
    [userId]
  );
  var existingSet = new Set();
  for (var e = 0; e < existing.length; e++) {
    existingSet.add((existing[e].word || '') + '\u0000' + (existing[e].question || ''));
  }
  // 只 INSERT 不存在的
  var toInsert = [];
  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var key = (item.word || '') + '\u0000' + (item.question || '');
    if (existingSet.has(key)) continue;
    existingSet.add(key); // 防止 items 内自身重复
    toInsert.push(item);
  }
  // 批量 INSERT（每条仍单条语句，但无 SELECT 往返；若需进一步优化可用多行 VALUES）
  for (var j = 0; j < toInsert.length; j++) {
    var it = toInsert[j];
    await db.execute(
      `INSERT INTO wrong_answer_notes (user_id, type, word, question, topic, level, user_answer, correct_answer)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, it.type || null, it.word || null, it.question || null,
        it.topic || null, it.level || null, it.userAnswer || null, it.correctAnswer || null]
    );
    inserted++;
  }

  return c.json({ message: '已收集 ' + inserted + ' 条错题记录', collected: inserted });
});

// GET /api/notebook - Paginated list with filters
router.get('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var page = parseInt(c.req.query('page')) || 1;
  var limit = parseInt(c.req.query('limit')) || 20;
  if (page < 1) page = 1;
  if (limit < 1 || limit > 100) limit = 20;
  var offset = (page - 1) * limit;
  var typeFilter = c.req.query('type') || null;
  var masteredFilter = c.req.query('mastered');

  var whereClause = 'WHERE user_id = ?';
  var params = [userId];

  if (typeFilter) {
    whereClause += ' AND type = ?';
    params.push(typeFilter);
  }
  if (masteredFilter !== undefined && masteredFilter !== null && masteredFilter !== '') {
    whereClause += ' AND mastered = ?';
    params.push(masteredFilter === 'true' || masteredFilter === '1' ? 1 : 0);
  }

  var [notes] = await db.execute(
    'SELECT * FROM wrong_answer_notes ' + whereClause + ' ORDER BY first_wrong_at DESC LIMIT ? OFFSET ?',
    // LIMIT/OFFSET 钳制后数字绑定（D1 原生支持；旧栈 mysql2 须字符串绑定的
    // ER_WRONG_ARGUMENTS 缺陷类不复存在）
    params.concat([limit, offset])
  );
  var [count] = await db.execute(
    'SELECT COUNT(*) as total FROM wrong_answer_notes ' + whereClause,
    params
  );

  return c.json({
    notes: notes.map(function(n) {
      return {
        id: n.id,
        type: n.type,
        word: n.word,
        question: n.question,
        topic: n.topic,
        level: n.level,
        userAnswer: n.user_answer,
        correctAnswer: n.correct_answer,
        reviewCount: n.review_count,
        mastered: !!n.mastered,
        firstWrongAt: n.first_wrong_at,
        lastReviewAt: n.last_review_at
      };
    }),
    total: count[0].total,
    page: page
  });
});

// POST /api/notebook/:id/review - Mark as reviewed
router.post('/:id/review', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var noteId = parseInt(c.req.param('id'));
  await db.execute(
    "UPDATE wrong_answer_notes SET review_count = review_count + 1, last_review_at = datetime('now') WHERE id = ? AND user_id = ?",
    [noteId, userId]
  );
  return c.json({ message: '已标记为复习' });
});

// POST /api/notebook/:id/master - Mark as mastered
router.post('/:id/master', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var noteId = parseInt(c.req.param('id'));
  var [result] = await db.execute(
    "UPDATE wrong_answer_notes SET mastered = 1, last_review_at = datetime('now') WHERE id = ? AND user_id = ?",
    [noteId, userId]
  );
  if (result.affectedRows === 0) {
    return c.json({ error: '记录不存在' }, 404);
  }
  return c.json({ message: '已标记为已掌握' });
});

// DELETE /api/notebook/:id - Delete record
router.delete('/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var noteId = parseInt(c.req.param('id'));
  var [result] = await db.execute(
    'DELETE FROM wrong_answer_notes WHERE id = ? AND user_id = ?',
    [noteId, userId]
  );
  if (result.affectedRows === 0) {
    return c.json({ error: '记录不存在' }, 404);
  }
  return c.json({ message: '记录已删除' });
});

// GET /api/notebook/stats - Notebook statistics
router.get('/stats', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var [total] = await db.execute(
    'SELECT COUNT(*) as total, SUM(CASE WHEN mastered=1 THEN 1 ELSE 0 END) as mastered, SUM(CASE WHEN mastered=0 THEN 1 ELSE 0 END) as pending FROM wrong_answer_notes WHERE user_id = ?',
    [userId]
  );
  var [byType] = await db.execute(
    'SELECT type, COUNT(*) as count FROM wrong_answer_notes WHERE user_id = ? GROUP BY type ORDER BY count DESC',
    [userId]
  );

  return c.json({
    totalNotes: total[0].total || 0,
    masteredCount: total[0].mastered || 0,
    pendingCount: total[0].pending || 0,
    byType: byType
  });
});

module.exports = router;
