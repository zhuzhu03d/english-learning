var express = require('express');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');

var router = express.Router();

// POST /api/notebook/auto-collect - Auto-collect wrong answers
router.post('/auto-collect', authenticateToken, async function(req, res, next) {
  try {
    var items = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: '请提供错题数据' });
    }

    // 审计 P3a：原代码每条错词 1 SELECT + 1 INSERT（2N 查询）。改为批量查询已存在 + 批量 INSERT 差集。
    var inserted = 0;
    // 一次性查出该用户已有的所有错词记录的 word+question 组合
    var [existing] = await pool.query(
      'SELECT word, question FROM wrong_answer_notes WHERE user_id = ?',
      [req.userId]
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
      await pool.execute(
        `INSERT INTO wrong_answer_notes (user_id, type, word, question, topic, level, user_answer, correct_answer)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.userId, it.type || null, it.word || null, it.question || null,
          it.topic || null, it.level || null, it.userAnswer || null, it.correctAnswer || null]
      );
      inserted++;
    }

    res.json({ message: '已收集 ' + inserted + ' 条错题记录', collected: inserted });
  } catch (err) { next(err); }
});

// GET /api/notebook - Paginated list with filters
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 20;
    var offset = (page - 1) * limit;
    var typeFilter = req.query.type || null;
    var masteredFilter = req.query.mastered;

    var whereClause = 'WHERE user_id = ?';
    var params = [req.userId];

    if (typeFilter) {
      whereClause += ' AND type = ?';
      params.push(typeFilter);
    }
    if (masteredFilter !== undefined && masteredFilter !== null && masteredFilter !== '') {
      whereClause += ' AND mastered = ?';
      params.push(masteredFilter === 'true' || masteredFilter === '1' ? 1 : 0);
    }

    var [notes] = await pool.execute(
      'SELECT * FROM wrong_answer_notes ' + whereClause + ' ORDER BY first_wrong_at DESC LIMIT ? OFFSET ?',
      // LIMIT/OFFSET 必须字符串绑定，mysql2 预编译协议数字参数会报 ER_WRONG_ARGUMENTS
      params.concat([String(limit), String(offset)])
    );
    var [count] = await pool.execute(
      'SELECT COUNT(*) as total FROM wrong_answer_notes ' + whereClause,
      params
    );

    res.json({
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
  } catch (err) { next(err); }
});

// POST /api/notebook/:id/review - Mark as reviewed
router.post('/:id/review', authenticateToken, async function(req, res, next) {
  try {
    var noteId = parseInt(req.params.id);
    await pool.execute(
      'UPDATE wrong_answer_notes SET review_count = review_count + 1, last_review_at = NOW() WHERE id = ? AND user_id = ?',
      [noteId, req.userId]
    );
    res.json({ message: '已标记为复习' });
  } catch (err) { next(err); }
});

// POST /api/notebook/:id/master - Mark as mastered
router.post('/:id/master', authenticateToken, async function(req, res, next) {
  try {
    var noteId = parseInt(req.params.id);
    var [result] = await pool.execute(
      'UPDATE wrong_answer_notes SET mastered = 1, last_review_at = NOW() WHERE id = ? AND user_id = ?',
      [noteId, req.userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '记录不存在' });
    }
    res.json({ message: '已标记为已掌握' });
  } catch (err) { next(err); }
});

// DELETE /api/notebook/:id - Delete record
router.delete('/:id', authenticateToken, async function(req, res, next) {
  try {
    var noteId = parseInt(req.params.id);
    var [result] = await pool.execute(
      'DELETE FROM wrong_answer_notes WHERE id = ? AND user_id = ?',
      [noteId, req.userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '记录不存在' });
    }
    res.json({ message: '记录已删除' });
  } catch (err) { next(err); }
});

// GET /api/notebook/stats - Notebook statistics
router.get('/stats', authenticateToken, async function(req, res, next) {
  try {
    var [total] = await pool.execute(
      'SELECT COUNT(*) as total, SUM(CASE WHEN mastered=1 THEN 1 ELSE 0 END) as mastered, SUM(CASE WHEN mastered=0 THEN 1 ELSE 0 END) as pending FROM wrong_answer_notes WHERE user_id = ?',
      [req.userId]
    );
    var [byType] = await pool.execute(
      'SELECT type, COUNT(*) as count FROM wrong_answer_notes WHERE user_id = ? GROUP BY type ORDER BY count DESC',
      [req.userId]
    );

    res.json({
      totalNotes: total[0].total || 0,
      masteredCount: total[0].mastered || 0,
      pendingCount: total[0].pending || 0,
      byType: byType
    });
  } catch (err) { next(err); }
});

module.exports = router;
