'use strict';

/* Workers 入口：Hono app。
 * 路由分工：/api/* 进本 Worker（wrangler.toml run_worker_first）；
 * 其余路径由静态资产层直接服务（dist/，SPA fallback），不经过本文件。 */

var { Hono } = require('hono');
var { createDb } = require('./config/database');
var healthRoutes = require('./routes/health');
var devSpikeRoutes = require('./routes/dev-spike');
var authRoutes = require('./routes/auth');
var stateRoutes = require('./routes/state');
var dataRoutes = require('./routes/data');
var aiRoutes = require('./routes/ai');
/* Wave 1 并发泳道产出（路由挂载由协调者统一收口） */
var vocabularyRoutes = require('./routes/vocabulary');
var gamesRoutes = require('./routes/games');
var grammarRoutes = require('./routes/grammar');
var readingRoutes = require('./routes/reading');
var listeningRoutes = require('./routes/listening');
var writingRoutes = require('./routes/writing');
var searchRoutes = require('./routes/search');
var notificationsRoutes = require('./routes/notifications');
var achievementsRoutes = require('./routes/achievements');
var notebookRoutes = require('./routes/notebook');
/* Wave 2 并发泳道产出 */
var leaderboardRoutes = require('./routes/leaderboard');
var plansRoutes = require('./routes/plans');
var sessionsRoutes = require('./routes/sessions');
var statsRoutes = require('./routes/stats');
var socialRoutes = require('./routes/social');
var messagesRoutes = require('./routes/messages');
var groupsRoutes = require('./routes/groups');
var speakingRoutes = require('./routes/speaking');
var emailRoutes = require('./routes/email');
var uploadRoutes = require('./routes/upload');
var adminRoutes = require('./routes/admin');
var logsRoutes = require('./routes/logs');

var app = new Hono();

/* 每请求构造 D1 shim（轻量对象；真实连接由 D1 binding 托管） */
app.use('/api/*', async function(c, next) {
  c.set('db', createDb(c.env.DB));
  await next();
});

/* API 安全响应头（对齐旧 helmet 基线；静态资产的 CSP 由 dist/_headers 承担） */
app.use('/api/*', async function(c, next) {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('Cache-Control', 'no-store');
});

app.route('/api/health', healthRoutes);
/* Block 1 spike：D1 batch 原子性/语义验证，dev 专用，Block 13 前移除 */
app.route('/api/dev', devSpikeRoutes);
/* Block 2：认证栈（register/login/change-password/me/profile/account/logout）
 * TODO Block 12: /api/auth/login、/api/auth/register 挂 Workers Rate Limiting
 * （对齐旧 loginLimiter/authLimiter 额度） */
app.route('/api/auth', authRoutes);
/* Block 3：状态同步 / 数据管理 / AI 代理 */
app.route('/api/state', stateRoutes);
app.route('/api/data', dataRoutes);
/* TODO Block 12: /api/ai/chat 挂 Workers Rate Limiting（对齐旧 aiLimiter 10 req/min） */
app.route('/api/ai', aiRoutes);

/* ===== 学习模块路由（Wave 1 并发泳道，SQL 已对齐 D1）=====
 * TODO Block 12: 各模块 apiLimiter 挂 Workers Rate Limiting binding */
app.route('/api/vocabulary', vocabularyRoutes);
app.route('/api/games', gamesRoutes);
app.route('/api/grammar', grammarRoutes);
app.route('/api/reading', readingRoutes);
app.route('/api/listening', listeningRoutes);
app.route('/api/writing', writingRoutes);
app.route('/api/search', searchRoutes);
app.route('/api/notifications', notificationsRoutes);
app.route('/api/achievements', achievementsRoutes);
app.route('/api/notebook', notebookRoutes);

/* ===== 周边系统路由（Wave 2 并发泳道）===== */
app.route('/api/leaderboard', leaderboardRoutes);
app.route('/api/plans', plansRoutes);
app.route('/api/sessions', sessionsRoutes);
app.route('/api/stats', statsRoutes);
app.route('/api/social', socialRoutes);
app.route('/api/messages', messagesRoutes);
app.route('/api/groups', groupsRoutes);
/* 口语模块首次上线（Wave 2-⑦；AI 语义评估待接入，本地评估降级） */
app.route('/api/speaking', speakingRoutes);
/* 邮件（Resend 降级桩：未配 RESEND_TOKEN 时 503 明确文案，DB 逻辑全量可用） */
app.route('/api/email', emailRoutes);
/* 上传（R2 直出 URL 形态 /api/upload/file/<kind>/<file>） */
app.route('/api/upload', uploadRoutes);
/* admin/logs 路由内部自带 authenticateToken（+requireAdmin） */
app.route('/api/admin', adminRoutes);
app.route('/api/logs', logsRoutes);

/* API 404/500 返回 {error} 形态——前端 api.js 读 err.error（api.js:55） */
app.notFound(function(c) {
  return c.json({ error: '接口不存在' }, 404);
});

app.onError(function(err, c) {
  console.error('[api]', c.req.method, c.req.path, err && err.stack || err);
  return c.json({ error: '服务器内部错误' }, 500);
});

module.exports = app;
