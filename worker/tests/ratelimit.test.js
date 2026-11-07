'use strict';

/* ===== 限流中间件测试（Block 12 落地）=====
 * 单测：固定窗口滚动、键隔离（IP/用户）、桶逐出（内存上限防御）。
 * 集成（mock D1 + app.request，对齐既有范式）：
 *   - login  第 6 次  → 429 + 中文文案（旧 loginLimiter 5/min/IP）
 *   - register 第 16 次 → 429（旧 authLimiter 同量级 15/min/IP）
 *   - ai/chat 第 11 次 → 429（10/min/user，键为 userId）
 *   - 官方 binding 升级缝（Block 14）：env.RATE_LIMITER 在位时改走 binding、fail-open。
 * beforeEach 清空计数 + 冻结 Date.now：用例确定性，不受真实窗口边界翻滚影响。
 * 内存限流每 isolate 一份 → jest 按测试文件隔离模块注册表，跨文件互不串桶。 */

var app = require('../src/app');
var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var { createRateLimiter, clientIp, __resetForTests } = require('../src/middleware/ratelimit');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

/* 冻结时钟基准（固定窗口完全受控：窗口 = [T0, T0+60s)） */
var T0 = 1700000000000;

beforeEach(function() {
  __resetForTests();
  jest.spyOn(Date, 'now').mockImplementation(function() { return T0; });
});

afterEach(function() {
  jest.restoreAllMocks();
});

/* ===== 单元：迷你 Hono 应用直挂 limiter ===== */

function makeTinyApp(limiter) {
  var tiny = new Hono();
  tiny.post('/hit', limiter, function(c) { return c.json({ ok: true }); });
  return tiny;
}

function hit(tiny, key) {
  var headers = { 'Content-Type': 'application/json' };
  if (key) headers['CF-Connecting-IP'] = key;
  return tiny.request('/hit', { method: 'POST', headers: headers }, {});
}

describe('内存固定窗口（createRateLimiter 单元）', function() {
  function make() {
    var limiter = createRateLimiter({
      windowMs: 60 * 1000,
      max: 3,
      key: function(c) { return 'tiny:' + clientIp(c); },
      message: '测试限流文案'
    });
    return { limiter: limiter, tiny: makeTinyApp(limiter) };
  }

  test('窗口内第 max+1 次起 429（中文文案 + Retry-After + RateLimit-Limit）', async function() {
    var t = make();
    for (var i = 1; i <= 3; i++) {
      expect((await hit(t.tiny, '9.9.9.9')).status).toBe(200);
    }
    var blocked = await hit(t.tiny, '9.9.9.9');
    expect(blocked.status).toBe(429);
    var data = await blocked.json();
    expect(data.error).toBe('测试限流文案');
    expect(blocked.headers.get('Retry-After')).toBe('60');
    expect(blocked.headers.get('RateLimit-Limit')).toBe('3');
  });

  test('窗口滚动后计数重置（固定窗口语义，对齐 express-rate-limit 默认）', async function() {
    var t = make();
    for (var i = 0; i < 3; i++) await hit(t.tiny, '9.9.9.9');
    expect((await hit(t.tiny, '9.9.9.9')).status).toBe(429);
    // 推进到窗口外 → 新窗口重新计数
    Date.now.mockImplementation(function() { return T0 + 60 * 1000 + 1; });
    expect((await hit(t.tiny, '9.9.9.9')).status).toBe(200);
    expect((await hit(t.tiny, '9.9.9.9')).status).toBe(200);
    expect((await hit(t.tiny, '9.9.9.9')).status).toBe(200);
    expect((await hit(t.tiny, '9.9.9.9')).status).toBe(429);
  });

  test('键隔离：IP A 打满不影响 IP B；窗口内 Retry-After 递减', async function() {
    var t = make();
    for (var i = 0; i < 3; i++) await hit(t.tiny, '1.1.1.1');
    var blockedA = await hit(t.tiny, '1.1.1.1');
    expect(blockedA.status).toBe(429);
    // B 是独立桶，照常放行
    expect((await hit(t.tiny, '2.2.2.2')).status).toBe(200);
    // A 的 Retry-After = 窗口剩余秒数（时钟走了 1 秒）
    Date.now.mockImplementation(function() { return T0 + 1000; });
    var again = await hit(t.tiny, '1.1.1.1');
    expect(again.headers.get('Retry-After')).toBe('59');
  });

  test('桶上限防御：过期桶被清扫；全活跃时逐出最旧桶（限流器自身不膨胀）', function() {
    var t = make();
    var buckets = t.limiter.__buckets;
    var windowMs = t.limiter.__options.windowMs;
    // 10000 个已过期桶 → 下一次消耗触发清扫
    for (var i = 0; i < 10000; i++) {
      buckets.set('stale:' + i, { count: 1, start: T0 - windowMs - 1 });
    }
    return hit(t.tiny, '3.3.3.3').then(function(res) {
      expect(res.status).toBe(200);
      expect(buckets.size).toBeLessThanOrEqual(10000);
      expect(buckets.has('stale:0')).toBe(false);
      expect(buckets.has('tiny:3.3.3.3')).toBe(true);
    });
  });

  test('桶上限防御：全部活跃（未过期）时逐出最旧桶，新键仍可入桶', function() {
    var t = make();
    var buckets = t.limiter.__buckets;
    for (var i = 0; i < 10000; i++) {
      buckets.set('live:' + i, { count: 1, start: T0 - (10000 - i) }); // 越旧 start 越小
    }
    return hit(t.tiny, '4.4.4.4').then(function(res) {
      expect(res.status).toBe(200);
      expect(buckets.size).toBeLessThanOrEqual(10000);
      expect(buckets.has('live:0')).toBe(false);   // 最旧者被逐出
      expect(buckets.has('live:9999')).toBe(true); // 新近者保留
      expect(buckets.has('tiny:4.4.4.4')).toBe(true);
    });
  });
});

/* ===== 集成：真实 app（login / register / ai chat）===== */

function postLogin(body, env, ip) {
  var headers = { 'Content-Type': 'application/json' };
  if (ip) headers['CF-Connecting-IP'] = ip;
  return app.request('/api/auth/login', {
    method: 'POST', headers: headers, body: JSON.stringify(body)
  }, env);
}

function postRegister(body, env, ip) {
  var headers = { 'Content-Type': 'application/json' };
  if (ip) headers['CF-Connecting-IP'] = ip;
  return app.request('/api/auth/register', {
    method: 'POST', headers: headers, body: JSON.stringify(body)
  }, env);
}

describe('POST /api/auth/login 限流（5 次/分钟/IP）', function() {
  /* 用缺密码的请求体：前 5 次落在 handler 的 400 校验（不查库），第 6 次被限流器 429 */
  test('同 IP 连续第 6 次 → 429 + 中文文案，前 5 次为 400', async function() {
    var env = makeEnv([]).env;
    for (var i = 0; i < 5; i++) {
      var res = await postLogin({ username: 'alice', password: '' }, env, '5.5.5.5');
      expect(res.status).toBe(400);
    }
    var blocked = await postLogin({ username: 'alice', password: '' }, env, '5.5.5.5');
    expect(blocked.status).toBe(429);
    var data = await blocked.json();
    expect(data.error).toBe('登录尝试过多，请稍后再试');
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
    expect(blocked.headers.get('RateLimit-Limit')).toBe('5');
  });

  test('IP 键隔离：A 打满后 B 的首次请求不受影响', async function() {
    var env = makeEnv([]).env;
    for (var i = 0; i < 6; i++) {
      await postLogin({ username: 'alice', password: '' }, env, '6.6.6.6');
    }
    var res = await postLogin({ username: 'alice', password: '' }, env, '7.7.7.7');
    expect(res.status).toBe(400); // 不是 429：独立桶
  });
});

describe('POST /api/auth/register 限流（15 次/分钟/IP，旧 authLimiter 同量级）', function() {
  test('同 IP 连续第 16 次 → 429，前 15 次为 400', async function() {
    var env = makeEnv([]).env;
    for (var i = 0; i < 15; i++) {
      var res = await postRegister({ username: '', password: '' }, env, '8.8.8.8');
      expect(res.status).toBe(400);
    }
    var blocked = await postRegister({ username: '', password: '' }, env, '8.8.8.8');
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error).toBe('注册请求过于频繁，请稍后再试');
  });
});

describe('POST /api/ai/chat 限流（10 次/分钟/用户）', function() {
  function chatEnv() {
    /* chat 走"无自有 key + 无平台 token"的 400 快路径：仅需 session/profile mock */
    return makeEnv([
      { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 9 }]) },
      { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
      { match: /SELECT glm_api_key_enc FROM user_profiles/, result: ok.select([{ glm_api_key_enc: null }]) },
      { match: /SELECT/, result: ok.select([]) }
    ]).env;
  }

  async function postChat(env, userId) {
    var token = await signToken({ userId: userId, username: 'u' + userId, role: 'user' }, env.JWT_SECRET, 3600);
    return app.request('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] })
    }, env);
  }

  test('同用户第 11 次 → 429，前 10 次为 400（无 key 引导文案）', async function() {
    var env = chatEnv();
    for (var i = 0; i < 10; i++) {
      var res = await postChat(env, 1);
      expect(res.status).toBe(400);
    }
    var blocked = await postChat(env, 1);
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error).toBe('AI 请求过于频繁，请稍后再试');
  });

  test('userId 键隔离：用户 1 打满后用户 2 不受限', async function() {
    var env = chatEnv();
    for (var i = 0; i < 11; i++) {
      await postChat(env, 1);
    }
    var res = await postChat(env, 2);
    expect(res.status).toBe(400); // 不是 429：独立桶
  });

  test('未登录请求 401，不占限流桶（limiter 挂在 authenticateToken 之后）', async function() {
    var env = chatEnv();
    for (var i = 0; i < 11; i++) {
      var res = await app.request('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] })
      }, env);
      expect(res.status).toBe(401);
    }
    // 匿名请求打完 11 次后，合法用户仍不受影响（计数键为 userId，与匿名无关）
    var res = await postChat(env, 1);
    expect(res.status).toBe(400);
  });
});

/* ===== 官方 binding 升级缝（Block 14 预演）===== */

describe('binding 升级缝：env.RATE_LIMITER 在位时改走官方 binding', function() {
  test('limit({ key, rate, period }) 被正确调用，success:false → 429', async function() {
    var calls = [];
    var fakeBinding = {
      limit: function(opts) { calls.push(opts); return Promise.resolve({ success: false }); }
    };
    var env = makeEnv([], { RATE_LIMITER: fakeBinding }).env;
    var res = await postLogin({ username: 'alice', password: '' }, env, '9.9.9.9');
    expect(res.status).toBe(429);
    expect(calls.length).toBe(1);
    expect(calls[0].key).toBe('login:9.9.9.9');
    expect(calls[0].rate).toBe(5);    // login 额度 → binding rate
    expect(calls[0].period).toBe(60); // 窗口秒数
  });

  test('success:true → 放行进 handler（400 校验路径）', async function() {
    var fakeBinding = { limit: function() { return Promise.resolve({ success: true }); } };
    var env = makeEnv([], { RATE_LIMITER: fakeBinding }).env;
    var res = await postLogin({ username: 'alice', password: '' }, env, '9.9.9.9');
    expect(res.status).toBe(400);
  });

  test('binding 抛错 → fail-open 放行（限流器故障不拖垮登录可用性）', async function() {
    var fakeBinding = { limit: function() { return Promise.reject(new Error('binding down')); } };
    var env = makeEnv([], { RATE_LIMITER: fakeBinding }).env;
    var res = await postLogin({ username: 'alice', password: '' }, env, '9.9.9.9');
    expect(res.status).toBe(400); // 放行到 handler 校验，而非 429/500
  });
});

/* ===== clientIp 取值口径 ===== */

describe('clientIp', function() {
  test('CF-Connecting-IP 优先；缺失落 unknown 桶（不信任可伪造的 XFF）', function() {
    var c = { req: { header: function(name) {
      if (name === 'cf-connecting-ip') return '1.2.3.4';
      if (name === 'x-forwarded-for') return 'evil.example';
      return null;
    } } };
    expect(clientIp(c)).toBe('1.2.3.4');
    var noIp = { req: { header: function() { return null; } } };
    expect(clientIp(noIp)).toBe('unknown');
  });
});
