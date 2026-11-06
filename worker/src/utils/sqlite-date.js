'use strict';

/* ===== SQLite 日期工具 =====
 * D1 的 datetime('now') 产 UTC 'YYYY-MM-DD HH:MM:SS' 字符串。
 * workerd 运行时时区为 UTC，Date 字符串解析与 UTC 语义一致；
 * 但为不依赖引擎对非 ISO 格式的解析行为，统一走这两个助手。 */

function sqliteDateToMs(s) {
  if (!s) return 0;
  if (typeof s === 'number') return s;
  return Date.parse(String(s).replace(' ', 'T') + 'Z') || 0;
}

function msToSqlite(ms) {
  var n = Number(ms);
  if (!n || isNaN(n)) n = Date.now();
  return new Date(n).toISOString().slice(0, 19).replace('T', ' ');
}

function todayUtc() {
  return new Date().toISOString().split('T')[0];
}

/* 客户端传来的日期字段（'YYYY-MM-DD...' 或 null）归一为日期部分，同旧 formatDate */
function dateOnly(d) {
  if (!d) return null;
  if (typeof d === 'string') return String(d).split('T')[0];
  return String(d);
}

module.exports = { sqliteDateToMs: sqliteDateToMs, msToSqlite: msToSqlite, todayUtc: todayUtc, dateOnly: dateOnly };
