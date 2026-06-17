var express = require('express');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');
var router = express.Router();

router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = 20;
    var offset = (page - 1) * limit;
    var [logs] = await pool.execute(
      'SELECT action, detail, ip_address, created_at FROM operation_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [req.userId, limit, offset]
    );
    var [count] = await pool.execute('SELECT COUNT(*) as total FROM operation_logs WHERE user_id = ?', [req.userId]);
    res.json({ logs: logs, total: count[0].total, page: page });
  } catch (err) { next(err); }
});

module.exports = router;
