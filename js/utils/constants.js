/**
 * Constants - Frontend Application Constants
 *
 * Centralized constant definitions for the English Learning application.
 * Includes DOM element IDs, CSS class names, event names, storage keys,
 * API endpoints, and other shared constants used across modules.
 *
 * All values are frozen (immutable) to prevent accidental modification.
 *
 * Usage:
 *   var el = document.getElementById(Constants.DOM.APP_CONTAINER);
 *   Constants.EVENTS.THEME_CHANGED // 'theme:changed'
 *
 * @version 1.0.0
 */

var Constants = (function () {
  'use strict';

  // ==========================================================================
  // DOM Element IDs
  // ==========================================================================

  var DOM = Object.freeze({
    APP_ROOT: 'app',
    APP_CONTAINER: 'app-container',
    NAVBAR: 'navbar',
    SIDEBAR: 'sidebar',
    MAIN_CONTENT: 'main-content',
    PAGE_CONTENT: 'page-content',
    TOAST_CONTAINER: 'notification-container',
    MODAL_OVERLAY: 'modal-overlay',
    LOADING_SPINNER: 'loading-spinner',
    USER_MENU: 'user-menu',
    SEARCH_INPUT: 'global-search',
    THEME_TOGGLE: 'theme-toggle',
    LANGUAGE_TOGGLE: 'language-toggle',
    AUDIO_PLAYER: 'audio-player',
    PROGRESS_BAR: 'progress-bar',
    XP_DISPLAY: 'xp-display',
    LEVEL_DISPLAY: 'level-display',
    STREAK_DISPLAY: 'streak-display',
    AVATAR: 'user-avatar'
  });

  // ==========================================================================
  // CSS Class Names
  // ==========================================================================

  var CSS = Object.freeze({
    // State classes
    ACTIVE: 'active',
    DISABLED: 'disabled',
    HIDDEN: 'hidden',
    VISIBLE: 'visible',
    LOADING: 'loading',
    ERROR: 'error',
    SUCCESS: 'success',
    WARNING: 'warning',
    SELECTED: 'selected',
    FOCUSED: 'focused',

    // Animation classes
    FADE_IN: 'fade-in',
    FADE_OUT: 'fade-out',
    SLIDE_IN: 'slide-in',
    SLIDE_OUT: 'slide-out',
    BOUNCE: 'bounce',
    SHAKE: 'shake',
    PULSE: 'pulse',
    SPIN: 'spin',

    // Layout classes
    CONTAINER: 'container',
    FLEX: 'flex',
    GRID: 'grid',
    ROW: 'row',
    COL: 'col',
    CENTERED: 'centered',
    FULL_WIDTH: 'full-width',
    SCROLLABLE: 'scrollable',

    // Component classes
    CARD: 'card',
    CARD_BODY: 'card-body',
    CARD_HEADER: 'card-header',
    CARD_FOOTER: 'card-footer',
    BUTTON: 'btn',
    BUTTON_PRIMARY: 'btn-primary',
    BUTTON_SECONDARY: 'btn-secondary',
    BUTTON_DANGER: 'btn-danger',
    INPUT: 'input',
    FORM_GROUP: 'form-group',
    LABEL: 'label',
    BADGE: 'badge',
    TOOLTIP: 'tooltip',
    DROPDOWN: 'dropdown',
    MODAL: 'modal',
    TABS: 'tabs',
    TAB_ACTIVE: 'tab-active',
    PROGRESS: 'progress',
    PROGRESS_BAR: 'progress-bar',
    AVATAR: 'avatar',
    ICON: 'icon',

    // Theme classes
    THEME_LIGHT: 'theme-light',
    THEME_DARK: 'theme-dark',
    THEME_BLUE: 'theme-blue',
    THEME_GREEN: 'theme-green',
    THEME_HIGH_CONTRAST: 'theme-high-contrast'
  });

  // ==========================================================================
  // Event Names (used with EventBus)
  // ==========================================================================

  var EVENTS = Object.freeze({
    // User events
    USER_LOGIN: 'user:login',
    USER_LOGOUT: 'user:logout',
    USER_PROFILE_UPDATED: 'user:profile-updated',
    XP_CHANGED: 'xp:changed',
    LEVEL_UP: 'level:up',

    // Theme & UI
    THEME_CHANGED: 'theme:changed',
    DARK_MODE_TOGGLED: 'dark-mode:toggled',
    LANGUAGE_CHANGED: 'language:changed',
    WINDOW_RESIZED: 'window:resized',

    // Audio events
    AUDIO_PLAYING: 'audio:playing',
    AUDIO_STOPPED: 'audio:stopped',
    AUDIO_PAUSED: 'audio:paused',

    // Network events
    ONLINE_MODE: 'network:online',
    OFFLINE_MODE: 'network:offline',
    NETWORK_ERROR: 'network:error',
    DATA_SYNCED: 'data:synced',

    // WebSocket events
    WS_CONNECTED: 'ws:connected',
    WS_DISCONNECTED: 'ws:disconnected',
    WS_MESSAGE: 'ws:message',

    // Learning events
    WORD_LEARNED: 'word:learned',
    WORD_REVIEWED: 'word:reviewed',
    EXERCISE_COMPLETED: 'exercise:completed',
    EXERCISE_CORRECT: 'exercise:correct',
    EXERCISE_INCORRECT: 'exercise:incorrect',
    LESSON_STARTED: 'lesson:started',
    LESSON_COMPLETED: 'lesson:completed',
    TEST_STARTED: 'test:started',
    TEST_COMPLETED: 'test:completed',
    GAME_STARTED: 'game:started',
    GAME_ENDED: 'game:ended',
    ACHIEVEMENT_UNLOCKED: 'achievement:unlocked',
    DAILY_GOAL_MET: 'daily-goal:met',
    STREAK_UPDATED: 'streak:updated',

    // Navigation events
    ROUTE_CHANGED: 'route:changed',
    PAGE_LOADED: 'page:loaded',
    BACK_NAVIGATION: 'nav:back'
  });

  // ==========================================================================
  // Storage Keys
  // ==========================================================================

  var STORAGE_KEYS = Object.freeze({
    AUTH_TOKEN: 'auth_token',
    REFRESH_TOKEN: 'refresh_token',
    USER_DATA: 'user_data',
    THEME: 'theme',
    LANGUAGE: 'locale',
    SOUND_ENABLED: 'sound_enabled',
    VOLUME: 'volume_master',
    SPEECH_RATE: 'speech_rate',
    SPEECH_ACCENT: 'speech_accent',
    DAILY_GOAL: 'daily_goal',
    LAST_SYNC: 'last_sync_time',
    LEARNING_PREFERENCES: 'learning_prefs',
    WORD_FAVORITES: 'word_favorites',
    MISTAKE_LOG: 'mistake_log',
    CUSTOM_WORD_LISTS: 'custom_word_lists',
    READING_HISTORY: 'reading_history',
    WRITING_DRAFTS: 'writing_drafts',
    CACHE_VOCABULARY: 'cache_vocabulary',
    CACHE_GRAMMAR: 'cache_grammar',
    OFFLINE_QUEUE: 'offline_queue',
    SETTINGS: 'settings_all'
  });

  // ==========================================================================
  // API Endpoints
  // ==========================================================================

  var API = Object.freeze({
    // Auth
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH_TOKEN: '/auth/refresh',
    PASSWORD_RESET_REQUEST: '/auth/password/reset-request',
    PASSWORD_RESET: '/auth/password/reset',
    PASSWORD_CHANGE: '/auth/password/change',
    PROFILE: '/auth/profile',

    // Vocabulary
    VOCAB_LIST: '/vocabulary/list',
    VOCAB_DETAIL: '/vocabulary/:id',
    VOCAB_SEARCH: '/vocabulary/search',
    VOCAB_LEARN: '/vocabulary/learn',
    VOCAB_REVIEW: '/vocabulary/review',
    VOCAB_FAVORITE: '/vocabulary/:id/favorite',
    VOCAB_PROGRESS: '/vocabulary/progress',

    // Grammar
    GRAMMAR_RULES: '/grammar/rules',
    GRAMMAR_EXERCISE: '/grammar/exercise/:id',
    GRAMMAR_QUIZ: '/grammar/quiz',
    GRAMMAR_CHECK: '/grammar/check',

    // Reading
    READING_PASSAGES: '/reading/passages',
    READING_PASSAGE_DETAIL: '/reading/passage/:id',
    READING_QUESTIONS: '/reading/:id/questions',
    READING_SUBMIT_ANSWERS: '/reading/:id/submit',

    // Listening
    LISTENING_TRACKS: '/listening/tracks',
    LISTENING_DETAIL: '/listening/:id',
    LISTENING_SUBMIT: '/listening/:id/submit',

    // Speaking
    SPEAKING_RECORD: '/speaking/record',
    SPEAKING_PRONUNCIATION: '/speaking/pronunciation',
    SPEAKING_SCENARIOS: '/speaking/scenarios',

    // Writing
    WRITING_SUBMIT: '/writing/submit',
    WRITING_AI_CORRECT: '/writing/ai-correct',
    WRITING_TEMPLATES: '/writing/templates',
    WRITING_HISTORY: '/writing/history',

    // Games
    GAMES_LIST: '/games',
    GAMES_PLAY: '/games/:type/play',
    GAMES_SCORE: '/games/:type/score',
    GAMES_LEADERBOARD: '/games/leaderboard',

    // Tests
    TEST_LEVEL: '/tests/level',
    TEST_MOCK: '/tests/mock',
    TEST_CET4: '/tests/cet4',
    TEST_CET6: '/tests/cet6',
    TEST_IELTS: '/tests/ielts',
    TEST_TOEFL: '/tests/toefl',
    TEST_RESULTS: '/tests/results',

    // Daily
    DAILY_CHALLENGE: '/daily/challenge',
    DAILY_GOAL: '/daily/goal',
    DAILY_REPORT: '/daily/report',
    DAILY_STREAK: '/daily/streak',

    // User
    USER_STATS: '/user/stats',
    USER_ACHIEVEMENTS: '/user/achievements',
    USER_SETTINGS: '/user/settings',
    USER_SYNC: '/user/sync',

    // Sync
    SYNC_PUSH: '/sync/push',
    SYNC_PULL: '/sync/pull'
  });

  // ==========================================================================
  // Keyboard Shortcuts Map
  // ==========================================================================

  var KEYBOARD = Object.freeze({
    SEARCH: { key: '/', ctrl: false, alt: false },
    HOME: { key: 'h', ctrl: false, alt: true },
    BACK: { key: 'Escape', ctrl: false, alt: false },
    DARK_MODE: { key: 'd', ctrl: false, alt: true },
    PLAY_AUDIO: { key: ' ', ctrl: true, alt: false },
    SUBMIT: { key: 'Enter', ctrl: false, alt: false },
    SKIP: { key: 's', ctrl: false, alt: true },
    NEXT: { key: 'ArrowRight', ctrl: false, alt: false },
    PREV: { key: 'ArrowLeft', ctrl: false, alt: false },
    HELP: { key: '?', shift: true, ctrl: false }
  });

  // ==========================================================================
  // CEFR Level Definitions
  // ==========================================================================

  var CEFR = Object.freeze({
    A1: Object.freeze({ level: 'A1', name: '\u5165\u95E8', nameEn: 'Beginner', color: '#22c55e', minXP: 0 }),
    A2: Object.freeze({ level: 'A2', name: '\u57FA\u7840', nameEn: 'Elementary', color: '#84cc16', minXP: 100 }),
    B1: Object.freeze({ level: 'B1', name: '\u8FDB\u9636', nameEn: 'Intermediate', color: '#eab308', minXP: 500 }),
    B2: Object.freeze({ level: 'B2', name: '\u4E0A\u7EA7', nameEn: 'Upper-Intermediate', color: '#f97316', minXP: 1500 }),
    C1: Object.freeze({ level: 'C1', name: '\u9AD8\u7EA7', nameEn: 'Advanced', color: '#ef4444', minXP: 4000 }),
    C2: Object.freeze({ level: 'C2', name: '\u7CBE\u901A', nameEn: 'Proficiency', color: '#a855f7', minXP: 8000 })
  });

  // ==========================================================================
  // Exercise Types
  // ==========================================================================

  var EXERCISE_TYPES = Object.freeze({
    MULTIPLE_CHOICE: 'multiple_choice',
    FILL_BLANK: 'fill_blank',
    LISTENING_COMPREHENSION: 'listening',
    SPEAKING_PRACTICE: 'speaking',
    READING_COMPREHENSION: 'reading_comp',
    TRANSLATION: 'translation',
    SENTENCE_ORDER: 'sentence_order',
    MATCHING: 'matching',
    SPELLING: 'spelling',
    DICTATION: 'dictation',
    PRONUNCIATION: 'pronunciation',
    TRUE_FALSE: 'true_false'
  });

  // ==========================================================================
  // Difficulty Levels
  // ==========================================================================

  var DIFFICULTY = Object.freeze({
    EASY: Object.freeze({ value: 'easy', label: '\u7B80\u5355', labelEn: 'Easy', color: '#22c55e', xpMultiplier: 1 }),
    MEDIUM: Object.freeze({ value: 'medium', label: '\u4E2D\u7B49', labelEn: 'Medium', color: '#eab308', xpMultiplier: 1.5 }),
    HARD: Object.freeze({ value: 'hard', label: '\u56F0\u96BE', labelEn: 'Hard', color: '#f97316', xpMultiplier: 2 }),
    EXPERT: Object.freeze({ value: 'expert', label: '\u4E13\u5BB6', labelEn: 'Expert', color: '#ef4444', xpMultiplier: 3 })
  });

  // ==========================================================================
  // Game Types
  // ==========================================================================

  var GAME_TYPES = Object.freeze({
    MATCH: Object.freeze({ id: 'match', name: '\u8BCD\u6C47\u914D\u5BF9', nameEn: 'Word Match', icon: '\uD83D\uDCAA' }),
    SCRAMBLE: Object.freeze({ id: 'scramble', name: '\u5B57\u6BCD\u6253\u4E71', nameEn: 'Letter Scramble', icon: '\uD83C\uDF93' }),
    SPEED: Object.freeze({ id: 'speed', name: '\u901F\u5EA6\u6311\u6218', nameEn: 'Speed Challenge', icon: '\u23F3' }),
    HANGMAN: Object.freeze({ id: 'hangman', name: '\u7EDC\u5211\u6E38\u620F', nameEn: 'Hangman', icon: '\uD83E\uDD18' }),
    CROSSWORD: Object.freeze({ id: 'crossword', name: '\u586B\u5B57\u6E38\u620F', nameEn: 'Crossword', icon: '\uD83D\uDCDD' }),
    MEMORY: Object.freeze({ id: 'memory', name: '\u8BB0\u5FC6\u5361\u7247', nameEn: 'Memory Cards', icon: '\uD83C\uDFAF' }),
    QUIZ_BATTLE: Object.freeze({ id: 'quiz_battle', name: '\u7B54\u9898\u5927\u4F1C', nameEn: 'Quiz Battle', icon: '\u2694' })
  });

  // ==========================================================================
  // Notification Types
  // ==========================================================================

  var NOTIFICATION_TYPES = Object.freeze({
    INFO: Object.freeze({ type: 'info', color: '#3b82f6', icon: '\u2139' }),
    SUCCESS: Object.freeze({ type: 'success', color: '#22c55e', icon: '\u2705' }),
    WARNING: Object.freeze({ type: 'warning', color: '#f59e0b', icon: '\u26A0' }),
    ERROR: Object.freeze({ type: 'error', color: '#ef4444', icon: '\u274C' })
  });

  // ==========================================================================
  // Time Constants (ms)
  // ==========================================================================

  var TIME = Object.freeze({
    SECOND: 1000,
    MINUTE: 60 * 1000,
    HOUR: 60 * 60 * 1000,
    DAY: 24 * 60 * 60 * 1000,
    WEEK: 7 * 24 * 60 * 60 * 1000,
    MONTH: 30 * 24 * 60 * 60 * 1000,
    DEBOUNCE_SHORT: 150,
    DEBOUNCE_MEDIUM: 300,
    DEBOUNCE_LONG: 500,
    THROTTLE_DEFAULT: 200,
    ANIMATION_FAST: 150,
    ANIMATION_NORMAL: 300,
    ANIMATION_SLOW: 500,
    TOAST_DURATION: 4000,
    SESSION_TIMEOUT: 30 * 60 * 1000,
    AUTO_SAVE_INTERVAL: 5000
  });

  // ==========================================================================
  // Public Export
  // ==========================================================================

  return Object.freeze({
    DOM: DOM,
    CSS: CSS,
    EVENTS: EVENTS,
    STORAGE_KEYS: STORAGE_KEYS,
    API: API,
    KEYBOARD: KEYBOARD,
    CEFR: CEFR,
    EXERCISE_TYPES: EXERCISE_TYPES,
    DIFFICULTY: DIFFICULTY,
    GAME_TYPES: GAME_TYPES,
    NOTIFICATION_TYPES: NOTIFICATION_TYPES,
    TIME: TIME,

    // App metadata
    VERSION: '1.0.0',
    APP_NAME: 'English Learning Platform',
    APP_NAME_ZH: '\u82F1\u8BED\u5B66\u4E60\u5E73\u53F0'
  });
})();
