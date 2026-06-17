/**
 * VocabSearch - 词汇搜索模块
 *
 * 提供高性能的词汇搜索功能，支持实时搜索（debounce）、
 * 多字段匹配（英文/中文/音标）、搜索建议自动补全、
 * 搜索历史记录、高级筛选以及搜索结果高亮。
 * 依赖 VocabCore 获取词汇数据源。
 *
 * 功能特性:
 *   - 实时搜索，300ms 防抖延迟
 *   - 支持英文单词/中文释义/音标三字段搜索
 *   - 搜索建议下拉列表与自动补全
 *   - 本地搜索历史记录（最多保存 50 条）
 *   - 高级搜索：词性筛选、CEFR 难度范围、标签过滤
 *   - 搜索结果中高亮显示匹配的关键词
 *
 * 使用方式:
 *   var search = VocabSearch.init(container, options);
 *   search.setDataSource(wordList);
 *   search.onResult(function(results) { ... });
 *
 * @version 1.0.0
 * @depends VocabCore, Helpers, EventBus (可选)
 */

var VocabSearch = (function () {
  'use strict';

  // ==========================================================================
  // 常量与默认配置
  // ==========================================================================

  var DEFAULT_OPTIONS = {
    debounceDelay: 300,           // 搜索防抖延迟（毫秒）
    maxSuggestions: 8,            // 最大建议条数
    maxHistoryItems: 50,          // 最大历史记录数
    highlightColor: '#f59e0b',    // 高亮颜色
    highlightBg: '#fef3c7',       // 高亮背景色
    showHistory: true,            // 显示搜索历史
    showSuggestions: true,         // 显示搜索建议
    enableAdvanced: true,          // 启用高级搜索
    minQueryLength: 1,            // 最小查询长度触发搜索
    onResult: null                // 结果回调 function(results) {}
  };

  /** 搜索历史存储键名 */
  var HISTORY_STORAGE_KEY = 'vocab_search_history';

  // ==========================================================================
  // 内部状态（私有变量）
  // ==========================================================================

  var _container = null;          // 挂载容器
  var _options = {};               // 合并后的选项
  var _dataSource = [];            // 数据源（词汇数组）
  var _dom = {};                   // DOM 引用缓存
  var _debounceTimer = null;       // 防抖定时器
  var _searchHistory = [];         // 搜索历史记录
  var _currentQuery = '';          // 当前搜索关键词
  var _lastResults = [];           // 最近一次的搜索结果
  var _resultCallback = null;      // 外部结果回调

  // ==========================================================================
  // 内部辅助函数
  // ==========================================================================

  /**
   * 加载搜索历史（从 localStorage）
   */
  function loadHistory() {
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(HISTORY_STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) _searchHistory = parsed;
        }
      }
    } catch (e) {
      _searchHistory = [];
    }
  }

  /**
   * 保存搜索历史到 localStorage
   */
  function saveHistory() {
    try {
      if (typeof localStorage !== 'undefined') {
        // 只保留最近 N 条
        var trimmed = _searchHistory.slice(0, _options.maxHistoryItems);
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
      }
    } catch (e) {}
  }

  /**
   * 添加一条搜索历史记录
   * @param {string} query
   */
  function addHistory(query) {
    query = query.trim();
    if (!query) return;

    // 移除重复项（将已有的提到最前面）
    var idx = _searchHistory.indexOf(query);
    if (idx !== -1) {
      _searchHistory.splice(idx, 1);
    }

    // 插入到最前面
    _searchHistory.unshift(query);

    // 截断
    if (_searchHistory.length > _options.maxHistoryItems) {
      _searchHistory.length = _options.maxHistoryItems;
    }

    saveHistory();
  }

  /**
   * 执行搜索操作
   * @param {string} query - 搜索关键词
   * @param {Object} [advancedFilters] - 高级筛选条件
   * @returns {Array} 匹配结果数组
   */
  function performSearch(query, advancedFilters) {
    if (!query || query.length < _options.minQueryLength) {
      return [];
    }

    var q = query.toLowerCase().trim();
    advancedFilters = advancedFilters || {};

    var results = [];

    for (var i = 0; i < _dataSource.length; i++) {
      var word = _dataSource[i];
      var matchScore = 0;
      var matchFields = {};

      // 英文单词匹配
      var wordLower = (word.word || '').toLowerCase();
      if (wordLower.indexOf(q) !== -1) {
        matchScore += 10;
        // 完全前缀匹配加分
        if (wordLower.indexOf(q) === 0) matchScore += 5;
        // 完全匹配最高分
        if (wordLower === q) matchScore += 50;
        matchFields.word = true;
      }

      // 中文释义匹配
      if (word.meaning && word.meaning.indexOf(q) !== -1) {
        matchScore += 8;
        matchFields.meaning = true;
      }

      // 音标匹配
      if (word.phonetic && word.phonetic.toLowerCase().indexOf(q) !== -1) {
        matchScore += 3;
        matchFields.phonetic = true;
      }

      // 有匹配才加入结果
      if (matchScore > 0) {
        // 应用高级筛选
        if (!passesAdvancedFilter(word, advancedFilters)) continue;

        results.push({
          word: word,
          score: matchScore,
          matchFields: matchFields,
          highlighted: buildHighlightedWord(word, q)
        });
      }
    }

    // 按匹配分数降序排列
    results.sort(function (a, b) { return b.score - a.score; });

    return results;
  }

  /**
   * 检查单词是否通过高级筛选条件
   * @param {Object} word
   * @param {Object} filters
   * @returns {boolean}
   */
  function passesAdvancedFilter(word, filters) {
    if (!filters || Object.keys(filters).length === 0) return true;

    // 词性筛选
    if (filters.pos && word.pos !== filters.pos) return false;

    // CEFR 等级范围筛选
    if (filters.cefrMin || filters.cefrMax) {
      var cefrOrder = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };
      var level = cefrOrder[word.cefr] || 0;
      var minLevel = filters.cefrMin ? (cefrOrder[filters.cefrMin] || 0) : 0;
      var maxLevel = filters.cefrMax ? (cefrOrder[filters.cefrMax] || 99) : 99;
      if (level < minLevel || level > maxLevel) return false;
    }

    // 标签筛选
    if (filters.tags && filters.tags.length > 0) {
      var wordTags = word.tags || [];
      var hasTag = false;
      for (var t = 0; t < filters.tags.length; t++) {
        if (wordTags.indexOf(filters.tags[t]) !== -1) {
          hasTag = true;
          break;
        }
      }
      if (!hasTag) return false;
    }

    // 掌握度范围筛选
    if (typeof VocabCore !== 'undefined' && (filters.masteryMin !== undefined || filters.masteryMax !== undefined)) {
      var progress = VocabCore.getProgress(word.id);
      var mastery = progress ? progress.mastery : 0;
      if (filters.masteryMin !== undefined && mastery < filters.masteryMin) return false;
      if (filters.masteryMax !== undefined && mastery > filters.masteryMax) return false;
    }

    return true;
  }

  /**
   * 构建带高亮的单词数据副本
   * @param {Object} word - 原始单词数据
   * @param {string} query - 搜索关键词
   * @returns {Object} 带高亮标记的数据
   */
  function buildHighlightedWord(word, query) {
    var q = query.toLowerCase();
    var result = Object.assign({}, word);

    // 高亮单词中的匹配部分
    if (word.word) {
      result.wordHighlighted = highlightText(word.word, q);
    }

    // 高亮释义中的匹配部分
    if (word.meaning) {
      result.meaningHighlighted = highlightText(word.meaning, query); // 中文不转小写
    }

    // 高亮音标中的匹配部分
    if (word.phonetic) {
      result.phoneticHighlighted = highlightText(word.phonetic, q);
    }

    return result;
  }

  /**
   * 在文本中高亮所有匹配的关键词
   * @param {string} text - 原始文本
   * @param {string} query - 搜索关键词
   * @returns {string} 带 HTML 高亮标记的文本
   */
  function highlightText(text, query) {
    if (!text || !query) return Helpers.escapeHTML(text || '');

    var escaped = Helpers.escapeHTML(text);
    var qEscaped = Helpers.escapeHTML(query);

    // 使用正则进行全局替换（不区分大小写的部分需要特殊处理）
    try {
      var regex = new RegExp('(' + escapeRegExp(qEscaped) + ')', 'gi');
      return escaped.replace(regex,
        '<mark style="background:' + _options.highlightBg + ';' +
        'color:#92400e;border-radius:2px;padding:0 2px;' +
        'font-weight:600;">$1</mark>'
      );
    } catch (e) {
      return escaped;
    }
  }

  /**
   * 转义正则表达式特殊字符
   * @param {string} str
   * @returns {string}
   */
  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * 生成搜索建议列表（基于当前输入的前缀匹配）
   * @param {string} query
   * @returns {Array}
   */
  function generateSuggestions(query) {
    if (!query || query.length < 1) return [];

    var q = query.toLowerCase().trim();
    var suggestions = [];

    for (var i = 0; i < _dataSource.length && suggestions.length < _options.maxSuggestions; i++) {
      var w = _dataSource[i];
      var wordLower = (w.word || '').toLowerCase();

      // 前缀匹配优先
      if (wordLower.indexOf(q) === 0) {
        suggestions.push({
          text: w.word,
          type: 'word',
          wordData: w
        });
      }
    }

    // 如果前缀匹配不够，补充包含匹配
    if (suggestions.length < _options.maxSuggestions) {
      for (var j = 0; j < _dataSource.length && suggestions.length < _options.maxSuggestions; j++) {
        var w2 = _dataSource[j];
        var wl2 = (w2.word || '').toLowerCase();
        if (wl2.indexOf(q) !== -1 && wl2.indexOf(q) !== 0) {
          // 检查是否已存在
          var exists = false;
          for (var s = 0; s < suggestions.length; s++) {
            if (suggestions[s].text === w2.word) { exists = true; break; }
          }
          if (!exists) {
            suggestions.push({
              text: w2.word,
              type: 'word',
              wordData: w2
            });
          }
        }
      }
    }

    return suggestions;
  }

  /**
   * 渲染搜索建议下拉框
   * @param {Array} suggestions
   */
  function renderSuggestions(suggestions) {
    if (!_dom.suggestionsDropdown) return;

    _dom.suggestionsDropdown.innerHTML = '';

    if (!suggestions || suggestions.length === 0) {
      _dom.suggestionsDropdown.style.display = 'none';
      return;
    }

    _dom.suggestionsDropdown.style.display = 'block';

    for (var i = 0; i < suggestions.length; i++) {
      var item = suggestions[i];
      var li = document.createElement('div');
      li.className = 'vs-suggestion-item';
      li.textContent = item.text;

      Object.assign(li.style, {
        padding: '10px 14px', cursor: 'pointer', fontSize: '14px',
        borderBottom: i < suggestions.length - 1 ? '1px solid #f1f5f9' : 'none',
        transition: 'background 0.15s ease'
      });

      li.addEventListener('mouseenter', function () {
        this.style.background = '#f8fafc';
      });
      li.addEventListener('mouseleave', function () {
        this.style.background = '';
      });

      (function (suggestion) {
        li.addEventListener('click', function () {
          if (_dom.searchInput) {
            _dom.searchInput.value = suggestion.text;
          }
          _dom.suggestionsDropdown.style.display = 'none';
          executeSearch(suggestion.text);
        });
      })(item);

      _dom.suggestionsDropdown.appendChild(li);
    }
  }

  /**
   * 渲染搜索历史下拉框
   */
  function renderHistory() {
    if (!_dom.historyDropdown || !_options.showHistory) return;

    _dom.historyDropdown.innerHTML = '';

    if (_searchHistory.length === 0) {
      _dom.historyDropdown.style.display = 'none';
      return;
    }

    _dom.historyDropdown.style.display = 'block';

    // 标题
    var titleEl = document.createElement('div');
    titleEl.className = 'vs-history-title';
    titleEl.innerHTML = '\uD83D\uDDDC \u641C\u7D22\u5386\u53F2' +
      '<button id="vs-clear-history" style="float:right;background:none;border:none;' +
      'color:#94a3b8;cursor:pointer;font-size:12px;padding:0;">\u6E05\u7A7A</button>';
    Object.assign(titleEl.style, {
      padding: '8px 14px', fontSize: '12px', color: '#94a3b8',
      fontWeight: '600', borderBottom: '1px solid #f1f5f9'
    });
    _dom.historyDropdown.appendChild(titleEl);

    // 历史条目（最多显示 10 条）
    var displayCount = Math.min(_searchHistory.length, 10);
    for (var i = 0; i < displayCount; i++) {
      var hi = document.createElement('div');
      hi.className = 'vs-history-item';
      hi.textContent = _searchHistory[i];

      Object.assign(hi.style, {
        padding: '9px 14px', cursor: 'pointer', fontSize: '13px', color: '#475469',
        borderBottom: i < displayCount - 1 ? '1px solid #f8fafc' : 'none'
      });

      hi.addEventListener('mouseenter', function () { this.style.background = '#f8fafc'; });
      hi.addEventListener('mouseleave', function () { this.style.background = ''; });

      (function (histQuery) {
        hi.addEventListener('click', function () {
          if (_dom.searchInput) _dom.searchInput.value = histQuery;
          _dom.historyDropdown.style.display = 'none';
          executeSearch(histQuery);
        });
      })(_searchHistory[i]);

      _dom.historyDropdown.appendChild(hi);
    }

    // 绑定清空按钮
    var clearBtn = document.getElementById('vs-clear-history');
    if (clearBtn) {
      clearBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        _searchHistory = [];
        saveHistory();
        renderHistory();
      });
    }
  }

  /**
   * 执行搜索并分发结果
   * @param {string} query
   */
  function executeSearch(query) {
    _currentQuery = query;

    // 获取高级筛选值
    var advancedFilters = {};
    if (_dom.advPosFilter) advancedFilters.pos = _dom.advPosFilter.value || '';
    if (_dom.advCefrMin) advancedFilters.cefrMin = _dom.advCefrMin.value || '';
    if (_dom.advCefrMax) advancedFilters.cefrMax = _dom.advCefrMax.value || '';

    var results = performSearch(query, advancedFilters);
    _lastResults = results;

    // 记录历史
    if (query.trim()) addHistory(query.trim());

    // 触发回调
    if (typeof _options.onResult === 'function') {
      _options.onResult(results);
    }
    if (typeof _resultCallback === 'function') {
      _resultCallback(results);
    }

    // 触发事件
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('vocabsearch:results', {
        query: query,
        count: results.length,
        results: results
      });
    }

    // 隐藏建议和历史
    if (_dom.suggestionsDropdown) _dom.suggestionsDropdown.style.display = 'none';
    if (_dom.historyDropdown) _dom.historyDropdown.style.display = 'none';

    // 更新结果计数
    if (_dom.resultCount) {
      _dom.resultCount.textContent = '\u627E\u5230 ' + results.length + ' \u4E2A\u7ED3\u679C';
      _dom.resultCount.style.display = results.length > 0 ? 'inline' : 'none';
    }
  }

  /**
   * 处理输入变化（防抖）
   */
  function handleInputChange() {
    var value = _dom.searchInput ? (_dom.searchInput.value || '').trim() : '';

    // 清除之前的防抖
    if (_debounceTimer) clearTimeout(_debounceTimer);

    if (!value) {
      // 空输入：显示历史，隐藏建议
      if (_dom.suggestionsDropdown) _dom.suggestionsDropdown.style.display = 'none';
      if (_options.showHistory) renderHistory();
      if (_dom.resultCount) _dom.resultCount.style.display = 'none';
      _lastResults = [];
      return;
    }

    // 显示搜索建议
    if (_options.showSuggestions) {
      var suggestions = generateSuggestions(value);
      renderSuggestions(suggestions);
    }
    if (_dom.historyDropdown) _dom.historyDropdown.style.display = 'none';

    // 防抖执行搜索
    _debounceTimer = setTimeout(function () {
      executeSearch(value);
    }, _options.debounceDelay);
  }

  // ==========================================================================
  // DOM 构建
  // ==========================================================================

  /**
   * 构建搜索界面 DOM
   * @param {Element} container
   * @returns {Object} DOM 引用
   */
  function buildDOM(container) {
    container.innerHTML = '';

    var root = document.createElement('div');
    root.className = 'vs-root';
    Object.assign(root.style, {
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      position: 'relative'
    });

    // ===== 搜索输入区域 =====
    var searchWrapper = document.createElement('div');
    searchWrapper.className = 'vs-search-wrapper';
    Object.assign(searchWrapper.style, {
      position: 'relative', marginBottom: '12px'
    });

    var searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'vs-search-input';
    searchInput.placeholder = '\u641C\u7D22\u5355\u8BCD / \u91CA\u4E49 / \u97F3\u6807...';
    Object.assign(searchInput.style, {
      width: '100%', padding: '12px 16px 12px 42px',
      border: '2px solid #e2e8f0', borderRadius: '12px',
      fontSize: '15px', outline: 'none', boxSizing: 'border-box',
      transition: 'border-color 0.2s ease, box-shadow 0.2s ease'
    });

    searchInput.addEventListener('focus', function () {
      searchInput.style.borderColor = '#4f46e5';
      searchInput.style.boxShadow = '0 0 0 3px rgba(79, 70, 229, 0.12)';
      if (!searchInput.value.trim() && _options.showHistory) renderHistory();
    });

    searchInput.addEventListener('blur', function () {
      // 延迟隐藏，以便点击建议项
      setTimeout(function () {
        searchInput.style.borderColor = '#e2e8f0';
        searchInput.style.boxShadow = 'none';
        if (_dom.suggestionsDropdown) _dom.suggestionsDropdown.style.display = 'none';
        if (_dom.historyDropdown) _dom.historyDropdown.style.display = 'none';
      }, 200);
    });

    searchWrapper.appendChild(searchInput);

    // 搜索图标
    var searchIcon = document.createElement('span');
    searchIcon.innerHTML = '\uD83D\uDD0D';
    Object.assign(searchIcon.style, {
      position: 'absolute', left: '14px', top: '50%',
      transform: 'translateY(-50%)', fontSize: '16px', pointerEvents: 'none'
    });
    searchWrapper.appendChild(searchIcon);

    // 结果计数
    var resultCount = document.createElement('span');
    resultCount.className = 'vs-result-count';
    resultCount.style.cssText = 'display:none;margin-left:12px;font-size:13px;color:#64748b;font-weight:500;';
    searchWrapper.appendChild(resultCount);

    root.appendChild(searchWrapper);

    // ===== 建议下拉框 =====
    var suggestionsDropdown = document.createElement('div');
    suggestionsDropdown.className = 'vs-suggestions-dropdown';
    Object.assign(suggestionsDropdown.style, {
      display: 'none', position: 'absolute', top: '100%', left: '0', right: '0',
      background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.1)', zIndex: '100',
      maxHeight: '280px', overflowY: 'auto', marginTop: '4px'
    });
    root.appendChild(suggestionsDropdown);

    // ===== 历史下拉框 =====
    var historyDropdown = document.createElement('div');
    historyDropdown.className = 'vs-history-dropdown';
    Object.assign(historyDropdown.style, {
      display: 'none', position: 'absolute', top: '100%', left: '0', right: '0',
      background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.1)', zIndex: '99',
      maxHeight: '300px', overflowY: 'auto', marginTop: '4px'
    });
    root.appendChild(historyDropdown);

    // ===== 高级搜索面板 =====
    var advancedPanel = null;
    var advPosFilter = null;
    var advCefrMin = null;
    var advCefrMax = null;

    if (_options.enableAdvanced) {
      advancedPanel = document.createElement('details');
      advancedPanel.className = 'vs-advanced-panel';
      advancedPanel.innerHTML = '<summary style="cursor:pointer;font-size:13px;color:#64748b;' +
        'padding:6px 0;font-weight:500;">\u2699 \u9AD8\u7EA7\u641C\u7D22</summary>';

      var advBody = document.createElement('div');
      advBody.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;padding:12px 0;' +
        'background:#f8fafc;border-radius:8px;margin-top:8px;';

      // 词性筛选
      var posGroup = document.createElement('div');
      posGroup.style.cssText = 'display:flex;align-items:center;gap:6px;';
      var posLabel = document.createElement('span');
      posLabel.textContent = '\u8BCD\u6027:';
      posLabel.style.cssText = 'font-size:12px;color:#64748b;';
      posGroup.appendChild(posLabel);

      advPosFilter = document.createElement('select');
      advPosFilter.innerHTML =
        '<option value="">\u5168</option>' +
        '<option value="n.">n.</option><option value="v.">v.</option>' +
        '<option value="adj.">adj.</option><option value="adv.">adv.</option>';
      Object.assign(advPosFilter.style, {
        padding: '5px 8px', border: '1px solid #e2e8f0', borderRadius: '6px',
        fontSize: '13px', background: '#fff', cursor: 'pointer'
      });
      posGroup.appendChild(advPosFilter);
      advBody.appendChild(posGroup);

      // CEFR 范围
      var cefrGroup = document.createElement('div');
      cefrGroup.style.cssText = 'display:flex;align-items:center;gap:6px;';
      var cefrLabel = document.createElement('span');
      cefrLabel.textContent = '\u96BE\u5EA6:';
      cefrLabel.style.cssText = 'font-size:12px;color:#64748b;';
      cefrGroup.appendChild(cefrLabel);

      advCefrMin = document.createElement('select');
      advCefrMin.innerHTML = '<option value="">\u4ECE</option>' +
        '<option value="A1">A1</option><option value="A2">A2</option>' +
        '<option value="B1">B1</option><option value="B2">B2</option>' +
        '<option value="C1">C1</option><option value="C2">C2</option>';
      Object.assign(advCefrMin.style, {
        padding: '5px 8px', border: '1px solid #e2e8f0', borderRadius: '6px',
        fontSize: '13px', background: '#fff', cursor: 'pointer'
      });
      cefrGroup.appendChild(advCefrMin);

      var cefrTo = document.createElement('span');
      cefrTo.textContent = '~';
      cefrTo.style.color = '#94a3b8';
      cefrGroup.appendChild(cefrTo);

      advCefrMax = document.createElement('select');
      advCefrMax.innerHTML = '<option value="">\u5230</option>' +
        '<option value="A1">A1</option><option value="A2">A2</option>' +
        '<option value="B1">B1</option><option value="B2">B2</option>' +
        '<option value="C1">C1</option><option value="C2">C2</option>';
      Object.assign(advCefrMax.style, {
        padding: '5px 8px', border: '1px solid #e2e8f0', borderRadius: '6px',
        fontSize: '13px', background: '#fff', cursor: 'pointer'
      });
      cefrGroup.appendChild(advCefrMax);
      advBody.appendChild(cefrGroup);

      advancedPanel.appendChild(advBody);
      root.appendChild(advancedPanel);
    }

    container.appendChild(root);

    return {
      root: root,
      searchWrapper: searchWrapper,
      searchInput: searchInput,
      searchIcon: searchIcon,
      resultCount: resultCount,
      suggestionsDropdown: suggestionsDropdown,
      historyDropdown: historyDropdown,
      advancedPanel: advancedPanel,
      advPosFilter: advPosFilter,
      advCefrMin: advCefrMin,
      advCefrMax: advCefrMax
    };
  }

  /**
   * 绑定事件
   */
  function bindEvents() {
    if (_dom.searchInput) {
      _dom.searchInput.addEventListener('input', handleInputChange);

      _dom.searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (_debounceTimer) clearTimeout(_debounceTimer);
          var val = _dom.searchInput.value.trim();
          if (val) executeSearch(val);
        }
      });
    }

    // 高级筛选变更时重新搜索
    if (_dom.advPosFilter) {
      _dom.advPosFilter.addEventListener('change', function () {
        if (_currentQuery) executeSearch(_currentQuery);
      });
    }
    if (_dom.advCefrMin) {
      _dom.advCefrMin.addEventListener('change', function () {
        if (_currentQuery) executeSearch(_currentQuery);
      });
    }
    if (_dom.advCefrMax) {
      _dom.advCefrMax.addEventListener('change', function () {
        if (_currentQuery) executeSearch(_currentQuery);
      });
    }

    // 点击外部关闭下拉框
    document.addEventListener('mousedown', function (e) {
      if (_dom.root && !_dom.root.contains(e.target)) {
        if (_dom.suggestionsDropdown) _dom.suggestionsDropdown.style.display = 'none';
        if (_dom.historyDropdown) _dom.historyDropdown.style.display = 'none';
      }
    });
  }

  // ==========================================================================
  // 公开 API
  // ==========================================================================

  return {

    /**
     * 初始化搜索模块
     *
     * @param {Element|string} container - DOM 容器或选择器
     * @param {Object} [userOptions={}] - 用户选项
     * @returns {Object} this
     */
    init: function (container, userOptions) {
      _options = Object.assign({}, DEFAULT_OPTIONS, userOptions || {});
      _resultCallback = _options.onResult || null;

      _container = typeof container === 'string'
        ? document.querySelector(container)
        : container;

      if (!_container) {
        console.error('[VocabSearch] \u65E0\u6548\u7684\u5BB9\u5668\u5143\u7D20');
        return this;
      }

      loadHistory();
      _dom = buildDOM(_container);
      bindEvents();

      return this;
    },

    /**
     * 设置数据源
     *
     * @param {Array<Object>} words - 词汇数据数组
     * @returns {Object} this
     */
    setDataSource: function (words) {
      _dataSource = Array.isArray(words) ? words.slice() : [];
      return this;
    },

    /**
     * 从 VocabCore 加载数据源（便捷方法）
     *
     * @returns {Promise}
     */
    loadFromCore: function () {
      var self = this;
      if (typeof VocabCore === 'undefined') {
        return Promise.reject(new Error('VocabCore not available'));
      }
      return VocabCore.loadWordBank(null).then(function (words) {
        self.setDataSource(words);
        return words;
      });
    },

    /**
     * 手动执行搜索
     *
     * @param {string} query - 搜索关键词
     * @returns {Array} 搜索结果
     */
    search: function (query) {
      if (query !== undefined && _dom.searchInput) {
        _dom.searchInput.value = query;
      }
      var q = query || (_dom.searchInput ? _dom.searchInput.value.trim() : '');
      if (q) executeSearch(q);
      return _lastResults.slice();
    },

    /**
     * 设置结果回调函数
     *
     * @param {Function} callback - function(results) {}
     * @returns {Object} this
     */
    onResult: function (callback) {
      if (typeof callback === 'function') {
        _resultCallback = callback;
      }
      return this;
    },

    /**
     * 获取最近的搜索结果
     *
     * @returns {Array}
     */
    getResults: function () {
      return _lastResults.slice();
    },

    /**
     * 获取搜索历史
     *
     * @returns {Array<string>}
     */
    getHistory: function () {
      return _searchHistory.slice();
    },

    /**
     * 清空搜索历史
     *
     * @returns {Object} this
     */
    clearHistory: function () {
      _searchHistory = [];
      saveHistory();
      if (_dom.historyDropdown) renderHistory();
      return this;
    },

    /**
     * 获取当前搜索关键词
     *
     * @returns {string}
     */
    getCurrentQuery: function () {
      return _currentQuery;
    },

    /**
     * 清空搜索
     *
     * @returns {Object} this
     */
    clear: function () {
      _currentQuery = '';
      _lastResults = [];
      if (_dom.searchInput) _dom.searchInput.value = '';
      if (_dom.resultCount) _dom.resultCount.style.display = 'none';
      if (_dom.suggestionsDropdown) _dom.suggestionsDropdown.style.display = 'none';
      return this;
    },

    /**
     * 销毁实例
     */
    destroy: function () {
      if (_debounceTimer) clearTimeout(_debounceTimer);
      if (_dom.root && _dom.root.parentNode) _dom.root.remove();
      _container = null;
      _dom = {};
      _dataSource = [];
    }
  };
})();
