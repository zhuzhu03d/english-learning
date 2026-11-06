'use strict';

var { Hono } = require('hono');
var router = new Hono();

/* 健康检查：无鉴权、不触库（部署后用于连通性冒烟） */
router.get('/', function(c) {
  return c.json({
    ok: true,
    service: 'english-learn-worker',
    ts: new Date().toISOString()
  });
});

module.exports = router;
