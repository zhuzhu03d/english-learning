'use strict';

/* ===== /api/plans 路由 =====
 * 自 server/routes/plans.js 移植（Wave2-泳道⑤）。表见 migrations/0022。
 * 对齐说明：
 *   - 响应键名/错误文案/状态码逐字对齐旧栈；前端契约（api.js）：createPlan/
 *     getPlans/getPlanTemplates/getPlanDetail/recordPlanProgress/abandonPlan
 *   - ON DUPLICATE KEY UPDATE col=VALUES(col) → ON CONFLICT(plan_id, date) DO UPDATE
 *     SET col=excluded.col（uk_plan_date 唯一键）
 *   - 旧栈 updated_at 依赖 MySQL ON UPDATE CURRENT_TIMESTAMP；SQLite 无此语义，
 *     两处 UPDATE study_plans 显式 SET updated_at = datetime('now')（行为对齐）
 *   - SUM() 聚合统一 Number() 强转（旧栈 mysql2 字符串拼接教训；D1 原生数字，双保险）
 *   - /templates 保持无鉴权静态端点（同旧栈）
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');

var router = new Hono();

// POST /api/plans - Create plan
router.post('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var body = (await c.req.json().catch(function() { return null; })) || {};

  var name = (body.name || '').trim();
  var planType = body.planType || body.plan_type;
  var targetMetric = body.targetMetric || body.target_metric;
  var targetValue = parseInt(body.targetValue) || parseInt(body.target_value);
  var startDate = body.startDate || body.start_date;
  var endDate = body.endDate || body.end_date;

  if (!name || name.length > 100) return c.json({ error: '请输入计划名称(最多100字符)' }, 400);
  if (!planType) return c.json({ error: '请选择计划类型' }, 400);
  if (!targetMetric) return c.json({ error: '请选择目标指标' }, 400);
  if (!targetValue || targetValue < 1) return c.json({ error: '请设置有效目标值' }, 400);
  if (!startDate || !endDate) return c.json({ error: '请设置开始和结束日期' }, 400);

  var result = await db.execute(
    'INSERT INTO study_plans (user_id, name, plan_type, target_metric, target_value, start_date, end_date) ' +
    'VALUES (?, ?, ?, ?, ?, ?, ?)',
    [userId, name, planType, targetMetric, targetValue, startDate, endDate]
  );

  return c.json({ id: result[0].insertId, message: '学习计划创建成功' });
});

// GET /api/plans - List user's plans
router.get('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var statusFilter = c.req.query('status');
  var query = 'SELECT * FROM study_plans WHERE user_id = ?';
  var params = [userId];
  if (statusFilter) {
    query += ' AND status = ?';
    params.push(statusFilter);
  }
  query += ' ORDER BY created_at DESC';

  var plans = (await db.execute(query, params))[0];
  return c.json({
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
});

// GET /api/plans/templates - Predefined templates
router.get('/templates', function(c) {
  return c.json({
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
router.get('/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var planId = parseInt(c.req.param('id'));

  var plans = (await db.execute(
    'SELECT * FROM study_plans WHERE id = ? AND user_id = ?',
    [planId, userId]
  ))[0];
  if (plans.length === 0) {
    return c.json({ error: '计划不存在' }, 404);
  }

  var p = plans[0];
  var progress = (await db.execute(
    'SELECT date, completed, progress FROM plan_daily_progress WHERE plan_id = ? ORDER BY date ASC',
    [planId]
  ))[0];

  return c.json({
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
});

// POST /api/plans/:id/progress - Record daily progress
router.post('/:id/progress', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var planId = parseInt(c.req.param('id'));
  var body = (await c.req.json().catch(function() { return null; })) || {};
  var progressVal = parseInt(body.progress) || 0;
  var completed = body.completed ? 1 : 0;
  var date = body.date || new Date().toISOString().split('T')[0];

  // Verify plan belongs to user and is active
  var plans = (await db.execute(
    'SELECT * FROM study_plans WHERE id = ? AND user_id = ? AND status = ?',
    [planId, userId, 'active']
  ))[0];
  if (plans.length === 0) {
    return c.json({ error: '计划不存在或已结束' }, 404);
  }

  // Upsert daily progress（uk_plan_date 冲突即当日重复记录）
  await db.execute(
    'INSERT INTO plan_daily_progress (plan_id, user_id, date, completed, progress) ' +
    'VALUES (?, ?, ?, ?, ?) ' +
    'ON CONFLICT(plan_id, date) DO UPDATE SET completed=excluded.completed, progress=excluded.progress',
    [planId, userId, date, completed, progressVal]
  );

  // Update current_value on the plan (sum of all progress)
  var sumResult = (await db.execute(
    'SELECT COALESCE(SUM(progress), 0) as total_progress FROM plan_daily_progress WHERE plan_id = ?',
    [planId]
  ))[0];
  var totalProgress = Number(sumResult[0].total_progress) || 0;

  // Check if target reached
  var newStatus = 'active';
  if (totalProgress >= plans[0].target_value) {
    newStatus = 'completed';
  } else if (new Date() > new Date(plans[0].end_date)) {
    newStatus = 'abandoned';
  }

  await db.execute(
    "UPDATE study_plans SET current_value = ?, status = ?, updated_at = datetime('now') WHERE id = ?",
    [totalProgress, newStatus, planId]
  );

  return c.json({ message: '进度记录成功', currentTotal: totalProgress, status: newStatus });
});

// DELETE /api/plans/:id - Abandon plan
router.delete('/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var planId = parseInt(c.req.param('id'));

  // WHERE 带 status != 'abandoned'：MySQL affectedRows 不计"值未变化"的行，
  // 重复放弃已放弃的计划旧行为是 404；SQLite changes() 按匹配行计（shim 无
  // changedRows 区分），条件化 WHERE 复刻同语义（completed→abandoned 仍 200）
  var result = await db.execute(
    "UPDATE study_plans SET status = 'abandoned', updated_at = datetime('now') WHERE id = ? AND user_id = ? AND status != 'abandoned'",
    [planId, userId]
  );
  if (result[0].affectedRows === 0) {
    return c.json({ error: '计划不存在' }, 404);
  }
  return c.json({ message: '计划已放弃' });
});

module.exports = router;
