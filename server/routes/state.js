var express = require('express');
var pool = require('../config/database');
var { authenticateToken } = require('../middleware/authMiddleware');
var StateService = require('../services/state.service');

var router = express.Router();

// GET /api/state - Load full state
router.get('/', authenticateToken, async function(req, res, next) {
  try {
    var state = await StateService.assembleState(req.userId);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// PUT /api/state - Save full state
router.put('/', authenticateToken, async function(req, res, next) {
  try {
    var s = req.body;
    var userId = req.userId;
    var conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      // 1. Upsert user_profiles
      await conn.execute(
        `INSERT INTO user_profiles (user_id, xp, level, streak, last_study_date,
          daily_xp_earned, daily_goal, daily_word_goal, daily_date,
          dark_mode, animation_enabled, speech_rate, speech_accent,
          challenge_best, challenge_last_date, test_level, data_version,
          nickname, avatar_emoji)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          xp=VALUES(xp), level=VALUES(level), streak=VALUES(streak),
          last_study_date=VALUES(last_study_date), daily_xp_earned=VALUES(daily_xp_earned),
          daily_goal=VALUES(daily_goal), daily_word_goal=VALUES(daily_word_goal),
          daily_date=VALUES(daily_date), dark_mode=VALUES(dark_mode),
          animation_enabled=VALUES(animation_enabled), speech_rate=VALUES(speech_rate),
          speech_accent=VALUES(speech_accent), challenge_best=VALUES(challenge_best),
          challenge_last_date=VALUES(challenge_last_date), test_level=VALUES(test_level),
          data_version=VALUES(data_version),
          nickname=VALUES(nickname), avatar_emoji=VALUES(avatar_emoji)`,
        [
          userId, s.xp || 0, s.level || 1, s.streak || 0,
          s.lastStudyDate || null, s.dailyXpEarned || 0, s.dailyGoal || 20,
          s.dailyWordGoal || 10, s.dailyDate || null,
          s.darkMode ? 1 : 0, s.animationEnabled !== false ? 1 : 0,
          s.speechRate || 1, s.speechAccent || 'en-US',
          s.challengeBest !== undefined ? s.challengeBest : -1,
          s.challengeLastDate || null, s.testLevel || null, s._version || 2,
          s.nickname || null, s.avatarEmoji || null
        ]
      );

      // 2. Sync study_days (delete + re-insert)
      if (s.studyDays && s.studyDays.length > 0) {
        await conn.execute('DELETE FROM study_days WHERE user_id = ?', [userId]);
        var dayRows = s.studyDays.map(function(d) { return [userId, d]; });
        for (var i = 0; i < dayRows.length; i += 500) {
          await conn.query('INSERT IGNORE INTO study_days (user_id, study_date) VALUES ?', [dayRows.slice(i, i + 500)]);
        }
      }

      // 3. Sync learned_words
      if (s.learnedWords) {
        await conn.execute('DELETE FROM learned_words WHERE user_id = ?', [userId]);
        if (s.learnedWords.length > 0) {
          var wordRows = s.learnedWords.map(function(w) { return [userId, w]; });
          for (var i = 0; i < wordRows.length; i += 500) {
            await conn.query('INSERT IGNORE INTO learned_words (user_id, word) VALUES ?', [wordRows.slice(i, i + 500)]);
          }
        }
      }

      // 4. Sync question_records (only if provided and > 0)
      if (s.questionRecords && s.questionRecords.length > 0) {
        await conn.execute('DELETE FROM question_records WHERE user_id = ?', [userId]);
        var recRows = s.questionRecords.map(function(r) {
          return [userId, r.type || null, r.word || null, r.question || null,
            r.topic || null, r.level || null, r.correct ? 1 : 0,
            r.xp || null, r.score || null, r.total || null,
            r.similarity || null, r.wordCount || null, r.perfect ? 1 : 0,
            r.userAnswer || null,
            r.timestamp ? new Date(r.timestamp) : new Date()];
        });
        for (var i = 0; i < recRows.length; i += 200) {
          await conn.query(
            `INSERT INTO question_records (user_id, type, word, question, topic, level,
              correct, xp, score, total, similarity, word_count, perfect, user_answer, created_at) VALUES ?`,
            [recRows.slice(i, i + 200)]
          );
        }
      }

      // 5. Sync games_played
      if (s.gamesPlayed) {
        await conn.execute('DELETE FROM games_played WHERE user_id = ?', [userId]);
        var gameRows = [];
        Object.keys(s.gamesPlayed).forEach(function(g) {
          if (s.gamesPlayed[g]) gameRows.push([userId, g, 1]);
        });
        if (gameRows.length > 0) {
          await conn.query('INSERT INTO games_played (user_id, game_type, played) VALUES ?', [gameRows]);
        }
      }

      // 6. Sync achievements
      if (s.achievementUnlocked) {
        await conn.execute('DELETE FROM achievements_unlocked WHERE user_id = ?', [userId]);
        if (s.achievementUnlocked.length > 0) {
          var achRows = s.achievementUnlocked.map(function(a) { return [userId, a]; });
          await conn.query('INSERT IGNORE INTO achievements_unlocked (user_id, achievement_id) VALUES ?', [achRows]);
        }
      }

      // 7. Sync vocab_stats
      if (s.vocabStats) {
        await conn.execute('DELETE FROM vocab_stats WHERE user_id = ?', [userId]);
        var vsRows = Object.keys(s.vocabStats).map(function(lv) { return [userId, lv, s.vocabStats[lv]]; });
        if (vsRows.length > 0) {
          await conn.query('INSERT INTO vocab_stats (user_id, level, count) VALUES ?', [vsRows]);
        }
      }

      // 8. Sync grammar_stats
      if (s.grammarStats) {
        await conn.execute('DELETE FROM grammar_stats WHERE user_id = ?', [userId]);
        var gsRows = Object.keys(s.grammarStats).map(function(t) {
          var val = s.grammarStats[t];
          var correct = (typeof val === 'object' && val !== null) ? (val.correct || 0) : 0;
          var total = (typeof val === 'object' && val !== null) ? (val.total || 0) : val;
          return [userId, t, correct, total];
        });
        if (gsRows.length > 0) {
          await conn.query('INSERT INTO grammar_stats (user_id, topic, correct, total) VALUES ?', [gsRows]);
        }
      }

      // 9. Sync category_stats
      if (s.categoryStats) {
        await conn.execute('DELETE FROM category_stats WHERE user_id = ?', [userId]);
        var csRows = Object.keys(s.categoryStats).map(function(c) { return [userId, c, s.categoryStats[c]]; });
        if (csRows.length > 0) {
          await conn.query('INSERT INTO category_stats (user_id, category, count) VALUES ?', [csRows]);
        }
      }

      // 10. Sync test_scores
      if (s.testScores) {
        await conn.execute('DELETE FROM test_scores WHERE user_id = ?', [userId]);
        var tsRows = Object.keys(s.testScores).map(function(sec) { return [userId, sec, s.testScores[sec]]; });
        if (tsRows.length > 0) {
          await conn.query('INSERT INTO test_scores (user_id, section, score) VALUES ?', [tsRows]);
        }
      }

      await conn.commit();

      // Upsert daily_xp_records for today
      var today = new Date().toISOString().split('T')[0];
      var todayXp = s.dailyXpEarned || 0;
      var todayQuestions = 0;
      var todayCorrect = 0;
      if (s.questionRecords) {
        for (var qi = 0; qi < s.questionRecords.length; qi++) {
          var qr = s.questionRecords[qi];
          var qrDate = qr.timestamp ? new Date(qr.timestamp).toISOString().split('T')[0] : today;
          if (qrDate === today) {
            todayQuestions++;
            if (qr.correct) todayCorrect++;
          }
        }
      }
      var todayWords = s.learnedWords ? s.learnedWords.length : 0;
      await pool.execute(
        'INSERT INTO daily_xp_records (user_id, date, xp_earned, questions, correct, words_learned) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE xp_earned=VALUES(xp_earned), questions=VALUES(questions), correct=VALUES(correct), words_learned=VALUES(words_learned)',
        [userId, today, todayXp, todayQuestions, todayCorrect, todayWords]
      ).catch(function(err) { console.warn('Daily stats upsert error:', err.message); });

      res.json({ success: true });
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

// State assembly is provided by services/state.service.js (shared with auth).

module.exports = router;
