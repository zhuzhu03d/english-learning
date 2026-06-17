var express = require('express');
var bcrypt = require('bcryptjs');
var pool = require('../config/database');
var { authenticateToken, generateToken } = require('../middleware/authMiddleware');
var logger = require('../utils/logger');

var router = express.Router();

// POST /api/auth/register
router.post('/register', async function(req, res, next) {
  try {
    var username = (req.body.username || '').trim();
    var password = req.body.password || '';

    // Validation
    if (!username || username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: '用户名需要3-20个字符' });
    }
    if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/.test(username)) {
      return res.status(400).json({ error: '用户名只能包含字母、数字、下划线或中文' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: '密码至少6个字符' });
    }

    // Check if user exists
    var [existing] = await pool.execute('SELECT id FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(409).json({ error: '用户名已存在' });
    }

    // Hash password
    var salt = await bcrypt.genSalt(12);
    var hash = await bcrypt.hash(password, salt);

    // Create user
    var [result] = await pool.execute(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [username, hash]
    );
    var userId = result.insertId;

    // Create profile with defaults
    await pool.execute(
      'INSERT INTO user_profiles (user_id) VALUES (?)',
      [userId]
    );

    // Generate token
    var token = generateToken(userId, username, 'user', req);

    logger.logOperation(userId, 'register', '用户注册', req);

    res.json({
      token: token,
      user: { id: userId, username: username },
      state: null  // New user, no state yet
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async function(req, res, next) {
  try {
    var username = (req.body.username || '').trim();
    var password = req.body.password || '';

    if (!username || !password) {
      return res.status(400).json({ error: '请输入用户名和密码' });
    }

    // Get user
    var [users] = await pool.execute(
      'SELECT id, username, password_hash, legacy_hash, legacy_salt, login_attempts, locked_until, role FROM users WHERE username = ?',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    var user = users[0];

    // Check lockout
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      var waitSec = Math.ceil((new Date(user.locked_until) - new Date()) / 1000);
      return res.status(429).json({ error: '登录尝试过多，请 ' + waitSec + ' 秒后再试' });
    }

    var matched = false;

    // Try bcrypt first
    matched = await bcrypt.compare(password, user.password_hash);

    // If bcrypt fails, try legacy FNV-1a hash
    if (!matched && user.legacy_hash && user.legacy_salt) {
      var legacyResult = verifyLegacyHash(password, user.legacy_hash, user.legacy_salt);
      if (legacyResult) {
        matched = true;
        // Upgrade to bcrypt
        var newHash = await bcrypt.hash(password, 12);
        await pool.execute(
          'UPDATE users SET password_hash = ?, legacy_hash = NULL, legacy_salt = NULL WHERE id = ?',
          [newHash, user.id]
        );
      }
    }

    if (!matched) {
      // Increment login attempts
      var attempts = (user.login_attempts || 0) + 1;
      if (attempts >= 5) {
        await pool.execute(
          'UPDATE users SET login_attempts = ?, locked_until = DATE_ADD(NOW(), INTERVAL 30 SECOND) WHERE id = ?',
          [attempts, user.id]
        );
        return res.status(429).json({ error: '登录尝试过多，请 30 秒后再试' });
      } else {
        await pool.execute(
          'UPDATE users SET login_attempts = ? WHERE id = ?',
          [attempts, user.id]
        );
      }
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    // Reset login attempts on success
    await pool.execute(
      'UPDATE users SET login_attempts = 0, locked_until = NULL, last_login_at = NOW() WHERE id = ?',
      [user.id]
    );

    // Generate token
    var token = generateToken(user.id, user.username, user.role || 'user', req);

    logger.logOperation(user.id, 'login', '用户登录', req);

    // Load full state
    var state = await loadFullState(user.id);

    res.json({
      token: token,
      user: { id: user.id, username: user.username, role: user.role || 'user' },
      state: state
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/change-password
router.post('/change-password', authenticateToken, async function(req, res, next) {
  try {
    var oldPassword = req.body.oldPassword || '';
    var newPassword = req.body.newPassword || '';

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ error: '请输入旧密码和新密码' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: '新密码至少6个字符' });
    }

    var [users] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [req.userId]);
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }

    var matched = await bcrypt.compare(oldPassword, users[0].password_hash);
    if (!matched) {
      return res.status(401).json({ error: '旧密码错误' });
    }

    var newHash = await bcrypt.hash(newPassword, 12);
    await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.userId]);

    logger.logOperation(req.userId, 'change_password', '修改密码', req);

    res.json({ message: '密码修改成功' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async function(req, res, next) {
  try {
    var [users] = await pool.execute(
      'SELECT u.id, u.username, u.role, u.created_at, u.last_login_at, p.nickname, p.avatar_emoji FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id WHERE u.id = ?',
      [req.userId]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    var u = users[0];
    res.json({
      user: {
        id: u.id,
        username: u.username,
        role: u.role || 'user',
        nickname: u.nickname,
        avatarEmoji: u.avatar_emoji
      }
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/profile - Update profile (authenticated)
router.put('/profile', authenticateToken, async function(req, res, next) {
  try {
    var nickname = req.body.nickname;
    var avatarEmoji = req.body.avatarEmoji;

    if (nickname !== undefined && (typeof nickname !== 'string' || nickname.length > 30)) {
      return res.status(400).json({ error: '昵称最多30个字符' });
    }
    if (avatarEmoji !== undefined && (typeof avatarEmoji !== 'string' || avatarEmoji.length > 10)) {
      return res.status(400).json({ error: '头像表情最多10个字符' });
    }

    await pool.execute(
      'UPDATE user_profiles SET nickname = ?, avatar_emoji = ? WHERE user_id = ?',
      [nickname || null, avatarEmoji || null, req.userId]
    );

    logger.logOperation(req.userId, 'update_profile', '更新个人资料', req);

    res.json({ message: '个人资料更新成功' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/account - Delete account (authenticated)
router.delete('/account', authenticateToken, async function(req, res, next) {
  try {
    var password = req.body.password || '';
    if (!password) {
      return res.status(400).json({ error: '请输入密码确认删除' });
    }

    var [users] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [req.userId]);
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }

    var matched = await bcrypt.compare(password, users[0].password_hash);
    if (!matched) {
      return res.status(401).json({ error: '密码错误，无法删除账户' });
    }

    // Log the deletion before actually deleting
    logger.logOperation(req.userId, 'delete_account', '用户主动删除账户', req);

    // Delete user (cascades to all related tables)
    await pool.execute('DELETE FROM users WHERE id = ?', [req.userId]);

    res.json({ message: '账户已成功删除' });
  } catch (err) {
    next(err);
  }
});

// Legacy FNV-1a hash verification
function verifyLegacyHash(password, storedHash, salt) {
  var raw = password + ':' + salt;
  var h = 0x811c9dc5;
  for (var i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  var computed = 'v2$' + salt + '$' + ('00000000' + (h >>> 0).toString(16)).slice(-8);
  return computed === storedHash;
}

// Load full user state from all tables
async function loadFullState(userId) {
  var [profiles] = await pool.execute('SELECT * FROM user_profiles WHERE user_id = ?', [userId]);
  var profile = profiles[0] || {};

  var [studyDays] = await pool.execute('SELECT study_date FROM study_days WHERE user_id = ?', [userId]);
  var [learnedWords] = await pool.execute('SELECT word FROM learned_words WHERE user_id = ?', [userId]);
  var [records] = await pool.execute(
    'SELECT * FROM question_records WHERE user_id = ? ORDER BY created_at DESC LIMIT 2000',
    [userId]
  );
  var [games] = await pool.execute('SELECT game_type, played FROM games_played WHERE user_id = ?', [userId]);
  var [achievements] = await pool.execute('SELECT achievement_id FROM achievements_unlocked WHERE user_id = ?', [userId]);
  var [vocabStats] = await pool.execute('SELECT level, count FROM vocab_stats WHERE user_id = ?', [userId]);
  var [grammarStats] = await pool.execute('SELECT topic, correct, total FROM grammar_stats WHERE user_id = ?', [userId]);
  var [categoryStats] = await pool.execute('SELECT category, count FROM category_stats WHERE user_id = ?', [userId]);
  var [testScores] = await pool.execute('SELECT section, score FROM test_scores WHERE user_id = ? ORDER BY taken_at DESC', [userId]);

  return {
    _version: profile.data_version || 2,
    xp: profile.xp || 0,
    level: profile.level || 1,
    streak: profile.streak || 0,
    nickname: profile.nickname || null,
    avatarEmoji: profile.avatar_emoji || null,
    lastStudyDate: profile.last_study_date ? formatDate(profile.last_study_date) : null,
    studyDays: studyDays.map(function(r) { return formatDate(r.study_date); }),
    learnedWords: learnedWords.map(function(r) { return r.word; }),
    questionRecords: records.map(function(r) {
      return {
        type: r.type,
        word: r.word,
        question: r.question,
        topic: r.topic,
        level: r.level,
        correct: !!r.correct,
        xp: r.xp,
        score: r.score,
        total: r.total,
        similarity: r.similarity ? parseFloat(r.similarity) : null,
        wordCount: r.word_count,
        perfect: !!r.perfect,
        userAnswer: r.user_answer,
        timestamp: new Date(r.created_at).getTime()
      };
    }),
    dailyXpEarned: profile.daily_xp_earned || 0,
    dailyGoal: profile.daily_goal || 20,
    dailyWordGoal: profile.daily_word_goal || 10,
    dailyDate: profile.daily_date ? formatDate(profile.daily_date) : null,
    darkMode: !!profile.dark_mode,
    animationEnabled: !!profile.animation_enabled,
    speechRate: parseFloat(profile.speech_rate) || 1,
    speechAccent: profile.speech_accent || 'en-US',
    challengeBest: profile.challenge_best !== null && profile.challenge_best !== undefined ? profile.challenge_best : -1,
    challengeLastDate: profile.challenge_last_date ? formatDate(profile.challenge_last_date) : null,
    testLevel: profile.test_level || null,
    testScores: testScores.length > 0 ? testScores.reduce(function(acc, r) {
      acc[r.section] = r.score;
      return acc;
    }, {}) : null,
    glmApiKey: '',  // Never sent to client
    gamesPlayed: games.reduce(function(acc, r) {
      acc[r.game_type] = !!r.played;
      return acc;
    }, {}),
    achievementUnlocked: achievements.map(function(r) { return r.achievement_id; }),
    vocabStats: vocabStats.reduce(function(acc, r) { acc[r.level] = r.count; return acc; }, {}),
    grammarStats: grammarStats.reduce(function(acc, r) { acc[r.topic] = { correct: r.correct, total: r.total }; return acc; }, {}),
    categoryStats: categoryStats.reduce(function(acc, r) { acc[r.category] = r.count; return acc; }, {}),
    totalXP: profile.xp || 0
  };
}

function formatDate(d) {
  if (!d) return null;
  if (typeof d === 'string') return d.split('T')[0];
  if (d instanceof Date) return d.toISOString().split('T')[0];
  return String(d);
}

module.exports = router;
