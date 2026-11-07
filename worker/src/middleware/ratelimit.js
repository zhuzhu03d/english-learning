'use strict';

/* ===== 限流中间件（Block 12 遗留 TODO 落地）=====
 * 额度对齐旧栈 server/middleware/rateLimiter.js 的先例：
 *   /api/auth/login      5 次/分钟/IP（旧 loginLimiter）
 *   /api/auth/register   15 次/分钟/IP（旧 authLimiter 同量级）
 *   /api/ai/chat         10 次/分钟/用户（旧 aiLimiter，worker 侧口径已在 app.js 注明为 10 req/min）
 *
 * 【选型记录 2026-11-07，本机 wrangler 4.158.0】
 * 官方 Rate Limiting binding 的现代形态（wrangler.toml 只写裸 binding、代码侧
 * env.<NAME>.limit({ key, rate, period }) 返回 { success }）在本机版本【不支持】：
 *   - config-schema.json / wrangler-dist/cli.d.ts 的 ratelimits 定义只接受
 *     已废弃的 beta 形态 { name, namespace_id, simple: { limit, period: 10|60 } }；
 *   - wrangler-dist/cli.js convertConfigToBindings 的 case "ratelimit" 无条件读
 *     binding.simple.limit —— 现代 GA 形态（无 simple 字段）在配置转换阶段即 TypeError。
 * 因此默认实现为【内存固定窗口】中间件，同时保留官方 binding 升级缝：
 * 若 env.RATE_LIMITER 存在且暴露 limit()，本中间件自动改走官方 binding
 * （透传 key/rate/period），路由挂载与额度配置零改动（见 wrangler.toml Block 14 TODO）。
 *
 * 【内存限流的隔离粒度】计数 Map 挂模块作用域 = 每 isolate 一份：
 *   - 单 isolate 内所有请求共享计数；consume 的读-改-写无 await 断点，
 *     在 isolate 事件循环内天然原子，无竞态；
 *   - 多实例放大：同 colo 高流量会起 N 个 isolate（多 colo 再乘 colo 数），
 *     公网实际额度 ≈ 配置值 × N —— 免费层可接受的近似；精确跨实例计数
 *     待 Block 14 切官方 binding（边缘全局生效）解决。
 *
 * 【内存安全】桶数量上限 MAX_BUCKETS：超限时先清扫过期桶，仍超限则逐出
 * 最旧桶，防止攻击者用海量伪造 IP 把 Map 撑爆（限流器自身不能成为 DoS 面）。
 *
 * 【失败语义】binding 调用/计数异常时 fail-open（放行 + console.error）：
 * 限流器故障不应拖垮登录可用性；内存路径无外呼，实际不会抛。
 */

/* Block 14 切官方 binding 时的 binding 名（wrangler.toml 加同名 binding 即生效） */
var RATE_LIMIT_BINDING_NAME = 'RATE_LIMITER';

/* 桶总量上限（防御性；正常流量远达不到） */
var MAX_BUCKETS = 10000;

/* 所有 limiter 实例的桶表注册表，供测试一键清空
 * （jest 按测试文件隔离模块注册表，跨文件互不影响） */
var allBuckets = [];

/**
 * 取客户端真实 IP。
 * CF-Connecting-IP 由 Cloudflare 边缘写入，客户端伪造会被覆盖（同 middleware/auth.js
 * 的取法）。刻意不回退 X-Forwarded-For：Workers 无受信代理链，XFF 可被客户端
 * 任意伪造，伪造轮换即可绕过限流；无该头的请求（本地直连/测试）统一落 'unknown' 桶，
 * 同桶互相挤占属保守行为（宁可误伤不可放空）。
 */
function clientIp(c) {
  return c.req.header('cf-connecting-ip') || 'unknown';
}

/**
 * 创建限流中间件（Hono middleware 签名：async (c, next) => ...）。
 * @param {Object} options
 * @param {number} options.windowMs  窗口时长毫秒（默认 60000）
 * @param {number} options.max       窗口内允许的最大请求数（第 max+1 次起 429，
 *                                   与 express-rate-limit 固定窗口语义一致）
 * @param {Function} options.key     (c) => 完整隔离键，如 'login:1.2.3.4' / 'ai:user:7'
 * @param {string}  [options.message] 429 响应体文案（{ error: message }）
 */
function createRateLimiter(options) {
  if (!options || !options.max || !options.key) {
    throw new Error('createRateLimiter 需要 max 与 key 选项');
  }
  var windowMs = options.windowMs || 60 * 1000;
  var max = options.max;
  var keyOf = options.key;
  var message = options.message || '请求过于频繁，请稍后再试';
  var periodSeconds = Math.round(windowMs / 1000);

  var buckets = new Map();
  allBuckets.push(buckets);

  /* 桶超限清扫：先清过期，仍超限则按窗口起点逐出最旧桶，至少腾出 1 个空位 */
  function sweepExpired(nowMs) {
    buckets.forEach(function(bucket, key) {
      if (nowMs - bucket.start >= windowMs) buckets.delete(key);
    });
    if (buckets.size >= MAX_BUCKETS) {
      var oldest = Array.from(buckets.entries())
        .sort(function(a, b) { return a[1].start - b[1].start; })
        .slice(0, buckets.size - MAX_BUCKETS + 1);
      oldest.forEach(function(entry) { buckets.delete(entry[0]); });
    }
  }

  /**
   * 消耗一次配额。
   * @returns {Promise<{allowed: boolean, retryAfterSeconds: number}>}
   */
  async function consume(key, env) {
    /* --- 官方 binding 缝（Block 14 生效路径）--- */
    var binding = env && env[RATE_LIMIT_BINDING_NAME];
    if (binding && typeof binding.limit === 'function') {
      try {
        var r = await binding.limit({ key: key, rate: max, period: periodSeconds });
        return { allowed: !!(r && r.success), retryAfterSeconds: periodSeconds };
      } catch (err) {
        console.error('[ratelimit] binding 调用失败，fail-open:', err);
        return { allowed: true, retryAfterSeconds: periodSeconds };
      }
    }

    /* --- 内存固定窗口（当前默认路径）--- */
    var nowMs = Date.now();
    if (buckets.size >= MAX_BUCKETS) sweepExpired(nowMs);

    var bucket = buckets.get(key);
    if (!bucket || nowMs - bucket.start >= windowMs) {
      /* 新窗口：读-改-写同步完成，无 await 断点，isolate 内原子 */
      buckets.set(key, { count: 1, start: nowMs });
      return { allowed: true, retryAfterSeconds: periodSeconds };
    }
    bucket.count += 1;
    return {
      allowed: bucket.count <= max,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.start + windowMs - nowMs) / 1000))
    };
  }

  var rateLimiter = async function(c, next) {
    var result = { allowed: true, retryAfterSeconds: periodSeconds };
    try {
      result = await consume(keyOf(c), c.env);
    } catch (err) {
      console.error('[ratelimit] 计数失败，fail-open:', err);
    }
    if (result.allowed) {
      return next();
    }
    /* 429：{error} 形态对齐全站错误契约（前端 api.js 读 err.error），
     * Retry-After 提示窗口重置秒数，RateLimit-Limit 对齐旧栈 standardHeaders */
    return c.json({ error: message }, 429, {
      'Retry-After': String(result.retryAfterSeconds),
      'RateLimit-Limit': String(max)
    });
  };

  /* 测试挂钩：暴露内部桶表（窗口滚动/逐出用例直接拨窗口起点） */
  rateLimiter.__buckets = buckets;
  rateLimiter.__options = { windowMs: windowMs, max: max };

  return rateLimiter;
}

/* 测试辅助：清空所有 limiter 的计数（beforeEach 调用，保证用例互不串桶） */
function __resetForTests() {
  allBuckets.forEach(function(buckets) { buckets.clear(); });
}

module.exports = {
  createRateLimiter: createRateLimiter,
  clientIp: clientIp,
  RATE_LIMIT_BINDING_NAME: RATE_LIMIT_BINDING_NAME,
  __resetForTests: __resetForTests
};
