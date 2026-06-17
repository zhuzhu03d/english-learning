var pool = require('../config/database');

function adminMiddleware(req, res, next) {
  if (!req.userId) {
    return res.status(401).json({ error: '未认证' });
  }

  // Check role from JWT first (faster), then verify with DB
  if (req.userRole && req.userRole === 'admin') {
    return next();
  }

  // Fallback: check database
  pool.execute('SELECT role FROM users WHERE id = ?', [req.userId])
    .then(function(result) {
      if (result[0].length === 0 || result[0][0].role !== 'admin') {
        return res.status(403).json({ error: '需要管理员权限' });
      }
      next();
    })
    .catch(function(err) {
      console.error('Admin check error:', err.message);
      res.status(500).json({ error: '权限验证失败' });
    });
}

module.exports = adminMiddleware;
