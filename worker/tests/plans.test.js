'use strict';

/* worker/tests/plans.test.js — /api/plans 移植测试（Wave2-泳道⑤）
 *
 * 覆盖（前端契约 api.js：createPlan/getPlans/getPlanTemplates/getPlanDetail/
 * recordPlanProgress/abandonPlan）：
 *  - POST /：必填校验五连（400 文案逐字）+ camel/snake 别名 + INSERT 列形态 + insertId
 *  - GET /：camelCase 映射、status 过滤、ORDER BY created_at DESC
 *  - GET /templates：无鉴权静态 8 模板
 *  - GET /:id：404 '计划不存在' + 进度行 completed 布尔化
 *  - POST /:id/progress：归属+active 校验 404、ON CONFLICT(plan_id, date) upsert、
 *    SUM 聚合 Number 强转、达标 completed / 过期 abandoned / 常规 active、
 *    updated_at 显式联动（MySQL ON UPDATE 语义替代）
 *  - DELETE /:id：affectedRows 0 → 404 / 成功 '计划已放弃'
 *  - 迁移 0022：CHECK status、UNIQUE (plan_id, date)、AUTOINCREMENT、无 MySQL 残留
 */

var fs = require('fs');
var path = require('path');
var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var plansRoutes = require('../src/routes/plans');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

var SESSION_ROUTES = [
  { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
  { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) }
];

function planRow(overrides) {
  return Object.assign({
    id: 5, user_id: 1, name: '每日30分钟', plan_type: 'daily', target_metric: 'minutes',
    target_value: 30, current_value: 10, start_date: '2026-11-01', end_date: '2027-01-01',
    status: 'active', created_at: '2026-11-05 08:00:00', updated_at: '2026-11-05 08:00:00'
  }, overrides || {});
}

function mockRoutes(opts) {
  opts = opts || {};
  return SESSION_ROUTES.concat([
    { match: /INSERT INTO study_plans/, result: ok.insert(opts.insertId || 77) },
    { match: /SELECT \* FROM study_plans/, result: ok.select(opts.planRows === undefined ? [planRow()] : opts.planRows) },
    { match: /SELECT date, completed, progress FROM plan_daily_progress/, result: ok.select(opts.progressRows || []) },
    { match: /INSERT INTO plan_daily_progress/, result: ok.insert(31) },
    { match: /SELECT COALESCE\(SUM\(progress\), 0\)/, result: ok.select([{ total_progress: opts.totalProgress === undefined ? 12 : opts.totalProgress }]) },
    { match: /UPDATE study_plans/, result: ok.update(opts.updateChanges === undefined ? 1 : opts.updateChanges) }
  ]);
}

function buildApp(routes) {
  var made = makeEnv(routes);
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', made.db);
    await next();
  });
  app.route('/api/plans', plansRoutes);
  app.onError(function(err, c) {
    console.error('[test:plans]', c.req.method, c.req.path, err && err.stack || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return { app: app, env: made.env, binding: made.binding };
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

function dataCalls(binding) {
  return binding.calls.filter(function(x) { return !/user_sessions/.test(x.sql); });
}

describe('POST /api/plans（createPlan）', function() {
  var valid = {
    name: ' 每日30分钟 ', planType: 'daily', targetMetric: 'minutes',
    targetValue: 30, startDate: '2026-11-01', endDate: '2026-11-30'
  };

  test('happy：trim + INSERT 七列 + insertId 契约', async function() {
    var env = buildApp(mockRoutes({ insertId: 77 }));
    var res = await env.app.request('/api/plans', await authedRequest('POST', '/api/plans', valid), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: 77, message: '学习计划创建成功' });

    var ins = dataCalls(env.binding).filter(function(x) { return /INSERT INTO study_plans/.test(x.sql); })[0];
    expect(ins.sql).toContain('(user_id, name, plan_type, target_metric, target_value, start_date, end_date)');
    expect(ins.params).toEqual([1, '每日30分钟', 'daily', 'minutes', 30, '2026-11-01', '2026-11-30']);
  });

  test('snake_case 别名同价', async function() {
    var env = buildApp(mockRoutes({}));
    await env.app.request('/api/plans', await authedRequest('POST', '/api/plans', {
      name: 'x', plan_type: 'weekly', target_metric: 'xp', target_value: 100,
      start_date: '2026-11-01', end_date: '2026-12-01'
    }), env.env);
    var ins = dataCalls(env.binding).filter(function(x) { return /INSERT INTO study_plans/.test(x.sql); })[0];
    expect(ins.params.slice(2)).toEqual(['weekly', 'xp', 100, '2026-11-01', '2026-12-01']);
  });

  test.each([
    [{ name: '', planType: 'd', targetMetric: 'm', targetValue: 1, startDate: 'a', endDate: 'b' }, '请输入计划名称(最多100字符)'],
    [{ name: 'x'.repeat(101), planType: 'd', targetMetric: 'm', targetValue: 1, startDate: 'a', endDate: 'b' }, '请输入计划名称(最多100字符)'],
    [{ name: 'x', targetMetric: 'm', targetValue: 1, startDate: 'a', endDate: 'b' }, '请选择计划类型'],
    [{ name: 'x', planType: 'd', targetValue: 1, startDate: 'a', endDate: 'b' }, '请选择目标指标'],
    [{ name: 'x', planType: 'd', targetMetric: 'm', targetValue: 0, startDate: 'a', endDate: 'b' }, '请设置有效目标值'],
    [{ name: 'x', planType: 'd', targetMetric: 'm', targetValue: 'abc', startDate: 'a', endDate: 'b' }, '请设置有效目标值'],
    [{ name: 'x', planType: 'd', targetMetric: 'm', targetValue: 5 }, '请设置开始和结束日期']
  ])('校验 400：%j → %s', async function(body, msg) {
    var env = buildApp(mockRoutes({}));
    var res = await env.app.request('/api/plans', await authedRequest('POST', '/api/plans', body), env.env);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: msg });
    expect(dataCalls(env.binding).filter(function(x) { return /INSERT INTO study_plans/.test(x.sql); })).toHaveLength(0);
  });
});

describe('GET /api/plans（getPlans）', function() {
  test('camelCase 映射 + 默认排序', async function() {
    var env = buildApp(mockRoutes({ planRows: [planRow()] }));
    var res = await env.app.request('/api/plans', await authedRequest('GET', '/api/plans'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.plans).toEqual([{
      id: 5, name: '每日30分钟', planType: 'daily', targetMetric: 'minutes',
      targetValue: 30, currentValue: 10, startDate: '2026-11-01', endDate: '2027-01-01',
      status: 'active', createdAt: '2026-11-05 08:00:00'
    }]);
    var q = dataCalls(env.binding).filter(function(x) { return /SELECT \* FROM study_plans/.test(x.sql); })[0];
    expect(q.sql).toContain('ORDER BY created_at DESC');
    expect(q.sql).not.toContain('AND status = ?');
    expect(q.params).toEqual([1]);
  });

  test('status 过滤', async function() {
    var env = buildApp(mockRoutes({ planRows: [] }));
    await env.app.request('/api/plans?status=completed', await authedRequest('GET', '/api/plans'), env.env);
    var q = dataCalls(env.binding).filter(function(x) { return /SELECT \* FROM study_plans/.test(x.sql); })[0];
    expect(q.sql).toContain('AND status = ?');
    expect(q.params).toEqual([1, 'completed']);
  });
});

describe('GET /api/plans/templates（getPlanTemplates）', function() {
  test('无鉴权静态 8 模板', async function() {
    var env = buildApp(mockRoutes({}));
    // 故意不带 Authorization：templates 在旧栈无 authenticateToken
    var res = await env.app.request('/api/plans/templates', { method: 'GET' }, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.templates).toHaveLength(8);
    expect(body.templates[0]).toEqual({ name: '每日30分钟', planType: 'daily', targetMetric: 'minutes', targetValue: 30, durationDays: 21 });
    expect(body.templates[7]).toEqual({ name: '每日10个新词', planType: 'daily', targetMetric: 'new_words', targetValue: 10, durationDays: 30 });
    expect(dataCalls(env.binding)).toHaveLength(0);
  });
});

describe('GET /api/plans/:id（getPlanDetail）', function() {
  test('详情 + 进度 completed 布尔化', async function() {
    var env = buildApp(mockRoutes({
      progressRows: [
        { date: '2026-11-05', completed: 1, progress: 8 },
        { date: '2026-11-06', completed: 0, progress: 4 }
      ]
    }));
    var res = await env.app.request('/api/plans/5', await authedRequest('GET', '/api/plans/5'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.id).toBe(5);
    expect(body.planType).toBe('daily');
    expect(body.status).toBe('active');
    expect(body.progress).toEqual([
      { date: '2026-11-05', completed: true, progress: 8 },
      { date: '2026-11-06', completed: false, progress: 4 }
    ]);
    // 详情 SQL 按创建序读进度
    var pq = dataCalls(env.binding).filter(function(x) { return /plan_daily_progress/.test(x.sql); })[0];
    expect(pq.sql).toContain('ORDER BY date ASC');
    expect(pq.params).toEqual([5]);
  });

  test('不存在/非本人：404 计划不存在', async function() {
    var env = buildApp(mockRoutes({ planRows: [] }));
    var res = await env.app.request('/api/plans/999', await authedRequest('GET', '/api/plans/999'), env.env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: '计划不存在' });
    expect(dataCalls(env.binding).filter(function(x) { return /plan_daily_progress/.test(x.sql); })).toHaveLength(0);
  });
});

describe('POST /api/plans/:id/progress（recordPlanProgress）', function() {
  test('happy：ON CONFLICT upsert + 状态 active + updated_at 显式联动', async function() {
    var env = buildApp(mockRoutes({ totalProgress: 12 }));
    var res = await env.app.request('/api/plans/5/progress', await authedRequest('POST', '/api/plans/5/progress', { progress: 12, completed: true, date: '2026-11-06' }), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '进度记录成功', currentTotal: 12, status: 'active' });

    var upsert = dataCalls(env.binding).filter(function(x) { return /INSERT INTO plan_daily_progress/.test(x.sql); })[0];
    // ON DUPLICATE KEY → ON CONFLICT(uk_plan_date)
    expect(upsert.sql).toContain('ON CONFLICT(plan_id, date) DO UPDATE SET completed=excluded.completed, progress=excluded.progress');
    expect(upsert.params).toEqual([5, 1, '2026-11-06', 1, 12]);

    var upd = dataCalls(env.binding).filter(function(x) { return /UPDATE study_plans/.test(x.sql); })[0];
    expect(upd.sql).toContain("updated_at = datetime('now')"); // MySQL ON UPDATE 语义替代
    expect(upd.params).toEqual([12, 'active', 5]);
  });

  test('date 缺省回落今天 UTC；completed 缺省 0', async function() {
    var env = buildApp(mockRoutes({ totalProgress: 3 }));
    await env.app.request('/api/plans/5/progress', await authedRequest('POST', '/api/plans/5/progress', { progress: 3 }), env.env);
    var upsert = dataCalls(env.binding).filter(function(x) { return /INSERT INTO plan_daily_progress/.test(x.sql); })[0];
    expect(upsert.params[2]).toBe(new Date().toISOString().split('T')[0]);
    expect(upsert.params[3]).toBe(0);
  });

  test('达标：currentTotal ≥ target_value → completed', async function() {
    var env = buildApp(mockRoutes({ totalProgress: 30 }));
    var res = await env.app.request('/api/plans/5/progress', await authedRequest('POST', '/api/plans/5/progress', { progress: 20 }), env.env);
    var body = await res.json();
    expect(body.status).toBe('completed');
    var upd = dataCalls(env.binding).filter(function(x) { return /UPDATE study_plans/.test(x.sql); })[0];
    expect(upd.params).toEqual([30, 'completed', 5]);
  });

  test('未达标但已过 end_date → abandoned', async function() {
    var env = buildApp(mockRoutes({
      totalProgress: 5,
      planRows: [planRow({ end_date: '2026-01-01' })] // 过去
    }));
    var res = await env.app.request('/api/plans/5/progress', await authedRequest('POST', '/api/plans/5/progress', { progress: 5 }), env.env);
    expect((await res.json()).status).toBe('abandoned');
  });

  test('SUM 聚合 Number 强转：字符串 "12" → currentTotal 数字 12', async function() {
    var env = buildApp(mockRoutes({ totalProgress: '12' }));
    var res = await env.app.request('/api/plans/5/progress', await authedRequest('POST', '/api/plans/5/progress', { progress: 12 }), env.env);
    var body = await res.json();
    expect(body.currentTotal).toBe(12);
    expect(typeof body.currentTotal).toBe('number');
  });

  test('非 active/非本人：404 计划不存在或已结束，零写入', async function() {
    var env = buildApp(mockRoutes({ planRows: [] }));
    var res = await env.app.request('/api/plans/5/progress', await authedRequest('POST', '/api/plans/5/progress', { progress: 1 }), env.env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: '计划不存在或已结束' });
    expect(dataCalls(env.binding).filter(function(x) { return /INSERT INTO plan_daily_progress|UPDATE study_plans/.test(x.sql); })).toHaveLength(0);
  });
});

describe('DELETE /api/plans/:id（abandonPlan）', function() {
  test('成功放弃：status=abandoned + updated_at 联动', async function() {
    var env = buildApp(mockRoutes({}));
    var res = await env.app.request('/api/plans/5', await authedRequest('DELETE', '/api/plans/5'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '计划已放弃' });

    var upd = dataCalls(env.binding).filter(function(x) { return /UPDATE study_plans/.test(x.sql); })[0];
    expect(upd.sql).toContain("SET status = 'abandoned'");
    expect(upd.sql).toContain("updated_at = datetime('now')");
    // MySQL affectedRows 不计同值行 → 重复放弃旧栈为 404；WHERE 条件化复刻
    expect(upd.sql).toContain("AND status != 'abandoned'");
    expect(upd.params).toEqual([5, 1]);
  });

  test('重复放弃已放弃的计划：0 行命中 → 404 计划不存在', async function() {
    var env = buildApp(mockRoutes({ updateChanges: 0 }));
    var res = await env.app.request('/api/plans/5', await authedRequest('DELETE', '/api/plans/5'), env.env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: '计划不存在' });
  });

  test('不存在/非本人：404 计划不存在', async function() {
    var env = buildApp(mockRoutes({ updateChanges: 0 }));
    var res = await env.app.request('/api/plans/999', await authedRequest('DELETE', '/api/plans/999'), env.env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: '计划不存在' });
  });
});

describe('迁移 0022_study_plans.sql', function() {
  var raw = fs.readFileSync(path.join(__dirname, '../migrations/0022_study_plans.sql'), 'utf8');
  // 头注释里含方言映射说明（提到 AUTO_INCREMENT 等词），断言只针对非注释正文
  var sql = raw.split('\n').filter(function(l) { return l.trim().indexOf('--') !== 0; }).join('\n');

  test('schema：CHECK/UNIQUE/AUTOINCREMENT/索引，无 MySQL 残留', function() {
    expect(sql).toMatch(/status\s+TEXT\s+NOT NULL DEFAULT 'active' CHECK \(status IN \('active', 'completed', 'abandoned'\)\)/);
    expect(sql).toContain('CONSTRAINT uk_plan_date UNIQUE (plan_id, date)');
    expect(sql).toMatch(/id\s+INTEGER PRIMARY KEY AUTOINCREMENT/);
    expect(sql).toContain('CREATE INDEX IF NOT EXISTS idx_user_status ON study_plans (user_id, status)');
    expect(sql).toContain('CREATE INDEX IF NOT EXISTS idx_user_date ON plan_daily_progress (user_id, date)');
    expect(sql).toContain("REFERENCES study_plans(id) ON DELETE CASCADE");
    expect(sql).not.toMatch(/AUTO_INCREMENT|ENGINE=|ENUM\(|TINYINT|VARCHAR|DATETIME |ON UPDATE CURRENT_TIMESTAMP/);
  });
});
