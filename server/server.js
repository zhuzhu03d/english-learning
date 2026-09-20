require('dotenv').config();
var express = require('express');
var cors = require('cors');
var helmet = require('helmet');
var path = require('path');
var { generalLimiter, loginLimiter, authLimiter, strictAuthLimiter } = require('./middleware/rateLimiter');
var { requestLogger } = require('./middleware/requestLogger');
var errorHandler = require('./middleware/errorHandler');

// Startup validation of critical configuration (plan T3.4).
function validateConfig() {
  var jwtSecret = process.env.JWT_SECRET;
  var weakDefaults = [
    '', 'your_jwt_secret_here', 'default-secret', 'secret', 'changeme',
    'change-me', 'super-secret', 'jwt_secret'
  ];
  if (!jwtSecret || weakDefaults.indexOf(String(jwtSecret).trim()) !== -1 || String(jwtSecret).trim().length < 16) {
    console.error('FATAL: JWT_SECRET is missing or insecure. Set a strong JWT_SECRET (>= 16 chars) in .env.');
    console.error('Generate one with: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"');
    process.exit(1);
  }

  // 审计 C1：AES 加密密钥必须显式配置，不再允许硬编码兜底
  var aesKey = process.env.AES_ENCRYPTION_KEY;
  var placeholderKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  if (!aesKey || aesKey === placeholderKey || !/^[0-9a-fA-F]{64}$/.test(aesKey)) {
    console.error('FATAL: AES_ENCRYPTION_KEY is missing, is the known placeholder, or is not 64 hex chars (32 bytes).');
    console.error('Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
    process.exit(1);
  }

  // 审计 H4：生产环境不允许通配 CORS origin（credentials:true 时不安全）
  var corsOrigin = process.env.CORS_ORIGIN;
  if (process.env.NODE_ENV === 'production' && (!corsOrigin || corsOrigin === '*')) {
    console.error('FATAL: CORS_ORIGIN must be set to an explicit origin in production (not "*" or empty).');
    process.exit(1);
  }
}
validateConfig();

var app = express();

// 复审 S2：信任代理层，让 req.ip / rate-limit 取真实客户端 IP（非代理 IP）
// 生产环境在反代（nginx/ALB）后必设，否则限流按代理 IP 合并失效
app.set('trust proxy', 1);

// Security headers
app.use(helmet({ contentSecurityPolicy: false }));

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));

// Body parsing
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging (observability, plan T3.3)
app.use(requestLogger);

// Rate limiting (unified in middleware/rateLimiter.js)
app.use('/api/', generalLimiter);
app.use('/api/auth/login', loginLimiter);
// 审计 M3：挂载此前已定义但从未引用的限流器，防止批量注册/邮件轰炸
app.use('/api/auth/register', authLimiter);
app.use('/api/email/forgot-password', strictAuthLimiter);
app.use('/api/email/reset-password', strictAuthLimiter);

// API routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/state', require('./routes/state'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/data', require('./routes/data'));
app.use('/api/logs', require('./routes/logs'));
app.use('/api/email', require('./routes/email'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/notebook', require('./routes/notebook'));
app.use('/api/plans', require('./routes/plans'));
app.use('/api/leaderboard', require('./routes/leaderboard'));
app.use('/api/social', require('./routes/social'));
var authenticateToken = require('./middleware/authMiddleware').authenticateToken;
var adminMiddleware = require('./middleware/adminMiddleware');
app.use('/api/admin', authenticateToken, adminMiddleware, require('./routes/admin'));

// Learning module routes
// NOTE: The module routes below belong to the "B-generation" (modular) layer whose
// backing database schema does not yet exist. They are intentionally unmounted to
// avoid 500 errors. They will be re-mounted one-by-one as vertical-slice migrations
// + seed data are added (see migrations/012_vocabulary_schema.sql and onwards).
// Confirmed via frontend audit (api.js / app.js) that the active legacy frontend
// does not call any of these endpoints; only the unfinished modular js/modules
// layer references some of them (P2 scope).
// Vocabulary is re-mounted: schema (012) + service are ready (see T2.4).
app.use('/api/vocabulary', authenticateToken, require('./routes/vocabulary'));
// P1 切片：games 模块上线（013_games_schema + seed-games + service 方法已就绪）
app.use('/api/games', authenticateToken, require('./routes/games'));
// P1 切片：grammar 模块上线（014_grammar_schema + seed-grammar + 路由适配 service）
app.use('/api/grammar', authenticateToken, require('./routes/grammar'));
// P1 切片：reading 模块上线（015_reading_schema + seed-reading + 路由适配 service）
app.use('/api/reading', authenticateToken, require('./routes/reading'));
// P1 切片：listening 模块上线（018_listening_schema + seed-listening + service B 代重写）
app.use('/api/listening', authenticateToken, require('./routes/listening'));
// app.use('/api/writing', authenticateToken, require('./routes/writing'));
// app.use('/api/speaking', authenticateToken, require('./routes/speaking'));
// P1 切片：achievements 模块上线（路由 SQL 对齐 schema + 挂载）
app.use('/api/achievements', authenticateToken, require('./routes/achievements'));

// P1 切片：notifications 模块上线（017 migration + service 适配 + 挂载）
app.use('/api/notifications', authenticateToken, require('./routes/notifications'));
// Social routes (B-gen, schema pending)
// app.use('/api/messages', authenticateToken, require('./routes/messages'));
// app.use('/api/groups', authenticateToken, require('./routes/groups'));

// Utility routes (B-gen, schema pending)
// P1 切片：search 模块上线（service 适配 + 挂载）
app.use('/api/search', authenticateToken, require('./routes/search'));
// app.use('/api/reports', authenticateToken, require('./routes/reports'));
// app.use('/api/upload', authenticateToken, require('./routes/upload'));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '..')));

// 404 for unmatched API routes (all methods), unified JSON body (plan T3.4)
app.use('/api/*', function(req, res) {
  res.status(404).json({ error: 'API not found' });
});

// SPA fallback for non-API routes (client-side routing)
app.get('*', function(req, res) {
  if (!req.path.startsWith('/api/')) {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
  } else {
    res.status(404).json({ error: 'API not found' });
  }
});

// Error handler
app.use(errorHandler);

// Initialize database and start server
async function initDatabase() {
  try {
    var { runMigrations } = require('./scripts/migrate');

    if (process.env.DB_AUTO_MIGRATE === 'false') {
      // Validate-only mode: do not apply migrations at startup (production).
      // The database + schema_migrations must already be in place.
      console.log('DB_AUTO_MIGRATE=false: skipping migration application at startup');
    } else {
      await runMigrations();
    }

    console.log('Database initialized successfully');
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    console.error('Please ensure MySQL is running and the connection settings in .env are correct.');
    console.error('You may need to run: npm run migrate');
    process.exit(1);
  }
}

var PORT = process.env.PORT || 3000;

initDatabase().then(function() {
  app.listen(PORT, function() {
    console.log('English Learning Server running on http://localhost:' + PORT);
  });
});
