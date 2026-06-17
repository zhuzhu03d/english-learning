/**
 * CORS Configuration Middleware
 * Configures Cross-Origin Resource Sharing headers for the API.
 */

var corsOptions = {
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
    'X-CSRF-Token'
  ],
  credentials: true,
  maxAge: 86400,           // Pre-flight cache: 24 hours
  exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Pages', 'X-RateLimit-Remaining']
};

/**
 * CORS middleware for Express.
 * Handles preflight OPTIONS requests and sets appropriate headers.
 */
function corsMiddleware(req, res, next) {
  // Get origin from request
  var origin = req.headers.origin;

  // Handle preflight OPTIONS request
  if (req.method === 'OPTIONS') {
    res.header('Access-Control-Allow-Origin', origin || corsOptions.origin);
    res.header('Access-Control-Allow-Methods', corsOptions.methods.join(', '));
    res.header('Access-Control-Allow-Headers', corsOptions.allowedHeaders.join(', '));
    res.header('Access-Control-Max-Age', corsOptions.maxAge);
    res.header('Access-Control-Allow-Credentials', String(corsOptions.credentials));
    return res.sendStatus(204);
  }

  // Set CORS headers on actual requests
  res.header('Access-Control-Allow-Origin', origin || corsOptions.origin);
  res.header('Access-Control-Allow-Credentials', String(corsOptions.credentials));

  // Expose custom headers to client
  if (corsOptions.exposedHeaders) {
    res.header('Access-Control-Expose-Headers', corsOptions.exposedHeaders.join(', '));
  }

  next();
}

/**
 * Create a restricted CORS config for specific routes (e.g., admin endpoints).
 */
function restrictedCors(allowedOrigins) {
  return function(req, res, next) {
    var origin = req.headers.origin;
    if (allowedOrigins.indexOf(origin) === -1) {
      return res.status(403).json({ error: 'CORS policy: Origin not allowed' });
    }
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    next();
  };
}

module.exports = {
  cors: corsMiddleware,
  corsOptions: corsOptions,
  restrictedCors: restrictedCors
};
