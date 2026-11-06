'use strict';

/* ===== 状态写入器 =====
 * server/ 中 PUT /api/state、/api/data/import、/api/data/migrate 三处各写一份
 * 高度重复的入库逻辑（语义有差：全量覆盖 vs 增量、钳制 vs 不钳制）。移植时收敛
 * 为本模块三个入口，行为逐条对齐旧栈：
 *   - saveFullState（PUT /api/state）：全量覆盖 + 钳制 + 昵称/头像 + daily 统计
 *   - importState（/api/data/import）：全量覆盖、无钳制、不带昵称/头像列、无 daily
 *   - migrateState（/api/data/migrate）：增量合并（无 DELETE）+ glm key 迁移
 *
 * 事务语义偏差（PLAN §二.2，batch spike S2 已证 batch 原子）：
 *   旧栈一个大 MySQL 事务；D1 无交互式事务。本模块按"全量覆盖 + 幂等"设计：
 *   写入语句分批执行（每批 = 一次 batch，原子），任一批失败即 500，
 *   客户端下一次同步以同样载荷覆盖修复——同步协议本身幂等，无脏状态残留风险。
 *   reset 用单次 batch 保持原子（语句少）。
 */

var { msToSqlite, todayBeijing, beijingDateFromMs } = require('../utils/sqlite-date');

/* 单语句绑定参数上限 100，留余量取 90 */
var MAX_PARAMS = 90;

function chunkedInserts(table, cols, rows, opts) {
  opts = opts || {};
  var verb = opts.ignore ? 'INSERT OR IGNORE INTO ' : 'INSERT INTO ';
  var perChunk = Math.floor(MAX_PARAMS / cols.length);
  var stmts = [];
  for (var i = 0; i < rows.length; i += perChunk) {
    var chunk = rows.slice(i, i + perChunk);
    var values = chunk.map(function() {
      return '(' + cols.map(function() { return '?'; }).join(',') + ')';
    }).join(',');
    var params = [];
    chunk.forEach(function(r) { Array.prototype.push.apply(params, r); });
    stmts.push([verb + table + ' (' + cols.join(',') + ') VALUES ' + values, params]);
  }
  return stmts;
}

async function runAll(db, stmts) {
  for (var i = 0; i < stmts.length; i++) {
    await db.execute(stmts[i][0], stmts[i][1]);
  }
}

/* ---------- profile upsert ---------- */

function profileUpsert(userId, s, withIdentity) {
  var cols, params;
  if (withIdentity) {
    cols = ['user_id', 'xp', 'level', 'streak', 'last_study_date',
      'daily_xp_earned', 'daily_goal', 'daily_word_goal', 'daily_date',
      'dark_mode', 'animation_enabled', 'speech_rate', 'speech_accent',
      'challenge_best', 'challenge_last_date', 'test_level', 'data_version',
      'nickname', 'avatar_emoji'];
    params = [userId, s.xp || 0, s.level || 1, s.streak || 0,
      s.lastStudyDate || null, s.dailyXpEarned || 0, s.dailyGoal || 20,
      s.dailyWordGoal || 10, s.dailyDate || null,
      s.darkMode ? 1 : 0, s.animationEnabled !== false ? 1 : 0,
      s.speechRate || 1, s.speechAccent || 'en-US',
      s.challengeBest !== undefined ? s.challengeBest : -1,
      s.challengeLastDate || null, s.testLevel || null, s._version || 2,
      s.nickname || null, s.avatarEmoji || null];
  } else {
    cols = ['user_id', 'xp', 'level', 'streak', 'last_study_date',
      'daily_xp_earned', 'daily_goal', 'daily_word_goal', 'daily_date',
      'dark_mode', 'animation_enabled', 'speech_rate', 'speech_accent',
      'challenge_best', 'challenge_last_date', 'test_level', 'data_version'];
    params = [userId, s.xp || 0, s.level || 1, s.streak || 0, s.lastStudyDate || null,
      s.dailyXpEarned || 0, s.dailyGoal || 20, s.dailyWordGoal || 10, s.dailyDate || null,
      s.darkMode ? 1 : 0, s.animationEnabled !== false ? 1 : 0, s.speechRate || 1,
      s.speechAccent || 'en-US', s.challengeBest !== undefined ? s.challengeBest : -1,
      s.challengeLastDate || null, s.testLevel || null, s._version || 2];
  }
  var updates = cols.slice(1).map(function(c) { return c + '=excluded.' + c; }).join(', ');
  var placeholders = cols.map(function() { return '?'; }).join(',');
  return ['INSERT INTO user_profiles (' + cols.join(',') + ') VALUES (' + placeholders + ') ' +
    'ON CONFLICT(user_id) DO UPDATE SET ' + updates, params];
}

/* ---------- 记录行构造（PUT/import 与 migrate 共用） ---------- */

function recordRows(userId, records) {
  return records.map(function(r) {
    return [userId, r.type || null, r.word || null, r.question || null,
      r.topic || null, r.level || null, r.correct ? 1 : 0,
      r.xp || null, r.score || null, r.total || null,
      r.similarity || null, r.wordCount || null, r.perfect ? 1 : 0,
      r.userAnswer || null,
      msToSqlite(r.timestamp || Date.now())];
  });
}

/* 把 userId 注入行首（chunkedInserts 只认行数组，这里保持可读性） */
function withUser(userId, rowsOfRest) {
  return rowsOfRest.map(function(r) { return [userId].concat(r); });
}

/* ---------- 全量覆盖（PUT /api/state、/api/data/import） ---------- */

async function overwriteState(db, userId, s, opts) {
  opts = opts || {};
  await db.execute.apply(db, profileUpsert(userId, s, !!opts.withIdentity));

  // 2. study_days：仅当非空才覆盖（旧行为：空数组不删旧数据）
  if (s.studyDays && s.studyDays.length > 0) {
    await db.execute('DELETE FROM study_days WHERE user_id = ?', [userId]);
    await runAll(db, chunkedInserts('study_days', ['user_id', 'study_date'],
      withUser(userId, s.studyDays.map(function(d) { return [d]; })), { ignore: true }));
  }

  // 3. learned_words
  if (s.learnedWords) {
    await db.execute('DELETE FROM learned_words WHERE user_id = ?', [userId]);
    if (s.learnedWords.length > 0) {
      await runAll(db, chunkedInserts('learned_words', ['user_id', 'word', 'level'],
        withUser(userId, s.learnedWords.map(function(w) { return [w, null]; })), { ignore: true }));
    }
  }

  // 4. question_records（仅提供且非空才覆盖）
  if (s.questionRecords && s.questionRecords.length > 0) {
    await db.execute('DELETE FROM question_records WHERE user_id = ?', [userId]);
    await runAll(db, chunkedInserts('question_records',
      ['user_id', 'type', 'word', 'question', 'topic', 'level',
        'correct', 'xp', 'score', 'total', 'similarity', 'word_count',
        'perfect', 'user_answer', 'created_at'],
      recordRows(userId, s.questionRecords)));
  }

  // 5. games_played
  if (s.gamesPlayed) {
    await db.execute('DELETE FROM games_played WHERE user_id = ?', [userId]);
    var gameKeys = Object.keys(s.gamesPlayed).filter(function(g) { return s.gamesPlayed[g]; });
    if (gameKeys.length > 0) {
      await runAll(db, chunkedInserts('games_played', ['user_id', 'game_type', 'played'],
        withUser(userId, gameKeys.map(function(g) { return [g, 1]; }))));
    }
  }

  // 6. achievements
  if (s.achievementUnlocked) {
    await db.execute('DELETE FROM achievements_unlocked WHERE user_id = ?', [userId]);
    if (s.achievementUnlocked.length > 0) {
      await runAll(db, chunkedInserts('achievements_unlocked', ['user_id', 'achievement_id'],
        withUser(userId, s.achievementUnlocked.map(function(a) { return [a]; })), { ignore: true }));
    }
  }

  // 7. vocab_stats
  if (s.vocabStats) {
    await db.execute('DELETE FROM vocab_stats WHERE user_id = ?', [userId]);
    var vsKeys = Object.keys(s.vocabStats);
    if (vsKeys.length > 0) {
      await runAll(db, chunkedInserts('vocab_stats', ['user_id', 'level', 'count'],
        withUser(userId, vsKeys.map(function(lv) { return [lv, s.vocabStats[lv]]; }))));
    }
  }

  // 8. grammar_stats
  if (s.grammarStats) {
    await db.execute('DELETE FROM grammar_stats WHERE user_id = ?', [userId]);
    var gsKeys = Object.keys(s.grammarStats);
    if (gsKeys.length > 0) {
      await runAll(db, chunkedInserts('grammar_stats', ['user_id', 'topic', 'correct', 'total'],
        withUser(userId, gsKeys.map(function(t) {
          var val = s.grammarStats[t];
          var correct = (typeof val === 'object' && val !== null) ? (val.correct || 0) : 0;
          var total = (typeof val === 'object' && val !== null) ? (val.total || 0) : val;
          return [t, correct, total];
        }))));
    }
  }

  // 9. category_stats
  if (s.categoryStats) {
    await db.execute('DELETE FROM category_stats WHERE user_id = ?', [userId]);
    var csKeys = Object.keys(s.categoryStats);
    if (csKeys.length > 0) {
      await runAll(db, chunkedInserts('category_stats', ['user_id', 'category', 'count'],
        withUser(userId, csKeys.map(function(cname) { return [cname, s.categoryStats[cname]]; }))));
    }
  }

  // 10. test_scores
  if (s.testScores) {
    await db.execute('DELETE FROM test_scores WHERE user_id = ?', [userId]);
    var tsKeys = Object.keys(s.testScores);
    if (tsKeys.length > 0) {
      await runAll(db, chunkedInserts('test_scores', ['user_id', 'section', 'score'],
        withUser(userId, tsKeys.map(function(sec) { return [sec, s.testScores[sec]]; }))));
    }
  }
}

/* ---------- PUT /api/state 专属：钳制 + 校验 + daily 统计 ---------- */

var MAX_XP = 1000000;
var MAX_STREAK_DAYS = 3650;
var MAX_DAILY_XP = 10000;

function clampNum(value, min, max, fallback) {
  var n = parseInt(value, 10);
  if (isNaN(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

async function saveFullState(db, userId, s) {
  // 入库前钳制（审计 🟡-1）；level 上限与 xp 联动，防排行榜污染
  var clamped = Object.assign({}, s, {
    xp: clampNum(s.xp, 0, MAX_XP, 0),
    streak: clampNum(s.streak, 0, MAX_STREAK_DAYS, 0),
    dailyXpEarned: clampNum(s.dailyXpEarned, 0, MAX_DAILY_XP, 0)
  });
  clamped.level = clampNum(s.level, 1, Math.floor(clamped.xp / 100) + 1, 1);

  await overwriteState(db, userId, clamped, { withIdentity: true });

  // daily_xp_records upsert（旧栈为提交后 fire-and-forget，同语义）。
  // 北京日界（UTC+8）：UTC+8 用户本地 0-8 点的学习计入"今天"（旧 UTC 口径记到
  // "昨天"）；题目记录的 UTC 时间戳在 JS 侧转北京日期再比，库内仍存 UTC 时刻
  var today = todayBeijing();
  var todayQuestions = 0;
  var todayCorrect = 0;
  if (s.questionRecords) {
    for (var qi = 0; qi < s.questionRecords.length; qi++) {
      var qr = s.questionRecords[qi];
      var qrDate = qr.timestamp ? beijingDateFromMs(qr.timestamp) : today;
      if (qrDate === today) {
        todayQuestions++;
        if (qr.correct) todayCorrect++;
      }
    }
  }
  var todayWords = s.learnedWords ? s.learnedWords.length : 0;
  return db.execute(
    'INSERT INTO daily_xp_records (user_id, date, xp_earned, questions, correct, words_learned) VALUES (?, ?, ?, ?, ?, ?) ' +
    'ON CONFLICT(user_id, date) DO UPDATE SET xp_earned=excluded.xp_earned, questions=excluded.questions, correct=excluded.correct, words_learned=excluded.words_learned',
    [userId, today, clamped.dailyXpEarned, todayQuestions, todayCorrect, todayWords]
  ).catch(function(err) { console.warn('Daily stats upsert error:', err && err.message || err); });
}

/* ---------- 增量合并（/api/data/migrate） ---------- */

async function migrateState(db, userId, s, encryptedKey) {
  await db.execute.apply(db, profileUpsert(userId, s, false));

  if (encryptedKey) {
    await db.execute('UPDATE user_profiles SET glm_api_key_enc = ? WHERE user_id = ?', [encryptedKey, userId]);
  }

  if (s.studyDays && s.studyDays.length) {
    await runAll(db, chunkedInserts('study_days', ['user_id', 'study_date'],
      withUser(userId, s.studyDays.map(function(d) { return [d]; })), { ignore: true }));
  }

  if (s.learnedWords && s.learnedWords.length) {
    await runAll(db, chunkedInserts('learned_words', ['user_id', 'word', 'level'],
      withUser(userId, s.learnedWords.map(function(w) { return [w, null]; })), { ignore: true }));
  }

  if (s.questionRecords && s.questionRecords.length) {
    // 旧栈取最后 2000 条
    await runAll(db, chunkedInserts('question_records',
      ['user_id', 'type', 'word', 'question', 'topic', 'level',
        'correct', 'xp', 'score', 'total', 'similarity', 'word_count',
        'perfect', 'user_answer', 'created_at'],
      recordRows(userId, s.questionRecords.slice(-2000))));
  }

  if (s.gamesPlayed) {
    var gameKeys = Object.keys(s.gamesPlayed).filter(function(g) { return s.gamesPlayed[g]; });
    if (gameKeys.length) {
      await runAll(db, chunkedInserts('games_played', ['user_id', 'game_type', 'played'],
        withUser(userId, gameKeys.map(function(g) { return [g, 1]; })), { ignore: true }));
    }
  }
  if (s.achievementUnlocked && s.achievementUnlocked.length) {
    await runAll(db, chunkedInserts('achievements_unlocked', ['user_id', 'achievement_id'],
      withUser(userId, s.achievementUnlocked.map(function(a) { return [a]; })), { ignore: true }));
  }
  if (s.vocabStats) {
    var vsKeys = Object.keys(s.vocabStats);
    if (vsKeys.length) {
      await runAll(db, chunkedInserts('vocab_stats', ['user_id', 'level', 'count'],
        withUser(userId, vsKeys.map(function(lv) { return [lv, s.vocabStats[lv]]; }))));
    }
  }
  if (s.grammarStats) {
    var gsKeys = Object.keys(s.grammarStats);
    if (gsKeys.length) {
      await runAll(db, chunkedInserts('grammar_stats', ['user_id', 'topic', 'correct', 'total'],
        withUser(userId, gsKeys.map(function(t) {
          var val = s.grammarStats[t];
          var correct = (typeof val === 'object' && val !== null) ? (val.correct || 0) : 0;
          var total = (typeof val === 'object' && val !== null) ? (val.total || 0) : val;
          return [t, correct, total];
        }))));
    }
  }
  if (s.categoryStats) {
    var csKeys = Object.keys(s.categoryStats);
    if (csKeys.length) {
      await runAll(db, chunkedInserts('category_stats', ['user_id', 'category', 'count'],
        withUser(userId, csKeys.map(function(cname) { return [cname, s.categoryStats[cname]]; }))));
    }
  }
  if (s.testScores) {
    var tsKeys = Object.keys(s.testScores);
    if (tsKeys.length) {
      await runAll(db, chunkedInserts('test_scores', ['user_id', 'section', 'score'],
        withUser(userId, tsKeys.map(function(sec) { return [sec, s.testScores[sec]]; }))));
    }
  }
}

module.exports = { saveFullState: saveFullState, overwriteState: overwriteState, migrateState: migrateState, clampNum: clampNum, chunkedInserts: chunkedInserts };
