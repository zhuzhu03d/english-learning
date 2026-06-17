/**
 * VocabCore - Vocabulary Learning Core Engine
 *
 * Manages word bank loading, learning queue generation, progress
 * tracking, and mastery level calculations for the vocabulary
 * learning system. Serves as the foundation for all other vocab modules.
 *
 * Features:
 *   - Word bank management with CEFR-level filtering
 *   - Spaced repetition queue generation (SM-2 algorithm variant)
 *   - Per-word progress tracking (attempts, accuracy, last reviewed)
 *   - Mastery level calculation (0-5 scale)
 *   - Learning session management with statistics
 *   - Local caching of word data for offline use
 *
 * Usage:
 *   VocabCore.init();
 *   VocabCore.loadWordBank('A1').then(function() { ... });
 *   var queue = VocabCore.generateQueue(20);
 *
 * @version 1.0.0
 */

var VocabCore = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  var STORAGE_PREFIX = 'vocab_';
  var WORD_BANK_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

  /**
   * Mastery levels: 0=New, 1=Learning, 2=Familiar, 3=Known,
   *                 4=Mastered, 5=Expert
   */
  var MASTERY_LEVELS = Object.freeze({
    NEW: 0,
    LEARNING: 1,
    FAMILIAR: 2,
    KNOWN: 3,
    MASTERED: 4,
    EXPERT: 5
  });

  var MASTERY_LABELS = Object.freeze({
    0: '\u65B0\u5B66',
    1: '\u5B66\u4E60\u4E2D',
    2: '\u719F\u6089',
    3: '\u638C\u63E1',
    4: '\u7CBE\u901A',
    5: '\u4E13\u5BB6'
  });

  var MASTERY_LABELS_EN = Object.freeze({
    0: 'New',
    1: 'Learning',
    2: 'Familiar',
    3: 'Known',
    4: 'Mastered',
    5: 'Expert'
  });

  /**
   * SM-2 Spaced Repetition parameters.
   */
  var SR_PARAMS = {
    initialInterval: 1,        // First review in 1 day
    easeFactor: 2.5,           // Starting ease factor
    minEaseFactor: 1.3,         // Minimum ease factor
    easeFactorPenalty: 0.1,     // Penalty for wrong answer
    easeFactorBonus: 0.15       // Bonus for easy answer
  };

  // ---------------------------------------------------------------------------
  // Internal State
  // ---------------------------------------------------------------------------

  var _wordBank = [];              // Currently loaded words
  var _wordBankLevel = null;      // Which CEFR level is loaded
  var _wordBankLoadedAt = null;   // When the word bank was loaded
  var _progress = {};              // wordId -> progress object
  var _favorites = new Set();      // Set of favorited word IDs
  var _mistakes = {};              // wordId -> mistake count
  var _currentSession = null;      // Active learning session
  var _listeners = {};
  var _isInitialized = false;

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  function getApiBase() {
    return (typeof AppConfig !== 'undefined' && AppConfig.API_BASE) || '/api';
  }

  function emit(eventType, data) {
    if (_listeners[eventType]) {
      var copy = _listeners[eventType].slice();
      for (var i = 0; i < copy.length; i++) {
        try { copy[i](data); } catch (e) {}
      }
    }

    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      switch (eventType) {
        case 'wordLearned': EventBus.emit(EventBus.EVENTS.WORD_LEARNED, data); break;
        case 'wordReviewed': EventBus.emit(EventBus.EVENTS.WORD_REVIEWED, data); break;
        case 'progressChanged':
          if (typeof AnalyticsService !== 'undefined') {
            AnalyticsService.trackVocab('wordReviewed', data);
          }
          break;
      }
    }
  }

  function loadProgress() {
    try {
      var data = null;
      if (typeof Storage !== 'undefined') {
        data = Storage.get(STORAGE_PREFIX + 'progress');
      } else if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem('el_' + STORAGE_PREFIX + 'progress');
        if (raw) data = JSON.parse(raw);
      }
      if (data && typeof data === 'object') _progress = data;
    } catch (e) {}
  }

  function saveProgress() {
    try {
      if (typeof Storage !== 'undefined') {
        Storage.set(STORAGE_PREFIX + 'progress', _progress);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem('el_' + STORAGE_PREFIX + 'progress', JSON.stringify(_progress));
      }
    } catch (e) {}
  }

  function loadFavorites() {
    try {
      var favs = null;
      if (typeof Storage !== 'undefined') {
        favs = Storage.get(STORAGE_PREFIX + 'favorites');
      }
      if (Array.isArray(favs)) {
        _favorites = new Set(favs);
      }
    } catch (e) {}
  }

  function saveFavorites() {
    try {
      if (typeof Storage !== 'undefined') {
        Storage.set(STORAGE_PREFIX + 'favorites', Array.from(_favorites));
      }
    } catch (e) {}
  }

  function getOrCreateProgress(wordId) {
    if (!_progress[wordId]) {
      _progress[wordId] = {
        mastery: MASTERY_LEVELS.NEW,
        correctCount: 0,
        incorrectCount: 0,
        totalAttempts: 0,
        streak: 0,
        maxStreak: 0,
        lastReviewTime: null,
        nextReviewTime: Date.now(),
        interval: SR_PARAMS.initialInterval,
        easeFactor: SR_PARAMS.easeFactor,
        firstLearnedAt: null,
        lastCorrectAt: null
      };
    }
    return _progress[wordId];
  }

  /**
   * Calculate next review time using SM-2 algorithm.
   */
  function calculateNextReview(progress, quality) {
    // Quality: 0=complete failure, 5=perfect recall
    quality = Math.max(0, Math.min(5, Math.round(quality)));

    if (quality < 3) {
      // Wrong answer - reset to first step
      progress.interval = 1;
      progress.streak = 0;

      // Adjust ease factor downward
      progress.easeFactor = Math.max(
        SR_PARAMS.minEaseFactor,
        progress.easeFactor - SR_PARAMS.easeFactorPenalty
      );
    } else {
      // Correct answer
      progress.streak++;
      if (progress.maxStreak < progress.streak) {
        progress.maxStreak = progress.streak;
      }

      if (progress.totalAttempts <= 1) {
        // First successful recall
        progress.interval = 1;
      } else if (quality === 4) {
        progress.interval = progress.interval * progress.easeFactor;
      } else if (quality === 5) {
        // Easy - longer interval
        progress.interval = progress.interval * (progress.easeFactor + SR_PARAMS.easeFactorBonus);
      } else {
        // Hard - shorter interval
        progress.interval = Math.max(1, progress.interval * 0.5);
      }

      // Adjust ease factor upward for good responses
      if (quality >= 4) {
        progress.easeFactor = Math.min(
          3.0,
          progress.easeFactor + (SR_PARAMS.easeFactorBonus / (quality - 1))
        );
      }
    }

    // Calculate next review time in milliseconds
    var intervalMs = progress.interval * 24 * 60 * 60 * 1000;
    progress.nextReviewTime = Date.now() + intervalMs;

    return progress;
  }

  /**
   * Calculate mastery level from progress stats.
   */
  function calculateMastery(progress) {
    if (!progress || progress.totalAttempts === 0) return MASTERY_LEVELS.NEW;

    var accuracy = progress.correctCount / Math.max(1, progress.totalAttempts);

    if (accuracy >= 0.95 && progress.totalAttempts >= 10 && progress.streak >= 5)
      return MASTERY_LEVELS.EXPERT;
    if (accuracy >= 0.9 && progress.totalAttempts >= 8)
      return MASTERY_LEVELS.MASTERED;
    if (accuracy >= 0.75 && progress.totalAttempts >= 5)
      return MASTERY_LEVELS.KNOWN;
    if (accuracy >= 0.5 && progress.totalAttempts >= 3)
      return MASTERY_LEVELS.FAMILIAR;
    if (progress.totalAttempts >= 1)
      return MASTERY_LEVELS.LEARNING;

    return MASTERY_LEVELS.NEW;
  }

  /**
   * Sample built-in word data for demo/offline mode.
   */
  function getSampleWords(count) {
    count = count || 50;

    var sampleData = [
      { id: 'w001', word: 'abandon', phonetic: '/əˈbændən/', pos: 'v.', meaning: '\u629B\u5F03', example: 'He abandoned his car in the snow.', translation: '\u4ED6\u5728\u96EA\u5730\u91CC\u629B\u5F03\u4E86\u4ED6\u7684\u8F66\u3002', cefr: 'A2' },
      { id: 'w002', word: 'ability', phonetic: '/əˈbɪlɪti/', pos: 'n.', meaning: '\u80FD\u529B', example: 'She has the ability to solve complex problems.', translation: '\u5979\u6709\u89E3\u51B3\u590D\u6742\u95EE\u9898\u7684\u80FD\u529B\u3002', cefr: 'A2' },
      { id: 'w003', word: 'absorb', phonetic: '/əbˈsɔːrb/', pos: 'v.', meaning: '\u5438\u6536', example: 'Plants absorb water through their roots.', translation: '\u690D\u7269\u901A\u8FC7\u6839\u90E8\u5438\u6536\u6C34\u5206\u3002', cefr: 'B1' },
      { id: 'w004', word: 'abstract', phonetic: '/ˈæbstrækt/', pos: 'adj.', meaning: '\u62BD\u8C61\u7684', example: 'Philosophy deals with abstract concepts.', translation: '\u54F2\u5B66\u7814\u7A76\u62BD\u8C61\u6982\u5FF5\u3002', cefr: 'B2' },
      { id: 'w005', word: 'abundant', phonetic: '/əˈbʌndənt/', pos: 'adj.', meaning: "\u4E30\u5BCC\u7684", example: 'The region has abundant natural resources.', translation: '\u8BE5\u5730\u533A\u6709\u4E30\u5BCC\u7684\u81EA\u7136\u8D44\u6E90\u3002', cefr: 'B2' },
      { id: 'w006', word: 'accelerate', phonetic: '/əkˈseləreɪt/', pos: 'v.', meaning: '\u52A0\u901F', example: 'The car began to accelerate down the highway.', translation: '\u6C7D\u8F66\u5F00\u59CB\u5728\u516C\u8DEF\u4E0A\u52A0\u901F\u3002', cefr: 'B1' },
      { id: 'w007', word: 'accomplish', phonetic: '/əˈkʌmplɪʃ/', pos: 'v.', meaning: '\u5B8C\u6210', example: 'She accomplished her goal through hard work.', translation: '\u5979\u901A\u8FC7\u52AA\u529B\u5DE5\u4F5C\u5B8C\u6210\u4E86\u76EE\u6807\u3002', cefr: 'B1' },
      { id: 'w008', word: 'accurate', phonetic: '/ˈækjərət/', pos: 'adj.', meaning: '\u51C6\u786E\u7684', example: 'Please provide accurate information.', translation: '\u8BF7\u63D0\u4F9B\u51C6\u786E\u7684\u4FE1\u606F\u3002', cefr: 'A2' },
      { id: 'w009', word: 'achieve', phonetic: '/əˈtʃiːv/', pos: 'v.', meaning: '\u53D6\u5F97', example: 'You can achieve anything with determination.', translation: '\u51ED\u51B3\u5FC3\u4F60\u80FD\u53D6\u5F97\u4EFB\u4F55\u4E1C\u897F\u3002', cefr: 'A1' },
      { id: 'w010', word: 'acknowledge', phonetic: '/əkˈnɒlɪdʒ/', pos: 'v.', meaning: '\u627F\u8BA4', example: 'He acknowledged his mistake immediately.', translation: '\u4ED6\u7ACB\u5373\u627F\u8BA4\u4E86\u81EA\u5DF1\u7684\u9519\u8BEF\u3002', cefr: 'B1' },
      { id: 'w011', word: 'acquire', phonetic: '/əˈkwaɪə(r)/', pos: 'v.', meaning: '\u83B7\u5F97', example: 'It takes years to acquire a new language.', translation: '\u5B66\u4F1A\u4E00\u95E8\u65B0\u8BED\u8A00\u9700\u8981\u591A\u5E74\u3002', cefr: 'B1' },
      { id: 'w012', word: 'adapt', phonetic: '/əˈdæpt/', pos: 'v.', meaning: '\u9002\u5E94', example: 'Animals must adapt to survive in changing environments.', translation: '\u52A8\u7269\u5FC5\u987B\u9002\u5E94\u73AF\u5883\u624D\u80FD\u751F\u5B58\u3002', cefr: 'B1' },
      { id: 'w013', word: 'adequate', phonetic: '/ˈædɪkwət/', pos: 'adj.', meaning: '\u5145\u5206\u7684', example: 'Is your income adequate for your needs?', translation: '\u4F60\u7684\u6536\u5165\u8DB3\u591F\u6EE1\u8DB3\u9700\u6C42\u5417\uff1F', cefr: 'B2' },
      { id: 'w014', word: 'adjust', phonetic: '/əˈdʒʌst/', pos: 'v.', meaning: '\u8C03\u6574', example: 'You need to adjust the mirror before driving.', translation: '\u5F00\u8F66\u524D\u4F60\u9700\u8981\u8C03\u6574\u540E\u89C6\u955C\u3002', cefr: 'A2' },
      { id: 'w015', word: 'admire', phonetic: '/ədˈmaɪə(r)/', pos: 'v.', meaning: '\u94C6\u8D4F', example: 'I admire her dedication to her work.', translation: '\u6211\u94C6\u8D4F\u5979\u5BF9\u5DE5\u4F5C\u7684\u4ED3\u72AE\u7CBE\u795E\u3002', cefr: 'A2' },
      { id: 'w016', word: 'adventure', phonetic: '/ədˈventʃə(r)/', pos: 'n.', meaning: '\u5192\u9669', example: 'They went on an adventure in the mountains.', translation: '\u4ED6\u4EEC\u53BB\u5C71\u91CC\u5192\u9669\u4E86\u3002', cefr: 'A1' },
      { id: 'w017', word: 'advocate', phonetic: '/ˈædvəkeɪt/', pos: 'v.', meaning: '\u63D0\u502C', example: 'Doctors advocate regular exercise for health.', translation: '\u533B\u751F\u4EEC\u63D0\u502C\u89C4\u5F8B\u8FD0\u52A8\u4EE5\u4FDD\u6301\u5065\u5EB7\u3002', cefr: 'C1' },
      { id: 'w018', word: 'affect', phonetic: '/əˈfekt/', pos: 'v.', meaning: '\u5F71\u54CD', example: 'The weather affected our travel plans.', translation: '\u5929\u6C14\u5F71\u54CD\u4E86\u6211\u4EEC\u7684\u65C5\u884C\u8BA1\u5212\u3002', cefr: 'A2' },
      { id: 'w019', word: 'afford', phonetic: '/əˈfɔːd/', pos: 'v.', meaning: '\u4E70\u5F97\u8D77', example: 'Can you afford this expensive car?', translation: '\u4F60\u4E70\u5F97\u8D77\u8FD9\u8F86\u6602\u8D35\u7684\u8F66\u5417\uff1F', cefr: 'A1' },
      { id: 'w020', word: 'aggressive', phonetic: '/əˈɡresɪv/', pos: 'adj.', meaning: '\u597D\u6597\u7684', example: 'His aggressive approach surprised everyone.', translation: '\u4ED6\u597D\u6597\u7684\u505A\u6CD5\u8BA9\u6BCF\u4EBA\u611F\u5230\u60CA\u8BB6\u3002', cefr: 'B2' }
    ];

    // Extend sample data by duplicating with variations
    var result = [];
    for (var i = 0; i < count; i++) {
      result.push(sampleData[i % sampleData.length]);
    }

    return result;
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {

    /**
     * Initialize the vocabulary core engine.
     */
    init: function () {
      loadProgress();
      loadFavorites();
      _isInitialized = true;
      return this;
    },

    // =======================================================================
    // Word Bank Management
    // =======================================================================

    /**
     * Load a word bank for a specific CEFR level.
     * Tries API first, falls back to cached/local data.
     *
     * @param {string} [level] - CEFR level (A1-A2-B1-B2-C1-C2), or null for all
     * @param {Object} [options={}]
     * @returns {Promise<Array>} Loaded word list
     */
    loadWordBank: function (level, options) {
      var self = this;
      options = options || {};

      return new Promise(function (resolve) {
        // Try loading from cache first
        try {
          var cacheKey = STORAGE_PREFIX + 'bank_' + (level || 'all');
          var cached = null;

          if (typeof Storage !== 'undefined') {
            cached = Storage.get(cacheKey);
          }

          if (cached && cached.data && cached.timestamp) {
            var age = Date.now() - cached.timestamp;
            if (age < WORD_BANK_CACHE_TTL) {
              _wordBank = cached.data;
              _wordBankLevel = level;
              _wordBankLoadedAt = cached.timestamp;
              console.log('[VocabCore] Loaded word bank from cache:', _wordBank.length, 'words');
              resolve(_wordBank);
              return;
            }
          }
        } catch (e) {}

        // Try API
        var apiBase = getApiBase();
        var url = apiBase + Constants.API.VOCAB_LIST;
        if (level) url += '?level=' + level;

        fetch(url, {
          headers: { 'Accept': 'application/json' }
        }).then(function (response) {
          if (response.ok) {
            return response.json();
          }
          throw new Error('API failed');
        }).then(function (result) {
          var data = result.data || result;
          _wordBank = Array.isArray(data) ? data : [];
          _wordBankLevel = level;
          _wordBankLoadedAt = Date.now();

          // Cache it
          try {
            if (typeof Storage !== 'undefined') {
              Storage.set(cacheKey, {
                data: _wordBank,
                timestamp: Date.now(),
                level: level
              }, WORD_BANK_CACHE_TTL);
            }
          } catch (e) {}

          emit('wordBankLoaded', { count: _wordBank.length, level: level });
          resolve(_wordBank);

        }).catch(function () {
          // Fallback to sample data
          console.log('[VocabCore] Using offline sample word bank');
          _wordBank = getSampleWords(options.count || 100);
          _wordBankLevel = level || 'mixed';
          _wordBankLoadedAt = Date.now();

          resolve(_wordBank);
        });
      });
    },

    /**
     * Get currently loaded word bank.
     * @returns {Array}
     */
    getWordBank: function () {
      return _wordBank.slice();
    },

    /**
     * Get a specific word by ID.
     * @param {string} wordId
     * @returns {Object|null}
     */
    getWord: function (wordId) {
      for (var i = 0; i < _wordBank.length; i++) {
        if (_wordBank[i].id === wordId) return _wordBank[i];
      }
      return null;
    },

    /**
     * Search words in the current word bank.
     * @param {string} query
     * @returns {Array}
     */
    searchWords: function (query) {
      if (!query || !_wordBank.length) return [];

      query = query.toLowerCase().trim();
      var results = [];

      for (var i = 0; i < _wordBank.length; i++) {
        var w = _wordBank[i];

        if (w.word.toLowerCase().indexOf(query) !== -1 ||
            w.meaning.indexOf(query) !== -1 ||
            (w.translation && w.translation.indexOf(query) !== -1)) {
          results.push(w);
        }
      }

      return results;
    },

    /**
     * Filter words by criteria.
     * @param {Object} criteria
     * @returns {Array}
     */
    filterWords: function (criteria) {
      criteria = criteria || {};

      return _wordBank.filter(function (w) {
        if (criteria.cefr && w.cefr !== criteria.cefr) return false;
        if (criteria.pos && w.pos !== criteria.pos) return false;
        if (criteria.mastery !== undefined) {
          var p = _progress[w.id];
          if (!p || p.mastery !== criteria.mastery) return false;
        }
        if (criteria.favorite && !_favorites.has(w.id)) return false;
        if (criteria.dueOnly) {
          var prog = _progress[w.id];
          if (!prog || prog.nextReviewTime > Date.now()) return false;
        }
        return true;
      });
    },

    // =======================================================================
    // Learning Queue Generation
    // =======================================================================

    /**
     * Generate a learning queue of words due for review.
     * Uses spaced repetition scheduling to prioritize words that are due.
     *
     * @param {number} [count=20] - Number of words in the queue
     * @param {Object} [options={}]
     * @returns {Array} Queue of word objects with progress info attached
     */
    generateQueue: function (count, options) {
      options = options || {};
      count = count || 20;

      var now = Date.now();
      var candidates = [];

      for (var i = 0; i < _wordBank.length; i++) {
        var w = _wordBank[i];
        var p = _progress[w.id];

        var item = Object.assign({}, w);

        if (p) {
          item.progress = Object.assign({}, p);
          item.isDue = p.nextReviewTime <= now;
          item.daysOverdue = Math.floor((now - p.nextReviewTime) / (24 * 60 * 60 * 1000));
        } else {
          item.progress = getOrCreateProgress(w.id);
          item.isDue = true;
          item.daysOverdue = 0;
        }

        candidates.push(item);
      }

      // Sort: overdue first, then by due time, then new words
      candidates.sort(function (a, b) {
        // New words (no attempts) go first
        var aNew = !a.progress || a.progress.totalAttempts === 0;
        var bNew = !b.progress || b.progress.totalAttempts === 0;
        if (aNew && !bNew) return -1;
        if (bNew && !aNew) return 1;

        // Overdue items prioritized
        if (a.isDue && !b.isDue) return -1;
        if (!a.isDue && b.isDue) return 1;

        // By next review time
        var aTime = a.progress ? a.progress.nextReviewTime : Infinity;
        var bTime = b.progress ? b.progress.nextReviewTime : Infinity;
        return aTime - bTime;
      });

      // Take top N
      var queue = candidates.slice(0, count);

      emit('queueGenerated', { count: queue.length, totalCandidates: candidates.length });
      return queue;
    },

    /**
     * Generate a new-words-only queue (for初次学习).
     * @param {number} [count=10]
     * @returns {Array}
     */
    generateNewQueue: function (count) {
      count = count || 10;

      var newWords = _wordBank.filter(function (w) {
        var p = _progress[w.id];
        return !p || p.totalAttempts === 0;
      });

      Helpers.shuffle(newWords);
      return newWords.slice(0, count).map(function (w) {
        var item = Object.assign({}, w);
        item.progress = getOrCreateProgress(w.id);
        return item;
      });
    },

    /**
     * Generate a review queue (words that have been seen before).
     * @param {number} [count=20]
     * @returns {Array}
     */
    generateReviewQueue: function (count) {
      count = count || 20;

      var reviewable = _wordBank.filter(function (w) {
        var p = _progress[w.id];
        return p && p.totalAttempts > 0 && p.nextReviewTime <= Date.now();
      });

      Helpers.shuffle(reviewable);
      return reviewable.slice(0, count).map(function (w) {
        var item = Object.assign({}, w);
        item.progress = Object.assign({}, _progress[w.id]);
        return item;
      });
    },

    // =======================================================================
    // Progress Tracking
    // =======================================================================

    /**
     * Record an attempt result for a word.
     *
     * @param {string} wordId
     * @param {boolean} correct - Whether the answer was correct
     * @param {Object} [details={}] - Additional details about the attempt
     * @returns {Object} Updated progress
     */
    recordAttempt: function (wordId, correct, details) {
      details = details || {};
      var progress = getOrCreateProgress(wordId);

      progress.totalAttempts++;

      if (correct) {
        progress.correctCount++;
        progress.lastCorrectAt = Date.now();
        if (!progress.firstLearnedAt) {
          progress.firstLearnedAt = Date.now();
        }

        // Calculate SM-2 quality (3=good, 4=easy, 5=perfect)
        var quality = details.quality || (progress.streak > 2 ? 4 : 3);
        calculateNextReview(progress, quality);
      } else {
        progress.incorrectCount++;
        _mistakes[wordId] = (_mistakes[wordId] || 0) + 1;
        calculateNextReview(progress, 0); // Quality 0 = complete failure
      }

      progress.lastReviewTime = Date.now();
      progress.mastery = calculateMastery(progress);

      saveProgress();

      emit('progressChanged', {
        wordId: wordId,
        correct: correct,
        progress: Object.assign({}, progress),
        details: details
      });

      if (correct && typeof AppState !== 'undefined') {
        var xpGain = typeof AppConfig !== 'undefined' ? AppConfig.XP_PER_WORD : 5;
        var currentXp = AppState.get('xp', 0);
        AppState.set('xp', currentXp + xpGain);
      }

      return Object.assign({}, progress);
    },

    /**
     * Get progress data for a specific word.
     * @param {string} wordId
     * @returns {Object|null}
     */
    getProgress: function (wordId) {
      var p = _progress[wordId];
      return p ? Object.assign({}, p) : null;
    },

    /**
     * Get all progress data.
     * @returns {Object}
     */
    getAllProgress: function () {
      var copy = {};
      var keys = Object.keys(_progress);
      for (var i = 0; i < keys.length; i++) {
        copy[keys[i]] = Object.assign({}, _progress[keys[i]]);
      }
      return copy;
    },

    /**
     * Get overall vocabulary learning statistics.
     * @returns {Object}
     */
    getStats: function () {
      var totalWords = _wordBank.length;
      var learnedCount = 0;
      var reviewingCount = 0;
      var masteredCount = 0;
      var totalCorrect = 0;
      var totalIncorrect = 0;
      var totalAttempts = 0;

      var keys = Object.keys(_progress);
      for (var i = 0; i < keys.length; i++) {
        var p = _progress[keys[i]];
        totalCorrect += p.correctCount || 0;
        totalIncorrect += p.incorrectCount || 0;
        totalAttempts += p.totalAttempts || 0;

        switch (p.mastery) {
          case MASTERY_LEVELS.NEW:
          case MASTERY_LEVELS.LEARNING:
            learnedCount++;
            break;
          case MASTERY_LEVELS.FAMILIAR:
          case MASTERY_LEVELS.KNOWN:
            reviewingCount++;
            break;
          case MASTERY_LEVELS.MASTERED:
          case MASTERY_LEVELS.EXPERT:
            masteredCount++;
            break;
        }
      }

      return {
        totalWordsInBank: totalWords,
        wordsWithProgress: keys.length,
        newOrLearning: learnedCount,
        reviewing: reviewingCount,
        mastered: masteredCount,
        totalCorrect: totalCorrect,
        totalIncorrect: totalIncorrect,
        totalAttempts: totalAttempts,
        overallAccuracy: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0,
        favoritesCount: _favorites.size
      };
    },

    // =======================================================================
    // Favorites Management
    // =======================================================================

    /**
     * Toggle favorite status of a word.
     * @param {string} wordId
     * @returns {boolean} New favorite status
     */
    toggleFavorite: function (wordId) {
      if (_favorites.has(wordId)) {
        _favorites.delete(wordId);
      } else {
        _favorites.add(wordId);
      }
      saveFavorites();

      emit('favoriteToggled', { wordId: wordId, isFavorite: _favorites.has(wordId) });
      return _favorites.has(wordId);
    },

    /**
     * Check if a word is favorited.
     * @param {string} wordId
     * @returns {boolean}
     */
    isFavorite: function (wordId) {
      return _favorites.has(wordId);
    },

    /**
     * Get all favorited word IDs.
     * @returns {Array<string>}
     */
    getFavorites: function () {
      return Array.from(_favorites);
    },

    // =======================================================================
    // Session Management
    // =======================================================================

    /**
     * Start a new learning session.
     * @param {string} type - Session type ('learn', 'review', 'test')
     * @returns {Object} Session info
     */
    startSession: function (type) {
      _currentSession = {
        id: Helpers.generateId('session'),
        type: type || 'learn',
        startTime: Date.now(),
        wordsSeen: [],
        results: [],
        correctCount: 0,
        incorrectCount: 0,
        skippedCount: 0
      };

      emit('sessionStarted', { session: _currentSession });
      return Object.assign({}, _currentSession);
    },

    /**
     * End the current session and record results.
     * @returns {Object} Final session summary
     */
    endSession: function () {
      if (!_currentSession) return null;

      _currentSession.endTime = Date.now();
      _currentSession.duration = _currentSession.endTime - _currentSession.startTime;
      _currentSession.accuracy = _currentSession.results.length > 0
        ? Math.round((_currentSession.correctCount / _currentSession.results.length) * 100)
        : 0;

      var summary = Object.assign({}, _currentSession);
      _currentSession = null;

      emit('sessionEnded', { session: summary });

      if (typeof AnalyticsService !== 'undefined') {
        AnalyticsService.trackVocab('exerciseCompleted', {
          type: summary.type,
          duration: summary.duration,
          correct: summary.correctCount,
          incorrect: summary.incorrectCount,
          total: summary.results.length
        });
      }

      return summary;
    },

    /**
     * Get current active session.
     * @returns {Object|null}
     */
    getCurrentSession: function () {
      return _currentSession ? Object.assign({}, _currentSession) : null;
    },

    /**
     * Record a result within the current session.
     * @param {string} wordId
     * @param {boolean} correct
     * @param {string} [answer] - User's answer
     */
    recordSessionResult: function (wordId, correct, answer) {
      if (!_currentSession) return;

      _currentSession.wordsSeen.push(wordId);
      _currentSession.results.push({
        wordId: wordId,
        correct: correct,
        answer: answer || '',
        timestamp: Date.now()
      });

      if (correct) {
        _currentSession.correctCount++;
      } else {
        _currentSession.incorrectCount++;
      }

      this.recordAttempt(wordId, correct, { sessionId: _currentSession.id });
    },

    // =======================================================================
    // Event Listeners
    // =======================================================================

    on: function (eventType, callback) {
      if (typeof callback !== 'function') throw new Error('Callback required');
      if (!_listeners[eventType]) _listeners[eventType] = [];
      _listeners[eventType].push(callback);

      var self = this;
      return function () { self.off(eventType, callback); };
    },

    off: function (eventType, callback) {
      if (_listeners[eventType]) {
        var idx = _listeners[eventType].indexOf(callback);
        if (idx !== -1) _listeners[eventType].splice(idx, 1);
      }
    },

    // =======================================================================
    // Exports & Utilities
    // =======================================================================

    MASTERY_LEVELS: MASTERY_LEVELS,
    MASTERY_LABELS: MASTERY_LABELS,
    MASTERY_LABELS_EN: MASTERY_LABELS_EN,

    getMasteryLabel: function (level) {
      var locale = (typeof I18n !== 'undefined' && I18n.getLocale()) === 'en' ? 'EN' : '';
      return locale ? MASTERY_LABELS_EN[level] : MASTERY_LABELS[level];
    },

    exportProgress: function () {
      return JSON.stringify({
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        progress: _progress,
        favorites: Array.from(_favorites),
        mistakes: _mistakes
      }, null, 2);
    },

    resetAllProgress: function () {
      _progress = {};
      _favorites = new Set();
      _mistakes = {};
      saveProgress();
      saveFavorites();
      emit('progressReset', {});
    }
  };
})();
