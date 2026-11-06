'use strict';

/* ===== 泳道冒烟脚手架（并发开发期专用）=====
 * 各泳道入口 = worker/dev/smoke-<lane>.js（ESM default export，见 Block 1 踩坑：
 * 纯 CJS 入口会被 wrangler 当 service-worker 格式）。
 * 用法：npx wrangler dev dev/smoke-lane1.js --port 8791
 * 挂载生产路由仍由协调者统一改 src/app.js——泳道禁止碰它。
 * 并发纪律：禁止 taskkill //IM workerd.exe（会杀掉别的泳道的服务器）；
 * 只按自己端口找 PID 清理，端口被占就 +1。
 */

var { Hono } = require('hono');
var { createDb } = require('../src/config/database');
var healthRoutes = require('../src/routes/health');
var authRoutes = require('../src/routes/auth');

function buildSmokeApp(laneName, mounts) {
  var app = new Hono();

  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(c.env.DB));
    await next();
  });
  app.use('/api/*', async function(c, next) {
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Cache-Control', 'no-store');
  });

  app.route('/api/health', healthRoutes);
  /* 认证路由含在 smoke 内：注册/登录拿 token 再测本泳道端点 */
  app.route('/api/auth', authRoutes);
  mounts.forEach(function(m) {
    app.route(m[0], m[1]);
  });

  app.notFound(function(c) {
    return c.json({ error: '接口不存在' }, 404);
  });
  app.onError(function(err, c) {
    console.error('[smoke:' + laneName + ']', c.req.method, c.req.path, err && err.stack || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });

  return app;
}

module.exports = buildSmokeApp;
