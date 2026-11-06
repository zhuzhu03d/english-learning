'use strict';

/* D1 shim 契约测试 —— PLAN_20261106 §二.1 的接口形态钉死在这里。
 * 这些用例同时是并发泳道的规约：shim 任何改动必须先改这里并经协调者确认。 */

var { createDb, isWriteSql } = require('../src/config/database');

/** 构造最小 D1 mock：记录 prepare/bind 调用，返回预置结果 */
function mockD1(handler) {
  var calls = [];
  return {
    calls: calls,
    prepare: function(sql) {
      var bound = [];
      var stmt = {
        bind: function() {
          bound = Array.prototype.slice.call(arguments);
          return stmt;
        },
        run: function() {
          calls.push({ sql: sql, params: bound });
          return Promise.resolve(handler(sql, bound));
        }
      };
      return stmt;
    }
  };
}

describe('D1 shim：mysql2 接口形态', function() {
  test('SELECT → [行数组, null]', async function() {
    var rows = [{ id: 1, username: 'alice' }, { id: 2, username: 'bob' }];
    var d1 = mockD1(function() {
      return { results: rows, meta: { changes: 0, duration: 0.1 } };
    });
    var db = createDb(d1);
    var result = await db.execute('SELECT * FROM users WHERE id > ?', [0]);
    expect(result[0]).toEqual(rows);
    expect(result[1]).toBeNull();
    expect(d1.calls[0].params).toEqual([0]);
  });

  test('INSERT → [{ insertId ← last_row_id, affectedRows ← changes }, undefined]', async function() {
    var d1 = mockD1(function() {
      return { results: [], meta: { last_row_id: 42, changes: 1 } };
    });
    var db = createDb(d1);
    var result = await db.execute(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      ['alice', 'x']
    );
    expect(result[0]).toEqual({ insertId: 42, affectedRows: 1, changedRows: 1 });
    expect(result[1]).toBeUndefined();
  });

  test('UPDATE → [{ affectedRows ← changes, changedRows ← changes }, undefined]', async function() {
    var d1 = mockD1(function() {
      return { results: [], meta: { changes: 3 } };
    });
    var db = createDb(d1);
    var result = await db.query('UPDATE users SET nickname = ? WHERE id = ?', ['n', 7]);
    expect(result[0]).toEqual({ insertId: undefined, affectedRows: 3, changedRows: 3 });
  });

  test('DELETE 同 UPDATE 形态', async function() {
    var d1 = mockD1(function() {
      return { results: [], meta: { changes: 2 } };
    });
    var db = createDb(d1);
    var result = await db.execute('DELETE FROM sessions WHERE user_id = ?', [7]);
    expect(result[0].affectedRows).toBe(2);
  });

  test('无参数时不调用 bind（prepare 后直接 run）', async function() {
    var bindCalled = false;
    var d1 = {
      prepare: function() {
        return {
          bind: function() { bindCalled = true; return this; },
          run: function() { return Promise.resolve({ results: [], meta: {} }); }
        };
      }
    };
    var db = createDb(d1);
    await db.execute('SELECT datetime(\'now\')');
    expect(bindCalled).toBe(false);
  });

  test('前导注释 + 空白的写语句仍被识别为写形态', function() {
    expect(isWriteSql('INSERT INTO t VALUES (1)')).toBe(true);
    expect(isWriteSql('  INSERT INTO t VALUES (1)')).toBe(true);
    expect(isWriteSql('-- 审计 Q3 修复\nINSERT INTO t VALUES (1)')).toBe(true);
    expect(isWriteSql('/* x */\nUPDATE t SET a = 1')).toBe(true);
    expect(isWriteSql('\n\tDELETE FROM t')).toBe(true);
    expect(isWriteSql('SELECT * FROM inserts')).toBe(false); // 首关键词是 SELECT
    expect(isWriteSql('WITH c AS (SELECT 1) SELECT * FROM c')).toBe(false);
  });

  test('query 与 execute 同形', async function() {
    var d1 = mockD1(function() {
      return { results: [{ n: 5 }], meta: { changes: 0 } };
    });
    var db = createDb(d1);
    var result = await db.query('SELECT COUNT(*) AS n FROM users');
    expect(result[0]).toEqual([{ n: 5 }]);
  });

  test('getConnection 故意抛错（交互式事务守卫）', async function() {
    var d1 = mockD1(function() { return { results: [], meta: {} }; });
    var db = createDb(d1);
    await expect(db.getConnection()).rejects.toThrow(/交互式事务不可用/);
  });

  test('params 为 null/undefined 时等价空数组', async function() {
    var d1 = mockD1(function() {
      return { results: [{ ok: 1 }], meta: {} };
    });
    var db = createDb(d1);
    var result = await db.execute('SELECT 1 AS ok', null);
    expect(result[0]).toEqual([{ ok: 1 }]);
    expect(d1.calls[0].params).toEqual([]);
  });
});
