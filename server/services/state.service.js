var pool = require('../config/database');

/**
 * StateService
 *
 * Single source of truth for assembling the full client state object.
 * Previously this logic was duplicated (and run with 10 sequential queries) in
 * routes/auth.js#loadFullState and routes/state.js#assembleState. It is now
 * consolidated here and the read-only queries run in parallel via Promise.all.
 */

function formatDate(d) {
  if (!d) return null;
  if (typeof d === 'string') return d.split('T')[0];
  if (d instanceof Date) return d.toISOString().split('T')[0];
  return String(d);
}

var StateService = {
  /**
   * Assemble the full learning-state object for a user.
   * @param {number} userId
   * @returns {Promise<Object>}
   */
  async assembleState(userId) {
    // Run all read-only queries concurrently (pool connectionLimit == 10).
    var results = await Promise.all([
      pool.execute('SELECT * FROM user_profiles WHERE user_id = ?', [userId]),
      pool.execute('SELECT study_date FROM study_days WHERE user_id = ?', [userId]),
      pool.execute('SELECT word FROM learned_words WHERE user_id = ?', [userId]),
      pool.execute('SELECT * FROM question_records WHERE user_id = ? ORDER BY created_at DESC LIMIT 2000', [userId]),
      pool.execute('SELECT game_type, played FROM games_played WHERE user_id = ?', [userId]),
      pool.execute('SELECT achievement_id FROM achievements_unlocked WHERE user_id = ?', [userId]),
      pool.execute('SELECT level, count FROM vocab_stats WHERE user_id = ?', [userId]),
      pool.execute('SELECT topic, correct, total FROM grammar_stats WHERE user_id = ?', [userId]),
      pool.execute('SELECT category, count FROM category_stats WHERE user_id = ?', [userId]),
      pool.execute('SELECT section, score FROM test_scores WHERE user_id = ? ORDER BY taken_at DESC', [userId])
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
      lastStudyDate: formatDate(profile.last_study_date),
      studyDays: studyDays.map(function (r) { return formatDate(r.study_date); }),
      learnedWords: learnedWords.map(function (r) { return r.word; }),
      questionRecords: records.map(function (r) {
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
      dailyDate: formatDate(profile.daily_date),
      darkMode: !!profile.dark_mode,
      animationEnabled: !!profile.animation_enabled,
      speechRate: parseFloat(profile.speech_rate) || 1,
      speechAccent: profile.speech_accent || 'en-US',
      challengeBest: profile.challenge_best !== null && profile.challenge_best !== undefined ? profile.challenge_best : -1,
      challengeLastDate: formatDate(profile.challenge_last_date),
      testLevel: profile.test_level || null,
      testScores: testScores.length > 0 ? testScores.reduce(function (acc, r) {
        acc[r.section] = r.score;
        return acc;
      }, {}) : null,
      glmApiKey: '', // Never sent to client
      gamesPlayed: games.reduce(function (acc, r) {
        acc[r.game_type] = !!r.played;
        return acc;
      }, {}),
      achievementUnlocked: achievements.map(function (r) { return r.achievement_id; }),
      vocabStats: vocabStats.reduce(function (acc, r) { acc[r.level] = r.count; return acc; }, {}),
      grammarStats: grammarStats.reduce(function (acc, r) { acc[r.topic] = { correct: r.correct, total: r.total }; return acc; }, {}),
      categoryStats: categoryStats.reduce(function (acc, r) { acc[r.category] = r.count; return acc; }, {}),
      totalXP: profile.xp || 0
    };
  }
};

module.exports = StateService;
