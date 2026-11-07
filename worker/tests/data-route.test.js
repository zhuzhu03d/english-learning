'use strict';

/* /api/data 路由测试：export 形态 / import 覆盖 / migrate 一次性 + key 加密 + 幂等重放 / reset batch */

var app = require('../src/app');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';
var AES_KEY = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';

async function authed(method, path, body) {
  var token = await signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600);
  var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return init;
}

function dataEnv(extraRoutes) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /DELETE FROM/, result: ok.update(1) },
    { match: /INSERT|UPDATE/, result: ok.update(1) },
    { match: /SELECT \* FROM user_profiles/, result: ok.select([{ data_version: 2, xp: 300, level: 4, nickname: 'n', avatar_emoji: 'e' }]) },
    { match: /SELECT xp FROM user_profiles/, result: ok.select([{ xp: 0 }]) },
    { match: /SELECT/, result: ok.select([]) }
  ];
  // extra 路由放在最前（mock 按序首个命中生效）
  return makeEnv((extraRoutes || []).concat(routes), { AES_ENCRYPTION_KEY: AES_KEY });
}

describe('GET /api/data/export', function() {
  test('Content-Disposition 附件头 + 完整 state JSON', async function() {
    var env = dataEnv();
    var init = await authed('GET', '/api/data/export');
    var res = await app.request('/api/data/export', init, env.env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Disposition')).toMatch(/attachment; filename="english_learn_data_\d{4}-\d{2}-\d{2}\.json"/);
    var data = await res.json();
    expect(data.xp).toBe(300);
    expect(data.glmApiKey).toBe('');
  });
});

describe('POST /api/data/import', function() {
  test('导入成功：覆盖写入（无昵称列的 profile upsert）', async function() {
    var env = dataEnv();
    var init = await authed('POST', '/api/data/import', { xp: 42, level: 1, learnedWords: ['cat'], studyDays: [] });
    var res = await app.request('/api/data/import', init, env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).message).toBe('数据导入成功');
    var upsert = env.binding.calls.filter(function(x) { return /INSERT INTO user_profiles/.test(x.sql); })[0];
    // import 不带昵称/头像列：17 参数（1 user_id + 16 状态列）
    expect(upsert.params.length).toBe(17);
    expect(upsert.params[1]).toBe(42);
  });

  test('非法 body 400', async function() {
    var env = dataEnv();
    var init = await authed('POST', '/api/data/import', 'not-an-object');
    var res = await app.request('/api/data/import', init, env.env);
    expect(res.status).toBe(400);
  });
});

describe('POST /api/data/migrate', function() {
  test('已有数据（xp>0）→ 409 一次性语义', async function() {
    var env = dataEnv([
      { match: /SELECT xp FROM user_profiles/, result: ok.select([{ xp: 77 }]) }
    ]);
    var init = await authed('POST', '/api/data/migrate', { xp: 10 });
    var res = await app.request('/api/data/migrate', init, env.env);
    expect(res.status).toBe(409);
  });

  test('空号迁移成功 + glmApiKey 加密入库（异步 AES）', async function() {
    var env = dataEnv();
    var init = await authed('POST', '/api/data/migrate', {
      xp: 15, glmApiKey: 'sk-test-glm-key-abcdef',
      learnedWords: ['dog'], questionRecords: [{ type: 'vocab', correct: true }]
    });
    var res = await app.request('/api/data/migrate', init, env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).message).toBe('数据迁移成功');

    var keyUpdate = env.binding.calls.filter(function(x) { return /SET glm_api_key_enc/.test(x.sql); });
    expect(keyUpdate.length).toBe(1);
    // params = [encrypted, userId]
    expect(keyUpdate[0].params[0]).toMatch(/^[0-9a-f]{24}:[0-9a-f]{32}:[0-9a-f]+$/);
    // 增量合并：唯一 DELETE 是 question_records（无 UNIQUE，DELETE+整批重保幂等），
    // 其余表零 DELETE、全走 batch
    var dels = env.binding.batchCalls.filter(function(x) { return x.sql.indexOf('DELETE') === 0; });
    expect(dels.length).toBe(1);
    expect(dels[0].sql).toBe('DELETE FROM question_records WHERE user_id = ?');
    expect(env.binding.calls.filter(function(x) { return x.sql.indexOf('DELETE') === 0; }).length).toBe(0);
  });

  test('同载荷 migrate 两次：第二次 200 且计数不翻倍（qr 重插 + 统计表 OR IGNORE）', async function() {
    var env = dataEnv();
    var payload = {
      xp: 0, // xp=0 不触发路由层一次性 409 检查，两次都走到入库
      questionRecords: [
        { type: 'vocab', word: 'apple', correct: true },
        { type: 'grammar', topic: 'tense', correct: false },
        { type: 'writing', topic: 'email', correct: true }
      ],
      vocabStats: { beginner: 3 },
      grammarStats: { tense: { correct: 1, total: 2 } },
      categoryStats: { food: 4 },
      testScores: { vocab: 80 }
    };
    var init1 = await authed('POST', '/api/data/migrate', payload);
    var res1 = await app.request('/api/data/migrate', init1, env.env);
    expect(res1.status).toBe(200);

    var init2 = await authed('POST', '/api/data/migrate', payload);
    var res2 = await app.request('/api/data/migrate', init2, env.env);
    expect(res2.status).toBe(200);

    var batch = env.binding.batchCalls;
    // question_records：每次迁移各 DELETE 一次 + 整批重插一次（3 行 × 15 列 = 45 参数），
    // 第二次靠前置 DELETE 清旧行，行数不叠加
    var qrDeletes = batch.filter(function(x) { return x.sql.indexOf('DELETE FROM question_records WHERE user_id = ?') === 0; });
    var qrInserts = batch.filter(function(x) { return x.sql.indexOf('INSERT INTO question_records') === 0; });
    expect(qrDeletes.length).toBe(2);
    expect(qrInserts.length).toBe(2);
    expect(qrInserts[0].params.length).toBe(45);
    expect(qrInserts[1].params.length).toBe(45);
    // DELETE 与该表 INSERT 首批同批：DELETE 紧邻 INSERT 之前
    expect(batch.indexOf(qrDeletes[0])).toBe(batch.indexOf(qrInserts[0]) - 1);
    // 统计四表（有 UNIQUE 约束）：OR IGNORE 幂等，两次迁移各插一次
    ['vocab_stats', 'grammar_stats', 'category_stats', 'test_scores'].forEach(function(t) {
      var re = new RegExp('INSERT OR IGNORE INTO ' + t + ' ');
      expect(batch.filter(function(x) { return re.test(x.sql); }).length).toBe(2);
    });
  });

  test('enc: 前缀解码失败时跳过 key 不入库（审计 L2/Q9）', async function() {
    var env = dataEnv();
    var init = await authed('POST', '/api/data/migrate', { xp: 0, glmApiKey: 'enc:!!!not-base64!!!' });
    var res = await app.request('/api/data/migrate', init, env.env);
    expect(res.status).toBe(200);
    expect(env.binding.calls.filter(function(x) { return /SET glm_api_key_enc/.test(x.sql); }).length).toBe(0);
  });
});

describe('DELETE /api/data/reset', function() {
  test('单次 batch 原子重置（10 语句）+ profile 归默认', async function() {
    var env = dataEnv();
    var init = await authed('DELETE', '/api/data/reset');
    var res = await app.request('/api/data/reset', init, env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).message).toBe('数据已重置');
    // reset 走 d1.batch（原子，9 DELETE + 1 profile 归零 UPDATE），不走散 execute
    expect(env.binding.batchCalls.length).toBe(10);
    expect(env.binding.batchCalls.filter(function(x) { return x.sql.indexOf('DELETE') === 0; }).length).toBe(9);
    expect(env.binding.batchCalls[9].sql).toContain('UPDATE user_profiles');
    expect(env.binding.calls.filter(function(x) { return x.sql.indexOf('DELETE') === 0; }).length).toBe(0);
  });
});
