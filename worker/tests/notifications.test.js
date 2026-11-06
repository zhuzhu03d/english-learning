'use strict';

/* notifications 模块测试（泳道④）：service + 路由两层。
 * 场景对齐 server/tests/notification.service.test.js：
 *   - create() 对象形态与旧位置参数形态、invalid type 回落 system、metadata 序列化
 *   - INSERT 列与 0017 migration 列一一对应
 *   - list() 分页/过滤/排序白名单/关联 user_profiles
 *   - markRead() affectedRows 语义 + 旧名薄别名
 *   - 路由层：分页/过滤/标记已读/全读/404 隔离/400 校验
 * 方言断言：datetime('now')、LIMIT/OFFSET 数字绑定。
 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var NotificationService = require('../src/services/notification.service');
var notificationsRoutes = require('../src/routes/notifications');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';
var fs = require('fs');
var path = require('path');

/** 0017 migration 文本，做列对齐断言（对齐旧测试对 017 的做法） */
var migrationSql = fs.readFileSync(
  path.join(__dirname, '..', 'migrations', '0017_notifications.sql'),
  'utf8'
);

/* 组装仅挂 notifications 路由的测试 app（生产挂载由 app.js 完成，泳道不碰它） */
function buildApp(binding) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/notifications', notificationsRoutes);
  app.notFound(function(c) { return c.json({ error: '接口不存在' }, 404); });
  app.onError(function(err, c) {
    console.error('[test]', err && err.message || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return app;
}

async function authedRequest(method, pathUrl, body) {
  var token = await signToken({ userId: 7, username: 'alice', role: 'user' }, SECRET, 3600);
  var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return init;
}

/* 通知表常用 SQL mock 路由 */
function notifEnv(overrides) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /INSERT INTO notifications/, result: ok.insert(42) },
    { match: /UPDATE notifications SET is_read = 1, read_at/, result: ok.update(1) },
    { match: /DELETE FROM notifications/, result: ok.update(1) },
    { match: /SELECT COUNT\(\*\) as total FROM notifications n/, result: ok.select([{ total: 5 }]) },
    { match: /SELECT COUNT\(\*\) as unread_count FROM notifications WHERE user_id = \? AND is_read = 0$/, result: ok.select([{ unread_count: 3 }]) },
    { match: /SELECT COUNT\(\*\) AS unread_count FROM notifications WHERE user_id = \? AND is_read = 0$/, result: ok.select([{ unread_count: 3 }]) },
    { match: /SELECT type, COUNT\(\*\) AS unread_count/, result: ok.select([{ type: 'achievement', unread_count: 2 }, { type: 'system', unread_count: 1 }]) },
    { match: /SELECT n\.id, n\.type/, result: ok.select([{ id: 1, type: 'achievement', title: 'a', metadata: '{"k":1}', is_read: 0, created_at: '2026-11-06 08:00:00' }]) }
  ];
  /* overrides 放在最前：优先于基础路由命中（mockBinding 按数组序首个命中生效） */
  return makeEnv([].concat(overrides || [], routes));
  return makeEnv(routes);
}

describe('NotificationService.create', function() {
  test('对象形态：插入并返回 { success, notificationId, message }', async function() {
    var env = notifEnv();
    var result = await NotificationService.create(env.db, 7, {
      type: 'achievement',
      title: '成就解锁！',
      message: '恭喜你解锁了成就：初来乍到',
      metadata: JSON.stringify({ achievementId: 3, code: 'first_login', points: 10 })
    });
    expect(result).toEqual({ success: true, notificationId: 42, message: 'Notification created' });
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO notifications/.test(x.sql); }).length).toBe(1);
  });

  test('绑定顺序 [userId, type, title, message, metadata, related*, actionUrl]；NOW() → datetime(\'now\')', async function() {
    var env = notifEnv();
    await NotificationService.create(env.db, 7, {
      type: 'follow',
      title: '新粉丝',
      message: 'bob 关注了你',
      metadata: { relatedUserId: 2 },
      relatedUserId: 2,
      relatedPostId: 5,
      actionUrl: '/profile/7'
    });
    var call = env.binding.calls.filter(function(x) { return /INSERT INTO notifications/.test(x.sql); })[0];
    expect(call.params).toEqual([7, 'follow', '新粉丝', 'bob 关注了你', '{"relatedUserId":2}', 2, 5, null, '/profile/7']);
    expect(call.sql).toContain("datetime('now')");
    expect(call.sql).not.toContain('NOW()');
  });

  test('INSERT 列与 0017 migration 列一一对应（SQL 列对齐）', async function() {
    var env = notifEnv();
    await NotificationService.create(env.db, 7, { type: 'system', title: 't', message: 'm' });
    var sql = env.binding.calls[0].sql;
    var columns = ['user_id', 'type', 'title', 'message', 'metadata',
      'related_user_id', 'related_post_id', 'related_achievement_id',
      'action_url', 'is_read', 'created_at'];
    for (var i = 0; i < columns.length; i++) {
      expect(sql).toContain(columns[i]);
      expect(migrationSql).toContain(columns[i]);
    }
  });

  test('invalid type 回落 system；对象 metadata 自动序列化', async function() {
    var env = notifEnv();
    var result = await NotificationService.create(env.db, 7, {
      type: 'bogus_type', title: 't', message: 'm', metadata: { k: 1 }
    });
    expect(result.success).toBe(true);
    var call = env.binding.calls.filter(function(x) { return /INSERT INTO notifications/.test(x.sql); })[0];
    expect(call.params[1]).toBe('system');
    expect(call.params[4]).toBe('{"k":1}');
  });

  test('旧位置参数形态 create(db, userId, type, title, message, options) 兼容', async function() {
    var env = notifEnv();
    var result = await NotificationService.create(env.db, 7, 'like', '新赞', '有人赞了你的帖子', {
      relatedUserId: 2, relatedPostId: 5, relatedAchievementId: 9, actionUrl: '/posts/5'
    });
    expect(result.success).toBe(true);
    var call = env.binding.calls.filter(function(x) { return /INSERT INTO notifications/.test(x.sql); })[0];
    expect(call.params).toEqual([7, 'like', '新赞', '有人赞了你的帖子', null, 2, 5, 9, '/posts/5']);
  });
});

describe('NotificationService.list', function() {
  test('返回 { notifications, unreadCount, pagination } 且分页数学正确', async function() {
    var env = notifEnv([
      { match: /ORDER BY/, result: ok.select([{ id: 1, title: 'a' }, { id: 2, title: 'b' }]) }
    ]);
    var result = await NotificationService.list(env.db, 7, { page: 2, limit: 2 });
    expect(result.success).toBe(true);
    expect(result.notifications).toEqual([{ id: 1, title: 'a' }, { id: 2, title: 'b' }]);
    expect(result.unreadCount).toBe(3);
    expect(result.pagination).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
  });

  test('数据查询绑定 userId 在前、limit/offset 数字绑定收尾（D1 数字参数）', async function() {
    var env = notifEnv([{ match: /ORDER BY/, result: ok.select([]) }]);
    await NotificationService.list(env.db, 7, { page: 3, limit: 10 });
    var call = env.binding.calls.filter(function(x) { return /ORDER BY/.test(x.sql); })[0];
    expect(call.params[0]).toBe(7);
    expect(call.params[call.params.length - 2]).toBe(10);
    expect(call.params[call.params.length - 1]).toBe(20); // (3-1)*10
    expect(typeof call.params[call.params.length - 2]).toBe('number');
  });

  test("isRead='false' → is_read = 0；isRead='true' → is_read = 1", async function() {
    var env = notifEnv();
    await NotificationService.list(env.db, 7, { isRead: 'false' });
    var total = env.binding.calls.filter(function(x) { return /COUNT\(\*\) as total/.test(x.sql); })[0];
    var data = env.binding.calls.filter(function(x) { return /ORDER BY/.test(x.sql); })[0];
    expect(total.sql).toContain('n.is_read = 0');
    expect(data.sql).toContain('n.is_read = 0');

    var env2 = notifEnv();
    await NotificationService.list(env2.db, 7, { isRead: 'true' });
    expect(env2.binding.calls.filter(function(x) { return /COUNT\(\*\) as total/.test(x.sql); })[0].sql).toContain('n.is_read = 1');
  });

  test('type 过滤：绑定 userId 后接 type', async function() {
    var env = notifEnv();
    await NotificationService.list(env.db, 7, { type: 'achievement' });
    var total = env.binding.calls.filter(function(x) { return /COUNT\(\*\) as total/.test(x.sql); })[0];
    expect(total.params).toEqual([7, 'achievement']);
  });

  test('排序白名单 + 注入串回落 created_at；旧栈 sortOrder 经路由大写化后服务层回落 DESC 的行为保留', async function() {
    var env = notifEnv([{ match: /ORDER BY/, result: ok.select([]) }]);
    await NotificationService.list(env.db, 7, { sortBy: 'type', sortOrder: 'asc' });
    var sql = env.binding.calls.filter(function(x) { return /ORDER BY/.test(x.sql); })[0].sql;
    expect(sql).toContain('ORDER BY n.type ASC');

    var env2 = notifEnv([{ match: /ORDER BY/, result: ok.select([]) }]);
    await NotificationService.list(env2.db, 7, { sortBy: 'user_id; DROP TABLE users', sortOrder: 'asc' });
    sql = env2.binding.calls.filter(function(x) { return /ORDER BY/.test(x.sql); })[0].sql;
    expect(sql).not.toContain('DROP TABLE');
    expect(sql).not.toContain('ORDER BY n.user_id');
    expect(sql).toContain('ORDER BY n.created_at ASC');
  });

  test('关联昵称/头像走 user_profiles，不引用 users 不存在的列', async function() {
    var env = notifEnv([{ match: /ORDER BY/, result: ok.select([]) }]);
    await NotificationService.list(env.db, 7, {});
    var sql = env.binding.calls.filter(function(x) { return /ORDER BY/.test(x.sql); })[0].sql;
    expect(sql).toContain('LEFT JOIN users u ON u.id = n.related_user_id');
    expect(sql).toContain('LEFT JOIN user_profiles p ON p.user_id = n.related_user_id');
    expect(sql).toContain('p.nickname');
    expect(sql).toContain('p.avatar_emoji');
    expect(sql).toContain('n.metadata');
    expect(sql).not.toContain('u.nickname');
    expect(sql).not.toContain('u.avatar_url');
    expect(sql).not.toContain('u.display_name');
  });

  test('旧 unreadOnly 布尔仍生效', async function() {
    var env = notifEnv();
    await NotificationService.list(env.db, 7, { unreadOnly: true });
    expect(env.binding.calls.filter(function(x) { return /COUNT\(\*\) as total/.test(x.sql); })[0].sql).toContain('n.is_read = 0');
  });
});

describe('NotificationService.markRead / 别名 / delete', function() {
  test('markRead：is_read=1 + read_at=datetime(\'now\')，WHERE id AND user_id', async function() {
    var env = notifEnv();
    var result = await NotificationService.markRead(env.db, 7, 42);
    expect(result.success).toBe(true);
    var call = env.binding.calls.filter(function(x) { return /UPDATE notifications/.test(x.sql); })[0];
    expect(call.sql).toContain("SET is_read = 1, read_at = datetime('now')");
    expect(call.sql).toContain('WHERE id = ? AND user_id = ?');
    expect(call.params).toEqual([42, 7]);
  });

  test('markRead：affectedRows=0 → success=false（404 语义）', async function() {
    var env = notifEnv([{ match: /UPDATE notifications SET is_read = 1, read_at/, result: ok.update(0) }]);
    var result = await NotificationService.markRead(env.db, 7, 999);
    expect(result.success).toBe(false);
  });

  test('薄别名 getNotifications / markAsRead 行为一致', async function() {
    var env = notifEnv([
      { match: /ORDER BY/, result: ok.select([{ id: 9 }]) },
      { match: /SELECT COUNT\(\*\) as unread_count/, result: ok.select([{ unread_count: 1 }]) }
    ]);
    var result = await NotificationService.getNotifications(env.db, 7, {});
    expect(result.success).toBe(true);
    expect(result.notifications).toEqual([{ id: 9 }]);
    expect(result.unreadCount).toBe(1);

    var env2 = notifEnv();
    var r2 = await NotificationService.markAsRead(env2.db, 7, 42);
    expect(r2.success).toBe(true);
  });

  test('deleteNotification：affectedRows=0 → success=false', async function() {
    var env = notifEnv([{ match: /DELETE FROM notifications/, result: ok.update(0) }]);
    var result = await NotificationService.deleteNotification(env.db, 7, 999);
    expect(result.success).toBe(false);
  });

  test('sendAnnouncement：广播走 INSERT...SELECT；指定用户走多行 VALUES', async function() {
    var env = notifEnv();
    var r1 = await NotificationService.sendAnnouncement(env.db, '公告', '内容', null);
    expect(r1.sentTo).toBe(1);
    expect(env.binding.calls[0].sql).toContain("SELECT id, 'system', ?, ?, NULL, NULL, NULL, NULL, NULL, 0, datetime('now') FROM users");

    var env2 = notifEnv([
      /* 多行 INSERT 的 affectedRows 由 mock 显式返回（模拟 3 行全插入） */
      { match: /VALUES \(\?, 'system'/, result: { results: [], meta: { last_row_id: 1, changes: 3 } } }
    ]);
    var r2 = await NotificationService.sendAnnouncement(env2.db, '公告', '内容', [1, 2, 3]);
    expect(r2.sentTo).toBe(3);
    expect(env2.binding.calls[0].sql).toContain('VALUES (?, \'system\', ?, ?, NULL');
  });
});

describe('Notifications 路由（/api/notifications）', function() {
  test('GET /：200 + metadata JSON.parse + unreadCount/pagination', async function() {
    var env = notifEnv([{ match: /ORDER BY/, result: ok.select([{ id: 1, title: 'a', metadata: '{"achievementId":3}' }]) }]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notifications', await authedRequest('GET', '/api/notifications'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.unreadCount).toBe(3);
    expect(body.notifications[0].metadata).toEqual({ achievementId: 3 });
  });

  test('GET /：metadata 非法 JSON 回落 {}（401 未带 token 401）', async function() {
    var env = notifEnv([{ match: /ORDER BY/, result: ok.select([{ id: 1, title: 'a', metadata: 'not-json' }]) }]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notifications', await authedRequest('GET', '/api/notifications'), env.env);
    expect((await res.json()).notifications[0].metadata).toEqual({});

    var res2 = await app.request('/api/notifications', { method: 'GET' }, env.env);
    expect(res2.status).toBe(401);
  });

  test('GET /?isRead=false&type=achievement：过滤下发到 SQL', async function() {
    var env = notifEnv([{ match: /ORDER BY/, result: ok.select([]) }]);
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notifications?isRead=false&type=achievement&page=2&limit=5', await authedRequest('GET', '/api/notifications'), env.env);
    expect(res.status).toBe(200);
    var data = env.binding.calls.filter(function(x) { return /ORDER BY/.test(x.sql); })[0];
    expect(data.sql).toContain('n.is_read = 0');
    expect(data.sql).toContain('n.type = ?');
    expect(data.sql).toContain('ORDER BY n.created_at DESC');
    expect(data.params[data.params.length - 2]).toBe(5);
    expect(data.params[data.params.length - 1]).toBe(5);
  });

  test('GET /unread-count：unreadCount + byType 分解', async function() {
    var env = notifEnv();
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notifications/unread-count', await authedRequest('GET', '/api/notifications/unread-count'), env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.unreadCount).toBe(3);
    expect(body.byType).toEqual([{ type: 'achievement', unread_count: 2 }, { type: 'system', unread_count: 1 }]);
  });

  test('PUT /:id/read：400 无效 ID / 404 隔离（他人通知） / 200 成功', async function() {
    var env = notifEnv();
    var app = buildApp(env.env.DB);

    var res400 = await app.request('/api/notifications/abc/read', await authedRequest('PUT', '/x'), env.env);
    expect(res400.status).toBe(400);
    expect((await res400.json()).error).toBe('无效的通知 ID');

    var env0 = notifEnv([{ match: /UPDATE notifications SET is_read = 1, read_at/, result: ok.update(0) }]);
    var app0 = buildApp(env0.env.DB);
    var res404 = await app0.request('/api/notifications/999/read', await authedRequest('PUT', '/x'), env0.env);
    expect(res404.status).toBe(404);
    expect((await res404.json()).error).toBe('通知不存在或不属于当前用户');

    var res = await app.request('/api/notifications/42/read', await authedRequest('PUT', '/x'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已标记为已读', id: 42 });
  });

  test('PUT /read-all：全读计数 + 按 type 过滤', async function() {
    var env = notifEnv();
    var app = buildApp(env.env.DB);
    var res = await app.request('/api/notifications/read-all', await authedRequest('PUT', '/x'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '全部标记为已读', markedAsRead: 1 });
    var call = env.binding.calls.filter(function(x) { return /UPDATE notifications SET is_read = 1, read_at/.test(x.sql); })[0];
    expect(call.sql).not.toContain('AND type');

    var env2 = notifEnv([{ match: /UPDATE notifications SET is_read = 1, read_at/, result: ok.update(2) }]);
    var app2 = buildApp(env2.env.DB);
    var res2 = await app2.request('/api/notifications/read-all?type=achievement', await authedRequest('PUT', '/x'), env2.env);
    expect((await res2.json()).markedAsRead).toBe(2);
    var call2 = env2.binding.calls.filter(function(x) { return /UPDATE notifications SET is_read = 1, read_at/.test(x.sql); })[0];
    expect(call2.sql).toContain('AND type = ?');
    expect(call2.params).toEqual([7, 'achievement']);
  });

  test('DELETE /：400 无效 ID / 404 他人通知 / 200 删除', async function() {
    var env = notifEnv();
    var app = buildApp(env.env.DB);

    var res400 = await app.request('/api/notifications/abc', await authedRequest('DELETE', '/x'), env.env);
    expect(res400.status).toBe(400);

    var env0 = notifEnv([{ match: /DELETE FROM notifications/, result: ok.update(0) }]);
    var app0 = buildApp(env0.env.DB);
    var res404 = await app0.request('/api/notifications/999', await authedRequest('DELETE', '/x'), env0.env);
    expect(res404.status).toBe(404);
    expect((await res404.json()).error).toBe('通知不存在或不属于当前用户');

    var res = await app.request('/api/notifications/42', await authedRequest('DELETE', '/x'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '通知已删除', id: 42 });
  });

  test('404 隔离：markRead 的 WHERE user_id 作用域（service 层 affectedRows=0）', async function() {
    // 用户 8 尝试标记用户 7 的通知 → UPDATE ... WHERE id=? AND user_id=8 → 0 行 → 404
    var env = notifEnv([{ match: /UPDATE notifications SET is_read = 1, read_at/, result: ok.update(0) }]);
    var app = buildApp(env.env.DB);
    var token = await signToken({ userId: 8, username: 'bob', role: 'user' }, SECRET, 3600);
    var res = await app.request('/api/notifications/42/read', {
      method: 'PUT',
      headers: { Authorization: 'Bearer ' + token }
    }, env.env);
    expect(res.status).toBe(404);
    var call = env.binding.calls.filter(function(x) { return /UPDATE notifications SET is_read/.test(x.sql); })[0];
    expect(call.params).toEqual([42, 8]);
  });
});
