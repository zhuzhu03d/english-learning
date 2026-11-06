'use strict';

/* search 模块测试（泳道④）：各族查询的方言断言（ESCAPE '\' 单反斜杠字面量、
 * LIMIT 数字绑定、LENGTH(word)）、escapeLike 转义、globalSearch 分组聚合、
 * users 搜索、路由层 400/sanitize 对齐。
 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var SearchService = require('../src/services/search.service');
var searchRoutes = require('../src/routes/search');
var { escapeLike } = require('../src/utils/escape-like');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp(binding) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/search', searchRoutes);
  app.notFound(function(c) { return c.json({ error: '接口不存在' }, 404); });
  app.onError(function(err, c) {
    console.error('[test]', err && err.message || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return app;
}

async function authedRequest(method, pathUrl) {
  var token = await signToken({ userId: 7, username: 'alice', role: 'user' }, SECRET, 3600);
  return { method: method, headers: { Authorization: 'Bearer ' + token } };
}

function searchEnv(overrides) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /FROM vocabulary v/, result: ok.select([{ id: 1, word: 'apple', user_mastery: 0, is_favorite: 0 }]) },
    { match: /FROM vocabulary/, result: ok.select([{ word: 'apple', translation: '苹果', part_of_speech: 'n.', level: 'A1' }]) }, // getSuggestions（无别名 v）
    { match: /FROM grammar_topics/, result: ok.select([{ id: 2, title: 'tenses' }]) },
    { match: /FROM reading_passages rp/, result: ok.select([{ id: 3, title: 'A Cat', level: 'A1' }]) },
    { match: /FROM users u/, result: ok.select([{ id: 2, username: 'bob' }]) }
    /* FROM writing_topics 故意不注册：_searchWritingTopics 引用的 description/topic_type
     * 列在 019 实际表不存在（旧栈同此），Unknown column → catch → 空结果。mock 端用
     * 未命中路由的 rejection 模拟该错误路径 */
  ];
  return makeEnv([].concat(overrides || [], routes));
}

function callsMatching(env, re) {
  return env.binding.calls.filter(function(x) { return re.test(x.sql); });
}

describe('escapeLike（审计 🟡-3 不回退）', function() {
  test('转义 \\ % _', function() {
    expect(escapeLike('a%b_c\\d')).toBe('a\\%b\\_c\\\\d');
    expect(escapeLike('plain')).toBe('plain');
  });
});

describe('SearchService.searchVocabulary', function() {
  test('SQL 方言：ESCAPE 单反斜杠字面量 + 精确命中排序 + LIMIT 数字绑定', async function() {
    var env = searchEnv();
    var result = await SearchService.searchVocabulary(env.db, 7, 'Apple', { limit: 5 });
    expect(result.count).toBe(1);

    var call = callsMatching(env, /FROM vocabulary v/)[0];
    // SQLite 不做字面量转义：ESCAPE 必须是单反斜杠（旧栈 JS 四反斜杠经 MySQL 解析，
    // 落到 SQL 文本是两个反斜杠——那种形态在 SQLite 会报 ESCAPE 表达式必须单字符）
    expect(call.sql).toContain("ESCAPE '\\'");
    expect(call.sql).not.toContain("ESCAPE '\\\\'");
    expect(call.sql).toContain('LEFT JOIN user_vocabulary_list ul ON ul.word_id = v.id AND ul.user_id = ?');
    expect(call.sql).toContain('ORDER BY CASE WHEN v.word = ? THEN 0');
    expect(call.sql).toContain('v.frequency DESC LIMIT ?');
    // 绑定：[userId, %term%×3, 精确词(小写), 前缀%, limit]
    expect(call.params).toEqual([7, '%Apple%', '%Apple%', '%Apple%', 'apple', 'Apple%', 5]);
    expect(typeof call.params[call.params.length - 1]).toBe('number');
  });

  test('空查询 → { items: [], count: 0 }；limit 钳到 50', async function() {
    var env = searchEnv();
    expect(await SearchService.searchVocabulary(env.db, 7, '')).toEqual({ items: [], count: 0 });
    await SearchService.searchVocabulary(env.db, 7, 'x', { limit: 999 });
    var call = callsMatching(env, /FROM vocabulary v/)[0];
    expect(call.params[call.params.length - 1]).toBe(50);
  });
});

describe('SearchService.search（内部四族）', function() {
  test('四族分组键 + searchedTypes；writing_topics 引用不存在列时 catch 回空（旧栈同此行为）', async function() {
    var env = searchEnv();
    var result = await SearchService.search(env.db, 'apple', {
      types: ['vocabulary', 'grammar_topics', 'reading_passages', 'writing_topics'],
      limit: 20,
      userId: 7
    });
    expect(result.success).toBe(true);
    expect(result.query).toBe('apple');
    expect(Object.keys(result.results).sort()).toEqual(['grammarTopics', 'readingPassages', 'vocabulary', 'writingTopics']);
    expect(result.results.vocabulary.items).toEqual([{ id: 1, word: 'apple', user_mastery: 0, is_favorite: 0 }]);
    expect(result.results.writingTopics).toEqual({ items: [], count: 0 }); // 错误被吞、空结果（行为对齐旧栈）
    expect(result.totalResults).toBe(3);

    // reading 分片带 user join（my_score/last_read）
    var reading = callsMatching(env, /FROM reading_passages rp/)[0];
    expect(reading.sql).toContain('LEFT JOIN reading_completions rc ON rc.passage_id = rp.id AND rc.user_id = ?');
    expect(reading.params[0]).toBe(7);
    expect(reading.sql).toContain("rp.title LIKE ? ESCAPE '\\'");
  });

  test('查询超 200 字符 → error；空查询 → error 文案对齐旧栈', async function() {
    var env = searchEnv();
    expect((await SearchService.search(env.db, '', {})).error).toBe('Search query is required');
    expect((await SearchService.search(env.db, 'x'.repeat(201), {})).error).toBe('Search query too long (max 200 chars)');
  });

  test('grammar 方言：exercise_count DESC 排序', async function() {
    var env = searchEnv();
    await SearchService.search(env.db, 'tense', { types: ['grammar_topics'] });
    var call = callsMatching(env, /FROM grammar_topics/)[0];
    expect(call.sql).toContain("title LIKE ? ESCAPE '\\'");
    expect(call.sql).toContain("description LIKE ? ESCAPE '\\'");
    expect(call.sql).toContain('ORDER BY exercise_count DESC');
    expect(call.params).toEqual(['%tense%', '%tense%', 20]);
  });
});

describe('SearchService.globalSearch', function() {
  test('路由类型映射 + users 分片聚合进 totalResults', async function() {
    var env = searchEnv();
    var result = await SearchService.globalSearch(env.db, 7, 'apple', { types: ['vocabulary', 'users'], limit: 10 });
    expect(result.success).toBe(true);
    expect(result.results.users).toEqual({ items: [{ id: 2, username: 'bob' }], count: 1 });
    expect(result.totalResults).toBe(2); // vocabulary 1 + users 1
    expect(result.searchedTypes).toEqual(['vocabulary']); // users 由 searchUsers 专门处理
  });

  test('searchUsers：排除自己 + 关联 user_profiles + LIMIT 数字绑定', async function() {
    var env = searchEnv();
    await SearchService.searchUsers(env.db, 7, 'bob', { limit: 10 });
    var call = callsMatching(env, /FROM users u/)[0];
    expect(call.sql).toContain('LEFT JOIN user_profiles up ON up.user_id = u.id');
    expect(call.sql).toContain('WHERE u.id != ?');
    expect(call.sql).toContain("u.username LIKE ? ESCAPE '\\'");
    expect(call.sql).toContain("up.nickname LIKE ? ESCAPE '\\'");
    expect(call.sql).toContain('ORDER BY up.xp DESC');
    expect(call.params).toEqual([7, '%bob%', '%bob%', 10]);
  });

  test('searchUsers 错误路径：{ success:false, users:[], error:"Search failed" }', async function() {
    var env = makeEnv([]); // 无任何路由 → users 查询 reject → catch
    var result = await SearchService.searchUsers(env.db, 7, 'bob', {});
    expect(result).toEqual({ success: false, users: [], error: 'Search failed' });
  });
});

describe('SearchService.autocomplete / getSuggestions', function() {
  test('前缀匹配：escapeLike 后缀 % + LENGTH(word) ASC + LIMIT 数字绑定', async function() {
    var env = searchEnv();
    var result = await SearchService.autocomplete(env.db, 7, 'ap');
    expect(result.suggestions).toEqual(['apple']);

    var call = callsMatching(env, /LENGTH\(word\)/)[0];
    expect(call.sql).toContain('ORDER BY frequency DESC, LENGTH(word) ASC');
    expect(call.params).toEqual(['ap%', 10]);
    expect(typeof call.params[1]).toBe('number');
  });

  test('通配符输入被转义：a%b → a\\%b%（前缀形态）', async function() {
    var env = searchEnv();
    await SearchService.autocomplete(env.db, 7, 'a%b');
    var call = callsMatching(env, /LENGTH\(word\)/)[0];
    expect(call.params[0]).toBe('a\\%b%');
  });

  test('空前缀 → { suggestions: [] }', async function() {
    var env = searchEnv();
    var result = await SearchService.autocomplete(env.db, 7, '');
    expect(result).toEqual({ suggestions: [] });
  });
});

describe('Search 路由（/api/search）', function() {
  test('GET /：空 q → 400 请输入搜索内容；sanitizeInput 去 HTML 标签', async function() {
    var env = searchEnv();
    var app = buildApp(env.env.DB);

    var res400 = await app.request('/api/search?q=', await authedRequest('GET'), env.env);
    expect(res400.status).toBe(400);
    expect((await res400.json()).error).toBe('请输入搜索内容');

    await app.request('/api/search?q=' + encodeURIComponent('<b>apple</b>'), await authedRequest('GET'), env.env);
    var call = callsMatching(env, /FROM vocabulary v/)[0];
    expect(call.params[1]).toBe('%apple%'); // <b> 剥离后搜索 apple
  });

  test('GET /：types 全无效时回落全族（validTypes）；limit>30 钳回 10（参数下发断言）', async function() {
    var env = searchEnv();
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/search?q=apple&types=bogus&limit=99', await authedRequest('GET'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.searchedTypes).toEqual(['vocabulary', 'grammar_topics', 'reading_passages', 'writing_topics']);
    // 全族回落 + limit 10
    var vocab = callsMatching(env, /FROM vocabulary v/)[0];
    expect(vocab.params[vocab.params.length - 1]).toBe(10);
    expect(callsMatching(env, /FROM users u/).length).toBe(1); // users 仍被搜索（validTypes 回落）
  });

  test('GET /users：短关键词 400 文案对齐；成功返回 users+count', async function() {
    var env = searchEnv();
    var app = buildApp(env.env.DB);

    var res400 = await app.request('/api/search/users?q=a', await authedRequest('GET'), env.env);
    expect(res400.status).toBe(400);
    expect((await res400.json()).error).toBe('搜索关键词至少需要 2 个字符');

    var res = await app.request('/api/search/users?q=bob', await authedRequest('GET'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, users: [{ id: 2, username: 'bob' }], count: 1 });
  });

  test('GET /words 与 /topics：400 空关键词 + 服务透传', async function() {
    var env = searchEnv();
    var app = buildApp(env.env.DB);
    var res400 = await app.request('/api/search/words', await authedRequest('GET'), env.env);
    expect(res400.status).toBe(400);
    expect((await res400.json()).error).toBe('请提供搜索关键词');

    var res = await app.request('/api/search/words?q=apple&limit=3', await authedRequest('GET'), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).count).toBe(1);

    var resT = await app.request('/api/search/topics?q=tense', await authedRequest('GET'), env.env);
    expect((await resT.json()).items).toEqual([{ id: 2, title: 'tenses' }]); // 无 level 参数时不过滤
  });

  test('GET /passages：level/category 后置过滤；GET /autocomplete 空参返回 {suggestions:[]}', async function() {
    var env = searchEnv();
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/search/passages?q=cat&level=A2', await authedRequest('GET'), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).items).toEqual([]); // mock 行 level A1 被 A2 过滤

    var env2 = searchEnv();
    var app2 = buildApp(env2.env.DB);
    var res2 = await app2.request('/api/search/autocomplete', await authedRequest('GET'), env2.env);
    expect(await res2.json()).toEqual({ suggestions: [] });
  });
});
