'use strict';

/* ===== 管理员权限校验（自 server/middleware/adminMiddleware.js 移植）=====
 * 审计 H2 语义保留：始终查 DB 校验角色，不信任 JWT 里的 role 声明
 * （原代码有"JWT role === admin 即放行"的快路径，导致 admin 被降级后
 * 旧 token 仍有效 7 天）。现在每次都查库，确保降级/封禁立即生效。
 * 依赖 authenticateToken 先行（c.get('userId')）。
 */

async function requireAdmin(c, next) {
  if (!c.get('userId')) {
    return c.json({ error: '未认证' }, 401);
  }
  var db = c.get('db');
  try {
    var result = await db.execute('SELECT role FROM users WHERE id = ?', [c.get('userId')]);
    if (result[0].length === 0 || result[0][0].role !== 'admin') {
      return c.json({ error: '需要管理员权限' }, 403);
    }
    await next();
  } catch (err) {
    console.error('Admin check error:', err && err.message || err);
    return c.json({ error: '权限验证失败' }, 500);
  }
}

module.exports = { requireAdmin: requireAdmin };
