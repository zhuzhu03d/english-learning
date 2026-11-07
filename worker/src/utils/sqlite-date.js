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

/* ===== 北京日界（UTC+8）=====
 * 学习类"今天/日期桶"判定统一用北京日历日：UTC 16:00 起即属北京次日。
 * 修复 UTC+8 用户本地 0-8 点学习被记到"昨天"的日界 bug。
 * 原则：库内存 UTC 时刻不变（不迁移历史数据），日界在 JS 侧定。 */

var BEIJING_OFFSET_MS = 8 * 3600 * 1000;

/* 现在的北京日期 'YYYY-MM-DD' */
function todayBeijing() {
  return new Date(Date.now() + BEIJING_OFFSET_MS).toISOString().slice(0, 10);
}

/* 时间戳（ms；也容忍可 parse 的字符串）→ 北京日期 'YYYY-MM-DD'。
 * 无效输入返回 null，调用方跳过该行。 */
function beijingDateFromMs(ms) {
  var n = (typeof ms === 'number') ? ms : Date.parse(ms);
  if (isNaN(n)) return null;
  return new Date(n + BEIJING_OFFSET_MS).toISOString().slice(0, 10);
}

/* 'YYYY-MM-DD' ± n 天（纯 UTC 算术，不依赖宿主时区；北京无夏令时，日加减恒安全） */
function addDays(dateStr, n) {
  var ms = Date.parse(String(dateStr).slice(0, 10) + 'T00:00:00Z') + n * 86400000;
  if (isNaN(ms)) return null;
  return new Date(ms).toISOString().slice(0, 10);
}

/* 连续学习天数：dates 为北京日期数组（可含 null/重复），自"今天(北京)"往回逐日数，
 * 断档即止，cap 封顶。语义与旧 while 逐日查询一致：今天(北京)无记录 → 0。 */
function countStreakDays(dates, cap) {
  var seen = {};
  for (var i = 0; i < dates.length; i++) {
    if (dates[i]) seen[dates[i]] = true;
  }
  var streak = 0;
  var cur = todayBeijing();
  while (streak < cap && seen[cur]) {
    streak++;
    cur = addDays(cur, -1);
  }
  return streak;
}

/* 客户端传来的日期字段（'YYYY-MM-DD...' 或 null）归一为日期部分，同旧 formatDate */
function dateOnly(d) {
  if (!d) return null;
  if (typeof d === 'string') return String(d).split('T')[0];
  return String(d);
}

/* "北京今天零点"对应的 UTC 时刻（SQLite 字符串形态），供每日上限/计数判定作 cutoff。
 * 用法：`WHERE created_at >= ?` 绑定本值——北京 00:00 = UTC 前一日 16:00，
 * 使每日上限与前端打卡/统计的北京日界一致（原 date('now') 是 UTC 零点，差 8 小时）。 */
function beijingTodayUtcStart() {
  var ms = Date.parse(todayBeijing() + 'T00:00:00Z') - BEIJING_OFFSET_MS;
  return msToSqlite(ms);
}

module.exports = {
  sqliteDateToMs: sqliteDateToMs,
  msToSqlite: msToSqlite,
  todayUtc: todayUtc,
  todayBeijing: todayBeijing,
  beijingDateFromMs: beijingDateFromMs,
  addDays: addDays,
  countStreakDays: countStreakDays,
  dateOnly: dateOnly,
  beijingTodayUtcStart: beijingTodayUtcStart
};
