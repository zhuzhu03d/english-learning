'use strict';

/* social 模块测试（泳道⑥ Wave 2）：路由层 + 服务层帖子方法。
 * 覆盖：关注/取关/粉丝列表/公开资料/搜索/学习动态流（旧栈已挂载端点逐字对齐）、
 * 发帖/点赞（幂等 toggle）/评论流（本次补全新增端点）、跨用户 404 隔离。
 * 方言断言：datetime('now') 入库、LIMIT/OFFSET 数字绑定、LIKE ESCAPE '\' 转义。
 */

var { Hono } = require('hono');
var fs = require('fs');
var path = require('path');
var { makeEnv, mockBinding, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var SocialService = require('../src/services/social.service');
var socialRoutes = require('../src/routes/social');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

var migrationSql = fs.readFileSync(
  path.join(__dirname, '..', 'migrations', '0024_social_completion.sql'),
  'utf8'
);

function buildApp(binding) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/social', socialRoutes);
  app.notFound(function(c) { return c.json({ error: '接口不存在' }, 404); });
  app.onError(function(err, c) {
    console.error('[test]', err && err.message || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return app;
}

async function authedRequest(method, pathUrl, body) {
  var token = await signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600);
  var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return init;
}

/* 基础 mock 路由：认证会话 + 关注/资料/帖子常用 SQL（overrides 优先命中） */
function socialEnv(overrides) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /SELECT id FROM users WHERE id = \?$/, result: ok.select([{ id: 2 }]) },
    { match: /SELECT id FROM user_follows WHERE follower_id = \? AND following_id = \?/, result: ok.select([]) },
    { match: /INSERT INTO user_follows/, result: ok.insert(1) },
    { match: /DELETE FROM user_follows/, result: ok.update(1) },
    { match: /SELECT COUNT\(\*\) as total FROM user_follows/, result: ok.select([{ total: 3 }]) },
    { match: /SELECT u\.id, u\.username, p\.nickname, p\.avatar_emoji, f\.created_at/, result: ok.select([
      { id: 2, username: 'bob', nickname: 'Bob', avatar_emoji: 'tiger', followed_at: '2026-11-06 08:00:00' }
    ]) },
    { match: /SELECT u\.id, u\.username, u\.created_at, p\.nickname/, result: ok.select([
      { id: 2, username: 'bob', created_at: '2026-01-01 00:00:00', nickname: 'Bob', avatar_emoji: 'tiger', xp: 100, level: 2, streak: 3, profile_public: 1, anonymous_leaderboard: 0 }
    ]) },
    { match: /SELECT COALESCE\(SUM\(xp_earned\), 0\)/, result: ok.select([{ total_xp: 55, study_days: 4 }]) },
    { match: /SELECT u\.id, u\.username, p\.nickname, p\.avatar_emoji, p\.profile_public/, result: ok.select([
      { id: 2, username: 'bob', nickname: 'Bob', avatar_emoji: 'tiger', profile_public: 1 }
    ]) },
    { match: /SELECT following_id FROM user_follows WHERE follower_id = \?$/, result: ok.select([{ following_id: 2 }]) },
    { match: /SELECT COUNT\(\*\) as total FROM posts/, result: ok.select([{ total: 1 }]) },
    { match: /SELECT p\.\*, u\.username/, result: ok.select([
      { id: 101, user_id: 2, content: 'hello', post_type: 'text', image_url: null, metadata: null, created_at: '2026-11-06 08:00:00', username: 'bob', nickname: 'Bob', avatar_emoji: 'tiger', avatar_url: null, like_count: 1, comment_count: 2, liked_by_me: null }
    ]) },
    { match: /INSERT INTO posts/, result: ok.insert(101) },
    { match: /UPDATE user_profiles SET xp/, result: ok.update(1) },
    { match: /SELECT id FROM likes/, result: ok.select([]) },
    { match: /INSERT INTO likes/, result: ok.insert(6) },
    { match: /DELETE FROM likes/, result: ok.update(1) },
    { match: /SELECT user_id FROM posts WHERE id = \?/, result: ok.select([{ user_id: 2 }]) },
    { match: /INSERT INTO notifications/, result: ok.insert(8) },
    { match: /INSERT INTO comments/, result: ok.insert(201) },
    { match: /SELECT COUNT\(\*\) as total FROM comments/, result: ok.select([{ total: 2 }]) },
    { match: /SELECT c\.id, c\.post_id/, result: ok.select([
      { id: 201, post_id: 101, user_id: 2, content: 'nice', created_at: '2026-11-06 09:00:00', username: 'bob', nickname: 'Bob', avatar_emoji: 'tiger' }
    ]) }
  ];
  return makeEnv([].concat(overrides || [], routes));
}

describe('0024 migration 表对齐', function() {
  test('翻译 010 + 补齐 posts/likes/comments/conversations/messages/study_groups/group_members', function() {
    expect(migrationSql).toContain('ALTER TABLE user_profiles ADD COLUMN profile_public');
    ['user_follows', 'posts', 'likes', 'comments', 'conversations', 'messages', 'study_groups', 'group_members'].forEach(function(t) {
      expect(migrationSql).toContain('CREATE TABLE IF NOT EXISTS ' + t);
    });
    // 010 的 UNIQUE(follower_id, following_id) 与 likes 幂等 UNIQUE 保留
    expect(migrationSql).toContain('UNIQUE (follower_id, following_id)');
    expect(migrationSql).toContain('UNIQUE (user_id, post_id)');
    expect(migrationSql).toContain('UNIQUE (user1_id, user2_id)');
    // 服务层 SQL 引用的关键列存在
    ['post_type', 'image_url', 'metadata'].forEach(function(col) {
      expect(migrationSql).toContain(col);
    });
    expect(migrationSql).toContain('message_type');
    expect(migrationSql).toContain('is_deleted');
    expect(migrationSql).toContain('CHECK (message_type IN');
  });
});

describe('关注 / 取关', function() {
  test('POST /follow/:userId 成功 → { message: 关注成功 }', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/social/follow/2');
    var res = await app.request('/api/social/follow/2', req, env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '关注成功' });
    var ins = env.binding.calls.filter(function(x) { return /INSERT INTO user_follows/.test(x.sql); })[0];
    expect(ins.params).toEqual([1, 2]);
  });

  test('关注自己 → 400 不能关注自己；目标不存在 → 404 用户不存在', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/social/follow/1');
    var res = await app.request('/api/social/follow/1', req, env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('不能关注自己');

    var env2 = socialEnv([{ match: /SELECT id FROM users WHERE id = \?$/, result: ok.select([]) }]);
    var app2 = buildApp(env2.binding);
    var req2 = await authedRequest('POST', '/api/social/follow/99');
    var res2 = await app2.request('/api/social/follow/99', req2, env2.env);
    expect(res2.status).toBe(404);
    expect((await res2.json()).error).toBe('用户不存在');
  });

  test('重复关注 → 409 已经关注了该用户', async function() {
    var env = socialEnv([{ match: /SELECT id FROM user_follows WHERE follower_id = \? AND following_id = \?/, result: ok.select([{ id: 5 }]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/social/follow/2');
    var res = await app.request('/api/social/follow/2', req, env.env);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('已经关注了该用户');
  });

  test('DELETE /follow/:userId 成功 / 未关注 → 404 未关注该用户', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('DELETE', '/api/social/follow/2');
    var res = await app.request('/api/social/follow/2', req, env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已取消关注' });

    var env2 = socialEnv([{ match: /DELETE FROM user_follows/, result: ok.update(0) }]);
    var app2 = buildApp(env2.binding);
    var req2 = await authedRequest('DELETE', '/api/social/follow/2');
    var res2 = await app2.request('/api/social/follow/2', req2, env2.env);
    expect(res2.status).toBe(404);
    expect((await res2.json()).error).toBe('未关注该用户');
  });
});

describe('粉丝 / 关注列表', function() {
  test('GET /followers：键名 userId/username/nickname/avatarEmoji/followedAt + total/page', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/social/followers?page=2');
    var res = await app.request('/api/social/followers?page=2', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.total).toBe(3);
    expect(body.page).toBe(2);
    expect(body.followers[0]).toEqual({
      userId: 2, username: 'bob', nickname: 'Bob', avatarEmoji: 'tiger', followedAt: '2026-11-06 08:00:00'
    });
  });

  test('GET /following：同构键名', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/social/following');
    var res = await app.request('/api/social/following', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.following[0].userId).toBe(2);
    expect(body.following[0].username).toBe('bob');
    expect(body.total).toBe(3);
  });
});

describe('公开资料', function() {
  test('GET /profile/:userId：键名与回退链（xp || total_xp || 0）+ 关注关系', async function() {
    var env = socialEnv([{ match: /SELECT id FROM user_follows WHERE follower_id = \? AND following_id = \?/, result: ok.select([{ id: 7 }]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/social/profile/2');
    var res = await app.request('/api/social/profile/2', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.profile).toMatchObject({
      userId: 2, username: 'bob', nickname: 'Bob', avatarEmoji: 'tiger',
      xp: 100, level: 2, streak: 3, studyDays: 4,
      joinedAt: '2026-01-01 00:00:00', isFollowing: true, isFollowedBy: true
    });
  });

  test('资料不存在 → 404 用户不存在；profile_public=0 且非本人 → 403 该用户的资料不公开', async function() {
    var env = socialEnv([{ match: /SELECT u\.id, u\.username, u\.created_at/, result: ok.select([]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/social/profile/99');
    var res = await app.request('/api/social/profile/99', req, env.env);
    expect(res.status).toBe(404);

    var env2 = socialEnv([{ match: /SELECT u\.id, u\.username, u\.created_at/, result: ok.select([
      { id: 2, username: 'bob', created_at: '2026-01-01 00:00:00', nickname: null, avatar_emoji: null, xp: null, level: null, streak: null, profile_public: 0, anonymous_leaderboard: 0 }
    ]) }]);
    var app2 = buildApp(env2.binding);
    var req2 = await authedRequest('GET', '/api/social/profile/2');
    var res2 = await app2.request('/api/social/profile/2', req2, env2.env);
    expect(res2.status).toBe(403);
    expect((await res2.json()).error).toBe('该用户的资料不公开');
  });
});

describe('用户搜索（审计 🟡-3：LIKE 转义）', function() {
  test('关键词 <2 字符 → 400 搜索关键词至少2个字符', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/social/search?q=a');
    var res = await app.request('/api/social/search?q=a', req, env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('搜索关键词至少2个字符');
  });

  test("结果键名 + isFollowing 标记 + ESCAPE '\\' 转义参数", async function() {
    var env = socialEnv([{ match: /SELECT following_id FROM user_follows WHERE follower_id = \? AND following_id IN/, result: ok.select([{ following_id: 2 }]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/social/search?q=bob');
    var res = await app.request('/api/social/search?q=bob', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.users[0]).toEqual({
      userId: 2, username: 'bob', nickname: 'Bob', avatarEmoji: 'tiger', isFollowing: true, profilePublic: true
    });
    var search = env.binding.calls.filter(function(x) { return /LIKE \? ESCAPE/.test(x.sql); })[0];
    expect(search.sql).toContain("ESCAPE '\\'");
  });
});

describe('学习动态流（GET /feed）', function() {
  test('未关注任何人 → { activities: [], message: 还没有关注任何用户 }', async function() {
    var env = socialEnv([{ match: /SELECT following_id FROM user_follows WHERE follower_id = \?$/, result: ok.select([]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/social/feed');
    var res = await app.request('/api/social/feed', req, env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ activities: [], message: '还没有关注任何用户' });
  });

  test('有关注 → 7 天内 daily_xp_records 映射键名（date(\'now\', \'-7 days\')）', async function() {
    var env = socialEnv([{ match: /FROM daily_xp_records d/, result: ok.select([
      { user_id: 2, date: '2026-11-05', xp_earned: 30, questions: 10, correct: 8, words_learned: 5, username: 'bob', nickname: 'Bob', avatar_emoji: 'tiger' }
    ]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/social/feed');
    var res = await app.request('/api/social/feed', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.activities[0]).toEqual({
      userId: 2, username: 'bob', nickname: 'Bob', avatarEmoji: 'tiger',
      date: '2026-11-05', xpEarned: 30, questions: 10, correct: 8, wordsLearned: 5
    });
    var call = env.binding.calls.filter(function(x) { return /date\('now', '-7 days'\)/.test(x.sql); })[0];
    expect(call).toBeTruthy();
    // LIMIT 数字绑定在末位
    expect(call.params[call.params.length - 1]).toBe(20);
  });
});

describe('发帖（补全新增端点）', function() {
  test('POST /posts：201 + XpService 加 2 XP + 内容 strip 标签', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/social/posts', { content: '<b>hello</b> world' });
    var res = await app.request('/api/social/posts', req, env.env);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ success: true, postId: 101, message: 'Post created successfully' });
    var ins = env.binding.calls.filter(function(x) { return /INSERT INTO posts/.test(x.sql); })[0];
    expect(ins.params[0]).toBe(1);
    expect(ins.params[1]).toBe('hello world'); // 标签被净化
    expect(ins.sql).toContain("datetime('now')");
    var xp = env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET xp/.test(x.sql); })[0];
    expect(xp.params).toEqual([2, 2, 1]); // award(db, userId, 2)
  });

  test('空内容 → 400 Post content cannot be empty；超 2000 → 400 Post too long', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/social/posts', { content: '   ' });
    var res = await app.request('/api/social/posts', req, env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Post content cannot be empty');

    var req2 = await authedRequest('POST', '/api/social/posts', { content: 'x'.repeat(2001) });
    var res2 = await app.request('/api/social/posts', req2, env.env);
    expect(res2.status).toBe(400);
    expect((await res2.json()).error).toBe('Post too long (max 2000 chars)');
  });

  test('GET /posts：feed 行含 like_count/comment_count/liked_by_me；参数个数修正（旧栈多拼一份即 500）', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/social/posts');
    var res = await app.request('/api/social/posts', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.feed[0]).toMatchObject({ id: 101, like_count: 1, comment_count: 2, liked_by_me: null, nickname: 'Bob' });
    expect(body.pagination).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 });
    var data = env.binding.calls.filter(function(x) { return /liked_by_me/.test(x.sql); })[0];
    // [liked_by_me 的 userId, ...IN 列表(1,2), limit, offset] = 5 个参数（旧栈为 8 → 占位符不匹配）
    expect(data.params).toEqual([1, 2, 1, 20, 0]);
  });
});

describe('点赞（幂等 toggle）', function() {
  test('首次点赞 → action liked + 给帖主发通知；再点 → unliked（幂等）', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/social/posts/101/like');
    var res = await app.request('/api/social/posts/101/like', req, env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, action: 'liked', message: 'Post liked' });
    var notif = env.binding.calls.filter(function(x) { return /INSERT INTO notifications/.test(x.sql); })[0];
    expect(notif.params[0]).toBe(2); // 通知帖主
    expect(notif.params[1]).toBe('like');

    // 取消点赞分支（service 层直测 toggle 的另一半）
    var env2 = socialEnv([{ match: /SELECT id FROM likes/, result: ok.select([{ id: 6 }]) }]);
    var result = await SocialService.likePost(env2.db, 1, 101);
    expect(result).toEqual({ success: true, action: 'unliked', message: 'Post unliked' });
    expect(env2.binding.calls.filter(function(x) { return /DELETE FROM likes/.test(x.sql); }).length).toBe(1);
  });

  test('给自己的帖子点赞不发通知', async function() {
    var env = socialEnv([{ match: /SELECT user_id FROM posts WHERE id = \?/, result: ok.select([{ user_id: 1 }]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/social/posts/101/like');
    var res = await app.request('/api/social/posts/101/like', req, env.env);
    expect(res.status).toBe(200);
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO notifications/.test(x.sql); }).length).toBe(0);
  });

  test('帖子不存在 → 404 Post not found（跨用户/跨资源隔离）；非法 ID → 400', async function() {
    var env = socialEnv([{ match: /SELECT p\.\*, u\.username/, result: ok.select([]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/social/posts/999/like');
    var res = await app.request('/api/social/posts/999/like', req, env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('Post not found');

    var req2 = await authedRequest('POST', '/api/social/posts/abc/like');
    var res2 = await app.request('/api/social/posts/abc/like', req2, env.env);
    expect(res2.status).toBe(400);
  });
});

describe('评论流', function() {
  test('POST /posts/:id/comments：201 Comment added；GET 列表 ASC 分页', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/social/posts/101/comments', { content: 'nice <i>post</i>' });
    var res = await app.request('/api/social/posts/101/comments', req, env.env);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ success: true, commentId: 201, message: 'Comment added' });
    var ins = env.binding.calls.filter(function(x) { return /INSERT INTO comments/.test(x.sql); })[0];
    expect(ins.params).toEqual([101, 1, 'nice post']); // 标签净化

    var req2 = await authedRequest('GET', '/api/social/posts/101/comments');
    var res2 = await app.request('/api/social/posts/101/comments', req2, env.env);
    expect(res2.status).toBe(200);
    var body = await res2.json();
    expect(body.comments[0]).toMatchObject({ id: 201, content: 'nice', username: 'bob' });
    expect(body.pagination.total).toBe(2);
    expect(env.binding.calls.filter(function(x) { return /ORDER BY c\.created_at ASC/.test(x.sql); }).length).toBe(1);
  });

  test('空评论 → 400 Comment cannot be empty；超 1000 → 400；帖子缺失 → 404', async function() {
    var env = socialEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/social/posts/101/comments', { content: '' });
    var res = await app.request('/api/social/posts/101/comments', req, env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Comment cannot be empty');

    var req2 = await authedRequest('POST', '/api/social/posts/101/comments', { content: 'x'.repeat(1001) });
    var res2 = await app.request('/api/social/posts/101/comments', req2, env.env);
    expect(res2.status).toBe(400);
    expect((await res2.json()).error).toBe('Comment too long (max 1000 chars)');

    var env3 = socialEnv([{ match: /SELECT p\.\*, u\.username/, result: ok.select([]) }]);
    var app3 = buildApp(env3.binding);
    var req3 = await authedRequest('GET', '/api/social/posts/999/comments');
    var res3 = await app3.request('/api/social/posts/999/comments', req3, env3.env);
    expect(res3.status).toBe(404);
    expect((await res3.json()).error).toBe('Post not found');
  });
});

/* ===== joinGroup 并发防超员（P2 修复配套）：公开群单语句条件插入 =====
 * 旧"SELECT COUNT 判满 → INSERT"两步在并发下有检查-插入竞态窗口可超员；
 * 修复后判满并入 INSERT...SELECT 的 WHERE 子查询（SQLite 单写锁下原子生效）。 */
describe('SocialService.joinGroup 并发防超员', function() {
  var { createDb } = require('../src/config/database');

  function joinBinding(overrides) {
    return mockBinding([].concat(overrides || [], [
      { match: /SELECT id, max_members, is_public FROM study_groups/, result: ok.select([{ id: 31, max_members: 4, is_public: 1 }]) },
      { match: /SELECT id, status FROM group_members/, result: ok.select([]) },
      { match: /INSERT INTO group_members/, result: ok.insert(12) }
    ]));
  }

  test('公开群：判满并入条件插入（断言条件 SQL 形态与 6 参绑定）', async function() {
    var binding = joinBinding();
    var result = await SocialService.joinGroup(createDb(binding), 1, 31);

    expect(result).toEqual({ success: true, data: { status: 'active' } });
    var ins = binding.calls.filter(function(x) { return /INSERT INTO group_members/.test(x.sql); })[0];
    // 条件 SQL 形态：INSERT...SELECT + WHERE 判满子查询 + NOT EXISTS（保 UNIQUE(group_id,user_id)）
    expect(ins.sql).toMatch(
      /INSERT INTO group_members \(group_id, user_id, role, status, joined_at\) SELECT \?, \?, 'member', 'active', datetime\('now'\) WHERE \(SELECT COUNT\(\*\) FROM group_members WHERE group_id = \? AND status = 'active'\) < \? AND NOT EXISTS \(SELECT 1 FROM group_members WHERE group_id = \? AND user_id = \?\)/
    );
    expect(ins.params).toEqual([31, 1, 31, 4, 31, 1]);
    // 旧的两步式 COUNT 预查不应再出现在公开群路径
    expect(binding.calls.filter(function(x) { return /^SELECT COUNT\(\*\) as cnt FROM group_members/.test(x.sql); }).length).toBe(0);
  });

  test('公开群：条件插入 0 行受影响（并发判满）→ FULL 群组成员已满', async function() {
    var binding = joinBinding([
      { match: /INSERT INTO group_members/, result: ok.update(0) }
    ]);
    var result = await SocialService.joinGroup(createDb(binding), 1, 31);

    expect(result).toEqual({ success: false, code: 'FULL', message: '群组成员已满' });
  });

  test('私密群走原逻辑：COUNT 判满 + pending 插入（无条件 SELECT 形态）', async function() {
    var binding = joinBinding([
      { match: /SELECT id, max_members, is_public FROM study_groups/, result: ok.select([{ id: 31, max_members: 4, is_public: 0 }]) },
      { match: /SELECT COUNT\(\*\) as cnt FROM group_members/, result: ok.select([{ cnt: 3 }]) }
    ]);
    var result = await SocialService.joinGroup(createDb(binding), 1, 31);

    expect(result).toEqual({ success: true, data: { status: 'pending' } });
    var ins = binding.calls.filter(function(x) { return /INSERT INTO group_members/.test(x.sql); })[0];
    expect(ins.sql).toContain("VALUES (?, ?, 'member', ?, datetime('now'))");
    expect(ins.params).toEqual([31, 1, 'pending']);
    expect(binding.calls.filter(function(x) { return /SELECT COUNT\(\*\) as cnt FROM group_members/.test(x.sql); }).length).toBe(1);
  });

  test('私密群满员：COUNT 判满先拒（FULL），不发起插入', async function() {
    var binding = joinBinding([
      { match: /SELECT id, max_members, is_public FROM study_groups/, result: ok.select([{ id: 31, max_members: 4, is_public: 0 }]) },
      { match: /SELECT COUNT\(\*\) as cnt FROM group_members/, result: ok.select([{ cnt: 4 }]) }
    ]);
    var result = await SocialService.joinGroup(createDb(binding), 1, 31);

    expect(result).toEqual({ success: false, code: 'FULL', message: '群组成员已满' });
    expect(binding.calls.filter(function(x) { return /INSERT INTO group_members/.test(x.sql); }).length).toBe(0);
  });
});
