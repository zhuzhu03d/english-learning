'use strict';

/* ===== 操作日志 =====
 * 自 server/utils/logger.js 移植。差异：
 *   - 依赖注入 db（D1 shim），不再 import 全局 pool
 *   - IP 取 CF-Connecting-IP（Workers 边缘注入，等同旧 trust proxy 语义）
 *   - 保持 fire-and-forget + catch 语义（日志失败不影响主流程）
 */

function logOperation(db, userId, action, detail, info) {
  info = info || {};
  db.execute(
    'INSERT INTO operation_logs (user_id, action, detail, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)',
    [userId || null, action, detail || null, info.ip || null, info.ua || null]
  ).catch(function(err) {
    console.warn('Log error:', err && err.message || err);
  });
}

module.exports = { logOperation: logOperation };
