/**
 * LIKE 通配符转义 — 审计 🟡-3：全仓 `'%' + 用户输入 + '%'` 直拼 LIKE 模式，
 * 用户输入中的 %/_/\ 会被当作通配符（如 `%` 全表匹配、`_` 单字任意），
 * 既产生意外的大结果集也放大了扫描成本。
 *
 * 用法约定（两处必须成对出现）：
 *   1. 绑定参数：'%' + escapeLike(term) + '%'（前缀匹配用 escapeLike(term) + '%'）
 *   2. SQL 端：  LIKE ? ESCAPE '\\'（JS 源码里写四个反斜杠，落到 SQL 文本是 '\\'，
 *      MySQL 字符串字面量再解析为单个反斜杠，即转义字符为 \）
 */

/**
 * 转义 LIKE 模式中的通配符 \ % _。
 * @param {string} str - 用户输入的原始搜索词
 * @returns {string} 转义后的安全模式片段（不含外层 % 包裹）
 */
function escapeLike(str) {
  return String(str).replace(/[\\%_]/g, '\\$&');
}

module.exports = {
  escapeLike: escapeLike
};
