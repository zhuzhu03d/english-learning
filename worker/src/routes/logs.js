'use strict';

/* ===== Operation Logs Routes（自 server/routes/logs.js 移植，Wave2-⑧）=====
 * GET /api/logs：当前用户操作日志分页（limit 20），响应 { logs, total, page }。
 * 方言差异：D1 原生数字绑定 LIMIT/OFFSET（旧栈 mysql2 字符串绑定缺陷类不复存在）。
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');

var router = new Hono();

router.get('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var page = parseInt(c.req.query('page')) || 1;
  var limit = 20;
  var offset = (page - 1) * limit;
  var logs = await db.execute(
    'SELECT action, detail, ip_address, created_at FROM operation_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [userId, limit, offset]
  );
  var count = await db.execute('SELECT COUNT(*) as total FROM operation_logs WHERE user_id = ?', [userId]);
  return c.json({ logs: logs[0], total: count[0][0].total, page: page });
});

module.exports = router;
