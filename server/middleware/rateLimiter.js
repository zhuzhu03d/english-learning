/**
 * Rate Limiter Middleware
 * Unified multi-level rate limiting built on `express-rate-limit`.
 * All limiters (global, auth, endpoint-specific) are defined here so that
 * server.js and individual route modules import from a single source.
 */

var rateLimit = require('express-rate-limit');

/**
 * Factory wrapper that applies sane defaults shared by every limiter.
 * @param {Object} options - express-rate-limit options (windowMs, max, message, keyGenerator...)
 * @returns {Function} Express middleware
 */
function createRateLimiter(options) {
  return rateLimit(Object.assign({
    windowMs: 60 * 1000,            // default window: 1 minute
    max: 100,                       // default limit: 100 requests/window
    standardHeaders: true,          // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false,           // Disable the `X-RateLimit-*` headers
    message: 'Too many requests, please try again later.'
  }, options));
}

// ============================================================
// Global limiters (mounted at the app level in server.js)
// ============================================================

/**
 * General API rate limiter: 100 requests per minute per IP.
 */
var generalLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: '请求过于频繁，请稍后再试' }
});

/**
 * Login rate limiter: 5 login attempts per minute per IP.
 */
var loginLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: '登录尝试过多，请稍后再试' }
});

// ============================================================
// Endpoint-specific limiters (mounted by individual route modules)
// ============================================================

/**
 * General per-route API limiter: 120 requests per minute per IP.
 */
var apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  message: 'API rate limit exceeded. Please slow down.'
});

/**
 * Auth limiter: 15 login/register attempts per minute per IP.
 */
var authLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: 'Too many authentication attempts. Please wait a minute before trying again.'
});

/**
 * Strict auth limiter for password reset: 5 attempts per 5 minutes.
 */
var strictAuthLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 5,
  message: 'Too many attempts. Please try again later.'
});

/**
 * Upload limiter: 20 uploads per minute per user.
 */
var uploadLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  // 审计 🟡-12：authMiddleware 只注入 req.userId（不设 req.user），
  // 原写法恒走 req.ip 回退，同 NAT 出口用户互相挤占配额；未登录（挂载层无鉴权时）回退 IP
  keyGenerator: function(req) { return (req.userId ? 'user:' + req.userId : req.ip); },
  message: 'Upload rate limit exceeded. Please wait before uploading more files.'
});

/**
 * AI/Chat limiter: 50 queries per minute per user.
 */
var aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 50,
  // 审计 🟡-12：同 uploadLimiter，按 req.userId 维度限流
  keyGenerator: function(req) { return (req.userId ? 'ai:' + req.userId : req.ip); },
  message: 'AI query rate limit reached. Please take a short break.'
});

/**
 * Search limiter: 60 searches per minute per IP.
 */
var searchLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'Search rate limit exceeded. Please slow down your requests.'
});

module.exports = {
  createRateLimiter: createRateLimiter,
  generalLimiter: generalLimiter,
  loginLimiter: loginLimiter,
  apiLimiter: apiLimiter,
  authLimiter: authLimiter,
  strictAuthLimiter: strictAuthLimiter,
  uploadLimiter: uploadLimiter,
  aiLimiter: aiLimiter,
  searchLimiter: searchLimiter
};
