/**
 * AppConfig - Global Configuration Constants
 *
 * Central configuration object for the English Learning application.
 * All modules reference this single source of truth for constants,
 * thresholds, and default values.
 *
 * @version 1.0.0
 */

var AppConfig = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // API & Network Configuration
  // ---------------------------------------------------------------------------

  var API_BASE = (function () {
    var origin = window.location.origin || '';
    return origin + '/api';
  })();

  var CACHE_TTL = 300000; // 5 minutes in milliseconds

  var MAX_UPLOAD_SIZE = 5 * 1024 * 1024; // 5 MB

  var PAGINATION = {
    defaultLimit: 20,
    maxLimit: 100,
    pageParam: 'page',
    limitParam: 'limit'
  };

  // ---------------------------------------------------------------------------
  // Default User Preferences
  // ---------------------------------------------------------------------------

  var DEFAULT_THEME = 'light';
  var DEFAULT_LANGUAGE = 'zh';
  var DEFAULT_DAILY_GOAL = 20;
  var DEFAULT_SPEECH_RATE = 1;
  var DEFAULT_SPEECH_ACCENT = 'en-US';

  // ---------------------------------------------------------------------------
  // XP / Gamification System
  // ---------------------------------------------------------------------------

  var XP_PER_CORRECT = 10;   // XP awarded for a correct answer in exercises
  var XP_PER_WORD = 5;       // XP awarded for learning a new word
  var XP_PER_GAME = 15;      // XP awarded for completing a game round
  var XP_PER_TEST = 30;      // XP awarded for completing a test/quiz

  /**
   * Level progression table.
   * Each entry defines the cumulative XP required to reach that level.
   * The formula used is roughly: xpRequired = floor(100 * level^1.5)
   * with some manual tuning for early levels to feel rewarding.
   */
  var LEVELS = [
    { level: 1,  xpRequired: 0,     title: '\u521D\u5B66\u8005',       titleEn: 'Beginner' },
    { level: 2,  xpRequired: 100,   title: '\u5165\u95E8',           titleEn: 'Novice' },
    { level: 3,  xpRequired: 250,   title: '\u57FA\u7840',           titleEn: 'Elementary' },
    { level: 4,  xpRequired: 450,   title: '\u8FDB\u9636',           titleEn: 'Intermediate' },
    { level: 5,  xpRequired: 700,   title: '\u4E2D\u7EA7',           titleEn: 'Lower-Intermediate' },
    { level: 6,  xpRequired: 1000,  title: '\u4E2D\u9AD8\u7EA7',     titleEn: 'Intermediate' },
    { level: 7,  xpRequired: 1400,  title: '\u4E0A\u7EA7',           titleEn: 'Upper-Intermediate' },
    { level: 8,  xpRequired: 1850,  title: '\u9AD8\u7EA7',           titleEn: 'Advanced' },
    { level: 9,  xpRequired: 2400,  title: '\u6D41\u5229',           titleEn: 'Fluent' },
    { level: 10, xpRequired: 3000,  title: '\u719F\u7EC3',           titleEn: 'Proficient' },
    { level: 11, xpRequired: 3800,  title: '\u4E13\u5BB6 I',         titleEn: 'Expert I' },
    { level: 12, xpRequired: 4700,  title: '\u4E13\u5BB6 II',        titleEn: 'Expert II' },
    { level: 13, xpRequired: 5700,  title: '\u4E13\u5BB6 III',       titleEn: 'Expert III' },
    { level: 14, xpRequired: 6800,  title: '\u5927\u5E08 I',         titleEn: 'Master I' },
    { level: 15, xpRequired: 8000,  title: '\u5927\u5E08 II',        titleEn: 'Master II' },
    { level: 16, xpRequired: 9400,  title: '\u5927\u5E08 III',       titleEn: 'Master III' },
    { level: 17, xpRequired: 11000, title: '\u535A\u58EB I',         titleEn: 'Doctor I' },
    { level: 18, xpRequired: 12800, title: '\u535A\u58EB II',        titleEn: 'Doctor II' },
    { level: 19, xpRequired: 14800, title: '\u535A\u58EB III',       titleEn: 'Doctor III' },
    { level: 20, xpRequired: 17000, title: '\u5B66\u8005 I',         titleEn: 'Scholar I' },
    { level: 21, xpRequired: 19500, title: '\u5B66\u8005 II',        titleEn: 'Scholar II' },
    { level: 22, xpRequired: 22200, title: '\u5B66\u8005 III',       titleEn: 'Scholar III' },
    { level: 23, xpRequired: 25200, title: '\u6559\u6388 I',         titleEn: 'Professor I' },
    { level: 24, xpRequired: 28500, title: '\u6559\u6388 II',        titleEn: 'Professor II' },
    { level: 25, xpRequired: 32000, title: '\u6559\u6388 III',       titleEn: 'Professor III' },
    { level: 26, xpRequired: 36000, title: '\u5B66\u80085 I',        titleEn: 'Academic I' },
    { level: 27, xpRequired: 40500, title: '\u5B66\u80085 II',       titleEn: 'Academic II' },
    { level: 28, xpRequired: 45500, title: '\u5B66\u80085 III',      titleEn: 'Academic III' },
    { level: 29, xpRequired: 51000, title: '\u7814\u7A76\u5458 I',   titleEn: 'Researcher I' },
    { level: 30, xpRequired: 57000, title: '\u7814\u7A76\u5458 II',   titleEn: 'Researcher II' },
    { level: 31, xpRequired: 63600, title: '\u7814\u7A76\u5458 III',  titleEn: 'Researcher III' },
    { level: 32, xpRequired: 70800, title: '\u6743\u5A01 I',         titleEn: 'Authority I' },
    { level: 33, xpRequired: 78600, title: '\u6743\u5A01 II',        titleEn: 'Authority II' },
    { level: 34, xpRequired: 87000, title: '\u6743\u5A01 III',       titleEn: 'Authority III' },
    { level: 35, xpRequired: 96000, title: '\u5927\u5E08 I',         titleEn: 'Grandmaster I' },
    { level: 36, xpRequired: 105600,title: '\u5927\u5E08 II',        titleEn: 'Grandmaster II' },
    { level: 37, xpRequired: 115800,title: '\u5927\u5E08 III',       titleEn: 'Grandmaster III' },
    { level: 38, xpRequired: 126600,title: '\u4F20\u5947 I',         titleEn: 'Legendary I' },
    { level: 39, xpRequired: 138000,title: '\u4F20\u5947 II',        titleEn: 'Legendary II' },
    { level: 40, xpRequired: 150000,title: '\u4F20\u5947 III',       titleEn: 'Legendary III' },
    { level: 41, xpRequired: 163500,title: '\u81F4\u5C0A I',         titleEn: 'Revered I' },
    { level: 42, xpRequired: 177800,title: '\u81F4\u5C0A II',        titleEn: 'Revered II' },
    { level: 43, xpRequired: 192900,title: '\u81F4\u5C0A III',       titleEn: 'Revered III' },
    { level: 44, xpRequired: 208800,title: '\u795E\u8BC5 I',         titleEn: 'Exalted I' },
    { level: 45, xpRequired: 225500,title: '\u795E\u8BC5 II',        titleEn: 'Exalted II' },
    { level: 46, xpRequired: 243000,title: '\u795E\u8BC5 III',       titleEn: 'Exalted III' },
    { level: 47, xpRequired: 261300,title: '\u8D85\u8D8A I',         titleEn: 'Transcendent I' },
    { level: 48, xpRequired: 280400,title: '\u8D85\u8D8A II',        titleEn: 'Transcendent II' },
    { level: 49, xpRequired: 300300,title: '\u8D85\u8D8A III',       titleEn: 'Transcendent III' },
    { level: 50, xpRequired: 321000,title: '\u5DE8\u661F',           titleEn: 'Titan' }
  ];

  // ---------------------------------------------------------------------------
  // CEFR Levels
  // ---------------------------------------------------------------------------

  var CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  /**
   * Map CEFR levels to approximate level ranges for internal use.
   */
  var CEFR_TO_LEVEL_MAP = {
    'A1': { minLevel: 1,  maxLevel: 5,  description: '\u5165\u95E8 / Beginner' },
    'A2': { minLevel: 6,  maxLevel: 10, description: '\u57FA\u7840 / Elementary' },
    'B1': { minLevel: 11, maxLevel: 18, description: '\u8FDB\u9636 / Intermediate' },
    'B2': { minLevel: 19, maxLevel: 28, description: '\u4E0A\u7EA7 / Upper-Intermediate' },
    'C1': { minLevel: 29, maxLevel: 38, description: '\u9AD8\u7EA7 / Advanced' },
    'C2': { minLevel: 39, maxLevel: 50, description: '\u7CBE\u901A / Proficiency' }
  };

  // ---------------------------------------------------------------------------
  // Game Types
  // ---------------------------------------------------------------------------

  var GAME_TYPES = ['match', 'scramble', 'speed', 'hangman', 'crossword', 'memory', 'quiz_battle'];

  var GAME_TYPE_NAMES = {
    match:       { zh: '\u8BCD\u6C47\u914D\u5BF9', en: 'Word Match' },
    scramble:    { zh: '\u5B57\u6BCD\u6253\u4E71', en: 'Letter Scramble' },
    speed:       { zh: '\u901F\u5EA6\u6311\u6218', en: 'Speed Challenge' },
    hangman:     { zh: '\u7EDC\u5211\u6E38\u620F', en: 'Hangman' },
    crossword:   { zh: '\u586B\u5B57\u6E38\u620F', en: 'Crossword Puzzle' },
    memory:      { zh: '\u8BB0\u5FC6\u5361\u7247', en: 'Memory Cards' },
    quiz_battle: { zh: '\u7B54\u9898\u5927\u4F1C', en: 'Quiz Battle' }
  };

  // ---------------------------------------------------------------------------
  // Achievement Categories
  // ---------------------------------------------------------------------------

  var ACHIEVEMENT_CATEGORIES = ['learning', 'social', 'streak', 'game', 'special'];

  var ACHIEVEMENT_CATEGORY_NAMES = {
    learning: { zh: '\u5B66\u4E60', en: 'Learning' },
    social:   { zh: '\u793E\u4EA4', en: 'Social' },
    streak:   { zh: '\u8FDE\u7EED', en: 'Streak' },
    game:     { zh: '\u6E38\u620F', en: 'Games' },
    special:  { zh: '\u7279\u6B8A', en: 'Special' }
  };

  // ---------------------------------------------------------------------------
  // Speech / TTS Configuration
  // ---------------------------------------------------------------------------

  var SUPPORTED_ACCENTS = [
    { code: 'en-US', name: '\u7F8E\u5F0F\u82F1\u8BED', nameEn: 'American English' },
    { code: 'en-GB', name: '\u82F1\u5F0F\u82F1\u8BED', nameEn: 'British English' },
    { code: 'en-AU', name: '\u6FB3\u5F0F\u82F1\u8BED', nameEn: 'Australian English' }
  ];

  var SPEECH_RATE_MIN = 0.5;
  var SPEECH_RATE_MAX = 2.0;
  var SPEECH_RATE_STEP = 0.1;

  // ---------------------------------------------------------------------------
  // Theme Configuration
  // ---------------------------------------------------------------------------

  var THEMES = ['light', 'dark', 'blue', 'green', 'high-contrast'];

  // ---------------------------------------------------------------------------
  // Exercise Types
  // ---------------------------------------------------------------------------

  var EXERCISE_TYPES = [
    'multiple_choice',
    'fill_blank',
    'listening',
    'speaking',
    'reading_comp',
    'translation',
    'sentence_order',
    'matching'
  ];

  var EXERCISE_DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'];

  // ---------------------------------------------------------------------------
  // Notification Settings
  // ---------------------------------------------------------------------------

  var NOTIFICATION_TYPES = ['info', 'success', 'warning', 'error'];
  var NOTIFICATION_DURATION = 4000; // ms
  var NOTIFICATION_POSITION = 'top-right';

  // ---------------------------------------------------------------------------
  // Streak Configuration
  // ---------------------------------------------------------------------------

  var STREAK_RESET_HOUR = 4; // Streak resets at 4 AM local time
  var STREAK_BONUS_MULTIPLIER = 1.5; // XP multiplier for streak days >= 7

  // ---------------------------------------------------------------------------
  // Leaderboard Configuration
  // ---------------------------------------------------------------------------

  var LEADERBOARD_REFRESH_INTERVAL = 60000; // 1 minute
  var LEADERBOARD_PAGE_SIZE = 50;

  // ---------------------------------------------------------------------------
  // Animation Durations (ms)
  // ---------------------------------------------------------------------------

  var ANIMATION = {
    fast:    150,
    normal:  300,
    slow:    500,
    pageTransition: 250,
    fadeIn:  200,
    fadeOut: 200,
    slideIn: 300,
    slideOut: 250
  };

  // ---------------------------------------------------------------------------
  // Breakpoints for responsive design
  // ---------------------------------------------------------------------------

  var BREAKPOINTS = {
    xs:  0,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    xxl: 1400
  };

  // ---------------------------------------------------------------------------
  // Keyboard Shortcuts
  // ---------------------------------------------------------------------------

  var KEYBOARD_SHORTCUTS = {
    SEARCH:          { key: '/',            ctrl: false, description: '\u641C\u7D22' },
    NAVIGATE_HOME:   { key: 'h',            alt: true,  description: '\u9996\u9875' },
    NAVIGATE_BACK:   { key: 'Escape',       ctrl: false, description: '\u8FD4\u56DE' },
    TOGGLE_DARK_MODE:{ key: 'd',            alt: true,  description: '\u5207\u6362\u6DF1\u8272\u6A21\u5F0F' },
    PLAY_AUDIO:      { key: ' ',            ctrl: true, description: '\u64AD\u653E\u97F3\u9891' },
    SUBMIT_ANSWER:   { key: 'Enter',        ctrl: false, description: '\u63D0\u4EA4\u7B54\u6848' },
    SKIP_QUESTION:   { key: 's',            alt: true,  description: '\u8DF3\u8FC7\u9898\u76EE' }
  };

  // ---------------------------------------------------------------------------
  // Feature Flags
  // ---------------------------------------------------------------------------

  var FEATURES = {
    speechRecognition: true,
    textToSpeech:      true,
    offlineMode:        true,
    socialFeatures:     true,
    leaderboards:       true,
    achievements:       true,
    dailyGoals:         true,
    streaks:            true,
    darkMode:           true,
    customThemes:       true,
    exportImport:       true
  };

  // ---------------------------------------------------------------------------
  // Utility Methods
  // ---------------------------------------------------------------------------

  /**
   * Look up the level object for a given XP amount.
   * Returns the highest level whose xpRequirement is <= givenXP.
   * @param {number} xp - Current total XP
   * @returns {Object} Level info object
   */
  function getLevelForXP(xp) {
    xp = Number(xp) || 0;
    var currentLevel = LEVELS[0];
    for (var i = 0; i < LEVELS.length; i++) {
      if (xp >= LEVELS[i].xpRequired) {
        currentLevel = LEVELS[i];
      } else {
        break;
      }
    }
    // Return a copy so callers cannot mutate the original
    return {
      level: currentLevel.level,
      xpRequired: currentLevel.xpRequired,
      title: currentLevel.title,
      titleEn: currentLevel.titleEn
    };
  }

  /**
   * Calculate XP needed to reach the next level from current XP.
   * @param {number} currentXp - Current total XP
   * @returns {Object} { currentLevel, nextLevel, xpToNext, progressPercent }
   */
  function getProgressToNextLevel(currentXp) {
    currentXp = Number(currentXp) || 0;
    var currentLvl = getLevelForXP(currentXp);
    var nextLvl = null;

    if (currentLvl.level < LEVELS.length) {
      nextLvl = LEVELS[currentLvl.level]; // levels are 1-indexed in array
    }

    if (!nextLvl) {
      return {
        currentLevel: currentLvl,
        nextLevel: null,
        xpToNext: 0,
        progressPercent: 100
      };
    }

    var xpAtCurrent = currentLvl.xpRequired;
    var xpForNext = nextLvl.xpRequired;
    var xpEarnedThisLevel = currentXp - xpAtCurrent;
    var xpNeededThisLevel = xpForNext - xpAtCurrent;
    var percent = Math.min(100, Math.max(0, (xpEarnedThisLevel / xpNeededThisLevel) * 100));

    return {
      currentLevel: currentLvl,
      nextLevel: {
        level: nextLvl.level,
        xpRequired: nextLvl.xpRequired,
        title: nextLvl.title,
        titleEn: nextLvl.titleEn
      },
      xpToNext: Math.ceil(xpNeededThisLevel - xpEarnedThisLevel),
      progressPercent: Math.round(percent)
    };
  }

  /**
   * Get the CEFR band that corresponds to an internal level number.
   * @param {number} level - Internal level (1-50)
   * @returns {string|null} CEFR level string or null
   */
  function getCEFRForLevel(level) {
    level = Number(level) || 1;
    var bands = Object.keys(CEFR_TO_LEVEL_MAP);
    for (var i = 0; i < bands.length; i++) {
      var band = CEFR_TO_LEVEL_MAP[bands[i]];
      if (level >= band.minLevel && level <= band.maxLevel) {
        return bands[i];
      }
    }
    return null;
  }

  /**
   * Check whether a feature flag is enabled.
   * @param {string} featureName - Name of the feature
   * @returns {boolean}
   */
  function isFeatureEnabled(featureName) {
    return !!FEATURES[featureName];
  }

  /**
   * Validate that a value falls within min/max bounds.
   * @param {*} value - Value to clamp
   * @param {number} min - Minimum allowed value
   * @param {number} max - Maximum allowed value
   * @returns {number}
   */
  function clamp(value, min, max) {
    value = Number(value);
    if (isNaN(value)) return min;
    return Math.min(max, Math.max(min, value));
  }

  /**
   * Format file size in human-readable form.
   * @param {number} bytes - Size in bytes
   * @returns {string}
   */
  function formatFileSize(bytes) {
    bytes = Number(bytes) || 0;
    if (bytes === 0) return '0 B';
    var units = ['B', 'KB', 'MB', 'GB'];
    var i = Math.floor(Math.log(bytes) / Math.log(1024));
    var size = (bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0);
    return size + ' ' + units[i];
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {
    // API & Network
    API_BASE: API_BASE,
    CACHE_TTL: CACHE_TTL,
    MAX_UPLOAD_SIZE: MAX_UPLOAD_SIZE,
    PAGINATION: PAGINATION,

    // Defaults
    DEFAULT_THEME: DEFAULT_THEME,
    DEFAULT_LANGUAGE: DEFAULT_LANGUAGE,
    DEFAULT_DAILY_GOAL: DEFAULT_DAILY_GOAL,
    DEFAULT_SPEECH_RATE: DEFAULT_SPEECH_RATE,
    DEFAULT_SPEECH_ACCENT: DEFAULT_SPEECH_ACCENT,

    // XP System
    XP_PER_CORRECT: XP_PER_CORRECT,
    XP_PER_WORD: XP_PER_WORD,
    XP_PER_GAME: XP_PER_GAME,
    XP_PER_TEST: XP_PER_TEST,
    LEVELS: LEVELS,

    // CEFR
    CEFR_LEVELS: CEFR_LEVELS,
    CEFR_TO_LEVEL_MAP: CEFR_TO_LEVEL_MAP,

    // Games
    GAME_TYPES: GAME_TYPES,
    GAME_TYPE_NAMES: GAME_TYPE_NAMES,

    // Achievements
    ACHIEVEMENT_CATEGORIES: ACHIEVEMENT_CATEGORIES,
    ACHIEVEMENT_CATEGORY_NAMES: ACHIEVEMENT_CATEGORY_NAMES,

    // Speech
    SUPPORTED_ACCENTS: SUPPORTED_ACCENTS,
    SPEECH_RATE_MIN: SPEECH_RATE_MIN,
    SPEECH_RATE_MAX: SPEECH_RATE_MAX,
    SPEECH_RATE_STEP: SPEECH_RATE_STEP,

    // Themes
    THEMES: THEMES,

    // Exercises
    EXERCISE_TYPES: EXERCISE_TYPES,
    EXERCISE_DIFFICULTIES: EXERCISE_DIFFICULTIES,

    // Notifications
    NOTIFICATION_TYPES: NOTIFICATION_TYPES,
    NOTIFICATION_DURATION: NOTIFICATION_DURATION,
    NOTIFICATION_POSITION: NOTIFICATION_POSITION,

    // Streaks
    STREAK_RESET_HOUR: STREAK_RESET_HOUR,
    STREAK_BONUS_MULTIPLIER: STREAK_BONUS_MULTIPLIER,

    // Leaderboard
    LEADERBOARD_REFRESH_INTERVAL: LEADERBOARD_REFRESH_INTERVAL,
    LEADERBOARD_PAGE_SIZE: LEADERBOARD_PAGE_SIZE,

    // Animation
    ANIMATION: ANIMATION,

    // Responsive
    BREAKPOINTS: BREAKPOINTS,

    // Keyboard
    KEYBOARD_SHORTCUTS: KEYBOARD_SHORTCUTS,

    // Features
    FEATURES: FEATURES,

    // Utility methods
    getLevelForXP: getLevelForXP,
    getProgressToNextLevel: getProgressToNextLevel,
    getCEFRForLevel: getCEFRForLevel,
    isFeatureEnabled: isFeatureEnabled,
    clamp: clamp,
    formatFileSize: formatFileSize
  };
})();
