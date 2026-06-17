/**
 * GrammarCorrect - 语法改错题模块
 *
 * 功能概述：
 * - 错误句子展示
 * - 错误位置标记和高亮
 * - 用户修改输入
 * - 错误类型分类（时态错误、主谓一致、冠词等）
 * - 解析展示（为什么错、如何改正）
 * - 改错统计（各类型错误的出现频率）
 *
 * @module GrammarCorrect
 * @author English Learning Platform
 * @version 1.0.0
 */
var GrammarCorrect = (function() {
    'use strict';

    /* ======================== 内部状态管理 ======================== */

    /** 当前练习的题目列表 */
    var questions = [];

    /** 当前题目索引 */
    var currentIndex = 0;

    /** 用户每道题的修改记录 */
    var userCorrections = {};

    /** 每道题的判定结果数组 */
    var results = [];

    /** 错误类型统计数据 { errorType: count } */
    var errorTypeStats = {};

    /** 容器元素 ID */
    var containerId = 'grammar-correct-container';

    /** 配置项 */
    var config = {
        showErrorHint: true,        // 是否显示错误位置提示（如下划线标记）
        highlightError: true,       // 是否高亮显示错误部分
        allowPartialCorrection: true, // 是否允许只修改部分内容
        caseSensitive: false,       // 答案是否区分大小写
        showExplanation: true       // 是否显示解析
    };

    /** 回调函数集合 */
    var callbacks = {
        onAnswer: null,
        onComplete: null,
        onNext: null,
        onPrev: null
    };

    /* ======================== 错误类型定义 ======================== */

    /**
     * 错误类型分类及其描述信息
     */
    var errorTypes = {
        tense_error: {
            name: '时态错误',
            icon: '&#9201;',
            color: '#e74c3c',
            description: '动词时态使用不当，如过去时该用现在完成时等'
        },
        subject_verb: {
            name: '主谓一致',
            icon: '&#8801;',
            color: '#3498db',
            description: '主语和谓语动词在数上不一致'
        },
        article_error: {
            name: '冠词错误',
            icon: '&#182;',
            color: '#9b59b6',
            description: '冠词 a/an/the 使用错误或遗漏'
        },
        preposition_error: {
            name: '介词错误',
            icon: '&#8599;',
            color: '#e67e22',
            description: '介词选择不当或遗漏'
        },
        word_form: {
            name: '词形错误',
            icon: '&#9998;',
            color: '#1abc9c',
            description: '单词形式不正确，如形容词/副词混用等'
        },
        word_order: {
            name: '语序错误',
            icon: '&#8644;',
            color: '#f39c12',
            description: '句子成分排列顺序不符合英语习惯'
        },
        agreement_error: {
            name: '一致性问题',
            icon: '&#8853;',
            color: '#2ecc71',
            description: '代词、名词等的一致性错误'
        },
        double_negative: {
            name: '双重否定',
            icon: '&#10006;&#10006;',
            color: '#c0392b',
            description: '使用了双重否定结构'
        },
        voice_error: {
            name: '语态错误',
            icon: '&#8635;',
            color: '#2980b9',
            description: '主动/被动语态使用不当'
        },
        spelling_error: {
            name: '拼写错误',
            icon: '&#9747;',
            color: '#7f8c8d',
            description: '单词拼写有误'
        },
        other: {
            name: '其他错误',
            icon: '!',
            color: '#95a5a6',
            description: '其他类型的语法错误'
        }
    };

    /* ======================== 内置示例数据 ======================== */

    /**
     * 内置改错题数据集
     * 每道题包含：id, topic, level, sentence(含错误的句子),
     * correctSentence(正确句子), errorPart(错误部分), correction(改正),
     * errorType(错误类型), explanation(解析)
     */
    var builtInQuestions = [
        {
            id: 'corr_001',
            topic: 'tense_error',
            subTopic: '时态错误',
            level: 'A2',
            sentence: 'I have seen that movie yesterday.',
            correctSentence: 'I saw that movie yesterday.',
            errorPart: 'have seen',
            correction: 'saw',
            errorType: 'tense_error',
            explanation: '"yesterday" 是明确的过去时间状语，应使用一般过去时 saw，不能用现在完成时 have seen。现在完成时不能与确定的过去时间连用。'
        },
        {
            id: 'corr_002',
            topic: 'subject_verb',
            subTopic: '主谓一致',
            level: 'A2',
            sentence: 'The list of items are on the desk.',
            correctSentence: 'The list of items is on the desk.',
            errorPart: 'are',
            correction: 'is',
            errorType: 'subject_verb',
            explanation: '真正的主语是 "The list"（单数），"of items" 是修饰主语的介词短语。谓语动词应与真正的主语保持一致，用 is。'
        },
        {
            id: 'corr_003',
            topic: 'article_error',
            subTopic: '冠词错误',
            level: 'A1',
            sentence: 'She is honest woman.',
            correctSentence: 'She is an honest woman.',
            errorPart: 'honest',
            correction: 'an honest',
            errorType: 'article_error',
            explanation: '"honest" 虽然以 h 开头，但 h 不发音，发音以元音音素 /ɒ/ 开头，因此前面要用不定冠词 an。'
        },
        {
            id: 'corr_004',
            topic: 'preposition_error',
            subTopic: '介词错误',
            level: 'B1',
            sentence: 'He is good in playing basketball.',
            correctSentence: 'He is good at playing basketball.',
            errorPart: 'in',
            correction: 'at',
            errorType: 'preposition_error',
            explanation: '固定搭配 "be good at doing sth." 表示擅长做某事，介词用 at，不用 in。'
        },
        {
            id: 'corr_005',
            topic: 'word_form',
            subTopic: '词形错误',
            level: 'B1',
            sentence: 'She sings beautiful.',
            correctSentence: 'She sings beautifully.',
            errorPart: 'beautiful',
            correction: 'beautifully',
            errorType: 'word_form',
            explanation: 'sings 是动词，需要用副词来修饰。beautiful 是形容词，其副词形式为 beautifully。'
        },
        {
            id: 'corr_006',
            topic: 'word_order',
            subTopic: '语序错误',
            level: 'B1',
            sentence: 'I often go to there.',
            correctSentence: 'I often go there.',
            errorPart: 'to there',
            correction: 'there',
            errorType: 'word_order',
            explanation: 'there 作副词表示地点时，前面不需要加介词 to。"go there" 中 there 直接作地点状语。'
        },
        {
            id: 'corr_007',
            topic: 'agreement_error',
            subTopic: '代词一致性',
            level: 'B1',
            sentence: 'Everyone should bring their own book.',
            correctSentence: 'Everyone should bring his or her own book.',
            errorPart: 'their',
            correction: 'his or her',
            errorType: 'agreement_error',
            explanation: 'Everyone 在语法上是单数（每个人），传统语法要求用单数代词 his 或 her。现代英语中 their 也被广泛接受作为性别中性的单数代词。'
        },
        {
            id: 'corr_008',
            topic: 'double_negative',
            subTopic: '双重否定',
            level: 'A2',
            sentence: 'I don\'t have nothing to say.',
            correctSentence: 'I don\'t have anything to say.',
            errorPart: 'nothing',
            correction: 'anything',
            errorType: 'double_negative',
            explanation: '英语中不能使用双重否定。"don\'t" 已经是否定，后面应使用 anything 表示"任何东西"。双重否定在标准英语中表示肯定含义。'
        },
        {
            id: 'corr_009',
            topic: 'voice_error',
            subTopic: '语态错误',
            level: 'B2',
            sentence: 'The accident was happened last night.',
            correctSentence: 'The accident happened last night.',
            errorPart: 'was happened',
            correction: 'happened',
            errorType: 'voice_error',
            explanation: 'happen 是不及物动词，没有被动语态形式。不及物动词不能用于被动句中。'
        },
        {
            id: 'corr_010',
            topic: 'tense_error',
            subTopic: '现在完成时 vs 一般过去时',
            level: 'B1',
            sentence: 'I have finished my homework just now.',
            correctSentence: 'I finished my homework just now.',
            errorPart: 'have finished',
            correction: 'finished',
            errorType: 'tense_error',
            explanation: '"just now" 表示刚才（过去的某个时间点），应使用一般过去时 finished。现在完成时不能与 just now 连用。'
        },
        {
            id: 'corr_011',
            topic: 'subject_verb',
            subTopic: '集合名词主谓一致',
            level: 'B2',
            sentence: 'The team are having a meeting now.',
            correctSentence: 'The team is having a meeting now.',
            errorPart: 'are',
            correction: 'is',
            errorType: 'subject_verb',
            explanation: '集合名词 team 此处强调整体作为一个单位开会，因此用单数 is。如果强调每个成员各自的行为，可以用复数 are。此处语境倾向于整体概念。'
        },
        {
            id: 'corr_012',
            topic: 'word_form',
            subTopic: '比较级/最高级错误',
            level: 'B1',
            sentence: 'This is the most longest river in the world.',
            correctSentence: 'This is the longest river in the world.',
            errorPart: 'most longest',
            correction: 'longest',
            errorType: 'word_form',
            explanation: 'longest 已经是最高级形式了，不能再加 most。most 不能和 -est 形式的最高级同时使用。'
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
        if (typeof str !== 'string') return '';
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    /**
     * 规范化答案文本（去除首尾空格，统一大小写）
     * @param {string} text - 原始文本
     * @returns {string} 规范化后的文本
     */
    function normalizeText(text) {
        if (typeof text !== 'string') return '';
        var result = text.trim();
        // 统一处理多余空格
        result = result.replace(/\s+/g, ' ');
        if (!config.caseSensitive) {
            result = result.toLowerCase();
        }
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

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 渲染改错练习界面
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
        container.innerHTML = buildExerciseHTML(question);
        bindEvents();
    }

    /**
     * 构建完整的练习界面 HTML
     * @param {Object} question - 当前题目
     * @returns {string} HTML 字符串
     */
    function buildExerciseHTML(question) {
        var html = '';
        html += '<div class="gc-correct-wrapper">';
        html += buildHeaderHTML(question);
        html += buildSentenceDisplayHTML(question);
        html += buildCorrectionInputHTML(question);
        html += buildControlsHTML(question);
        html += buildFeedbackAreaHTML(question);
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

        var html = '<div class="gc-header">';
        html += '<div class="gc-progress-bar">';
        html += '<div class="gc-progress-fill" style="width:' + progressPercent + '%"></div>';
        html += '<span class="gc-progress-text">' + (currentIndex + 1) + ' / ' + questions.length + '</span>';
        html += '</div>';

        html += '<div class="gc-header-meta">';
        html += '<span class="gc-topic-tag">' + escapeHTML(question.subTopic || question.topic || '') + '</span>';

        // 显示错误类型标签
        var errTypeInfo = errorTypes[question.errorType] || errorTypes.other;
        html += '<span class="gc-error-type-tag" style="background-color:' + errTypeInfo.color + '20;color:' + errTypeInfo.color + ';border:1px solid ' + errTypeInfo.color + '40">';
        html += errTypeInfo.icon + ' ' + errTypeInfo.name;
        html += '</span>';

        html += '<span class="gc-level-badge gc-level-' + (question.level || 'B1') + '">' + (question.level || 'B1') + '</span>';
        html += '</div>';

        html += '</div>';
        return html;
    }

    /**
     * 构建带错误标记的句子展示区域
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildSentenceDisplayHTML(question) {
        var sentence = question.sentence || '';
        var errorPart = question.errorPart || '';

        var html = '<div class="gc-sentence-area">';
        html += '<h3 class="gc-sentence-label">找出下列句子中的错误并改正：</h3>';

        // 将句子中的错误部分高亮标记
        if (errorPart && config.highlightError && sentence.indexOf(errorPart) !== -1) {
            var parts = splitByErrorPart(sentence, errorPart);
            html += '<div class="gc-sentence-display" id="gc-sentence-display">';

            for (var i = 0; i < parts.length; i++) {
                if (parts[i].isError) {
                    // 错误部分 - 高亮显示
                    html += '<mark class="gc-error-highlight" ';
                    html += 'style="background:#ffe0e0;color:#c0392b;border-bottom:2px dashed #e74c3c;">';
                    html += escapeHTML(parts[i].text);
                    html += '</mark>';
                } else {
                    // 正常部分
                    html += '<span class="gc-normal-text">' + escapeHTML(parts[i].text) + '</span>';
                }
            }

            html += '</div>';
        } else {
            // 无高亮模式或未找到错误位置
            html += '<div class="gc-sentence-display gc-no-highlight" id="gc-sentence-display">';
            html += '<p class="gc-sentence-text">' + escapeHTML(sentence) + '</p>';
            html += '</div>';
        }

        html += '</div>';
        return html;
    }

    /**
     * 根据错误部分将句子分割成片段
     * @param {string} sentence - 完整句子
     * @param {string} errorPart - 错误部分文本
     * @returns {Array} 片段数组
     */
    function splitByErrorPart(sentence, errorPart) {
        var parts = [];
        var lowerSentence = sentence.toLowerCase();
        var lowerError = errorPart.toLowerCase();
        var searchIndex = lowerSentence.indexOf(lowerError);

        if (searchIndex === -1) {
            return [{ isError: false, text: sentence }];
        }

        // 错误前的文本
        if (searchIndex > 0) {
            parts.push({ isError: false, text: sentence.substring(0, searchIndex) });
        }

        // 错误部分本身
        parts.push({
            isError: true,
            text: sentence.substring(searchIndex, searchIndex + errorPart.length)
        });

        // 错误后的文本
        var afterIndex = searchIndex + errorPart.length;
        if (afterIndex < sentence.length) {
            parts.push({ isError: false, text: sentence.substring(afterIndex) });
        }

        return parts;
    }

    /**
     * 构建用户修改输入区域
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildCorrectionInputHTML(question) {
        var existingResult = getResultForQuestion(question.id);
        var savedCorrection = userCorrections[question.id];

        var html = '<div class="gc-correction-area">';
        html += '<label class="gc-input-label" for="gc-correction-input">你的修改：</label>';

        // 如果已有结果，显示禁用的输入框和正确答案对比
        if (existingResult) {
            html += '<div class="gc-correction-result">';
            html += '<div class="gc-original-correction">';
            html += '<span class="gc-label">你的修改：</span>';
            html += '<code class="' + (existingResult.correct ? 'gc-correct-code' : 'gc-wrong-code') + '">';
            html += escapeHTML(savedCorrection || '(未填写)');
            html += '</code>';
            html += '</div>';

            if (!existingResult.correct) {
                html += '<div class="gc-right-answer">';
                html += '<span class="gc-label">正确修改：</span>';
                html += '<code class="gc-correct-code">' + escapeHTML(question.correction || question.correctSentence) + '</code>';
                html += '</div>';
            }
            html += '</div>';
        } else {
            // 可编辑的输入区域
            html += '<textarea ';
            html += 'id="gc-correction-input" ';
            html += 'class="gc-correction-input" ';
            html += 'rows="3" ';
            html += 'placeholder="请输入改正后的完整句子，或仅写出需要修改的部分..." ';
            html += 'spellcheck="false" ';
            if (savedCorrection) {
                html += '>' + escapeHTML(savedCorrection) + '</textarea>';
            } else {
                html += '></textarea>';
            }

            // 提示信息
            html += '<p class="gc-input-hint">';
            html += '提示：你可以直接写出正确的完整句子，也可以只写出需要修改的部分。';
            html += '</p>';
        }

        html += '</div>';
        return html;
    }

    /**
     * 构建控制按钮区域
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildControlsHTML(question) {
        var existingResult = getResultForQuestion(question.id);
        var html = '<div class="gc-controls">';

        if (!existingResult) {
            html += '<button class="gc-btn gc-btn-submit" id="gc-btn-submit" ';
            html += 'onclick="GrammarCorrect.submitCurrent()">提交修改</button>';
        } else {
            html += '<button class="gc-btn gc-btn-nav" id="gc-btn-prev" ';
            html += (currentIndex <= 0 ? 'disabled' : '') + ' ';
            html += 'onclick="GrammarCorrect.prevQuestion()">上一题</button>';

            html += '<button class="gc-btn gc-btn-nav gc-btn-next" id="gc-btn-next" ';
            html += (currentIndex >= questions.length - 1 ? 'disabled' : '') + ' ';
            html += 'onclick="GrammarCorrect.nextQuestion()">下一题</button>';
        }

        html += '</div>';
        return html;
    }

    /**
     * 构建反馈区域（解析展示）
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildFeedbackAreaHTML(question) {
        var existingResult = getResultForQuestion(question.id);
        var html = '<div class="gc-feedback-area" id="gc-feedback-area"';

        if (!existingResult) {
            html += ' style="display:none;"';
        }
        html += '>';

        if (existingResult) {
            var feedbackClass = existingResult.correct ? 'gc-feedback-correct' : 'gc-feedback-wrong';
            var feedbackIcon = existingResult.correct ? '&#10004;' : '&#10006;';
            var feedbackText = existingResult.correct ? '修改正确！' : '修改不完全正确';

            html += '<div class="gc-feedback-result ' + feedbackClass + '">';
            html += '<span class="gc-feedback-icon">' + feedbackIcon + '</span>';
            html += '<span class="gc-feedback-text">' + feedbackText + '</span>';
            html += '</div>';

            // 解析展示
            if (config.showExplanation && question.explanation) {
                var errTypeInfo = errorTypes[question.errorType] || errorTypes.other;

                html += '<div class="gc-explanation-card">';
                html += '<div class="gc-explanation-header">';
                html += '<span class="gc-explanation-icon" style="color:' + errTypeInfo.color + '">' + errTypeInfo.icon + '</span>';
                html += '<h4>解析 - ' + errTypeInfo.name + '</h4>';
                html += '</div>';

                html += '<div class="gc-explanation-body">';
                html += '<p>' + escapeHTML(question.explanation) + '</p>';

                // 为什么错的说明
                html += '<div class="gc-why-wrong">';
                html += '<strong>为什么错：</strong>';
                html += '<p>"' + escapeHTML(question.errorPart) + '" 使用不当。</p>';
                html += '</div>';

                // 如何改正的说明
                html += '<div class="gc-how-to-fix">';
                html += '<strong>如何改正：</strong>';
                html += '<p>将 "' + escapeHTML(question.errorPart) + '" 改为 "<strong>' + escapeHTML(question.correction) + '</strong>"。</p>';
                html += '</div>';

                // 正确句子完整展示
                html += '<div class="gc-full-correct">';
                html += '<strong>正确句子：</strong>';
                html += '<blockquote>' + escapeHTML(question.correctSentence) + '</blockquote>';
                html += '</div>';

                html += '</div>'; // body
                html += '</div>'; // card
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
        return '<div class="gc-empty-state">' +
            '<div class="gc-empty-icon">&#9998;</div>' +
            '<h3>暂无改错题</h3>' +
            <p>找出句子中的语法错误并改正它们！</p>` +
            '<button class="gc-btn gc-btn-primary" onclick="GrammarCorrect.startNew()">开始改错练习</button>' +
            '</div>';
    }

    /* ======================== 事件处理 ======================== */

    /**
     * 绑定 DOM 事件
     */
    function bindEvents() {
        var container = getContainer();
        var textarea = document.getElementById('gc-correction-input');

        if (textarea) {
            addEvent(textarea, 'keydown', handleTextareaKeydown);
        }

        addEvent(document, 'keydown', handleGlobalKeydown);
    }

    /**
     * 文本框按键事件
     * @param {KeyboardEvent} e - 键盘事件
     */
    function handleTextareaKeydown(e) {
        // Ctrl+Enter 提交
        if ((e.keyCode || e.which) === 13 && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            submitCurrent();
        }
    }

    /**
     * 全局键盘快捷键
     * @param {KeyboardEvent} e - 键盘事件
     */
    function handleGlobalKeydown(e) {
        var keyCode = e.keyCode || e.which;

        // 左右箭头导航（当不在输入框内时）
        if (document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'INPUT') {
            if (keyCode === 37) prevQuestion();
            if (keyCode === 39) nextQuestion();
        }
    }

    /* ======================== 答案判定逻辑 ======================== */

    /**
     * 提交当前题目的修改
     * @returns {Object|null} 判定结果
     */
    function submitCurrent() {
        if (!questions || currentIndex >= questions.length) {
            return null;
        }

        var question = questions[currentIndex];
        var textarea = document.getElementById('gc-correction-input');

        if (!textarea) {
            return null;
        }

        var userCorrection = textarea.value.trim();

        if (!userCorrection) {
            alert('请先输入你的修改！');
            textarea.focus();
            return null;
        }

        // 判定用户修改是否正确
        var judgeResult = judgeCorrection(question, userCorrection);

        // 记录用户的修改
        userCorrections[question.id] = userCorrection;
        results[currentIndex] = judgeResult;

        // 更新错误类型统计
        if (!judgeResult.correct) {
            updateErrorStats(question.errorType);
        }

        // 提交到 GrammarCore
        if (typeof GrammarCore !== 'undefined' && GrammarCore.judgeAnswer) {
            GrammarCore.judgeAnswer(question, userCorrection);
            GrammarCore.submitAnswer(question.id, userCorrection);
        }

        // 显示反馈
        render(); // 重新渲染以显示结果

        // 触发回调
        if (callbacks.onAnswer) {
            callbacks.onAnswer(judgeResult, question, currentIndex);
        }

        return judgeResult;
    }

    /**
     * 判定用户的修改是否正确
     * 支持两种匹配方式：
     * 1. 用户输入的是完整正确句子
     * 2. 用户只输入了需要修改的部分（即 correction）
     * @param {Object} question - 题目对象
     * @param {string} userCorrection - 用户输入的修改
     * @returns {Object} 判定结果
     */
    function judgeCorrection(question, userCorrection) {
        var normalizedUser = normalizeText(userCorrection);
        var normalizedCorrect = normalizeText(question.correctSentence || '');
        var normalizedCorrection = normalizeText(question.correction || '');

        // 方式1：检查是否与完整正确句子匹配
        var fullMatch = (normalizedUser === normalizedCorrect);

        // 方式2：检查是否只写了需要修改的部分
        var partialMatch = (normalizedUser === normalizedCorrection);

        // 方式3：检查用户输入是否包含正确的修改（宽松匹配）
        var containsMatch = false;
        if (normalizedCorrection && normalizedUser.indexOf(normalizedCorrection) !== -1) {
            containsMatch = true;
        }

        // 方式4：检查用户是否去掉了错误部分并写入了正确部分
        var normalizedError = normalizeText(question.errorPart || '');
        var smartMatch = false;
        if (normalizedError && normalizedUser.indexOf(normalizedError) === -1 &&
            (normalizedUser.indexOf(normalizedCorrection) !== -1 ||
             normalizedUser === normalizedCorrect)) {
            smartMatch = true;
        }

        var isCorrect = fullMatch || partialMatch || containsMatch || smartMatch;

        return {
            correct: isCorrect,
            userCorrection: userCorrection,
            expectedCorrection: question.correction,
            correctSentence: question.correctSentence,
            questionId: question.id,
            errorType: question.errorType,
            timestamp: new Date().getTime(),
            matchType: fullMatch ? 'full' : (partialMatch ? 'partial' : (containsMatch ? 'contains' : 'smart')),
            explanation: question.explanation || ''
        };
    }

    /* ======================== 错误统计 ======================== */

    /**
     * 更新错误类型统计数据
     * @param {string} errorType - 错误类型标识
     */
    function updateErrorStats(errorType) {
        if (!errorType) {
            errorType = 'other';
        }
        if (!errorTypeStats[errorType]) {
            errorTypeStats[errorType] = 0;
        }
        errorTypeStats[errorType]++;
    }

    /**
     * 获取所有错误类型的统计信息
     * @returns {Array} 排序后的统计数组
     */
    function getErrorStats() {
        var stats = [];
        for (var type in errorTypeStats) {
            if (errorTypeStats.hasOwnProperty(type)) {
                var info = errorTypes[type] || errorTypes.other;
                stats.push({
                    type: type,
                    name: info.name,
                    icon: info.icon,
                    color: info.color,
                    count: errorTypeStats[type],
                    description: info.description
                });
            }
        }
        // 按出现频率降序排序
        stats.sort(function(a, b) {
            return b.count - a.count;
        });
        return stats;
    }

    /**
     * 重置错误统计
     */
    function resetErrorStats() {
        errorTypeStats = {};
    }

    /**
     * 渲染错误统计面板
     * @returns {string} HTML 字符串
     */
    function renderErrorStatsPanel() {
        var stats = getErrorStats();
        if (stats.length === 0) {
            return '<div class="gc-stats-panel"><p>暂无统计数据</p></div>';
        }

        var maxCount = stats.length > 0 ? stats[0].count : 1;
        var html = '<div class="gc-stats-panel">';
        html += '<h3 class="gc-stats-title">错误类型分布</h3>';
        html += '<div class="gc-stats-list">';

        for (var i = 0; i < stats.length; i++) {
            var stat = stats[i];
            var barWidth = Math.round((stat.count / maxCount) * 100);
            var percentage = getTotalWrongCount() > 0
                ? Math.round((stat.count / getTotalWrongCount()) * 100)
                : 0;

            html += '<div class="gc-stat-item">';
            html += '<div class="gc-stat-header">';
            html += '<span class="gc-stat-name">' + stat.icon + ' ' + stat.name + '</span>';
            html += '<span class="gc-stat-count">' + stat.count + '次 (' + percentage + '%)</span>';
            html += '</div>';
            html += '<div class="gc-stat-bar-bg">';
            html += '<div class="gc-stat-bar-fill" style="width:' + barWidth + '%;background-color:' + stat.color + '"></div>';
            html += '</div>';
            html += '<p class="gc-stat-desc">' + stat.description + '</p>';
            html += '</div>';
        }

        html += '</div>'; // list
        html += '</div>'; // panel
        return html;
    }

    /**
     * 获取总错误次数
     * @returns {number}
     */
    function getTotalWrongCount() {
        var total = 0;
        for (var key in errorTypeStats) {
            if (errorTypeStats.hasOwnProperty(key)) {
                total += errorTypeStats[key];
            }
        }
        return total;
    }

    /* ======================== 导航控制 ======================== */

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
        if (callbacks.onPrev) {
            callbacks.onPrev(currentIndex, questions[currentIndex]);
        }
        return true;
    }

    /**
     * 完成整个改错练习
     * @returns {Object} 结果摘要
     */
    function completeExercise() {
        var correctCount = 0;
        var wrongCount = 0;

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
            accuracy: questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0,
            errorStats: getErrorStats()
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

        var html = '<div class="gc-results-wrapper">';
        html += '<h2 class="gc-results-title">改错练习完成！</h2>';

        // 得分圆环
        html += '<div class="gc-score-circle ' + accClass + '">';
        html += '<span class="gc-score-num">' + summary.accuracy + '%</span>';
        html += '<span class="gc-score-label">正确率</span>';
        html += '</div>';

        // 基本统计
        html += '<div class="gc-basic-stats">';
        html += '<div class="gc-stat-box"><b>' + summary.correctCount + '</b><span>正确</span></div>';
        html += '<div class="gc-stat-box"><b>' + summary.wrongCount + '</b><span>需改进</span></div>';
        html += '</div>';

        // 错误类型分析
        if (summary.errorStats && summary.errorStats.length > 0) {
            html += '<div class="gc-error-analysis">';
            html += '<h3>薄弱环节分析</h3>';
            html += '<div class="gc-error-list">';
            for (var i = 0; i < Math.min(summary.errorStats.length, 5); i++) {
                var es = summary.errorStats[i];
                html += '<div class="gc-error-item" style="border-left:4px solid ' + es.color + '">';
                html += '<span class="gc-err-icon">' + es.icon + '</span>';
                html += '<span class="gc-err-name">' + es.name + '</span>';
                html += '<span class="gc-err-count">' + es.count + '次</span>';
                html += '</div>';
            }
            html += '</div></div>';
        }

        // 操作按钮
        html += '<div class="gc-result-actions">';
        html += '<button class="gc-btn gc-btn-primary" onclick="GrammarCorrect.startNew()">再来一次</button>';
        html += '<button class="gc-btn" onclick="GrammarCorrect.showStats()">查看详细统计</button>';
        html += '</div>';

        html += '</div>';
        container.innerHTML = html;
    }

    /* ======================== 数据辅助方法 ======================== */

    /**
     * 获取某道题的判定结果
     * @param {string} questionId - 题目 ID
     * @returns {Object|null}
     */
    function getResultForQuestion(questionId) {
        for (var i = 0; i < results.length; i++) {
            if (results[i] && results[i].questionId === questionId) {
                return results[i];
            }
        }
        return null;
    }

    /* ======================== 公开 API ======================== */

    /**
     * 开始新的改错练习
     * @param {Object} [options] - 练习选项
     * @param {Array} [options.questions] - 自定义题目数组
     * @param {string} [options.topic] - 主题过滤
     * @param {number} [options.count=10] - 题目数量
     * @param {boolean} [options.highlight=true] - 是否高亮错误
     * @param {string} [options.containerId] - 容器 ID
     */
    function startNew(options) {
        options = options || {};
        resetState();

        if (options.highlight !== undefined) {
            config.highlightError = options.highlight;
        }
        if (options.showExplanation !== undefined) {
            config.showExplanation = options.showExplanation;
        }
        if (options.containerId) {
            containerId = options.containerId;
        }

        // 获取题目
        if (options.questions && options.questions.length > 0) {
            questions = options.questions;
        } else if (typeof GrammarCore !== 'undefined' && GrammarCore.getQuestions) {
            var allQuestions = GrammarCore.getQuestions();
            var corrQuestions = [];
            for (var i = 0; i < allQuestions.length; i++) {
                if (allQuestions[i].type === 'correct' || allQuestions[i].errorPart) {
                    corrQuestions.push(allQuestions[i]);
                }
            }
            questions = corrQuestions.length > 0 ? corrQuestions.slice(0, options.count || 10) : builtInQuestions.slice(0, options.count || 10);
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
        userCorrections = {};
        results = [];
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
     * 显示详细统计面板
     */
    function showStats() {
        var container = getContainer();
        var html = '<div class="gc-stats-page">';
        html += '<h2>改错统计分析</h2>';
        html += renderErrorStatsPanel();
        html += '<div class="gc-stats-actions">';
        html += '<button class="gc-btn gc-btn-primary" onclick="GrammarCorrect.startNew()">继续练习</button>';
        html += '<button class="gc-btn" onclick="GrammarCorrect.resetErrorStats();GrammarCorrect.showStats()">重置统计</button>';
        html += '</div>';
        html += '</div>';
        container.innerHTML = html;
    }

    /**
     * 获取当前统计数据
     * @returns {Object}
     */
    function getStats() {
        var correct = 0;
        for (var i = 0; i < results.length; i++) {
            if (results[i] && results[i].correct) correct++;
        }
        return {
            total: questions.length,
            current: currentIndex,
            answered: results.filter(function(r) { return r !== undefined && r !== null; }).length,
            correct: correct,
            wrong: results.length - correct,
            errorStats: getErrorStats()
        };
    }

    /**
     * 获取所有错误类型定义
     * @returns {Object}
     */
    function getErrorTypes() {
        var copy = {};
        for (var k in errorTypes) {
            if (errorTypes.hasOwnProperty(k)) {
                copy[k] = deepClone(errorTypes[k]);
            }
        }
        return copy;
    }

    /**
     * 深拷贝对象
     * @param {*} obj
     * @returns {*}
     */
    function deepClone(obj) {
        if (obj === null || typeof obj !== 'object') return obj;
        if (obj instanceof Array) {
            var arr = [];
            for (var i = 0; i < obj.length; i++) arr.push(deepClone(obj[i]));
            return arr;
        }
        var copy = {};
        for (var key in obj) {
            if (obj.hasOwnProperty(key)) copy[key] = deepClone(obj[key]);
        }
        return copy;
    }

    /**
     * 注入内置 CSS 样式
     */
    function injectStyles() {
        if (document.getElementById('grammar-correct-styles')) return;
        var css = createStylesheet();
        var styleEl = document.createElement('style');
        styleEl.id = 'grammar-correct-styles';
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
        on: on,
        getStats: getStats,
        showStats: showStats,
        getErrorTypes: getErrorTypes,
        getErrorStats: getErrorStats,
        resetErrorStats: resetErrorStats,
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
            '.gc-correct-wrapper{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:800px;margin:0 auto;padding:20px;color:#333}',
            '.gc-header{margin-bottom:24px}',
            '.gc-progress-bar{background:#e9ecef;border-radius:10px;height:26px;position:relative;overflow:hidden;margin-bottom:12px}',
            '.gc-progress-fill{background:linear-gradient(90deg,#e74c3c,#c0392b);height:100%;border-radius:10px;transition:width 0.3s}',
            '.gc-progress-text{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:12px;font-weight:bold;color:#555}',
            '.gc-header-meta{display:flex;gap:10px;align-items:center;flex-wrap:wrap}',
            '.gc-topic-tag{background:#fdedec;color:#c0392b;padding:4px 14px;border-radius:14px;font-size:13px}',
            '.gc-error-type-tag{padding:4px 12px;border-radius:12px;font-size:13px;font-weight:bold}',
            '.gc-level-badge{padding:4px 10px;border-radius:12px;font-size:12px;font-weight:bold;color:#fff}',
            '.gc-level-A1,.gc-level-A2{background:#27ae60}.gc-level-B1,.gc-level-B2{background:#3498db}.gc-level-C1,.gc-level-C2{background:#9b59b6}',
            '.gc-sentence-area{margin-bottom:24px;padding:24px;background:#fafbfc;border-radius:12px;border:1px solid #eef0f2}',
            '.gc-sentence-label{font-size:15px;color:#666;margin-bottom:14px;font-weight:500}',
            '.gc-sentence-display{font-size:20px;line-height:1.8;color:#2c3e50;padding:16px;background:#fff;border-radius:8px;border:1px solid #e8eaed}',
            '.gc-sentence-display.gc-no-highlight .gc-sentence-text{margin:0}',
            '.gc-normal-text{}',
            '.gc-error-highlight{padding:2px 4px;border-radius:3px;font-weight:bold}',
            '.gc-correction-area{margin-bottom:20px}',
            '.gc-input-label{display:block;font-size:15px;font-weight:600;color:#444;margin-bottom:10px}',
            '.gc-correction-input{width:100%;padding:14px 16px;border:2px solid #ddd;border-radius:10px;font-size:16px;font-family:inherit;line-height:1.6;resize:vertical;outline:none;transition:border-color 0.2s;box-sizing:border-box}',
            '.gc-correction-input:focus{border-color:#e74c3c;box-shadow:0 0 0 3px rgba(231,76,60,0.12)}',
            '.gc-correction-input::placeholder{color:#bbb}',
            '.gc-input-hint{font-size:13px;color:#888;margin-top:8px}',
            '.gc-correction-result{padding:16px;background:#f8f9fa;border-radius:8px;margin-bottom:12px}',
            '.gc-original-correction,.gc-right-answer{margin-bottom:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
            '.gc-label{font-weight:600;color:#555;font-size:14px;min-width:90px}',
            '.gc-correct-code{background:#e8f8ef;color:#1e8449;padding:4px 10px;border-radius:4px;font-family:monospace;font-size:15px}',
            '.gc-wrong-code{background:#fce8ec;color:#c0392b;padding:4px 10px;border-radius:4px;font-family:monospace;font-size:15px}',
            '.gc-controls{display:flex;justify-content:space-between;gap:12px;margin-top:16px}',
            '.gc-btn{padding:10px 24px;border:none;border-radius:8px;font-size:15px;cursor:pointer;transition:all 0.2s;font-weight:500}',
            '.gc-btn:disabled{opacity:0.5;cursor:not-allowed}',
            '.gc-btn-primary{background:linear-gradient(135deg,#e74c3c,#c0392b);color:#fff}',
            '.gc-btn-primary:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 4px 12px rgba(231,76,60,0.3)}',
            '.gc-btn-submit{background:linear-gradient(135deg,#3498db,#2980b9);color:#fff}',
            '.gc-btn-submit:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 4px 12px rgba(52,152,219,0.3)}',
            '.gc-btn-nav{background:#f0f2f5;color:#555}',
            '.gc-btn-nav:hover:not(:disabled){background:#e1e4e8}',
            '.gc-feedback-area{margin:20px 0;display:none}',
            '.gc-feedback-result{display:flex;align-items:center;gap:10px;padding:14px;border-radius:8px;font-size:17px;font-weight:bold;margin-bottom:16px}',
            '.gc-feedback-correct{background:#d4edda;color:#155724}',
            '.gc-feedback-wrong{background:#f8d7da;color:#721c24}',
            '.gc-feedback-icon{font-size:22px}',
            '.gc-explanation-card{border:1px solid #e8eaed;border-radius:12px;overflow:hidden;margin-top:12px}',
            '.gc-explanation-header{display:flex;align-items:center;gap:10px;padding:14px 18px;background:#f8f9fa;border-bottom:1px solid #e8eaed}',
            '.gc-explanation-header h4{margin:0;font-size:16px;color:#333}',
            '.gc-explanation-icon{font-size:20px}',
            '.gc-explanation-body{padding:18px}',
            '.gc-explanation-body p{margin:0 0 12px;color:#555;line-height:1.7;font-size:15px}',
            '.gc-why-wrong,.gc-how-to-fix,.gc-full-correct{margin-top:12px;padding:12px;background:#fff;border-radius:8px;border-left:3px solid #e74c3c}',
            .gc-how-to-fix strong,.gc-why-wrong strong{color:#c0392b}.gc-full-correct strong{color:#27ae60}`,
            '.gc-full-correct blockquote{margin:8px 0 0;padding:8px 14px;background:#eafaf1;border-radius:6px;color:#1e8449;font-style:normal}',
            '.gc-empty-state{text-align:center;padding:60px 20px;color:#999}',
            '.gc-empty-icon{font-size:56px;margin-bottom:16px}',
            '.gc-results-wrapper{text-align:center;padding:40px 20px}',
            '.gc-results-title{font-size:28px;color:#2c3e50;margin-bottom:28px}',
            '.gc-score-circle{width:140px;height:140px;border-radius:50%;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;margin-bottom:24px}',
            '.gc-score-circle.excellent{background:#d4edda;color:#155724}',
            '.gc-score-circle.good{background:#cce5ff;color:#004085}',
            '.gc-score-circle.fair{background:#fff3cd;color:#856404}',
            '.gc-score-circle.poor{background:#f8d7da;color:#721c24}',
            '.gc-score-num{font-size:40px;font-weight:bold;line-height:1}',
            '.gc-score-label{font-size:14px;margin-top:4px}',
            '.gc-basic-stats{display:flex;justify-content:center;gap:40px;margin-bottom:28px}',
            '.gc-stat-box{text-align:center}',
            '.gc-stat-box b{display:block;font-size:32px;color:#2c3e50}',
            '.gc-stat-box span{font-size:13px;color:#888}',
            '.gc-error-analysis{max-width:500px;margin:0 auto 28px;text-align:left}',
            '.gc-error-analysis h3{margin-bottom:14px;color:#2c3e50;text-align:center}',
            '.gc-error-list{display:flex;flex-direction:column;gap:8px}',
            '.gc-error-item{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#f8f9fa;border-radius:8px}',
            '.gc-err-icon{font-size:16px;width:24px;text-align:center}',
            '.gc-err-name{flex:1;font-weight:500;color:#333}',
            '.gc-err-count{color:#e74c3c;font-weight:bold}',
            '.gc-result-actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}',
            '.gc-stats-page{max-width:700px;margin:0 auto;padding:30px 20px}',
            '.gc-stats-page h2{text-align:center;color:#2c3e50;margin-bottom:24px}',
            '.gc-stats-panel{background:#fff;border:1px solid #e8eaed;border-radius:12px;padding:24px}',
            '.gc-stats-title{margin:0 0 20px;color:#2c3e50;font-size:18px}',
            '.gc-stats-list{display:flex;flex-direction:column;gap:16px}',
            '.gc-stat-item{padding:12px;background:#fafbfc;border-radius:8px}',
            '.gc-stat-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}',
            '.gc-stat-name{font-weight:600;font-size:14px;color:#333}',
            .gc-stat-count{font-size:13px;color:#888;font-weight:bold}',
            '.gc-stat-bar-bg{height:8px;background:#eee;border-radius:4px;overflow:hidden;margin-bottom:8px}',
            '.gc-stat-bar-fill{height:100%;border-radius:4px;transition:width 0.3s}',
            '.gc-stat-desc{margin:0;font-size:12px;color:#999;line-height:1.5}',
            '.gc-stats-actions{display:flex;justify-content:center;gap:12px;margin-top:24px}'
        ].join('\n');
    }
})();
