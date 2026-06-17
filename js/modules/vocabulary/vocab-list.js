/**
 * VocabList - 词汇列表浏览模块
 *
 * 提供可筛选、可排序、可分页的词汇列表浏览界面。
 * 支持表格视图和卡片视图切换，CEFR 等级筛选，
 * 关键词搜索，多种排序方式，以及批量操作功能。
 * 依赖 VocabCore 获取词汇数据和进度信息。
 *
 * 功能特性:
 *   - 表格/卡片双视图模式切换
 *   - CEFR 等级筛选（A1 / A2 / B1 / B2 / C1 / C2）
 *   - 关键词实时搜索（支持英文/中文匹配）
 *   - 多维度排序（字母序/添加时间/掌握度）
 *   - 客户端分页加载（可配置每页数量）
 *   - 批量操作：标记已学、加入复习队列、批量收藏
 *   - 点击单词查看详情回调
 *
 * 使用方式:
 *   var list = VocabList.init(container, options);
 *   list.loadWords(wordList);
 *   list.filter({ cefr: 'A1' });
 *
 * @version 2.0.0
 * @depends VocabCore, Helpers, EventBus (可选)
 */

var VocabList = (function () {
  'use strict';

  // ==========================================================================
  // 常量与默认配置
  // ==========================================================================

  /** 默认选项 */
  var DEFAULT_OPTIONS = {
    pageSize: 20,                // 每页显示条数
    defaultSort: 'word',         // 默认排序字段
    sortOrder: 'asc',            // 默认排序方向
    defaultView: 'list',         // 默认视图: 'list' | 'grid'
    showSearch: true,            // 显示搜索框
    showFilters: true,           // 显示筛选器
    showPagination: true,        // 显示分页
    selectable: false,           // 是否可多选
    showMastery: true,           // 显示掌握度标签
    showFavorite: true,          // 显示收藏状态
    showCefrBadge: true,         // 显示 CEFR 等级标签
    onClickWord: null,           // 单击单词回调 function(word) {}
    onSelectionChange: null      // 选择变化回调 function(ids[]) {}
  };

  /** CEFR 等级列表 */
  var CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  /** CEFR 等级颜色映射 */
  var CEFR_COLORS = {
    A1: '#22c55e', A2: '#84cc16',
    B1: '#eab308', B2: '#f97316',
    C1: '#ef4444', C2: '#a855f7'
  };

  // ==========================================================================
  // 内部状态（私有变量）
  // ==========================================================================

  var _container = null;          // 挂载容器
  var _options = {};               // 合并后的选项
  var _allWords = [];              // 全部词汇数据（原始）
  var _filteredWords = [];         // 经过筛选排序的数据
  var _currentPage = 1;            // 当前页码
  var _totalPages = 1;             // 总页数
  var _currentView = 'list';       // 当前视图模式
  var _currentSort = 'word';       // 当前排序字段
  var _dom = {};                   // DOM 引用缓存

  // ==========================================================================
  // 内部辅助函数
  // ==========================================================================

  /**
   * 获取单词在 VocabCore 中的附加信息（进度、收藏等）
   * @param {Object} word - 单词对象
   * @returns {Object} { progress, isFav, masteryLabel, masteryColor }
   */
  function getWordMeta(word) {
    var progress = null;
    var isFav = false;
    var masteryLabel = '';
    var masteryColor = '#94a3b8';

    if (typeof VocabCore !== 'undefined') {
      progress = VocabCore.getProgress(word.id);
      isFav = VocabCore.isFavorite(word.id);

      if (progress && _options.showMastery) {
        masteryLabel = VocabCore.getMasteryLabel(progress.mastery);
        if (progress.mastery >= 4) masteryColor = '#22c55e';
        else if (progress.mastery >= 2) masteryColor = '#eab308';
        else if (progress.mastery >= 1) masteryColor = '#f97316';
      }
    }

    return {
      progress: progress,
      isFav: isFav,
      masteryLabel: masteryLabel,
      masteryColor: masteryColor
    };
  }

  /**
   * 应用所有筛选和排序条件，更新 _filteredWords
   */
  function applyFilters() {
    var searchTerm = '';
    if (_dom.searchInput) {
      searchTerm = (_dom.searchInput.value || '').trim().toLowerCase();
    }

    var cefrVal = '';
    if (_dom.cefrFilter) {
      cefrVal = _dom.cefrFilter.value || '';
    }

    var posVal = '';
    if (_dom.posFilter) {
      posVal = _dom.posFilter.value || '';
    }

    // 筛选
    _filteredWords = _allWords.filter(function (w) {
      // 关键词搜索
      if (searchTerm) {
        var matchWord = w.word.toLowerCase().indexOf(searchTerm) !== -1;
        var matchMeaning = w.meaning.indexOf(searchTerm) !== -1;
        var matchPhonetic = w.phonetic && w.phonetic.toLowerCase().indexOf(searchTerm) !== -1;
        if (!matchWord && !matchMeaning && !matchPhonetic) return false;
      }
      // CEFR 等级
      if (cefrVal && w.cefr !== cefrVal) return false;
      // 词性
      if (posVal && w.pos !== posVal) return false;

      return true;
    });

    // 排序
    _filteredWords.sort(function (a, b) {
      var valA, valB;

      switch (_currentSort) {
        case 'meaning':
          valA = a.meaning; valB = b.meaning; break;
        case 'mastery':
          var pa = typeof VocabCore !== 'undefined' ? VocabCore.getProgress(a.id) : null;
          var pb = typeof VocabCore !== 'undefined' ? VocabCore.getProgress(b.id) : null;
          valA = pa ? pa.mastery : 0;
          valB = pb ? pb.mastery : 0;
          break;
        case 'addedTime':
          valA = a.firstLearnedAt || 0;
          valB = b.firstLearnedAt || 0;
          break;
        default: // 'word'
          valA = a.word.toLowerCase();
          valB = b.word.toLowerCase();
          break;
      }

      var cmp = typeof valA === 'string' ? valA.localeCompare(valB) : (valA - valB);
      return _options.sortOrder === 'asc' ? cmp : -cmp;
    });

    // 重置到第一页
    _currentPage = 1;
    _totalPages = Math.max(1, Math.ceil(_filteredWords.length / _options.pageSize));

    renderList();
    renderPagination();

    // 触发事件
    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('vocablist:filterChanged', {
        totalCount: _allWords.length,
        filteredCount: _filteredWords.length,
        page: _currentPage
      });
    }
  }

  /**
   * 获取当前页的数据切片
   * @returns {Array}
   */
  function getPagedData() {
    var start = (_currentPage - 1) * _options.pageSize;
    return _filteredWords.slice(start, start + _options.pageSize);
  }

  /**
   * 渲染词汇列表到容器中
   */
  function renderList() {
    if (!_dom.listContainer) return;

    _dom.listContainer.innerHTML = '';
    var items = getPagedData();

    // 空状态
    if (!items || items.length === 0) {
      var emptyEl = document.createElement('div');
      emptyEl.className = 'vl-empty-state';
      emptyEl.textContent = '\u6CA1\u6709\u627E\u5230\u5339\u914D\u7684\u8BCD\u6C47';
      Object.assign(emptyEl.style, {
        textAlign: 'center', padding: '60px 20px',
        color: '#94a3b8', fontSize: '15px'
      });
      _dom.listContainer.appendChild(emptyEl);
      return;
    }

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var meta = getWordMeta(item);

      var el;
      if (_currentView === 'grid') {
        el = buildGridItem(item, meta);
      } else {
        el = buildListItem(item, meta);
      }

      el.dataset.index = i;
      el.dataset.wordId = item.id;

      // 点击事件
      (function (wordData) {
        el.addEventListener('click', function () {
          // 多选模式下的 checkbox 切换
          if (_options.selectable) {
            el.classList.toggle('vl-selected');
            var cb = el.querySelector('.vl-checkbox');
            if (cb) cb.checked = !cb.checked;
            fireSelectionChange();
          }
          // 单词点击回调
          if (typeof _options.onClickWord === 'function') {
            _options.onClickWord(wordData);
          }
        });
      })(item);

      _dom.listContainer.appendChild(el);
    }
  }

  /**
   * 构建列表行元素
   * @param {Object} word
   * @param {Object} meta
   * @returns {Element}
   */
  function buildListItem(word, meta) {
    var row = document.createElement('div');
    row.className = 'vl-item vl-list-item';
    Object.assign(row.style, {
      display: 'flex', alignItems: 'center',
      padding: '12px 16px', borderBottom: '1px solid #f1f5f9',
      cursor: 'pointer', transition: 'background 0.15s ease'
    });

    row.addEventListener('mouseenter', function () { row.style.background = '#f8fafc'; });
    row.addEventListener('mouseleave', function () { row.style.background = ''; });

    // 多选复选框
    if (_options.selectable) {
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'vl-checkbox';
      cb.style.cssText = 'margin-right:12px;cursor:pointer;';
      row.appendChild(cb);
    }

    // 主要信息列
    var infoCol = document.createElement('div');
    infoCol.style.cssText = 'flex:1;min-width:0;';

    var wordTitle = document.createElement('div');
    wordTitle.innerHTML =
      '<strong style="font-size:15px;color:#1e293b;">' + Helpers.escapeHTML(word.word) + '</strong>' +
      (word.phonetic ? ' <span style="font-size:13px;color:#64748b;">' + word.phonetic + '</span>' : '');
    wordTitle.style.marginBottom = '3px';
    infoCol.appendChild(wordTitle);

    var subLine = document.createElement('div');
    subLine.innerHTML =
      '<span style="color:#475469;font-size:14px;">' + Helpers.escapeHTML(word.meaning) + '</span>' +
      (word.pos ? ' <span style="font-size:11px;color:#94a3b8;background:#f1f5f9;padding:1px 6px;border-radius:4px;">' + word.pos + '</span>' : '');
    infoCol.appendChild(subLine);
    row.appendChild(infoCol);

    // 右侧标签区
    var tagArea = document.createElement('div');
    tagArea.style.cssText = 'display:flex;align-items:center;gap:8px;margin-left:12px;flex-shrink:0;';

    // CEFR 徽章
    if (_options.showCefrBadge && word.cefr) {
      var cefrBadge = document.createElement('span');
      cefrBadge.textContent = word.cefr;
      cefrBadge.style.cssText = 'padding:2px 8px;border-radius:4px;font-size:11px;' +
        'font-weight:600;color:#fff;background:' + (CEFR_COLORS[word.cefr] || '#94a3b8') + ';';
      tagArea.appendChild(cefrBadge);
    }

    // 掌握度徽章
    if (meta.masteryLabel && _options.showMastery) {
      var mBadge = document.createElement('span');
      mBadge.textContent = meta.masteryLabel;
      mBadge.style.cssText = 'padding:2px 8px;border-radius:10px;font-size:11px;' +
        'background:' + meta.masteryColor + '20;color:' + meta.masteryColor + ';white-space:nowrap;';
      tagArea.appendChild(mBadge);
    }

    // 收藏图标
    if (_options.showFavorite) {
      var favIcon = document.createElement('span');
      favIcon.textContent = meta.isFav ? '\u2665' : '\u2661';
      favIcon.style.cssText = 'font-size:16px;color:' + (meta.isFav ? '#ef4444' : '#d1d5db') + ';cursor:default;';
      tagArea.appendChild(favIcon);
    }

    row.appendChild(tagArea);
    return row;
  }

  /**
   * 构建网格卡片元素
   * @param {Object} word
   * @param {Object} meta
   * @returns {Element}
   */
  function buildGridItem(word, meta) {
    var card = document.createElement('div');
    card.className = 'vl-item vl-grid-item';
    Object.assign(card.style, {
      background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px',
      padding: '16px', cursor: 'pointer',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      minWidth: '200px', display: 'flex', flexDirection: 'column'
    });

    card.addEventListener('mouseenter', function () {
      card.style.transform = 'translateY(-3px)';
      card.style.boxShadow = '0 6px 16px rgba(0,0,0,0.08)';
    });
    card.addEventListener('mouseleave', function () {
      card.style.transform = '';
      card.style.boxShadow = '';
    });

    // 多选复选框
    if (_options.selectable) {
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'vl-checkbox';
      cb.style.cssText = 'float:right;cursor:pointer;';
      card.appendChild(cb);
    }

    // 单词标题
    var wEl = document.createElement('div');
    wEl.textContent = word.word;
    wEl.style.cssText = 'font-size:17px;font-weight:700;color:#1e293b;margin-bottom:3px;';
    card.appendChild(wEl);

    // 音标
    if (word.phonetic) {
      var phEl = document.createElement('div');
      phEl.textContent = word.phonetic;
      phEl.style.cssText = 'font-size:12px;color:#64748b;font-family:"Lucida Sans Unicode",sans-serif;margin-bottom:8px;';
      card.appendChild(phEl);
    }

    // 中文释义
    var mEl = document.createElement('div');
    mEl.textContent = word.meaning;
    mEl.style.cssText = 'font-size:13px;color:#475469;line-height:1.4;margin-bottom:10px;flex:1;';
    card.appendChild(mEl);

    // 底部标签栏
    var footer = document.createElement('div');
    footer.style.cssText = 'display:flex;justify-content:space-between;align-items:center;' +
      'padding-top:10px;border-top:1px solid #f1f5f9;margin-top:auto;';

    // 词性 + CEFR
    var leftTags = document.createElement('div');
    leftTags.style.cssText = 'display:flex;gap:4px;';

    if (word.cefr && _options.showCefrBadge) {
      var cTag = document.createElement('span');
      cTag.textContent = word.cefr;
      cTag.style.cssText = 'font-size:10px;color:#fff;background:' +
        (CEFR_COLORS[word.cefr] || '#94a3b8') + ';padding:1px 6px;border-radius:3px;font-weight:600;';
      leftTags.appendChild(cTag);
    }
    if (word.pos) {
      var pTag = document.createElement('span');
      pTag.textContent = word.pos;
      pTag.style.cssText = 'font-size:10px;color:#94a3b8;background:#f1f5f9;padding:1px 6px;border-radius:3px;';
      leftTags.appendChild(pTag);
    }
    footer.appendChild(leftTags);

    // 掌握度 + 收藏
    var rightTags = document.createElement('div');
    rightTags.style.cssText = 'display:flex;gap:4px;align-items:center;';

    if (meta.masteryLabel && _options.showMastery) {
      var mb = document.createElement('span');
      mb.textContent = meta.masteryLabel;
      mb.style.cssText = 'font-size:10px;color:#fff;background:' + meta.masteryColor + ';padding:1px 6px;border-radius:3px;';
      rightTags.appendChild(mb);
    }
    if (_options.showFavorite) {
      var fi = document.createElement('span');
      fi.textContent = meta.isFav ? '\u2665' : '\u2661';
      fi.style.cssText = 'font-size:14px;color:' + (meta.isFav ? '#ef4444' : '#cbd5e1') + ';';
      rightTags.appendChild(fi);
    }
    footer.appendChild(rightTags);
    card.appendChild(footer);

    return card;
  }

  /**
   * 渲染分页控件
   */
  function renderPagination() {
    if (!_dom.paginationEl || !_options.showPagination) return;

    _dom.paginationEl.innerHTML = '';

    if (_totalPages <= 1) return;

    var selfRef = this; // 用于闭包中的方法引用

    // 上一页按钮
    var prevBtn = document.createElement('button');
    prevBtn.innerHTML = '&laquo; \u4E0A\u4E00\u9875';
    prevBtn.disabled = _currentPage <= 1;
    Object.assign(prevBtn.style, {
      padding: '6px 14px', border: '1px solid #e2e8f0', borderRadius: '6px',
      background: prevBtn.disabled ? '#f1f5f9' : '#fff',
      color: prevBtn.disabled ? '#cbd5e1' : '#374151',
      cursor: prevBtn.disabled ? 'not-allowed' : 'pointer', fontSize: '13px'
    });
    prevBtn.onclick = function () { if (_currentPage > 1) { _currentPage--; renderList(); renderPagination(); } };
    _dom.paginationEl.appendChild(prevBtn);

    // 页码信息
    var pageInfo = document.createElement('span');
    pageInfo.textContent = _currentPage + ' / ' + _totalPages;
    pageInfo.style.cssText = 'padding:0 14px;font-size:13px;color:#64748b;font-weight:500;';
    _dom.paginationEl.appendChild(pageInfo);

    // 下一页按钮
    var nextBtn = document.createElement('button');
    nextBtn.innerHTML = '\u4E0B\u4E00\u9875 &raquo;';
    nextBtn.disabled = _currentPage >= _totalPages;
    Object.assign(nextBtn.style, {
      padding: '6px 14px', border: '1px solid #e2e8f0', borderRadius: '6px',
      background: nextBtn.disabled ? '#f1f5f9' : '#fff',
      color: nextBtn.disabled ? '#cbd5e1' : '#374151',
      cursor: nextBtn.disabled ? 'not-allowed' : 'pointer', fontSize: '13px'
    });
    nextBtn.onclick = function () { if (_currentPage < _totalPages) { _currentPage++; renderList(); renderPagination(); } };
    _dom.paginationEl.appendChild(nextBtn);

    // 总条数提示
    var countInfo = document.createElement('span');
    countInfo.textContent = '\u5171 ' + _filteredWords.length + ' \u6761';
    countInfo.style.cssText = 'margin-left:auto;padding:0 12px;font-size:12px;color:#94a3b8;';
    _dom.paginationEl.appendChild(countInfo);
  }

  /**
   * 触发选择变化回调
   */
  function fireSelectionChange() {
    if (typeof _options.onSelectionChange === 'function') {
      _options.onSelectionChange(getSelectedIds());
    }
  }

  /**
   * 获取当前已选择的单词 ID 列表
   * @returns {Array<string>}
   */
  function getSelectedIds() {
    if (!_dom.listContainer) return [];
    var selected = _dom.listContainer.querySelectorAll('.vl-selected');
    var ids = [];
    for (var i = 0; i < selected.length; i++) {
      var id = selected[i].dataset.wordId;
      if (id) ids.push(id);
    }
    return ids;
  }

  // ==========================================================================
  // DOM 构建方法
  // ==========================================================================

  /**
   * 构建完整的列表界面 DOM 结构
   * @param {Element} container
   * @returns {Object} DOM 引用对象
   */
  function buildDOM(container) {
    container.innerHTML = '';

    var root = document.createElement('div');
    root.className = 'vl-root';
    root.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

    // ===== 工具栏 =====
    var toolbar = document.createElement('div');
    toolbar.className = 'vl-toolbar';
    Object.assign(toolbar.style, {
      display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center',
      marginBottom: '16px', padding: '12px', background: '#f8fafc', borderRadius: '10px'
    });

    // 搜索框
    if (_options.showSearch) {
      var searchBox = document.createElement('div');
      searchBox.style.cssText = 'position:relative;flex:1;min-width:180px;';

      var searchInput = document.createElement('input');
      searchInput.type = 'text';
      searchInput.className = 'vl-search-input';
      searchInput.placeholder = '\u641C\u7D22\u5355\u8BCD/\u91CA\u4E49...';
      Object.assign(searchInput.style, {
        width: '100%', padding: '9px 14px', border: '1px solid #e2e8f0',
        borderRadius: '8px', fontSize: '14px', outline: 'none', boxSizing: 'border-box'
      });
      searchBox.appendChild(searchInput);
      toolbar.appendChild(searchBox);
    }

    // CEFR 筛选
    if (_options.showFilters) {
      var cefrFilter = document.createElement('select');
      cefrFilter.className = 'vl-cefr-filter';
      var cefrOptions = '<option value="">\u6240\u6709\u7EA7\u522B</option>';
      for (var ci = 0; ci < CEFR_LEVELS.length; ci++) {
        cefrOptions += '<option value="' + CEFR_LEVELS[ci] + '">' + CEFR_LEVELS[ci] + '</option>';
      }
      cefrFilter.innerHTML = cefrOptions;
      Object.assign(cefrFilter.style, {
        padding: '9px 12px', border: '1px solid #e2e8f0', borderRadius: '8px',
        fontSize: '14px', background: '#fff', cursor: 'pointer'
      });
      toolbar.appendChild(cefrFilter);

      // 词性筛选
      var posFilter = document.createElement('select');
      posFilter.className = 'vl-pos-filter';
      posFilter.innerHTML =
        '<option value="">\u6240\u6709\u8BCD\u6027</option>' +
        '<option value="n.">\u540D\u8BCD(n.)</option>' +
        '<option value="v.">\u52A8\u8BCD(v.)</option>' +
        '<option value="adj.">\u5F62\u5BB9\u8BCD(adj.)</option>' +
        '<option value="adv.">\u526F\u8BCD(adv.)</option>';
      Object.assign(posFilter.style, {
        padding: '9px 12px', border: '1px solid #e2e8f0', borderRadius: '8px',
        fontSize: '14px', background: '#fff', cursor: 'pointer'
      });
      toolbar.appendChild(posFilter);
    }

    // 右侧控制区
    var controls = document.createElement('div');
    controls.style.cssText = 'display:flex;gap:6px;align-items:center;margin-left:auto;';

    // 排序选择
    var sortSelect = document.createElement('select');
    sortSelect.className = 'vl-sort-select';
    sortSelect.innerHTML =
      '<option value="word">\u5355\u8BCD\u540D\u79F0</option>' +
      '<option value="meaning">\u4E2D\u6587\u91CA\u4E49</option>' +
      '<option value="mastery">\u638C\u63E1\u5EA6</option>';
    Object.assign(sortSelect.style, {
      padding: '9px 12px', border: '1px solid #e2e8f0', borderRadius: '8px',
      fontSize: '14px', background: '#fff', cursor: 'pointer'
    });
    controls.appendChild(sortSelect);

    // 视图切换按钮
    var gridBtn = document.createElement('button');
    gridBtn.className = 'vl-view-btn vl-view-grid';
    gridBtn.innerHTML = '&#8862;';
    gridBtn.title = '\u7F51\u683C\u89C6\u56FE';
    applyViewButtonStyle(gridBtn, _options.defaultView === 'grid');

    var listBtn = document.createElement('button');
    listBtn.className = 'vl-view-btn vl-view-list';
    listBtn.innerHTML = '&#8862;';
    listBtn.title = '\u5217\u8868\u89C6\u56FE';
    applyViewButtonStyle(listBtn, _options.defaultView === 'list');

    controls.appendChild(gridBtn);
    controls.appendChild(listBtn);
    toolbar.appendChild(controls);
    root.appendChild(toolbar);

    // ===== 批量操作栏（仅在多选模式下显示）=====
    var batchBar = document.createElement('div');
    batchBar.className = 'vl-batch-bar';
    Object.assign(batchBar.style, {
      display: _options.selectable ? 'flex' : 'none',
      gap: '8px', marginBottom: '12px', padding: '10px 14px',
      background: '#eff6ff', borderRadius: '8px', alignItems: 'center'
    });

    var markLearnedBtn = document.createElement('button');
    markLearnedBtn.textContent = '\u2705 \u6807\u8BB0\u5DF2\u5B66';
    applyBatchBtnStyle(markLearnedBtn, '#22c55e');

    var addToReviewBtn = document.createElement('button');
    addToReviewBtn.textContent = '\uD83D\uDD01 \u52A0\u5165\u590D\u4E60';
    applyBatchBtnStyle(addToReviewBtn, '#f59e0b');

    var batchFavBtn = document.createElement('button');
    batchFavBtn.textContent = '\u2661 \u6276\u85CF';
    applyBatchBtnStyle(batchFavBtn, '#ef4444');

    batchBar.appendChild(markLearnedBtn);
    batchBar.appendChild(addToReviewBtn);
    batchBar.appendChild(batchFavBtn);
    root.appendChild(batchBar);

    // ===== 列表容器 =====
    var listContainer = document.createElement('div');
    listContainer.className = 'vl-list-container';
    root.appendChild(listContainer);

    // ===== 分页区域 =====
    var paginationEl = null;
    if (_options.showPagination) {
      paginationEl = document.createElement('div');
      paginationEl.className = 'vl-pagination';
      Object.assign(paginationEl.style, {
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        gap: '8px', marginTop: '18px', paddingTop: '14px', borderTop: '1px solid #e5e7eb'
      });
      root.appendChild(paginationEl);
    }

    container.appendChild(root);

    return {
      root: root,
      toolbar: toolbar,
      searchInput: searchInput || null,
      cefrFilter: cefrFilter || null,
      posFilter: posFilter || null,
      sortSelect: sortSelect,
      gridBtn: gridBtn,
      listBtn: listBtn,
      batchBar: batchBar,
      markLearnedBtn: markLearnedBtn,
      addToReviewBtn: addToReviewBtn,
      batchFavBtn: batchFavBtn,
      listContainer: listContainer,
      paginationEl: paginationEl
    };
  }

  /**
   * 应用视图按钮样式
   */
  function applyViewButtonStyle(btn, active) {
    Object.assign(btn.style, {
      padding: '8px 12px', border: '1px solid #e2e8f0', borderRadius: '8px',
      background: active ? '#4f46e5' : '#fff',
      color: active ? '#fff' : '#64748b', cursor: 'pointer', fontSize: '15px'
    });
  }

  /**
   * 应用批量操作按钮样式
   */
  function applyBatchBtnStyle(btn, color) {
    Object.assign(btn.style, {
      padding: '6px 14px', border: '1px solid ' + color + '40', borderRadius: '6px',
      background: '#fff', color: color, fontSize: '13px', fontWeight: '500', cursor: 'pointer'
    });
  }

  /**
   * 绑定事件处理器
   */
  function bindEvents() {
    // 搜索防抖
    if (_dom.searchInput) {
      var debounceTimer = null;
      _dom.searchInput.addEventListener('input', function () {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(function () {
          applyFilters();
        }, 300);
      });
    }

    // 筛选器变更
    if (_dom.cefrFilter) {
      _dom.cefrFilter.addEventListener('change', function () { applyFilters(); });
    }
    if (_dom.posFilter) {
      _dom.posFilter.addEventListener('change', function () { applyFilters(); });
    }

    // 排序变更
    if (_dom.sortSelect) {
      _dom.sortSelect.addEventListener('change', function () {
        _currentSort = _dom.sortSelect.value;
        applyFilters();
      });
    }

    // 视图切换
    if (_dom.gridBtn) {
      _dom.gridBtn.addEventListener('click', function () { setViewMode('grid'); });
    }
    if (_dom.listBtn) {
      _dom.listBtn.addEventListener('click', function () { setViewMode('list'); });
    }

    // 批量操作
    if (_dom.markLearnedBtn) {
      _dom.markLearnedBtn.addEventListener('click', function () { batchMarkLearned(); });
    }
    if (_dom.addToReviewBtn) {
      _dom.addToReviewBtn.addEventListener('click', function () { batchAddToReview(); });
    }
    if (_dom.batchFavBtn) {
      _dom.batchFavBtn.addEventListener('click', function () { batchToggleFavorite(); });
    }
  }

  /**
   * 设置视图模式
   * @param {string} view - 'list' or 'grid'
   */
  function setViewMode(view) {
    _currentView = view;
    applyViewButtonStyle(_dom.gridBtn, view === 'grid');
    applyViewButtonStyle(_dom.listBtn, view === 'list');
    renderList();
  }

  /**
   * 批量标记为已学
   */
  function batchMarkLearned() {
    var ids = getSelectedIds();
    if (ids.length === 0) return;

    if (typeof VocabCore !== 'undefined') {
      for (var i = 0; i < ids.length; i++) {
        VocabCore.recordAttempt(ids[i], true, { type: 'batch_mark_learned' });
      }
    }

    clearSelection();
    renderList();

    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('vocablist:batchMarkLearned', { count: ids.length });
    }
  }

  /**
   * 批量加入复习队列
   */
  function batchAddToReview() {
    var ids = getSelectedIds();
    if (ids.length === 0) return;

    if (typeof VocabCore !== 'undefined') {
      for (var i = 0; i < ids.length; i++) {
        // 将间隔重置为 1 天以使其尽快到期
        var progress = VocabCore.getProgress(ids[i]);
        if (progress) {
          progress.interval = 1;
          progress.nextReviewTime = Date.now();
        }
      }
      // 保存修改后的进度
      // VocabCore 内部会在 recordAttempt 时保存
    }

    clearSelection();
    renderList();

    if (typeof EventBus !== 'undefined' && EventBus.emit) {
      EventBus.emit('vocablist:batchAddToReview', { count: ids.length });
    }
  }

  /**
   * 批量切换收藏
   */
  function batchToggleFavorite() {
    var ids = getSelectedIds();
    if (ids.length === 0) return;

    if (typeof VocabCore !== 'undefined') {
      for (var i = 0; i < ids.length; i++) {
        VocabCore.toggleFavorite(ids[i]);
      }
    }

    clearSelection();
    renderList();
  }

  /**
   * 清除所有选中状态
   */
  function clearSelection() {
    if (!_dom.listContainer) return;
    var items = _dom.listContainer.querySelectorAll('.vl-selected');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.remove('vl-selected');
      var cb = items[i].querySelector('.vl-checkbox');
      if (cb) cb.checked = false;
    }
    fireSelectionChange();
  }

  // ==========================================================================
  // 公开 API
  // ==========================================================================

  return {

    /**
     * 初始化词汇列表模块
     *
     * @param {Element|string} container - DOM 容器或选择器
     * @param {Object} [userOptions={}] - 用户自定义选项
     * @returns {Object} this
     */
    init: function (container, userOptions) {
      _options = Object.assign({}, DEFAULT_OPTIONS, userOptions || {});
      _currentView = _options.defaultView;
      _currentSort = _options.defaultSort;

      _container = typeof container === 'string'
        ? document.querySelector(container)
        : container;

      if (!_container) {
        console.error('[VocabList] \u65E0\u6548\u7684\u5BB9\u5668\u5143\u7D20');
        return this;
      }

      _dom = buildDOM(_container);
      bindEvents();

      return this;
    },

    /**
     * 加载词汇数据
     *
     * @param {Array<Object>} words - 单词数据数组
     * @returns {Object} this
     */
    loadWords: function (words) {
      _allWords = Array.isArray(words) ? words.slice() : [];
      _filteredWords = _allWords.slice();
      _currentPage = 1;
      _totalPages = Math.max(1, Math.ceil(_filteredWords.length / _options.pageSize));

      applyFilters();
      return this;
    },

    /**
     * 从 VocabCore 加载词汇（便捷方法）
     *
     * @param {string} [cefrLevel]
     * @returns {Promise}
     */
    loadFromCore: function (cefrLevel) {
      var self = this;
      if (typeof VocabCore === 'undefined') {
        return Promise.reject(new Error('VocabCore not available'));
      }
      return VocabCore.loadWordBank(cefrLevel || null).then(function (words) {
        self.loadWords(words);
        return words;
      });
    },

    /**
     * 手动应用筛选条件
     *
     * @param {Object} criteria - 筛选条件 { cefr, pos, search }
     * @returns {Object} this
     */
    filter: function (criteria) {
      criteria = criteria || {};
      if (criteria.search && _dom.searchInput) {
        _dom.searchInput.value = criteria.search;
      }
      if (criteria.cefr && _dom.cefrFilter) {
        _dom.cefrFilter.value = criteria.cefr;
      }
      if (criteria.pos && _dom.posFilter) {
        _dom.posFilter.value = criteria.pos;
      }
      applyFilters();
      return this;
    },

    /**
     * 设置视图模式
     *
     * @param {string} view - 'list' 或 'grid'
     * @returns {Object} this
     */
    setView: function (view) {
      if (view === 'list' || view === 'grid') {
        setViewMode(view);
      }
      return this;
    },

    /**
     * 跳转到指定页码
     *
     * @param {number} page
     * @returns {Object} this
     */
    setPage: function (page) {
      page = parseInt(page, 10);
      if (!isNaN(page)) {
        page = Math.max(1, Math.min(page, _totalPages));
        _currentPage = page;
        renderList();
        renderPagination();
      }
      return this;
    },

    /**
     * 设置是否可选
     *
     * @param {boolean} enable
     * @returns {Object} this
     */
    setSelectable: function (enable) {
      _options.selectable = !!enable;
      if (_dom.batchBar) {
        _dom.batchBar.style.display = enable ? 'flex' : 'none';
      }
      renderList();
      return this;
    },

    /**
     * 获取当前选中的单词 ID 数组
     *
     * @returns {Array<string>}
     */
    getSelectedIds: function () {
      return getSelectedIds();
    },

    /**
     * 获取筛选后的总数
     *
     * @returns {number}
     */
    getFilteredCount: function () {
      return _filteredWords.length;
    },

    /**
     * 获取原始总数
     *
     * @returns {number}
     */
    getTotalCount: function () {
      return _allWords.length;
    },

    /**
     * 获取当前页码
     *
     * @returns {number}
     */
    getCurrentPage: function () {
      return _currentPage;
    },

    /**
     * 获取总页数
     *
     * @returns {number}
     */
    getTotalPages: function () {
      return _totalPages;
    },

    /**
     * 刷新渲染（重新应用筛选）
     *
     * @returns {Object} this
     */
    refresh: function () {
      applyFilters();
      return this;
    },

    /**
     * 销毁实例
     */
    destroy: function () {
      if (_dom.root && _dom.root.parentNode) {
        _dom.root.remove();
      }
      _container = null;
      _dom = {};
      _allWords = [];
      _filteredWords = [];
    }
  };
})();
