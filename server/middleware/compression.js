/**
 * Compression Middleware
 * Gzip/compression support for response bodies.
 * Uses Node.js built-in zlib for compression.
 */

var zlib = require('zlib');

/**
 * Compression threshold - only compress responses larger than this (bytes).
 */
var THRESHOLD = 1024;

/**
 * Content types that should be compressed.
 */
var COMPRESSIBLE_TYPES = [
  'text/plain',
  'text/html',
  'text/css',
  'text/javascript',
  'application/javascript',
  'application/json',
  'application/xml',
  'text/xml',
  'image/svg+xml'
];

/**
 * Check if a content type should be compressed.
 */
function shouldCompress(contentType) {
  if (!contentType) return false;
  for (var i = 0; i < COMPRESSIBLE_TYPES.length; i++) {
    if (contentType.indexOf(COMPRESSIBLE_TYPES[i]) !== -1) return true;
  }
  return false;
}

/**
 * Compression middleware using gzip.
 */
function compressionMiddleware(req, res, next) {
  var originalWrite = res.write;
  var originalEnd = res.end;
  var chunks = [];

  // Only compress if client accepts gzip encoding
  var acceptEncoding = req.headers['accept-encoding'] || '';
  if (acceptEncoding.indexOf('gzip') === -1) {
    return next();
  }

  // Override write to buffer response data
  res.write = function(chunk) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  };

  // Override end to compress and send
  res.end = function(chunk) {
    if (chunk) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    var body = Buffer.concat(chunks);

    // Only compress if body exceeds threshold
    if (body.length < THRESHOLD) {
      res.setHeader('Content-Length', body.length);
      originalWrite.call(res, body);
      originalEnd.call(res);
      return;
    }

    // Set gzip header
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');

    zlib.gzip(body, function(err, compressed) {
      if (err) {
        console.error('Compression error:', err);
        // Fall back to uncompressed
        res.removeHeader('Content-Encoding');
        res.setHeader('Content-Length', body.length);
        originalWrite.call(res, body);
        originalEnd.call(res);
        return;
      }

      res.setHeader('Content-Length', compressed.length);
      originalWrite.call(res, compressed);
      originalEnd.call(res);
    });
  };

  next();
}

module.exports = {
  compression: compressionMiddleware,
  shouldCompress: shouldCompress,
  THRESHOLD: THRESHOLD,
  COMPRESSIBLE_TYPES: COMPRESSIBLE_TYPES
};
