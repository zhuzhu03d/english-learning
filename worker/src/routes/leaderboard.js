'use strict';

/* ===== /api/leaderboard 路由 =====
 * 自 server/routes/leaderboard.js 移植（Wave2-泳道⑤）。
 * 聚合 SQL 收敛在 services/leaderboard.service.js（方言/除法/强转说明见其头注释）。
 * 注意：本路由是 daily_xp_records 的 XP 榜；game_history 聚合的游戏榜
 * （/api/games/leaderboard）在 routes/games.js + services/game.service.js（Wave1-①）。
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');
var LeaderboardService = require('../services/leaderboard.service');

var router = new Hono();

// GET /api/leaderboard?type=weekly&limit=50
router.get('/', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  var result = await LeaderboardService.getStudyLeaderboard(db, userId, {
    type: c.req.query('type'),
    limit: c.req.query('limit')
  });
  if (result.invalidType) {
    return c.json({ error: '无效的排行榜类型' }, 400);
  }
  return c.json(result);
});

// PUT /api/leaderboard/privacy - Toggle anonymous mode
router.put('/privacy', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');
  // 旧栈 express.json() 对空/缺 body 回退 {}：anonymous 缺省 → 关闭匿名。
  // Hono 无 body 时 c.req.json() reject，catch 归 {} 保持同语义。
  var body = (await c.req.json().catch(function() { return null; })) || {};
  var result = await LeaderboardService.setAnonymous(db, userId, body.anonymous);
  return c.json(result);
});

module.exports = router;
