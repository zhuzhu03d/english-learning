/**
 * ============================================================================
 * SpeakingScenario UI 胶水层 (Glue Layer)
 * ============================================================================
 *
 * 把纯逻辑模块 js/modules/speaking/speaking-scenario.js 接入 #page-speaking:
 *   - 移壳: 原发音练习三块 (.speaking-controls / .speaking-exercise /
 *     .speaking-result) 整体移入 #speakingLegacyPanel, 原功能零改动
 *   - 注入子选项卡: 「发音练习」(默认, 即原功能, 用户无感) / 「情景对话」
 *   - 情景列表: 分类/难度筛选 + 搜索 + 情景卡片
 *   - 对话视图: 消息流 + 用户回合输入 + 提示/分支 + 进度 + 结算
 *
 * 依赖:
 *   - 全局 SpeakingScenario (js/modules/speaking/speaking-scenario.js)
 *   - 可选全局 (均做 typeof 防御): window.speak / window.addXP / window.showToast
 *
 * 约定:
 *   - 新 DOM id / class 一律 scn- 前缀 (#speakingLegacyPanel 除外), 与
 *     app.js 全局绑定的 .game-tab / .game-panel 逻辑零冲突
 *   - 模块事件只在 boot 时绑定一次, 处理器内部按当前视图状态分流,
 *     反复进出对话视图不会重复绑定
 *   - 线上开关: localStorage 设置 scn_disabled 即整体停用
 *
 * 严格 ES5 (var / 函数表达式), 无构建工具。
 * 回退: 注释掉 index.html 中标注的 script 块即可整体回退。
 * ============================================================================
 */
(function () {
    'use strict';

    /* ======================== 内部状态 ======================== */

    var mod = null;              /* SpeakingScenario 引用 */
    var ui = {};                 /* 关键 DOM 引用集合 */
    var bound = false;           /* 模块事件只绑定一次 */
    var dialogOpen = false;      /* 对话视图是否打开(事件处理器分流用) */
    var filters = { category: '', difficulty: '', query: '' };

    var DIFF_LABEL = { easy: '简单', medium: '中等', hard: '困难' };
    var DIFF_CLASS = {
        easy: 'scn-diff-easy',
        medium: 'scn-diff-medium',
        hard: 'scn-diff-hard'
    };

    /* ======================== 小工具 ======================== */

    function $(id) { return document.getElementById(id); }

    function esc(text) {
        text = (text === null || text === undefined) ? '' : String(text);
        return text.replace(/&/g, '&amp;')
                   .replace(/</g, '&lt;')
                   .replace(/>/g, '&gt;')
                   .replace(/"/g, '&quot;');
    }

    function fmtDuration(sec) {
        sec = sec || 0;
        if (sec < 60) return sec + ' 秒';
        return Math.floor(sec / 60) + ' 分 ' + (sec % 60) + ' 秒';
    }

    function toast(msg, type) {
        if (typeof window.showToast === 'function') {
            try { window.showToast(msg, type); } catch (e) { /* 忽略 */ }
        }
    }

    /* TTS: app.js 的全局 speak(text, callback, rate) */
    function trySpeak(text) {
        if (!text || typeof window.speak !== 'function') return;
        try { window.speak(text); } catch (e) { /* 忽略 */ }
    }

    /* ======================== 启动 ======================== */

    function boot() {
        if (typeof SpeakingScenario === 'undefined') return; /* 模块缺失, 静默退出 */
        try {
            if (window.localStorage && window.localStorage.getItem('scn_disabled')) {
                return; /* 线上开关: 设置 scn_disabled 即停用 */
            }
        } catch (e) { /* localStorage 不可用时照常启用 */ }

        var page = $('page-speaking');
        if (!page) return;

        mod = SpeakingScenario;
        mod.init();

        buildSubTabs(page);   /* 先建选项卡与 #scnRoot */
        moveLegacy(page);     /* 再把旧三块移入面板, 插在选项卡之后 */
        bindModuleEvents();   /* 模块事件一次性绑定 */
    }

    /* ---------- 移壳: 旧发音练习三块 -> #speakingLegacyPanel ---------- */

    function moveLegacy(page) {
        var controls = page.querySelector('.speaking-controls');
        var exercise = page.querySelector('.speaking-exercise');
        var result = page.querySelector('.speaking-result');

        var panel = document.createElement('div');
        panel.id = 'speakingLegacyPanel';
        panel.className = 'scn-legacy-panel';

        /* appendChild 为移动语义: 节点 id 与已绑定监听器全部保留 */
        if (controls) panel.appendChild(controls);
        if (exercise) panel.appendChild(exercise);
        if (result) panel.appendChild(result);

        page.insertBefore(panel, ui.root); /* 顺序: header / tabs / legacy / scnRoot */
        ui.legacyPanel = panel;
    }

    /* ---------- 子选项卡 + 容器 ---------- */

    function buildSubTabs(page) {
        var tabs = document.createElement('div');
        tabs.className = 'scn-tabs';

        var tabPron = document.createElement('button');
        tabPron.type = 'button';
        tabPron.className = 'scn-tab scn-tab-active'; /* 默认选中发音练习, 保持现状 */
        tabPron.appendChild(document.createTextNode('🎤 发音练习'));

        var tabScn = document.createElement('button');
        tabScn.type = 'button';
        tabScn.className = 'scn-tab';
        tabScn.appendChild(document.createTextNode('💬 情景对话'));

        tabPron.addEventListener('click', function () { switchTab(false); });
        tabScn.addEventListener('click', function () { switchTab(true); });

        tabs.appendChild(tabPron);
        tabs.appendChild(tabScn);

        var root = document.createElement('div');
        root.id = 'scnRoot';
        root.className = 'scn-root';
        root.style.display = 'none'; /* 默认显示发音练习 */

        page.appendChild(tabs);
        page.appendChild(root);

        ui.tabPron = tabPron;
        ui.tabScn = tabScn;
        ui.root = root;

        buildListView(root);
        buildDialogView(root);
    }

    /* toScenario = true 切到情景对话, false 切回发音练习; 只切 display */
    function switchTab(toScenario) {
        ui.tabPron.className = toScenario ? 'scn-tab' : 'scn-tab scn-tab-active';
        ui.tabScn.className = toScenario ? 'scn-tab scn-tab-active' : 'scn-tab';
        ui.legacyPanel.style.display = toScenario ? 'none' : '';
        ui.root.style.display = toScenario ? '' : 'none';

        if (!toScenario && mod) {
            /* 中途切走: 对话仍在进行则立即结算, 不留悬挂状态 */
            var st = mod.getDialogState();
            if (st && st.isActive) {
                mod.endScenario(); /* 触发 scenarioEnded -> 结算/经验/toast */
            }
        }
    }

    /* ======================== 情景列表视图 ======================== */

    function buildListView(root) {
        var list = document.createElement('div');
        list.id = 'scnListView';
        list.className = 'scn-list-view';

        var bar = document.createElement('div');
        bar.className = 'scn-filter-bar';

        var catSel = document.createElement('select');
        catSel.id = 'scnCategory';
        catSel.className = 'scn-select';
        catSel.setAttribute('aria-label', '按分类筛选');

        var diffSel = document.createElement('select');
        diffSel.id = 'scnDifficulty';
        diffSel.className = 'scn-select';
        diffSel.setAttribute('aria-label', '按难度筛选');
        diffSel.innerHTML =
            '<option value="">全部难度</option>' +
            '<option value="easy">简单</option>' +
            '<option value="medium">中等</option>' +
            '<option value="hard">困难</option>';

        var search = document.createElement('input');
        search.type = 'search';
        search.id = 'scnSearch';
        search.className = 'scn-search';
        search.setAttribute('placeholder', '搜索情景（标题 / 描述 / 分类）…');

        bar.appendChild(catSel);
        bar.appendChild(diffSel);
        bar.appendChild(search);
        list.appendChild(bar);

        var grid = document.createElement('div');
        grid.id = 'scnGrid';
        grid.className = 'scn-grid';
        list.appendChild(grid);

        root.appendChild(list);

        ui.listView = list;
        ui.catSel = catSel;
        ui.diffSel = diffSel;
        ui.search = search;
        ui.grid = grid;

        catSel.addEventListener('change', function () {
            filters.category = catSel.value;
            renderList();
        });
        diffSel.addEventListener('change', function () {
            filters.difficulty = diffSel.value;
            renderList();
        });

        var debounceTimer = null;
        search.addEventListener('input', function () {
            if (debounceTimer) { clearTimeout(debounceTimer); debounceTimer = null; }
            debounceTimer = setTimeout(function () {
                filters.query = search.value || '';
                renderList();
            }, 250);
        });

        fillCategories();
        renderList();
    }

    /* 分类下拉: 数据来自 getCategories(), 含计数 */
    function fillCategories() {
        var cats = [];
        try { cats = mod.getCategories() || []; } catch (e) { cats = []; }
        var html = '<option value="">全部分类</option>';
        for (var i = 0; i < cats.length; i++) {
            html += '<option value="' + esc(cats[i].category) + '">' +
                esc(cats[i].categoryName) + '（' + cats[i].count + '）</option>';
        }
        ui.catSel.innerHTML = html;
        if (filters.category) { ui.catSel.value = filters.category; }
    }

    function applyFilters() {
        var list;
        if (filters.query) {
            list = mod.searchScenarios(filters.query) || [];
        } else {
            list = mod.getAllScenarios() || [];
        }
        var shown = [];
        for (var i = 0; i < list.length; i++) {
            var s = list[i];
            if (filters.category && s.category !== filters.category) { continue; }
            if (filters.difficulty && s.difficulty !== filters.difficulty) { continue; }
            shown.push(s);
        }
        return shown;
    }

    function renderList() {
        var shown = applyFilters();

        ui.grid.innerHTML = ''; /* 旧卡片连同监听器一起丢弃, 无重复绑定 */
        if (!shown.length) {
            var empty = document.createElement('div');
            empty.className = 'scn-empty';
            empty.appendChild(document.createTextNode('没有匹配的情景，试试换个筛选条件吧'));
            ui.grid.appendChild(empty);
            return;
        }
        for (var i = 0; i < shown.length; i++) {
            ui.grid.appendChild(makeCard(shown[i]));
        }
    }

    function makeCard(s) {
        var diff = s.difficulty || 'medium';
        var card = document.createElement('div');
        card.className = 'scn-card';
        card.setAttribute('data-scn-id', s.id);
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');

        var top = document.createElement('div');
        top.className = 'scn-card-top';
        var badge = document.createElement('span');
        badge.className = 'scn-badge ' + (DIFF_CLASS[diff] || DIFF_CLASS.medium);
        badge.appendChild(document.createTextNode(DIFF_LABEL[diff] || diff));
        top.appendChild(badge);
        var cat = document.createElement('span');
        cat.className = 'scn-card-cat';
        cat.appendChild(document.createTextNode(s.categoryName || s.category || ''));
        top.appendChild(cat);
        card.appendChild(top);

        var title = document.createElement('h3');
        title.className = 'scn-card-title';
        title.appendChild(document.createTextNode(s.title || ''));
        card.appendChild(title);

        var sit = document.createElement('p');
        sit.className = 'scn-card-situation';
        sit.appendChild(document.createTextNode(s.situation || ''));
        card.appendChild(sit);

        var roleName = (s.roles && s.roles[0]) ? (s.roles[0].name || s.roles[0].id) : '—';
        var meta = document.createElement('div');
        meta.className = 'scn-card-meta';
        meta.appendChild(document.createTextNode(
            s.id + ' · ' + (s.dialogue ? s.dialogue.length : 0) + ' 句对话 · 你扮演 ' + roleName
        ));
        card.appendChild(meta);

        card.addEventListener('click', function () { start(s.id); });
        card.addEventListener('keydown', function (ev) {
            if (ev && (ev.keyCode === 13 || ev.keyCode === 32)) {
                if (ev.preventDefault) { ev.preventDefault(); }
                start(s.id);
            }
        });
        return card;
    }

    /* ======================== 对话视图 ======================== */

    function buildDialogView(root) {
        var dv = document.createElement('div');
        dv.id = 'scnDialogView';
        dv.className = 'scn-dialog-view';
        dv.style.display = 'none';

        var header = document.createElement('div');
        header.className = 'scn-dialog-header';
        header.innerHTML =
            '<div class="scn-dialog-title-row">' +
                '<button type="button" class="btn btn-secondary scn-back-btn" id="scnBack">← 返回列表</button>' +
                '<h3 class="scn-dialog-title" id="scnDialogTitle">情景对话</h3>' +
                '<button type="button" class="btn btn-secondary" id="scnEndBtn">结束对话</button>' +
            '</div>' +
            '<div class="scn-dialog-progress">' +
                '<span id="scnProgressText">第 -/- 句</span>' +
                '<span>累计得分: <strong id="scnRunningScore">0</strong></span>' +
                '<label class="scn-autospeak">' +
                    '<input type="checkbox" id="scnAutoSpeak" checked> 自动朗读系统台词' +
                '</label>' +
            '</div>';
        dv.appendChild(header);

        var msgs = document.createElement('div');
        msgs.id = 'scnMessages';
        msgs.className = 'scn-messages';
        dv.appendChild(msgs);

        var turn = document.createElement('div');
        turn.className = 'scn-turn-area';
        turn.innerHTML =
            '<div class="scn-expected" id="scnExpected" style="display:none;"></div>' +
            '<textarea id="scnInput" class="scn-input" rows="3" ' +
                'placeholder="用英文输入你的回应…（Ctrl+Enter 提交）" disabled></textarea>' +
            '<div class="scn-turn-actions">' +
                '<button type="button" class="btn btn-primary" id="scnSubmit" disabled>提交回答</button>' +
                '<button type="button" class="btn btn-secondary" id="scnHintBtn" disabled>💡 提示</button>' +
            '</div>' +
            '<div class="scn-hint-box" id="scnHintBox" style="display:none;"></div>';
        dv.appendChild(turn);

        var settle = document.createElement('div');
        settle.id = 'scnSettlement';
        settle.className = 'scn-settlement';
        settle.style.display = 'none';
        dv.appendChild(settle);

        root.appendChild(dv);

        ui.dialogView = dv;
        ui.msgs = msgs;
        ui.titleEl = $('scnDialogTitle');
        ui.progressText = $('scnProgressText');
        ui.runningScore = $('scnRunningScore');
        ui.autoSpeakEl = $('scnAutoSpeak');
        ui.expected = $('scnExpected');
        ui.input = $('scnInput');
        ui.submitBtn = $('scnSubmit');
        ui.hintBtn = $('scnHintBtn');
        ui.hintBox = $('scnHintBox');
        ui.settle = settle;

        $('scnBack').addEventListener('click', function () {
            var st = mod.getDialogState();
            if (st && st.isActive) {
                mod.endScenario(); /* 先结算(经验/toast), 结算面板留给下次查看 */
            }
            closeDialogView();
        });
        $('scnEndBtn').addEventListener('click', function () {
            var st = mod.getDialogState();
            if (st && st.isActive) {
                mod.endScenario(); /* 手动结算 -> scenarioEnded 渲染结算面板 */
            } else {
                closeDialogView();
            }
        });
        ui.submitBtn.addEventListener('click', submitAnswer);
        ui.hintBtn.addEventListener('click', function () {
            var hint = mod.requestHint();
            /* 情景结束后 / 非用户回合时返回 null, 必须防御(渲染交给事件) */
            if (!hint) { return; }
        });
        ui.input.addEventListener('keydown', function (ev) {
            if ((ev.ctrlKey || ev.metaKey) && ev.keyCode === 13) {
                if (ev.preventDefault) { ev.preventDefault(); }
                submitAnswer();
            }
        });
    }

    function openDialogView() {
        dialogOpen = true;
        ui.listView.style.display = 'none';
        ui.dialogView.style.display = '';
    }

    function closeDialogView() {
        dialogOpen = false;
        ui.dialogView.style.display = 'none';
        ui.listView.style.display = '';
        renderList(); /* 刷新列表(统计可能有变化) */
    }

    function resetDialogChrome() {
        ui.msgs.innerHTML = '';
        ui.settle.style.display = 'none';
        ui.settle.innerHTML = '';
        hideHintBox();
        ui.expected.style.display = 'none';
        ui.expected.innerHTML = '';
        ui.input.value = '';
        setInputEnabled(false);
    }

    function setInputEnabled(enabled) {
        ui.input.disabled = !enabled;
        ui.submitBtn.disabled = !enabled;
        ui.hintBtn.disabled = !enabled;
    }

    function hideHintBox() {
        ui.hintBox.style.display = 'none';
        ui.hintBox.innerHTML = '';
    }

    function scrollMsgs() {
        ui.msgs.scrollTop = ui.msgs.scrollHeight;
    }

    function updateProgress() {
        var st = mod.getDialogState();
        if (!st) { return; }
        var cur = st.currentLineIndex + 1;
        if (cur > st.totalLines) { cur = st.totalLines; }
        ui.progressText.textContent = '第 ' + cur + '/' + st.totalLines + ' 句';
        ui.runningScore.textContent = (st.score === null || st.score === undefined) ? 0 : st.score;
    }

    /* ---------- 消息渲染 ---------- */

    function renderSystemMessage(line) {
        var wrap = document.createElement('div');
        wrap.className = 'scn-msg scn-msg-system';

        var body = document.createElement('div');
        body.className = 'scn-msg-body';

        var en = document.createElement('div');
        en.className = 'scn-msg-en';
        en.appendChild(document.createTextNode(line.english || ''));

        var tts = document.createElement('button');
        tts.type = 'button';
        tts.className = 'scn-tts';
        tts.title = '朗读这句';
        tts.appendChild(document.createTextNode('🔊'));
        tts.addEventListener('click', function () { trySpeak(line.english || ''); });
        en.appendChild(tts);
        body.appendChild(en);

        if (line.chinese) {
            var cn = document.createElement('div');
            cn.className = 'scn-msg-cn';
            cn.appendChild(document.createTextNode(line.chinese));
            body.appendChild(cn);
        }
        wrap.appendChild(body);
        ui.msgs.appendChild(wrap);
        scrollMsgs();
    }

    function renderUserMessage(text, scoreInfo) {
        var wrap = document.createElement('div');
        wrap.className = 'scn-msg scn-msg-user';

        var body = document.createElement('div');
        body.className = 'scn-msg-body';

        var en = document.createElement('div');
        en.className = 'scn-msg-en';
        en.appendChild(document.createTextNode(text || ''));
        body.appendChild(en);

        if (scoreInfo) {
            var sc = document.createElement('div');
            sc.className = 'scn-msg-score';
            sc.appendChild(document.createTextNode(scoreInfo));
            body.appendChild(sc);
        }
        wrap.appendChild(body);
        ui.msgs.appendChild(wrap);
        scrollMsgs();
    }

    function speakIfEnabled(line) {
        if (!ui.autoSpeakEl || !ui.autoSpeakEl.checked) { return; }
        trySpeak(line.audioCue || line.english || '');
    }

    /* ---------- 开始对话的统一入口 ---------- */

    function findScenario(id) {
        var all = mod.getAllScenarios() || [];
        for (var i = 0; i < all.length; i++) {
            if (all[i].id === id) { return all[i]; }
        }
        return null;
    }

    function start(id) {
        var s = findScenario(id);
        if (!s || !s.roles || !s.roles.length) {
            toast('未找到该情景', 'danger');
            return;
        }
        resetDialogChrome();
        ui.titleEl.textContent = s.title || '情景对话';
        openDialogView(); /* 必须先开视图: scenarioStarted 是同步事件 */

        /* 关键: 用户必须扮演 roles[0], 否则角色颠倒(BN-2) */
        mod.startScenario(id, { userRole: s.roles[0].id });
        /* 后续渲染完全由事件驱动 */
    }

    function submitAnswer() {
        var raw = ui.input.value || '';
        var text = raw.replace(/^\s+|\s+$/g, '');
        if (!text) {
            toast('请先输入你的英文回应', 'info');
            return;
        }
        var result = mod.submitResponse(text);
        if (!result) { return; } /* 非用户回合或对话已结束, 模块内部已告警 */
        /* 得分与推进渲染由 responseSubmitted / systemTurn / userTurn 事件驱动 */
    }

    function prepareUserTurn(line) {
        if (!line) { return; }
        ui.expected.style.display = '';
        ui.expected.innerHTML = '回答框架: <strong>' +
            esc(line.expectedResponse || '自由发挥') + '</strong>';
        hideHintBox();
        setInputEnabled(true);
        ui.input.value = '';
        if (ui.input.focus) { ui.input.focus(); }
    }

    /* ======================== 模块事件处理器 ======================== */
    /* boot 时一次性绑定; 处理器按 dialogOpen 状态分流, 反复进出不重复绑定 */

    function bindModuleEvents() {
        if (bound) { return; }
        bound = true;
        mod.on('scenarioStarted', onStarted);
        mod.on('systemTurn', onSystemTurn);
        mod.on('userTurn', onUserTurn);
        mod.on('responseSubmitted', onResponseSubmitted);
        mod.on('hintRequested', onHintRequested);
        mod.on('branchTaken', onBranchTaken);
        mod.on('scenarioEnded', onEnded);
    }

    function onStarted(payload) {
        if (!dialogOpen) { return; }
        updateProgress();
        var first = payload && payload.firstLine;
        if (!first) { return; }
        if (first.speaker !== payload.userRole) {
            /* 数据约定首行必为系统台词 */
            renderSystemMessage(first);
            speakIfEnabled(first);
            mod.advanceToNextLine();
        } else {
            /* 兜底: 首行即用户回合 */
            prepareUserTurn(first);
        }
    }

    function onSystemTurn(payload) {
        if (!dialogOpen) { return; }
        var line = payload && payload.line;
        if (!line) { return; }
        renderSystemMessage(line);
        speakIfEnabled(line);
        /* 刚渲染的必是系统行; 推进后若仍是系统行, systemTurn 会再次触发形成链式推进 */
        mod.advanceToNextLine();
        updateProgress();
    }

    function onUserTurn(payload) {
        if (!dialogOpen) { return; }
        prepareUserTurn(payload && payload.line);
        updateProgress();
    }

    function onResponseSubmitted(payload) {
        if (!dialogOpen || !payload) { return; }
        var scoreInfo = '得分 ' + (payload.score === undefined ? '-' : payload.score) +
            (payload.feedback ? ' · ' + payload.feedback : '');
        renderUserMessage(payload.response, scoreInfo);
        setInputEnabled(false); /* 等待下一个 userTurn 再启用 */
        ui.input.value = '';
        updateProgress();
    }

    function onHintRequested(hint) {
        if (!dialogOpen || !hint) { return; }
        var html = '<div class="scn-hint-title">💡 提示（本次扣 ' +
            (hint.penaltyApplied || 10) + ' 分）</div>';
        if (hint.hintText) {
            html += '<div class="scn-hint-frame">参考框架: ' + esc(hint.hintText) + '</div>';
        }
        if (hint.detailedHints && hint.detailedHints.length) {
            html += '<ul class="scn-hint-list">';
            for (var i = 0; i < hint.detailedHints.length; i++) {
                html += '<li>' + esc(hint.detailedHints[i]) + '</li>';
            }
            html += '</ul>';
        }
        ui.hintBox.style.display = '';
        ui.hintBox.innerHTML = html;

        var alts = hint.alternatives || [];
        if (alts.length) {
            var altWrap = document.createElement('div');
            altWrap.className = 'scn-alt-wrap';
            var label = document.createElement('div');
            label.className = 'scn-hint-title';
            label.appendChild(document.createTextNode('选择一个分支回应（将改变对话走向）:'));
            altWrap.appendChild(label);
            for (var k = 0; k < alts.length; k++) {
                (function (idx) {
                    var btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'btn btn-secondary scn-alt-btn';
                    btn.appendChild(document.createTextNode(alts[idx].text || ''));
                    btn.addEventListener('click', function () {
                        var ok = mod.selectAlternative(idx);
                        if (!ok) { toast('该分支当前不可用', 'info'); }
                        /* 渲染由 branchTaken 处理器手动驱动 */
                    });
                    altWrap.appendChild(btn);
                })(k);
            }
            ui.hintBox.appendChild(altWrap);
        }
        updateProgress(); /* 提示扣分后刷新累计分 */
    }

    /* 关键: selectAlternative 只发 branchTaken、不发 turn 事件,
       必须自己 getCurrentLine() 并按当前行 speaker 重新驱动渲染 */
    function onBranchTaken(payload) {
        if (!dialogOpen) { return; }
        renderUserMessage(payload && payload.chosenText ? payload.chosenText : '(选择了分支回应)', null);
        setInputEnabled(false);
        hideHintBox();

        var st = mod.getDialogState();
        var line = mod.getCurrentLine();
        if (!line) {
            mod.endScenario(); /* 分支跳到对话末尾, 手动结算 */
            return;
        }
        if (st && line.speaker === st.userRole) {
            prepareUserTurn(line);
        } else {
            renderSystemMessage(line);
            speakIfEnabled(line);
            mod.advanceToNextLine();
        }
        updateProgress();
    }

    function onEnded(result) {
        /* 无论当前在哪个视图都结算加经验(切 tab 自动结束时同样生效) */
        var xp = result ? Math.round((result.finalScore || 0) / 10) : 0;
        if (result && typeof window.addXP === 'function' && xp > 0) {
            try { window.addXP(xp); } catch (e) { /* 忽略 */ }
        }
        toast('情景对话完成!', 'success');

        setInputEnabled(false);
        ui.expected.style.display = 'none';
        hideHintBox();

        if (!dialogOpen || !result) { return; }

        ui.settle.style.display = '';
        ui.settle.innerHTML =
            '<h3>🎉 对话完成</h3>' +
            '<div class="scn-settle-score">' + (result.finalScore || 0) + '</div>' +
            '<div class="scn-settle-sub">总分（满分 100）</div>' +
            '<div class="scn-settle-grid">' +
                '<div class="scn-settle-item"><span>完成度</span><strong>' +
                    (result.completionRate || 0) + '%</strong></div>' +
                '<div class="scn-settle-item"><span>完成句数</span><strong>' +
                    (result.linesCompleted || 0) + '/' + (result.totalUserLines || 0) + '</strong></div>' +
                '<div class="scn-settle-item"><span>用时</span><strong>' +
                    fmtDuration(result.duration) + '</strong></div>' +
                '<div class="scn-settle-item"><span>提示次数</span><strong>' +
                    (result.hintsUsed || 0) + '</strong></div>' +
            '</div>' +
            '<div class="scn-settle-xp">+' + xp + ' XP</div>';

        var backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'btn btn-primary';
        backBtn.appendChild(document.createTextNode('返回列表'));
        backBtn.addEventListener('click', function () { closeDialogView(); });
        ui.settle.appendChild(backBtn);

        updateProgress();
    }

    /* ======================== 入口 ======================== */

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
