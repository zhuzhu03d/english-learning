require('dotenv').config();
var express = require('express');
var cors = require('cors');
var helmet = require('helmet');
var path = require('path');
var rateLimit = require('express-rate-limit');
var errorHandler = require('./middleware/errorHandler');

var app = express();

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

// Rate limiting
var generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: '请求过于频繁，请稍后再试' }
});
app.use('/api/', generalLimiter);

var loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: '登录尝试过多，请稍后再试' }
});
app.use('/api/auth/login', loginLimiter);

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
app.use('/api/vocabulary', authenticateToken, require('./routes/vocabulary'));
app.use('/api/grammar', authenticateToken, require('./routes/grammar'));
app.use('/api/reading', authenticateToken, require('./routes/reading'));
app.use('/api/listening', authenticateToken, require('./routes/listening'));
app.use('/api/writing', authenticateToken, require('./routes/writing'));
app.use('/api/speaking', authenticateToken, require('./routes/speaking'));
app.use('/api/games', authenticateToken, require('./routes/games'));
app.use('/api/achievements', authenticateToken, require('./routes/achievements'));

// Social & notification routes
app.use('/api/notifications', authenticateToken, require('./routes/notifications'));
app.use('/api/messages', authenticateToken, require('./routes/messages'));
app.use('/api/groups', authenticateToken, require('./routes/groups'));

// Utility routes
app.use('/api/search', authenticateToken, require('./routes/search'));
app.use('/api/reports', authenticateToken, require('./routes/reports'));
app.use('/api/upload', authenticateToken, require('./routes/upload'));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '..')));

// SPA fallback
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
var pool = require('./config/database');

async function initDatabase() {
  try {
    var mysql = require('mysql2/promise');
    // First, connect without database to create it
    var initConn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      charset: 'utf8mb4'
    });

    var dbName = process.env.DB_NAME || 'english_learning';
    await initConn.execute('CREATE DATABASE IF NOT EXISTS `' + dbName + '` DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci');
    await initConn.end();
    console.log('Database "' + dbName + '" created/verified');

    // Now run all migrations using the pool (which has the database specified)
    var fs = require('fs');
    var files = fs.readdirSync(path.join(__dirname, 'migrations')).filter(function(f) { return f.endsWith('.sql'); }).sort();
    var conn = await pool.getConnection();
    for (var f = 0; f < files.length; f++) {
      var sql = fs.readFileSync(path.join(__dirname, 'migrations', files[f]), 'utf8');
      var statements = sql.split(';').filter(function(s) { return s.trim().length > 0 && !s.trim().toUpperCase().startsWith('CREATE DATABASE') && !s.trim().toUpperCase().startsWith('USE '); });
      for (var i = 0; i < statements.length; i++) {
        try { await conn.query(statements[i]); } catch (e) {
          if (!e.message.includes('already exists') && !e.message.includes('Duplicate column')) console.warn('Migration warning:', e.message);
        }
      }
    }
    conn.release();
    console.log('Database initialized successfully');
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    console.error('Please ensure MySQL is running and the connection settings in .env are correct.');
    process.exit(1);
  }
}

var PORT = process.env.PORT || 3000;

initDatabase().then(function() {
  app.listen(PORT, function() {
    console.log('English Learning Server running on http://localhost:' + PORT);
  });
});
