var pool = require('../config/database');

function adminMiddleware(req, res, next) {
  if (!req.userId) {
    return res.status(401).json({ error: '未认证' });
  }

  // 审计 H2：始终查 DB 校验角色，不信任 JWT 里的 role 声明。
  // 原代码有"JWT role === admin 即放行"的快路径，导致 admin 被降级后旧 token 仍有效 7 天。
  // 现在每次都查库，确保降级/封禁立即生效。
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
