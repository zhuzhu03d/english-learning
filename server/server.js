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

// 复审 S2 & 审计 🟠-5：仅在明确反代部署（TRUST_PROXY=true）时信任 X-Forwarded-For。
// 无条件 trust proxy=1 时，直连部署下攻击者可每请求伪造 XFF 轮换 IP，
// 使登录限流（5/min/IP）与全局限流全部失效，且 session 审计 IP 可被污染。
// 生产在 nginx/ALB 后部署时须在 .env 显式设置 TRUST_PROXY=true。
app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);

// Security headers
// 审计 🟠-2：CSP 由禁用改为启用（配合 🔴-1/🔴-2 的 XSS 修复做纵深防御）。
// 前置调查结论（2026-10-16 grep 根目录 index.html / templates/ / js/ / app.js）：
//   - 无内联 <script> 块、无 eval/new Function，脚本全部外链同源 → script-src 'self'
//   - 原 5 个内联 onclick 话题 chips 已改为 data-chat-prompt + 事件委托（e2e 落地，
//     2026-10-17），script-src 不再需要 'unsafe-hashes' 与任何哈希
//   - style-src 保留 'unsafe-inline'：前端大量使用行内 style="..."（仅样式，遗留面）
//   - connect-src 额外放行 https://open.bigmodel.cn：app.js callGLM 在服务端代理不可用
//     时回退为浏览器直连 BYO Key（index.html"获取 Key"功能），不放开会静默破坏该特性
//   - media-src/blob: img-src/blob:/data: 覆盖录音回放（URL.createObjectURL）与头像
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'"],
      'style-src': ["'self'", "'unsafe-inline'"],
      'img-src': ["'self'", 'data:', 'blob:'],
      'connect-src': ["'self'", 'https://open.bigmodel.cn'],
      'media-src': ["'self'", 'blob:'],
      'font-src': ["'self'", 'data:'],
      'object-src': ["'none'"],
      'base-uri': ["'self'"],
      'form-action': ["'self'"],
      'frame-ancestors': ["'none'"]
    }
  }
}));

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
// P1 切片：writing 模块上线（019_writing_schema + seed-writing + 契约修复 + AI 降级本地规则评估）
app.use('/api/writing', authenticateToken, require('./routes/writing'));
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
// P1 切片：upload 模块上线（020_uploads：users.avatar_url + file_uploads 反推建表；
// avatar 契约修复：5MB 仅图片 multer + {success,url} 响应 + 400 中文错误映射）。
// 旧注释挂载在挂载层包 authenticateToken，现路由内部已逐端点鉴权（avatar/audio/delete），
// 挂载层不再重复包裹。
app.use('/api/upload', require('./routes/upload'));
// P1 切片：uploads 静态目录直出——头像 url "/uploads/avatars/<文件名>" 供 <img src>
// 直接使用，静态访问不要求登录；须挂在前端根静态之前，避免被 ../ 根目录 static 抢先 miss。
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 审计 🟠-1：根目录 static 会把整个仓库免鉴权直出（后端源码、migrations、
// server/logs/requests.log、docs/ 审计文档、jest-result.json、.git/ 等），
// 且 /server/uploads/** 二次暴露上传目录。此处为根 static 的前置封锁中间件：
// 命中封锁清单的请求一律 404；/api/* 与 /uploads/* 挂载在本中间件之前，不受影响。
// 必须保持可访问的前端资产（index.html/app.js/api.js/style.css/vocab-data.js/
// css//js//data//templates/）均不在封锁清单内，SPA fallback 行为不受影响。
var BLOCKED_STATIC_PREFIXES = [
  '/server',      // 后端源码、migrations、logs、config、二次暴露的 /server/uploads
  '/docs',        // 审计报告等文档
  '/tests',       // 测试代码
  '/scripts',     // 根目录脚本（server/scripts 已被 /server 覆盖）
  '/node_modules',
  '/coverage'
];
// 源码/配置/数据类扩展名：前端资产只需 .html/.js/.css/.ico/.png/.mp3 等，
// .md/.py/.sql/.log/.json 等一律不直出（根级 package.json、jest-result.json、
// *.md 审计文档、extract_words.py、migrations 全部被覆盖）
var BLOCKED_STATIC_EXT_RE = /\.(md|markdown|py|sql|log|json|env|lock|sh|bash|bat|ps1|pem|key|crt|yml|yaml)$/i;

// 解码 URL 路径（循环至多 3 次以防 %252e 双重编码），畸形编码返回 null
function decodeStaticPath(p) {
  var decoded = p;
  for (var i = 0; i < 3; i++) {
    var next;
    try {
      next = decodeURIComponent(decoded);
    } catch (err) {
      return null;
    }
    if (next === decoded) return decoded;
    decoded = next;
  }
  return decoded;
}

function blockRepoStatic(req, res, next) {
  var decoded = decodeStaticPath(req.path);
  if (decoded === null) {
    return res.status(404).json({ error: 'Not found' });
  }
  // 反斜杠归一为斜杠（Windows 下 static 解析 \ 为分隔符）
  decoded = decoded.replace(/\\/g, '/');
  var lower = decoded.toLowerCase();
  for (var i = 0; i < BLOCKED_STATIC_PREFIXES.length; i++) {
    if (lower.indexOf(BLOCKED_STATIC_PREFIXES[i]) === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
  }
  var segments = decoded.split('/');
  for (var j = 0; j < segments.length; j++) {
    // 点文件/点目录（.env/.git/.zcode/.github 等含未来新增）与 '.'/'..' 穿越段一律封锁
    if (segments[j].charAt(0) === '.') {
      return res.status(404).json({ error: 'Not found' });
    }
  }
  if (BLOCKED_STATIC_EXT_RE.test(decoded)) {
    return res.status(404).json({ error: 'Not found' });
  }
  next();
}

// Serve static frontend files
app.use(blockRepoStatic);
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
