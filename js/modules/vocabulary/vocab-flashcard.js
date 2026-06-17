/**
 * VocabFlashcard - 单词卡片学习模块
 *
 * 提供交互式闪卡学习界面，支持卡片翻转动画、左右滑动切换、
 * 掌握度标记、TTS发音播放、进度条显示和自动播放模式。
 * 依赖 VocabCore 获取词汇数据和学习进度。
 *
 * 功能特性:
 *   - 3D 翻转动画（正面：英文/音标，背面：中文释义/例句）
 *   - 左右滑动/按钮切换卡片（支持触摸手势）
 *   - 标记"认识"/"不认识"，实时更新掌握度
 *   - Web Speech API TTS 发音播放
 *   - 卡片进度条（当前第几张 / 总共多少张）
 *   - 自动播放模式（可配置间隔时间）
 *   - 键盘快捷键支持（空格翻转，左右箭头切换）
 *
 * 使用方式:
 *   var flashcard = VocabFlashcard.init(container, options);
 *   flashcard.loadWords(wordList);
 *   flashcard.start();
 *
 * @version 2.0.0
 * @depends VocabCore, Helpers, EventBus (可选), AudioManager (可选)
 */

var VocabFlashcard = (function () {
  'use strict';

  // ==========================================================================
  // 常量与默认配置
  // ==========================================================================

  /** 默认选项配置 */
  var DEFAULT_OPTIONS = {
    autoPlay: false,              // 是否自动播放
    autoPlayInterval: 3000,       // 自动播放间隔（毫秒）
    showPhonetic: true,           // 显示音标
    showExample: true,            // 显示例句
    showProgress: true,           // 显示进度条
    showMasteryBadge: true,       // 显示掌握度徽章
    flipOnTap: true,              // 点击翻转
    flipOnSpace: true,            // 空格键翻转
    swipeEnabled: true,           // 启用滑动切换
    animationDuration: 400,       // 动画时长（毫秒）
    frontBgColor: '#4f46e5',      // 正面背景色
    backBgColor: '#ffffff',       // 背面背景色
    frontTextColor: '#ffffff',    // 正面文字颜色
    backTextColor: '#1e293b',     // 背面文字颜色
    accentColor: '#7c3aed',       // 强调色
    cardWidth: '360px',           // 卡片宽度
    cardHeight: '280px'           // 卡片高度
  };

  /** 触摸滑动阈值 */
  var SWIPE_THRESHOLD = 50;
  /** 触摸最大时间判定为点击 */
  var TAP_MAX_DURATION = 300;

  // ==========================================================================
  // 内部状态（私有变量）
  // ==========================================================================

  var _container = null;          // 挂载容器 DOM
  var _options = {};               // 合并后的选项
  var _words = [];                 // 当前词汇队列
  var _currentIndex = 0;           // 当前卡片索引
  var _isFlipped = false;          // 当前是否已翻转
  var _isActive = false;           // 是否处于活动状态
  var _autoPlayTimer = null;       // 自动播放定时器
  var _isAutoPlaying = false;      // 自动播放中标志
  var _dom = {};                   // 缓存的 DOM 引用
  var _touchStartX = 0;            // 触摸起始 X 坐标
  var _touchStartY = 0;            // 触摸起始 Y 坐标
  var _touchStartTime = 0;         // 触摸开始时间
  var _sessionResults = [];        // 本次会话结果记录

  // ==========================================================================
  // 内部辅助函数
  // ==========================================================================

  /**
   * 获取当前单词数据
   * @returns {Object|null} 当前单词对象
   */
  function getCurrentWord() {
    if (_currentIndex >= 0 && _currentIndex < _words.length) {
      return _words[_currentIndex];
    }
    return null;
  }

  /**
   * 使用 Web Speech API 播放发音
   * @param {string} text - 要朗读的文本
   */
  function speakText(text) {
    if (!text) return;

    // 优先使用 AudioManager
    if (typeof AudioManager !== 'undefined' && AudioManager.speak) {
      AudioManager.speak(text);
      return;
    }

    // 回退到原生 Web Speech API
    if ('speechSynthesis' in window) {
      // 取消之前的朗读
      window.speechSynthesis.cancel();

      var utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  }

  /**
   * 更新进度条显示
   */
  function updateProgressBar() {
    if (!_options.showProgress || !_dom.progressBar || !_dom.progressFill) return;

    var total = _words.length;
    var current = total > 0 ? _currentIndex + 1 : 0;
    var percent = total > 0 ? ((current / total) * 100) : 0;

    _dom.progressFill.style.width = percent + '%';
    if (_dom.progressText) {
      _dom.progressText.textContent = current + ' / ' + total;
    }
  }

  /**
   * 更新掌握度徽章显示
   */
  function updateMasteryBadge() {
    if (!_options.showMasteryBadge || !_dom.masteryBadge) return;

    var word = getCurrentWord();
    if (!word || typeof VocabCore === 'undefined') {
      _dom.masteryBadge.style.display = 'none';
      return;
    }

    var progress = VocabCore.getProgress(word.id);
    if (progress) {
      var label = VocabCore.getMasteryLabel(progress.mastery);
      _dom.masteryBadge.textContent = label;
      _dom.masteryBadge.style.display = 'inline-block';

      // 根据掌握度设置颜色
      var colorMap = { 0: '#94a3b8', 1: '#f97316', 2: '#eab308', 3: '#3b82f6', 4: '#22c55e', 5: '#10b981' };
      _dom.masteryBadge.style.background = colorMap[progress.mastery] || '#94a3b8';
    } else {
      _dom.masteryBadge.textContent = '\u65B0\u5B66';
      _dom.masteryBadge.style.background = '#94a3b8';
      _dom.masteryBadge.style.display = 'inline-block';
    }
  }

  /**
   * 执行卡片翻转动画
   * @param {boolean} [forceFlip] - 强制翻转到的状态
   */
  function doFlip(forceFlip) {
    if (typeof forceFlip === 'boolean') {
      _isFlipped = forceFlip;
    } else {
      _isFlipped = !_isFlipped;
    }

    if (_dom.cardBody) {
      _dom.cardBody.style.transform = _isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)';
    }

    // 触发事件
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit(_isFlipped ? 'flashcard:flipped' : 'flashcard:unflipped', {
        index: _currentIndex,
        wordId: getCurrentWord() ? getCurrentWord().id : null
      });
    }
  }

  /**
   * 切换到指定索引的卡片
   * @param {number} newIndex - 目标索引
   * @param {string} direction - 切换方向 ('left' | 'right')
   */
  function switchCard(newIndex, direction) {
    if (newIndex < 0 || newIndex >= _words.length) return;

    var oldIndex = _currentIndex;
    _currentIndex = newIndex;
    _isFlipped = false;

    // 滑出滑入动画
    if (_dom.cardWrapper) {
      var offset = direction === 'left' ? -60 : 60;
      _dom.cardWrapper.style.transition = 'transform 0.25s ease, opacity 0.25s ease';
      _dom.cardWrapper.style.transform = 'translateX(' + offset + 'px)';
      _dom.cardWrapper.style.opacity = '0';

      setTimeout(function () {
        renderCardContent();
        _dom.cardWrapper.style.transform = 'translateX(' + (-offset) + 'px)';

        setTimeout(function () {
          _dom.cardWrapper.style.transform = 'translateX(0)';
          _dom.cardWrapper.style.opacity = '1';
        }, 50);
      }, 250);
    } else {
      renderCardContent();
    }

    updateProgressBar();
    updateMasteryBadge();

    // 自动播放时自动朗读
    if (_isAutoPlaying) {
      setTimeout(function () {
        var word = getCurrentWord();
        if (word) speakText(word.word);
      }, 300);
    }
  }

  /**
   * 渲染当前卡片的文本内容
   */
  function renderCardContent() {
    var word = getCurrentWord();
    if (!word) return;

    // 正面内容
    if (_dom.frontWord) _dom.frontWord.textContent = word.word || '';
    if (_dom.frontPhonetic) {
      _dom.frontPhonetic.textContent = word.phonetic || '';
      _dom.frontPhonetic.style.display = (_options.showPhonetic && word.phonetic) ? 'block' : 'none';
    }
    if (_dom.frontPos) {
      _dom.frontPos.textContent = word.pos || '';
      _dom.frontPos.style.display = word.pos ? 'inline-block' : 'none';
    }

    // 背面内容
    if (_dom.backMeaning) _dom.backMeaning.textContent = word.meaning || '';
    if (_dom.backPos) {
      _dom.backPos.textContent = word.pos ? '(' + word.pos + ')' : '';
      _dom.backPos.style.display = word.pos ? 'block' : 'none';
    }
    if (_dom.backExample) {
      _dom.backExample.style.display = (_options.showExample && word.example) ? 'block' : 'none';
      if (word.example) {
        _dom.backExample.innerHTML = '<strong>Example:</strong> ' + Helpers.escapeHTML(word.example);
      }
    }
    if (_dom.backTranslation) {
      _dom.backTranslation.style.display = (_options.showExample && word.translation) ? 'block' : 'none';
      if (word.translation) {
        _dom.backTranslation.innerHTML = '<strong>\u7FFE\u8BD1:</strong> ' + Helpers.escapeHTML(word.translation);
      }
    }

    // 重置翻转状态
    if (_dom.cardBody) {
      _dom.cardBody.style.transform = 'rotateY(0deg)';
    }
    _isFlipped = false;
  }

  /**
   * 标记当前单词的掌握情况并记录
   * @param {boolean} known - true=认识, false=不认识
   */
  function markMastery(known) {
    var word = getCurrentWord();
    if (!word) return;

    // 记录到 VocabCore
    if (typeof VocabCore !== 'undefined') {
      VocabCore.recordAttempt(word.id, known, {
        type: 'flashcard',
        sessionId: 'flashcard_' + Date.now()
      });
    }

    // 记录会话结果
    _sessionResults.push({
      wordId: word.id,
      word: word.word,
      known: known,
      timestamp: Date.now()
    });

    // 显示反馈动画
    showFeedbackOverlay(known);

    // 更新掌握度徽章
    updateMasteryBadge();

    // 触发事件
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('flashcard:marked', {
        wordId: word.id,
        known: known,
        index: _currentIndex
      });
    }
  }

  /**
   * 显示正确/错误反馈遮罩
   * @param {boolean} correct
   */
  function showFeedbackOverlay(correct) {
    if (!_dom.feedbackOverlay) return;

    _dom.feedbackOverlay.textContent = correct ? '\u2705 \u8BA4\u8BC6' : '\u274C \u4E0D\u8BA4\u8BC6';
    _dom.feedbackOverlay.style.background = correct
      ? 'rgba(34, 197, 94, 0.2)'
      : 'rgba(239, 68, 68, 0.2)';
    _dom.feedbackOverlay.style.color = correct ? '#166534' : '#991b1b';
    _dom.feedbackOverlay.style.opacity = '1';
    _dom.feedbackOverlay.style.pointerEvents = 'auto';

    setTimeout(function () {
      _dom.feedbackOverlay.style.opacity = '0';
      _dom.feedbackOverlay.style.pointerEvents = 'none';
    }, 800);
  }

  /**
   * 启动自动播放
   */
  function startAutoPlay() {
    stopAutoPlay();
    _isAutoPlaying = true;

    if (_dom.autoPlayBtn) {
      _dom.autoPlayBtn.textContent = '\u23F8 \u505C\u6B62\u64AD\u653E';
      _dom.autoPlayBtn.style.background = '#ef4444';
    }

    // 先朗读当前词
    var word = getCurrentWord();
    if (word) speakText(word.word);

    _autoPlayTimer = setInterval(function () {
      if (!_isActive) {
        stopAutoPlay();
        return;
      }

      // 翻转查看释义
      if (!_isFlipped) {
        doFlip(true);
      } else {
        // 翻回并切换到下一张
        doFlip(false);
        setTimeout(function () {
          if (_currentIndex < _words.length - 1) {
            switchCard(_currentIndex + 1, 'left');
          } else {
            // 到达最后一张，循环或停止
            stopAutoPlay();
          }
        }, 200);
      }
    }, _options.autoPlayInterval);
  }

  /**
   * 停止自动播放
   */
  function stopAutoPlay() {
    _isAutoPlaying = false;
    if (_autoPlayTimer) {
      clearInterval(_autoPlayTimer);
      _autoPlayTimer = null;
    }

    if (_dom.autoPlayBtn) {
      _dom.autoPlayBtn.textContent = '\u25B6 \u81EA\u52A8\u64AD\u653E';
      _dom.autoPlayBtn.style.background = '#4f46e5';
    }
  }

  // ==========================================================================
  // DOM 构建方法
  // ==========================================================================

  /**
   * 构建完整的闪卡学习界面 DOM 结构
   * @param {Element} container - 目标容器元素
   * @returns {Object} 缓存的 DOM 引用对象
   */
  function buildDOM(container) {
    container.innerHTML = '';

    // ===== 根容器 =====
    var root = document.createElement('div');
    root.className = 'vf-root';
    Object.assign(root.style, {
      width: '100%',
      maxWidth: '520px',
      margin: '0 auto',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      userSelect: 'none'
    });

    // ===== 顶部工具栏 =====
    var toolbar = document.createElement('div');
    toolbar.className = 'vf-toolbar';
    Object.assign(toolbar.style, {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '20px',
      padding: '0 4px'
    });

    // 左侧：进度信息
    var progressArea = document.createElement('div');
    progressArea.className = 'vf-progress-area';
    Object.assign(progressArea.style, { display: 'flex', alignItems: 'center', gap: '12px', flex: '1' });

    var progressText = document.createElement('span');
    progressText.className = 'vf-progress-text';
    progressText.textContent = '0 / 0';
    Object.assign(progressText.style, {
      fontSize: '14px',
      fontWeight: '600',
      color: '#64748b'
    });
    progressArea.appendChild(progressText);

    // 进度条
    var progressBar = document.createElement('div');
    progressBar.className = 'vf-progress-bar';
    Object.assign(progressBar.style, {
      flex: '1',
      height: '6px',
      background: '#e2e8f0',
      borderRadius: '3px',
      overflow: 'hidden',
      maxWidth: '200px'
    });

    var progressFill = document.createElement('div');
    progressFill.className = 'vf-progress-fill';
    Object.assign(progressFill.style, {
      height: '100%',
      width: '0%',
      background: 'linear-gradient(90deg, #4f46e5, #7c3aed)',
      borderRadius: '3px',
      transition: 'width 0.35s ease'
    });
    progressBar.appendChild(progressFill);
    progressArea.appendChild(progressBar);
    toolbar.appendChild(progressArea);

    // 右侧：操作按钮组
    var actionGroup = document.createElement('div');
    actionGroup.className = 'vf-action-group';
    Object.assign(actionGroup.style, { display: 'flex', gap: '8px', alignItems: 'center' });

    // 发音按钮
    var audioBtn = document.createElement('button');
    audioBtn.className = 'vf-audio-btn vf-btn';
    audioBtn.innerHTML = '\uD83D\uDDE3';
    audioBtn.title = '\u64AD\u653E\u53D1\u97F3';
    Object.assign(audioBtn.style, {
      width: '36px', height: '36px', border: 'none', borderRadius: '50%',
      background: '#f1f5f9', color: '#475469', fontSize: '16px',
      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
    });
    actionGroup.appendChild(audioBtn);

    // 自动播放按钮
    var autoPlayBtn = document.createElement('button');
    autoPlayBtn.className = 'vf-autoplay-btn vf-btn';
    autoPlayBtn.textContent = '\u25B6 \u81EA\u52A8\u64AD\u653E';
    Object.assign(autoPlayBtn.style, {
      padding: '6px 14px', border: 'none', borderRadius: '18px',
      background: '#4f46e5', color: '#fff', fontSize: '13px',
      fontWeight: '500', cursor: 'pointer', whiteSpace: 'nowrap'
    });
    actionGroup.appendChild(autoPlayBtn);

    toolbar.appendChild(actionGroup);
    root.appendChild(toolbar);

    // ===== 卡片区域 =====
    var cardArea = document.createElement('div');
    cardArea.className = 'vf-card-area';
    Object.assign(cardArea.style, {
      position: 'relative',
      perspective: '1200px',
      marginBottom: '24px'
    });

    var cardWrapper = document.createElement('div');
    cardWrapper.className = 'vf-card-wrapper';
    Object.assign(cardWrapper.style, {
      width: _options.cardWidth,
      height: _options.cardHeight,
      margin: '0 auto',
      position: 'relative'
    });

    // 卡片主体（可翻转）
    var cardBody = document.createElement('div');
    cardBody.className = 'vf-card-body';
    Object.assign(cardBody.style, {
      width: '100%', height: '100%',
      position: 'relative',
      transition: 'transform ' + _options.animationDuration + 'ms cubic-bezier(0.4, 0, 0.2, 1)',
      transformStyle: 'preserve-3d',
      borderRadius: '18px',
      boxShadow: '0 12px 40px rgba(79, 70, 229, 0.18)',
      cursor: _options.flipOnTap ? 'pointer' : 'default'
    });

    // ---- 正面 ----
    var frontFace = document.createElement('div');
    frontFace.className = 'vf-face vf-front';
    Object.assign(frontFace.style, {
      position: 'absolute', width: '100%', height: '100%',
      backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden',
      borderRadius: '18px',
      background: _options.frontBgColor,
      color: _options.frontTextColor,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '28px', boxSizing: 'border-box',
      textAlign: 'center', overflow: 'hidden'
    });

    // 正面：掌握度徽章
    var masteryBadge = document.createElement('span');
    masteryBadge.className = 'vf-mastery-badge';
    masteryBadge.textContent = '\u65B0\u5B66';
    Object.assign(masteryBadge.style, {
      position: 'absolute', top: '14px', left: '14px',
      padding: '3px 10px', borderRadius: '10px',
      fontSize: '11px', fontWeight: '600', color: '#fff',
      background: '#94a3b8', display: 'inline-block'
    });
    frontFace.appendChild(masteryBadge);

    // 正面：收藏按钮
    var favBtn = document.createElement('button');
    favBtn.className = 'vf-fav-btn';
    favBtn.innerHTML = '\u2661';
    favBtn.title = '\u6536\u85CF';
    Object.assign(favBtn.style, {
      position: 'absolute', top: '12px', right: '12px',
      background: 'none', border: 'none', fontSize: '22px',
      cursor: 'pointer', color: 'rgba(255,255,255,0.7)', padding: '2px'
    });
    frontFace.appendChild(favBtn);

    // 正面：单词
    var frontWord = document.createElement('h2');
    frontWord.className = 'vf-front-word';
    frontWord.textContent = '';
    Object.assign(frontWord.style, {
      fontSize: '42px', fontWeight: '700',
      margin: '0 0 10px 0', letterSpacing: '2px', lineHeight: '1.2'
    });
    frontFace.appendChild(frontWord);

    // 正面：音标
    var frontPhonetic = document.createElement('p');
    frontPhonetic.className = 'vf-front-phonetic';
    frontPhonetic.textContent = '';
    Object.assign(frontPhonetic.style, {
      fontSize: '18px', opacity: '0.85', margin: '0 0 12px 0',
      fontFamily: '"Lucida Sans Unicode", "Arial Unicode MS", sans-serif'
    });
    frontFace.appendChild(frontPhonetic);

    // 正面：词性标签
    var frontPos = document.createElement('span');
    frontPos.className = 'vf-front-pos';
    frontPos.textContent = '';
    Object.assign(frontPos.style, {
      display: 'inline-block', padding: '4px 14px',
      background: 'rgba(255,255,255,0.2)', borderRadius: '14px',
      fontSize: '13px', textTransform: 'lowercase'
    });
    frontFace.appendChild(frontPos);

    // 正面：提示文字
    var frontHint = document.createElement('p');
    frontHint.className = 'vf-front-hint';
    frontHint.textContent = '\u70B9\u51FB\u67E5\u770B\u91CA\u4E49';
    Object.assign(frontHint.style, {
      marginTop: 'auto', paddingTop: '24px',
      fontSize: '13px', opacity: '0.55', letterSpacing: '1px'
    });
    frontFace.appendChild(frontHint);

    cardBody.appendChild(frontFace);

    // ---- 背面 ----
    var backFace = document.createElement('div');
    backFace.className = 'vf-face vf-back';
    Object.assign(backFace.style, {
      position: 'absolute', width: '100%', height: '100%',
      backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden',
      borderRadius: '18px',
      background: _options.backBgColor,
      color: _options.backTextColor,
      transform: 'rotateY(180deg)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '28px', boxSizing: 'border-box',
      textAlign: 'center', overflow: 'hidden',
      border: '2px solid #e5e7eb'
    });

    // 背面：中文释义
    var backMeaning = document.createElement('h3');
    backMeaning.className = 'vf-back-meaning';
    backMeaning.textContent = '';
    Object.assign(backMeaning.style, {
      fontSize: '28px', fontWeight: '700', margin: '0 0 8px 0',
      color: _options.accentColor
    });
    backFace.appendChild(backMeaning);

    // 背面：词性
    var backPos = document.createElement('p');
    backPos.className = 'vf-back-pos';
    backPos.textContent = '';
    Object.assign(backPos.style, {
      fontSize: '14px', color: '#94a3b8', margin: '0 0 18px 0'
    });
    backFace.appendChild(backPos);

    // 背面：例句区域
    var exampleBox = document.createElement('div');
    exampleBox.className = 'vf-example-box';
    Object.assign(exampleBox.style, {
      width: '100%', maxWidth: '380px',
      background: '#f8fafc', borderRadius: '10px',
      padding: '14px', textAlign: 'left', marginBottom: '16px'
    });

    var backExample = document.createElement('p');
    backExample.className = 'vf-back-example';
    Object.assign(backExample.style, {
      fontSize: '14px', lineHeight: '1.7', color: '#334155',
      margin: '0 0 6px 0'
    });
    exampleBox.appendChild(backExample);

    var backTranslation = document.createElement('p');
    backTranslation.className = 'vf-back-translation';
    Object.assign(backTranslation.style, {
      fontSize: '13px', lineHeight: '1.6', color: '#64748b', margin: '0'
    });
    exampleBox.appendChild(backTranslation);
    backFace.appendChild(exampleBox);

    // 背面：发音按钮
    var backAudioBtn = document.createElement('button');
    backAudioBtn.className = 'vf-back-audio-btn';
    backAudioBtn.innerHTML = '\uD83D\uDDE3 \u518D\u64AD\u4E00\u6B21';
    Object.assign(backAudioBtn.style, {
      padding: '8px 22px', border: 'none', borderRadius: '20px',
      background: _options.accentColor, color: '#fff',
      fontSize: '14px', fontWeight: '500', cursor: 'pointer'
    });
    backFace.appendChild(backAudioBtn);

    cardBody.appendChild(backFace);

    // ---- 反馈遮罩层 ----
    var feedbackOverlay = document.createElement('div');
    feedbackOverlay.className = 'vf-feedback-overlay';
    Object.assign(feedbackOverlay.style, {
      position: 'absolute', top: '0', left: '0', right: '0', bottom: '0',
      borderRadius: '18px', display: 'flex', alignItems: 'center',
      justifyContent: 'center', fontSize: '28px', fontWeight: '700',
      zIndex: '20', opacity: '0', pointerEvents: 'none',
      transition: 'opacity 0.3s ease'
    });
    cardWrapper.appendChild(feedbackOverlay);

    cardWrapper.appendChild(cardBody);
    cardArea.appendChild(cardWrapper);
    root.appendChild(cardArea);

    // ===== 导航按钮区 =====
    var navArea = document.createElement('div');
    navArea.className = 'vf-nav-area';
    Object.assign(navArea.style, {
      display: 'flex', justifyContent: 'center', gap: '20px', alignItems: 'center'
    });

    // "不认识"按钮
    var unknownBtn = document.createElement('button');
    unknownBtn.className = 'vf-nav-btn vf-unknown-btn';
    unknownBtn.innerHTML = '\u274C \u4E0D\u8BA4\u8BC6';
    Object.assign(unknownBtn.style, {
      padding: '12px 32px', border: '2px solid #fecaca', borderRadius: '14px',
      background: '#fff', color: '#dc2626', fontSize: '15px',
      fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s ease'
    });
    navArea.appendChild(unknownBtn);

    // 上一张按钮
    var prevBtn = document.createElement('button');
    prevBtn.className = 'vf-nav-btn vf-prev-btn';
    prevBtn.innerHTML = '\u2039';
    Object.assign(prevBtn.style, {
      width: '44px', height: '44px', border: '2px solid #e2e8f0', borderRadius: '50%',
      background: '#fff', color: '#64748b', fontSize: '22px',
      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
    });
    navArea.appendChild(prevBtn);

    // 下一张按钮
    var nextBtn = document.createElement('button');
    nextBtn.className = 'vf-nav-btn vf-next-btn';
    nextBtn.innerHTML = '\u203A';
    Object.assign(nextBtn.style, {
      width: '44px', height: '44px', border: '2px solid #e2e8f0', borderRadius: '50%',
      background: '#fff', color: '#64748b', fontSize: '22px',
      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
    });
    navArea.appendChild(nextBtn);

    // "认识"按钮
    var knownBtn = document.createElement('button');
    knownBtn.className = 'vf-nav-btn vf-known-btn';
    knownBtn.innerHTML = '\u2705 \u8BA4\u8BC6';
    Object.assign(knownBtn.style, {
      padding: '12px 32px', border: '2px solid #bbf7d0', borderRadius: '14px',
      background: '#fff', color: '#16a34a', fontSize: '15px',
      fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s ease'
    });
    navArea.appendChild(knownBtn);

    root.appendChild(navArea);

    // ===== 底部快捷键提示 =====
    var hintBar = document.createElement('div');
    hintBar.className = 'vf-hint-bar';
    Object.assign(hintBar.style, {
      textAlign: 'center', marginTop: '16px', fontSize: '12px', color: '#94a3b8'
    });
    hintBar.innerHTML = '\u7A7A\u683C\u7FFB\u8F6C | \u2190\u2192\u5207\u6362 | S \u53D1\u97F3 | A \u81EA\u52A8\u64AD\u653E';
    root.appendChild(hintBar);

    container.appendChild(root);

    // 缓存所有 DOM 引用
    return {
      root: root,
      toolbar: toolbar,
      progressText: progressText,
      progressBar: progressBar,
      progressFill: progressFill,
      audioBtn: audioBtn,
      autoPlayBtn: autoPlayBtn,
      cardArea: cardArea,
      cardWrapper: cardWrapper,
      cardBody: cardBody,
      frontFace: frontFace,
      backFace: backFace,
      frontWord: frontWord,
      frontPhonetic: frontPhonetic,
      frontPos: frontPos,
      frontHint: frontHint,
      backMeaning: backMeaning,
      backPos: backPos,
      backExample: backExample,
      backTranslation: backTranslation,
      backAudioBtn: backAudioBtn,
      feedbackOverlay: feedbackOverlay,
      masteryBadge: masteryBadge,
      favBtn: favBtn,
      unknownBtn: unknownBtn,
      prevBtn: prevBtn,
      nextBtn: nextBtn,
      knownBtn: knownBtn,
      hintBar: hintBar
    };
  }

  /**
   * 绑定所有事件处理器
   */
  function bindEvents() {
    var self = this; // 引用公共 API 对象

    // --- 卡片点击翻转 ---
    if (_options.flipOnTap && _dom.cardBody) {
      _dom.cardBody.addEventListener('click', function (e) {
        // 避免点击按钮时触发翻转
        if (e.target.closest('button')) return;
        doFlip();
      });
    }

    // --- 发音按钮 ---
    if (_dom.audioBtn) {
      _dom.audioBtn.addEventListener('click', function () {
        var word = getCurrentWord();
        if (word) speakText(word.word);
      });
    }

    // --- 背面发音按钮 ---
    if (_dom.backAudioBtn) {
      _dom.backAudioBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var word = getCurrentWord();
        if (word) speakText(word.word);
      });
    }

    // --- 收藏按钮 ---
    if (_dom.favBtn) {
      _dom.favBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var word = getCurrentWord();
        if (word && typeof VocabCore !== 'undefined') {
          var isFav = VocabCore.toggleFavorite(word.id);
          _dom.favBtn.innerHTML = isFav ? '\u2665' : '\u2661';
          _dom.favBtn.style.color = isFav ? '#ef4444' : 'rgba(255,255,255,0.7)';
        }
      });
    }

    // --- 自动播放按钮 ---
    if (_dom.autoPlayBtn) {
      _dom.autoPlayBtn.addEventListener('click', function () {
        if (_isAutoPlaying) {
          stopAutoPlay();
        } else {
          startAutoPlay();
        }
      });
    }

    // --- 导航按钮 ---
    if (_dom.prevBtn) {
      _dom.prevBtn.addEventListener('click', function () {
        if (_currentIndex > 0) switchCard(_currentIndex - 1, 'right');
      });
    }

    if (_dom.nextBtn) {
      _dom.nextBtn.addEventListener('click', function () {
        if (_currentIndex < _words.length - 1) switchCard(_currentIndex + 1, 'left');
      });
    }

    // --- 认识 / 不认识 按钮 ---
    if (_dom.knownBtn) {
      _dom.knownBtn.addEventListener('click', function () {
        markMastery(true);
        // 自动翻回并进入下一张
        doFlip(false);
        setTimeout(function () {
          if (_currentIndex < _words.length - 1) {
            switchCard(_currentIndex + 1, 'left');
          }
        }, 300);
      });
    }

    if (_dom.unknownBtn) {
      _dom.unknownBtn.addEventListener('click', function () {
        markMastery(false);
        doFlip(false);
        setTimeout(function () {
          if (_currentIndex < _words.length - 1) {
            switchCard(_currentIndex + 1, 'left');
          }
        }, 300);
      });
    }

    // --- 键盘快捷键 ---
    document.addEventListener('keydown', handleKeydown);

    // --- 触摸滑动支持 ---
    if (_options.swipeEnabled && _dom.cardWrapper) {
      _dom.cardWrapper.addEventListener('touchstart', handleTouchStart, { passive: true });
      _dom.cardWrapper.addEventListener('touchend', handleTouchEnd, { passive: true });
      _dom.cardWrapper.addEventListener('touchmove', handleTouchMove, { passive: true });
    }
  }

  /**
   * 键盘事件处理
   * @param {KeyboardEvent} e
   */
  function handleKeydown(e) {
    if (!_isActive) return;

    switch (e.key) {
      case ' ':
        e.preventDefault();
        if (_options.flipOnSpace) doFlip();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (_currentIndex > 0) switchCard(_currentIndex - 1, 'right');
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (_currentIndex < _words.length - 1) switchCard(_currentIndex + 1, 'left');
        break;
      case 's':
      case 'S':
        if (!e.ctrlKey && !e.metaKey) {
          var w = getCurrentWord();
          if (w) speakText(w.word);
        }
        break;
      case 'a':
      case 'A':
        if (!e.ctrlKey && !e.metaKey) {
          if (_isAutoPlaying) stopAutoPlay(); else startAutoPlay();
        }
        break;
    }
  }

  /**
   * 触摸开始
   * @param {TouchEvent} e
   */
  function handleTouchStart(e) {
    _touchStartX = e.touches[0].clientX;
    _touchStartY = e.touches[0].clientY;
    _touchStartTime = Date.now();
  }

  /**
   * 触摸移动（用于取消点击判定）
   * @param {TouchEvent} e
   */
  function handleTouchMove(e) {
    // passive handler - 仅记录即可
  }

  /**
   * 触摸结束 - 判定滑动方向
   * @param {TouchEvent} e
   */
  function handleTouchEnd(e) {
    if (!_isActive) return;

    var touch = e.changedTouches[0];
    var deltaX = touch.clientX - _touchStartX;
    var deltaY = touch.clientY - _touchStartY;
    var elapsed = Date.now() - _touchStartTime;

    // 如果是快速轻触（点击），触发翻转
    if (elapsed < TAP_MAX_DURATION && Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10) {
      if (_options.flipOnTap) doFlip();
      return;
    }

    // 水平滑动判定（需超过阈值且垂直偏移不大）
    if (Math.abs(deltaX) > SWIPE_THRESHOLD && Math.abs(deltaY) < Math.abs(deltaX)) {
      if (deltaX > 0) {
        // 向右滑 -> 上一张
        if (_currentIndex > 0) switchCard(_currentIndex - 1, 'right');
      } else {
        // 向左滑 -> 下一张
        if (_currentIndex < _words.length - 1) switchCard(_currentIndex + 1, 'left');
      }
    }
  }

  /**
   * 解绑所有事件
   */
  function unbindEvents() {
    document.removeEventListener('keydown', handleKeydown);
    if (_dom.cardWrapper) {
      _dom.cardWrapper.removeEventListener('touchstart', handleTouchStart);
      _dom.cardWrapper.removeEventListener('touchend', handleTouchEnd);
      _dom.cardWrapper.removeEventListener('touchmove', handleTouchMove);
    }
  }

  // ==========================================================================
  // 公开 API
  // ==========================================================================

  return {

    /**
     * 初始化闪卡模块
     *
     * @param {Element|string} container - DOM 容器或选择器
     * @param {Object} [userOptions={}] - 用户自定义选项
     * @returns {Object} this（支持链式调用）
     */
    init: function (container, userOptions) {
      // 合并选项
      _options = Object.assign({}, DEFAULT_OPTIONS, userOptions || {});

      // 解析容器
      _container = typeof container === 'string'
        ? document.querySelector(container)
        : container;

      if (!_container) {
        console.error('[VocabFlashcard] \u65E0\u6548\u7684\u5BB9\u5668\u5143\u7D20');
        return this;
      }

      // 构建 DOM
      _dom = buildDOM(_container);

      // 绑定事件
      bindEvents.call(this);

      return this;
    },

    /**
     * 加载词汇数据
     *
     * @param {Array<Object>} wordList - 单词数据数组
     *   每项格式: { id, word, phonetic, pos, meaning, example, translation, cefr }
     * @returns {Object} this
     */
    loadWords: function (wordList) {
      if (!Array.isArray(wordList)) {
        console.warn('[VocabFlashcard] \u8BCD\u6C47\u6570\u636E\u5FC5\u987B\u662F\u6570\u7EC4');
        return this;
      }

      _words = wordList.slice();
      _currentIndex = 0;
      _sessionResults = [];
      _isFlipped = false;

      // 渲染第一张卡片
      renderCardContent();
      updateProgressBar();
      updateMasteryBadge();

      // 更新收藏按钮状态
      this._updateFavButton();

      return this;
    },

    /**
     * 从 VocabCore 加载词汇（便捷方法）
     *
     * @param {string} [cefrLevel] - CEFR 等级筛选
     * @param {number} [count=20] - 加载数量
     * @returns {Promise}
     */
    loadFromCore: function (cefrLevel, count) {
      var self = this;
      count = count || 20;

      if (typeof VocabCore === 'undefined') {
        console.error('[VocabFlashcard] VocabCore \u672A\u52A0\u8F7D');
        return Promise.reject(new Error('VocabCore not available'));
      }

      return VocabCore.loadWordBank(cefrLevel || null).then(function (words) {
        // 生成学习队列
        var queue = VocabCore.generateQueue(count);
        self.loadWords(queue);
        return queue;
      });
    },

    /**
     * 开始学习会话
     *
     * @returns {Object} this
     */
    start: function () {
      if (_words.length === 0) {
        console.warn('[VocabFlashcard] \u6CA1\u6709\u52A0\u8F7D\u8BCD\u6C47');
        return this;
      }

      _isActive = true;
      _currentIndex = 0;
      _sessionResults = [];
      _isFlipped = false;

      renderCardContent();
      updateProgressBar();
      updateMasteryBadge();

      // 在 VocabCore 中启动会话
      if (typeof VocabCore !== 'undefined') {
        VocabCore.startSession('flashcard');
      }

      if (typeof EventBus !== 'undefined' && EventBus.emit) {
        EventBus.emit('flashcard:started', { count: _words.length });
      }

      return this;
    },

    /**
     * 结束学习会话
     *
     * @returns {Object} 会话统计摘要
     */
    end: function () {
      _isActive = false;
      stopAutoPlay();

      // 结束 VocabCore 会话
      var sessionSummary = null;
      if (typeof VocabCore !== 'undefined') {
        sessionSummary = VocabCore.endSession();
      }

      var correctCount = _sessionResults.filter(function (r) { return r.known; }).length;
      var summary = {
        totalCount: _sessionResults.length,
        knownCount: correctCount,
        unknownCount: _sessionResults.length - correctCount,
        accuracy: _sessionResults.length > 0
          ? Math.round((correctCount / _sessionResults.length) * 100)
          : 0,
        results: _sessionResults.slice(),
        coreSession: sessionSummary
      };

      if (typeof EventBus !== 'undefined' && EventBus.emit) {
        EventBus.emit('flashcard:ended', summary);
      }

      return summary;
    },

    /**
     * 手动翻转当前卡片
     *
     * @param {boolean} [forceState] - 强制设置翻转状态
     * @returns {Object} this
     */
    flip: function (forceState) {
      doFlip(forceState);
      return this;
    },

    /**
     * 切换到上一张卡片
     *
     * @returns {Object} this
     */
    prev: function () {
      if (_currentIndex > 0) switchCard(_currentIndex - 1, 'right');
      return this;
    },

    /**
     * 切换到下一张卡片
     *
     * @returns {Object} this
     */
    next: function () {
      if (_currentIndex < _words.length - 1) switchCard(_currentIndex + 1, 'left');
      return this;
    },

    /**
     * 跳转到指定索引的卡片
     *
     * @param {number} index - 目标索引（从 0 开始）
     * @returns {Object} this
     */
    goTo: function (index) {
      index = parseInt(index, 10);
      if (isNaN(index)) return this;
      index = Math.max(0, Math.min(index, _words.length - 1));

      var direction = index > _currentIndex ? 'left' : 'right';
      switchCard(index, direction);
      return this;
    },

    /**
     * 标记当前单词为"认识"
     *
     * @returns {Object} this
     */
    markKnown: function () {
      markMastery(true);
      return this;
    },

    /**
     * 标记当前单词为"不认识"
     *
     * @returns {Object} this
     */
    markUnknown: function () {
      markMastery(false);
      return this;
    },

    /**
     * 播放当前单词发音
     *
     * @returns {Object} this
     */
    playAudio: function () {
      var word = getCurrentWord();
      if (word) speakText(word.word);
      return this;
    },

    /**
     * 启动自动播放模式
     *
     * @param {number} [interval] - 自定义间隔时间（毫秒）
     * @returns {Object} this
     */
    startAutoPlay: function (interval) {
      if (interval && interval > 0) {
        _options.autoPlayInterval = interval;
      }
      startAutoPlay();
      return this;
    },

    /**
     * 停止自动播放模式
     *
     * @returns {Object} this
     */
    stopAutoPlay: function () {
      stopAutoPlay();
      return this;
    },

    /**
     * 获取当前卡片索引
     * @returns {number}
     */
    getCurrentIndex: function () {
      return _currentIndex;
    },

    /**
     * 获取总卡片数
     * @returns {number}
     */
    getTotalCount: function () {
      return _words.length;
    },

    /**
     * 获取当前单词数据
     * @returns {Object|null}
     */
    getCurrentWord: function () {
      return getCurrentWord() ? Object.assign({}, getCurrentWord()) : null;
    },

    /**
     * 获取本次会话的结果记录
     * @returns {Array}
     */
    getSessionResults: function () {
      return _sessionResults.slice();
    },

    /**
     * 获取是否正在活动
     * @returns {boolean}
     */
    isActive: function () {
      return _isActive;
    },

    /**
     * 获取是否正在自动播放
     * @returns {boolean}
     */
    isAutoPlaying: function () {
      return _isAutoPlaying;
    },

    /**
     * 获取是否已翻转
     * @returns {boolean}
     */
    isFlipped: function () {
      return _isFlipped;
    },

    /**
     * 更新收藏按钮状态（内部使用）
     * @private
     */
    _updateFavButton: function () {
      if (!_dom.favBtn) return;
      var word = getCurrentWord();
      if (word && typeof VocabCore !== 'undefined') {
        var isFav = VocabCore.isFavorite(word.id);
        _dom.favBtn.innerHTML = isFav ? '\u2665' : '\u2661';
        _dom.favBtn.style.color = isFav ? '#ef4444' : 'rgba(255,255,255,0.7)';
      }
    },

    /**
     * 销毁实例，清理资源
     */
    destroy: function () {
      _isActive = false;
      stopAutoPlay();
      unbindEvents();

      if (_dom.root && _dom.root.parentNode) {
        _dom.root.remove();
      }

      // 重置内部状态
      _container = null;
      _dom = {};
      _words = [];
      _currentIndex = 0;
      _sessionResults = [];
    }
  };
})();
