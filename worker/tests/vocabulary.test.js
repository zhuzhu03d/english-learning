'use strict';

/* /api/vocabulary 路由测试：mock 范式参照 state-route.test.js（mockBinding 路由 +
 * app.request + env）。覆盖：列表/详情/随机/分类/等级、个人清单 CRUD/mastery/
 * favorite/stats/due、导入（JSON/CSV）/导出、搜索/自动补全；断言 SQLite 方言
 * （INSERT OR IGNORE / LIMIT ? 数字绑定 / ESCAPE '\' / datetime('now')）与
 * XP 统一走 XpService（COALESCE 形态）；mastery XP 防刷（审计 🟡-2 同款补齐，
 * Workflow 猎扫）：到期首发才发 + 当日 50 XP 上限。 */

var { Hono } = require('hono');
var buildSmokeApp = require('../dev/smoke-app');
var vocabularyRoutes = require('../src/routes/vocabulary');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp() {
  return buildSmokeApp('test-vocab', [['/api/vocabulary', vocabularyRoutes]]);
}

function authedRequest(method, path, body) {
  return signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600).then(function(token) {
    var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    return init;
  });
}

/* 无认证请求（401 分支） */
function anonRequest(method, path, body) {
  var init = { method: method, headers: {} };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return init;
}

function wordRow(id, word) {
  return { id: id, word: word, phonetic: '/w/', part_of_speech: 'n.', definition: 'def of ' + word,
    translation: '中' + word, example_sentence: 'ex', example_translation: '例', level: 'A1',
    category: 'food', difficulty: 1, frequency: 10, created_at: '2026-11-06 08:00:00' };
}

function vocabEnv(extra) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /SELECT COUNT\(\*\) AS total FROM vocabulary v/, result: ok.select([{ total: 42 }]) },
    { match: /v\.example_sentence, v\.example_translation, v\.level,/, result: ok.select([wordRow(1, 'apple')]) },
    { match: /created_at FROM vocabulary WHERE id = \?$/, result: function(sql, params) {
      return ok.select(params[0] === 1 ? [wordRow(1, 'apple')] : []);
    } },
    { match: /ORDER BY RANDOM\(\) LIMIT \?/, result: ok.select([wordRow(2, 'bee')]) },
    { match: /GROUP BY category ORDER BY word_count/, result: ok.select([{ category: 'food', word_count: 5 }]) },
    { match: /GROUP BY level ORDER BY CASE level/, result: ok.select([{ level: 'A1', word_count: 10, min_diff: 1, max_diff: 1 }]) },
    { match: /WHERE ul\.user_id = \? GROUP BY v\.level/, result: ok.select([{ level: 'A1', learned: 3, avg_mastery: 2.1 }]) },
    { match: /SELECT id FROM vocabulary WHERE id = \?/, result: ok.select([{ id: 5 }]) },
    { match: /SELECT id FROM user_vocabulary_list WHERE user_id = \? AND word_id = \?/, result: function(sql, params) {
      return ok.select(params[1] === 5 ? [] : [{ id: 88 }]); // wordId=5 → 不存在可添加；其他 → 已存在
    } },
    { match: /INSERT OR IGNORE INTO user_profiles/, result: ok.insert(1) },
    { match: /INSERT INTO user_vocabulary_list/, result: ok.insert(77) },
    { match: /INSERT OR IGNORE INTO user_vocabulary_list/, result: ok.insert(77) },
    { match: /DELETE FROM user_vocabulary_list/, result: ok.update(1) },
    { match: /SELECT COUNT\(\*\) AS total FROM user_vocabulary_list ul/, result: ok.select([{ total: 7 }]) },
    { match: /INNER JOIN vocabulary v ON v\.id = ul\.word_id ORDER BY/, result: ok.select([{ list_id: 77, word: 'apple' }]) },
    { match: /SELECT mastery_level, ease_factor, interval, repetition_count, next_review FROM user_vocabulary_list/, result: ok.select([{ mastery_level: 1, ease_factor: 2.5, interval: 0, repetition_count: 0, next_review: null }]) },
    { match: /UPDATE user_vocabulary_list SET mastery_level/, result: ok.update(1) },
    { match: /UPDATE user_vocabulary_list SET is_favorite/, result: ok.update(1) },
    { match: /UPDATE user_profiles SET xp = COALESCE/, result: ok.update(1) },
    { match: /activity_type = 'review_word'/, result: ok.select([{ cnt: 0 }]) },
    { match: /INSERT INTO learning_activities/, result: ok.insert(3) },
    { match: /SELECT COUNT\(\*\) AS total FROM user_vocabulary_list WHERE/, result: ok.select([{ total: 12 }]) },
    { match: /SELECT mastery_level, COUNT\(\*\) AS count/, result: ok.select([{ mastery_level: 1, count: 12 }]) },
    { match: /SELECT v\.level, COUNT\(\*\) AS count/, result: ok.select([{ level: 'A1', count: 12 }]) },
    { match: /SELECT v\.category, COUNT\(\*\) AS count/, result: ok.select([{ category: 'food', count: 12 }]) },
    { match: /AS favorites FROM user_vocabulary_list/, result: ok.select([{ favorites: 3 }]) },
    { match: /AS today_reviews FROM user_vocabulary_list/, result: ok.select([{ today_reviews: 2 }]) },
    { match: /SELECT AVG\(mastery_level\)/, result: ok.select([{ avg_mastery: 2.5 }]) },
    { match: /AS due_count,/, result: ok.select([{ due_count: 1, due_tomorrow: 2, upcoming: 9, avg_ease: 2.5, avg_interval: 1.2, total_repetitions: 30 }]) },
    { match: /AS active_days FROM user_vocabulary_list/, result: ok.select([{ active_days: 5 }]) },
    { match: /AS date, COUNT\(\*\) AS reviews/, result: ok.select([{ date: '2026-11-05', reviews: 2, correct: 1 }]) },
    { match: /FROM srs_schedule srs JOIN vocabulary v/, result: ok.select([{ word_id: 1, word: 'apple', mastery_level: 2 }]) },
    { match: /LEFT JOIN srs_schedule srs ON/, result: ok.select([{ word_id: 2, word: 'bee', mastery_level: 1 }]) },
    { match: /SELECT id, word FROM vocabulary WHERE word IN/, result: ok.select([{ id: 5, word: 'apple' }]) },
    { match: /INSERT INTO vocabulary /, result: ok.insert(50) },
    { match: /FROM user_vocabulary_list ul INNER JOIN vocabulary v ON v\.id = ul\.word_id WHERE ul\.user_id = \? ORDER BY ul\.added_at ASC/, result: ok.select([{ word: 'apple', phonetic: '/w/', part_of_speech: 'n.', definition: 'd', translation: '中', level: 'A1', category: 'food', example_sentence: 'ex' }]) },
    { match: /FROM vocabulary v LEFT JOIN user_vocabulary_list ul/, result: ok.select([{ id: 1, word: 'apple', user_mastery: 2, is_favorite: 0 }]) },
    { match: /WHERE word LIKE \? ESCAPE '\\' ORDER BY CASE WHEN word = \?/, result: ok.select([{ id: 1, word: 'apple', translation: '中', phonetic: '/w/', level: 'A1' }]) }
  ];
  if (extra) { routes = extra.concat(routes); }
  return makeEnv(routes);
}

describe('认证门', function() {
  test('无 token → 401', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary', anonRequest('GET', '/'), env.env);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('未提供认证令牌');
  });
});

describe('GET /api/vocabulary（词库列表）', function() {
  test('happy path：分页形态 + LIMIT ? OFFSET ? 数字绑定', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary?page=2&limit=5&level=A1&category=food&search=app&sortBy=word&sortOrder=asc', await authedRequest('GET', '/api/vocabulary'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.words).toHaveLength(1);
    expect(body.pagination).toEqual({ page: 2, limit: 5, total: 42, totalPages: 9 });

    var list = env.binding.calls.filter(function(x) { return /v\.example_sentence, v\.example_translation, v\.level,/.test(x.sql); });
    expect(list).toHaveLength(1);
    // 注：旧栈 sortOrder=asc 实际无效（路由归一为大写 'ASC'，服务比较小写 'asc' 永假 → 恒 DESC），
    // 移植逐字保留该行为
    expect(list[0].sql).toContain('ORDER BY v.word DESC, v.word ASC LIMIT ? OFFSET ?');
    // 数字绑定：尾参是 number 类型（D1 原生支持，旧栈 mysql2 的 ER_WRONG_ARGUMENTS 缺陷不复存在）
    expect(list[0].params.slice(-2)).toEqual([5, 5]);
    expect(typeof list[0].params[list[0].params.length - 1]).toBe('number');
    // 审计 🟡-3：LIKE 转义 + ESCAPE '\'（SQLite 单反斜杠字面量）
    expect(list[0].sql).toContain("LIKE ? ESCAPE '\\'");
    var term = list[0].params.filter(function(p) { return p === '%app%'; });
    expect(term).toHaveLength(3);
  });

  test('非法等级 → 400 逐字文案', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary?level=Z9', await authedRequest('GET', '/api/vocabulary'), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('无效的等级，可选值: A1, A2, B1, B2, C1, C2');
    expect(env.binding.calls.filter(function(x) { return /FROM vocabulary v/.test(x.sql); })).toHaveLength(0);
  });

  test('非法排序字段 → 400 逐字文案', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary?sortBy=hack', await authedRequest('GET', '/api/vocabulary'), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('无效的排序字段，可选值: word, level, category, difficulty, created_at, frequency');
  });

  test('无认证 → 401', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary', anonRequest('GET', '/'), env.env);
    expect(res.status).toBe(401);
  });
});

describe('GET /api/vocabulary/:id（详情）', function() {
  test('存在 → 200 全字段', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/1', await authedRequest('GET', '/api/vocabulary/1'), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).word).toBe('apple');
  });

  test('不存在 → 404 单词不存在', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/99999', await authedRequest('GET', '/api/vocabulary/99999'), env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('单词不存在');
  });

  test('非数字 ID → 400', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/abc', await authedRequest('GET', '/api/vocabulary/abc'), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('无效的单词 ID');
  });
});

describe('GET /api/vocabulary/random', function() {
  test('quiz 模式：RANDOM() 方言 + 响应形态', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/random?count=5&mode=quiz&excludeLearned=true', await authedRequest('GET', '/api/vocabulary/random'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.mode).toBe('quiz');
    expect(body.count).toBe(1);
    expect(body.words[0].word).toBe('bee');
    var calls = env.binding.calls.filter(function(x) { return /ORDER BY RANDOM\(\)/.test(x.sql); });
    expect(calls).toHaveLength(1);
    expect(calls[0].sql).toContain('id NOT IN (SELECT word_id FROM user_vocabulary_list WHERE user_id = ?)');
    expect(calls[0].params).toEqual([1, 5]); // userId 绑定 + count 数字绑定
  });

  test('review 模式：SRS due 词优先，不足随机补齐', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/random?count=10&mode=review', await authedRequest('GET', '/api/vocabulary/random'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.mode).toBe('review');
    // 1 个 due 词（srs_schedule）+ 1 个新词（user_vocabulary_list 未入 srs）+ 1 个随机补齐
    expect(body.count).toBe(3);
    expect(env.binding.calls.filter(function(x) { return /next_review_date <= datetime\('now'\)/.test(x.sql); })).toHaveLength(1);
  });
});

describe('GET /api/vocabulary/categories & /levels', function() {
  test('categories：分组计数', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/categories', await authedRequest('GET', '/api/vocabulary/categories'), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).categories[0]).toEqual({ category: 'food', word_count: 5 });
  });

  test('levels：FIELD → CASE 方言 + userProgress 挂载', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/levels', await authedRequest('GET', '/api/vocabulary/levels'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.levels[0].level).toBe('A1');
    expect(body.levels[0].userProgress).toEqual({ level: 'A1', learned: 3, avg_mastery: 2.1 });
    expect(env.binding.calls.filter(function(x) { return /ORDER BY CASE level WHEN 'A1'/.test(x.sql); })).toHaveLength(1);
  });
});

describe('POST /api/vocabulary/my-list（添加）', function() {
  test('happy：201 + listId + INSERT OR IGNORE INTO user_profiles 兜底', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list', await authedRequest('POST', '/api/vocabulary/my-list', { wordId: 5 }), env.env);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ message: '已添加到词汇表', listId: 77 });
    expect(env.binding.calls.filter(function(x) { return /INSERT OR IGNORE INTO user_profiles/.test(x.sql); })).toHaveLength(1);
    var ins = env.binding.calls.filter(function(x) { return /INSERT INTO user_vocabulary_list/.test(x.sql); })[0];
    expect(ins.sql).toContain("datetime('now')"); // NOW() 方言
    expect(ins.params).toEqual([1, 5]);
  });

  test('重复添加 → 409 该单词已在你的词汇表中', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list', await authedRequest('POST', '/api/vocabulary/my-list', { wordId: 6 }), env.env);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('该单词已在你的词汇表中');
  });

  test('词不存在 → 404 单词不存在', async function() {
    var env = vocabEnv([{ match: /SELECT id FROM vocabulary WHERE id = \?/, result: ok.select([]) }]);
    var res = await buildApp().request('/api/vocabulary/my-list', await authedRequest('POST', '/api/vocabulary/my-list', { wordId: 5 }), env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('单词不存在');
  });

  test('非法 body → 400 请提供有效的单词 ID', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list', await authedRequest('POST', '/api/vocabulary/my-list', {}), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('请提供有效的单词 ID');
  });
});

describe('DELETE /api/vocabulary/my-list/:wordId', function() {
  test('happy → 200 已从词汇表移除', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list/5', await authedRequest('DELETE', '/api/vocabulary/my-list/5'), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).message).toBe('已从词汇表移除');
  });

  test('不在清单 → 404', async function() {
    var env = vocabEnv([{ match: /DELETE FROM user_vocabulary_list/, result: ok.update(0) }]);
    var res = await buildApp().request('/api/vocabulary/my-list/5', await authedRequest('DELETE', '/api/vocabulary/my-list/5'), env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('该单词不在你的词汇表中');
  });
});

describe('GET /api/vocabulary/my-list（个人清单）', function() {
  test('happy：联表形态 + LIMIT/OFFSET 数字绑定 + 过滤', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list?page=1&limit=10&masteryLevel=2&favorites=true&sortBy=word', await authedRequest('GET', '/api/vocabulary/my-list'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.pagination).toEqual({ page: 1, limit: 10, total: 7, totalPages: 1 });
    expect(body.words[0].word).toBe('apple');
    var list = env.binding.calls.filter(function(x) { return /ul\.id AS list_id, ul\.mastery_level/.test(x.sql); });
    expect(list[0].sql).toContain('ul.is_favorite = 1');
    expect(list[0].sql).toContain('ORDER BY v.word DESC LIMIT ? OFFSET ?');
    expect(list[0].params.slice(-2)).toEqual([10, 0]);
    expect(list[0].params[0]).toBe(1); // userId
    expect(list[0].params[1]).toBe(2); // masteryLevel
  });
});

describe('PUT /api/vocabulary/my-list/:wordId/mastery（SRS 整合）', function() {
  test('happy：SM-2 状态更新 + XP 走 XpService（COALESCE 形态）+ activity 日志', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list/5/mastery', await authedRequest('PUT', '/api/vocabulary/my-list/5/mastery', { masteryLevel: 3, isCorrect: true }), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.message).toBe('掌握等级已更新');
    // quality=5，初始 {interval:0, repetition:0, ef:2.5} → interval 1, rep 1, EF 2.6；mastery → 2
    expect(body.masteryLevel).toBe(2);
    expect(body.xpEarned).toBe(5);
    expect(body.srs).toEqual({ nextReview: body.srs.nextReview, interval: 1, easeFactor: 2.6, repetitionCount: 1 });
    expect(typeof body.srs.nextReview).toBe('string');

    var upd = env.binding.calls.filter(function(x) { return /UPDATE user_vocabulary_list SET mastery_level/.test(x.sql); })[0];
    expect(upd.sql).toContain("last_reviewed_at = datetime('now')");
    expect(upd.sql).toContain('CASE WHEN last_streak_correct = 1');
    expect(upd.params).toEqual([2, 2.6, 1, 1, body.srs.nextReview, 1, 1, 5]);
    // XP 统一走 XpService：COALESCE 形态 + [5,5,userId]
    var xp = env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp = COALESCE\(xp, 0\) \+ \?/.test(x.sql); })[0];
    expect(xp).toBeDefined();
    expect(xp.params).toEqual([5, 5, 1]);
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO learning_activities/.test(x.sql); })).toHaveLength(1);
  });

  test('masteryLevel 越界 → 400 逐字文案', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list/5/mastery', await authedRequest('PUT', '/api/vocabulary/my-list/5/mastery', { masteryLevel: 9 }), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('掌握等级必须在 1-5 之间');
  });

  test('到期首发判定（审计 🟡-2 同款补齐）：next_review 未到期 → 仍更新 SRS 但 xpEarned=0 不发 XP', async function() {
    var env = vocabEnv([
      { match: /SELECT mastery_level, ease_factor, interval, repetition_count, next_review FROM/, result: ok.select([{ mastery_level: 1, ease_factor: 2.5, interval: 0, repetition_count: 0, next_review: '2030-01-01 00:00:00' }]) }
    ]);
    var res = await buildApp().request('/api/vocabulary/my-list/5/mastery', await authedRequest('PUT', '/api/vocabulary/my-list/5/mastery', { masteryLevel: 3, isCorrect: true }), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.masteryLevel).toBe(2); // SRS 照常更新
    expect(body.xpEarned).toBe(0); // 复习巩固不发 XP
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp = COALESCE/.test(x.sql); })).toHaveLength(0);
    // activity 日志照落，记录实际 xpEarned=0
    var act = env.binding.calls.filter(function(x) { return /INSERT INTO learning_activities/.test(x.sql); })[0];
    expect(act.params[4]).toContain('"xpEarned":0');
  });

  test('next_review 已到期 → 正常发 XP（到期首发口径）', async function() {
    var past = new Date(Date.now() - 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ');
    var env = vocabEnv([
      { match: /SELECT mastery_level, ease_factor, interval, repetition_count, next_review FROM/, result: ok.select([{ mastery_level: 1, ease_factor: 2.5, interval: 0, repetition_count: 0, next_review: past }]) }
    ]);
    var res = await buildApp().request('/api/vocabulary/my-list/5/mastery', await authedRequest('PUT', '/api/vocabulary/my-list/5/mastery', { masteryLevel: 3, isCorrect: true }), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).xpEarned).toBe(5);
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp = COALESCE/.test(x.sql); })).toHaveLength(1);
  });

  test('每日 mastery XP 上限 50（审计 🟡-2 同款补齐）：当日已复习 10 次（×5=50）→ xpEarned=0 不发', async function() {
    var env = vocabEnv([
      { match: /activity_type = 'review_word'/, result: ok.select([{ cnt: 10 }]) }
    ]);
    var res = await buildApp().request('/api/vocabulary/my-list/5/mastery', await authedRequest('PUT', '/api/vocabulary/my-list/5/mastery', { masteryLevel: 3, isCorrect: true }), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.masteryLevel).toBe(2); // SRS 照常更新
    expect(body.xpEarned).toBe(0);
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp = COALESCE/.test(x.sql); })).toHaveLength(0);
    // 封顶口径：COUNT 当日 review_word，cutoff 为北京日界绑定参数
    var countCall = env.binding.calls.filter(function(x) { return /activity_type = 'review_word'/.test(x.sql); })[0];
    expect(countCall.sql).toContain('created_at >= ?');
    expect(countCall.sql).not.toMatch(/date\('now'\)|CURDATE|NOW\(\)/);
    expect(countCall.params[1]).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  test('未达上限：当日第 10 次复习（×5=45）仍发 XP', async function() {
    var env = vocabEnv([
      { match: /activity_type = 'review_word'/, result: ok.select([{ cnt: 9 }]) }
    ]);
    var res = await buildApp().request('/api/vocabulary/my-list/5/mastery', await authedRequest('PUT', '/api/vocabulary/my-list/5/mastery', { masteryLevel: 3, isCorrect: true }), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).xpEarned).toBe(5);
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp = COALESCE/.test(x.sql); })).toHaveLength(1);
  });

  test('单词不在清单 → 404', async function() {
    var env = vocabEnv([{ match: /SELECT mastery_level, ease_factor, interval, repetition_count, next_review FROM/, result: ok.select([]) }]);
    var res = await buildApp().request('/api/vocabulary/my-list/5/mastery', await authedRequest('PUT', '/api/vocabulary/my-list/5/mastery', { masteryLevel: 3 }), env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('该单词不在你的词汇表中，请先添加');
  });
});

describe('PUT /api/vocabulary/my-list/:wordId/favorite', function() {
  test('true → 已添加到收藏，绑定 1/0', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list/5/favorite', await authedRequest('PUT', '/api/vocabulary/my-list/5/favorite', { isFavorite: true }), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已添加到收藏', isFavorite: true });
    var upd = env.binding.calls.filter(function(x) { return /UPDATE user_vocabulary_list SET is_favorite/.test(x.sql); })[0];
    expect(upd.params).toEqual([1, 1, 5]);
  });

  test('false → 已取消收藏', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list/5/favorite', await authedRequest('PUT', '/api/vocabulary/my-list/5/favorite', { isFavorite: false }), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).message).toBe('已取消收藏');
  });
});

describe('GET /api/vocabulary/my-list/stats', function() {
  test('happy：全键形态 + date(\'now\')/datetime 方言', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list/stats', await authedRequest('GET', '/api/vocabulary/my-list/stats'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(Object.keys(body).sort()).toEqual([
      'activeDaysLast30', 'averageMastery', 'byCategory', 'byLevel', 'byMasteryLevel',
      'favorites', 'reviewCalendar', 'srs', 'todayReviews', 'totalWords'
    ]);
    expect(body.totalWords).toBe(12);
    expect(body.averageMastery).toBe(2.5);
    expect(body.srs).toEqual({ dueNow: 1, dueTomorrow: 2, upcoming: 9, averageEaseFactor: 2.5, averageInterval: 1, totalRepetitions: 30 });
    expect(env.binding.calls.filter(function(x) { return /date\(last_reviewed_at\) = date\('now'\)/.test(x.sql); })).toHaveLength(1);
    expect(env.binding.calls.filter(function(x) { return /datetime\('now', '\+1 day'\)/.test(x.sql); })).toHaveLength(1);
    expect(env.binding.calls.filter(function(x) { return /date\('now', '-30 days'\)/.test(x.sql); })).toHaveLength(2);
  });
});

describe('GET /api/vocabulary/my-list/due（SRS 待复习）', function() {
  test('happy：due 词 + 新词补齐', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/my-list/due?limit=5', await authedRequest('GET', '/api/vocabulary/my-list/due'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.totalCount).toBe(2);
    expect(body.message).toBe('2 words due for review');
    expect(env.binding.calls.filter(function(x) { return /next_review_date <= datetime\('now'\)/.test(x.sql); })).toHaveLength(1);
  });
});

describe('POST /api/vocabulary/import', function() {
  test('happy：字符串查 id + 数字直入 + INSERT OR IGNORE 方言', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/import', await authedRequest('POST', '/api/vocabulary/import', { words: ['apple', 5, 'zzznotexist'] }), env.env);
    expect(res.status).toBe(201);
    var body = await res.json();
    expect(body.imported).toBe(2);
    expect(body.skipped).toBe(1);
    expect(body.errors).toEqual([{ word: 'zzznotexist', reason: '词汇库中不存在该单词' }]);
    expect(body.message).toBe('已导入 2 个单词（跳过 1 个）');
    expect(env.binding.calls.filter(function(x) { return /INSERT OR IGNORE INTO user_vocabulary_list/.test(x.sql); })).toHaveLength(2);
  });

  test('空列表 → 400；超 200 → 400', async function() {
    var env = vocabEnv();
    var r1 = await buildApp().request('/api/vocabulary/import', await authedRequest('POST', '/api/vocabulary/import', { words: [] }), env.env);
    expect(r1.status).toBe(400);
    expect((await r1.json()).error).toBe('请提供要导入的单词列表');
    var words = [];
    for (var i = 0; i < 201; i++) { words.push(i + 1); }
    var r2 = await buildApp().request('/api/vocabulary/import', await authedRequest('POST', '/api/vocabulary/import', { words: words }), env.env);
    expect(r2.status).toBe(400);
    expect((await r2.json()).error).toBe('单次最多导入 200 个单词');
  });

  test('对象词条且词库无此词 → 单独 INSERT 创建 vocabulary', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/import', await authedRequest('POST', '/api/vocabulary/import', { words: [{ word: 'freshword', definition: 'd', translation: '新词' }] }), env.env);
    expect(res.status).toBe(201);
    var ins = env.binding.calls.filter(function(x) { return /INSERT INTO vocabulary /.test(x.sql); })[0];
    expect(ins).toBeDefined();
    expect(ins.params).toEqual(['freshword', 'd', '新词', 'noun', 'A2', 'general']);
  });

  test('投毒防护：XSS/超长/非法 level 词条 → skipped + 原因收集，不炸整批；正常词条入库', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/import', await authedRequest('POST', '/api/vocabulary/import', {
      words: [
        { word: '<script>alert(1)</script>', definition: 'xss' },   // word 非法字符
        { word: 'a'.repeat(101), definition: 'too long' },          // word 超 100
        { word: 'longdef', definition: 'x'.repeat(501) },           // definition 超 500
        { word: 'badlevel', level: 'Z9' },                          // 非法 level
        { word: '' },                                               // word 必填
        { word: 'goodword', definition: 'd', translation: '好词', level: 'B1' } // 合法
      ]
    }), env.env);
    expect(res.status).toBe(201);
    var body = await res.json();
    expect(body.imported).toBe(1);
    expect(body.skipped).toBe(5);
    expect(body.errors).toEqual([
      { word: '<script>alert(1)</script>', reason: 'word 含非法字符' },
      { word: 'a'.repeat(100), reason: 'word 超过 100 字符' }, // 回显截断至 100
      { word: 'longdef', reason: 'definition 超过 500 字符' },
      { word: 'badlevel', reason: 'level 非法（可选 A1/A2/B1/B2/C1/C2）' },
      { word: '', reason: 'word 必填' }
    ]);
    // 仅合法词条入库（复用 CSV 路径同款白名单与 trim 口径）
    var ins = env.binding.calls.filter(function(x) { return /INSERT INTO vocabulary /.test(x.sql); });
    expect(ins).toHaveLength(1);
    expect(ins[0].params).toEqual(['goodword', 'd', '好词', 'noun', 'B1', 'general']);
  });
});

describe('POST /api/vocabulary/import/csv', function() {
  test('happy：CSV 解析入库', async function() {
    var env = vocabEnv();
    var csv = 'word,definition,translation\napple,a fruit,苹果';
    var res = await buildApp().request('/api/vocabulary/import/csv', await authedRequest('POST', '/api/vocabulary/import/csv', { csvContent: csv }), env.env);
    expect(res.status).toBe(201);
    var body = await res.json();
    expect(body.message).toBe('CSV 导入完成');
    expect(body.totalParsed).toBe(1);
    expect(body.validCount).toBe(1);
    expect(body.imported).toBe(1);
  });

  test('无效行 → 400 没有找到有效的词汇数据 + invalidRows', async function() {
    var env = vocabEnv();
    var csv = 'word,definition,translation\napple,,苹果'; // 缺 definition
    var res = await buildApp().request('/api/vocabulary/import/csv', await authedRequest('POST', '/api/vocabulary/import/csv', { csvContent: csv }), env.env);
    expect(res.status).toBe(400);
    var body = await res.json();
    expect(body.error).toBe('没有找到有效的词汇数据');
    expect(body.invalidRows[0].reason).toBe('Missing definition');
  });

  test('空内容 → 400 请提供 CSV 内容', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/import/csv', await authedRequest('POST', '/api/vocabulary/import/csv', { csvContent: '  ' }), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('请提供 CSV 内容');
  });
});

describe('GET /api/vocabulary/export/csv', function() {
  test('有词 → CSV 响应头 + 内容', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/export/csv', await authedRequest('GET', '/api/vocabulary/export/csv'), env.env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/csv; charset=utf-8');
    expect(res.headers.get('Content-Disposition')).toContain('attachment; filename=vocabulary_');
    var text = await res.text();
    expect(text.split('\n')[0]).toBe('word,phonetic,part_of_speech,definition,translation,level,category,example_sentence');
  });

  test('空清单 → JSON 提示', async function() {
    var env = vocabEnv([{ match: /FROM user_vocabulary_list ul INNER JOIN vocabulary v ON v\.id = ul\.word_id WHERE ul\.user_id = \? ORDER BY ul\.added_at ASC/, result: ok.select([]) }]);
    var res = await buildApp().request('/api/vocabulary/export/csv', await authedRequest('GET', '/api/vocabulary/export/csv'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '词汇表为空，无法导出', csvContent: '' });
  });
});

describe('GET /api/vocabulary/search & /autocomplete', function() {
  test('search：ESCAPE 方言 + 精确/前缀排序绑定', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/search?q=app', await authedRequest('GET', '/api/vocabulary/search'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.count).toBe(1);
    expect(body.items[0].user_mastery).toBe(2);
    var call = env.binding.calls.filter(function(x) { return /FROM vocabulary v LEFT JOIN user_vocabulary_list ul/.test(x.sql); })[0];
    expect(call.sql).toContain("LIKE ? ESCAPE '\\'");
    expect(call.params).toEqual([1, '%app%', '%app%', '%app%', 'app', 'app%', 20]);
  });

  test('search：空 q → 400 请输入搜索内容', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/search?q=', await authedRequest('GET', '/api/vocabulary/search'), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('请输入搜索内容');
  });

  test('autocomplete：前缀绑定 + ESCAPE 方言（两个 LIKE 成对转义）', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/autocomplete?q=ap', await authedRequest('GET', '/api/vocabulary/autocomplete'), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).suggestions).toHaveLength(1);
    var call = env.binding.calls.filter(function(x) { return /WHERE word LIKE \? ESCAPE/.test(x.sql); })[0];
    expect(call.params).toEqual(['ap%', 'ap', 'ap%']);
    // WHERE 前缀 LIKE 与 ORDER BY CASE 内前缀排序 LIKE 均带 ESCAPE '\'
    expect(call.sql.split("ESCAPE '\\'").length - 1).toBe(2);
  });

  test('autocomplete：q 含通配符按字面查找（escapeLike 转义，不命中正常词）', async function() {
    var env = vocabEnv();
    var r1 = await buildApp().request('/api/vocabulary/autocomplete?q=' + encodeURIComponent('%'), await authedRequest('GET', '/api/vocabulary/autocomplete'), env.env);
    expect(r1.status).toBe(200);
    var call1 = env.binding.calls.filter(function(x) { return /WHERE word LIKE \? ESCAPE/.test(x.sql); })[0];
    expect(call1.params[0]).toBe('\\%%'); // \%% → 字面 % 前缀匹配，非全表通配
    expect(call1.params[1]).toBe('%');
    var r2 = await buildApp().request('/api/vocabulary/autocomplete?q=' + encodeURIComponent('_'), await authedRequest('GET', '/api/vocabulary/autocomplete'), env.env);
    expect(r2.status).toBe(200);
    var call2 = env.binding.calls.filter(function(x) { return /WHERE word LIKE \? ESCAPE/.test(x.sql); })[1];
    expect(call2.params[0]).toBe('\\_%'); // \_% → 字面 _ 前缀，非单字任意
  });

  test('autocomplete：空 q → { suggestions: [] } 不查库', async function() {
    var env = vocabEnv();
    var res = await buildApp().request('/api/vocabulary/autocomplete', await authedRequest('GET', '/api/vocabulary/autocomplete'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ suggestions: [] });
    expect(env.binding.calls.filter(function(x) { return /WHERE word LIKE \?/.test(x.sql); })).toHaveLength(0);
  });
});

describe('种子脚本方言钉死', function() {
  test('seed-games.js 生成 ON CONFLICT upsert（SQLite 方言）', function() {
    var fs = require('fs');
    var path = require('path');
    var src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'seed-games.js'), 'utf8');
    expect(src).toContain('ON CONFLICT(id) DO UPDATE SET name_cn=excluded.name_cn');
    expect(src).toContain('ON CONFLICT(code) DO UPDATE SET name=excluded.name');
  });
});
