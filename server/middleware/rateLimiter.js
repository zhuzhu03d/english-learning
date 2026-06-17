/**
 * Rate Limiter Middleware
 * Multi-level rate limiting: IP-based, user-based, API endpoint-based.
 * Uses in-memory storage with configurable windows and limits.
 */

var limits = {};

/**
 * Create a rate limiter middleware factory.
 * @param {Object} options - Configuration
 * @returns {Function} Express middleware
 */
function createRateLimiter(options) {
  var opts = {
    windowMs: (options.windowMs || 60000),       // Time window in ms (default 1 min)
    maxRequests: (options.maxRequests || 100),      // Max requests per window
    keyGenerator: options.keyGenerator || null,     // Custom key function
    message: options.message || 'Too many requests, please try again later.',
    statusCode: options.statusCode || 429,
    skipFailedRequests: options.skipFailedRequests !== false,
    skipSuccessfulRequests: options.skipSuccessfulRequests || false,
    headers: options.headers !== false               // Send rate limit headers
  };

  return function rateLimiter(req, res, next) {
    // Skip if configured to do so
    if (opts.skip && opts.skip(req)) return next();

    // Generate key: default is IP address, or custom key generator
    var key = opts.keyGenerator ? opts.keyGenerator(req) : req.ip || req.connection.remoteAddress;

    // Check current count
    var now = Date.now();
    var record = limits[key];

    if (!record || now > record.startTime + opts.windowMs) {
      // New window or expired window - reset
      record = { count: 1, startTime: now };
      limits[key] = record;
    } else {
      record.count++;
    }

    // Set headers
    if (opts.headers) {
      res.setHeader('X-RateLimit-Limit', opts.maxRequests);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, opts.maxRequests - record.count));
      res.setHeader('X-RateLimit-Reset', Math.ceil((record.startTime + opts.windowMs - now) / 1000));
    }

    if (record.count > opts.maxRequests) {
      return res.status(opts.statusCode).json({
        error: opts.message,
        retryAfter: Math.ceil((record.startTime + opts.windowMs - now) / 1000)
      });
    }

    next();
  };
}

// Pre-configured limiters for common use cases

/**
 * General API rate limiter: 60 requests per minute per IP
 */
var apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 120,
  message: 'API rate limit exceeded. Please slow down.'
});

/**
 * Auth limiter: 10 login/register attempts per minute per IP
 */
var authLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 15,
  message: 'Too many authentication attempts. Please wait a minute before trying again.'
});

/**
 * Strict auth limiter for password reset: 3 attempts per 5 minutes
 */
var strictAuthLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxRequests: 5,
  message: 'Too many attempts. Please try again later.'
});

/**
 * Upload limiter: 10 uploads per minute per user
 */
var uploadLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  keyGenerator: function(req) { return (req.user ? 'user:' + req.user.id : req.ip); },
  message: 'Upload rate limit exceeded. Please wait before uploading more files.'
});

/**
 * AI/Chat limiter: 30 queries per minute per user
 */
var aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 50,
  keyGenerator: function(req) { return (req.user ? 'ai:' + req.user.id : req.ip); },
  message: 'AI query rate limit reached. Please take a short break.'
});

/**
 * Search limiter: 30 searches per minute per IP
 */
var searchLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 60,
  message: 'Search rate limit exceeded. Please slow down your requests.'
});

/**
 * Cleanup old records periodically (every 5 minutes)
 */
setInterval(function() {
  var now = Date.now();
  var maxAge = 10 * 60 * 1000; // Keep records up to 10 minutes past expiry
  for (var key in limits) {
    if (now > limits[key].startTime + maxAge) {
      delete limits[key];
    }
  }
}, 5 * 60 * 1000);

module.exports = {
  createRateLimiter: createRateLimiter,
  apiLimiter: apiLimiter,
  authLimiter: authLimiter,
  strictAuthLimiter: strictAuthLimiter,
  uploadLimiter: uploadLimiter,
  aiLimiter: aiLimiter,
  searchLimiter: searchLimiter
};
