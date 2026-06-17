var pool = require('../config/database');

function logOperation(userId, action, detail, req) {
  var ip = req ? (req.headers['x-forwarded-for'] || req.connection.remoteAddress || null) : null;
  var ua = req ? (req.headers['user-agent'] || null) : null;
  pool.execute(
    'INSERT INTO operation_logs (user_id, action, detail, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)',
    [userId || null, action, detail || null, ip, ua]
  ).catch(function(err) { console.warn('Log error:', err.message); });
}

module.exports = { logOperation: logOperation };
