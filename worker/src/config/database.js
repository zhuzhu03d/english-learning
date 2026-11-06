'use strict';

/* ===== D1 → mysql2 接口形态适配层（PLAN_20261106 §二.1 核心决策）=====
 *
 * 目标：让自 server/ 移植的 service 层以最小改动跑在 D1 上——
 * 本模块保持 mysql2 pool 的调用契约，方言差异由调用方在移植时改写。
 *
 * 契约（worker/tests/database.test.js 钉死，改动须先改测试）：
 *   - execute(sql, params) / query(sql, params) → Promise<[rows, fields]>
 *       SELECT           → [行数组, null]
 *       INSERT/REPLACE   → [{ insertId, affectedRows, changedRows }, undefined]
 *                           insertId ← meta.last_row_id
 *       UPDATE/DELETE    → [{ affectedRows, changedRows }, undefined]
 *                           均 ← meta.changes
 *   - 语句类型按首关键词嗅探，容忍前导注释（-- 与块注释）与空白
 *   - 占位符仍为 `?`，参数以 .bind(...params) 位置绑定（D1 原生支持数字，
 *     旧栈 LIMIT ? 的 ER_WRONG_ARGUMENTS 缺陷类不复存在）
 *
 * 故意破坏的接口（移植时的红灯）：
 *   - getConnection()/beginTransaction()/commit()/rollback()：D1 无交互式事务。
 *     触碰即抛错，提醒按 PLAN §二.2 改 batch()（原子语句组）或乐观并发
 *     （条件 UPDATE ... WHERE status=? + 检查 affectedRows）。
 *
 * 已知语义差异（移植各服务时逐处核对，PLAN 风险表 #3）：
 *   - 日期列返回字符串 'YYYY-MM-DD HH:MM:SS'（SQLite 原生），非 mysql2 的
 *     Date 对象——服务里任何 .getTime()/.toISOString() 调用需审查
 *   - changedRows 语义弱化：SQLite changes() 不区分"匹配但未变更"，
 *     依赖 changedRows===0 判断 no-op 的 upsert 逻辑需重审
 *   - mysql2 的 true/false 绑定行为 vs D1 直接存 1/0：显式写 1/0 更稳
 */

var WRITE_RE = /^\s*(?:--[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*|\s+)*(INSERT|UPDATE|DELETE|REPLACE)\b/i;

function isWriteSql(sql) {
  return WRITE_RE.test(String(sql));
}

async function runSql(d1, sql, params) {
  var args = params || [];
  var stmt = d1.prepare(sql);
  if (args.length) {
    stmt = stmt.bind.apply(stmt, args);
  }
  var res = await stmt.run();
  var meta = res.meta || {};
  if (isWriteSql(sql)) {
    return [{
      insertId: meta.last_row_id,
      affectedRows: meta.changes || 0,
      changedRows: meta.changes || 0
    }, undefined];
  }
  return [res.results || [], null];
}

function createDb(d1) {
  return {
    d1: d1,
    execute: function(sql, params) { return runSql(d1, sql, params); },
    query: function(sql, params) { return runSql(d1, sql, params); },
    end: function() { /* mysql2 pool 关闭接口的空实现（Workers 生命周期自管理） */ },
    getConnection: function() {
      return Promise.reject(new Error(
        '[D1 shim] 交互式事务不可用：D1 无 beginTransaction/commit。' +
        '按 PLAN_20261106_cloudflare-migration.md §二.2 改用 batch() 或乐观并发重写本段逻辑。'
      ));
    }
  };
}

module.exports = { createDb: createDb, isWriteSql: isWriteSql };
