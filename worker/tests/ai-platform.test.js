'use strict';

/* /api/ai 平台托管 key 模式测试：额度扣减、429、自有 key 优先、失败回退额度 */

var app = require('../src/app');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var { encrypt } = require('../src/utils/encryption');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';
var AES_KEY = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
var PLATFORM_TOKEN = 'platform-glm-token-abc123';
var OWN_KEY = 'sk-own-user-key-xyz';

function glmOk() {
  return { choices: [{ message: { content: 'Hello! How can I help you learn English?' } }] };
}

function baseEnv(extraRoutes, extraEnv) {
  var routes = [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /INSERT INTO user_profiles/, result: ok.insert(1) },
    { match: /INSERT INTO ai_usage/, result: ok.update(1) }, // 额度未满
    { match: /UPDATE ai_usage SET used = MAX/, result: ok.update(1) },
    { match: /SELECT glm_api_key_enc FROM user_profiles/, result: ok.select([{ glm_api_key_enc: null }]) },
    { match: /SELECT used FROM ai_usage/, result: ok.select([{ used: 3 }]) },
    { match: /SELECT/, result: ok.select([]) }
  ];
  return makeEnv((extraRoutes || []).concat(routes), Object.assign({
    AES_ENCRYPTION_KEY: AES_KEY,
    PLATFORM_GLM_TOKEN: PLATFORM_TOKEN,
    PLATFORM_AI_DAILY_LIMIT: '20'
  }, extraEnv || {}));
}

async function postChat(env, body) {
  var token = await signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600);
  return app.request('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(Object.assign({ messages: [{ role: 'user', content: 'hi' }] }, body))
  }, env);
}

describe('平台托管 AI key', function() {
  afterEach(function() { jest.restoreAllMocks(); });

  test('无自有 key + 平台 token 在位：转发平台 key、扣减额度、返回内容', async function() {
    var e = baseEnv();
    var env = e.env;
    var fetchMock = jest.fn().mockResolvedValue({ json: function() { return Promise.resolve(glmOk()); } });
    globalThis.fetch = fetchMock;

    var res = await postChat(env);
    expect(res.status).toBe(200);
    expect((await res.json()).content).toContain('Hello');

    // 转发用的是平台 token
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer ' + PLATFORM_TOKEN);
    // 额度 upsert 被执行
    var upsert = e.binding.calls.filter(function(x) { return /INSERT INTO ai_usage/.test(x.sql); });
    expect(upsert.length).toBe(1);
    expect(upsert[0].params).toEqual([1, expect.any(String), 20]);
  });

  test('额度已满（upsert 零命中）→ 429 且不调上游', async function() {
    var env = baseEnv([
      { match: /INSERT INTO ai_usage/, result: ok.update(0) } // 条件 WHERE used < limit 未命中
    ]).env;
    var fetchMock = jest.fn();
    globalThis.fetch = fetchMock;

    var res = await postChat(env);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toContain('今日免费 AI 额度已用完');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('有自有 key：优先用自有 key（解密后），不写 ai_usage', async function() {
    var enc = await encrypt(OWN_KEY, AES_KEY);
    var e = baseEnv([
      { match: /SELECT glm_api_key_enc FROM user_profiles/, result: ok.select([{ glm_api_key_enc: enc }]) }
    ]);
    var env = e.env;
    var fetchMock = jest.fn().mockResolvedValue({ json: function() { return Promise.resolve(glmOk()); } });
    globalThis.fetch = fetchMock;

    var res = await postChat(env);
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer ' + OWN_KEY);
    expect(e.binding.calls.filter(function(x) { return /INSERT INTO ai_usage/.test(x.sql); }).length).toBe(0);
  });

  test('平台调用失败：回退额度 + 错误映射', async function() {
    var e = baseEnv();
    var env = e.env;
    var fetchMock = jest.fn().mockResolvedValue({
      json: function() { return Promise.resolve({ error: { code: '1001', message: 'auth failed' } }); }
    });
    globalThis.fetch = fetchMock;

    var res = await postChat(env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('API Key 无效，请检查设置');
    var rollback = e.binding.calls.filter(function(x) { return /UPDATE ai_usage SET used = MAX/.test(x.sql); });
    expect(rollback.length).toBe(1);
  });

  test('上游返回非 JSON（解析失败）→ 502 + 平台额度回退（used 不占）', async function() {
    var e = baseEnv();
    var env = e.env;
    var fetchMock = jest.fn().mockResolvedValue({
      json: function() { return Promise.reject(new Error('Unexpected token < in JSON')); }
    });
    globalThis.fetch = fetchMock;

    var res = await postChat(env);
    expect(res.status).toBe(502);
    expect((await res.json()).error).toBe('AI 服务暂时不可用，请稍后再试');
    // 转发确实尝试了平台 key
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer ' + PLATFORM_TOKEN);
    // 回退 UPDATE 执行 → 本次失败不占平台额度
    var rollback = e.binding.calls.filter(function(x) { return /UPDATE ai_usage SET used = MAX/.test(x.sql); });
    expect(rollback.length).toBe(1);
  });

  test('自有 key 转发网络异常 → 502，无平台额度回退（BYO 不写 ai_usage）', async function() {
    var enc = await encrypt(OWN_KEY, AES_KEY);
    var e = baseEnv([
      { match: /SELECT glm_api_key_enc FROM user_profiles/, result: ok.select([{ glm_api_key_enc: enc }]) }
    ]);
    var env = e.env;
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('network down'));

    var res = await postChat(env);
    expect(res.status).toBe(502);
    expect((await res.json()).error).toBe('AI 服务暂时不可用，请稍后再试');
    expect(e.binding.calls.filter(function(x) { return /UPDATE ai_usage SET used = MAX/.test(x.sql); }).length).toBe(0);
    expect(e.binding.calls.filter(function(x) { return /INSERT INTO ai_usage/.test(x.sql); }).length).toBe(0);
  });

  test('无自有 key 且无平台 token → 400 引导保存 key（BYO 契约不变）', async function() {
    var env = baseEnv(null, { PLATFORM_GLM_TOKEN: undefined }).env;
    var res = await postChat(env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('请先在设置中保存 API Key');
  });

  test('api-key-status 契约扩展：platformAvailable/dailyLimit/usedToday', async function() {
    var env = baseEnv().env;
    var token = await signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600);
    var res = await app.request('/api/ai/api-key-status', {
      headers: { Authorization: 'Bearer ' + token }
    }, env);
    expect(res.status).toBe(200);
    var data = await res.json();
    expect(data).toEqual({ hasKey: false, platformAvailable: true, dailyLimit: 20, usedToday: 3 });
  });

  test('api-key-status 无平台 token 时保持旧形态（向后兼容）', async function() {
    var env = baseEnv(null, { PLATFORM_GLM_TOKEN: undefined }).env;
    var token = await signToken({ userId: 1, username: 'alice', role: 'user' }, SECRET, 3600);
    var res = await app.request('/api/ai/api-key-status', {
      headers: { Authorization: 'Bearer ' + token }
    }, env);
    expect(await res.json()).toEqual({ hasKey: false });
  });
});
