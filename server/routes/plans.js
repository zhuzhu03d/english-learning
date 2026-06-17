var express = require('express');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');

var router = express.Router();

// POST /api/plans - Create plan
router.post('/', authenticateToken, async function(req, res, next) {
  try {
    var name = (req.body.name || '').trim();
    var planType = req.body.planType || req.body.plan_type;
    var targetMetric = req.body.targetMetric || req.body.target_metric;
    var targetValue = parseInt(req.body.targetValue) || parseInt(req.body.target_value);
    var startDate = req.body.startDate || req.body.start_date;
    var endDate = req.body.endDate || req.body.end_date;

    if (!name || name.length > 100) return res.status(400).json({ error: '请输入计划名称(最多100字符)' });
    if (!planType) return res.status(400).json({ error: '请选择计划类型' });
    if (!targetMetric) return res.status(400).json({ error: '请选择目标指标' });
    if (!targetValue || targetValue < 1) return res.status(400).json({ error: '请设置有效目标值' });
    if (!startDate || !endDate) return res.status(400).json({ error: '请设置开始和结束日期' });

    var [result] = await pool.execute(
      `INSERT INTO study_plans (user_id, name, plan_type, target_metric, target_value, start_date, end_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.userId, name, planType, targetMetric, targetValue, startDate, endDate]
    );

    res.json({ id: result.insertId, message: '学习计划创建成功' });
  } catch (err) { next(err); }
});

// GET /api/plans - List user's plans
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var statusFilter = req.query.status;
    var query = 'SELECT * FROM study_plans WHERE user_id = ?';
    var params = [req.userId];
    if (statusFilter) {
      query += ' AND status = ?';
      params.push(statusFilter);
    }
    query += ' ORDER BY created_at DESC';

    var [plans] = await pool.execute(query, params);
    res.json({
      plans: plans.map(function(p) {
        return {
          id: p.id,
          name: p.name,
          planType: p.plan_type,
          targetMetric: p.target_metric,
          targetValue: p.target_value,
          currentValue: p.current_value,
          startDate: p.start_date,
          endDate: p.end_date,
          status: p.status,
          createdAt: p.created_at
        };
      })
    });
  } catch (err) { next(err); }
});

// GET /api/plans/templates - Predefined templates
router.get('/templates', function(req, res) {
  res.json({
    templates: [
      { name: '每日30分钟', planType: 'daily', targetMetric: 'minutes', targetValue: 30, durationDays: 21 },
      { name: '每周100道题', planType: 'weekly', targetMetric: 'questions', targetValue: 100, durationDays: 28 },
      { name: '月度500XP', planType: 'monthly', targetMetric: 'xp', targetValue: 500, durationDays: 30 },
      { name: '单词达人', planType: 'daily', targetMetric: 'words', targetValue: 20, durationDays: 14 },
      { name: '语法进阶', planType: 'weekly', targetMetric: 'grammar_correct', targetValue: 50, durationDays: 21 },
      { name: '连续打卡7天', planType: 'streak', targetMetric: 'days', targetValue: 7, durationDays: 7 },
      { name: '挑战1000XP', planType: 'monthly', targetMetric: 'xp', targetValue: 1000, durationDays: 60 },
      { name: '每日10个新词', planType: 'daily', targetMetric: 'new_words', targetValue: 10, durationDays: 30 }
    ]
  });
});

// GET /api/plans/:id - Plan detail with daily progress
router.get('/:id', authenticateToken, async function(req, res, next) {
  try {
    var planId = parseInt(req.params.id);
    var [plans] = await pool.execute(
      'SELECT * FROM study_plans WHERE id = ? AND user_id = ?',
      [planId, req.userId]
    );
    if (plans.length === 0) {
      return res.status(404).json({ error: '计划不存在' });
    }

    var p = plans[0];
    var [progress] = await pool.execute(
      'SELECT date, completed, progress FROM plan_daily_progress WHERE plan_id = ? ORDER BY date ASC',
      [planId]
    );

    res.json({
      id: p.id,
      name: p.name,
      planType: p.plan_type,
      targetMetric: p.target_metric,
      targetValue: p.target_value,
      currentValue: p.current_value,
      startDate: p.start_date,
      endDate: p.end_date,
      status: p.status,
      createdAt: p.created_at,
      progress: progress.map(function(pr) {
        return {
          date: pr.date,
          completed: !!pr.completed,
          progress: pr.progress
        };
      })
    });
  } catch (err) { next(err); }
});

// POST /api/plans/:id/progress - Record daily progress
router.post('/:id/progress', authenticateToken, async function(req, res, next) {
  try {
    var planId = parseInt(req.params.id);
    var progressVal = parseInt(req.body.progress) || 0;
    var completed = req.body.completed ? 1 : 0;
    var date = req.body.date || new Date().toISOString().split('T')[0];

    // Verify plan belongs to user and is active
    var [plans] = await pool.execute(
      'SELECT * FROM study_plans WHERE id = ? AND user_id = ? AND status = ?',
      [planId, req.userId, 'active']
    );
    if (plans.length === 0) {
      return res.status(404).json({ error: '计划不存在或已结束' });
    }

    // Upsert daily progress
    await pool.execute(
      `INSERT INTO plan_daily_progress (plan_id, user_id, date, completed, progress)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE completed=VALUES(completed), progress=VALUES(progress)`,
      [planId, req.userId, date, completed, progressVal]
    );

    // Update current_value on the plan (sum of all progress)
    var [sumResult] = await pool.execute(
      'SELECT COALESCE(SUM(progress), 0) as total_progress FROM plan_daily_progress WHERE plan_id = ?',
      [planId]
    );
    var totalProgress = sumResult[0].total_progress;

    // Check if target reached
    var newStatus = 'active';
    if (totalProgress >= plans[0].target_value) {
      newStatus = 'completed';
    } else if (new Date() > new Date(plans[0].end_date)) {
      newStatus = 'abandoned';
    }

    await pool.execute(
      'UPDATE study_plans SET current_value = ?, status = ? WHERE id = ?',
      [totalProgress, newStatus, planId]
    );

    res.json({ message: '进度记录成功', currentTotal: totalProgress, status: newStatus });
  } catch (err) { next(err); }
});

// DELETE /api/plans/:id - Abandon plan
router.delete('/:id', authenticateToken, async function(req, res, next) {
  try {
    var planId = parseInt(req.params.id);
    var [result] = await pool.execute(
      "UPDATE study_plans SET status = 'abandoned' WHERE id = ? AND user_id = ?",
      [planId, req.userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '计划不存在' });
    }
    res.json({ message: '计划已放弃' });
  } catch (err) { next(err); }
});

module.exports = router;
