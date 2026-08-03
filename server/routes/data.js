var express = require('express');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');

var router = express.Router();

// GET /api/data/export - Export full state as JSON
router.get('/export', authenticateToken, async function(req, res, next) {
  try {
    // Reuse state assembly
    var [profiles] = await pool.execute('SELECT * FROM user_profiles WHERE user_id = ?', [req.userId]);
    var profile = profiles[0] || {};

    var [studyDays] = await pool.execute('SELECT study_date FROM study_days WHERE user_id = ?', [req.userId]);
    var [learnedWords] = await pool.execute('SELECT word FROM learned_words WHERE user_id = ?', [req.userId]);
    var [records] = await pool.execute('SELECT * FROM question_records WHERE user_id = ? ORDER BY created_at DESC LIMIT 2000', [req.userId]);
    var [games] = await pool.execute('SELECT game_type, played FROM games_played WHERE user_id = ?', [req.userId]);
    var [achievements] = await pool.execute('SELECT achievement_id FROM achievements_unlocked WHERE user_id = ?', [req.userId]);
    var [vocabStats] = await pool.execute('SELECT level, count FROM vocab_stats WHERE user_id = ?', [req.userId]);
    var [grammarStats] = await pool.execute('SELECT topic, correct, total FROM grammar_stats WHERE user_id = ?', [req.userId]);
    var [categoryStats] = await pool.execute('SELECT category, count FROM category_stats WHERE user_id = ?', [req.userId]);
    var [testScores] = await pool.execute('SELECT section, score FROM test_scores WHERE user_id = ? ORDER BY taken_at DESC', [req.userId]);

    function fmtDate(d) {
      if (!d) return null;
      if (typeof d === 'string') return d.split('T')[0];
      if (d instanceof Date) return d.toISOString().split('T')[0];
      return String(d);
    }

    var exportData = {
      _version: profile.data_version || 2,
      xp: profile.xp || 0,
      level: profile.level || 1,
      streak: profile.streak || 0,
      lastStudyDate: fmtDate(profile.last_study_date),
      studyDays: studyDays.map(function(r) { return fmtDate(r.study_date); }),
      learnedWords: learnedWords.map(function(r) { return r.word; }),
      questionRecords: records.map(function(r) {
        return {
          type: r.type, word: r.word, question: r.question,
          topic: r.topic, level: r.level, correct: !!r.correct,
          xp: r.xp, score: r.score, total: r.total,
          similarity: r.similarity ? parseFloat(r.similarity) : null,
          wordCount: r.word_count, perfect: !!r.perfect,
          userAnswer: r.user_answer,
          timestamp: new Date(r.created_at).getTime()
        };
      }),
      dailyXpEarned: profile.daily_xp_earned || 0,
      dailyGoal: profile.daily_goal || 20,
      dailyWordGoal: profile.daily_word_goal || 10,
      dailyDate: fmtDate(profile.daily_date),
      darkMode: !!profile.dark_mode,
      animationEnabled: !!profile.animation_enabled,
      speechRate: parseFloat(profile.speech_rate) || 1,
      speechAccent: profile.speech_accent || 'en-US',
      challengeBest: profile.challenge_best !== null && profile.challenge_best !== undefined ? profile.challenge_best : -1,
      challengeLastDate: fmtDate(profile.challenge_last_date),
      testLevel: profile.test_level || null,
      testScores: testScores.length > 0 ? testScores.reduce(function(acc, r) { acc[r.section] = r.score; return acc; }, {}) : null,
      glmApiKey: '',
      gamesPlayed: games.reduce(function(acc, r) { acc[r.game_type] = !!r.played; return acc; }, {}),
      achievementUnlocked: achievements.map(function(r) { return r.achievement_id; }),
      vocabStats: vocabStats.reduce(function(acc, r) { acc[r.level] = r.count; return acc; }, {}),
      grammarStats: grammarStats.reduce(function(acc, r) { acc[r.topic] = { correct: r.correct, total: r.total }; return acc; }, {}),
      categoryStats: categoryStats.reduce(function(acc, r) { acc[r.category] = r.count; return acc; }, {}),
      totalXP: profile.xp || 0
    };

    res.setHeader('Content-Disposition', 'attachment; filename="english_learn_data_' + new Date().toISOString().split('T')[0] + '.json"');
    res.json(exportData);
  } catch (err) {
    next(err);
  }
});

// POST /api/data/import - Import JSON state
router.post('/import', authenticateToken, async function(req, res, next) {
  try {
    var data = req.body;
    if (!data || typeof data !== 'object') {
      return res.status(400).json({ error: '无效的数据格式' });
    }

    // Use PUT /api/state logic - re-implement the save
    var userId = req.userId;
    var s = data;
    var conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      // Profile
      await conn.execute(
        `INSERT INTO user_profiles (user_id, xp, level, streak, last_study_date,
          daily_xp_earned, daily_goal, daily_word_goal, daily_date,
          dark_mode, animation_enabled, speech_rate, speech_accent,
          challenge_best, challenge_last_date, test_level, data_version)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          xp=VALUES(xp), level=VALUES(level), streak=VALUES(streak),
          last_study_date=VALUES(last_study_date), daily_xp_earned=VALUES(daily_xp_earned),
          daily_goal=VALUES(daily_goal), daily_word_goal=VALUES(daily_word_goal),
          daily_date=VALUES(daily_date), dark_mode=VALUES(dark_mode),
          animation_enabled=VALUES(animation_enabled), speech_rate=VALUES(speech_rate),
          speech_accent=VALUES(speech_accent), challenge_best=VALUES(challenge_best),
          challenge_last_date=VALUES(challenge_last_date), test_level=VALUES(test_level),
          data_version=VALUES(data_version)`,
        [userId, s.xp||0, s.level||1, s.streak||0, s.lastStudyDate||null,
         s.dailyXpEarned||0, s.dailyGoal||20, s.dailyWordGoal||10, s.dailyDate||null,
         s.darkMode?1:0, s.animationEnabled!==false?1:0, s.speechRate||1,
         s.speechAccent||'en-US', s.challengeBest!==undefined?s.challengeBest:-1,
         s.challengeLastDate||null, s.testLevel||null, s._version||2]
      );

      // Study days
      if (s.studyDays && s.studyDays.length > 0) {
        await conn.execute('DELETE FROM study_days WHERE user_id = ?', [userId]);
        for (var i = 0; i < s.studyDays.length; i += 500) {
          var batch = s.studyDays.slice(i, i + 500).map(function(d) { return [userId, d]; });
          await conn.query('INSERT IGNORE INTO study_days (user_id, study_date) VALUES ?', [batch]);
        }
      }

      // Learned words
      if (s.learnedWords && s.learnedWords.length > 0) {
        await conn.execute('DELETE FROM learned_words WHERE user_id = ?', [userId]);
        for (var i = 0; i < s.learnedWords.length; i += 500) {
          var batch = s.learnedWords.slice(i, i + 500).map(function(w) { return [userId, w]; });
          await conn.query('INSERT IGNORE INTO learned_words (user_id, word) VALUES ?', [batch]);
        }
      }

      // Question records
      if (s.questionRecords && s.questionRecords.length > 0) {
        await conn.execute('DELETE FROM question_records WHERE user_id = ?', [userId]);
        var recRows = s.questionRecords.map(function(r) {
          return [userId, r.type||null, r.word||null, r.question||null,
            r.topic||null, r.level||null, r.correct?1:0,
            r.xp||null, r.score||null, r.total||null,
            r.similarity||null, r.wordCount||null, r.perfect?1:0,
            r.userAnswer||null, r.timestamp?new Date(r.timestamp):new Date()];
        });
        for (var i = 0; i < recRows.length; i += 200) {
          await conn.query(
            `INSERT INTO question_records (user_id, type, word, question, topic, level,
              correct, xp, score, total, similarity, word_count, perfect, user_answer, created_at) VALUES ?`,
            [recRows.slice(i, i + 200)]
          );
        }
      }

      // Games, achievements, stats
      if (s.gamesPlayed) {
        await conn.execute('DELETE FROM games_played WHERE user_id = ?', [userId]);
        var gRows = Object.keys(s.gamesPlayed).filter(function(g) { return s.gamesPlayed[g]; }).map(function(g) { return [userId, g, 1]; });
        if (gRows.length) await conn.query('INSERT INTO games_played (user_id, game_type, played) VALUES ?', [gRows]);
      }
      if (s.achievementUnlocked && s.achievementUnlocked.length) {
        await conn.execute('DELETE FROM achievements_unlocked WHERE user_id = ?', [userId]);
        var aRows = s.achievementUnlocked.map(function(a) { return [userId, a]; });
        await conn.query('INSERT IGNORE INTO achievements_unlocked (user_id, achievement_id) VALUES ?', [aRows]);
      }
      if (s.vocabStats) {
        await conn.execute('DELETE FROM vocab_stats WHERE user_id = ?', [userId]);
        var vRows = Object.keys(s.vocabStats).map(function(l) { return [userId, l, s.vocabStats[l]]; });
        if (vRows.length) await conn.query('INSERT INTO vocab_stats (user_id, level, count) VALUES ?', [vRows]);
      }
      if (s.grammarStats) {
        await conn.execute('DELETE FROM grammar_stats WHERE user_id = ?', [userId]);
        var gRows = Object.keys(s.grammarStats).map(function(t) {
          var val = s.grammarStats[t];
          var correct = (typeof val === 'object' && val !== null) ? (val.correct || 0) : 0;
          var total = (typeof val === 'object' && val !== null) ? (val.total || 0) : val;
          return [userId, t, correct, total];
        });
        if (gRows.length) await conn.query('INSERT INTO grammar_stats (user_id, topic, correct, total) VALUES ?', [gRows]);
      }
      if (s.categoryStats) {
        await conn.execute('DELETE FROM category_stats WHERE user_id = ?', [userId]);
        var cRows = Object.keys(s.categoryStats).map(function(c) { return [userId, c, s.categoryStats[c]]; });
        if (cRows.length) await conn.query('INSERT INTO category_stats (user_id, category, count) VALUES ?', [cRows]);
      }
      if (s.testScores) {
        await conn.execute('DELETE FROM test_scores WHERE user_id = ?', [userId]);
        var tRows = Object.keys(s.testScores).map(function(sec) { return [userId, sec, s.testScores[sec]]; });
        if (tRows.length) await conn.query('INSERT INTO test_scores (user_id, section, score) VALUES ?', [tRows]);
      }

      await conn.commit();
      res.json({ success: true, message: '数据导入成功' });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    next(err);
  }
});

// DELETE /api/data/reset - Reset all user data
router.delete('/reset', authenticateToken, async function(req, res, next) {
  try {
    var userId = req.userId;
    var conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      // Delete from all tables except users
      await conn.execute('DELETE FROM question_records WHERE user_id = ?', [userId]);
      await conn.execute('DELETE FROM learned_words WHERE user_id = ?', [userId]);
      await conn.execute('DELETE FROM study_days WHERE user_id = ?', [userId]);
      await conn.execute('DELETE FROM games_played WHERE user_id = ?', [userId]);
      await conn.execute('DELETE FROM achievements_unlocked WHERE user_id = ?', [userId]);
      await conn.execute('DELETE FROM vocab_stats WHERE user_id = ?', [userId]);
      await conn.execute('DELETE FROM grammar_stats WHERE user_id = ?', [userId]);
      await conn.execute('DELETE FROM category_stats WHERE user_id = ?', [userId]);
      await conn.execute('DELETE FROM test_scores WHERE user_id = ?', [userId]);
      // Reset profile to defaults
      await conn.execute(
        `UPDATE user_profiles SET xp=0, level=1, streak=0, last_study_date=NULL,
          daily_xp_earned=0, daily_goal=20, daily_word_goal=10, daily_date=NULL,
          dark_mode=0, animation_enabled=1, speech_rate=1.0, speech_accent='en-US',
          challenge_best=-1, challenge_last_date=NULL, test_level=NULL,
          glm_api_key_enc=NULL, data_version=2 WHERE user_id = ?`,
        [userId]
      );
      await conn.commit();
      res.json({ success: true, message: '数据已重置' });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    next(err);
  }
});

// POST /api/data/migrate - One-time migration from localStorage
router.post('/migrate', authenticateToken, async function(req, res, next) {
  try {
    var localState = req.body;
    if (!localState || typeof localState !== 'object') {
      return res.status(400).json({ error: '无效的迁移数据' });
    }

    // Check if user already has data
    var [existing] = await pool.execute('SELECT xp FROM user_profiles WHERE user_id = ?', [req.userId]);
    if (existing.length > 0 && existing[0].xp > 0) {
      return res.status(409).json({ error: '服务器已有数据，无法重复迁移' });
    }

    // Use import logic
    req.body = localState;
    // Delegate to import
    var importHandler = null;
    router.stack.forEach(function(layer) {
      if (layer.route && layer.route.path === '/import') {
        importHandler = layer.route.stack[0].handle;
      }
    });

    // Re-use import: just call the same pool operations
    var userId = req.userId;
    var s = localState;
    var conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      await conn.execute(
        `INSERT INTO user_profiles (user_id, xp, level, streak, last_study_date,
          daily_xp_earned, daily_goal, daily_word_goal, daily_date,
          dark_mode, animation_enabled, speech_rate, speech_accent,
          challenge_best, challenge_last_date, test_level, data_version)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          xp=VALUES(xp), level=VALUES(level), streak=VALUES(streak),
          last_study_date=VALUES(last_study_date), daily_xp_earned=VALUES(daily_xp_earned),
          daily_goal=VALUES(daily_goal), daily_word_goal=VALUES(daily_word_goal),
          daily_date=VALUES(daily_date), dark_mode=VALUES(dark_mode),
          animation_enabled=VALUES(animation_enabled), speech_rate=VALUES(speech_rate),
          speech_accent=VALUES(speech_accent), challenge_best=VALUES(challenge_best),
          challenge_last_date=VALUES(challenge_last_date), test_level=VALUES(test_level),
          data_version=VALUES(data_version)`,
        [userId, s.xp||0, s.level||1, s.streak||0, s.lastStudyDate||null,
         s.dailyXpEarned||0, s.dailyGoal||20, s.dailyWordGoal||10, s.dailyDate||null,
         s.darkMode?1:0, s.animationEnabled!==false?1:0, s.speechRate||1,
         s.speechAccent||'en-US', s.challengeBest!==undefined?s.challengeBest:-1,
         s.challengeLastDate||null, s.testLevel||null, s._version||2]
      );

      // Migrate API key
      if (s.glmApiKey) {
        var rawKey = s.glmApiKey;
        if (rawKey.startsWith('enc:')) {
          // 审计 L2/Q9：解码失败则跳过此 key（原代码用错误数据继续加密存储→凭证损坏）
          try {
            rawKey = Buffer.from(rawKey.substring(4), 'base64').toString('utf8');
          } catch(e) {
            console.warn('[data migrate] glm_api_key base64 decode failed, skipping:', e.message);
            rawKey = null;
          }
        }
        if (rawKey && rawKey.length > 5) {
          var { encrypt } = require('../utils/encryption');
          var enc = encrypt(rawKey);
          await conn.execute('UPDATE user_profiles SET glm_api_key_enc = ? WHERE user_id = ?', [enc, userId]);
        }
      }

      // Study days
      if (s.studyDays && s.studyDays.length) {
        var dayRows = s.studyDays.map(function(d) { return [userId, d]; });
        for (var i = 0; i < dayRows.length; i += 500) {
          await conn.query('INSERT IGNORE INTO study_days (user_id, study_date) VALUES ?', [dayRows.slice(i, i + 500)]);
        }
      }

      // Learned words
      if (s.learnedWords && s.learnedWords.length) {
        var wRows = s.learnedWords.map(function(w) { return [userId, w]; });
        for (var i = 0; i < wRows.length; i += 500) {
          await conn.query('INSERT IGNORE INTO learned_words (user_id, word) VALUES ?', [wRows.slice(i, i + 500)]);
        }
      }

      // Question records
      if (s.questionRecords && s.questionRecords.length) {
        var recs = s.questionRecords.slice(-2000);
        var recRows = recs.map(function(r) {
          return [userId, r.type||null, r.word||null, r.question||null,
            r.topic||null, r.level||null, r.correct?1:0,
            r.xp||null, r.score||null, r.total||null,
            r.similarity||null, r.wordCount||null, r.perfect?1:0,
            r.userAnswer||null, r.timestamp?new Date(r.timestamp):new Date()];
        });
        for (var i = 0; i < recRows.length; i += 200) {
          await conn.query(
            `INSERT INTO question_records (user_id, type, word, question, topic, level,
              correct, xp, score, total, similarity, word_count, perfect, user_answer, created_at) VALUES ?`,
            [recRows.slice(i, i + 200)]
          );
        }
      }

      // Games, achievements, stats
      if (s.gamesPlayed) {
        var gRows = Object.keys(s.gamesPlayed).filter(function(g) { return s.gamesPlayed[g]; }).map(function(g) { return [userId, g, 1]; });
        if (gRows.length) await conn.query('INSERT IGNORE INTO games_played (user_id, game_type, played) VALUES ?', [gRows]);
      }
      if (s.achievementUnlocked && s.achievementUnlocked.length) {
        var aRows = s.achievementUnlocked.map(function(a) { return [userId, a]; });
        await conn.query('INSERT IGNORE INTO achievements_unlocked (user_id, achievement_id) VALUES ?', [aRows]);
      }
      if (s.vocabStats) {
        var vRows = Object.keys(s.vocabStats).map(function(l) { return [userId, l, s.vocabStats[l]]; });
        if (vRows.length) await conn.query('INSERT INTO vocab_stats (user_id, level, count) VALUES ?', [vRows]);
      }
      if (s.grammarStats) {
        var gsRows = Object.keys(s.grammarStats).map(function(t) {
          var val = s.grammarStats[t];
          var correct = (typeof val === 'object' && val !== null) ? (val.correct || 0) : 0;
          var total = (typeof val === 'object' && val !== null) ? (val.total || 0) : val;
          return [userId, t, correct, total];
        });
        if (gsRows.length) await conn.query('INSERT INTO grammar_stats (user_id, topic, correct, total) VALUES ?', [gsRows]);
      }
      if (s.categoryStats) {
        var csRows = Object.keys(s.categoryStats).map(function(c) { return [userId, c, s.categoryStats[c]]; });
        if (csRows.length) await conn.query('INSERT INTO category_stats (user_id, category, count) VALUES ?', [csRows]);
      }
      if (s.testScores) {
        var tsRows = Object.keys(s.testScores).map(function(sec) { return [userId, sec, s.testScores[sec]]; });
        if (tsRows.length) await conn.query('INSERT INTO test_scores (user_id, section, score) VALUES ?', [tsRows]);
      }

      await conn.commit();
      res.json({ success: true, message: '数据迁移成功' });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    next(err);
  }
});

module.exports = router;
