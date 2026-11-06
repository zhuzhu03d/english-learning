'use strict';

/* ===== /api/state 路由 =====
 * 自 server/routes/state.js 移植。
 * 事务偏差见 services/state-writer.js 头注释（幂等全量覆盖，失败靠客户端重同步自愈）。
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var StateService = require('../services/state.service');
var { saveFullState } = require('../services/state-writer');

var router = new Hono();

/* GET /api/state - 全量状态组装 */
router.get('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var state = await StateService.assembleState(db, c.get('userId'));
  return c.json(state);
});

/* PUT /api/state - 全量保存（客户端权威 + 边界钳制，审计 🟡-1） */
router.put('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var s = await c.req.json().catch(function() { return null; });
  if (!s || typeof s !== 'object') {
    return c.json({ error: '无效的状态数据' }, 400);
  }

  // 昵称/头像经此路径入库并跨用户展示（审计 🔴-2 旁路），与 /auth/profile 同款校验
  if (s.nickname !== undefined && s.nickname !== null) {
    if (typeof s.nickname !== 'string' || s.nickname.length > 30
      || !/^[a-zA-Z0-9_\u4e00-\u9fa5·\-\s]+$/.test(s.nickname)) {
      return c.json({ error: '昵称只能包含中文、字母、数字、空格、下划线、连字符，且不超过30个字符' }, 400);
    }
  }
  if (s.avatarEmoji !== undefined && s.avatarEmoji !== null) {
    if (typeof s.avatarEmoji !== 'string' || s.avatarEmoji.length > 10 || /[<>"'`]/.test(s.avatarEmoji)) {
      return c.json({ error: '头像表情包含非法字符或超过10个字符' }, 400);
    }
  }

  await saveFullState(db, userId, s);
  return c.json({ success: true });
});

module.exports = router;
