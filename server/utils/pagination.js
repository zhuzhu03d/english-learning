/**
 * Pagination utilities — 消除全仓重复的 page/limit/offset 计算和 meta 构建。
 * 审计 Q4：原代码 25+ 处各写一遍，且默认 limit/max 不一致。
 *
 * 复审 Q4-new 状态：本工具已创建但全仓尚未接入（20+ 处仍手写）。
 * 接入是机械工作，留后续渐进。删除前请确认无引用（当前 grep 零引用）。
 */

/**
 * 从请求查询参数或 options 解析分页参数。
 * @param {Object} opts - { page, limit } 来源（req.query 或 options）
 * @param {Object} defaults - { defLimit: 默认limit, maxLimit: 最大limit }
 * @returns {Object} { page, limit, offset }
 */
function parsePagination(opts, defaults) {
  defaults = defaults || {};
  var defLimit = defaults.defLimit || 20;
  var maxLimit = defaults.maxLimit || 100;
  var page = Math.max(parseInt(opts && opts.page) || 1, 1);
  var limit = Math.min(Math.max(parseInt(opts && opts.limit) || defLimit, 1), maxLimit);
  var offset = (page - 1) * limit;
  return { page: page, limit: limit, offset: offset };
}

/**
 * 构建分页元数据（用于 API 响应）。
 * @param {number} page
 * @param {number} limit
 * @param {number} total
 * @returns {Object} { page, limit, total, totalPages }
 */
function buildPaginationMeta(page, limit, total) {
  return {
    page: page,
    limit: limit,
    total: total,
    totalPages: total > 0 ? Math.ceil(total / limit) : 0
  };
}

module.exports = {
  parsePagination: parsePagination,
  buildPaginationMeta: buildPaginationMeta
};
