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

/* API 404/500 返回 {error} 形态——前端 api.js 读 err.error（api.js:55） */
app.notFound(function(c) {
  return c.json({ error: '接口不存在' }, 404);
});

app.onError(function(err, c) {
  console.error('[api]', c.req.method, c.req.path, err && err.stack || err);
  return c.json({ error: '服务器内部错误' }, 500);
});

module.exports = app;
