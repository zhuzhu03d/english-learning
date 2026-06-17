/**
 * VocabSpelling - 拼写练习模块
 *
 * 提供听音拼写练习功能，用户通过播放发音来输入正确的英文单词。
 * 支持多级提示系统、逐字母拼写检查与高亮、错误统计分析，
 * 以及根据掌握度自动调整难度的智能机制。
 * 依赖 VocabCore 获取词汇数据并记录学习进度。
 *
 * 功能特性:
 *   - 听音拼写：播放 TTS 发音，用户输入单词
 *   - 提示系统：逐字母提示、显示首字母、显示单词长度
 *   - 拼写检查：逐字母对比，正确/错误颜色高亮
 *   - 错误统计：记录错误模式，支持错词重练
 *   - 难度分级：根据 VocabCore 掌握度调整提示频率和次数
 *   - 键盘快捷键支持（Enter 提交，Tab 提示）
 *
 * 使用方式:
 *   var spelling = VocabSpelling.init(container, options);
 *   spelling.loadWords(wordList);
 *   spelling.start();
 *
 * @version 2.0.0
 * @depends VocabCore, Helpers, EventBus (可选), AudioManager (可选), Animations (可选)
 */

var VocabSpelling = (function () {
  'use strict';

  // ==========================================================================
  // 常量与默认配置
  // ==========================================================================

  /** 默认选项配置 */
  var DEFAULT_OPTIONS = {
    maxHints: 3,                  // 每个单词最大提示次数
    showPhonetic: true,           // 显示音标作为辅助提示
    showMeaning: true,            // 显示中文释义
    showLengthHint: true,         // 显示下划线表示长度
    caseSensitive: false,         // 是否区分大小写
    autoAdvance: true,            // 答对/答错后自动进入下一题
    advanceDelay: 1400,           // 自动前进延迟（毫秒）
    shuffleWords: true,           // 是否打乱顺序
    showProgress: true,           // 显示进度条
    inputPlaceholder: '\u8BF7\u8F93\u5165\u82F1\u6587\u5355\u8BCD...',
    replayCount: 2,               // 初始播放发音次数
    hintPenalty: 0.3              // 使用提示对评分的惩罚系数
  };

  /** 难度等级对应的提示配置 */
  var DIFFICULTY_CONFIG = {
    // masteryLevel -> { maxHints, showFirstLetter, autoReveal }
    0: { maxHints: 4, showFirstLetter: false, autoReplay: true },     // 新学：最多4次提示
    1: { maxHints: 3, showFirstLetter: false, autoReplay: true },     // 学习中
    2: { maxHints: 2, showFirstLetter: true,  autoReplay: false },    // 熟悉
    3: { maxHints: 1, showFirstLetter: true,  autoReplay: false },    // 掌握
    4: { maxHints: 0, showFirstLetter: true,  autoReplay: false },    // 精通
    5: { maxHints: 0, showFirstLetter: true,  autoReplay: false }     // 专家
  };

  // ==========================================================================
  // 内部状态（私有变量）
  // ==========================================================================

  var _container = null;          // 挂载容器 DOM
  var _options = {};               // 合并后的选项
  var _words = [];                 // 当前练习词汇队列
  var _currentIndex = 0;          // 当前题目索引
  var _isActive = false;           // 是否处于活动状态
  var _dom = {};                   // 缓存的 DOM 引用
  var _hintsUsed = 0;              // 当前题目的已使用提示数
  var _results = [];               // 本次会话所有结果记录
  var _mistakeWords = [];          // 拼错的单词列表（用于重练）
  var _startTime = 0;              // 当前题目开始时间
  var _replayCount = 0;            // 当前题目已重播次数

  // ==========================================================================
  // 内部辅助函数
  // ==========================================================================

  /**
   * 获取当前单词数据
   * @returns {Object|null}
   */
  function getCurrentWord() {
    if (_currentIndex >= 0 && _currentIndex < _words.length) {
      return _words[_currentIndex];
    }
    return null;
  }

  /**
   * 获取当前单词在 VocabCore 中的掌握度级别
   * @param {string} wordId
   * @returns {number} 掌握度 0-5
   */
  function getMasteryLevel(wordId) {
    if (typeof VocabCore === 'undefined') return 0;
    var progress = VocabCore.getProgress(wordId);
    return progress ? progress.mastery : 0;
  }

  /**
   * 根据掌握度获取当前题目的难度配置
   * @returns {Object}
   */
  function getCurrentDifficultyConfig() {
    var word = getCurrentWord();
    if (!word) return DIFFICULTY_CONFIG[0];

    var level = getMasteryLevel(word.id);
    var config = DIFFICULTY_CONFIG[level] || DIFFICULTY_CONFIG[0];

    // 与用户选项合并（用户选项优先）
    return {
      maxHints: Math.min(config.maxHints, _options.maxHints),
      showFirstLetter: config.showFirstLetter,
      autoReplay: config.autoReplay
    };
  }

  /**
   * 使用 Web Speech API 或 AudioManager 播放发音
   * @param {string} text - 要朗读的文本
   */
  function speakText(text) {
    if (!text) return;

    if (typeof AudioManager !== 'undefined' && AudioManager.speak) {
      AudioManager.speak(text);
      return;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      var utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.85;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  }

  /**
   * 更新进度条显示
   */
  function updateProgress() {
    if (!_options.showProgress || !_dom.progressFill) return;

    var total = _words.length;
    var current = _currentIndex;
    var percent = total > 0 ? ((current / total) * 100) : 0;

    _dom.progressFill.style.width = percent + '%';
    if (_dom.progressText) {
      _dom.progressText.textContent = (current + 1) + ' / ' + total;
    }
  }

  /**
   * 生成带提示的下划线显示字符串
   * @param {string} word - 正确答案
   * @param {number} hintsUsed - 已使用提示数
   * @param {boolean} showFirst - 是否显示首字母
   * @returns {string}
   */
  function generateMaskedWord(word, hintsUsed, showFirst) {
    var len = word.length;
    var result = '';

    for (var i = 0; i < len; i++) {
      if (showFirst && i === 0) {
        result += word[i] + ' ';
      } else if (i < hintsUsed) {
        result += word[i] + ' ';
      } else {
        result += '_ ';
      }
    }

    return result.trim();
  }

  /**
   * 执行拼写检查，返回逐字母对比结果
   * @param {string} userAnswer - 用户输入
   * @param {string} correctAnswer - 正确答案
   * @returns {Array<{char: string, correct: boolean}>}
   */
  function checkSpelling(userAnswer, correctAnswer) {
    if (!_options.caseSensitive) {
      userAnswer = userAnswer.toLowerCase();
      correctAnswer = correctAnswer.toLowerCase();
    }

    var results = [];
    var maxLen = Math.max(userAnswer.length, correctAnswer.length);

    for (var i = 0; i < maxLen; i++) {
      var userChar = i < userAnswer.length ? userAnswer[i] : '';
      var correctChar = i < correctAnswer.length ? correctAnswer[i] : '';
      results.push({
        char: userChar || '',
        expected: correctChar,
        correct: userChar === correctChar,
        isExtra: i >= correctAnswer.length,
        isMissing: i >= userAnswer.length
      });
    }

    return results;
  }

  /**
   * 渲染逐字母拼写检查结果到反馈区域
   * @param {Array} checkResult - checkSpelling 的返回值
   */
  function renderSpellCheckResult(checkResult) {
    if (!_dom.spellCheckArea) return;

    _dom.spellCheckArea.innerHTML = '';
    _dom.spellCheckArea.style.display = 'block';

    var container = document.createElement('div');
    container.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin-top:10px;';

    for (var i = 0; i < checkResult.length; i++) {
      var item = checkResult[i];
      var letterBox = document.createElement('span');
      letterBox.textContent = item.char || (item.isMissing ? '?' : '');
      Object.assign(letterBox.style, {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '28px', height: '32px',
        fontSize: '18px', fontWeight: '600',
        borderRadius: '6px',
        fontFamily: '"Courier New", monospace'
      });

      if (item.isMissing) {
        letterBox.style.background = '#fef3c7';
        letterBox.style.color = '#92400e';
        letterBox.style.border = '2px dashed #f59e0b';
        letterBox.title = '\u7F3A\u5C11: ' + item.expected;
      } else if (item.isExtra) {
        letterBox.style.background = '#fee2e2';
        letterBox.style.color = '#991b1b';
        letterBox.style.border = '2px solid #ef4444';
        letterBox.style.textDecoration = 'line-through';
        letterBox.title = '\u591A\u4F59';
      } else if (item.correct) {
        letterBox.style.background = '#dcfce7';
        letterBox.color = '#166534';
        letterBox.style.border = '2px solid #22c55e';
      } else {
        letterBox.style.background = '#fee2e2';
        letterBox.style.color = '#991b1b';
        letterBox.style.border = '2px solid #ef4444';
        letterBox.title = '\u5E94\u4E3A: ' + item.expected;
      }

      container.appendChild(letterBox);
    }

    _dom.spellCheckArea.appendChild(container);
  }

  /**
   * 显示反馈消息
   * @param {boolean} isCorrect
   * @param {string} correctAnswer
   * @param {string} userAnswer
   */
  function showFeedback(isCorrect, correctAnswer, userAnswer) {
    if (!_dom.feedbackArea) return;

    _dom.feedbackArea.style.display = 'block';

    if (isCorrect) {
      _dom.feedbackArea.innerHTML =
        '<span style="font-size:20px;">\u2705</span> <strong>Correct!</strong> "' +
        Helpers.escapeHTML(userAnswer) + '"';
      _dom.feedbackArea.style.background = '#f0fdf4';
      _dom.feedbackArea.style.color = '#166534';
      _dom.feedbackArea.style.borderLeftColor = '#22c55e';

      if (typeof AudioManager !== 'undefined' && AudioManager.playCorrect) {
        AudioManager.playCorrect();
      }
    } else {
      _dom.feedbackArea.innerHTML =
        '<span style="font-size:20px;">\u274C</span> <strong>\u62FC\u5199\u9519\u8BEF</strong><br>' +
        '\u4F60\u8F93\u5165: "<em>' + Helpers.escapeHTML(userAnswer) + '</em>"<br>' +
        '\u6B63\u786E\u7B54\u6848: <strong>' + Helpers.escapeHTML(correctAnswer) + '</strong>';
      _dom.feedbackArea.style.background = '#fef2f2';
      _dom.feedbackArea.style.color = '#991b1b';
      _dom.feedbackArea.style.borderLeftColor = '#ef4444';

      if (typeof AudioManager !== 'undefined' && AudioManager.playIncorrect) {
        AudioManager.playIncorrect();
      }

      // 记录错词用于重练
      var word = getCurrentWord();
      if (word) {
        var alreadyRecorded = false;
        for (var i = 0; i < _mistakeWords.length; i++) {
          if (_mistakeWords[i].id === word.id) {
            alreadyRecorded = true;
            break;
          }
        }
        if (!alreadyRecorded) {
          _mistakeWords.push(Object.assign({}, word));
        }
      }
    }

    // 抖动动画效果
    if (!isCorrect && typeof Animations !== 'undefined' && Animations.shake) {
      Animations.shake(_dom.inputArea);
    }
  }

  /**
   * 隐藏反馈区域
   */
  function hideFeedback() {
    if (_dom.feedbackArea) _dom.feedbackArea.style.display = 'none';
    if (_dom.spellCheckArea) _dom.spellCheckArea.style.display = 'none';
  }

  /**
   * 加载指定索引的题目到界面
   * @param {number} index
   */
  function loadQuestion(index) {
    if (index < 0 || index >= _words.length) {
      finishSession();
      return;
    }

    var word = _words[index];
    _hintsUsed = 0;
    _replayCount = 0;
    _startTime = Date.now();

    var diffConfig = getCurrentDifficultyConfig();

    // 更新题目区域
    if (_dom.meaningEl) _dom.meaningEl.textContent = word.meaning || '';
    if (_dom.phoneticEl) {
      _dom.phoneticEl.textContent = word.phonetic || '';
      _dom.phoneticEl.style.display = (_options.showPhonetic && word.phonetic) ? 'block' : 'none';
    }
    if (_dom.posEl) {
      _dom.posEl.textContent = word.pos || '';
      _dom.posEl.style.display = word.pos ? 'block' : 'none';
    }

    // 更新提示显示区（下划线）
    if (_dom.hintDisplay) {
      var masked = generateMaskedWord(
        word.word || '',
        diffConfig.showFirstLetter ? 1 : 0,
        diffConfig.showFirstLetter
      );
      _dom.hintDisplay.textContent = masked;
    }

    // 重置输入框
    if (_dom.input) {
      _dom.input.value = '';
      _dom.input.disabled = false;
      _dom.input.focus();
    }

    // 更新提示按钮状态
    updateHintButton();

    // 隐藏反馈
    hideFeedback();

    // 更新进度
    updateProgress();

    // 自动播放发音
    if (diffConfig.autoReplay || _options.replayCount > 0) {
      setTimeout(function () {
        speakText(word.word);
      }, 400);
    }
  }

  /**
   * 更新提示按钮的文字和状态
   */
  function updateHintButton() {
    if (!_dom.hintBtn) return;

    var word = getCurrentWord();
    if (!word) return;

    var diffConfig = getCurrentDifficultyConfig();
    var remaining = diffConfig.maxHints - _hintsUsed;

    _dom.hintBtn.textContent =
      '\uD83D\uDCA1 \u63D0\u793A (' + _hintsUsed + '/' + diffConfig.maxHints + ')';

    if (remaining <= 0) {
      _dom.hintBtn.disabled = true;
      _dom.hintBtn.style.opacity = '0.45';
      _dom.hintBtn.style.cursor = 'not-allowed';
    } else {
      _dom.hintBtn.disabled = false;
      _dom.hintBtn.style.opacity = '1';
      _dom.hintBtn.style.cursor = 'pointer';
    }
  }

  /**
   * 提交答案进行检查
   */
  function submitAnswer() {
    if (!_isActive) return;

    var word = getCurrentWord();
    if (!word) return;

    var userAnswer = _dom.input.value.trim();
    var correctWord = word.word || '';

    // 空答案检查
    if (!userAnswer) {
      _dom.input.style.borderColor = '#ef4444';
      _dom.input.style.animation = 'shake 0.4s ease';
      setTimeout(function () {
        _dom.input.style.animation = '';
        _dom.input.style.borderColor = '#e2e8f0';
      }, 400);
      return;
    }

    // 拼写检查
    var checkResult = checkSpelling(userAnswer, correctWord);
    var isCorrect = checkResult.every(function (item) { return item.correct; });

    // 计算响应时间
    var timeTaken = Date.now() - _startTime;

    // 计算质量分数（考虑提示使用惩罚）
    var quality = isCorrect ? 3 : 0;
    if (isCorrect) {
      if (_hintsUsed === 0) quality = 5;       // 无提示完美
      else if (_hintsUsed === 1) quality = 4;   // 一次提示
      else quality = 3;                          // 多次提示
      // 时间奖励
      if (timeTaken < 5000) quality = Math.min(5, quality + 1);
    }

    // 记录结果
    var result = {
      wordId: word.id,
      word: correctWord,
      userAnswer: userAnswer,
      correct: isCorrect,
      hintsUsed: _hintsUsed,
      timeTaken: timeTaken,
      spellCheck: checkResult,
      quality: quality,
      index: _currentIndex
    };
    _results.push(result);

    // 同步到 VocabCore
    if (typeof VocabCore !== 'undefined') {
      VocabCore.recordAttempt(word.id, isCorrect, {
        type: 'spelling',
        hintsUsed: _hintsUsed,
        timeTaken: timeTaken,
        quality: quality
      });
    }

    // 显示反馈
    showFeedback(isCorrect, correctWord, userAnswer);

    // 渲染逐字母检查结果
    if (!isCorrect) {
      renderSpellCheckResult(checkResult);
    }

    // 禁用输入
    if (_dom.input) _dom.input.disabled = true;

    // 触发事件
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('spelling:answerSubmitted', result);
    }

    // 自动前进
    if (_options.autoAdvance && _isActive) {
      setTimeout(function () {
        if (_isActive) {
          _currentIndex++;
          loadQuestion(_currentIndex);
        }
      }, _options.advanceDelay);
    }
  }

  /**
   * 使用一次提示
   */
  function useHint() {
    if (!_isActive) return;

    var word = getCurrentWord();
    if (!word) return;

    var diffConfig = getCurrentDifficultyConfig();
    if (_hintsUsed >= diffConfig.maxHints) return;

    _hintsUsed++;

    // 更新下划线显示
    if (_dom.hintDisplay) {
      var masked = generateMaskedWord(word.word, _hintsUsed, diffConfig.showFirstLetter);
      _dom.hintDisplay.textContent = masked;
    }

    // 更新按钮
    updateHintButton();

    // 触发事件
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('spelling:hintUsed', {
        wordId: word.id,
        hintNumber: _hintsUsed,
        remaining: diffConfig.maxHints - _hintsUsed
      });
    }

    if (typeof AnalyticsService !== 'undefined') {
      AnalyticsService.trackVocab('spellingHint', {
        wordId: word.id,
        hintsUsed: _hintsUsed
      });
    }
  }

  /**
   * 跳过当前题目
   */
  function skipQuestion() {
    if (!_isActive) return;

    var word = getCurrentWord();
    if (!word) return;

    // 记录跳过
    _results.push({
      wordId: word.id,
      word: word.word || '',
      userAnswer: _dom.input ? _dom.input.value.trim() : '',
      correct: false,
      hintsUsed: _hintsUsed,
      skipped: true,
      timeTaken: Date.now() - _startTime,
      index: _currentIndex
    });

    // 记录到 VocabCore
    if (typeof VocabCore !== 'undefined') {
      VocabCore.recordAttempt(word.id, false, { type: 'spelling', skipped: true });
    }

    _currentIndex++;
    loadQuestion(_currentIndex);
  }

  /**
   * 重新播放当前单词发音
   */
  function replayAudio() {
    var word = getCurrentWord();
    if (word) speakText(word.word);
    _replayCount++;
  }

  /**
   * 结束本次练习会话并显示总结
   * @returns {Object} 会话统计摘要
   */
  function finishSession() {
    _isActive = false;

    var correctResults = _results.filter(function (r) { return r.correct && !r.skipped; });
    var incorrectResults = _results.filter(function (r) { return !r.correct && !r.skipped; });
    var skippedResults = _results.filter(function (r) { return r.skipped; });
    var attempted = correctResults.length + incorrectResults.length;

    var accuracy = attempted > 0 ? Math.round((correctResults.length / attempted) * 100) : 0;

    // 平均响应时间
    var totalTime = 0;
    var timedCount = 0;
    for (var i = 0; i < _results.length; i++) {
      if (_results[i].timeTaken && !_results[i].skipped) {
        totalTime += _results[i].timeTaken;
        timedCount++;
      }
    }
    var avgTime = timedCount > 0 ? Math.round(totalTime / timedCount) : 0;

    var summary = {
      totalQuestions: _results.length,
      correctCount: correctResults.length,
      incorrectCount: incorrectResults.length,
      skippedCount: skippedResults.length,
      accuracy: accuracy,
      averageTimeMs: avgTime,
      mistakeWords: _mistakeWords.slice(),
      results: _results.slice()
    };

    // 渲染总结界面
    renderSummary(summary);

    // 结束 VocabCore 会话
    if (typeof VocabCore !== 'undefined') {
      VocabCore.endSession();
    }

    // 触发事件
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('spelling:sessionEnded', summary);
    }

    return summary;
  }

  /**
   * 渲染会话总结界面
   * @param {Object} summary
   */
  function renderSummary(summary) {
    if (!_dom.wrapper) return;

    var accuracyColor = summary.accuracy >= 80 ? '#22c55e'
      : summary.accuracy >= 60 ? '#eab308' : '#ef4444';

    var html =
      '<div style="text-align:center;padding:40px 24px;">' +
      '<h3 style="margin:0 0 20px 0;font-size:22px;color:#1e293b;">\u62FC\u5199\u7EC3\u4E60\u5B8C\u6210</h3>' +

      // 准确率环形指示
      '<div style="width:120px;height:120px;border-radius:50%;border:6px solid ' + accuracyColor + ';' +
      'display:flex;align-items:center;justify-content:center;margin:0 auto 24px;' +
      'font-size:32px;font-weight:700;color:' + accuracyColor + ';">' +
      summary.accuracy + '%' +
      '</div>' +

      // 统计数据网格
      '<div style="display:flex;justify-content:center;gap:24px;margin-bottom:24px;flex-wrap:wrap;">' +
      '<div style="text-align:center;"><div style="font-size:24px;font-weight:700;color:#22c55e;">' +
      summary.correctCount + '</div><div style="font-size:13px;color:#64748b;">\u6B63\u786E</div></div>' +
      '<div style="text-align:center;"><div style="font-size:24px;font-weight:700;color:#ef4444;">' +
      summary.incorrectCount + '</div><div style="font-size:13px;color:#64748b;">\u9519\u8BEF</div></div>' +
      '<div style="text-align:center;"><div style="font-size:24px;font-weight:700;color:#94a3b8;">' +
      summary.skippedCount + '</div><div style="font-size:13px;color:#64748b;">\u8DF3\u8FC7</div></div>' +
      '<div style="text-align:center;"><div style="font-size:24px;font-weight:700;color:#4f46e5;">' +
      (summary.averageTimeMs > 0 ? Math.round(summary.averageTimems / 1000) + 's' : '-') +
      '</div><div style="font-size:13px;color:#64748b;">\u5747\u65F6</div></div>' +
      '</div>';

    // 错词重练入口
    if (summary.mistakeWords.length > 0) {
      html +=
        '<button id="vs-retry-mistakes" style="padding:10px 24px;border:2px solid #f97316;' +
        'border-radius:10px;background:#fff;color:#ea580c;font-size:14px;font-weight:600;' +
        'cursor:pointer;margin-right:10px;">' +
        '\uD83D\uDD01 \u91CD\u7EC3\u9519\u8BCD (' + summary.mistakeWords.length + ')</button>';
    }

    html += '</div>';

    _dom.wrapper.innerHTML = html;

    // 绑定重练按钮
    var retryBtn = document.getElementById('vs-retry-mistakes');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        retryMistakes();
      });
    }
  }

  /**
   * 使用之前拼错的单词重新开始一轮练习
   */
  function retryMistakes() {
    if (_mistakeWords.length === 0) return;

    _words = _mistakeWords.slice();
    _mistakeWords = [];
    _currentIndex = 0;
    _results = [];
    _isActive = true;

    // 重新构建界面
    buildDOMContent(_container);

    loadQuestion(0);

    if (typeof VocabCore !== 'undefined') {
      VocabCore.startSession('spelling_retry');
    }
  }

  // ==========================================================================
  // DOM 构建方法
  // ==========================================================================

  /**
   * 构建完整的拼写练习界面 DOM 结构
   * @param {Element} container - 目标容器元素
   * @returns {Object} 缓存的 DOM 引用对象
   */
  function buildDOMContent(container) {
    container.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'vs-wrapper';
    Object.assign(wrapper.style, {
      maxWidth: '580px',
      margin: '0 auto',
      padding: '24px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    });

    // ===== 进度条 =====
    if (_options.showProgress) {
      var progressBar = document.createElement('div');
      progressBar.className = 'vs-progress-bar';
      Object.assign(progressBar.style, {
        height: '6px',
        background: '#e2e8f0',
        borderRadius: '3px',
        marginBottom: '24px',
        overflow: 'hidden'
      });

      var progressFill = document.createElement('div');
      progressFill.className = 'vs-progress-fill';
      Object.assign(progressFill.style, {
        height: '100%',
        width: '0%',
        background: 'linear-gradient(90deg, #4f46e5, #7c3aed)',
        borderRadius: '3px',
        transition: 'width 0.35s ease'
      });
      progressBar.appendChild(progressFill);
      wrapper.appendChild(progressBar);
    }

    // ===== 进度文字 =====
    var progressTextRow = document.createElement('div');
    progressTextRow.className = 'vs-progress-text-row';
    Object.assign(progressTextRow.style, {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '16px'
    });

    var progressText = document.createElement('span');
    progressText.className = 'vs-progress-text';
    progressText.textContent = '1 / 1';
    Object.assign(progressText.style, {
      fontSize: '14px',
      fontWeight: '600',
      color: '#64748b'
    });
    progressTextRow.appendChild(progressText);

    // 发音按钮
    var audioPlayBtn = document.createElement('button');
    audioPlayBtn.className = 'vs-audio-btn';
    audioPlayBtn.innerHTML = '\uD83D\uDDE3 \u64AD\u653E\u53D1\u97F3';
    Object.assign(audioPlayBtn.style, {
      padding: '6px 14px',
      border: '1px solid #e2e8f0',
      borderRadius: '8px',
      background: '#fff',
      color: '#4f46e5',
      fontSize: '13px',
      fontWeight: '500',
      cursor: 'pointer'
    });
    progressTextRow.appendChild(audioPlayBtn);
    wrapper.appendChild(progressTextRow);

    // ===== 题目区域 =====
    var questionArea = document.createElement('div');
    questionArea.className = 'vs-question-area';
    Object.assign(questionArea.style, {
      textAlign: 'center',
      marginBottom: '24px',
      padding: '24px 20px',
      background: '#f8fafc',
      borderRadius: '14px',
      border: '1px solid #f1f5f9'
    });

    // 中文释义
    var meaningEl = document.createElement('div');
    meaningEl.className = 'vs-meaning';
    Object.assign(meaningEl.style, {
      fontSize: '24px',
      fontWeight: '700',
      color: '#1e293b',
      marginBottom: '8px'
    });
    questionArea.appendChild(meaningEl);

    // 音标
    var phoneticEl = document.createElement('div');
    phoneticEl.className = 'vs-phonetic';
    phoneticEl.style.cssText = 'font-size:17px;color:#64748b;' +
      'font-family:"Lucida Sans Unicode","Arial Unicode MS",sans-serif;margin-bottom:6px;';
    questionArea.appendChild(phoneticEl);

    // 词性
    var posEl = document.createElement('div');
    posEl.className = 'vs-pos';
    posEl.style.cssText = 'font-size:13px;color:#94a3b8;text-transform:lowercase;';
    questionArea.appendChild(posEl);

    // 下划线提示显示区
    var hintDisplay = document.createElement('div');
    hintDisplay.className = 'vs-hint-display';
    Object.assign(hintDisplay.style, {
      fontSize: '26px',
      letterSpacing: '6px',
      color: '#4f46e5',
      fontWeight: '700',
      minHeight: '44px',
      marginTop: '18px',
      fontFamily: '"Courier New", Consolas, monospace'
    });
    questionArea.appendChild(hintDisplay);

    wrapper.appendChild(questionArea);

    // ===== 输入区域 =====
    var inputArea = document.createElement('div');
    inputArea.className = 'vs-input-area';
    Object.assign(inputArea.style, {
      display: 'flex',
      gap: '10px',
      alignItems: 'stretch',
      marginBottom: '16px'
    });

    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'vs-input';
    input.placeholder = _options.inputPlaceholder;
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    Object.assign(input.style, {
      flex: '1',
      padding: '14px 18px',
      fontSize: '19px',
      border: '2px solid #e2e8f0',
      borderRadius: '10px',
      outline: 'none',
      transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
      fontFamily: '"Courier New", monospace',
      letterSpacing: '1px'
    });

    input.addEventListener('focus', function () {
      input.style.borderColor = '#4f46e5';
      input.style.boxShadow = '0 0 0 3px rgba(79, 70, 229, 0.15)';
    });

    input.addEventListener('blur', function () {
      input.style.borderColor = '#e2e8f0';
      input.style.boxShadow = 'none';
    });

    inputArea.appendChild(input);

    // 提交按钮
    var submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.className = 'vs-submit-btn';
    submitBtn.textContent = '\u786E\u8BA4';
    Object.assign(submitBtn.style, {
      padding: '14px 28px',
      fontSize: '16px',
      fontWeight: '600',
      border: 'none',
      borderRadius: '10px',
      background: '#4f46e5',
      color: '#fff',
      cursor: 'pointer',
      whiteSpace: 'nowrap'
    });
    inputArea.appendChild(submitBtn);
    wrapper.appendChild(inputArea);

    // ===== 操作按钮行 =====
    var actionsRow = document.createElement('div');
    actionsRow.className = 'vs-actions-row';
    Object.assign(actionsRow.style, {
      display: 'flex',
      justifyContent: 'space-between',
      gap: '10px'
    });

    var hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'vs-hint-btn';
    hintBtn.textContent = '\uD83D\uDCA1 \u63D0\u793A (0/' + _options.maxHints + ')';
    Object.assign(hintBtn.style, {
      padding: '8px 16px',
      fontSize: '14px',
      border: '1px solid #e2e8f0',
      borderRadius: '8px',
      background: '#fff',
      cursor: 'pointer',
      color: '#64748b',
      fontWeight: '500'
    });
    actionsRow.appendChild(hintBtn);

    var skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'vs-skip-btn';
    skipBtn.textContent = '\u8DF3\u8FC7 \u2192';
    Object.assign(skipBtn.style, {
      padding: '8px 16px',
      fontSize: '14px',
      border: '1px solid #e2e8f0',
      borderRadius: '8px',
      background: '#fff',
      cursor: 'pointer',
      color: '#94a3b8',
      fontWeight: '500'
    });
    actionsRow.appendChild(skipBtn);
    wrapper.appendChild(actionsRow);

    // ===== 反馈区域 =====
    var feedbackArea = document.createElement('div');
    feedbackArea.className = 'vs-feedback-area';
    Object.assign(feedbackArea.style, {
      marginTop: '16px',
      padding: '14px 18px',
      borderRadius: '10px',
      display: 'none',
      fontSize: '15px',
      lineHeight: '1.6',
      borderLeft: '4px solid transparent'
    });
    wrapper.appendChild(feedbackArea);

    // ===== 逐字母检查结果区域 =====
    var spellCheckArea = document.createElement('div');
    spellCheckArea.className = 'vs-spell-check-area';
    Object.assign(spellCheckArea.style, {
      marginTop: '12px',
      padding: '14px',
      borderRadius: '10px',
      display: 'none',
      background: '#fafafa',
      border: '1px solid #f1f5f9'
    });
    wrapper.appendChild(spellCheckArea);

    container.appendChild(wrapper);

    return {
      wrapper: wrapper,
      progressFill: progressFill || null,
      progressText: progressText,
      audioPlayBtn: audioPlayBtn,
      questionArea: questionArea,
      meaningEl: meaningEl,
      phoneticEl: phoneticEl,
      posEl: posEl,
      hintDisplay: hintDisplay,
      inputArea: inputArea,
      input: input,
      submitBtn: submitBtn,
      hintBtn: hintBtn,
      skipBtn: skipBtn,
      feedbackArea: feedbackArea,
      spellCheckArea: spellCheckArea
    };
  }

  /**
   * 绑定事件处理器
   */
  function bindEvents() {
    // --- 提交按钮 ---
    if (_dom.submitBtn) {
      _dom.submitBtn.addEventListener('click', function () {
        submitAnswer();
      });
    }

    // --- 输入框回车 ---
    if (_dom.input) {
      _dom.input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitAnswer();
        }
        // Tab 键触发提示
        if (e.key === 'Tab') {
          e.preventDefault();
          useHint();
        }
      });
    }

    // --- 提示按钮 ---
    if (_dom.hintBtn) {
      _dom.hintBtn.addEventListener('click', function () {
        useHint();
      });
    }

    // --- 跳过按钮 ---
    if (_dom.skipBtn) {
      _dom.skipBtn.addEventListener('click', function () {
        skipQuestion();
      });
    }

    // --- 发音按钮 ---
    if (_dom.audioPlayBtn) {
      _dom.audioPlayBtn.addEventListener('click', function () {
        replayAudio();
      });
    }
  }

  // ==========================================================================
  // 公开 API
  // ==========================================================================

  return {

    /**
     * 初始化拼写练习模块
     *
     * @param {Element|string} container - DOM 容器或选择器
     * @param {Object} [userOptions={}] - 用户自定义选项
     * @returns {Object} this（支持链式调用）
     */
    init: function (container, userOptions) {
      _options = Object.assign({}, DEFAULT_OPTIONS, userOptions || {});

      _container = typeof container === 'string'
        ? document.querySelector(container)
        : container;

      if (!_container) {
        console.error('[VocabSpelling] \u65E0\u6548\u7684\u5BB9\u5668\u5143\u7D20');
        return this;
      }

      _dom = buildDOMContent(_container);
      bindEvents();

      return this;
    },

    /**
     * 加载练习词汇
     *
     * @param {Array<Object>} wordList - 单词数据数组
     * @returns {Object} this
     */
    loadWords: function (wordList) {
      if (!Array.isArray(wordList)) {
        console.warn('[VocabSpelling] \u8BCD\u6C47\u6570\u636E\u5FC5\u987B\u662F\u6570\u7EC4');
        return this;
      }

      _words = _options.shuffleWords
        ? (typeof Helpers !== 'undefined' ? Helpers.shuffle(wordList.slice()) : wordList.slice())
        : wordList.slice();
      _currentIndex = 0;
      _results = [];
      _mistakeWords = [];

      return this;
    },

    /**
     * 从 VocabCore 加载词汇（便捷方法）
     *
     * @param {string} [cefrLevel] - CEFR 等级筛选
     * @param {number} [count=15] - 加载数量
     * @returns {Promise}
     */
    loadFromCore: function (cefrLevel, count) {
      var self = this;
      count = count || 15;

      if (typeof VocabCore === 'undefined') {
        console.error('[VocabSpelling] VocabCore \u672A\u52A0\u8F7D');
        return Promise.reject(new Error('VocabCore not available'));
      }

      return VocabCore.loadWordBank(cefrLevel || null).then(function () {
        var queue = VocabCore.generateQueue(count);
        self.loadWords(queue);
        return queue;
      });
    },

    /**
     * 开始拼写练习会话
     *
     * @returns {Object} this
     */
    start: function () {
      if (_words.length === 0) {
        console.warn('[VocabSpelling] \u6CA1\u6709\u52A0\u8F7D\u8BCD\u6C47');
        return this;
      }

      _isActive = true;
      _currentIndex = 0;
      _results = [];
      _mistakeWords = [];

      // 在 VocabCore 中启动会话
      if (typeof VocabCore !== 'undefined') {
        VocabCore.startSession('spelling');
      }

      loadQuestion(0);

      if (typeof EventBus !== 'undefined' && EventBus.emit) {
        EventBus.emit('spelling:sessionStarted', { count: _words.length });
      }

      return this;
    },

    /**
     * 手动提交当前答案
     *
     * @returns {Object} this
     */
    submit: function () {
      submitAnswer();
      return this;
    },

    /**
     * 使用一次提示
     *
     * @returns {Object} this
     */
    hint: function () {
      useHint();
      return this;
    },

    /**
     * 跳过当前题目
     *
     * @returns {Object} this
     */
    skip: function () {
      skipQuestion();
      return this;
    },

    /**
     * 重新播放发音
     *
     * @returns {Object} this
     */
    replay: function () {
      replayAudio();
      return this;
    },

    /**
     * 结束练习会话
     *
     * @returns {Object} 会话统计摘要
     */
    end: function () {
      if (_isActive) {
        return finishSession();
      }
      return this.getStats();
    },

    /**
     * 获取当前会话统计数据
     *
     * @returns {Object}
     */
    getStats: function () {
      var correct = _results.filter(function (r) { return r.correct && !r.skipped; }).length;
      var incorrect = _results.filter(function (r) { return !r.correct && !r.skipped; }).length;
      var skipped = _results.filter(function (r) { return r.skipped; }).length;
      var attempted = correct + incorrect;

      return {
        total: _results.length,
        correct: correct,
        incorrect: incorrect,
        skipped: skipped,
        accuracy: attempted > 0 ? Math.round((correct / attempted) * 100) : 0,
        remaining: _words.length - _currentIndex,
        mistakeCount: _mistakeWords.length,
        currentIndex: _currentIndex
      };
    },

    /**
     * 获取当前会话的所有结果详情
     *
     * @returns {Array}
     */
    getResults: function () {
      return _results.slice();
    },

    /**
     * 获取错词列表
     *
     * @returns {Array}
     */
    getMistakeWords: function () {
      return _mistakeWords.slice();
    },

    /**
     * 获取当前是否处于活动状态
     *
     * @returns {boolean}
     */
    isActive: function () {
      return _isActive;
    },

    /**
     * 获取当前题目索引
     *
     * @returns {number}
     */
    getCurrentIndex: function () {
      return _currentIndex;
    },

    /**
     * 获取总题目数
     *
     * @returns {number}
     */
    getTotalCount: function () {
      return _words.length;
    },

    /**
     * 销毁实例，清理资源
     */
    destroy: function () {
      _isActive = false;
      if (_dom.wrapper && _dom.wrapper.parentNode) {
        _dom.wrapper.remove();
      }
      _container = null;
      _dom = {};
      _words = [];
      _results = [];
      _mistakeWords = [];
    }
  };
})();
