/**
 * I18n - Internationalization (i18n) System
 *
 * Provides multi-language support for the English Learning application.
 * Supports Chinese (zh) and English (en) locales with a simple key-based
 * translation system, parameter interpolation, plural forms, and
 * fallback chains.
 *
 * Translation keys use dot-notation for organization:
 *   "nav.home" -> Navigation home label
 *   "error.network" -> Network error message
 *
 * Usage:
 *   I18n.setLocale('en');
 *   var text = I18n.t('nav.home');  // => "Home"
 *   var msg = I18n.t('greeting', { name: 'Alice' });  // => "Hello, Alice!"
 *
 * @version 1.0.0
 */

var I18n = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Internal State
  // ---------------------------------------------------------------------------

  var _locale = 'zh';           // Current active locale
  var _fallbackLocale = 'en';   // Fallback locale if key missing in current
  var _messages = {};           // All loaded translations: { locale: { key: value } }
  var _listeners = [];          // Callbacks invoked when locale changes
  var _interpolationRegex = /\{\{(\w+)\}\}/g; // {{param}} pattern

  // ==========================================================================
  // TRANSLATIONS - Chinese (Simplified)
  // ==========================================================================

  var zhMessages = {

    // --- Navigation ---
    'nav.home': '\u9996\u9875',
    'nav.learn': '\u5B66\u4E60',
    'nav.vocabulary': '\u8BCD\u6C47',
    'nav.grammar': '\u8BED\u6CD5',
    'nav.reading': '\u9605\u8BFB',
    'nav.listening': '\u542C\u529B',
    'nav.speaking': '\u53E3\u8BED',
    'nav.writing': '\u5199\u4F5C',
    'nav.games': '\u6E38\u620F',
    'nav.test': '\u6D4B\u8BD5',
    'nav.daily': '\u6BCF\u65E5\u7EC3\u4E60',
    'nav.leaderboard': '\u6392\u884C\u699C',
    'nav.profile': '\u4E2A\u4EBA\u4FE1\u606F',
    'nav.settings': '\u8BBE\u7F6E',
    'nav.help': '\u5E2E\u52A9',
    'nav.logout': '\u9000\u51FA\u767B\u5F55',
    'nav.login': '\u767B\u5F55',
    'nav.register': '\u6CE8\u518C',
    'nav.back': '\u8FD4\u56DE',
    'nav.next': '\u4E0B\u4E00\u6B65',
    'nav.previous': '\u4E0A\u4E00\u6B65',
    'nav.close': '\u5173\u95ED',
    'nav.search': '\u641C\u7D22',
    'nav.menu': '\u83DC\u5355',

    // --- Buttons ---
    'btn.submit': '\u63D0\u4EA4',
    'btn.cancel': '\u53D6\u6D88',
    'btn.confirm': '\u786E\u8BA4',
    'btn.save': '\u4FDD\u558B',
    'btn.delete': '\u5220\u9664',
    'btn.edit': '\u7F16\u8F91',
    'btn.add': '\u6DFB\u52A0',
    'btn.start': '\u5F00\u59CB',
    'btn.pause': '\u6682\u505C',
    'btn.resume': '\u7EE7\u7EED',
    'btn.reset': '\u91CD\u7F6E',
    'btn.skip': '\u8DF3\u8FC7',
    'btn.retry': '\u91CD\u8BD5',
    'btn.hint': '\u63D0\u793A',
    'btn.showAnswer': '\u67E5\u770B\u7B54\u6848',
    'btn.playAudio': '\u64AD\u653E\u97F3\u9891',
    'btn.record': '\u5F55\u97F3',
    'btn.stopRecording': '\u505C\u6B62\u5F55\u97F3',
    'btn.share': '\u5206\u4EAB',
    'btn.export': '\u5BFC\u51FA',
    'btn.import': '\u5BFC\u5165',
    'btn.more': '\u66F4\u591A',
    'btn.less': '\u6536\u8D77',
    'btn.loadMore': '\u52A0\u8F7D\u66F4\u591A',
    'btn.refresh': '\u5237\u65B0',
    'btn.download': '\u4E0B\u8F7D',
    'btn.upload': '\u4E0A\u4F20',
    'btn.copy': '\u590D\u5236',
    'btn.ok': '\u786E\u5B9A',
    'btn.yes': '\u662F',
    'btn.no': '\u5426',
    'btn.finish': '\u5B8C\u6210',
    'btn.continue': '\u7EE7\u7EED',
    'btn.gotIt': '\u77E5\u9053\u4E86',

    // --- Page Titles ---
    'page.home': '\u82F1\u8BED\u5B66\u4E60',
    'page.vocabulary': '\u8BCD\u6C47\u5B66\u4E60',
    'page.grammar': '\u8BED\u6CD5\u5B66\u4E60',
    'page.reading': '\u9605\u8BFB\u7EC3\u4E60',
    'page.listening': '\u542C\u529B\u7EC3\u4E60',
    'page.speaking': '\u53E3\u8BED\u7EC3\u4E60',
    'page.writing': '\u5199\u4F5C\u7EC3\u4E60',
    'page.games': '\u8BED\u8A00\u6E38\u620F',
    'page.test': '\u80FD\u529B\u6D4B\u8BD5',
    'page.daily': '\u6BCF\u65E5\u7EC3\u4E60',
    'page.leaderboard': '\u6392\u884C\u699C',
    'page.profile': '\u4E2A\u4EBA\u4E2D\u5FC3',
    'page.settings': '\u8BBE\u7F6E',
    'page.help': '\u5E2E\u52A9\u4E2D\u5FC3',
    'page.login': '\u7528\u6237\u767B\u5F55',
    'page.register': '\u65B0\u7528\u6237\u6CE8\u518C',
    'page.achievements': '\u6210\u5C31',
    'page.statistics': '\u5B66\u4E60\u7EDF\u8BA1',
    'page.wordDetail': '\u8BCD\u6C47\u8BE6\u60C5',
    'page.lessonDetail': '\u8BFE\u7A0B\u8BE6\u60C5',

    // --- Level Names ---
    'level.beginner': '\u521D\u5B66\u8005',
    'level.novice': '\u5165\u95E8',
    'level.elementary': '\u57FA\u7840',
    'level.intermediate': '\u8FDB\u9636',
    'level.upperIntermediate': '\u4E0A\u7EA7',
    'level.advanced': '\u9AD8\u7EA7',
    'level.fluent': '\u6D41\u5229',
    'level.proficient': '\u719F\u7EC3',
    'level.expert': '\u4E13\u5BB6',
    'level.master': '\u5927\u5E08',
    'level.legendary': '\u4F20\u5947',

    // --- Game Names ---
    'game.match': '\u8BCD\u6C47\u914D\u5BF9',
    'game.scramble': '\u5B57\u6BCD\u6253\u4E71',
    'game.speed': '\u901F\u5EA6\u6311\u6218',
    'game.hangman': '\u7EDC\u5211\u6E38\u620F',
    'game.crossword': '\u586B\u5B57\u6E38\u620F',
    'game.memory': '\u8BB0\u5FC6\u5361\u7247',
    'game.quizBattle': '\u7B54\u9898\u5927\u4F1C',

    // --- Achievement Titles ---
    'ach.firstWord': '\u7B2C\u4E00\u4E2A\u8BCD',
    'ach.words100': '\u767E\u8BCD\u5927\u5E08',
    'ach.words500': '\u8BCD\u6C47\u5927\u738B',
    'ach.streak7': '\u8FDE\u7EED\u4E03\u5929',
    'ach.streak30': '\u6708\u5EA6\u575A\u6301',
    'ach.streak100': '\u767E\u65E5\u4E0D\u61C8',
    'ach.perfectTest': '\u6EE1\u5206\u5929\u624D',
    'ach.speedDemon': '\u901F\u5EA6\u6076\u9B54',
    'ach.nightOwl': '\u591C\u732B\u5B66\u5458',
    'ach.earlyBird': '\u65E9\u8D77\u9CE5\u513F',
    'ach.socialButterfly': '\u793E\u4EA4\u8774\u8776',
    'ach.allRounder': '\u5168\u80FD\u9009\u624B',
    'ach.marathonLearner': '\u9A6C\u62C9\u677E\u5B66\u5458',
    'ach.vocabularyMaster': '\u8BCD\u6C47\u5927\u5E08',
    'ch.grammarMaster': '\u8BED\u6CD5\u5927\u5E08',
    'ach.listeningPro': '\u542C\u529B\u9AD8\u624B',
    'ach.speakingStar': '\u53E3\u8BED\u4E4B\u661F',

    // --- Form Labels ---
    'form.username': '\u7528\u6237\u540D',
    'form.email': '\u7535\u5B50\u90AE\u7BB1',
    'form.password': '\u5BC6\u7801',
    'form.confirmPassword': '\u786E\u8BA4\u5BC6\u7801',
    'form.nickname': '\u6635\u79F0',
    'form.avatar': '\u5934\u50CF',
    'form.bio': '\u4E2A\u4EBA\u7B80\u4ECB',
    'form.dailyGoal': '\u6BCF\u65E5\u76EE\u6807',
    'form.language': '\u8BED\u8A00',
    'form.theme': '\u4E3B\u9898',
    'form.accent': '\u53D1\u97F3',
    'form.speechRate': '\u8BED\u901F',
    'form.search': '\u641C\u7D22\u5173\u952E\u8BCD',
    'form.level': '\u96BE\u5EA6\u7EA7\u522B',
    'form.category': '\u5206\u7C7B',
    'form.tag': '\u6807\u7B7E',
    'form.note': '\u5907\u6CE8',

    // --- Placeholders ---
    'placeholder.enterUsername': '\u8F93\u5165\u7528\u6237\u540D',
    'placeholder.enterEmail': '\u8F93\u5165\u7535\u5B50\u90AE\u7BB1',
    'placeholder.enterPassword': '\u8F93\u5165\u5BC6\u7801',
    'placeholder.confirmPassword': '\u518D\u6B21\u8F93\u5165\u5BC6\u7801',
    'placeholder.enterNickname': '\u8F93\u5165\u6635\u79F0',
    'placeholder.searchWords': '\u641C\u7D22\u8BCD\u6C47...',
    'placeholder.searchLessons': '\u641C\u7D22\u8BFE\u7A0B...',
    'placeholder.typeAnswer': '\u8F93\u5165\u4F60\u7684\u7B54\u6848...',
    'placeholder.addNote': '\u6DFB\u52A0\u5907\u6CE8...',

    // --- Validation Messages ---
    'validation.required': '\u6B64\u5B57\u6BB5\u4E3A\u5FC5\u586B\u9879',
    'validation.emailInvalid': '\u8BF7\u8F93\u5165\u6709\u6548\u7684\u7535\u5B50\u90AE\u7BB1\u5730\u5740',
    'validation.passwordMin': '\u5BC6\u7801\u81F3\u5C11\u9700\u8981{min}\u4E2a\u5B57\u7B26',
    'validation.passwordMax': '\u5BC6\u7801\u4E0D\u80FD\u8D85\u8FC7{max}\u4E2a\u5B57\u7B26',
    'validation.passwordMismatch': '\u4E24\u6B21\u8F93\u5165\u7684\u5BC6\u7801\u4E0D\u4E00\u81F4',
    'validation.usernameMin': '\u7528\u6237\u540D\u81F3\u5C11\u9700\u8981{min}\u4E2a\u5B57\u7B26',
    'validation.usernameMax': '\u7528\u6237\u540D\u4E0D\u80FD\u8D85\u8FC7{max}\u4E2a\u5B57\u7B26',
    'validation.tooShort': '\u8F93\u5165\u5185\u5BB9\u592A\u77ED\uff0C\u81F3\u5C11\u9700\u8981{min}\u4E2a\u5B57\u7B26',
    'validation.tooLong': '\u8F93\u5165\u5185\u5BB9\u592A\u957F\uff0c\u4E0D\u80FD\u8D85\u8FC7{max}\u4E2a\u5B57\u7B26',
    'validation.invalidFormat': '\u683C\u5F0F\u4E0D\u6B63\u786E',
    'validation.numberOnly': '\u53EA\u80FD\u8F93\u5165\u6570\u5B57',
    'validation.fileTooLarge': '\u6587\u4EF6\u592A\u5927\uff0C\u6700\u5927\u5141\u8BB8{size}',
    'validation.invalidFileType': '\u4E0D\u652F\u6301\u7684\u6587\u4EF6\u7C7B\u578B',

    // --- Error Messages ---
    'error.general': '\u53D1\u751F\u4E86\u9519\u8BEF\uff0c\u8BF7\u7A0D\u540E\u91CD\u8BD5',
    'error.network': '\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25\uff0c\u8BF7\u68C0\u67E5\u7F51\u7EDC',
    'error.server': '\u670D\u52A1\u5668\u9519\u8BEF\uff0C\u8BF7\u7A0D\u540E\u91CD\u8BD5',
    'error.notFound': '\u8BF7\u6C42\u7684\u8D44\u6E90\u4E0D\u5B58\u5728',
    'error.unauthorized': '\u6CA1\u6709\u6743\u9650\u8BBF\u95EE\u6B64\u8D44\u6E90',
    'error.forbidden': '\u64CD\u4F5C\u88AB\u7981\u6B62',
    'error.timeout': '\u8BF7\u6C42\u8D85\u65F6\uff0C\u8BF7\u91CD\u8BD5',
    'error.rateLimit': '\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\uff0C\u8BF7\u7A0D\u540E\u518D\u8BD5',
    'error.validationFailed': '\u8868\u5355\u9A8C\u8BC1\u5931\u8D25',
    'error.loginRequired': '\u8BF7\u5148\u767B\u5F55',
    'error.uploadFailed': '\u4E0A\u4F20\u5931\u8D25',
    'error.noData': '\u6682\u65E0\u6570\u636E',
    'error.alreadyExists': '\u8BE5\u8BB0\u5F55\u5DF2\u5B58\u5728',

    // --- Success Messages ---
    'success.saved': '\u4FDD\u558B\u6210\u529F',
    'success.deleted': '\u5220\u9664\u6210\u529F',
    'success.created': '\u521B\u5EFA\u6210\u529F',
    'success.updated': '\u66F4\u65B0\u6210\u529F',
    'success.imported': '\u5BFC\u5165\u6210\u529F',
    'success.exported': '\u5BFC\u51FA\u6210\u529F',
    'success.copied': '\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F',
    'success.sent': '\u53D1\u9001\u6210\u529F',
    'success.completed': '\u5B8C\u6210\uFF01',
    'correct': '\u6B63\u786E\uFF01',
    'incorrect': '\u9519\u8BEF',

    // --- Progress & Stats ---
    'progress.xpGained': '+{amount} \u7ECF\u9A8C\u503C',
    'progress.levelUp': '\u5347\u7EA7\uFF01\u8FBE\u5230 {level} \u7EA7',
    'progress.wordsLearned': '\u5DF2\u5B66\u4E60 {count} \u4E2a\u8BCD\u6C47',
    'progress.exercisesDone': '\u5DF2\u5B8C\u6210 {count} \u9053\u7EC3\u4E60',
    'progress.streakDays': '\u8FDE\u7EED\u5B66\u4E60 {days} \u5929',
    'progress.dailyGoal': '\u4ECA\u65E5\u76EE\u6807: {current}/{total}',
    'progress.timeSpent': '\u5B66\u4E60\u65F6\u957F: {time}',

    // --- UI Labels ---
    'ui.loading': '\u52A0\u8F7D\u4E2D...',
    'ui.noResults': '\u6682\u65E0\u7ED3\u679C',
    'ui.emptyState': '\u8FD9\u91CC\u8FD8\u6CA1\u6709\u5185\u5BB9',
    'ui.confirmTitle': '\u786E\u8BA4\u64CD\u4F5C',
    'ui.confirmMessage': '\u4F60\u786E\u5B9A\u8981\u6267\u884C\u6B64\u64CD\u4F5C\u5417\uFF1F',
    'ui.warning': '\u8B66\u544A',
    'ui.info': '\u63D0\u793A',
    'ui.total': '\u5408\u8BA1',
    'ui.showing': '\u663E\u793A',
    'ui.of': '/',
    'ui.itemsPerPage': '\u6BCF\u9875\u6761\u6570',
    'ui.page': '\u7B2C {page} \u9875',
    'ui.all': '\u5168\u90E8',
    'ui.none': '\u65E0',
    'ui.today': '\u4ECA\u5929',
    'ui.yesterday': '\u6628\u5929',
    'ui.thisWeek': '\u672C\u5468',
    'ui.thisMonth': '\u672C\u6708',
    'ui.never': '\u4ECE\u672A',

    // --- Difficulty ---
    'difficulty.easy': '\u7B80\u5355',
    'difficulty.medium': '\u4E2D\u7B49',
    'difficulty.hard': '\u56F0\u96BE',
    'difficulty.expert': '\u4E13\u5BB6',

    // --- CEFR Levels ---
    'cefr.A1': 'A1 - \u5165\u95E8\u8005',
    'cefr.A2': 'A2 - \u57FA\u7840',
    'cefr.B1': 'B1 - \u8FDB\u9636',
    'cefr.B2': 'B2 - \u4E0A\u7EA7',
    'cefr.C1': 'C1 - \u9AD8\u7EA7',
    'cefr.C2': 'C2 - \u7CBE\u901A',

    // --- Accessibility ---
    'a11y.openMenu': '\u6253\u5F00\u83DC\u5355',
    'a11y.closeMenu': '\u5173\u95ED\u83DC\u5355',
    'a11y.playPronunciation': '\u64AD\u653E\u53D1\u97F3',
    'a11y.skipToContent': '\u8DF3\u5230\u4E3B\u8981\u5185\u5BB9',
    'a11y.loadingComplete': '\u52A0\u8F7D\u5B8C\u6210'
  };

  // ==========================================================================
  // TRANSLATIONS - English
  // ==========================================================================

  var enMessages = {

    // --- Navigation ---
    'nav.home': 'Home',
    'nav.learn': 'Learn',
    'nav.vocabulary': 'Vocabulary',
    'nav.grammar': 'Grammar',
    'nav.reading': 'Reading',
    'nav.listening': 'Listening',
    'nav.speaking': 'Speaking',
    'nav.writing': 'Writing',
    'nav.games': 'Games',
    'nav.test': 'Tests',
    'nav.daily': 'Daily Practice',
    'nav.leaderboard': 'Leaderboard',
    'nav.profile': 'Profile',
    'nav.settings': 'Settings',
    'nav.help': 'Help',
    'nav.logout': 'Log Out',
    'nav.login': 'Log In',
    'nav.register': 'Register',
    'nav.back': 'Back',
    'nav.next': 'Next',
    'nav.previous': 'Previous',
    'nav.close': 'Close',
    'nav.search': 'Search',
    'nav.menu': 'Menu',

    // --- Buttons ---
    'btn.submit': 'Submit',
    'btn.cancel': 'Cancel',
    'btn.confirm': 'Confirm',
    'btn.save': 'Save',
    'btn.delete': 'Delete',
    'btn.edit': 'Edit',
    'btn.add': 'Add',
    'btn.start': 'Start',
    'btn.pause': 'Pause',
    'btn.resume': 'Resume',
    'btn.reset': 'Reset',
    'btn.skip': 'Skip',
    'btn.retry': 'Retry',
    'btn.hint': 'Hint',
    'btn.showAnswer': 'Show Answer',
    'btn.playAudio': 'Play Audio',
    'btn.record': 'Record',
    'btn.stopRecording': 'Stop Recording',
    'btn.share': 'Share',
    'btn.export': 'Export',
    'btn.import': 'Import',
    'btn.more': 'More',
    'btn.less': 'Less',
    'btn.loadMore': 'Load More',
    'btn.refresh': 'Refresh',
    'btn.download': 'Download',
    'btn.upload': 'Upload',
    'btn.copy': 'Copy',
    'btn.ok': 'OK',
    'btn.yes': 'Yes',
    'btn.no': 'No',
    'btn.finish': 'Finish',
    'btn.continue': 'Continue',
    'btn.gotIt': 'Got it',

    // --- Page Titles ---
    'page.home': 'English Learning',
    'page.vocabulary': 'Vocabulary Learning',
    'page.grammar': 'Grammar Learning',
    'page.reading': 'Reading Practice',
    'page.listening': 'Listening Practice',
    'page.speaking': 'Speaking Practice',
    'page.writing': 'Writing Practice',
    'page.games': 'Language Games',
    'page.test': 'Proficiency Tests',
    'page.daily': 'Daily Practice',
    'page.leaderboard': 'Leaderboard',
    'page.profile': 'My Profile',
    'page.settings': 'Settings',
    'page.help': 'Help Center',
    'page.login': 'Sign In',
    'page.register': 'Create Account',
    'page.achievements': 'Achievements',
    'page.statistics': 'Learning Statistics',
    'page.wordDetail': 'Word Details',
    'page.lessonDetail': 'Lesson Details',

    // --- Level Names ---
    'level.beginner': 'Beginner',
    'level.novice': 'Novice',
    'level.elementary': 'Elementary',
    'level.intermediate': 'Intermediate',
    'level.upperIntermediate': 'Upper-Intermediate',
    'level.advanced': 'Advanced',
    'level.fluent': 'Fluent',
    'level.proficient': 'Proficient',
    'level.expert': 'Expert',
    'level.master': 'Master',
    'level.legendary': 'Legendary',

    // --- Game Names ---
    'game.match': 'Word Match',
    'game.scramble': 'Letter Scramble',
    'game.speed': 'Speed Challenge',
    'game.hangman': 'Hangman',
    'game.crossword': 'Crossword Puzzle',
    'game.memory': 'Memory Cards',
    'game.quizBattle': 'Quiz Battle',

    // --- Achievement Titles ---
    'ach.firstWord': 'First Word',
    'ach.words100': 'Century of Words',
    'ach.words500': 'Vocabulary King',
    'ach.streak7': 'Seven-Day Streak',
    'ach.streak30': 'Monthly Streak',
    'ach.streak100': '100-Day Warrior',
    'ach.perfectTest': 'Perfect Score',
    'ach.speedDemon': 'Speed Demon',
    'ach.nightOwl': 'Night Owl Scholar',
    'ach.earlyBird': 'Early Bird',
    'ach.socialButterfly': 'Social Butterfly',
    'ach.allRounder': 'All-Rounder',
    'ach.marathonLearner': 'Marathon Learner',
    'ach.vocabularyMaster': 'Vocabulary Master',
    'ch.grammarMaster': 'Grammar Master',
    'ach.listeningPro': 'Listening Pro',
    'ach.speakingStar': 'Speaking Star',

    // --- Form Labels ---
    'form.username': 'Username',
    'form.email': 'Email Address',
    'form.password': 'Password',
    'form.confirmPassword': 'Confirm Password',
    'form.nickname': 'Nickname',
    'form.avatar': 'Avatar',
    'form.bio': 'Bio',
    'form.dailyGoal': 'Daily Goal',
    'form.language': 'Language',
    'form.theme': 'Theme',
    'form.accent': 'Accent',
    'form.speechRate': 'Speech Rate',
    'form.search': 'Search Keywords',
    'form.level': 'Difficulty Level',
    'form.category': 'Category',
    'form.tag': 'Tag',
    'form.note': 'Notes',

    // --- Placeholders ---
    'placeholder.enterUsername': 'Enter username',
    'placeholder.enterEmail': 'Enter email address',
    'placeholder.enterPassword': 'Enter password',
    'placeholder.confirmPassword': 'Re-enter password',
    'placeholder.enterNickname': 'Enter nickname',
    'placeholder.searchWords': 'Search vocabulary...',
    'placeholder.searchLessons': 'Search lessons...',
    'placeholder.typeAnswer': 'Type your answer...',
    'placeholder.addNote': 'Add notes...',

    // --- Validation Messages ---
    'validation.required': 'This field is required',
    'validation.emailInvalid': 'Please enter a valid email address',
    'validation.passwordMin': 'Password must be at least {min} characters',
    'validation.passwordMax': 'Password cannot exceed {max} characters',
    'validation.passwordMismatch': 'Passwords do not match',
    'validation.usernameMin': 'Username must be at least {min} characters',
    'validation.usernameMax': 'Username cannot exceed {max} characters',
    'validation.tooShort': 'Input is too short, minimum {min} characters required',
    'validation.tooLong': 'Input is too long, maximum {max} characters allowed',
    'validation.invalidFormat': 'Invalid format',
    'validation.numberOnly': 'Numbers only',
    'validation.fileTooLarge': 'File is too large, maximum size is {size}',
    'validation.invalidFileType': 'Unsupported file type',

    // --- Error Messages ---
    'error.general': 'An error occurred, please try again later',
    'error.network': 'Network connection failed, please check your network',
    'error.server': 'Server error, please try again later',
    'error.notFound': 'The requested resource was not found',
    'error.unauthorized': 'You are not authorized to access this resource',
    'error.forbidden': 'Operation forbidden',
    'error.timeout': 'Request timed out, please retry',
    'error.rateLimit': 'Too many requests, please wait and try again',
    'error.validationFailed': 'Form validation failed',
    'error.loginRequired': 'Please log in first',
    'error.uploadFailed': 'Upload failed',
    'error.noData': 'No data available',
    'error.alreadyExists': 'This record already exists',

    // --- Success Messages ---
    'success.saved': 'Saved successfully',
    'success.deleted': 'Deleted successfully',
    'success.created': 'Created successfully',
    'success.updated': 'Updated successfully',
    'success.imported': 'Imported successfully',
    'success.exported': 'Exported successfully',
    'success.copied': 'Copied to clipboard',
    'success.sent': 'Sent successfully',
    'success.completed': 'Completed!',
    'correct': 'Correct!',
    'incorrect': 'Incorrect',

    // --- Progress & Stats ---
    'progress.xpGained': '+{amount} XP',
    'progress.levelUp': 'Level Up! Reached level {level}',
    'progress.wordsLearned': '{count} words learned',
    'progress.exercisesDone': '{count} exercises completed',
    'progress.streakDays': '{days} day streak',
    'progress.dailyGoal': "Today's goal: {current}/{total}",
    'progress.timeSpent': 'Time spent: {time}',

    // --- UI Labels ---
    'ui.loading': 'Loading...',
    'ui.noResults': 'No results found',
    'ui.emptyState': 'Nothing here yet',
    'ui.confirmTitle': 'Confirm Action',
    'ui.confirmMessage': 'Are you sure you want to proceed?',
    'ui.warning': 'Warning',
    'ui.info': 'Information',
    'ui.total': 'Total',
    'ui.showing': 'Showing',
    'ui.of': 'of',
    'ui.itemsPerPage': 'items per page',
    'ui.page': 'Page {page}',
    'ui.all': 'All',
    'ui.none': 'None',
    'ui.today': 'Today',
    'ui.yesterday': 'Yesterday',
    'ui.thisWeek': 'This Week',
    'ui.thisMonth': 'This Month',
    'ui.never': 'Never',

    // --- Difficulty ---
    'difficulty.easy': 'Easy',
    'difficulty.medium': 'Medium',
    'difficulty.hard': 'Hard',
    'difficulty.expert': 'Expert',

    // --- CEFR Levels ---
    'cefr.A1': 'A1 - Beginner',
    'cefr.A2': 'A2 - Elementary',
    'cefr.B1': 'B1 - Intermediate',
    'cefr.B2': 'B2 - Upper-Intermediate',
    'cefr.C1': 'C1 - Advanced',
    'cefr.C2': 'C2 - Proficiency',

    // --- Accessibility ---
    'a11y.openMenu': 'Open menu',
    'a11y.closeMenu': 'Close menu',
    'a11y.playPronunciation': 'Play pronunciation',
    'a11y.skipToContent': 'Skip to main content',
    'a11y.loadingComplete': 'Loading complete'
  };

  // ---------------------------------------------------------------------------
  // Internal Helpers
  // ---------------------------------------------------------------------------

  /**
   * Get a nested value from an object using dot notation.
   * @param {Object} obj
   * @param {string} path
   * @returns {*}
   */
  function getNested(obj, path) {
    if (!obj || typeof obj !== 'object') return undefined;
    if (!path) return undefined;

    var parts = path.split('.');
    var current = obj;

    for (var i = 0; i < parts.length; i++) {
      if (current === null || current === undefined || !current.hasOwnProperty(parts[i])) {
        return undefined;
      }
      current = current[parts[i]];
    }

    return current;
  }

  /**
   * Perform parameter interpolation on a translation string.
   * Replaces {{key}} placeholders with values from the params object.
   *
   * @param {string} template - The translation string with {{}} placeholders
   * @param {Object} [params={}] - Parameter values to interpolate
   * @returns {string}
   */
  function interpolate(template, params) {
    if (!template || typeof template !== 'string') return template || '';
    if (!params || typeof params !== 'object' || Object.keys(params).length === 0) {
      return template;
    }

    return template.replace(_interpolationRegex, function (match, key) {
      return params.hasOwnProperty(key) ? String(params[key]) : match;
    });
  }

  /**
   * Look up a translation key in a specific locale's message map.
   * Falls back through: exact key -> fallback locale -> raw key.
   *
   * @param {string} key - Translation key
   * @param {string} locale - Locale to look up in
   * @returns {string|undefined}
   */
  function lookup(key, locale) {
    var messages = _messages[locale];
    if (messages && messages.hasOwnProperty(key)) {
      return messages[key];
    }
    return undefined;
  }

  /**
   * Notify all locale change listeners.
   * @param {string} newLocale
   * @param {string} oldLocale
   */
  function notifyListeners(newLocale, oldLocale) {
    for (var i = 0; i < _listeners.length; i++) {
      try {
        _listeners[i](newLocale, oldLocale);
      } catch (e) {
        console.error('[I18n] Locale change listener error:', e);
      }
    }
  }

  /**
   * Set HTML lang attribute on document element when locale changes.
   * @param {string} locale
   */
  function updateDocumentLang(locale) {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    }
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  return {

    /**
     * Set the active locale.
     * Triggers listeners and updates the document language attribute.
     *
     * @param {string} locale - Locale code ('zh' or 'en')
     * @returns {boolean} True if locale changed successfully
     */
    setLocale: function (locale) {
      if (typeof locale !== 'string' || !locale) {
        console.warn('[I18n] Invalid locale:', locale);
        return false;
      }

      locale = locale.toLowerCase().trim();

      // Validate that we have messages for this locale
      if (!_messages[locale]) {
        console.warn('[I18n] No messages registered for locale:', locale,
          '- falling back to', _fallbackLocale);
        locale = _fallbackLocale;
      }

      var oldLocale = _locale;
      _locale = locale;

      updateDocumentLang(locale);
      notifyListeners(locale, oldLocale);

      // Persist preference
      try {
        if (typeof Storage !== 'undefined') {
          Storage.set('locale', locale);
        } else if (typeof localStorage !== 'undefined') {
          localStorage.setItem('el_locale', locale);
        }
      } catch (e) {
        // Silently ignore storage errors
      }

      return true;
    },

    /**
     * Get the currently active locale code.
     * @returns {string} Current locale (e.g., 'zh', 'en')
     */
    getLocale: function () {
      return _locale;
    },

    /**
     * Get the fallback locale code.
     * @returns {string}
     */
    getFallbackLocale: function () {
      return _fallbackLocale;
    },

    /**
     * Translate a key into the current locale string.
     * Supports parameter interpolation via {{paramName}} syntax.
     * Falls back to the fallback locale, then returns the raw key.
     *
     * @param {string} key - Dot-notation translation key
     * @param {Object} [params={}] - Interpolation parameters
     * @returns {string} Translated string
     */
    t: function (key, params) {
      if (!key || typeof key !== 'string') return '';

      // Try current locale first
      var result = lookup(key, _locale);

      // Fall back to fallback locale
      if (result === undefined && _fallbackLocale !== _locale) {
        result = lookup(key, _fallbackLocale);
      }

      // Last resort: return the key itself
      if (result === undefined) {
        result = key;

        // Log missing key in development
        if (_locale !== 'en') {
          // Only warn once per session per key
          if (!_missingKeys) _missingKeys = {};
          if (!_missingKeys[key]) {
            _missingKeys[key] = true;
            console.warn('[I18n] Missing translation for "' + key + '" in locale "' + _locale + '"');
          }
        }
      }

      return interpolate(result, params);
    },

    /**
     * Check whether a translation key exists in the current locale.
     * @param {string} key
     * @returns {boolean}
     */
    has: function (key) {
      return lookup(key, _locale) !== undefined;
    },

    /**
     * Register or merge translation messages for a given locale.
     * Existing keys are overwritten; new keys are added.
     *
     * @param {string} locale - Locale code
     * @param {Object} messages - Key-value translation pairs
     */
    registerMessages: function (locale, messages) {
      if (typeof locale !== 'string' || !locale) {
        throw new Error('[I18n] Locale must be a non-empty string');
      }
      if (!messages || typeof messages !== 'object') {
        throw new Error('[I18n] Messages must be a non-null object');
      }

      if (!_messages[locale]) {
        _messages[locale] = {};
      }

      var keys = Object.keys(messages);
      for (var i = 0; i < keys.length; i++) {
        _messages[locale][keys[i]] = messages[keys[i]];
      }
    },

    /**
     * Get all messages for a specific locale (for debugging/inspection).
     * @param {string} [locale] - Defaults to current locale
     * @returns {Object} Copy of the message object
     */
    getMessages: function (locale) {
      var loc = locale || _locale;
      var msgs = _messages[loc];

      if (!msgs) return {};

      // Return a shallow copy
      var copy = {};
      var keys = Object.keys(msgs);
      for (var i = 0; i < keys.length; i++) {
        copy[keys[i]] = msgs[keys[i]];
      }
      return copy;
    },

    /**
     * Get a list of all available locales.
     * @returns {string[]}
     */
    getAvailableLocales: function () {
      return Object.keys(_messages);
    },

    /**
     * Subscribe to locale change events.
     * @param {Function} callback - Called with (newLocale, oldLocale)
     * @returns {Function} Unsubscribe function
     */
    onChange: function (callback) {
      if (typeof callback !== 'function') {
        throw new Error('[I18n] onChange callback must be a function');
      }
      _listeners.push(callback);

      var self = this;
      return function () {
        var idx = _listeners.indexOf(callback);
        if (idx !== -1) {
          _listeners.splice(idx, 1);
        }
      };
    },

    /**
     * Remove a locale change listener.
     * @param {Function} callback
     */
    offChange: function (callback) {
      var idx = _listeners.indexOf(callback);
      if (idx !== -1) {
        _listeners.splice(idx, 1);
      }
    },

    /**
     * Initialize the i18n system.
     * Loads built-in messages, detects saved locale preference,
     * and sets the initial locale.
     *
     * @param {Object} [options={}]
     * @param {string} [options.locale] - Force a specific locale
     * @param {string} [options.fallback] - Override fallback locale
     */
    init: function (options) {
      options = options || {};

      // Register built-in translations
      this.registerMessages('zh', zhMessages);
      this.registerMessages('en', enMessages);

      // Override fallback if specified
      if (options.fallback && typeof options.fallback === 'string') {
        _fallbackLocale = options.fallback.toLowerCase();
      }

      // Determine initial locale:
      // 1. Explicit option
      // 2. Saved preference from Storage/localStorage
      // 3. Browser language detection
      // 4. Default to 'zh'

      var initialLocale = options.locale;

      if (!initialLocale) {
        try {
          if (typeof Storage !== 'undefined') {
            initialLocale = Storage.get('locale');
          } else if (typeof localStorage !== 'undefined') {
            initialLocale = localStorage.getItem('el_locale');
          }
        } catch (e) {
          // Ignore
        }
      }

      if (!initialLocale) {
        // Detect browser language
        try {
          var browserLang = (navigator.language || navigator.userLanguage || '').toLowerCase();
          if (browserLang.indexOf('zh') !== -1) {
            initialLocale = 'zh';
          } else if (browserLang.indexOf('en') !== -1) {
            initialLocale = 'en';
          }
        } catch (e) {
          // Ignore
        }
      }

      this.setLocale(initialLocale || 'zh');

      return this;
    },

    /**
     * Create a scoped translator bound to a specific prefix.
     * All keys passed to t() are automatically prefixed.
     *
     * Example:
     *   var navT = I18n.scope('nav');
     *   navT('home')  // Equivalent to I18n.t('nav.home')
     *
     * @param {string} prefix - Key prefix (e.g., 'nav', 'error')
     * @returns {Object} { t: Function, has: Function }
     */
    scope: function (prefix) {
      if (!prefix || typeof prefix !== 'string') {
        throw new Error('[I18n] Scope prefix must be a non-empty string');
      }

      var self = this;
      var prefixedPrefix = prefix.endsWith('.') ? prefix : prefix + '.';

      return {
        t: function (key, params) {
          return self.t(prefixedPrefix + key, params);
        },
        has: function (key) {
          return self.has(prefixedPrefix + key);
        },
        getPrefix: function () {
          return prefix;
        }
      };
    },

    /**
     * Pluralize a translation based on a count.
     * Uses simple singular/plural logic (works best for English).
     * For Chinese, typically returns the same form for both.
     *
     * @param {string} singularKey - Key for singular form
     * @param {string} pluralKey - Key for plural form
     * @param {number} count - The count to base pluralization on
     * @param {Object} [params={}] - Additional interpolation params
     * @returns {string}
     */
    pluralize: function (singularKey, pluralKey, count, params) {
      params = params || {};

      if (count === 1) {
        params.count = count;
        return this.t(singularKey, params);
      }

      params.count = count;
      return this.t(pluralKey, params);
    },

    /**
     * Format a number according to locale conventions.
     * Simple implementation without full Intl dependency.
     *
     * @param {number} num
     * @param {Object} [options]
     * @returns {string}
     */
    formatNumber: function (num, options) {
      if (typeof num !== 'number' || isNaN(num)) return String(num);

      options = options || {};

      try {
        // Use Intl.NumberFormat if available
        if (typeof Intl !== 'undefined' && Intl.NumberFormat) {
          var localeTag = _locale === 'zh' ? 'zh-CN' : 'en-US';
          var formatter = new Intl.NumberFormat(localeTag, options);
          return formatter.format(num);
        }
      } catch (e) {
        // Fall through
      }

      // Fallback: basic formatting
      var str = String(num);
      if (options.minimumFractionDigits) {
        var decimals = options.minimumFractionDigits;
        var dotIdx = str.indexOf('.');
        if (dotIdx === -1) {
          str += '.' + Array(decimals + 1).join('0');
        } else {
          var existing = str.substring(dotIdx + 1).length;
          if (existing < decimals) {
            str += Array(decimals - existing + 1).join('0');
          }
        }
      }

      return str;
    },

    /**
     * Format a date according to locale conventions.
     *
     * @param {Date|string|number} date
     * @param {Object} [options] - Intl.DateTimeFormat options
     * @returns {string}
     */
    formatDate: function (date, options) {
      if (!(date instanceof Date)) {
        date = new Date(date);
      }
      if (isNaN(date.getTime())) return 'Invalid Date';

      options = options || { year: 'numeric', month: 'short', day: 'numeric' };

      try {
        if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
          var localeTag = _locale === 'zh' ? 'zh-CN' : 'en-US';
          var formatter = new Intl.DateTimeFormat(localeTag, options);
          return formatter.format(date);
        }
      } catch (e) {
        // Fall through
      }

      // Fallback: ISO format
      return date.toISOString().split('T')[0];
    },

    /**
     * Get the directionality of the current locale (LTR or RTL).
     * @returns {'ltr'|'rtl'}
     */
    getDirection: function () {
      // Currently supported locales are all LTR
      return 'ltr';
    }
  };
})();

// Missing key tracking (module-level variable used by I18n.t)
var _missingKeys = {};
