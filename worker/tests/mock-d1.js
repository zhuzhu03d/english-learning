'use strict';

/* 测试用 D1 mock：按 SQL 正则路由返回预置结果（对齐 server/tests 的
 * "mock 池 + SQL 匹配"范式，供 routes 层集成测试用）。
 * execute(sql, params) 形态由真实 shim 包装，这里直接 mock 的是 D1 binding。 */

var { createDb } = require('../src/config/database');

/**
 * @param {Array<{match: RegExp, result: Function|Object}>} routes
 *   result 为对象时直接作为 D1 run() 返回值；为函数时 (sql, params) => 返回值。
 *   未命中路由抛错（测试失败要显式，不要静默空结果）。
 */
function mockBinding(routes) {
  var calls = [];
  return {
    calls: calls,
    prepare: function(sql) {
      var stmt = {
        bind: function() {
          stmt._params = Array.prototype.slice.call(arguments);
          return stmt;
        },
        run: function() {
          var params = stmt._params || [];
          calls.push({ sql: sql, params: params });
          for (var i = 0; i < routes.length; i++) {
            if (routes[i].match.test(sql)) {
              var res = typeof routes[i].result === 'function'
                ? routes[i].result(sql, params)
                : routes[i].result;
              return Promise.resolve(res);
            }
          }
          return Promise.reject(new Error('mockBinding: 未匹配的 SQL → ' + sql));
        }
      };
      return stmt;
    }
  };
}

/* 常用结果快捷构造 */
var ok = {
  select: function(rows) { return { results: rows, meta: { changes: 0 } }; },
  insert: function(lastRowId) { return { results: [], meta: { last_row_id: lastRowId, changes: 1 } }; },
  update: function(changes) { return { results: [], meta: { changes: changes || 0 } }; }
};

/* 构造带 shim 的测试环境（app.request 的 env 参数） */
function makeEnv(routes, extraEnv) {
  var binding = mockBinding(routes);
  var env = Object.assign({
    DB: binding,
    JWT_SECRET: 'test-secret-0123456789abcdef-test-secret-0123456789abcdef',
    JWT_EXPIRY_SECONDS: '3600'
  }, extraEnv || {});
  return { env: env, binding: binding, db: createDb(binding) };
}

module.exports = { mockBinding: mockBinding, ok: ok, makeEnv: makeEnv };
