'use strict';

/* groups 模块测试（泳道⑥ Wave 2）：群组列表/创建/详情/加入/退出/成员/排行榜/设置。
 * 旧栈 /api/groups 因 SocialService 群组方法缺失 + study_groups/group_members 表
 * 不存在全端点 500（server.js:144 注释未挂载）——本文件钉住补齐后的路由契约：
 *   - join：公开群即时 active 201 / 私密群 pending / 已是成员 409 / 满员 400 / 缺群 404
 *   - leave：群主禁止退出 400 / 非成员 404
 *   - 成员/排行榜的非成员 403 隔离；设置更新仅 admin/owner
 * 方言断言：LIKE ESCAPE '\\' 转义、date('now')/datetime('now','-7 days')。
 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var groupsRoutes = require('../src/routes/groups');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp(binding) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/groups', groupsRoutes);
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

function groupsEnv(overrides) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /INSERT INTO study_groups/, result: ok.insert(31) },
    { match: /INSERT INTO group_members/, result: ok.insert(12) },
    { match: /SELECT COUNT\(\*\) as total FROM study_groups/, result: ok.select([{ total: 2 }]) },
    { match: /SELECT g\.id, g\.name/, result: ok.select([
      { id: 31, name: 'Morning Readers', description: 'daily reading', category: 'reading', max_members: 50, is_public: 1, avatar_url: null, owner_id: 2, created_at: '2026-11-01 00:00:00', member_count: 4, owner_username: 'bob', owner_nickname: 'Bob', owner_avatar_emoji: 'tiger' }
    ]) },
    { match: /SELECT id, max_members, is_public FROM study_groups/, result: ok.select([{ id: 31, max_members: 50, is_public: 1 }]) },
    { match: /SELECT id, status FROM group_members/, result: ok.select([]) },
    { match: /SELECT COUNT\(\*\) as cnt FROM group_members/, result: ok.select([{ cnt: 1 }]) },
    { match: /SELECT id, role FROM group_members/, result: ok.select([{ id: 5, role: 'member' }]) },
    { match: /SELECT role, status FROM group_members/, result: ok.select([{ role: 'owner', status: 'active' }]) },
    { match: /SELECT role FROM group_members/, result: ok.select([{ role: 'owner' }]) },
    { match: /SELECT id FROM group_members/, result: ok.select([{ id: 5 }]) },
    { match: /DELETE FROM group_members/, result: ok.update(1) },
    { match: /SELECT COUNT\(\*\) AS total FROM group_members/, result: ok.select([{ total: 3 }]) },
    { match: /SELECT gm\.user_id, u\.username, p\.nickname AS display_name, p\.avatar_url, p\.level AS level, gm\.role, gm\.joined_at/, result: ok.select([
      { user_id: 2, username: 'bob', display_name: 'Bob', avatar_url: null, level: 2, role: 'owner', joined_at: '2026-11-01 00:00:00', total_game_score: 120, today_activity: 2 }
    ]) },
    { match: /SELECT gm\.user_id.*COUNT\(DISTINCT la\.id\)/, result: ok.select([]) },
    { match: /UPDATE study_groups SET/, result: ok.update(1) }
  ];
  return makeEnv([].concat(overrides || [], routes));
}

describe('创建群组', function() {
  test('POST /：201 { message, groupId } + owner 成员行', async function() {
    var env = groupsEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/groups', { name: '<b>Alps</b> Learners', description: 'chat', maxMembers: 30, isPublic: true });
    var res = await app.request('/api/groups', req, env.env);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ message: '学习群组创建成功', groupId: 31 });
    var calls = env.binding.calls;
    var gIns = calls.filter(function(x) { return /INSERT INTO study_groups/.test(x.sql); })[0];
    expect(gIns.params).toEqual(['Alps Learners', 'chat', 'general', 30, 1, 1]); // 名称 strip 标签
    var mIns = calls.filter(function(x) { return /INSERT INTO group_members/.test(x.sql); })[0];
    expect(mIns.params[0]).toBe(31);
    expect(mIns.params[1]).toBe(1);
    expect(mIns.sql).toContain("'owner'");
    expect(mIns.sql).toContain("'active'");
  });

  test('校验链：名称 2-50 / 描述 ≤500 / 成员 2-500 → 400 逐字文案', async function() {
    var env = groupsEnv();
    var app = buildApp(env.binding);
    var cases = [
      [{ name: 'a' }, '群组名称长度必须在 2-50 个字符之间'],
      [{ name: 'x'.repeat(51) }, '群组名称长度必须在 2-50 个字符之间'],
      [{ name: 'ok-name', description: 'x'.repeat(501) }, '群组描述不能超过 500 个字符'],
      [{ name: 'ok-name', maxMembers: 1 }, '成员数量限制在 2-500 人之间'],
      [{ name: 'ok-name', maxMembers: 501 }, '成员数量限制在 2-500 人之间']
    ];
    for (var i = 0; i < cases.length; i++) {
      var req = await authedRequest('POST', '/api/groups', cases[i][0]);
      var res = await app.request('/api/groups', req, env.env);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe(cases[i][1]);
    }
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO study_groups/.test(x.sql); }).length).toBe(0);
  });
});

describe('群组列表 / 详情', function() {
  test('GET /：{ success, groups, pagination }；search 走 LIKE ESCAPE 转义', async function() {
    var env = groupsEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/groups?search=read%25ers&category=reading');
    var res = await app.request('/api/groups?search=read%25ers&category=reading', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.groups[0]).toMatchObject({ id: 31, name: 'Morning Readers', member_count: 4, owner_username: 'bob' });
    expect(body.pagination.total).toBe(2);
    var list = env.binding.calls.filter(function(x) { return /LIKE \? ESCAPE/.test(x.sql); })[0];
    expect(list.sql).toContain("ESCAPE '\\'");
    expect(list.params[1]).toBe('%read\\%ers%'); // % 被转义为 \%（escapeLike）
  });

  test('GET /:id：详情拍平 + my_role/is_member；缺群 → 404 群组不存在', async function() {
    var env = groupsEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/groups/31');
    var res = await app.request('/api/groups/31', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body).toMatchObject({ id: 31, name: 'Morning Readers', member_count: 4, my_role: 'owner', my_status: 'active', is_member: true });

    var env2 = groupsEnv([{ match: /SELECT g\.id, g\.name/, result: ok.select([]) }]);
    var app2 = buildApp(env2.binding);
    var req2 = await authedRequest('GET', '/api/groups/999');
    var res2 = await app2.request('/api/groups/999', req2, env2.env);
    expect(res2.status).toBe(404);
    expect((await res2.json()).error).toBe('群组不存在');

    var req3 = await authedRequest('GET', '/api/groups/abc');
    var res3 = await app.request('/api/groups/abc', req3, env.env);
    expect(res3.status).toBe(400);
  });
});

describe('加入 / 退出群组', function() {
  test('公开群加入 → 201 已成功加入群组 status active；私密群 → pending 申请已提交', async function() {
    var env = groupsEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/groups/31/join');
    var res = await app.request('/api/groups/31/join', req, env.env);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ message: '已成功加入群组', status: 'active' });
    // 公开群现为单语句条件插入（并发防超员，SocialService.joinGroup）：
    // SELECT 值 + 判满子查询 + NOT EXISTS，共 6 参
    var ins = env.binding.calls.filter(function(x) { return /INSERT INTO group_members/.test(x.sql); })[0];
    expect(ins.params).toEqual([31, 1, 31, 50, 31, 1]);

    var env2 = groupsEnv([{ match: /SELECT id, max_members, is_public FROM study_groups/, result: ok.select([{ id: 31, max_members: 50, is_public: 0 }]) }]);
    var app2 = buildApp(env2.binding);
    var req2 = await authedRequest('POST', '/api/groups/31/join');
    var res2 = await app2.request('/api/groups/31/join', req2, env2.env);
    expect(res2.status).toBe(201);
    expect(await res2.json()).toEqual({ message: '申请已提交，等待管理员审核', status: 'pending' });
  });

  test('已是成员 → 409 已经是该群成员；满员 → 400 群组成员已满；缺群 → 404 群组不存在', async function() {
    var env = groupsEnv([{ match: /SELECT id, status FROM group_members/, result: ok.select([{ id: 9, status: 'active' }]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/groups/31/join');
    var res = await app.request('/api/groups/31/join', req, env.env);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('已经是该群成员');

    // 满员现为条件插入 0 行受影响（并发判满同一出口），优先命中 overrides 里的具体形态路由
    var env2 = groupsEnv([{ match: /INSERT INTO group_members \(group_id, user_id, role, status, joined_at\) SELECT/, result: ok.update(0) }]);
    var app2 = buildApp(env2.binding);
    var req2 = await authedRequest('POST', '/api/groups/31/join');
    var res2 = await app2.request('/api/groups/31/join', req2, env2.env);
    expect(res2.status).toBe(400);
    expect((await res2.json()).error).toBe('群组成员已满');

    var env3 = groupsEnv([{ match: /SELECT id, max_members, is_public FROM study_groups/, result: ok.select([]) }]);
    var app3 = buildApp(env3.binding);
    var req3 = await authedRequest('POST', '/api/groups/999/join');
    var res3 = await app3.request('/api/groups/999/join', req3, env3.env);
    expect(res3.status).toBe(404);
    expect((await res3.json()).error).toBe('群组不存在');
  });

  test('待审核重复申请幂等返回 pending（不重复插行）', async function() {
    var env = groupsEnv([
      { match: /SELECT id, status FROM group_members/, result: ok.select([{ id: 9, status: 'pending' }]) }
    ]);
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/groups/31/join');
    var res = await app.request('/api/groups/31/join', req, env.env);
    expect(res.status).toBe(201);
    expect((await res.json()).status).toBe('pending');
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO group_members/.test(x.sql); }).length).toBe(0);
  });

  test('退出：成员 → 200 已退出群组 + DELETE；群主 → 400；非成员 → 404 你不是该群成员', async function() {
    var env = groupsEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/groups/31/leave');
    var res = await app.request('/api/groups/31/leave', req, env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已退出群组' });
    expect(env.binding.calls.filter(function(x) { return /DELETE FROM group_members/.test(x.sql); }).length).toBe(1);

    var env2 = groupsEnv([{ match: /SELECT id, role FROM group_members/, result: ok.select([{ id: 5, role: 'owner' }]) }]);
    var app2 = buildApp(env2.binding);
    var req2 = await authedRequest('POST', '/api/groups/31/leave');
    var res2 = await app2.request('/api/groups/31/leave', req2, env2.env);
    expect(res2.status).toBe(400);
    expect((await res2.json()).error).toBe('群主不能退出自己创建的群组');

    var env3 = groupsEnv([{ match: /SELECT id, role FROM group_members/, result: ok.select([]) }]);
    var app3 = buildApp(env3.binding);
    var req3 = await authedRequest('POST', '/api/groups/31/leave');
    var res3 = await app3.request('/api/groups/31/leave', req3, env3.env);
    expect(res3.status).toBe(404);
    expect((await res3.json()).error).toBe('你不是该群成员');
  });
});

describe('成员列表 / 群内排行榜（非成员 403 隔离）', function() {
  test('非成员 → 403 你需要先加入该群才能查看成员列表', async function() {
    var env = groupsEnv([{ match: /SELECT id FROM group_members/, result: ok.select([]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/groups/31/members');
    var res = await app.request('/api/groups/31/members', req, env.env);
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('你需要先加入该群才能查看成员列表');
  });

  test('成员 → 200 { members, pagination }；display_name/level 取自 user_profiles 键名不变', async function() {
    var env = groupsEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/groups/31/members');
    var res = await app.request('/api/groups/31/members', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.members[0]).toMatchObject({
      user_id: 2, username: 'bob', display_name: 'Bob', level: 2, role: 'owner', total_game_score: 120, today_activity: 2
    });
    expect(body.pagination.total).toBe(3);
    var q = env.binding.calls.filter(function(x) { return /today_activity/.test(x.sql); })[0];
    expect(q.sql).toContain("date(created_at) = date('now')"); // CURDATE() 方言映射
    expect(q.sql).toContain('LEFT JOIN user_profiles');
  });

  test('排行榜：非成员 403；成员 → 200 { leaderboard, currentUserRank, period }；weekly 带 -7 days', async function() {
    var env = groupsEnv([{ match: /SELECT id FROM group_members/, result: ok.select([]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/groups/31/leaderboard');
    var res = await app.request('/api/groups/31/leaderboard', req, env.env);
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('你需要先加入该群才能查看排行榜');

    var env2 = groupsEnv([{ match: /SELECT gm\.user_id, u\.username, p\.nickname AS display_name, p\.avatar_url, p\.level AS level, gm\.role, '/, result: ok.select([]) }]);
    var app2 = buildApp(env2.binding);
    var req2 = await authedRequest('GET', '/api/groups/31/leaderboard?period=weekly');
    var res2 = await app2.request('/api/groups/31/leaderboard?period=weekly', req2, env2.env);
    expect(res2.status).toBe(200);
    var body = await res2.json();
    expect(body).toEqual({ leaderboard: [], currentUserRank: null, period: 'weekly' });
    var lb = env2.binding.calls.filter(function(x) { return /learning_activities la/.test(x.sql); })[0];
    expect(lb.sql).toContain("datetime('now', '-7 days')");
    expect(lb.sql).toContain("activity_type = 'complete_reading'");
  });
});

describe('群组设置更新（仅 admin/owner）', function() {
  test('owner → 200 群组设置已更新；普通成员 → 403 只有管理员可以修改群组设置', async function() {
    var env = groupsEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('PUT', '/api/groups/31', { name: 'New Name', isPublic: false, maxMembers: 100 });
    var res = await app.request('/api/groups/31', req, env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '群组设置已更新' });
    var upd = env.binding.calls.filter(function(x) { return /UPDATE study_groups SET/.test(x.sql); })[0];
    expect(upd.params).toEqual(['New Name', 100, 0, 31]); // 更新序：name → maxMembers → isPublic（同旧栈）
    expect(upd.sql).toContain("updated_at = datetime('now')");

    var env2 = groupsEnv([{ match: /SELECT role FROM group_members/, result: ok.select([{ role: 'member' }]) }]);
    var app2 = buildApp(env2.binding);
    var req2 = await authedRequest('PUT', '/api/groups/31', { name: 'New Name' });
    var res2 = await app2.request('/api/groups/31', req2, env2.env);
    expect(res2.status).toBe(403);
    expect((await res2.json()).error).toBe('只有管理员可以修改群组设置');
  });

  test('无更新字段 → 400 没有提供需要更新的字段；非法名称 → 400', async function() {
    var env = groupsEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('PUT', '/api/groups/31', {});
    var res = await app.request('/api/groups/31', req, env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('没有提供需要更新的字段');

    var req2 = await authedRequest('PUT', '/api/groups/31', { name: 'a' });
    var res2 = await app.request('/api/groups/31', req2, env.env);
    expect(res2.status).toBe(400);
    expect((await res2.json()).error).toBe('群组名称长度必须在 2-50 个字符之间');
  });
});
