/**
 * Request Logger Middleware
 * Logs HTTP request details for monitoring and debugging.
 * Outputs method, URL, status code, response time, and user info.
 */

var fs = require('fs');
var path = require('path');

var LOG_DIR = path.join(__dirname, '..', 'logs');
var LOG_FILE = path.join(LOG_DIR, 'requests.log');

// Ensure log directory exists
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

/**
 * Format a date object for logging.
 */
function formatDate(date) {
  return date.toISOString().replace('T', ' ').substring(0, 19);
}

/**
 * Color codes for terminal output (development only).
 */
var colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m'
};

/**
 * Request logger middleware.
 */
function requestLogger(req, res, next) {
  var start = Date.now();
  var method = req.method;
  var url = req.originalUrl || req.url;
  var ip = req.ip || req.connection.remoteAddress || '-';
  var userAgent = req.headers['user-agent'] || '-';

  // Truncate long URLs for readability
  var displayUrl = url.length > 150 ? url.substring(0, 147) + '...' : url;

  // Log request start
  if (process.env.NODE_ENV !== 'production') {
    console.log(colors.gray + '[' + formatDate(new Date()) + '] ' +
      colors.cyan + method + colors.reset + ' ' +
      colors.yellow + displayUrl + colors.reset + ' ' +
      colors.gray + '(' + ip + ')' + colors.reset);
  }

  // Capture response finish
  var originalEnd = res.end;
  res.end = function(chunk, encoding) {
    var duration = Date.now() - start;
    var statusCode = res.statusCode;

    // Build log entry
    var logEntry = {
      timestamp: formatDate(new Date()),
      method: method,
      url: url,
      statusCode: statusCode,
      duration: duration,
      durationFormatted: duration + 'ms',
      ip: ip,
      userAgent: userAgent.substring(0, 200),
      userId: req.user ? req.user.id : null,
      contentType: res.getHeader('content-type') || '-',
      contentLength: res.getHeader('content-length') || (chunk ? String(chunk).length : 0)
    };

    // Color-code status code
    var statusColor = statusCode >= 500 ? colors.red :
                         statusCode >= 400 ? colors.yellow :
                         statusCode >= 300 ? colors.cyan : colors.green;

    // Console output
    if (process.env.NODE_ENV !== 'production') {
      console.log(
        colors.gray + '[' + formatDate(new Date()) + '] ' +
        statusColor + statusCode + colors.reset + ' ' +
        colors.cyan + method + colors.reset + ' ' +
        colors.yellow + displayUrl + colors.reset + ' ' +
        colors.gray + logEntry.durationFormatted + colors.reset
      );
    }

    // Write to log file (append)
    try {
      var logLine = JSON.stringify(logEntry) + '\n';
      fs.appendFileSync(LOG_FILE, logLine, 'utf8');
    } catch (e) {
      // Silently fail file logging errors
    }

    // Call original end
    originalEnd.call(res, chunk, encoding);
  };

  next();
}

/**
 * Error-only logger - only logs requests that resulted in errors (4xx/5xx).
 */
function errorOnlyLogger(req, res, next) {
  var start = Date.now();

  var originalEnd = res.end;
  res.end = function(chunk, encoding) {
    if (res.statusCode >= 400) {
      var duration = Date.now() - start;
      console.log(
        '[ERROR] ' + formatDate(new Date()) + ' ' +
        req.method + ' ' + (req.originalUrl || req.url) + ' -> ' +
        res.statusCode + ' (' + duration + 'ms)'
      );

      try {
        var logEntry = {
          timestamp: formatDate(new Date()),
          method: req.method,
          url: req.originalUrl || req.url,
          statusCode: res.statusCode,
          duration: duration,
          ip: req.ip || '-',
          userId: req.user ? req.user.id : null,
          error: res.errorMessage || res.locals.error || 'Unknown error'
        };
        fs.appendFileSync(LOG_FILE, JSON.stringify(logEntry) + '\n', 'utf8');
      } catch(e) {}
    }
    originalEnd.call(res, chunk, encoding);
  };

  next();
}

/**
 * Slow request logger - logs requests taking longer than threshold.
 * @param {number} thresholdMs - Threshold in milliseconds (default 3000ms)
 */
function slowRequestLogger(thresholdMs) {
  var threshold = thresholdMs || 3000;

  return function(req, res, next) {
    var start = Date.now();

    var originalEnd = res.end;
    res.end = function(chunk, encoding) {
      var duration = Date.now() - start;
      if (duration > threshold) {
        console.log(
          '[SLOW] ' + formatDate(new Date()) + ' ' +
          req.method + ' ' + (req.originalUrl || req.url) + ' took ' +
          duration + 'ms (threshold: ' + threshold + 'ms)'
        );
      }
      originalEnd.call(res, chunk, encoding);
    };

    next();
  };
}

module.exports = {
  requestLogger: requestLogger,
  errorOnlyLogger: errorOnlyLogger,
  slowRequestLogger: slowRequestLogger,
  LOG_DIR: LOG_DIR,
  LOG_FILE: LOG_FILE
};
