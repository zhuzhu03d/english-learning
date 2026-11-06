'use strict';

/* messages 模块测试（泳道⑥ Wave 2）：私信收发/会话列表/历史会话/已读/软删/未读摘要。
 * 旧栈 /api/messages 因 SocialService 方法缺失 + conversations 表不存在全端点 500
 * （server.js:143 注释未挂载）——本文件钉住补齐后的路由契约：
 *   - send 201 { message, messageId, conversationId }；接收者缺失 404
 *   - 已读/删除的跨用户 404 隔离（receiver/sender 归属校验）
 * 方言断言：datetime('now')、INSERT OR IGNORE conversations（会话行 upsert）。
 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var SocialService = require('../src/services/social.service');
var messagesRoutes = require('../src/routes/messages');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp(binding) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/messages', messagesRoutes);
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

function messagesEnv(overrides) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /SELECT id FROM users WHERE id = \?$/, result: ok.select([{ id: 2 }]) },
    { match: /INSERT OR IGNORE INTO conversations/, result: ok.update(1) },
    { match: /SELECT id FROM conversations WHERE user1_id = \? AND user2_id = \?/, result: ok.select([{ id: 77 }]) },
    { match: /INSERT INTO messages/, result: ok.insert(501) },
    { match: /UPDATE conversations SET last_message/, result: ok.update(1) },
    { match: /INSERT INTO notifications/, result: ok.insert(8) },
    { match: /SELECT COUNT\(\*\) as total FROM messages/, result: ok.select([{ total: 2 }]) },
    { match: /SELECT m\.\*, u_s\.username/, result: ok.select([
      { id: 1, conversation_id: 77, sender_id: 2, receiver_id: 1, content: 'hi', message_type: 'text', is_read: 0, read_at: null, is_deleted: 0, deleted_at: null, created_at: '2026-11-06 08:00:00', sender_username: 'bob', sender_nickname: 'Bob', sender_avatar: null }
    ]) },
    { match: /UPDATE messages SET is_read = 1, read_at/, result: ok.update(1) },
    { match: /UPDATE messages SET is_deleted = 1/, result: ok.update(1) },
    { match: /SELECT COUNT\(\*\) as total FROM conversations/, result: ok.select([{ total: 1 }]) },
    { match: /SELECT c\.id as conversation_id/, result: ok.select([
      { conversation_id: 77, other_user_id: 2, username: 'bob', display_name: 'Bob', avatar_url: null, last_message: 'hi', last_message_time: '2026-11-06 08:00:00', unread_count: 1 }
    ]) },
    { match: /SELECT COUNT\(\*\) AS total_unread/, result: ok.select([{ total_unread: 3 }]) },
    { match: /SELECT c\.id AS conversation_id/, result: ok.select([
      { conversation_id: 77, other_user_id: 2, username: 'bob', display_name: 'Bob', avatar_url: null, unread_count: 3, last_message_time: '2026-11-06 08:00:00', last_message: 'hi' }
    ]) }
  ];
  return makeEnv([].concat(overrides || [], routes));
}

describe('POST /send（私信收发）', function() {
  test('发送成功：201 { message, messageId, conversationId } + 会话 upsert + 接收者通知', async function() {
    var env = messagesEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/messages/send', { receiverId: 2, content: 'hello <b>bob</b>' });
    var res = await app.request('/api/messages/send', req, env.env);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ message: '消息已发送', messageId: 501, conversationId: 77 });

    var calls = env.binding.calls;
    // 会话行幂等 upsert（归一 user1=1, user2=2）
    var convIns = calls.filter(function(x) { return /INSERT OR IGNORE INTO conversations/.test(x.sql); })[0];
    expect(convIns.params).toEqual([1, 2]);
    // 消息行（带 conversation_id + message_type）
    var msgIns = calls.filter(function(x) { return /INSERT INTO messages/.test(x.sql); })[0];
    expect(msgIns.params).toEqual([77, 1, 2, 'hello bob', 'text']); // 内容 strip 标签
    expect(msgIns.sql).toContain("datetime('now')");
    // 会话 last_message 联动
    expect(calls.filter(function(x) { return /UPDATE conversations SET last_message/.test(x.sql); }).length).toBe(1);
    // 接收者站内通知（metadata 带 conversationId/senderId/preview）
    var notif = calls.filter(function(x) { return /INSERT INTO notifications/.test(x.sql); })[0];
    expect(notif.params[0]).toBe(2);
    expect(notif.params[1]).toBe('message');
    expect(JSON.parse(notif.params[4])).toEqual({ conversationId: 77, senderId: 1, preview: 'hello bob' });
  });

  test('校验链：无接收者/发给自己/空内容/超 5000/非法类型 → 400 逐字文案', async function() {
    var env = messagesEnv();
    var app = buildApp(env.binding);

    var cases = [
      [{ content: 'x' }, '请提供接收者 ID'],
      [{ receiverId: 1, content: 'x' }, '不能给自己发送消息'],
      [{ receiverId: 2, content: '' }, '消息内容不能为空'],
      [{ receiverId: 2, content: 'x'.repeat(5001) }, '消息内容不能超过 5000 个字符'],
      [{ receiverId: 2, content: 'x', type: 'audio' }, '无效的消息类型']
    ];
    for (var i = 0; i < cases.length; i++) {
      var req = await authedRequest('POST', '/api/messages/send', cases[i][0]);
      var res = await app.request('/api/messages/send', req, env.env);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe(cases[i][1]);
    }
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO messages/.test(x.sql); }).length).toBe(0);
  });

  test('接收者不存在 → 404 接收者不存在（NOT_FOUND 映射）', async function() {
    var env = messagesEnv([{ match: /SELECT id FROM users WHERE id = \?$/, result: ok.select([]) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('POST', '/api/messages/send', { receiverId: 99, content: 'hi' });
    var res = await app.request('/api/messages/send', req, env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('接收者不存在');
  });
});

describe('会话列表 / 历史会话', function() {
  test('GET /conversations：行键名对齐旧栈 unread-summary 形态 + 分页', async function() {
    var env = messagesEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/messages/conversations');
    var res = await app.request('/api/messages/conversations', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.conversations[0]).toMatchObject({
      conversation_id: 77, other_user_id: 2, username: 'bob', display_name: 'Bob', unread_count: 1
    });
    expect(body.pagination.total).toBe(1);
  });

  test('GET /conversations/:userId：消息列表 + otherUserId + 自动标记已读', async function() {
    var env = messagesEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/messages/conversations/2');
    var res = await app.request('/api/messages/conversations/2', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.otherUserId).toBe(2);
    expect(body.messages[0]).toMatchObject({ id: 1, content: 'hi', sender_username: 'bob', sender_nickname: 'Bob' });
    // 读会话即标记来自对方的消息已读（service 内联 + markMessagesRead 两次幂等）
    expect(env.binding.calls.filter(function(x) { return /UPDATE messages SET is_read = 1, read_at/.test(x.sql); }).length).toBeGreaterThanOrEqual(2);
    // 软删行不出现在历史中
    expect(env.binding.calls.filter(function(x) { return /SELECT m\.\*, u_s\.username/.test(x.sql); })[0].sql).toContain('is_deleted = 0');
  });

  test('与自己对话 → 400 不能与自己的对话；非法 ID → 400 无效的用户 ID', async function() {
    var env = messagesEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/messages/conversations/1');
    var res = await app.request('/api/messages/conversations/1', req, env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('不能与自己的对话');

    var req2 = await authedRequest('GET', '/api/messages/conversations/abc');
    var res2 = await app.request('/api/messages/conversations/abc', req2, env.env);
    expect(res2.status).toBe(400);
    expect((await res2.json()).error).toBe('无效的用户 ID');
  });
});

describe('单条已读 / 软删（跨用户 404 隔离）', function() {
  test('PUT /:id/read：接收者本人 → 200 已标记为已读', async function() {
    var env = messagesEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('PUT', '/api/messages/501/read');
    var res = await app.request('/api/messages/501/read', req, env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '已标记为已读', id: 501 });
    var upd = env.binding.calls.filter(function(x) { return /UPDATE messages SET is_read = 1, read_at/.test(x.sql); })[0];
    expect(upd.sql).toContain('receiver_id = ?');
    expect(upd.sql).toContain('is_deleted = 0');
  });

  test('非接收者标记已读 → 404 消息不存在或不属于当前用户', async function() {
    var env = messagesEnv([{ match: /UPDATE messages SET is_read = 1, read_at/, result: ok.update(0) }]);
    var app = buildApp(env.binding);
    var req = await authedRequest('PUT', '/api/messages/501/read');
    var res = await app.request('/api/messages/501/read', req, env.env);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('消息不存在或不属于当前用户');
  });

  test('DELETE /:id：仅发送者可软删；非发送者 → 404 消息不存在或无权删除', async function() {
    var env = messagesEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('DELETE', '/api/messages/501');
    var res = await app.request('/api/messages/501', req, env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '消息已删除', id: 501 });
    var del = env.binding.calls.filter(function(x) { return /UPDATE messages SET is_deleted = 1/.test(x.sql); })[0];
    expect(del.sql).toContain('sender_id = ?');

    var env2 = messagesEnv([{ match: /UPDATE messages SET is_deleted = 1/, result: ok.update(0) }]);
    var app2 = buildApp(env2.binding);
    var req2 = await authedRequest('DELETE', '/api/messages/501');
    var res2 = await app2.request('/api/messages/501', req2, env2.env);
    expect(res2.status).toBe(404);
    expect((await res2.json()).error).toBe('消息不存在或无权删除');
  });

  test('非法消息 ID → 400 无效的消息 ID（已读/删除两处）', async function() {
    var env = messagesEnv();
    var app = buildApp(env.binding);
    var r1 = await app.request('/api/messages/abc/read', await authedRequest('PUT', '/api/messages/abc/read'), env.env);
    expect(r1.status).toBe(400);
    var r2 = await app.request('/api/messages/abc', await authedRequest('DELETE', '/api/messages/abc'), env.env);
    expect(r2.status).toBe(400);
  });
});

describe('GET /unread-summary（未读摘要）', function() {
  test('totalUnread + 每会话未读行（display_name 取自 user_profiles，键名不变）', async function() {
    var env = messagesEnv();
    var app = buildApp(env.binding);
    var req = await authedRequest('GET', '/api/messages/unread-summary');
    var res = await app.request('/api/messages/unread-summary', req, env.env);
    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.totalUnread).toBe(3);
    expect(body.conversations[0]).toMatchObject({
      conversation_id: 77, other_user_id: 2, username: 'bob', display_name: 'Bob', unread_count: 3, last_message: 'hi'
    });
    // 幻影列修正后仍用 LEFT JOIN user_profiles（users 无 display_name）
    var perConv = env.binding.calls.filter(function(x) { return /SELECT c\.id AS conversation_id/.test(x.sql); })[0];
    expect(perConv.sql).toContain('LEFT JOIN user_profiles');
    expect(perConv.sql).toContain('display_name');
    expect(perConv.params.length).toBe(6);
  });
});

describe('SocialService.sendMessage 服务层契约', function() {
  test('返回 { success, data: { messageId, conversationId } }（routes 消费形态）', async function() {
    var env = messagesEnv();
    var result = await SocialService.sendMessage(env.db, 1, 2, 'hello', 'text');
    expect(result).toEqual({ success: true, data: { messageId: 501, conversationId: 77 } });

    var env2 = messagesEnv([{ match: /SELECT id FROM users WHERE id = \?$/, result: ok.select([]) }]);
    var miss = await SocialService.sendMessage(env2.db, 1, 99, 'hello', 'text');
    expect(miss).toEqual({ success: false, code: 'NOT_FOUND', message: '接收者不存在' });
  });

  test('数字对归一：user1=MIN, user2=MAX（2,1 → 仍 [1,2]）', async function() {
    var env = messagesEnv();
    await SocialService.sendMessage(env.db, 2, 1, 'reverse', 'text');
    var convIns = env.binding.calls.filter(function(x) { return /INSERT OR IGNORE INTO conversations/.test(x.sql); })[0];
    expect(convIns.params).toEqual([1, 2]);
  });
});
