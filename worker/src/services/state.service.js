'use strict';

/* ===== StateService =====
 * 自 server/services/state.service.js 移植：全量客户端状态组装的唯一出口。
 * 差异：db 依赖注入；created_at/taken_at 为 UTC 字符串，经 sqliteDateToMs 转 ms。
 * 10 个只读查询并发（Promise.all），与旧栈一致。
 */

var { sqliteDateToMs, dateOnly } = require('../utils/sqlite-date');

var StateService = {
  async assembleState(db, userId) {
    var results = await Promise.all([
      db.execute('SELECT * FROM user_profiles WHERE user_id = ?', [userId]),
      db.execute('SELECT study_date FROM study_days WHERE user_id = ?', [userId]),
      db.execute('SELECT word FROM learned_words WHERE user_id = ?', [userId]),
      db.execute('SELECT * FROM question_records WHERE user_id = ? ORDER BY created_at DESC LIMIT 2000', [userId]),
      db.execute('SELECT game_type, played FROM games_played WHERE user_id = ?', [userId]),
      db.execute('SELECT achievement_id FROM achievements_unlocked WHERE user_id = ?', [userId]),
      db.execute('SELECT level, count FROM vocab_stats WHERE user_id = ?', [userId]),
      db.execute('SELECT topic, correct, total FROM grammar_stats WHERE user_id = ?', [userId]),
      db.execute('SELECT category, count FROM category_stats WHERE user_id = ?', [userId]),
      db.execute('SELECT section, score FROM test_scores WHERE user_id = ? ORDER BY taken_at DESC', [userId])
    ]);

    var profile = results[0][0][0] || {};
    var studyDays = results[1][0];
    var learnedWords = results[2][0];
    var records = results[3][0];
    var games = results[4][0];
    var achievements = results[5][0];
    var vocabStats = results[6][0];
    var grammarStats = results[7][0];
    var categoryStats = results[8][0];
    var testScores = results[9][0];

    return {
      _version: profile.data_version || 2,
      xp: profile.xp || 0,
      level: profile.level || 1,
      streak: profile.streak || 0,
      nickname: profile.nickname || null,
      avatarEmoji: profile.avatar_emoji || null,
      lastStudyDate: dateOnly(profile.last_study_date),
      studyDays: studyDays.map(function(r) { return dateOnly(r.study_date); }),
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
          similarity: r.similarity !== null && r.similarity !== undefined ? parseFloat(r.similarity) : null,
          wordCount: r.word_count,
          perfect: !!r.perfect,
          userAnswer: r.user_answer,
          timestamp: sqliteDateToMs(r.created_at)
        };
      }),
      dailyXpEarned: profile.daily_xp_earned || 0,
      dailyGoal: profile.daily_goal || 20,
      dailyWordGoal: profile.daily_word_goal || 10,
      dailyDate: dateOnly(profile.daily_date),
      darkMode: !!profile.dark_mode,
      animationEnabled: !!profile.animation_enabled,
      speechRate: parseFloat(profile.speech_rate) || 1,
      speechAccent: profile.speech_accent || 'en-US',
      challengeBest: profile.challenge_best !== null && profile.challenge_best !== undefined ? profile.challenge_best : -1,
      challengeLastDate: dateOnly(profile.challenge_last_date),
      testLevel: profile.test_level || null,
      testScores: testScores.length > 0 ? testScores.reduce(function(acc, r) {
        acc[r.section] = r.score;
        return acc;
      }, {}) : null,
      glmApiKey: '', // 永不下发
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
};

module.exports = StateService;
