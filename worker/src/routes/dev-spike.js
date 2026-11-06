'use strict';

/* ===== Block 1 Spike：D1 batch 原子性与语义验证 =====
 * 结论将记入 PROGRESS.md，作为全部"事务重设计"泳道（grammar/listening/
 * writing/reading/srs/xp + state/data/games/email）的写法依据。
 * dev 专用（PLAN Block 13 前移除）。
 *
 * 验证项：
 *   S1 batch 全成功：两条 INSERT 均落库
 *   S2 batch 含约束冲突：整组回滚（transaction-redesign 的根基）
 *   S3 INSERT OR IGNORE：冲突时静默跳过、changes=0
 *   S4 ON CONFLICT ... DO UPDATE：upsert 可用（替换 ON DUPLICATE KEY）
 *   S5 LIMIT ? 数字绑定：D1 原生支持
 *   S6 datetime('now')：替换 NOW()
 *   S7 getConnection 守卫：shim 抛错
 */

var { Hono } = require('hono');
var router = new Hono();

router.post('/d1-spike', async function(c) {
  var db = c.get('db');
  var out = {};

  await db.execute(
    'CREATE TABLE IF NOT EXISTS spike_t (id INTEGER PRIMARY KEY AUTOINCREMENT, v TEXT UNIQUE)'
  );

  // S1 batch 全成功
  var r1 = await db.d1.batch([
    db.d1.prepare("INSERT INTO spike_t (v) VALUES ('a')"),
    db.d1.prepare("INSERT INTO spike_t (v) VALUES ('b')")
  ]);
  out.s1_batch_all_ok = {
    changes: r1.map(function(x) { return x.meta && x.meta.changes; }),
    lastRowIds: r1.map(function(x) { return x.meta && x.meta.last_row_id; })
  };

  // S2 batch 含 UNIQUE 冲突 → 断言整组回滚（'c' 不得存在）
  var s2threw = false;
  var s2err = null;
  try {
    await db.d1.batch([
      db.d1.prepare("INSERT INTO spike_t (v) VALUES ('c')"),
      db.d1.prepare("INSERT INTO spike_t (v) VALUES ('a')")
    ]);
  } catch (e) {
    s2threw = true;
    s2err = String(e && e.message || e).slice(0, 120);
  }
  var cCount = await db.execute("SELECT COUNT(*) AS n FROM spike_t WHERE v = 'c'");
  out.s2_batch_atomic = {
    threw: s2threw,
    err: s2err,
    cRolledBack: cCount[0][0].n === 0
  };

  // S3 INSERT OR IGNORE
  var r3 = await db.execute("INSERT OR IGNORE INTO spike_t (v) VALUES ('a')");
  out.s3_insert_or_ignore = { affectedRows: r3[0].affectedRows, expectZero: true };

  // S4 ON CONFLICT DO UPDATE（sqlite 方言 upsert）
  var r4 = await db.execute(
    "CREATE TABLE IF NOT EXISTS spike_up (k TEXT PRIMARY KEY, n INTEGER)"
  );
  await db.execute("INSERT INTO spike_up (k, n) VALUES ('x', 1)");
  var r4b = await db.execute(
    "INSERT INTO spike_up (k, n) VALUES ('x', 5) ON CONFLICT(k) DO UPDATE SET n = n + excluded.n"
  );
  var up = await db.execute("SELECT n FROM spike_up WHERE k = 'x'");
  out.s4_upsert = { affectedRows: r4b[0].affectedRows, nAfter: up[0][0].n, expectN: 6 };

  // S5 LIMIT ? 数字绑定
  var r5 = await db.execute('SELECT v FROM spike_t ORDER BY id LIMIT ?', [1]);
  out.s5_limit_bind = { rowCount: r5[0].length, expectOne: true };

  // S6 datetime('now')
  var r6 = await db.execute("SELECT datetime('now') AS now");
  out.s6_datetime = { now: r6[0][0].now };

  // S7 getConnection 守卫
  var s7threw = false;
  try { await db.getConnection(); } catch (e) { s7threw = true; }
  out.s7_conn_guard_throws = s7threw;

  // 清理
  await db.execute('DROP TABLE IF EXISTS spike_up');
  await db.execute('DROP TABLE IF EXISTS spike_t');

  return c.json({ ok: true, spike: out });
});

module.exports = router;
