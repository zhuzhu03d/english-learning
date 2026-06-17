/**
 * GrammarFill - 语法填空题模块
 *
 * 功能概述：
 * - 填空题渲染（下划线标记空白处）
 * - 输入框自动聚焦
 * - 答案验证（忽略大小写和多余空格）
 * - 提示功能（显示首字母、词长）
 * - 上下文高亮（已填部分/未填部分）
 * - 批量提交和逐题提交模式
 *
 * @module GrammarFill
 * @author English Learning Platform
 * @version 1.0.0
 */
var GrammarFill = (function() {
    'use strict';

    /* ======================== 内部状态管理 ======================== */

    /** 当前练习的题目列表 */
    var questions = [];

    /** 当前题目的索引 */
    var currentIndex = 0;

    /** 用户每道题的答案记录 { questionId: answerString } */
    var userAnswers = {};

    /** 每道题的判定结果数组 */
    var results = [];

    /** 当前是否为批量提交模式（false 为逐题提交模式） */
    var batchMode = false;

    /** 已使用的提示次数 { questionId: hintCount } */
    var hintsUsed = {};

    /** 每道题的空白位置信息数组 */
    var blankPositions = [];

    /** 容器元素 ID */
    var containerId = 'grammar-fill-container';

    /** 当前活动的输入框引用 */
    var activeInput = null;

    /** 配置项 */
    var config = {
        autoFocus: true,            // 自动聚焦到第一个输入框
        caseSensitive: false,       // 是否区分大小写（默认不区分）
        ignoreSpaces: true,         // 是否忽略多余空格
        showHints: true,            // 是否允许使用提示
        maxHintsPerQuestion: 3,     // 每道题最多提示次数
        highlightContext: true,     // 是否启用上下文高亮
        submitMode: 'single'        // 'single' 逐题提交 | 'batch' 批量提交
    };

    /** 回调函数集合 */
    var callbacks = {
        onAnswer: null,
        onComplete: null,
        onNext: null,
        onHint: null
    };

    /* ======================== 内置示例数据 ======================== */

    /**
     * 内置填空题数据集
     * 每道题包含：id, topic, level, question(含___标记), answer, explanation
     */
    var builtInQuestions = [
        {
            id: 'fill_001',
            topic: 'present_simple',
            subTopic: '一般现在时',
            level: 'A1',
            question: 'My mother usually ___ (cook) dinner at 6 PM.',
            blanks: [{ answer: 'cooks', position: 0 }],
            explanation: '主语 My mother 是第三人称单数，一般现在时动词加 -s。'
        },
        {
            id: 'fill_002',
            topic: 'past_continuous',
            subTopic: '过去进行时',
            level: 'A2',
            question: 'When I came in, they ___ (play) football in the yard.',
            blanks: [{ answer: 'were playing', position: 0 }],
            explanation: '"when I came in" 表示过去的某个时间点，那时正在进行的动作用过去进行时。'
        },
        {
            id: 'fill_003',
            topic: 'present_perfect',
            subTopic: '现在完成时',
            level: 'B1',
            question: 'She ___ (live) in Beijing since 2010.',
            blanks: [{ answer: 'has lived', position: 0 }, { answer: "has been living", altIndex: 0 }],
            explanation: '"since + 时间点" 是现在完成时的标志词，表示从过去持续到现在的动作。'
        },
        {
            id: 'fill_004',
            topic: 'passive_voice',
            subTopic: '被动语态',
            level: 'B1',
            question: 'The bridge ___ (build) by the workers last year.',
            blanks: [{ answer: 'was built', position: 0 }],
            explanation: '"last year" 表明是过去时，bridge 与 build 是被动关系，用 was built。'
        },
        {
            id: 'fill_005',
            topic: 'conditional',
            subTopic: '条件句',
            level: 'B2',
            question: 'If I ___ (be) you, I would take the job.',
            blanks: [{ answer: 'were', position: 0 }],
            explanation: '虚拟语气中，be 动词在 if 条件句中统一用 were，不论人称。'
        },
        {
            id: 'fill_006',
            topic: 'articles',
            subTopic: '冠词',
            level: 'A2',
            question: 'I saw ___ elephant at the zoo yesterday. It was ___ amazing animal.',
            blanks: [{ answer: 'an', position: 0 }, { answer: 'an', position: 1 }],
            explanation: 'elephant 以元音音素开头用 an；amazing 也以元音音素开头用 an。'
        },
        {
            id: 'fill_007',
            topic: 'prepositions',
            subTopic: '介词',
            level: 'A2',
            question: 'He is good ___ playing the piano. He is interested ___ music.',
            blanks: [{ answer: 'at', position: 0 }, { answer: 'in', position: 1 }],
            explanation: 'be good at doing sth. 擅长做某事；be interested in 对...感兴趣。'
        },
        {
            id: 'fill_008',
            topic: 'infinitive_gerund',
            subTopic: '不定式与动名词',
            level: 'B1',
            question: 'I enjoy ___ (read) novels, but I decided ___ (buy) a new book today.',
            blanks: [{ answer: 'reading', position: 0 }, { answer: 'to buy', position: 1 }],
            explanation: 'enjoy 后接动名词 reading 作宾语；decide 后接不定式 to do 作宾语。'
        },
        {
            id: 'fill_009',
            topic: 'relative_pronoun',
            subTopic: '关系代词',
            level: 'B1',
            question: 'This is the man ___ son is a famous doctor.',
            blanks: [{ answer: 'whose', position: 0 }],
            explanation: '表示所属关系（...的儿子），定语从句中用 whose 引导。'
        },
        {
            id: 'fill_010',
            topic: 'subjunctive',
            subTopic: '虚拟语气',
            level: 'B2',
            question: 'The doctor suggested that she ___ (stop) smoking immediately.',
            blanks: [{ answer: '(should) stop', position: 0 }],
            explanation: 'suggest 后的 that 从句中谓语用 should + 动词原形，should 可省略。'
        }
    ];

    /* ======================== 工具函数 ======================== */

    /**
     * 获取容器元素
     * @returns {HTMLElement} 容器 DOM 元素
     */
    function getContainer() {
        var el = document.getElementById(containerId);
        if (!el) {
            el = document.createElement('div');
            el.id = containerId;
            document.body.appendChild(el);
        }
        return el;
    }

    /**
     * HTML 转义防止 XSS
     * @param {string} str - 原始字符串
     * @returns {string} 转义后字符串
     */
    function escapeHTML(str) {
        if (typeof str !== 'string') {
            return '';
        }
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    /**
     * 规范化答案（根据配置处理大小写和空格）
     * @param {string} answer - 原始答案
     * @returns {string} 规范化后的答案
     */
    function normalizeAnswer(answer) {
        if (typeof answer !== 'string') {
            return '';
        }
        var result = answer;
        if (!config.caseSensitive) {
            result = result.toLowerCase();
        }
        if (config.ignoreSpaces) {
            result = result.replace(/\s+/g, '').trim();
        } else {
            result = result.trim();
        }
        // 移除括号中的内容（如 "(should) stop" -> "stop"）
        result = result.replace(/\([^)]*\)/g, '').trim();
        return result;
    }

    /**
     * 跨浏览器事件绑定
     * @param {HTMLElement} el - DOM 元素
     * @param {string} type - 事件类型
     * @param {Function} handler - 处理函数
     */
    function addEvent(el, type, handler) {
        if (el.addEventListener) {
            el.addEventListener(type, handler);
        } else if (el.attachEvent) {
            el.attachEvent('on' + type, handler);
        }
    }

    /* ======================== 题目解析与渲染 ======================== */

    /**
     * 解析题目文本，识别所有空白位置
     * 空白处用 ___ 或 ____ 标记
     * @param {Object} question - 题目对象
     * @returns {Array} 空白位置信息数组
     */
    function parseBlanks(question) {
        var positions = [];
        var text = question.question || '';
        var regex = /_{3,}/g;
        var match;
        var index = 0;

        while ((match = regex.exec(text)) !== null) {
            positions.push({
                index: positions.length,
                startIndex: match.index,
                endIndex: match.index + match[0].length,
                length: match[0].length
            });
        }

        // 如果题目有预设的 blanks 信息，合并答案
        if (question.blanks && question.blanks.length > 0) {
            for (var i = 0; i < positions.length; i++) {
                if (question.blanks[i]) {
                    positions[i].answer = question.blanks[i].answer;
                    positions[i].alternatives = question.blanks[i].alternatives || [];
                }
            }
        }

        // 如果没有找到 ___ 标记但题目有 blanks，则自动生成带标记的文本
        if (positions.length === 0 && question.blanks && question.blanks.length > 0) {
            // 使用题目自带的 blanks 信息
            for (var j = 0; j < question.blanks.length; j++) {
                positions.push({
                    index: j,
                    answer: question.blanks[j].answer,
                    alternatives: question.blanks[j].alternatives || []
                });
            }
        }

        return positions;
    }

    /**
     * 渲染填空题界面
     * @param {string} [customContainerId] - 自定义容器 ID
     */
    function render(customContainerId) {
        if (customContainerId) {
            containerId = customContainerId;
        }

        var container = getContainer();

        if (!questions || questions.length === 0 || currentIndex >= questions.length) {
            container.innerHTML = buildEmptyHTML();
            return;
        }

        var question = questions[currentIndex];
        blankPositions = parseBlanks(question);

        container.innerHTML = buildExerciseHTML(question);
        bindEvents();

        // 自动聚焦到第一个输入框
        if (config.autoFocus) {
            setTimeout(function() {
                focusFirstInput();
            }, 100);
        }
    }

    /**
     * 构建完整的练习界面 HTML
     * @param {Object} question - 当前题目
     * @returns {string} HTML 字符串
     */
    function buildExerciseHTML(question) {
        var html = '';

        html += '<div class="gf-fill-wrapper">';
        html += buildHeaderHTML(question);
        html += buildQuestionAreaHTML(question);
        html += buildControlsHTML(question);
        html += buildFeedbackAreaHTML();
        html += '</div>';

        return html;
    }

    /**
     * 构建头部区域
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildHeaderHTML(question) {
        var progressPercent = questions.length > 0
            ? Math.round((currentIndex / questions.length) * 100)
            : 0;

        var html = '<div class="gf-header">';
        html += '<div class="gf-progress-bar">';
        html += '<div class="gf-progress-fill" style="width:' + progressPercent + '%"></div>';
        html += '<span class="gf-progress-text">' + (currentIndex + 1) + ' / ' + questions.length + '</span>';
        html += '</div>';

        html += '<div class="gf-header-meta">';
        html += '<span class="gf-topic-tag">' + escapeHTML(question.subTopic || question.topic || '') + '</span>';
        html += '<span class="gf-level-badge gf-level-' + (question.level || 'B1') + '">' + (question.level || 'B1') + '</span>';
        if (config.submitMode === 'batch') {
            html += '<span class="gf-mode-tag">批量模式</span>';
        }
        html += '</div>';

        html += '</div>';
        return html;
    }

    /**
     * 构建题目区域（核心：将句子中的 ___ 替换为输入框）
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildQuestionAreaHTML(question) {
        var text = question.question || '';
        var blanks = blankPositions;
        var html = '';

        html += '<div class="gf-question-area">';

        // 题目文本渲染：将每个空白替换为输入框
        if (blanks.length > 0) {
            var parts = splitTextByBlanks(text, blanks);

            html += '<div class="gf-sentence" id="gf-sentence">';
            for (var i = 0; i < parts.length; i++) {
                if (parts[i].type === 'text') {
                    // 已填部分（上下文高亮）
                    html += '<span class="gf-context-text">' + escapeHTML(parts[i].content) + '</span>';
                } else if (parts[i].type === 'blank') {
                    // 空白处 -> 输入框
                    var blankIndex = parts[i].blankIndex;
                    var savedAnswer = getSavedAnswer(question.id, blankIndex);
                    var inputClass = 'gf-blank-input';
                    var existingResult = getResultForQuestion(question.id);

                    // 如果已有判定结果且该空答错了，添加错误样式
                    if (existingResult && !existingResult.correct) {
                        inputClass += ' gf-input-wrong';
                    } else if (existingResult && existingResult.correct) {
                        inputClass += ' gf-input-correct';
                    }

                    html += '<input type="text" ';
                    html += 'class="' + inputClass + '" ';
                    html += 'id="gf-input-' + question.id + '-' + blankIndex + '" ';
                    html += 'data-question-id="' + question.id + '" ';
                    html += 'data-blank-index="' + blankIndex + '" ';
                    html += 'data-answer="' + escapeHTML(blanks[blankIndex].answer || '') + '" ';
                    html += 'placeholder="' + getPlaceholder(blankIndex) + '" ';
                    html += 'autocomplete="off" ';
                    html += 'spellcheck="false" ';
                    if (savedAnswer) {
                        html += 'value="' + escapeHTML(savedAnswer) + '" ';
                    }
                    if (existingResult) {
                        html += 'disabled '; // 已作答后禁用输入
                    }
                    html += '/>';

                    // 未填部分的高亮标记
                    if (!existingResult && config.highlightContext) {
                        html += '<span class="gf-blank-marker" id="gf-marker-' + blankIndex + '"></span>';
                    }
                }
            }
            html += '</div>';
        } else {
            // 没有 ___ 标记的简单显示
            html += '<p class="gf-simple-text">' + escapeHTML(text) + '</p>';
            // 在下方显示独立的输入区域
            html += buildStandaloneInputsHTML(question);
        }

        html += '</div>';
        return html;
    }

    /**
     * 将题目文本按空白位置分割成片段
     * @param {string} text - 原始题目文本
     * @param {Array} blanks - 空白位置数组
     * @returns {Array} 片段数组，每项包含 type 和 content
     */
    function splitTextByBlanks(text, blanks) {
        var parts = [];
        var lastIndex = 0;
        var regex = /_{3,}/g;
        var match;
        var blankIndex = 0;

        while ((match = regex.exec(text)) !== null) {
            // 空白前的文本
            if (match.index > lastIndex) {
                parts.push({
                    type: 'text',
                    content: text.substring(lastIndex, match.index)
                });
            }
            // 空白本身
            parts.push({
                type: 'blank',
                blankIndex: blankIndex
            });
            blankIndex++;
            lastIndex = match.index + match[0].length;
        }

        // 尾部剩余文本
        if (lastIndex < text.length) {
            parts.push({
                type: 'text',
                content: text.substring(lastIndex)
            });
        }

        return parts;
    }

    /**
     * 构建独立输入区域（当题目没有内嵌 ___ 时使用）
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildStandaloneInputsHTML(question) {
        var blanks = blankPositions;
        var html = '<div class="gf-standalone-inputs">';

        for (var i = 0; i < blanks.length; i++) {
            var savedAnswer = getSavedAnswer(question.id, i);
            var existingResult = getResultForQuestion(question.id);
            var inputClass = 'gf-blank-input';

            if (existingResult && !existingResult.correct) {
                inputClass += ' gf-input-wrong';
            } else if (existingResult && existingResult.correct) {
                inputClass += ' gf-input-correct';
            }

            html += '<div class="gf-standalone-item">';
            html += '<label class="gf-blank-label">空 ' + (i + 1) + ':</label> ';
            html += '<input type="text" class="' + inputClass + '" ';
            html += 'id="gf-input-' + question.id + '-' + i + '" ';
            html += 'data-question-id="' + question.id + '" data-blank-index="' + i + '" ';
            html += 'placeholder="请填写答案" ';
            if (savedAnswer) {
                html += 'value="' + escapeHTML(savedAnswer) + '" ';
            }
            if (existingResult) {
                html += 'disabled';
            }
            html += '/>';
            html += '</div>';
        }

        html += '</div>';
        return html;
    }

    /**
     * 获取输入框占位文字
     * @param {number} blankIndex - 空白索引
     * @returns {string} 占位文字
     */
    function getPlaceholder(blankIndex) {
        if (blankPositions[blankIndex] && blankPositions[blankIndex].answer) {
            var ans = blankPositions[blankIndex].answer;
            var len = ans.replace(/[^a-zA-Z]/g, '').length || ans.length;
            return '填写答案 (' + len + '个字母)';
        }
        return '请填写...';
    }

    /**
     * 构建控制按钮区域
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildControlsHTML(question) {
        var existingResult = getResultForQuestion(question.id);
        var html = '<div class="gf-controls">';

        if (!existingResult) {
            // 提示按钮
            if (config.showHints) {
                var hintsRemaining = getMaxHintsRemaining(question.id);
                html += '<button class="gf-btn gf-btn-hint" id="gf-btn-hint" ';
                html += (hintsRemaining <= 0 ? 'disabled' : '') + ' ';
                html += 'onclick="GrammarFill.showHint()">提示 (剩余' + hintsRemaining + '次)</button>';
            }

            // 提交按钮
            html += '<button class="gf-btn gf-btn-submit" id="gf-btn-submit" ';
            html += 'onclick="GrammarFill.submitCurrent()">提交答案</button>';
        } else {
            // 已答题后的导航按钮
            html += '<button class="gf-btn gf-btn-nav" id="gf-btn-prev" ';
            html += (currentIndex <= 0 ? 'disabled' : '') + ' ';
            html += 'onclick="GrammarFill.prevQuestion()">上一题</button>';

            html += '<button class="gf-btn gf-btn-nav gf-btn-next" id="gf-btn-next" ';
            html += (currentIndex >= questions.length - 1 ? 'disabled' : '') + ' ';
            html += 'onclick="GrammarFill.nextQuestion()">下一题</button>';
        }

        html += '</div>';
        return html;
    }

    /**
     * 构建反馈区域
     * @returns {string} HTML 字符串
     */
    function buildFeedbackAreaHTML() {
        var question = questions[currentIndex];
        if (!question) {
            return '';
        }

        var existingResult = getResultForQuestion(question.id);
        var html = '<div class="gf-feedback-area" id="gf-feedback-area"';

        if (!existingResult) {
            html += ' style="display:none;"';
        }
        html += '>';

        if (existingResult) {
            var feedbackClass = existingResult.correct ? 'gf-feedback-correct' : 'gf-feedback-wrong';
            var feedbackIcon = existingResult.correct ? '&#10004;' : '&#10006;';
            var feedbackText = existingResult.correct ? '回答正确！' : '回答错误';

            html += '<div class="gf-feedback-result ' + feedbackClass + '">';
            html += '<span class="gf-feedback-icon">' + feedbackIcon + '</span>';
            html += '<span class="gf-feedback-text">' + feedbackText + '</span>';
            html += '</div>';

            if (!existingResult.correct) {
                html += '<div class="gf-correct-answer-display">';
                html += '<strong>正确答案:</strong> <code>' + escapeHTML(existingResult.correctAnswer) + '</code>';
                html += '</div>';
            }

            if (existingResult.explanation) {
                html += '<div class="gf-explanation">';
                html += '<h4>解析</h4>';
                html += '<p>' + escapeHTML(existingResult.explanation) + '</p>';
                html += '</div>';
            }
        }

        html += '</div>';
        return html;
    }

    /**
     * 构建空状态 HTML
     * @returns {string} HTML 字符串
     */
    function buildEmptyHTML() {
        return '<div class="gf-empty-state">' +
            '<div class="gf-empty-icon">&#9998;</div>' +
            '<h3>暂无填空题</h3>' +
            '<p>请选择语法主题开始填空练习</p>' +
            '<button class="gf-btn gf-btn-primary" onclick="GrammarFill.startNew()">开始新练习</button>' +
            '</div>';
    }

    /* ======================== 事件处理 ======================== */

    /**
     * 绑定 DOM 事件
     */
    function bindEvents() {
        var container = getContainer();

        // 输入框事件
        var inputs = container.querySelectorAll('.gf-blank-input');
        for (var i = 0; i < inputs.length; i++) {
            // 自动聚焦
            addEvent(inputs[i], 'focus', handleInputFocus);
            // Enter 键提交或跳到下一空
            addEvent(inputs[i], 'keydown', handleInputKeydown);
            // 输入时更新上下文高亮
            addEvent(inputs[i], 'input', handleInputChange);
        }

        // 键盘快捷键
        addEvent(document, 'keydown', handleGlobalKeydown);
    }

    /**
     * 输入框获得焦点
     * @param {Event} e - 焦点事件
     */
    function handleInputFocus(e) {
        activeInput = e.target;
        var blankIndex = parseInt(e.target.getAttribute('data-blank-index'), 10);
        highlightActiveBlank(blankIndex);
    }

    /**
     * 输入框按键事件
     * @param {KeyboardEvent} e - 键盘事件
     */
    function handleInputKeydown(e) {
        var keyCode = e.keyCode || e.which;

        // Tab 或 Enter 跳转到下一个输入框
        if (keyCode === 9 || keyCode === 13) {
            e.preventDefault();
            moveToNextInput(e.target);
        }
    }

    /**
     * 全局键盘快捷键
     * @param {KeyboardEvent} e - 键盘事件
     */
    function handleGlobalKeydown(e) {
        var keyCode = e.keyCode || e.which;

        // Ctrl+Enter 提交
        if (keyCode === 13 && (e.ctrlKey || e.metaKey)) {
            submitCurrent();
        }
    }

    /**
     * 输入内容变化时更新上下文高亮
     * @param {Event} e - 输入事件
     */
    function handleInputChange(e) {
        var value = e.target.value;
        var blankIndex = parseInt(e.target.getAttribute('data-blank-index'), 10);
        updateBlankMarker(blankIndex, value);
    }

    /**
     * 高亮当前活动的空白位置
     * @param {number} blankIndex - 空白索引
     */
    function highlightActiveBlank(blankIndex) {
        // 清除之前的高亮
        var markers = document.querySelectorAll('.gf-blank-marker.active');
        for (var i = 0; i < markers.length; i++) {
            markers[i].classList.remove('active');
        }

        // 添加新的高亮
        var marker = document.getElementById('gf-marker-' + blankIndex);
        if (marker) {
            marker.classList.add('active');
        }
    }

    /**
     * 更新空白标记的状态（已填/未填）
     * @param {number} blankIndex - 空白索引
     * @param {string} value - 当前输入值
     */
    function updateBlankMarker(blankIndex, value) {
        var marker = document.getElementById('gf-marker-' + blankIndex);
        if (!marker) {
            return;
        }

        if (value && value.trim().length > 0) {
            marker.classList.add('gf-filled');
            marker.classList.remove('gf-empty');
        } else {
            marker.classList.add('gf-empty');
            marker.classList.remove('gf-filled');
        }
    }

    /**
     * 将焦点移动到下一个输入框
     * @param {HTMLElement} currentInput - 当前输入框
     */
    function moveToNextInput(currentInput) {
        var container = getContainer();
        var inputs = container.querySelectorAll('.gf-blank-input:not(:disabled)');
        var found = false;

        for (var i = 0; i < inputs.length; i++) {
            if (found) {
                inputs[i].focus();
                return;
            }
            if (inputs[i] === currentInput) {
                found = true;
            }
        }

        // 如果已是最后一个输入框，尝试提交
        if (found) {
            submitCurrent();
        }
    }

    /**
     * 聚焦到第一个可用的输入框
     */
    function focusFirstInput() {
        var container = getContainer();
        var firstInput = container.querySelector('.gf-blank-input:not(:disabled)');
        if (firstInput) {
            firstInput.focus();
        }
    }

    /* ======================== 答案验证逻辑 ======================== */

    /**
     * 提交当前题目的答案
     * @returns {Object|null} 判定结果
     */
    function submitCurrent() {
        if (!questions || currentIndex >= questions.length) {
            return null;
        }

        var question = questions[currentIndex];
        var blanks = blankPositions;
        var userAnswerObj = collectUserAnswers(question.id);

        // 检查是否有未填写的空
        var emptyCount = 0;
        for (var key in userAnswerObj) {
            if (userAnswerObj.hasOwnProperty(key) && !userAnswerObj[key]) {
                emptyCount++;
            }
        }

        if (emptyCount === blanks.length) {
            alert('请先填写至少一个空白！');
            return null;
        }

        // 判定每个空的答案
        var allCorrect = true;
        var detailedResults = [];

        for (var b = 0; b < blanks.length; b++) {
            var userAns = userAnswerObj[b] || '';
            var correctAns = blanks[b].answer || '';
            var isCorrect = checkSingleAnswer(userAns, correctAns, blanks[b]);

            detailedResults.push({
                blankIndex: b,
                userAnswer: userAns,
                correctAnswer: correctAns,
                correct: isCorrect
            });

            if (!isCorrect) {
                allCorrect = false;
            }
        }

        // 组合最终结果
        var finalResult = {
            correct: allCorrect,
            userAnswer: userAnswerObj,
            correctAnswer: combineCorrectAnswers(blanks),
            questionId: question.id,
            timestamp: new Date().getTime(),
            explanation: question.explanation || '',
            details: detailedResults
        };

        // 记录结果
        saveUserAnswers(question.id, userAnswerObj);
        results[currentIndex] = finalResult;

        // 提交到 GrammarCore
        if (typeof GrammarCore !== 'undefined' && GrammarCore.judgeAnswer) {
            // 对于填空题，将多个答案组合成一个字符串提交
            var combinedUserAnswer = combineUserAnswers(userAnswerObj);
            GrammarCore.judgeAnswer(question, combinedUserAnswer);
            GrammarCore.submitAnswer(question.id, combinedUserAnswer);
        }

        // 显示反馈
        showFeedback(finalResult);

        // 更新输入框状态
        markInputStates(finalResult);

        // 触发回调
        if (callbacks.onAnswer) {
            callbacks.onAnswer(finalResult, question, currentIndex);
        }

        // 单题模式下自动进入下一题
        if (config.submitMode === 'single' && allCorrect) {
            setTimeout(function() {
                nextQuestion();
            }, 1500);
        }

        return finalResult;
    }

    /**
     * 收集用户当前题目的所有输入
     * @param {string} questionId - 题目 ID
     * @returns {Object} 各空的答案 { 0: "answer1", 1: "answer2", ... }
     */
    function collectUserAnswers(questionId) {
        var answers = {};
        var container = getContainer();
        var inputs = container.querySelectorAll('.gf-blank-input[data-question-id="' + questionId + '"]');

        for (var i = 0; i < inputs.length; i++) {
            var blankIndex = parseInt(inputs[i].getAttribute('data-blank-index'), 10);
            answers[blankIndex] = inputs[i].value.trim();
        }

        return answers;
    }

    /**
     * 检查单个空的答案是否正确
     * @param {string} userAnswer - 用户答案
     * @param {string} correctAnswer - 正确答案
     * @param {Object} blankInfo - 空白信息（可能包含备选答案）
     * @returns {boolean} 是否正确
     */
    function checkSingleAnswer(userAnswer, correctAnswer, blankInfo) {
        var normalizedUser = normalizeAnswer(userAnswer);
        var normalizedCorrect = normalizeAnswer(correctAnswer);

        if (normalizedUser === normalizedCorrect) {
            return true;
        }

        // 检查备选答案
        if (blankInfo && blankInfo.alternatives) {
            for (var i = 0; i < blankInfo.alternatives.length; i++) {
                if (normalizeAnswer(blankInfo.alternatives[i]) === normalizedUser) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * 组合正确答案为一个字符串
     * @param {Array} blanks - 空白数组
     * @returns {string} 组合后的答案
     */
    function combineCorrectAnswers(blanks) {
        var parts = [];
        for (var i = 0; i < blanks.length; i++) {
            if (blanks[i] && blanks[i].answer) {
                parts.push(blanks[i].answer);
            }
        }
        return parts.join('; ');
    }

    /**
     * 组合用户答案为一个字符串
     * @param {Object} answerObj - 用户答案对象
     * @returns {string} 组合后的答案
     */
    function combineUserAnswers(answerObj) {
        var parts = [];
        var keys = Object.keys(answerObj).sort(function(a, b) {
            return parseInt(a, 10) - parseInt(b, 10);
        });
        for (var i = 0; i < keys.length; i++) {
            if (answerObj[keys[i]]) {
                parts.push(answerObj[keys[i]]);
            }
        }
        return parts.join('; ');
    }

    /**
     * 显示答案反馈
     * @param {Object} result - 判定结果
     */
    function showFeedback(result) {
        var feedbackArea = document.getElementById('gf-feedback-area');
        if (!feedbackArea) {
            return;
        }

        feedbackArea.style.display = 'block';
        feedbackArea.innerHTML = '';

        var feedbackClass = result.correct ? 'gf-feedback-correct' : 'gf-feedback-wrong';
        var feedbackIcon = result.correct ? '&#10004;' : '&#10006;';
        var feedbackText = result.correct ? '全部正确！' : '存在错误';

        var resultDiv = document.createElement('div');
        resultDiv.className = 'gf-feedback-result ' + feedbackClass;
        resultDiv.innerHTML = '<span class="gf-feedback-icon">' + feedbackIcon + '</span>' +
            '<span class="gf-feedback-text">' + feedbackText + '</span>';
        feedbackArea.appendChild(resultDiv);

        if (!result.correct) {
            // 显示各空的详细正误
            if (result.details) {
                var detailHtml = '<div class="gf-detail-results">';
                for (var d = 0; d < result.details.length; d++) {
                    var detail = result.details[d];
                    var icon = detail.correct ? '&#10004;' : '&#10006;';
                    var cls = detail.correct ? 'detail-correct' : 'detail-wrong';
                    detailHtml += '<div class="gf-detail-item ' + cls + '">';
                    detailHtml += '<span>空' + (d + 1) + ': </span>';
                    detailHtml += '<span>你的答案 "' + escapeHTML(detail.userAnswer) + '"</span>';
                    if (!detail.correct) {
                        detailHtml += '<span> &rarr; 正确: "' + escapeHTML(detail.correctAnswer) + '"</span>';
                    }
                    detailHtml += '</div>';
                }
                detailHtml += '</div>';

                var detailDiv = document.createElement('div');
                detailDiv.innerHTML = detailHtml;
                feedbackArea.appendChild(detailDiv);
            }
        }

        if (result.explanation) {
            var expDiv = document.createElement('div');
            expDiv.className = 'gf-explanation';
            expDiv.innerHTML = '<h4>解析</h4><p>' + escapeHTML(result.explanation) + '</p>';
            feedbackArea.appendChild(expDiv);
        }

        // 更新控制按钮区域
        refreshControls();
    }

    /**
     * 标记输入框的正误状态
     * @param {Object} result - 判定结果
     */
    function markInputStates(result) {
        var container = getContainer();
        var inputs = container.querySelectorAll('.gf-blank-input');

        for (var i = 0; i < inputs.length; i++) {
            inputs[i].disabled = true; // 答题后禁用

            var blankIndex = parseInt(inputs[i].getAttribute('data-blank-index'), 10);
            if (result.details && result.details[blankIndex]) {
                if (result.details[blankIndex].correct) {
                    inputs[i].classList.add('gf-input-correct');
                    inputs[i].classList.remove('gf-input-wrong');
                } else {
                    inputs[i].classList.add('gf-input-wrong');
                    inputs[i].classList.remove('gf-input-correct');
                }
            }
        }
    }

    /**
     * 刷新控制按钮（答题后切换为导航按钮）
     */
    function refreshControls() {
        var controlsEl = document.querySelector('.gf-controls');
        var question = questions[currentIndex];
        if (controlsEl && question) {
            controlsEl.innerHTML = buildControlsHTML(question);
        }
    }

    /* ======================== 提示功能 ======================== */

    /**
     * 显示当前题目的提示
     */
    function showHint() {
        if (!questions || currentIndex >= questions.length) {
            return;
        }

        var question = questions[currentIndex];
        var remaining = getMaxHintsRemaining(question.id);
        if (remaining <= 0) {
            alert('本题提示次数已用完');
            return;
        }

        // 记录提示使用
        if (!hintsUsed[question.id]) {
            hintsUsed[question.id] = 0;
        }
        hintsUsed[question.id]++;
        var hintLevel = hintsUsed[question.id];

        // 根据提示级别提供不同信息
        var hintText = generateHint(question, hintLevel);
        displayHint(hintText);

        // 触发回调
        if (callbacks.onHint) {
            callbacks.onHint(question.id, hintLevel, hintText);
        }

        // 更新提示按钮
        var hintBtn = document.getElementById('gf-btn-hint');
        if (hintBtn) {
            var newRemaining = getMaxHintsRemaining(question.id);
            hintBtn.textContent = '提示 (剩余' + newRemaining + '次)';
            if (newRemaining <= 0) {
                hintBtn.disabled = true;
            }
        }
    }

    /**
     * 生成提示内容
     * @param {Object} question - 题目对象
     * @param {number} level - 提示级别 (1, 2, 3)
     * @returns {string} 提示文本
     */
    function generateHint(question, level) {
        var blanks = blankPositions;
        // 找到第一个未正确填写的空
        var targetBlank = null;
        for (var b = 0; b < blanks.length; b++) {
            var savedAns = getSavedAnswer(question.id, b);
            if (!savedAns || !checkSingleAnswer(savedAns, blanks[b].answer, blanks[b])) {
                targetBlank = blanks[b];
                break;
            }
        }

        if (!targetBlank) {
            return '所有空白都已填写正确！';
        }

        var answer = targetBlank.answer || '';
        var cleanAnswer = answer.replace(/[^a-zA-Z]/g, '');

        switch (level) {
            case 1:
                // 第一级提示：首字母
                return '提示 1: 首字母是 "' + cleanAnswer.charAt(0).toUpperCase() + '"';
            case 2:
                // 第二级提示：词长度
                return '提示 2: 答案共有 ' + cleanAnswer.length + ' 个字母';
            case 3:
                // 第三级提示：显示更多字母（前半部分）
                var halfLen = Math.ceil(cleanAnswer.length / 2);
                var revealed = cleanAnswer.substring(0, halfLen);
                var hidden = '';
                for (var h = halfLen; h < cleanAnswer.length; h++) {
                    hidden += '_';
                }
                return '提示 3: 答案开头是 "' + revealed + hidden + '"';
            default:
                return '没有更多提示了';
        }
    }

    /**
     * 在界面上显示提示
     * @param {string} text - 提示文本
     */
    function displayHint(text) {
        var container = getContainer();
        var existingHint = document.getElementById('gf-hint-display');

        if (!existingHint) {
            var hintDiv = document.createElement('div');
            hintDiv.id = 'gf-hint-display';
            hintDiv.className = 'gf-hint-box';
            container.querySelector('.gf-question-area').appendChild(hintDiv);
            existingHint = hintDiv;
        }

        existingHint.style.display = 'block';
        existingHint.textContent = text;
    }

    /**
     * 获取某道题剩余的提示次数
     * @param {string} questionId - 题目 ID
     * @returns {number} 剩余次数
     */
    function getMaxHintsRemaining(questionId) {
        var used = hintsUsed[questionId] || 0;
        return Math.max(0, config.maxHintsPerQuestion - used);
    }

    /* ======================== 导航与进度 ======================== */

    /**
     * 进入下一题
     * @returns {boolean} 是否成功
     */
    function nextQuestion() {
        if (currentIndex >= questions.length - 1) {
            completeExercise();
            return false;
        }
        currentIndex++;
        render();
        if (callbacks.onNext) {
            callbacks.onNext(currentIndex, questions[currentIndex]);
        }
        return true;
    }

    /**
     * 返回上一题
     * @returns {boolean} 是否成功
     */
    function prevQuestion() {
        if (currentIndex <= 0) {
            return false;
        }
        currentIndex--;
        render();
        restorePreviousAnswers();
        if (callbacks.onPrev) {
            callbacks.onPrev(currentIndex, questions[currentIndex]);
        }
        return true;
    }

    /**
     * 完成整个练习
     * @returns {Object} 练习结果摘要
     */
    function completeExercise() {
        var correctCount = 0;
        var wrongCount = 0;
        var totalBlanks = 0;

        for (var r = 0; r < results.length; r++) {
            if (results[r]) {
                if (results[r].correct) correctCount++;
                else wrongCount++;
            }
        }

        var summary = {
            totalQuestions: questions.length,
            answeredCount: results.filter(function(r) { return r !== undefined && r !== null; }).length,
            correctCount: correctCount,
            wrongCount: wrongCount,
            accuracy: questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0
        };

        renderResults(summary);

        if (callbacks.onComplete) {
            callbacks.onComplete(summary);
        }

        return summary;
    }

    /**
     * 渲染结果页面
     * @param {Object} summary - 结果摘要
     */
    function renderResults(summary) {
        var container = getContainer();
        var accClass = summary.accuracy >= 80 ? 'excellent' :
                        summary.accuracy >= 60 ? 'good' :
                        summary.accuracy >= 40 ? 'fair' : 'poor';

        var html = '<div class="gf-results-wrapper">';
        html += '<h2 class="gf-results-title">填空练习完成！</h2>';
        html += '<div class="gf-score-circle ' + accClass + '">';
        html += '<span class="gf-score-num">' + summary.accuracy + '%</span>';
        html += '<span class="gf-score-label">正确率</span>';
        html += '</div>';
        html += '<div class="gf-stats-row">';
        html += '<div class="gf-stat"><b>' + summary.correctCount + '</b><span>正确</span></div>';
        html += '<div class="gf-stat"><b>' + summary.wrongCount + '</b><span>错误</span></div>';
        html += '</div>';
        html += '<div class="gf-result-actions">';
        html += '<button class="gf-btn gf-btn-primary" onclick="GrammarFill.startNew()">再来一次</button>';
        html += '<button class="gf-btn" onclick="GrammarFill.reviewMistakes()">复习错题</button>';
        html += '</div>';
        html += '</div>';

        container.innerHTML = html;
    }

    /* ======================== 数据存储辅助方法 ======================== */

    /**
     * 保存用户答案
     * @param {string} questionId - 题目 ID
     * @param {Object} answers - 答案对象
     */
    function saveUserAnswers(questionId, answers) {
        userAnswers[questionId] = answers;
    }

    /**
     * 获取保存的用户答案
     * @param {string} questionId - 题目 ID
     * @param {number} blankIndex - 空白索引
     * @returns {string|null} 保存的答案
     */
    function getSavedAnswer(questionId, blankIndex) {
        if (userAnswers[questionId] && userAnswers[questionId][blankIndex] !== undefined) {
            return userAnswers[questionId][blankIndex];
        }
        return null;
    }

    /**
     * 获取某道题的判定结果
     * @param {string} questionId - 题目 ID
     * @returns {Object|null} 判定结果
     */
    function getResultForQuestion(questionId) {
        for (var i = 0; i < results.length; i++) {
            if (results[i] && results[i].questionId === questionId) {
                return results[i];
            }
        }
        return null;
    }

    /**
     * 恢复上一题已填写的答案
     */
    function restorePreviousAnswers() {
        var question = questions[currentIndex];
        if (!question) {
            return;
        }

        var saved = userAnswers[question.id];
        if (!saved) {
            return;
        }

        var container = getContainer();
        for (var key in saved) {
            if (saved.hasOwnProperty(key)) {
                var input = container.querySelector('#gf-input-' + question.id + '-' + key);
                if (input) {
                    input.value = saved[key];
                }
            }
        }
    }

    /* ======================== 公开 API ======================== */

    /**
     * 开始新的填空练习
     * @param {Object} [options] - 练习选项
     * @param {Array} [options.questions] - 自定义题目数组
     * @param {string} [options.topic] - 主题过滤
     * @param {number} [options.count=10] - 题目数量
     * @param {string} [options.mode='single'] - 提交模式: single/batch
     * @param {boolean} [options.hints=true] - 是否启用提示
     * @param {string} [options.containerId] - 容器 ID
     */
    function startNew(options) {
        options = options || {};
        resetState();

        // 应用配置
        if (options.mode) {
            config.submitMode = options.mode;
        }
        if (options.hints !== undefined) {
            config.showHints = options.hints;
        }
        if (options.caseSensitive !== undefined) {
            config.caseSensitive = options.caseSensitive;
        }
        if (options.containerId) {
            containerId = options.containerId;
        }

        // 获取题目
        if (options.questions && options.questions.length > 0) {
            questions = options.questions;
        } else if (typeof GrammarCore !== 'undefined') {
            var allQuestions = GrammarCore.getQuestions();
            // 过滤出填空题型
            var fillQuestions = [];
            for (var i = 0; i < allQuestions.length; i++) {
                if (allQuestions[i].type === 'fill' ||
                    (allQuestions[i].question && allQuestions[i].question.indexOf('___') !== -1) ||
                    (allQuestions[i].blanks && allQuestions[i].blanks.length > 0)) {
                    fillQuestions.push(allQuestions[i]);
                }
            }
            // 如果没有从 core 中获取到填空题，使用内置数据
            questions = fillQuestions.length > 0 ? fillQuestions.slice(0, options.count || 10) : builtInQuestions.slice(0, options.count || 10);
        } else {
            questions = builtInQuestions.slice(0, options.count || 10);
        }

        currentIndex = 0;
        render(options.containerId);
    }

    /**
     * 重置内部状态
     */
    function resetState() {
        questions = [];
        currentIndex = 0;
        userAnswers = {};
        results = [];
        hintsUsed = {};
        blankPositions = [];
        activeInput = null;
    }

    /**
     * 设置回调函数
     * @param {string} eventName - 事件名称
     * @param {Function} handler - 回调函数
     */
    function on(eventName, handler) {
        var key = 'on' + eventName.charAt(0).toUpperCase() + eventName.slice(1);
        if (callbacks.hasOwnProperty(key)) {
            callbacks[key] = handler;
        } else {
            callbacks[eventName] = handler;
        }
    }

    /**
     * 查看错题复习
     */
    function reviewMistakes() {
        if (typeof GrammarCore !== 'undefined' && GrammarCore.getMistakes) {
            var mistakes = GrammarCore.getMistakes();
            var fillMistakes = [];
            for (var i = 0; i < mistakes.length; i++) {
                if (mistakes[i].question.type === 'fill' ||
                    (mistakes[i].question.question && mistakes[i].question.question.indexOf('___') !== -1)) {
                    fillMistakes.push(mistakes[i].question);
                }
            }
            if (fillMistakes.length === 0) {
                alert('太棒了！没有填空题错题。');
                return;
            }
            startNew({ questions: fillMistakes });
        }
    }

    /**
     * 获取当前统计数据
     * @returns {Object} 统计数据
     */
    function getStats() {
        var correct = 0;
        var total = results.length;
        for (var i = 0; i < results.length; i++) {
            if (results[i] && results[i].correct) correct++;
        }
        return {
            total: questions.length,
            current: currentIndex,
            answered: total,
            correct: correct,
            wrong: total - correct,
            accuracy: total > 0 ? Math.round((correct / total) * 100) : 0
        };
    }

    /**
     * 注入内置 CSS 样式
     */
    function injectStyles() {
        if (document.getElementById('grammar-fill-styles')) {
            return;
        }
        var css = createStylesheet();
        var styleEl = document.createElement('style');
        styleEl.id = 'grammar-fill-styles';
        styleEl.type = 'text/css';
        if (styleEl.styleSheet) {
            styleEl.styleSheet.cssText = css;
        } else {
            styleEl.appendChild(document.createTextNode(css));
        }
        document.head.appendChild(styleEl);
    }

    /* ======================== 公开 API 返回 ======================== */

    return {
        startNew: startNew,
        nextQuestion: nextQuestion,
        prevQuestion: prevQuestion,
        submitCurrent: submitCurrent,
        showHint: showHint,
        on: on,
        getStats: getStats,
        reviewMistakes: reviewMistakes,
        setConfig: function(newConfig) {
            for (var k in newConfig) {
                if (newConfig.hasOwnProperty(k) && config.hasOwnProperty(k)) {
                    config[k] = newConfig[k];
                }
            }
        },
        getConfig: function() {
            var copy = {};
            for (var k in config) {
                if (config.hasOwnProperty(k)) copy[k] = config[k];
            }
            return copy;
        },
        resetState: resetState,
        destroy: function() {
            resetState();
            var c = document.getElementById(containerId);
            if (c) c.innerHTML = '';
        },
        injectStyles: injectStyles
    };

    /**
     * 创建内置 CSS 样式表
     * @returns {string} CSS 字符串
     */
    function createStylesheet() {
        return [
            '.gf-fill-wrapper{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:800px;margin:0 auto;padding:20px;color:#333}',
            '.gf-header{margin-bottom:24px}',
            '.gf-progress-bar{background:#e9ecef;border-radius:10px;height:26px;position:relative;overflow:hidden;margin-bottom:12px}',
            '.gf-progress-fill{background:linear-gradient(90deg,#e67e22,#f39c12);height:100%;border-radius:10px;transition:width 0.3s}',
            '.gf-progress-text{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:12px;font-weight:bold;color:#555}',
            '.gf-header-meta{display:flex;gap:10px;align-items:center}',
            '.gf-topic-tag{background:#fef3e2;color:#d35400;padding:4px 14px;border-radius:14px;font-size:13px}',
            '.gf-level-badge{padding:4px 10px;border-radius:12px;font-size:12px;font-weight:bold;color:#fff}',
            '.gf-level-A1,.gf-level-A2{background:#27ae60}.gf-level-B1,.gf-level-B2{background:#3498db}.gf-level-C1,.gf-level-C2{background:#9b59b6}',
            '.gf-mode-tag{background:#eee;color:#666;padding:4px 10px;border-radius:10px;font-size:12px}',
            '.gf-question-area{margin-bottom:24px;padding:24px;background:#fafbfc;border-radius:12px;border:1px solid #eef0f2}',
            '.gf-sentence{font-size:19px;line-height:2.2;color:#2c3e50;display:flex;flex-wrap:wrap;align-items:center;gap:4px}',
            '.gf-context-text{padding:2px 0}',
            '.gf-blank-input{width:120px;height:36px;border:2px solid #3498db;border-radius:6px;text-align:center;font-size:16px;font-weight:bold;color:#2c3e50;outline:none;transition:all 0.2s;margin:0 2px}',
            '.gf-blank-input:focus{border-color:#2980b9;box-shadow:0 0 0 3px rgba(52,152,219,0.2)}',
            '.gf-blank-input::placeholder{color:#aab7c4;font-size:13px;font-weight:normal}',
            '.gf-input-correct{border-color:#27ae60!important;background:#eafaf1;color:#1e8449}',
            '.gf-input-wrong{border-color:#e74c3c!important;background:#fdedec;color:#c0392b}',
            '.gf-blank-marker{display:inline-block;width:8px;height:24px;background:rgba(230,126,34,0.3);border-radius:2px;transition:all 0.2s}',
            '.gf-blank-marker.active{background:rgba(230,126,34,0.6)}',
            '.gf-blank-marker.gf-filled{background:rgba(39,174,96,0.3)}',
            '.gf-blank-marker.gf-empty{background:rgba(231,76,60,0.2)}',
            '.gf-simple-text{font-size:18px;line-height:1.8;color:#2c3e50;margin-bottom:16px}',
            '.gf-standalone-inputs{display:flex;flex-direction:column;gap:12px;margin-top:16px}',
            '.gf-standalone-item{display:flex;align-items:center;gap:10px}',
            '.gf-blank-label{font-weight:bold;color:#555;min-width:50px}',
            '.gf-controls{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:20px;flex-wrap:wrap}',
            '.gf-btn{padding:10px 22px;border:none;border-radius:8px;font-size:15px;cursor:pointer;transition:all 0.2s;font-weight:500}',
            '.gf-btn:disabled{opacity:0.5;cursor:not-allowed}',
            '.gf-btn-primary{background:linear-gradient(135deg,#e67e22,#f39c12);color:#fff}',
            '.gf-btn-primary:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 4px 12px rgba(230,126,34,0.3)}',
            '.gf-btn-submit{background:linear-gradient(135deg,#3498db,#2980b9);color:#fff}',
            .gf-btn-submit:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 4px 12px rgba(52,152,219,0.3)}',
            '.gf-btn-hint{background:#fff3cd;color:#856404;border:1px solid #ffc107}',
            '.gf-btn-nav{background:#f0f2f5;color:#555}',
            '.gf-btn-nav:hover:not(:disabled){background:#e1e4e8}',
            '.gf-feedback-area{margin:20px 0;padding:18px;border-radius:10px;display:none}',
            '.gf-feedback-result{display:flex;align-items:center;gap:10px;padding:14px;border-radius:8px;font-size:17px;font-weight:bold;margin-bottom:12px}',
            '.gf-feedback-correct{background:#d4edda;color:#155724}',
            '.gf-feedback-wrong{background:#f8d7da;color:#721c24}',
            '.gf-feedback-icon{font-size:22px}',
            '.gf-correct-answer-display{padding:10px 14px;background:#fff3cd;color:#856404;border-radius:6px;margin-bottom:12px;font-size:15px}',
            '.gf-correct-answer-display code{background:rgba(0,0,0,0.06);padding:2px 6px;border-radius:4px;font-family:monospace}',
            '.gf-detail-results{margin-bottom:12px}',
            '.gf-detail-item{padding:8px 12px;border-radius:6px;margin-bottom:4px;font-size:14px}',
            '.gf-detail-item.detail-correct{background:#e8f8ef;color:#1e8449}',
            '.gf-detail-item.detail-wrong{background:#fce8ec;color:#c0392b}',
            '.gf-explanation{padding:16px;background:#f8f9fa;border-left:4px solid #e67e22;border-radius:0 8px 8px 0}',
            '.gf-explanation h4{margin:0 0 8px;color:#e67e22;font-size:15px}',
            '.gf-explanation p{margin:0;color:#555;line-height:1.7}',
            '.gf-hint-box{margin-top:14px;padding:12px 16px;background:#fff8e1;border-left:4px solid #ffa000;border-radius:0 8px 8px 0;color:#5d4037;font-size:15px}',
            '.gf-empty-state{text-align:center;padding:60px 20px;color:#999}',
            '.gf-empty-icon{font-size:56px;margin-bottom:16px}',
            '.gf-results-wrapper{text-align:center;padding:40px 20px}',
            '.gf-results-title{font-size:28px;color:#2c3e50;margin-bottom:28px}',
            '.gf-score-circle{width:140px;height:140px;border-radius:50%;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;margin-bottom:24px}',
            '.gf-score-circle.excellent{background:#d4edda;color:#155724}',
            '.gf-score-circle.good{background:#cce5ff;color:#004085}',
            '.gf-score-circle.fair{background:#fff3cd;color:#856404}',
            '.gf-score-circle.poor{background:#f8d7da;color:#721c24}',
            '.gf-score-num{font-size:40px;font-weight:bold;line-height:1}',
            '.gf-score-label{font-size:14px;margin-top:4px}',
            '.gf-stats-row{display:flex;justify-content:center;gap:40px;margin-bottom:28px}',
            '.gf-stat{text-align:center}',
            '.gf-stat b{display:block;font-size:28px;color:#2c3e50}',
            '.gf-stat span{font-size:13px;color:#888}',
            '.gf-result-actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}'
        ].join('\n');
    }
})();
