'use strict';

/* ===== /api/vocabulary 路由 =====
 * 自 server/routes/vocabulary.js 移植（Wave1-泳道①）。
 * 响应 JSON 键名、错误文案、状态码与旧栈逐字一致（前端零改动）。
 *
 * 移植差异：
 *   - express.Router() → Hono；apiLimiter 暂缺（Workers Rate Limiting 统一在
 *     Block 12 挂载，见 wrangler.toml 注释）
 *   - pool → c.get('db')（D1 shim）；XpService.award(db, userId, amount)
 *   - VocabularyValidator / sanitizeInput / CsvParser / SearchService 按泳道
 *     文件白名单内联到本文件（或已并入 vocabulary.service.js），逻辑逐条对齐
 *   - 方言：NOW() → datetime('now')、CURDATE() → date('now')、
 *     DATE_ADD/DATE_SUB → datetime(date('now'), '-n days')、
 *     FIELD(level, ...) → CASE level WHEN ... END
 */

var { Hono } = require('hono');
var XpService = require('../services/xp.service');
var VocabularyService = require('../services/vocabulary.service');
var SRSService = require('../services/srs.service');
var SRS = require('../services/srs.service').SRS;
var { authenticateToken } = require('../middleware/auth');
var { escapeLike } = require('../utils/escape-like');
var { sqliteDateToMs, beijingTodayUtcStart } = require('../utils/sqlite-date');

var router = new Hono();

// mastery 复习 XP 防刷（审计 🟡-2 同款补齐（Workflow 猎扫），listening/writing/speaking 先例）：
//   1) 到期首发才发 XP：previousState.next_review 已存在且尚未到期（> 现在）说明本次
//      是到期前的复习巩固 → 不发 XP；到期（或首次）复习才发 5/2；
//   2) 当日 mastery XP 上限 50：按当日复习次数 × 5（答对单次 XP）估算，达上限不再发。
// 日界：北京（UTC+8），cutoff = beijingTodayUtcStart()（北京今天零点的 UTC 时刻）。
var DAILY_MASTERY_XP_CAP = 50;
var MASTERY_XP_PER_REVIEW = 5; // 估算口径：答对单次 5 XP（答错 2 XP，取高值偏保守）

/* ---------- 内联依赖（对齐 server/ 原实现） ---------- */

var tagRegex = /<[^>]*>/g;

/* server/middleware/sanitizer.js 的 sanitize */
function sanitizeInput(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return String(value);
  return value.trim().replace(tagRegex, '');
}

/* server/validators/vocabulary.validator.js 切片（本路由仅用 validateVocabularySearch，
 * 错误文案/判定顺序逐字对齐） */
var VALID_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
var ALLOWED_SORT_FIELDS = ['word', 'level', 'category', 'difficulty', 'created_at', 'frequency'];

function sanitizeString(value, maxLength) {
  if (value === undefined || value === null) return '';
  var str = String(value).trim().replace(tagRegex, '');
  if (maxLength !== undefined && str.length > maxLength) {
    str = str.substring(0, maxLength);
  }
  return str;
}

function validateVocabularySearch(query) {
  var errors = [];

  // Pagination（与 validatePagination 一致；page/limit 非法时静默回默认值）
  var page = parseInt(query.page, 10);
  var limit = parseInt(query.limit, 10);
  if (isNaN(page) || page < 1) page = 1;
  if (isNaN(limit) || limit < 1) limit = 20;
  else if (limit > 100) limit = 20; // 超过上限时静默回退为默认值

  // Search keyword（空关键词报错分支在路由侧不可达，保留结构）
  var search = sanitizeString(query.search, 200);

  // 等级筛选
  var level = sanitizeString(query.level, 10).toUpperCase();
  if (level && VALID_LEVELS.indexOf(level) === -1) {
    errors.push('无效的等级，可选值: ' + VALID_LEVELS.join(', '));
  }

  // 分类筛选
  var category = sanitizeString(query.category, 100);
  if (category.length > 50) {
    errors.push('分类名称过长');
  }

  // 排序字段
  var sortBy = sanitizeString(query.sortBy, 50).toLowerCase();
  if (sortBy && ALLOWED_SORT_FIELDS.indexOf(sortBy) === -1) {
    errors.push('无效的排序字段，可选值: ' + ALLOWED_SORT_FIELDS.join(', '));
    sortBy = 'created_at';
  }

  return { isValid: errors.length === 0, errors: errors };
}

/* server/utils/csv-parser.js 切片（/import/csv 与 /export/csv 所需） */
var CsvParser = {
  parse: function(csvString, options) {
    options = options || {};
    var delimiter = options.delimiter || ',';
    var hasHeader = options.hasHeader !== false; // 默认：首行视为表头

    var lines = csvString.split(/\r?\n/).filter(function(line) { return line.trim().length > 0; });
    if (lines.length === 0) {
      return { headers: [], rows: [], errors: ['Empty CSV file'] };
    }

    var headers = [];
    var rows = [];
    var startRow = hasHeader ? 1 : 0;

    // 解析表头行
    if (hasHeader) {
      headers = this._parseLine(lines[0], delimiter);
      headers = headers.map(function(h) { return h.trim(); });
    } else {
      // 自动生成表头：col1、col2、……
      var colCount = this._parseLine(lines[0], delimiter).length;
      for (var h = 0; h < colCount; h++) {
        headers.push('column_' + (h + 1));
      }
    }

    // 解析数据行
    for (var i = startRow; i < lines.length; i++) {
      var values = this._parseLine(lines[i], delimiter);
      var row = {};

      for (var j = 0; j < headers.length; j++) {
        var val = j < values.length ? values[j].trim() : '';
        row[headers[j]] = val;
      }

      rows.push(row);
    }

    return { headers: headers, rows: rows, errors: [], rowCount: rows.length };
  },

  generate: function(data, columns) {
    if (!data || data.length === 0) return '';

    var cols = columns || (data.length > 0 ? Object.keys(data[0]) : []);

    var lines = [];

    // 表头行
    lines.push(cols.join(','));

    // 数据行
    for (var i = 0; i < data.length; i++) {
      var vals = [];
      for (var j = 0; j < cols.length; j++) {
        var val = data[i][cols[j]];
        if (val === undefined || val === null) {
          vals.push('');
        } else if (typeof val === 'object') {
          vals.push('"' + JSON.stringify(val).replace(/"/g, '""') + '"');
        } else if (String(val).indexOf(',') !== -1 || String(val).indexOf('"') !== -1 || String(val).indexOf('\n') !== -1) {
          vals.push('"' + String(val).replace(/"/g, '""') + '"');
        } else {
          vals.push(String(val));
        }
      }
      lines.push(vals.join(','));
    }

    return lines.join('\n') + '\n';
  },

  exportVocabularyList: function(vocabularyList) {
    if (!vocabularyList || vocabularyList.length === 0) return '';

    var columns = ['word', 'phonetic', 'part_of_speech', 'definition', 'translation', 'level', 'category', 'example_sentence'];
    return this.generate(vocabularyList, columns);
  },

  parseVocabularyImport: function(csvContent) {
    var parsed = this.parse(csvContent, { hasHeader: true });
    var validWords = [];
    var invalidRows = [];

    for (var i = 0; i < parsed.rows.length; i++) {
      var row = parsed.rows[i];

      // 校验必填字段
      if (!row.word || row.word.length === 0) {
        invalidRows.push({ rowIndex: i + 1, reason: 'Missing word', data: row });
        continue;
      }
      if (!row.definition || row.definition.length === 0) {
        invalidRows.push({ rowIndex: i + 1, reason: 'Missing definition', data: row });
        continue;
      }

      // 清洗并校验
      var word = {
        word: row.word.trim(),
        definition: (row.definition || '').trim(),
        translation: (row.translation || '').trim(),
        partOfSpeech: (row.part_of_speech || row.partOfSpeech || '').trim() || 'noun',
        level: (row.level || '').trim().toUpperCase() || 'A2',
        category: (row.category || '').trim() || 'general'
      };

      // 校验单词格式
      if (!/^[a-zA-Z\s\-']+$/.test(word.word)) {
        invalidRows.push({ rowIndex: i + 1, reason: 'Invalid word characters', data: row });
        continue;
      }

      validWords.push(word);
    }

    return {
      success: invalidRows.length === 0,
      validWords: validWords,
      invalidRows: invalidRows,
      totalParsed: parsed.rowCount,
      validCount: validWords.length,
      invalidCount: invalidRows.length
    };
  },

  _parseLine: function(line, delimiter) {
    var result = [];
    var current = '';
    var inQuotes = false;

    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"' && !inQuotes) { inQuotes = true; continue; }
      if (ch === '"' && inQuotes) { inQuotes = false; continue; }
      if (ch === delimiter && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current);
    return result;
  }
};

/* JSON body 安全解析（对齐旧栈 express.json：无效/缺省 → 空对象走 400 分支） */
async function readJson(c) {
  return c.req.json().catch(function() { return {}; });
}

// ============================================================
// GET / - 分页列出单词，支持等级/分类筛选与搜索
// ============================================================
router.get('/', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var page = parseInt(c.req.query('page')) || 1;
    var limit = parseInt(c.req.query('limit')) || 20;
    var level = c.req.query('level') || '';
    var category = c.req.query('category') || '';
    var search = sanitizeInput((c.req.query('search') || '').trim());
    var sortBy = c.req.query('sortBy') || 'created_at';
    var sortOrder = c.req.query('sortOrder') === 'asc' ? 'ASC' : 'DESC';

    // 校验分页参数
    var validation = validateVocabularySearch({ page: page, limit: limit, search: search, level: level, category: category, sortBy: sortBy, sortOrder: sortOrder });
    if (!validation.isValid) {
      return c.json({ error: validation.errors[0] }, 400);
    }

    var result = await VocabularyService.listWords(db, userId, {
      page: page,
      limit: limit,
      level: level,
      category: category,
      search: search,
      sortBy: sortBy,
      sortOrder: sortOrder
    });

    return c.json(result);
  } catch (err) {
    console.error('[vocabulary] GET / error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /random - 随机取词（用于测验 / SRS 复习）
// ============================================================
router.get('/random', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var count = parseInt(c.req.query('count')) || 10;
    var level = c.req.query('level') || '';
    var excludeLearned = c.req.query('excludeLearned') === 'true';
    var category = c.req.query('category') || '';
    var mode = c.req.query('mode') || 'quiz'; // quiz 或 review

    if (count < 1 || count > 50) count = 10;

    var words;
    if (mode === 'review') {
      // SRS 模式：取到期单词供复习
      var srsResult = await SRSService.getDueWords(db, userId, count);
      words = srsResult.success ? (srsResult.dueWords || []) : [];
      if (words.length < count) {
        // 不足部分用随机新词补齐
        var randomResult = await VocabularyService.getRandomWords(db, userId, {
          count: count - words.length,
          level: level,
          category: category,
          excludeLearned: true
        });
        words = words.concat(randomResult.success ? randomResult.data.words : []);
      }
    } else {
      // 测验模式：完全随机
      var quizResult = await VocabularyService.getRandomWords(db, userId, {
        count: count,
        level: level,
        category: category,
        excludeLearned: excludeLearned
      });
      words = quizResult.success ? quizResult.data.words : [];
    }

    return c.json({ words: words, mode: mode, count: words.length });
  } catch (err) {
    console.error('[vocabulary] GET /random error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /categories - 单词分类及数量
// ============================================================
router.get('/categories', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var level = c.req.query('level') || '';

    var result = await VocabularyService.getCategories(db, level);
    return c.json(result);
  } catch (err) {
    console.error('[vocabulary] GET /categories error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /levels - 可用 CEFR 等级及单词数
// ============================================================
router.get('/levels', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');

    var levelStats = (await db.execute(
      'SELECT level, COUNT(*) AS word_count, MIN(difficulty) AS min_diff, MAX(difficulty) AS max_diff ' +
      "FROM vocabulary GROUP BY level ORDER BY CASE level WHEN 'A1' THEN 1 WHEN 'A2' THEN 2 WHEN 'B1' THEN 3 WHEN 'B2' THEN 4 WHEN 'C1' THEN 5 WHEN 'C2' THEN 6 ELSE 7 END"
    ))[0];

    // 用户在各等级的进度
    var userLevelProgress = (await db.execute(
      'SELECT v.level, COUNT(*) AS learned, AVG(ul.mastery_level) AS avg_mastery ' +
      'FROM user_vocabulary_list ul INNER JOIN vocabulary v ON v.id = ul.word_id ' +
      'WHERE ul.user_id = ? GROUP BY v.level ORDER BY v.level',
      [userId]
    ))[0];

    var userProgressMap = {};
    for (var i = 0; i < userLevelProgress.length; i++) {
      userProgressMap[userLevelProgress[i].level] = userLevelProgress[i];
    }

    var enrichedLevels = [];
    for (var j = 0; j < levelStats.length; j++) {
      var lvl = levelStats[j];
      lvl.userProgress = userProgressMap[lvl.level] || null;
      enrichedLevels.push(lvl);
    }

    return c.json({ levels: enrichedLevels });
  } catch (err) {
    console.error('[vocabulary] GET /levels error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// POST /my-list - 添加单词到个人词表
// ============================================================
router.post('/my-list', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var body = await readJson(c);
    var wordId = parseInt(body.wordId);
    if (!wordId || isNaN(wordId)) {
      return c.json({ error: '请提供有效的单词 ID' }, 400);
    }

    var result = await VocabularyService.addToList(db, userId, wordId);
    if (!result.success) {
      var status = result.code === 'EXISTS' ? 409 : 404;
      return c.json({ error: result.message }, status);
    }

    return c.json({ message: result.message, listId: result.data.listId }, 201);
  } catch (err) {
    console.error('[vocabulary] POST /my-list error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// DELETE /my-list/:wordId - 从个人词表移除
// ============================================================
router.delete('/my-list/:wordId', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var wordId = parseInt(c.req.param('wordId'));
    if (!wordId || isNaN(wordId)) {
      return c.json({ error: '无效的单词 ID' }, 400);
    }

    var result = await VocabularyService.removeFromList(db, userId, wordId);
    if (!result.success) {
      return c.json({ error: result.message }, 404);
    }

    return c.json({ message: result.message });
  } catch (err) {
    console.error('[vocabulary] DELETE /my-list/:wordId error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /my-list - 获取个人词表
// ============================================================
router.get('/my-list', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var page = parseInt(c.req.query('page')) || 1;
    var limit = parseInt(c.req.query('limit')) || 20;
    var masteryLevel = c.req.query('masteryLevel') ? parseInt(c.req.query('masteryLevel')) : null;
    var favoritesOnly = c.req.query('favorites') === 'true';
    var sortBy = c.req.query('sortBy') || 'added_at';
    var sortOrder = c.req.query('sortOrder') === 'asc' ? 'ASC' : 'DESC';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 20;

    var result = await VocabularyService.getMyList(db, userId, {
      page: page,
      limit: limit,
      masteryLevel: masteryLevel,
      favoritesOnly: favoritesOnly,
      sortBy: sortBy,
      sortOrder: sortOrder
    });

    return c.json(result);
  } catch (err) {
    console.error('[vocabulary] GET /my-list error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// PUT /my-list/:wordId/mastery - 更新掌握等级（集成 SRS）
// ============================================================
router.put('/my-list/:wordId/mastery', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var body = await readJson(c);
    var wordId = parseInt(c.req.param('wordId'));
    var masteryLevel = parseInt(body.masteryLevel);
    var isCorrect = body.isCorrect === true; // 本次复习作答是否正确

    if (!wordId || isNaN(wordId)) {
      return c.json({ error: '无效的单词 ID' }, 400);
    }
    if (isNaN(masteryLevel) || masteryLevel < 1 || masteryLevel > 5) {
      return c.json({ error: '掌握等级必须在 1-5 之间' }, 400);
    }

    // 更新前先取当前 SRS 状态
    var currentState = (await db.execute(
      'SELECT mastery_level, ease_factor, interval, repetition_count, next_review FROM user_vocabulary_list WHERE user_id = ? AND word_id = ?',
      [userId, wordId]
    ))[0];

    if (!currentState[0]) {
      return c.json({ error: '该单词不在你的词汇表中，请先添加' }, 404);
    }

    var previousState = currentState[0];

    // 将复习正误映射为 SM-2 质量评分（0-5）。
    var quality = isCorrect !== false ? 5 : 2;

    // 使用经过测试的 SM-2 算法计算新的 SRS 参数
    // （DECIMAL/INT 列可能以字符串形式返回，故强转为数字。）
    var srsUpdate = SRS.calculateNextReview(quality, {
      interval: Number(previousState.interval) || 0,
      repetition: Number(previousState.repetition_count) || 0,
      easinessFactor: Number(previousState.ease_factor) || 2.5
    });

    // 从新的 SRS 状态推导 1-5 的掌握等级。
    var derivedMastery = SRS.getMasteryLevel(srsUpdate.repetition, srsUpdate.easinessFactor);

    // 一条语句同时更新掌握等级与 SRS 数据
    await db.execute(
      "UPDATE user_vocabulary_list SET mastery_level = ?, review_count = review_count + 1, " +
      "last_reviewed_at = datetime('now'), ease_factor = ?, interval = ?, repetition_count = ?, next_review = ?, " +
      'streak = CASE WHEN last_streak_correct = 1 THEN streak + 1 ELSE 1 END, ' +
      'last_streak_correct = ? ' +
      'WHERE user_id = ? AND word_id = ?',
      [
        derivedMastery,
        srsUpdate.easinessFactor,
        srsUpdate.interval,
        srsUpdate.repetition,
        srsUpdate.nextReviewDate,
        isCorrect !== false ? 1 : 0,
        userId,
        wordId
      ]
    );

    // 为复习发放经验值（审计 🟡-2 同款补齐（Workflow 猎扫），XP 防刷）：
    //   - 到期首发才发：next_review 已存在且尚未到期（> 现在）→ 复习巩固不发；
    //   - 当日额度：当日已复习次数 × 5 估算已达 DAILY_MASTERY_XP_CAP → 不发。
    //   超限不发时响应键不变（xpEarned=0），仍更新 SRS、仍落 activity 日志。
    var isDue = true;
    if (previousState.next_review) {
      isDue = sqliteDateToMs(previousState.next_review) <= Date.now();
    }
    var reviewCountRows = await db.execute(
      "SELECT COUNT(*) AS cnt FROM learning_activities WHERE user_id = ? AND activity_type = 'review_word' AND created_at >= ?",
      [userId, beijingTodayUtcStart()]
    );
    var todayReviewCount = Number(reviewCountRows[0][0] && reviewCountRows[0][0].cnt || 0);
    var xpCapped = todayReviewCount * MASTERY_XP_PER_REVIEW >= DAILY_MASTERY_XP_CAP;

    var xpEarned = (isDue && !xpCapped) ? (isCorrect !== false ? 5 : 2) : 0;
    if (xpEarned > 0) {
      await XpService.award(db, userId, xpEarned); // 审计 Q2：统一走 XpService
    }

    // 记录学习活动
    await db.execute(
      "INSERT INTO learning_activities (user_id, activity_type, item_type, item_id, metadata, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))",
      [userId, 'review_word', 'vocabulary', wordId, JSON.stringify({ masteryLevel: derivedMastery, isCorrect: isCorrect, xpEarned: xpEarned, newInterval: srsUpdate.interval })]
    );

    return c.json({
      message: '掌握等级已更新',
      masteryLevel: derivedMastery,
      xpEarned: xpEarned,
      srs: {
        nextReview: srsUpdate.nextReviewDate,
        interval: srsUpdate.interval,
        easeFactor: srsUpdate.easinessFactor,
        repetitionCount: srsUpdate.repetition
      }
    });
  } catch (err) {
    console.error('[vocabulary] PUT /my-list/:wordId/mastery error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// PUT /my-list/:wordId/favorite - 切换收藏状态
// ============================================================
router.put('/my-list/:wordId/favorite', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var body = await readJson(c);
    var wordId = parseInt(c.req.param('wordId'));
    var isFavorite = body.isFavorite === true;

    if (!wordId || isNaN(wordId)) {
      return c.json({ error: '无效的单词 ID' }, 400);
    }

    await db.execute(
      'UPDATE user_vocabulary_list SET is_favorite = ? WHERE user_id = ? AND word_id = ?',
      [isFavorite ? 1 : 0, userId, wordId]
    );

    return c.json({
      message: isFavorite ? '已添加到收藏' : '已取消收藏',
      isFavorite: isFavorite
    });
  } catch (err) {
    console.error('[vocabulary] PUT /my-list/:wordId/favorite error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /my-list/stats - 词表统计与 SRS 总览
// ============================================================
router.get('/my-list/stats', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');

    // 词表内单词总数
    var totalResult = (await db.execute(
      'SELECT COUNT(*) AS total FROM user_vocabulary_list WHERE user_id = ?',
      [userId]
    ))[0];
    var totalWords = totalResult[0].total;

    // 按掌握等级统计
    var masteryStats = (await db.execute(
      'SELECT mastery_level, COUNT(*) AS count FROM user_vocabulary_list WHERE user_id = ? GROUP BY mastery_level ORDER BY mastery_level',
      [userId]
    ))[0];

    // 按 CEFR 等级统计
    var levelStats = (await db.execute(
      'SELECT v.level, COUNT(*) AS count FROM user_vocabulary_list ul INNER JOIN vocabulary v ON v.id = ul.word_id WHERE ul.user_id = ? GROUP BY v.level ORDER BY v.level',
      [userId]
    ))[0];

    // 按分类统计（前 10）
    var categoryStats = (await db.execute(
      'SELECT v.category, COUNT(*) AS count FROM user_vocabulary_list ul INNER JOIN vocabulary v ON v.id = ul.word_id WHERE ul.user_id = ? GROUP BY v.category ORDER BY count DESC LIMIT 10',
      [userId]
    ))[0];

    // 收藏数量
    var favResult = (await db.execute(
      'SELECT COUNT(*) AS favorites FROM user_vocabulary_list WHERE user_id = ? AND is_favorite = 1',
      [userId]
    ))[0];

    // 今日已复习单词数
    var todayResult = (await db.execute(
      "SELECT COUNT(*) AS today_reviews FROM user_vocabulary_list WHERE user_id = ? AND date(last_reviewed_at) = date('now')",
      [userId]
    ))[0];

    // 平均掌握等级
    var avgResult = (await db.execute(
      'SELECT AVG(mastery_level) AS avg_mastery FROM user_vocabulary_list WHERE user_id = ?',
      [userId]
    ))[0];

    // SRS 专项统计
    var srsStats = (await db.execute(
      'SELECT ' +
      "COUNT(CASE WHEN next_review <= datetime('now') THEN 1 END) AS due_count, " +
      "COUNT(CASE WHEN next_review > datetime('now') AND next_review <= datetime('now', '+1 day') THEN 1 END) AS due_tomorrow, " +
      "COUNT(CASE WHEN next_review > datetime('now', '+1 day') THEN 1 END) AS upcoming, " +
      'AVG(ease_factor) AS avg_ease, ' +
      'AVG(interval) AS avg_interval, ' +
      'SUM(repetition_count) AS total_repetitions ' +
      'FROM user_vocabulary_list WHERE user_id = ?',
      [userId]
    ))[0];

    // 连对信息
    var streakResult = (await db.execute(
      "SELECT COUNT(DISTINCT date(last_reviewed_at)) AS active_days FROM user_vocabulary_list WHERE user_id = ? AND last_reviewed_at >= date('now', '-30 days')",
      [userId]
    ))[0];

    // 复习日历数据（最近 30 天）
    var calendarData = (await db.execute(
      "SELECT date(last_reviewed_at) AS date, COUNT(*) AS reviews, SUM(CASE WHEN last_streak_correct = 1 THEN 1 ELSE 0 END) AS correct " +
      "FROM user_vocabulary_list WHERE user_id = ? AND last_reviewed_at >= date('now', '-30 days') GROUP BY date(last_reviewed_at) ORDER BY date",
      [userId]
    ))[0];

    return c.json({
      totalWords: totalWords,
      favorites: favResult[0].favorites,
      todayReviews: todayResult[0].today_reviews,
      averageMastery: Math.round((avgResult[0].avg_mastery || 0) * 100) / 100,
      activeDaysLast30: streakResult[0].active_days,
      byMasteryLevel: masteryStats,
      byLevel: levelStats,
      byCategory: categoryStats,
      srs: {
        dueNow: srsStats[0].due_count || 0,
        dueTomorrow: srsStats[0].due_tomorrow || 0,
        upcoming: srsStats[0].upcoming || 0,
        averageEaseFactor: Math.round((srsStats[0].avg_ease || 2.5) * 100) / 100,
        averageInterval: Math.round(srsStats[0].avg_interval || 1),
        totalRepetitions: srsStats[0].total_repetitions || 0
      },
      reviewCalendar: calendarData
    });
  } catch (err) {
    console.error('[vocabulary] GET /my-list/stats error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /my-list/due - 获取 SRS 到期待复习的单词
// ============================================================
router.get('/my-list/due', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var limit = parseInt(c.req.query('limit')) || 20;
    if (limit < 1 || limit > 50) limit = 20;

    var result = await SRSService.getDueWords(db, userId, limit);
    return c.json(result);
  } catch (err) {
    console.error('[vocabulary] GET /my-list/due error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// POST /import - 批量导入单词（JSON 数组）
// ============================================================
router.post('/import', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var body = await readJson(c);
    var words = body.words;
    if (!Array.isArray(words) || words.length === 0) {
      return c.json({ error: '请提供要导入的单词列表' }, 400);
    }
    if (words.length > 200) {
      return c.json({ error: '单次最多导入 200 个单词' }, 400);
    }

    var result = await VocabularyService.batchImport(db, userId, words);
    return c.json(result, 201);
  } catch (err) {
    console.error('[vocabulary] POST /import error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// POST /import/csv - 从 CSV 文件内容导入单词
// ============================================================
router.post('/import/csv', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var body = await readJson(c);
    var csvContent = body.csvContent;
    if (!csvContent || typeof csvContent !== 'string' || csvContent.trim().length === 0) {
      return c.json({ error: '请提供 CSV 内容' }, 400);
    }

    // 解析 CSV
    var parsed = CsvParser.parseVocabularyImport(csvContent);

    if (parsed.validWords.length === 0) {
      return c.json({
        error: '没有找到有效的词汇数据',
        invalidRows: parsed.invalidRows.slice(0, 10)
      }, 400);
    }

    // 导入有效单词
    var importResult = await VocabularyService.batchImport(db, userId, parsed.validWords);

    return c.json({
      message: 'CSV 导入完成',
      totalParsed: parsed.totalParsed,
      validCount: parsed.validCount,
      invalidCount: parsed.invalidCount,
      imported: importResult.imported || parsed.validWords.length,
      skipped: importResult.skipped || 0,
      invalidRows: parsed.invalidRows.length > 0 ? parsed.invalidRows.slice(0, 10) : undefined
    }, 201);
  } catch (err) {
    console.error('[vocabulary] POST /import/csv error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /export/csv - 将个人词表导出为 CSV
// ============================================================
router.get('/export/csv', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var words = (await db.execute(
      'SELECT v.word, v.phonetic, v.part_of_speech, v.definition, v.translation, v.level, v.category, v.example_sentence ' +
      'FROM user_vocabulary_list ul INNER JOIN vocabulary v ON v.id = ul.word_id WHERE ul.user_id = ? ORDER BY ul.added_at ASC',
      [userId]
    ))[0];

    if (words.length === 0) {
      return c.json({ message: '词汇表为空，无法导出', csvContent: '' });
    }

    var csvContent = CsvParser.exportVocabularyList(words);

    return c.body(csvContent, 200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename=vocabulary_' + Date.now() + '.csv'
    });
  } catch (err) {
    console.error('[vocabulary] GET /export/csv error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /search - 词汇全局搜索（委托给 SearchService）
// （移植：SearchService.searchVocabulary 切片已并入 VocabularyService.searchVocabulary）
// ============================================================
router.get('/search', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var query = sanitizeInput((c.req.query('q') || '').trim());
    var limit = parseInt(c.req.query('limit')) || 20;

    if (!query || query.length < 1) {
      return c.json({ error: '请输入搜索内容' }, 400);
    }
    if (limit < 1 || limit > 50) limit = 20;

    var result = await VocabularyService.searchVocabulary(db, userId, query, { limit: limit });
    return c.json(result);
  } catch (err) {
    console.error('[vocabulary] GET /search error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /autocomplete - 词汇自动补全建议
// ============================================================
router.get('/autocomplete', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var query = sanitizeInput((c.req.query('q') || '').trim());

    if (!query || query.length < 1) {
      return c.json({ suggestions: [] });
    }
    if (query.length > 50) query = query.substring(0, 50);

    // 审计 🟡-3 同款：LIKE 通配符转义 + ESCAPE '\' 成对出现（q='%'/'_' 按字面匹配，
    // 不再全表命中）；与前缀排序第二个 LIKE 一并处理
    var prefixPattern = escapeLike(query) + '%';
    var suggestions = (await db.execute(
      'SELECT id, word, translation, phonetic, level FROM vocabulary ' +
      "WHERE word LIKE ? ESCAPE '\\' ORDER BY CASE WHEN word = ? THEN 0 WHEN word LIKE ? ESCAPE '\\' THEN 1 ELSE 2 END, LENGTH(word) ASC LIMIT 10",
      [prefixPattern, query, prefixPattern]
    ))[0];

    return c.json({ suggestions: suggestions });
  } catch (err) {
    console.error('[vocabulary] GET /autocomplete error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

// ============================================================
// GET /:id - 单词详情
// 注意：必须定义在最后，以免遮蔽上方的单段静态路由
// （/random、/categories、/levels、/my-list、/search、/autocomplete）。
// ============================================================
router.get('/:id', authenticateToken, async function(c) {
  try {
    var db = c.get('db');
    var userId = c.get('userId');
    var wordId = parseInt(c.req.param('id'));
    if (!wordId || isNaN(wordId)) {
      return c.json({ error: '无效的单词 ID' }, 400);
    }

    var result = await VocabularyService.getWordDetail(db, userId, wordId);
    if (!result.success) {
      return c.json({ error: result.message || '获取单词详情失败' }, result.notFound ? 404 : 500);
    }

    return c.json(result.data);
  } catch (err) {
    console.error('[vocabulary] GET /:id error:', err);
    return c.json({ error: '服务器内部错误' }, 500);
  }
});

module.exports = router;
