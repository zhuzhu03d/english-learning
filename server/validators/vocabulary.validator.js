/**
 * Vocabulary Validator
 *
 * Validates vocabulary search, word creation, list management, and import operations.
 * Follows the validate middleware pattern from the existing codebase.
 */

var tagRegex = /<[^>]*>/g;
var VALID_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
var VALID_PARTS_OF_SPEECH = [
  'noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition',
  'conjunction', 'interjection', 'determiner', 'exclamation',
  'phrase', 'idiom'
];
var ALLOWED_SORT_FIELDS = ['word', 'level', 'category', 'difficulty', 'created_at', 'frequency'];
var ALLOWED_LIST_SORT_FIELDS = ['added_at', 'mastery_level', 'review_count', 'word', 'level'];

/**
 * Sanitize a string value: trim whitespace and strip HTML tags.
 *
 * @param {*} value - Raw input
 * @param {number} [maxLength] - Maximum length after sanitization
 * @returns {string}
 */
function sanitizeString(value, maxLength) {
  if (value === undefined || value === null) return '';
  var str = String(value).trim().replace(tagRegex, '');
  if (maxLength !== undefined && str.length > maxLength) {
    str = str.substring(0, maxLength);
  }
  return str;
}

/**
 * Validate and sanitize pagination parameters from query string.
 *
 * @param {Object} query - Request query object
 * @param {{ defaultPage: number, defaultLimit: number, maxLimit: number }} [options]
 * @returns {{ page: number, limit: number, offset: number, errors: string[] }}
 */
function validatePagination(query, options) {
  var opts = options || {};
  var defaultPage = opts.defaultPage || 1;
  var defaultLimit = opts.defaultLimit || 20;
  var maxLimit = opts.maxLimit || 100;
  var errors = [];

  var page = parseInt(query.page, 10);
  var limit = parseInt(query.limit, 10);

  if (query.page !== undefined && (isNaN(page) || page < 1)) {
    errors.push('页码必须是正整数');
    page = defaultPage;
  } else if (isNaN(page) || page < 1) {
    page = defaultPage;
  }

  if (query.limit !== undefined && (isNaN(limit) || limit < 1)) {
    errors.push('每页数量必须是正整数');
    limit = defaultLimit;
  } else if (isNaN(limit)) {
    limit = defaultLimit;
  } else if (limit > maxLimit) {
    limit = defaultLimit; // Silently clamp to default when over max
  }

  return {
    page: page,
    limit: limit,
    offset: (page - 1) * limit,
    errors: errors
  };
}

/**
 * Validate vocabulary list/search query parameters.
 *
 * @param {Object} query - Request query object
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateVocabularySearch(query) {
  var errors = [];
  var sanitized = {};

  // Pagination
  var pag = validatePagination(query, { defaultLimit: 20, maxLimit: 100 });
  errors = errors.concat(pag.errors);
  sanitized.page = pag.page;
  sanitized.limit = pag.limit;
  sanitized.offset = pag.offset;

  // Search keyword
  var search = sanitizeString(query.search, 200);
  if (search.length > 0 && search.length < 1) {
    errors.push('搜索关键词不能为空');
  }
  sanitized.search = search;

  // Level filter
  var level = sanitizeString(query.level, 10).toUpperCase();
  if (level && VALID_LEVELS.indexOf(level) === -1) {
    errors.push('无效的等级，可选值: ' + VALID_LEVELS.join(', '));
  }
  sanitized.level = level;

  // Category filter
  var category = sanitizeString(query.category, 100);
  if (category.length > 50) {
    errors.push('分类名称过长');
  }
  sanitized.category = category;

  // Sort field
  var sortBy = sanitizeString(query.sortBy, 50).toLowerCase();
  if (sortBy && ALLOWED_SORT_FIELDS.indexOf(sortBy) === -1) {
    errors.push('无效的排序字段，可选值: ' + ALLOWED_SORT_FIELDS.join(', '));
    sortBy = 'created_at';
  }
  sanitized.sortBy = sortBy || 'created_at';

  // Sort order
  var sortOrder = query.sortOrder === 'asc' ? 'ASC' : 'DESC';
  sanitized.sortOrder = sortOrder;

  // Favorites only flag
  sanitized.favoritesOnly = query.favorites === 'true';

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate a single word creation/import entry.
 *
 * @param {Object} wordData - Word data object
 * @param {number} [index] - Index in batch for error reporting
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object|null }}
 */
function validateWordEntry(wordData, index) {
  var prefix = index !== undefined ? ('第 ' + (index + 1) + ' 个单词: ') : '';
  var errors = [];
  var sanitized = null;

  if (!wordData || typeof wordData !== 'object') {
    return {
      isValid: false,
      errors: [prefix + '单词数据格式不正确'],
      sanitized: null
    };
  }

  // Required fields
  var word = sanitizeString(wordData.word, 100);
  if (!word || word.length === 0) {
    errors.push(prefix + '单词拼写 (word) 不能为空');
  } else if (word.length > 100) {
    errors.push(prefix + '单词拼写不能超过 100 个字符');
  } else if (!/^[a-zA-Z\s\-']+$/.test(word)) {
    errors.push(prefix + '单词只能包含英文字母、空格、连字符或撇号');
  }

  var definition = sanitizeString(wordData.definition, 2000);
  if (!definition || definition.length === 0) {
    errors.push(prefix + '词义定义 (definition) 不能为空');
  } else if (definition.length > 2000) {
    errors.push(prefix + '词义定义不能超过 2000 个字符');
  }

  if (errors.length > 0) {
    return { isValid: false, errors: errors, sanitized: null };
  }

  sanitized = {
    word: word,
    definition: definition,
    phonetic: sanitizeString(wordData.phonetic, 200),
    translation: sanitizeString(wordData.translation, 500),
    partOfSpeech: sanitizeString(wordData.partOfSpeech || wordData.part_of_speech, 30),
    level: sanitizeString(wordData.level, 10).toUpperCase() || 'A2',
    category: sanitizeString(wordData.category, 100) || 'general',
    difficulty: parseInt(wordData.difficulty, 10),
    exampleSentence: sanitizeString(wordData.exampleSentence || wordData.example_sentence, 1000),
    exampleTranslation: sanitizeString(wordData.exampleTranslation || wordData.example_translation, 1000),
    synonyms: sanitizeString(wordData.synonyms, 500),
    antonyms: sanitizeString(wordData.antonyms, 500),
    wordFamily: sanitizeString(wordData.wordFamily || wordData.word_family, 500),
    collocations: sanitizeString(wordData.collocations, 500),
    frequency: parseInt(wordData.frequency, 10)
  };

  // Validate part of speech
  if (sanitized.partOfSpeech && VALID_PARTS_OF_SPEECH.indexOf(sanitized.partOfSpeech.toLowerCase()) === -1) {
    errors.push(prefix + '无效的词性: ' + sanitized.partOfSpeech);
  }

  // Validate level
  if (sanitized.level && VALID_LEVELS.indexOf(sanitized.level) === -1) {
    errors.push(prefix + '无效的等级: ' + sanitized.level);
    sanitized.level = 'A2';
  }

  // Validate difficulty range
  if (isNaN(sanitized.difficulty) || sanitized.difficulty < 1 || sanitized.difficulty > 5) {
    sanitized.difficulty = 3;
  }

  // Validate frequency
  if (isNaN(sanitized.frequency) || sanitized.frequency < 0) {
    sanitized.frequency = 0;
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

/**
 * Validate batch word import data.
 *
 * @param {Object} body - Request body containing words array
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object, validWords: Array, invalidIndices: Array }}
 */
function validateWordImport(body) {
  var errors = [];
  var words = body.words;

  if (!Array.isArray(words)) {
    return {
      isValid: false,
      errors: ['words 必须是数组'],
      sanitized: {},
      validWords: [],
      invalidIndices: []
    };
  }

  if (words.length === 0) {
    return {
      isValid: false,
      errors: ['单词列表不能为空'],
      sanitized: {},
      validWords: [],
      invalidIndices: []
    };
  }

  if (words.length > 200) {
    return {
      isValid: false,
      errors: ['单次最多导入 200 个单词'],
      sanitized: {},
      validWords: [],
      invalidIndices: []
    };
  }

  var validWords = [];
  var invalidEntries = [];

  for (var i = 0; i < words.length; i++) {
    var result = validateWordEntry(words[i], i);
    if (result.isValid && result.sanitized) {
      validWords.push(result.sanitized);
    } else {
      invalidEntries.push({ index: i, errors: result.errors });
    }
  }

  // Allow partial success: warn but proceed with valid entries
  var allValid = invalidEntries.length === 0;

  if (!allValid) {
    errors.push('有 ' + invalidEntries.length + ' 条数据验证未通过');
  }

  return {
    isValid: allValid,
    errors: errors,
    sanitized: { count: validWords.length },
    validWords: validWords,
    invalidEntries: invalidEntries
  };
}

/**
 * Validate adding/removing a word to/from personal list.
 *
 * @param {string|number} wordId - Word ID from params or body
 * @returns {{ isValid: boolean, errors: string[], sanitized: { wordId: number } }}
 */
function validateWordListOperation(wordId) {
  var errors = [];
  var parsedId = parseInt(wordId, 10);

  if (!parsedId || isNaN(parsedId) || parsedId < 1) {
    errors.push('请提供有效的单词 ID');
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: { wordId: parsedId }
  };
}

/**
 * Validate mastery level update.
 *
 * @param {string|number} wordId - Word ID
 * @param {*} masteryLevel - Mastery level value
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateMasteryUpdate(wordId, masteryLevel) {
  var errors = [];

  var parsedId = parseInt(wordId, 10);
  if (!parsedId || isNaN(parsedId) || parsedId < 1) {
    errors.push('无效的单词 ID');
  }

  var level = parseInt(masteryLevel, 10);
  if (isNaN(level) || level < 1 || level > 5) {
    errors.push('掌握等级必须在 1-5 之间');
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: { wordId: parsedId, masteryLevel: level }
  };
}

/**
 * Validate random word request parameters.
 *
 * @param {Object} query - Request query
 * @returns {{ isValid: boolean, errors: string[], sanitized: Object }}
 */
function validateRandomWordsQuery(query) {
  var errors = [];
  var sanitized = {};

  var count = parseInt(query.count, 10);
  if (query.count !== undefined && (isNaN(count) || count < 1 || count > 50)) {
    errors.push('数量必须在 1-50 之间');
  }
  sanitized.count = (!isNaN(count) && count >= 1 && count <= 50) ? count : 10;

  var level = sanitizeString(query.level, 10).toUpperCase();
  if (level && VALID_LEVELS.indexOf(level) === -1) {
    errors.push('无效的等级');
  }
  sanitized.level = level;

  sanitized.excludeLearned = query.excludeLearned === 'true';
  sanitized.category = sanitizeString(query.category, 100);

  return {
    isValid: errors.length === 0,
    errors: errors,
    sanitized: sanitized
  };
}

// ---------------------------------------------------------------------------
// Express middleware wrappers
// ---------------------------------------------------------------------------

function validateVocabularySearchMiddleware(req, res, next) {
  var result = validateVocabularySearch(req.query);
  if (!result.isValid) {
    return res.status(400).json({ error: result.errors[0], details: result.errors });
  }
  req.query = Object.assign({}, req.query, result.sanitized);
  next();
}

function validateWordImportMiddleware(req, res, next) {
  var result = validateWordImport(req.body);
  // Allow partial imports - attach both valid and invalid info
  req._importResult = result;
  req.body.words = result.validWords;
  next();
}

module.exports = {
  validateVocabularySearch: validateVocabularySearch,
  validateWordEntry: validateWordEntry,
  validateWordImport: validateWordImport,
  validateWordListOperation: validateWordListOperation,
  validateMasteryUpdate: validateMasteryUpdate,
  validateRandomWordsQuery: validateRandomWordsQuery,
  validatePagination: validatePagination,
  sanitizeString: sanitizeString,
  // Middleware wrappers
  validateVocabularySearchMiddleware: validateVocabularySearchMiddleware,
  validateWordImportMiddleware: validateWordImportMiddleware
};
