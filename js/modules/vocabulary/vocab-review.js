/**
 * VocabReview - 复习系统模块
 *
 * 基于 SM-2 间隔重复算法和艾宾浩斯遗忘曲线的智能复习调度系统。
 * 管理到期/即将到期/已掌握三类词汇队列，支持多种复习模式，
 * 提供完整的复习统计与提醒功能。依赖 VocabCore 获取词汇数据和进度。
 *
 * 功能特性:
 *   - SM-2 间隔重复算法调度复习时机
 *   - 艾宾浩斯遗忘曲线计算记忆保留率
 *   - 复习队列管理：到期 / 即将到期（24h内）/ 已掌握
 *   - 多种复习模式：选择题、拼写题、配对题
 *   - 复习统计：正确率、平均响应时间、连续正确数
 *   - 到期词汇数量提醒通知
 *
 * 使用方式:
 *   var review = VocabReview.init(container, options);
 *   review.loadFromCore();
 *   review.startReview('due'); // 'due' | 'upcoming' | 'mastered'
 *
 * @version 1.0.0
 * @depends VocabCore, Helpers, EventBus (可选), AudioManager (可选)
 */

var VocabReview = (function () {
  'use strict';

  // ==========================================================================
  // 常量与默认配置
  // ==========================================================================

  var DEFAULT_OPTIONS = {
    defaultMode: 'choice',         // 默认复习模式: 'choice' | 'spelling' | 'matching'
    batchSize: 10,                 // 每批复习单词数
    upcomingThreshold: 86400000,    // "即将到期"阈值：24小时（毫秒）
    showStats: true,               // 显示统计面板
    showReminder: true,             // 显示到期提醒
    autoAdvance: true,              // 自动进入下一题
    choiceOptionCount: 4,           // 选择题选项数
    retentionThreshold: 0.7         // 遗忘曲线保留率阈值（低于此值需复习）
  };

  /** 艾宾浩斯遗忘曲线参数 R = e^(-t/S) */
  var EBINGHAUS_BASE = Math.E;

  /** 复习模式配置 */
  var REVIEW_MODES = {
    choice: { name: '\u9009\u62E9\u9898', icon: '\uD83D\uDCCC' },
    spelling: { name: '\u62FC\u5199\u9898', icon: '\u270F\uFE0F' },
    matching: { name: '\u914D\u5BF9\u9898', icon: '\uD83E\uDDE0' }
  };

  // ==========================================================================
  // 内部状态（私有变量）
  // ==========================================================================

  var _container = null;          // 挂载容器
  var _options = {};               // 合并后的选项
  var _dom = {};                   // DOM 引用缓存
  var _isActive = false;           // 是否正在复习中
  var _currentMode = 'choice';     // 当前复习模式
  var _currentQueue = [];          // 当前复习队列
  var _currentIndex = 0;          // 当前题目索引
  var _sessionResults = [];        // 本次会话结果
  var _sessionStartTime = 0;       // 会话开始时间
  var _questionStartTime = 0;      // 当前题目开始时间

  // 统计数据
  var _stats = {
    totalReviewed: 0,
    correctCount: 0,
    incorrectCount: 0,
    totalResponseTime: 0,
    maxStreak: 0,
    currentStreak: 0,
    modeStats: {}                  // 各模式的独立统计
  };

  // ==========================================================================
  // 核心算法：SM-2 与艾宾浩斯遗忘曲线
  // ==========================================================================

  /**
   * 计算艾宾浩斯遗忘曲线的保留率
   * 公式: R(t) = e^(-t / S)
   * 其中 t 为距上次复习的时间，S 为记忆稳定性（由 SM-2 计算）
   *
   * @param {number} timeSinceLastReview - 距上次复习的毫秒数
   * @param {number} stability - 记忆稳定性参数（天）
   * @returns {number} 保留率 0~1
   */
  function calculateRetention(timeSinceLastReview, stability) {
    if (!stability || stability <= 0) return 0;

    // 将时间转换为天
    var tDays = timeSinceLastReview / (24 * 60 * 60 * 1000);
    var S = stability;

    // R = e^(-t/S)
    var retention = Math.pow(EBINGHAUS_BASE, (-tDays) / S);

    return Math.max(0, Math.min(1, retention));
  }

  /**
   * 计算建议的最佳复习间隔（基于目标保留率）
   * 反推公式: t = -S * ln(R_target)
   *
   * @param {number} stability - 记忆稳定性
   * @param {number} targetRetention - 目标保留率（默认 0.9）
   * @returns {number} 建议间隔天数
   */
  function calculateOptimalInterval(stability, targetRetention) {
    targetRetention = targetRetention || 0.9;
    if (!stability || stability <= 0) return 1;

    var tDays = -stability * Math.log(targetRetention);
    return Math.max(1, Math.round(tDays));
  }

  /**
   * 获取词汇的遗忘状态评估
   * @param {Object} wordWithProgress - 带进度信息的单词对象
   * @returns {Object} { status, retention, daysOverdue, priority }
   */
  function getForgetStatus(wordWithProgress) {
    var now = Date.now();
    var progress = wordWithProgress.progress;

    if (!progress || progress.totalAttempts === 0) {
      return { status: 'new', retention: 0, daysOverdue: 0, priority: 100 };
    }

    var lastReview = progress.lastReviewTime || now;
    var nextReview = progress.nextReviewTime || now;
    var interval = progress.interval || 1;
    var easeFactor = progress.easeFactor || 2.5;

    var timeSinceLast = now - lastReview;
    var retention = calculateRetention(timeSinceLast, interval * easeFactor);

    // 判断状态
    var status = 'mastered';
    if (nextReview <= now) {
      status = 'due';
    } else if (nextReview <= now + _options.upcomingThreshold) {
      status = 'upcoming';
    } else if (retention < _options.retentionThreshold) {
      status = 'fading';
    }

    // 计算逾期天数
    var daysOverdue = 0;
    if (nextReview < now) {
      daysOverdue = Math.floor((now - nextReview) / (24 * 60 * 60 * 1000));
    }

    // 计算优先级（逾期越久优先级越高）
    var priority = 0;
    switch (status) {
      case 'due': priority = 90 + Math.min(daysOverdue, 10); break;
      case 'upcoming': priority = 70 + (1 - retention) * 20; break;
      case 'fading': priority = 50 + (1 - retention) * 20; break;
      case 'mastered': priority = 10 + (1 - retention) * 10; break;
      default: priority = 100; break;
    }

    return {
      status: status,
      retention: retention,
      daysOverdue: daysOverdue,
      priority: priority,
      nextReview: nextReview,
      lastReview: lastReview
    };
  }

  /**
   * 构建分类复习队列
   * @param {string} category - 'due' | 'upcoming' | 'mastered' | 'all'
   * @returns {Array}
   */
  function buildQueue(category) {
    var words = [];
    if (typeof VocabCore !== 'undefined') {
      var bank = VocabCore.getWordBank();
      for (var i = 0; i < bank.length; i++) {
        var w = bank[i];
        var p = VocabCore.getProgress(w.id);
        var item = Object.assign({}, w);
        item.progress = p ? Object.assign({}, p) : null;
        var info = getForgetStatus(item);
        item.reviewInfo = info;
        words.push(item);
      }
    }

    // 按类别筛选并排序
    var filtered = words.filter(function (w) {
      if (category === 'all') return true;
      return w.reviewInfo.status === category;
    });

    // 按优先级排序
    filtered.sort(function (a, b) {
      return b.reviewInfo.priority - a.reviewInfo.priority;
    });

    return filtered.slice(0, _options.batchSize * 3); // 取足够多的词
  }

  // ==========================================================================
  // 题目生成器（不同复习模式）
  // ==========================================================================

  /**
   * 生成选择题数据
   * @param {Object} word - 当前单词
   * @param {Array} allWords - 所有单词池（用于生成干扰项）
   * @returns {Object} 题目数据
   */
  function generateChoiceQuestion(word, allWords) {
    var correctAnswer = word.meaning || '';

    // 收集干扰项（其他单词的释义）
    var distractors = [];
    var candidates = allWords.slice();
    // 打乱
    for (var ci = candidates.length - 1; ci > 0; ci--) {
      var ri = Math.floor(Math.random() * (ci + 1));
      var tmp = candidates[ci];
      candidates[ci] = candidates[ri];
      candidates[ri] = tmp;
    }

    for (var di = 0; di < candidates.length && distractors.length < (_options.choiceOptionCount - 1); di++) {
      if (candidates[di].id !== word.id && candidates[di].meaning && candidates[di].meaning !== correctAnswer) {
        distractors.push(candidates[di].meaning);
      }
    }

    // 如果干扰项不够，用一些通用错误选项补充
    while (distractors.length < (_options.choiceOptionCount - 1)) {
      distractors.push('\uFF08\u5176\u4ED6\u9009\u9879\uFF09');
    }

    // 组装选项（打乱顺序）
    var options = [{ text: correctAnswer, isCorrect: true }];
    for (var oi = 0; oi < distractors.length; oi++) {
      options.push({ text: distractors[oi], isCorrect: false });
    }
    // Fisher-Yates 打乱
    for (var si = options.length - 1; si > 0; si--) {
      var rj = Math.floor(Math.random() * (si + 1));
      var tempOpt = options[si];
      options[si] = options[rj];
      options[rj] = tempOpt;
    }

    return {
      type: 'choice',
      word: word,
      question: word.word + (word.phonetic ? ' ' + word.phonetic : ''),
      prompt: '\u8FD9\u4E2A\u5355\u8BCD\u7684\u4E2D\u6587\u91CA\u4E66\u662F\uff1F',
      options: options,
      correctIndex: -1 // 需要查找
    };
  }

  /**
   * 生成拼写题数据
   * @param {Object} word
   * @returns {Object}
   */
  function generateSpellingQuestion(word) {
    return {
      type: 'spelling',
      word: word,
      question: word.meaning || '',
      prompt: '\u8BF7\u6839\u636E\u4E2D\u6587\u91CA\u4E49\u62FC\u5199\u82F1\u6587\u5355\u8BCD',
      correctAnswer: word.word || '',
      hint: word.phonetic || ''
    };
  }

  /**
   * 生成配对题数据
   * @param {Object} word
   * @param {Array} allWords
   * @returns {Object}
   */
  function generateMatchingQuestion(word, allWords) {
    // 找 3 个其他单词作为配对项
    var others = [];
    var shuffled = allWords.slice();
    for (var mi = shuffled.length - 1; mi > 0; mi--) {
      var rr = Math.floor(Math.random() * (mi + 1));
      var tt = shuffled[mi];
      shuffled[mi] = shuffled[rr];
      shuffled[rr] = tt;
    }

    for (var k = 0; k < shuffled.length && others.length < 3; k++) {
      if (shuffled[k].id !== word.id) {
        others.push(shuffled[k]);
      }
    }

    var pairs = [{ english: word.word, chinese: word.meaning }];
    for (var n = 0; n < others.length; n++) {
      pairs.push({ english: others[n].word, chinese: others[n].meaning });
    }

    // 打乱中文端
    var shuffledChinese = pairs.map(function (p) { return p.chinese; });
    for (var sci = shuffledChinese.length - 1; sci > 0; sci--) {
      var src = Math.floor(Math.random() * (sci + 1));
      var tmpC = shuffledChinese[sci];
      shuffledChinese[sci] = shuffledChinese[src];
      shuffledChinese[src] = tmpC;
    }

    return {
      type: 'matching',
      word: word,
      prompt: '\u5C06\u82F1\u6587\u5355\u8BCD\u4E0E\u6B63\u786E\u7684\u4E2D\u6587\u91CA\u4E49\u8FDE\u63A5\u8D77\u6765',
      pairs: pairs,
      shuffledChinese: shuffledChinese
    };
  }

  // ==========================================================================
  // DOM 渲染方法
  // ==========================================================================

  /**
   * 渲染复习主界面
   */
  function renderMainView() {
    if (!_dom.root) return;

    var html =
      '<div style="max-width:700px;margin:0 auto;padding:20px;' +
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;">' +

      // ===== 顶部概览栏 =====
      '<div id="vr-overview" style="display:flex;gap:16px;margin-bottom:24px;flex-wrap:wrap;">' +
      renderOverviewCards() +
      '</div>' +

      // ===== 模式选择 =====
      '<div id="vr-mode-bar" style="margin-bottom:20px;">' +
      '<div style="font-size:15px;font-weight:600;color:#374151;margin-bottom:10px;">\u9009\u62E9\u590D\u4E60\u6A21\u5F0F</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;" id="vr-mode-buttons">' +
      renderModeButtons() +
      '</div></div>' +

      // ===== 开始按钮区 =====
      '<div id="vr-start-area" style="text-align:center;padding:30px;' +
      'background:#f8fafc;border-radius:14px;border:1px solid #e5e7eb;">' +
      '<button id="vr-start-btn" style="padding:14px 36px;font-size:16px;font-weight:600;' +
      'border:none;border-radius:12px;background:#4f46e5;color:#fff;cursor:pointer;' +
      'transition:transform 0.2s ease,box-shadow 0.2s ease;">' +
      '\u25B6 \u5F00\u59CB\u590D\u4E60</button>' +
      '<p id="vr-queue-info" style="margin-top:14px;font-size:13px;color:#64748b;"></p>' +
      '</div>' +

      // ===== 复习区域（初始隐藏）=====
      '<div id="vr-review-area" style="display:none;">' +
      '<div id="vr-question-container" style="margin-bottom:20px;"></div>' +
      '<div id="vr-answer-area"></div>' +
      '<div id="vr-review-nav" style="display:flex;justify-content:center;gap:12px;margin-top:20px;">' +
      '<button id="vr-skip-btn" style="padding:10px 22px;border:1px solid #e2e8f0;' +
      'border-radius:8px;background:#fff;color:#94a3b8;cursor:pointer;font-size:14px;">' +
      '\u8DF3\u8FC7</button>' +
      '<button id="vr-next-btn" style="padding:10px 28px;border:none;' +
      'border-radius:8px;background:#4f46e5;color:#fff;cursor:pointer;font-size:14px;' +
      'font-weight:500;display:none;">\u4E0B\u4E00\u9898 \u203A</button>' +
      '</div></div>' +

      // ===== 统计面板 =====
      '<div id="vr-stats-panel" style="display:none;margin-top:24px;padding:18px;' +
      'background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;">' +
      '<div style="font-size:15px;font-weight:600;color:#166534;margin-bottom:12px;">' +
      '\uD83D\uDCCA \u590D\u4E60\u7EDF\u8BA1</div>' +
      '<div id="vr-stats-content" style="display:flex;gap:20px;flex-wrap:wrap;"></div>' +
      '</div>' +

      '</div>';

    _dom.root.innerHTML = html;

    // 缓存关键元素引用
    _dom.overviewEl = document.getElementById('vr-overview');
    _dom.modeButtons = document.getElementById('vr-mode-buttons');
    _dom.startArea = document.getElementById('vr-start-area');
    _dom.startBtn = document.getElementById('vr-start-btn');
    _dom.queueInfo = document.getElementById('vr-queue-info');
    _dom.reviewArea = document.getElementById('vr-review-area');
    _dom.questionContainer = document.getElementById('vr-question-container');
    _dom.answerArea = document.getElementById('vr-answer-area');
    _dom.skipBtn = document.getElementById('vr-skip-btn');
    _dom.nextBtn = document.getElementById('vr-next-btn');
    _dom.statsPanel = document.getElementById('vr-stats-panel');
    _dom.statsContent = document.getElementById('vr-stats-content');

    bindMainEvents();
    refreshOverview();
  }

  /**
   * 渲染顶部概览卡片
   * @returns {string} HTML 字符串
   */
  function renderOverviewCards() {
    var dueCount = 0;
    var upcomingCount = 0;
    var masteredCount = 0;

    if (typeof VocabCore !== 'undefined') {
      var bank = VocabCore.getWordBank();
      for (var i = 0; i < bank.length; i++) {
        var p = VocabCore.getProgress(bank[i].id);
        var item = { progress: p };
        var info = getForgetStatus(item);
        if (info.status === 'due') dueCount++;
        else if (info.status === 'upcoming') upcomingCount++;
        else masteredCount++;
      }
    }

    return [
      renderOverviewCard('\u23F0 \u5230\u671F\u590D\u4E60', dueCount, '#ef4444', '#fef2f2'),
      renderOverviewCard('\u23F3 \u5373\u5C06\u5230\u671F', upcomingCount, '#f59e0b', '#fffbeb'),
      renderOverviewCard('\u2705 \u5DF2\u638C\u63E1', masteredCount, '#22c55e', '#f0fdf4')
    ].join('');
  }

  /**
   * 渲染单个概览卡片
   */
  function renderOverviewCard(title, count, color, bgColor) {
    return '<div style="flex:1;min-width:140px;padding:16px;background:' + bgColor +
      ';border-radius:10px;border:1px solid ' + color + '30;text-align:center;">' +
      '<div style="font-size:28px;font-weight:700;color:' + color + ';">' + count + '</div>' +
      '<div style="font-size:13px;color:#64748b;margin-top:4px;">' + title + '</div></div>';
  }

  /**
   * 渲染模式选择按钮
   * @returns {string}
   */
  function renderModeButtons() {
    var modes = ['choice', 'spelling', 'matching'];
    var btns = '';
    for (var i = 0; i < modes.length; i++) {
      var m = modes[i];
      var cfg = REVIEW_MODES[m];
      var isActive = m === _currentMode;
      btns += '<button data-mode="' + m + '" style="padding:10px 20px;border:2px solid ' +
        (isActive ? '#4f46e5' : '#e2e8f0') + ';border-radius:10px;' +
        'background:' + (isActive ? '#4f46e5' : '#fff') + ';' +
        'color:' + (isActive ? '#fff' : '#475469') + ';' +
        'cursor:pointer;font-size:14px;font-weight:500;transition:all 0.2s ease;">' +
        cfg.icon + ' ' + cfg.name + '</button>';
    }
    return btns;
  }

  /**
   * 渲染选择题界面
   * @param {Object} question
   */
  function renderChoiceQuestion(question) {
    var html = '<div style="text-align:center;padding:24px;' +
      'background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;">' +
      '<div style="font-size:13px;color:#94a3b8;margin-bottom:8px;">' +
      (_currentIndex + 1) + ' / ' + _currentQueue.length + ' \u00B7 ' +
      (REVIEW_MODES[_currentMode] ? REVIEW_MODES[_currentMode].name : '') + '</div>' +
      '<h2 style="font-size:32px;font-weight:700;color:#1e293b;margin:0 0 8px 0;">' +
      Helpers.escapeHTML(question.question) + '</h2>' +
      '<p style="color:#64748b;font-size:15px;margin:0 0 24px 0;">' +
      Helpers.escapeHTML(question.prompt) + '</p>';

    // 选项列表
    html += '<div style="display:flex;flex-direction:column;gap:10px;max-width:480px;margin:0 auto;">';
    for (var i = 0; i < question.options.length; i++) {
      var opt = question.options[i];
      var letter = String.fromCharCode(65 + i); // A, B, C, D
      if (opt.isCorrect) question.correctIndex = i;

      html += '<button class="vr-choice-opt" data-index="' + i + '" style="' +
        'width:100%;padding:14px 18px;text-align:left;border:2px solid #e2e8f0;' +
        'border-radius:10px;background:#fff;color:#334155;font-size:15px;' +
        'cursor:pointer;transition:all 0.15s ease;display:flex;align-items:center;gap:12px;">' +
        '<span style="display:inline-flex;width:28px;height:28px;align-items:center;' +
        'justify-content:center;border-radius:50%;background:#f1f5f9;' +
        'font-weight:600;font-size:13px;color:#475469;flex-shrink:0;">' +
        letter + '</span>' +
        '<span>' + Helpers.escapeHTML(opt.text) + '</span></button>';
    }
    html += '</div></div>';

    _dom.questionContainer.innerHTML = html;

    // 绑定选项点击事件
    var optionBtns = _dom.questionContainer.querySelectorAll('.vr-choice-opt');
    for (var j = 0; j < optionBtns.length; j++) {
      (function (btn, idx) {
        btn.addEventListener('click', function () {
          handleChoiceAnswer(question, idx);
        });
      })(optionBtns[j], j);
    }
  }

  /**
   * 渲染拼写题界面
   * @param {Object} question
   */
  function renderSpellingQuestion(question) {
    var html = '<div style="text-align:center;padding:24px;' +
      'background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;">' +
      '<div style="font-size:13px;color:#94a3b8;margin-bottom:8px;">' +
      (_currentIndex + 1) + ' / ' + _currentQueue.length + ' \u00B7 ' +
      (REVIEW_MODES[_currentMode] ? REVIEW_MODES[_currentMode].name : '') + '</div>' +
      '<div style="font-size:26px;font-weight:700;color:#1e293b;margin:0 0 8px 0;">' +
      Helpers.escapeHTML(question.question) + '</div>' +
      '<p style="color:#64748b;font-size:14px;margin:0 0 6px 0;">' +
      Helpers.escapeHTML(question.prompt) + '</p>' +
      (question.hint ? '<div style="font-size:16px;color:#64748b;' +
      'font-family:\'Lucida Sans Unicode\',sans-serif;margin-bottom:20px;">' +
      Helpers.escapeHTML(question.hint) + '</div>' : '') +
      '<input type="text" id="vr-spell-input" placeholder="\u8BF7\u8F93\u5165\u5355\u8BCD..." ' +
      'autocomplete="off" autocapitalize="off" spellcheck="false" style="' +
      'width:260px;padding:14px 18px;font-size:20px;border:2px solid #e2e8f0;' +
      'border-radius:10px;outline:none;text-align:center;letter-spacing:2px;' +
      'font-family:\'Courier New\',monospace;transition:border-color 0.2s ease;' +
      'box-shadow:0 0 0 3px transparent;">' +
      '<div style="margin-top:16px;">' +
      '<button id="vr-spell-submit" style="padding:10px 28px;border:none;' +
      'border-radius:8px;background:#4f46e5;color:#fff;cursor:pointer;' +
      'font-size:14px;font-weight:500;">\u786E\u8BA4</button>' +
      '</div></div>';

    _dom.questionContainer.innerHTML = html;

    var input = document.getElementById('vr-spell-input');
    var submitBtn = document.getElementById('vr-spell-submit');

    if (input) {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') handleSpellingAnswer(question);
      });
      input.focus();
    }
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        handleSpellingAnswer(question);
      });
    }
  }

  /**
   * 渲染配对题界面
   * @param {Object} question
   */
  function renderMatchingQuestion(question) {
    var html = '<div style="text-align:center;padding:24px;' +
      'background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;">' +
      '<div style="font-size:13px;color:#94a3b8;margin-bottom:8px;">' +
      (_currentIndex + 1) + ' / ' + _currentQueue.length + ' \u00B7 ' +
      (REVIEW_MODES[_currentMode] ? REVIEW_MODES[_currentMode].name : '') + '</div>' +
      '<p style="color:#475469;font-size:15px;margin:0 0 20px 0;">' +
      Helpers.escapeHTML(question.prompt) + '</p>' +
      '<div style="display:flex;gap:24px;justify-content:center;flex-wrap:wrap;">' +
      '<div><div style="font-size:12px;color:#94a3b8;margin-bottom:8px;' +
      'font-weight:600;">\u82F1\u6587</div><div id="vr-match-english" style="' +
      'display:flex;flex-direction:column;gap:8px;">';

    for (var ei = 0; ei < question.pairs.length; ei++) {
      html += '<div class="vr-match-en" data-idx="' + ei + '" style="' +
        'padding:10px 16px;border:2px solid #e2e8f0;border-radius:8px;' +
        'font-size:15px;font-weight:600;cursor:pointer;transition:all 0.15s;' +
        'user-select:none;">' + Helpers.escapeHTML(question.pairs[ei].english) + '</div>';
    }
    html += '</div></div>';

    html += '<div><div style="font-size:12px;color:#94a3b8;margin-bottom:8px;' +
      'font-weight:600;">\u4E2D\u6587</div><div id="vr-match-chinese" style="' +
      'display:flex;flex-direction:column;gap:8px;">';
    for (var chi = 0; chi < question.shuffledChinese.length; chi++) {
      html += '<div class="vr-match-cn" data-chi="' + chi + '" style="' +
        'padding:10px 16px;border:2px solid #e2e8f0;border-radius:8px;' +
        'font-size:14px;cursor:pointer;transition:all 0.15s;' +
        'user-select:none;">' + Helpers.escapeHTML(question.shuffledChinese[chi]) + '</div>';
    }
    html += '</div></div></div></div>';

    _dom.questionContainer.innerHTML = html;

    // 配对交互逻辑（简化版：点击英文再点中文）
    var selectedEn = null;
    var matchedPairs = 0;
    var totalPairs = question.pairs.length;

    var enItems = _dom.questionContainer.querySelectorAll('.vr-match-en');
    var cnItems = _dom.questionContainer.querySelectorAll('.vr-match-cn');

    for (var ej = 0; ej < enItems.length; ej++) {
      (function (enEl) {
        enEl.addEventListener('click', function () {
          // 清除之前选中
          var prevSelected = _dom.questionContainer.querySelector('.vr-match-selected-en');
          if (prevSelected) {
            prevSelected.classList.remove('vr-match-selected-en');
            prevEl.style.borderColor = '#e2e8f0';
            prevEl.style.background = '#fff';
          }
          enEl.classList.add('vr-match-selected-en');
          enEl.style.borderColor = '#4f46e5';
          enEl.style.background = '#eef2ff';
          selectedEn = enEl;
        });
      })(enItems[ej]);
    }

    for (var cj = 0; cj < cnItems.length; cj++) {
      (function (cnEl) {
        cnEl.addEventListener('click', function () {
          if (!selectedEn) return;

          var enIdx = parseInt(selectedEn.dataset.idx, 10);
          var cnText = question.shuffledChinese[parseInt(cnEl.dataset.chi, 10)];
          var correctChinese = question.pairs[enIdx].chinese;

          if (cnText === correctChinese) {
            // 匹配成功
            selectedEn.style.borderColor = '#22c55e';
            selectedEn.style.background = '#f0fdf4';
            selectedEn.style.pointerEvents = 'none';
            selectedEn.classList.remove('vr-match-selected-en');

            cnEl.style.borderColor = '#22c55e';
            cnEl.style.background = '#f0fdf4';
            cnEl.style.pointerEvents = 'none';

            selectedEn = null;
            matchedPairs++;

            if (matchedPairs >= totalPairs) {
              setTimeout(function () {
                handleMatchingResult(true, question);
              }, 400);
            }
          } else {
            // 匹配失败
            cnEl.style.borderColor = '#ef4444';
            cnEl.style.background = '#fef2f2';
            setTimeout(function () {
              cnEl.style.borderColor = '#e2e8f0';
              cnEl.style.background = '#fff';
            }, 600);
          }
        });
      })(cnItems[cj]);
    }
  }

  /**
   * 显示答题反馈
   * @param {boolean} correct
   * @param {Object} question
   */
  function showAnswerFeedback(correct, question) {
    var timeTaken = Date.now() - _questionStartTime;

    var result = {
      wordId: question.word.id,
      word: question.word.word,
      mode: _currentMode,
      correct: correct,
      timeTaken: timeTaken,
      index: _currentIndex
    };
    _sessionResults.push(result);

    // 更新统计
    _stats.totalReviewed++;
    _stats.totalResponseTime += timeTaken;
    if (correct) {
      _stats.correctCount++;
      _stats.currentStreak++;
      if (_stats.currentStreak > _stats.maxStreak) {
        _stats.maxStreak = _stats.currentStreak;
      }
    } else {
      _stats.incorrectCount++;
      _stats.currentStreak = 0;
    }

    // 模式独立统计
    if (!_stats.modeStats[_currentMode]) {
      _stats.modeStats[_currentMode] = { total: 0, correct: 0 };
    }
    _stats.modeStats[_currentMode].total++;
    if (correct) _stats.modeStats[_currentMode].correct++;

    // 记录到 VocabCore
    if (typeof VocabCore !== 'undefined') {
      var quality = correct ? (_stats.currentStreak > 2 ? 5 : 3) : 0;
      VocabCore.recordAttempt(question.word.id, correct, {
        type: 'review_' + _currentMode,
        quality: quality,
        timeTaken: timeTaken
      });
    }

    // 显示反馈覆盖层
    var feedbackHtml = '<div style="text-align:center;padding:20px;' +
      'border-radius:12px;margin-top:16px;' +
      'background:' + (correct ? '#f0fdf4' : '#fef2f2') + ';' +
      'border-left:4px solid ' + (correct ? '#22c55e' : '#ef4444') + ';">' +
      '<span style="font-size:28px;">' + (correct ? '\u2705' : '\u274C') + '</span> ' +
      '<strong style="font-size:16px;' +
      'color:' + (correct ? '#166534' : '#991b1b') + ';">' +
      (correct ? '\u56DE\u7B54\u6B63\u786E!' : '\u56DE\u7B54\u9519\u8BEF') + '</strong>';

    if (!correct && question.correctAnswer) {
      feedbackHtml += '<div style="margin-top:8px;font-size:14px;color:#64748b;">' +
        '\u6B63\u786E\u7B54\u6848: <strong>' + Helpers.escapeHTML(question.correctAnswer) + '</strong></div>';
    }

    feedbackHtml += '<div style="margin-top:6px;font-size:12px;color:#94a3b8;">' +
      '\u8017\u65F6: ' + Math.round(timeTaken / 1000) + 's</div></div>';

    _dom.answerArea.innerHTML = feedbackHtml;
    _dom.answerArea.style.display = 'block';
    _dom.nextBtn.style.display = 'inline-block';
    _dom.skipBtn.style.display = 'none';

    // 更新统计显示
    updateStatsDisplay();

    // 触发事件
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('vocabreview:answered', result);
    }
  }

  /**
   * 更新统计面板显示
   */
  function updateStatsDisplay() {
    if (!_dom.statsContent || !_options.showStats) return;

    var accuracy = _stats.totalReviewed > 0
      ? Math.round((_stats.correctCount / _stats.totalReviewed) * 100)
      : 0;
    var avgTime = _stats.totalReviewed > 0
      ? Math.round(_stats.totalResponseTime / _stats.totalReviewed / 1000)
      : 0;

    _dom.statsContent.innerHTML =
      '<div style="text-align:center;"><div style="font-size:24px;font-weight:700;' +
      'color:#166534;">' + accuracy + '%</div><div style="font-size:12px;' +
      'color:#64748b;">\u6B63\u786E\u7387</div></div>' +
      '<div style="text-align:center;"><div style="font-size:20px;font-weight:600;' +
      'color:#374151;">' + _stats.correctCount + '/' + _stats.totalReviewed + '</div>' +
      '<div style="font-size:12px;color:#64748b;">\u5DF2\u590D\u4E60</div></div>' +
      '<div style="text-align:center;"><div style="font-size:18px;font-weight:600;' +
      'color:#4f46e5;">' + _stats.maxStreak + '</div>' +
      '<div style="font-size:12px;color:#64748b;">\u8FDE\u7EEAD\u6B63\u786E</div></div>' +
      '<div style="text-align:center;"><div style="font-size:16px;font-weight:500;' +
      'color:#64748b;">' + avgTime + 's</div>' +
      '<div style="font-size:12px;color:#94a3b8;">\u5747\u54CD\u5E94</div></div>';

    _dom.statsPanel.style.display = 'block';
  }

  /**
   * 刷新概览数据
   */
  function refreshOverview() {
    if (!_dom.overviewEl) return;
    _dom.overviewEl.innerHTML = renderOverviewCards();

    // 更新到期提醒
    if (_options.showReminder && _dom.queueInfo) {
      var dueCountStr = '';
      if (typeof VocabCore !== 'undefined') {
        var bank = VocabCore.getWordBank();
        var dueNum = 0;
        for (var i = 0; i < bank.length; i++) {
          var p = VocabCore.getProgress(bank[i].id);
          var it = { progress: p };
          if (getForgetStatus(it).status === 'due') dueNum++;
        }
        if (dueNum > 0) {
          dueCountStr = '\uF017 \u60A8\u6709 ' + dueNum + ' \u4E2A\u5355\u8BCD\u5DF2\u5230\u590D\u4E60\u65F6\u95F4!';
        }
      }
      _dom.queueInfo.textContent = dueCountStr;
      _dom.queueInfo.style.color = dueNumStr ? '#dc2626' : '#64748b';
      _dom.queueInfo.style.fontWeight = dueNumStr ? '600' : 'normal';
    }
  }

  /**
   * 加载当前题目
   */
  function loadCurrentQuestion() {
    if (_currentIndex >= _currentQueue.length) {
      finishReviewSession();
      return;
    }

    var word = _currentQueue[_currentIndex];
    _questionStartTime = Date.now();
    _dom.answerArea.style.display = 'none';
    _dom.nextBtn.style.display = 'none';
    _dom.skipBtn.style.display = 'inline-block';

    var allWords = typeof VocabCore !== 'undefined' ? VocabCore.getWordBank() : [];

    switch (_currentMode) {
      case 'choice':
        renderChoiceQuestion(generateChoiceQuestion(word, allWords));
        break;
      case 'spelling':
        renderSpellingQuestion(generateSpellingQuestion(word));
        break;
      case 'matching':
        renderMatchingQuestion(generateMatchingQuestion(word, allWords));
        break;
      default:
        renderChoiceQuestion(generateChoiceQuestion(word, allWords));
    }
  }

  /**
   * 处理选择题答案
   */
  function handleChoiceAnswer(question, selectedIndex) {
    var correct = selectedIndex === question.correctIndex;
    showAnswerFeedback(correct, question);

    // 高亮正确/错误选项
    var opts = _dom.questionContainer.querySelectorAll('.vr-choice-opt');
    for (var i = 0; i < opts.length; i++) {
      var isCorrectOpt = parseInt(opts[i].dataset.index, 10) === question.correctIndex;
      var isSelected = i === selectedIndex;

      if (isCorrectOpt) {
        opts[i].style.borderColor = '#22c55e';
        opts[i].style.background = '#f0fdf4';
      } else if (isSelected && !isCorrectOpt) {
        opts[i].style.borderColor = '#ef4444';
        opts[i].style.background = '#fef2f2';
      }
      opts[i].style.pointerEvents = 'none';
    }
  }

  /**
   * 处理拼写答案
   */
  function handleSpellingAnswer(question) {
    var input = document.getElementById('vr-spell-input');
    if (!input) return;

    var userAnswer = input.value.trim();
    if (!userAnswer) {
      input.style.borderColor = '#ef4444';
      return;
    }

    var correct = userAnswer.toLowerCase() === (question.correctAnswer || '').toLowerCase();
    input.disabled = true;
    showAnswerFeedback(correct, question);
  }

  /**
   * 处理配对结果
   */
  function handleMatchingResult(allCorrect, question) {
    showAnswerFeedback(allCorrect, question);
  }

  /**
   * 结束复习会话
   */
  function finishReviewSession() {
    _isActive = false;
    _dom.reviewArea.style.display = 'none';
    _dom.startArea.style.display = 'block';
    _dom.startBtn.textContent = '\uD83D\uDD04 \u518D\u6765\u4E00\u8F6E';

    // 结束 VocabCore 会话
    if (typeof VocabCore !== 'undefined') {
      VocabCore.endSession();
    }

    // 显示总结
    var accuracy = _stats.totalReviewed > 0
      ? Math.round((_stats.correctCount / _stats.totalReviewed) * 100) : 0;

    _dom.startArea.innerHTML =
      '<h3 style="margin:0 0 16px 0;font-size:20px;color:#1e293b;">' +
      '\uD83C\uDF86 \u590D\u4E60\u5B8C\u6210!</h3>' +
      '<div style="display:flex;justify-content:center;gap:32px;flex-wrap:wrap;">' +
      '<div style="text-align:center;"><div style="font-size:32px;font-weight:700;' +
      'color:' + (accuracy >= 80 ? '#22c55e' : accuracy >= 60 ? '#eab308' : '#ef4444') + ';">' +
      accuracy + '%</div><div style="font-size:12px;color:#64748b;">\u6B63\u786E\u7387</div></div>' +
      '<div style="text-align:center;"><div style="font-size:24px;font-weight:600;color:#374151;">' +
      _stats.correctCount + '/' + _stats.totalReviewed + '</div>' +
      '<div style="font-size:12px;color:#64748b;">\u590D\u4E60\u6570</div></div>' +
      '<div style="text-align:center;"><div style="font-size:20px;font-weight:600;color:#4f46e5;">' +
      _stats.maxStreak + '</div><div style="font-size:12px;color:#64748b;">\u6700\u957F\u8FDE\u7EEAD</div></div>' +
      '</div>';

    // 触发事件
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('vocabreview:sessionEnded', {
        results: _sessionResults,
        stats: Object.assign({}, _stats),
        accuracy: accuracy
      });
    }

    refreshOverview();
  }

  /**
   * 绑定主界面事件
   */
  function bindMainEvents() {
    // 模式切换
    if (_dom.modeButtons) {
      _dom.modeButtons.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-mode]');
        if (!btn) return;
        _currentMode = btn.dataset.mode;
        // 重新渲染按钮以更新激活状态
        _dom.modeButtons.innerHTML = renderModeButtons();
        bindMainEvents(); // 重新绑定
      });
    }

    // 开始按钮
    if (_dom.startBtn) {
      _dom.startBtn.addEventListener('click', function () {
        startReviewSession();
      });
    }

    // 下一题
    if (_dom.nextBtn) {
      _dom.nextBtn.addEventListener('click', function () {
        _currentIndex++;
        loadCurrentQuestion();
      });
    }

    // 跳过
    if (_dom.skipBtn) {
      _dom.skipBtn.addEventListener('click', function () {
        var word = _currentQueue[_currentIndex];
        _sessionResults.push({
          wordId: word.id,
          word: word.word,
          mode: _currentMode,
          correct: false,
          skipped: true,
          timeTaken: Date.now() - _questionStartTime,
          index: _currentIndex
        });
        _stats.totalReviewed++;
        _stats.incorrectCount++;
        _stats.currentStreak = 0;

        if (typeof VocabCore !== 'undefined') {
          VocabCore.recordAttempt(word.id, false, { type: 'review_skipped' });
        }

        _currentIndex++;
        loadCurrentQuestion();
      });
    }
  }

  /**
   * 启动复习会话
   */
  function startReviewSession() {
    _currentQueue = buildQueue('due');
    if (_currentQueue.length === 0) {
      _currentQueue = buildQueue('upcoming');
    }
    if (_currentQueue.length === 0) {
      _currentQueue = buildQueue('all');
    }

    if (_currentQueue.length === 0) {
      alert('\u6CA1\u6709\u53EF\u590D\u4E60\u7684\u8BCD\u6C47\u3002');
      return;
    }

    _currentIndex = 0;
    _sessionResults = [];
    _sessionStartTime = Date.now();
    _isActive = true;

    // 重置统计
    _stats = {
      totalReviewed: 0, correctCount: 0, incorrectCount: 0,
      totalResponseTime: 0, maxStreak: 0, currentStreak: 0, modeStats: {}
    };

    // 在 VocabCore 中启动会话
    if (typeof VocabCore !== 'undefined') {
      VocabCore.startSession('review_' + _currentMode);
    }

    _dom.startArea.style.display = 'none';
    _dom.reviewArea.style.display = 'block';
    _dom.statsPanel.style.display = 'none';

    loadCurrentQuestion();

    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('vocabreview:sessionStarted', {
        mode: _currentMode,
        queueSize: _currentQueue.length
      });
    }
  }

  // ==========================================================================
  // 公开 API
  // ==========================================================================

  return {

    /**
     * 初始化复习模块
     *
     * @param {Element|string} container - DOM 容器或选择器
     * @param {Object} [userOptions={}] - 用户选项
     * @returns {Object} this
     */
    init: function (container, userOptions) {
      _options = Object.assign({}, DEFAULT_OPTIONS, userOptions || {});
      _currentMode = _options.defaultMode;

      _container = typeof container === 'string'
        ? document.querySelector(container)
        : container;

      if (!_container) {
        console.error('[VocabReview] \u65E0\u6548\u7684\u5BB9\u5668\u5143\u7D20');
        return this;
      }

      _dom = {};
      renderMainView();

      return this;
    },

    /**
     * 从 VocabCore 加载数据并刷新界面
     *
     * @returns {Promise}
     */
    loadFromCore: function () {
      var self = this;
      if (typeof VocabCore === 'undefined') {
        return Promise.reject(new Error('VocabCore not available'));
      }
      return VocabCore.loadWordBank(null).then(function () {
        self.refresh();
        return VocabCore.getWordBank();
      });
    },

    /**
     * 开始指定类别的复习
     *
     * @param {string} [category='due'] - 'due' | 'upcoming' | 'mastered' | 'all'
     * @returns {Object} this
     */
    startReview: function (category) {
      category = category || 'due';
      _currentQueue = buildQueue(category);

      if (_currentQueue.length === 0) {
        if (_dom.queueInfo) {
          _dom.queueInfo.textContent = '\u8BE5\u7C7B\u522B\u6682\u65E0\u53EF\u590D\u4E60\u8BCD\u6C47';
          _dom.queueInfo.style.color = '#94a3b8';
        }
        return this;
      }

      startReviewSession();
      return this;
    },

    /**
     * 设置复习模式
     *
     * @param {string} mode - 'choice' | 'spelling' | 'matching'
     * @returns {Object} this
     */
    setMode: function (mode) {
      if (REVIEW_MODES[mode]) {
        _currentMode = mode;
        if (_dom.modeButtons) {
          _dom.modeButtons.innerHTML = renderModeButtons();
          bindMainEvents();
        }
      }
      return this;
    },

    /**
     * 刷新界面数据
     *
     * @returns {Object} this
     */
    refresh: function () {
      refreshOverview();
      return this;
    },

    /**
     * 获取到期复习数量
     *
     * @returns {number}
     */
    getDueCount: function () {
      if (typeof VocabCore === 'undefined') return 0;
      var bank = VocabCore.getWordBank();
      var count = 0;
      for (var i = 0; i < bank.length; i++) {
        var p = VocabCore.getProgress(bank[i].id);
        var it = { progress: p };
        if (getForgetStatus(it).status === 'due') count++;
      }
      return count;
    },

    /**
     * 获取各状态的词汇数量
     *
     * @returns {Object} { due, upcoming, mastered, new }
     */
    getStatusCounts: function () {
      var result = { due: 0, upcoming: 0, mastered: 0, new: 0 };
      if (typeof VocabCore === 'undefined') return result;

      var bank = VocabCore.getWordBank();
      for (var i = 0; i < bank.length; i++) {
        var p = VocabCore.getProgress(bank[i].id);
        var it = { progress: p };
        var s = getForgetStatus(it).status;
        if (s === 'due') result.due++;
        else if (s === 'upcoming') result.upcoming++;
        else if (s === 'mastered') result.mastered++;
        else result.new++;
      }
      return result;
    },

    /**
     * 获取当前会话统计数据
     *
     * @returns {Object}
     */
    getSessionStats: function () {
      var accuracy = _stats.totalReviewed > 0
        ? Math.round((_stats.correctCount / _stats.totalReviewed) * 100) : 0;
      var avgTime = _stats.totalReviewed > 0
        ? Math.round(_stats.totalResponseTime / _stats.totalReviewed / 1000) : 0;

      return Object.assign({}, _stats, {
        accuracy: accuracy,
        averageTimeSec: avgTime,
        sessionDuration: _sessionStartTime ? Date.now() - _sessionStartTime : 0
      });
    },

    /**
     * 获取本次会话结果详情
     *
     * @returns {Array}
     */
    getResults: function () {
      return _sessionResults.slice();
    },

    /**
     * 是否正在复习中
     *
     * @returns {boolean}
     */
    isActive: function () {
      return _isActive;
    },

    /**
     * 计算指定单词的记忆保留率（公开 API）
     *
     * @param {string} wordId
     * @returns {number} 保留率 0~1
     */
    getRetention: function (wordId) {
      if (typeof VocabCore === 'undefined') return 0;
      var progress = VocabCore.getProgress(wordId);
      if (!progress || !progress.lastReviewTime) return 0;
      return calculateRetention(
        Date.now() - progress.lastReviewTime,
        (progress.interval || 1) * (progress.easeFactor || 2.5)
      );
    },

    /**
     * 销毁实例
     */
    destroy: function () {
      _isActive = false;
      if (_dom.root && _dom.root.parentNode) _dom.root.remove();
      _container = null;
      _dom = {};
      _currentQueue = [];
    }
  };
})();
