'use strict';

/* /api/state 路由测试：GET 组装、PUT 全量保存（钳制/校验/写入语句形态） */

var app = require('../src/app');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var { chunkedInserts } = require('../src/services/state-writer');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function authedRequest(method, path, body) {
  return signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600).then(function(token) {
    var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    return { init: init, token: token };
  });
}

function stateEnv() {
  return makeEnv([
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /INSERT INTO user_profiles/, result: ok.insert(1) },
    { match: /DELETE FROM/, result: ok.update(1) },
    { match: /INSERT OR IGNORE INTO study_days/, result: ok.update(1) },
    { match: /INSERT OR IGNORE INTO learned_words/, result: ok.update(1) },
    { match: /INSERT OR IGNORE INTO achievements_unlocked/, result: ok.update(1) },
    { match: /INSERT INTO question_records/, result: ok.update(1) },
    { match: /INSERT INTO games_played/, result: ok.update(1) },
    { match: /INSERT INTO vocab_stats/, result: ok.update(1) },
    { match: /INSERT INTO grammar_stats/, result: ok.update(1) },
    { match: /INSERT INTO category_stats/, result: ok.update(1) },
    { match: /INSERT INTO test_scores/, result: ok.update(1) },
    { match: /INSERT INTO daily_xp_records/, result: ok.insert(1) },
    { match: /SELECT \* FROM user_profiles/, result: ok.select([{ data_version: 2, xp: 500, level: 6, streak: 3, nickname: 'n1', avatar_emoji: 'x', last_study_date: '2026-11-05', daily_goal: 20 }]) },
    { match: /SELECT study_date FROM study_days/, result: ok.select([{ study_date: '2026-11-05' }, { study_date: '2026-11-06' }]) },
    { match: /SELECT word FROM learned_words/, result: ok.select([{ word: 'apple' }]) },
    { match: /SELECT \* FROM question_records/, result: ok.select([{ type: 'vocab', word: 'apple', question: null, topic: null, level: null, correct: 1, xp: 5, score: null, total: null, similarity: null, word_count: null, perfect: 0, user_answer: 'a', created_at: '2026-11-06 08:00:00' }]) },
    { match: /SELECT game_type/, result: ok.select([{ game_type: 'match', played: 1 }]) },
    { match: /SELECT achievement_id/, result: ok.select([{ achievement_id: 'first_game' }]) },
    { match: /SELECT level, count FROM vocab_stats/, result: ok.select([{ level: 'beginner', count: 10 }]) },
    { match: /SELECT topic, correct, total/, result: ok.select([{ topic: 'tense', correct: 8, total: 10 }]) },
    { match: /SELECT category, count/, result: ok.select([{ category: 'food', count: 5 }]) },
    { match: /SELECT section, score/, result: ok.select([{ section: 'vocab', score: 88 }]) }
  ]);
}

describe('GET /api/state', function() {
  test('全量组装：29 键形态 + 字段映射', async function() {
    var env = stateEnv();
    var req = await authedRequest('GET', '/api/state');
    var res = await app.request('/api/state', req.init, env.env);
    expect(res.status).toBe(200);
    var state = await res.json();
    expect(Object.keys(state).length).toBe(29);
    expect(state.xp).toBe(500);
    expect(state.studyDays).toEqual(['2026-11-05', '2026-11-06']);
    expect(state.learnedWords).toEqual(['apple']);
    expect(state.questionRecords[0]).toMatchObject({ type: 'vocab', correct: true, xp: 5, userAnswer: 'a' });
    expect(state.questionRecords[0].timestamp).toBe(Date.parse('2026-11-06T08:00:00Z'));
    expect(state.gamesPlayed).toEqual({ match: true });
    expect(state.achievementUnlocked).toEqual(['first_game']);
    expect(state.vocabStats).toEqual({ beginner: 10 });
    expect(state.grammarStats).toEqual({ tense: { correct: 8, total: 10 } });
    expect(state.categoryStats).toEqual({ food: 5 });
    expect(state.testScores).toEqual({ vocab: 88 });
    expect(state.glmApiKey).toBe('');
  });
});

describe('PUT /api/state', function() {
  var validState = {
    _version: 2, xp: 120, level: 2, streak: 1,
    studyDays: ['2026-11-06'], learnedWords: ['apple', 'banana'],
    questionRecords: [{ type: 'vocab', word: 'apple', correct: true, xp: 5, timestamp: Date.now() }],
    gamesPlayed: { match: true }, achievementUnlocked: ['first_game'],
    vocabStats: { beginner: 2 }, grammarStats: { tense: { correct: 1, total: 2 } },
    categoryStats: { food: 3 }, testScores: { vocab: 90 }
  };

  test('保存成功：upsert ON CONFLICT + DELETE/INSERT 分批 batch 原子覆盖 + daily upsert', async function() {
    var env = stateEnv();
    var req = await authedRequest('PUT', '/api/state', validState);
    var res = await app.request('/api/state', req.init, env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);

    var calls = env.binding.calls;
    // profile upsert 用 SQLite ON CONFLICT 形态（独立 execute，非 batch）
    var upsert = calls.filter(function(x) { return /INSERT INTO user_profiles.*ON CONFLICT\(user_id\) DO UPDATE/.test(x.sql); });
    expect(upsert.length).toBe(1);
    // 9 张表的覆盖写入全部走 d1.batch（原子），散 execute 不再有表级 DELETE/INSERT
    var batch = env.binding.batchCalls;
    expect(calls.filter(function(x) { return x.sql.indexOf('DELETE FROM') === 0; }).length).toBe(0);
    expect(calls.filter(function(x) { return /^INSERT (OR IGNORE )?INTO (study_days|learned_words|question_records|games_played|achievements_unlocked|vocab_stats|grammar_stats|category_stats|test_scores)\b/.test(x.sql); }).length).toBe(0);
    // 9 张表各 1 条 DELETE + 1 条 INSERT（validState 各表 ≤1 行，均单语句装下）
    expect(batch.length).toBe(18);
    expect(batch.filter(function(x) { return x.sql.indexOf('DELETE FROM') === 0; }).length).toBe(9);
    // 每张表：DELETE 紧邻其 INSERT 之前（批内相邻 = 同批原子，要么全清全写要么不动）
    var tables = ['study_days', 'learned_words', 'question_records', 'games_played',
      'achievements_unlocked', 'vocab_stats', 'grammar_stats', 'category_stats', 'test_scores'];
    tables.forEach(function(t) {
      var delIdx = -1;
      for (var i = 0; i < batch.length; i++) {
        if (batch[i].sql.indexOf('DELETE FROM ' + t + ' WHERE user_id = ?') === 0) { delIdx = i; break; }
      }
      expect(delIdx).toBeGreaterThanOrEqual(0);
      expect(new RegExp('^INSERT (OR IGNORE )?INTO ' + t + '\\b').test(batch[delIdx + 1].sql)).toBe(true);
    });
    // learned_words 具体形态：INSERT OR IGNORE
    expect(batch.filter(function(x) { return /INSERT OR IGNORE INTO learned_words/.test(x.sql); }).length).toBe(1);
    // daily 统计 upsert（独立 execute）
    expect(calls.filter(function(x) { return /INSERT INTO daily_xp_records.*ON CONFLICT\(user_id, date\)/.test(x.sql); }).length).toBe(1);
  });

  test('钳制（审计 🟡-1）：xp/level/streak/dailyXp 越界收敛', async function() {
    var env = stateEnv();
    var s = Object.assign({}, validState, { xp: 99999999, level: 99999, streak: 99999, dailyXpEarned: 99999 });
    var req = await authedRequest('PUT', '/api/state', s);
    var res = await app.request('/api/state', req.init, env.env);
    expect(res.status).toBe(200);

    var upsert = env.binding.calls.filter(function(x) { return /INSERT INTO user_profiles/.test(x.sql); })[0];
    // xp → 1000000；level 上限 = floor(xp/100)+1 = 10001；streak → 3650；dailyXp → 10000
    expect(upsert.params[1]).toBe(1000000);
    expect(upsert.params[2]).toBe(10001);
    expect(upsert.params[3]).toBe(3650);
    expect(upsert.params[5]).toBe(10000);
  });

  test('level 与 xp 脱钩时压回 xp/100+1', async function() {
    var env = stateEnv();
    var s = Object.assign({}, validState, { xp: 50, level: 42 });
    var req = await authedRequest('PUT', '/api/state', s);
    await app.request('/api/state', req.init, env.env);
    var upsert = env.binding.calls.filter(function(x) { return /INSERT INTO user_profiles/.test(x.sql); })[0];
    expect(upsert.params[2]).toBe(1); // floor(50/100)+1
  });

  test('XSS 昵称 400（审计 🔴-2 旁路封堵）', async function() {
    var env = stateEnv();
    var s = Object.assign({}, validState, { nickname: '<script>x</script>' });
    var req = await authedRequest('PUT', '/api/state', s);
    var res = await app.request('/api/state', req.init, env.env);
    expect(res.status).toBe(400);
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO user_profiles/.test(x.sql); }).length).toBe(0);
  });

  test('非法头像表情 400', async function() {
    var env = stateEnv();
    var s = Object.assign({}, validState, { avatarEmoji: '<img>' });
    var req = await authedRequest('PUT', '/api/state', s);
    var res = await app.request('/api/state', req.init, env.env);
    expect(res.status).toBe(400);
  });

  test('超大批量：每批 ≤50 语句分批 batch，DELETE 与首批 INSERT 同批', async function() {
    var env = stateEnv();
    // 2550 行 ÷ 45 行/语句（90 参数 ÷ 2 列）= 57 条 INSERT，+1 DELETE = 58 语句
    // → 50 + 8 两批；首批含清表 DELETE（要么全清全写要么整批不动）
    var dates = [];
    for (var i = 0; i < 2550; i++) {
      dates.push(new Date(Date.UTC(2020, 0, 1) + i * 86400000).toISOString().slice(0, 10));
    }
    var s = Object.assign({}, validState, { studyDays: dates });
    var req = await authedRequest('PUT', '/api/state', s);
    var res = await app.request('/api/state', req.init, env.env);
    expect(res.status).toBe(200);

    var batch = env.binding.batchCalls;
    var sdInserts = batch.filter(function(x) { return /INSERT OR IGNORE INTO study_days/.test(x.sql); });
    expect(sdInserts.length).toBe(57);
    // 首批 50 条：DELETE 打头 + 49 条 INSERT；次批 8 条 INSERT（≤50 语句/批）
    expect(batch[0].sql).toBe('DELETE FROM study_days WHERE user_id = ?');
    var firstBatch = batch.slice(0, 50);
    expect(firstBatch.filter(function(x) { return x.sql.indexOf('DELETE FROM study_days') === 0; }).length).toBe(1);
    expect(firstBatch.filter(function(x) { return /INSERT OR IGNORE INTO study_days/.test(x.sql); }).length).toBe(49);
    expect(batch[50].sql.indexOf('INSERT OR IGNORE INTO study_days')).toBe(0);
    expect(batch.filter(function(x) { return /INSERT OR IGNORE INTO study_days/.test(x.sql); }).length -
      firstBatch.filter(function(x) { return /INSERT OR IGNORE INTO study_days/.test(x.sql); }).length).toBe(8);
    // 任何语句不超单语句绑定上限
    batch.forEach(function(x) { expect(x.params.length).toBeLessThanOrEqual(90); });
  });
});

describe('state-writer chunkedInserts 守卫', function() {
  test('列数 >90 → fail-fast 抛错（防 perChunk=0 死循环挂死 Worker）', function() {
    var cols = [];
    for (var i = 0; i < 91; i++) cols.push('c' + i);
    expect(function() {
      chunkedInserts('t_wide', cols, [cols.map(function() { return 1; })]);
    }).toThrow('列数超过单语句绑定上限');
  });

  test('90 列边界可用（perChunk=1，单行单语句）', function() {
    var cols = [];
    for (var i = 0; i < 90; i++) cols.push('c' + i);
    var stmts = chunkedInserts('t_edge', cols, [cols.map(function() { return 1; }), cols.map(function() { return 2; })]);
    expect(stmts.length).toBe(2); // 每语句 1 行 × 90 参数
    expect(stmts[0][1].length).toBe(90);
  });
});
