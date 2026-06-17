/**
 * GrammarQuiz - 语法选择题模块
 *
 * 功能概述：
 * - 单选题/多选题渲染
 * - 四选一、多选多模式
 * - 选项随机排序
 * - 答案反馈（正确/错误提示 + 解析）
 * - 计时模式
 * - 连续答题模式
 * - 进度条和得分显示
 * - 依赖 GrammarCore 获取题目
 *
 * @module GrammarQuiz
 * @author English Learning Platform
 * @version 1.0.0
 */
var GrammarQuiz = (function() {
    'use strict';

    /* ======================== 内部状态管理 ======================== */

    /** 当前练习的题目列表 */
    var questions = [];

    /** 当前题目的索引 */
    var currentIndex = 0;

    /** 用户每道题的选择记录 */
    var userAnswers = {};

    /** 每道题的判定结果 */
    var results = [];

    /** 当前是否处于多选模式 */
    var isMultipleMode = false;

    /** 是否启用计时模式 */
    var timerEnabled = false;

    /** 计时器引用 */
    var timerInterval = null;

    /** 已用时间（秒） */
    var elapsedTime = 0;

    /** 总得分 */
    var totalScore = 0;

    /** 连续正确计数（连续答题模式） */
    var streakCount = 0;

    /** 最长连续正确记录 */
    var bestStreak = 0;

    /** 是否显示解析 */
    var showExplanation = true;

    /** 选项是否已打乱顺序 */
    var optionsShuffled = false;

    /** 每道题打乱后的选项映射（原始索引 -> 显示位置） */
    var optionMappings = {};

    /** 容器元素 ID */
    var containerId = 'grammar-quiz-container';

    /** 回调函数集合 */
    var callbacks = {
        onAnswer: null,
        onComplete: null,
        onNext: null,
        onPrev: null,
        onTimerTick: null
    };

    /** 配置项 */
    var config = {
        autoAdvance: true,          // 答对后自动进入下一题
        showImmediateFeedback: true, // 立即显示答案反馈
        shuffleOptions: true,       // 随机打乱选项顺序
        timeLimit: 0,               // 单题时间限制（秒），0表示不限时
        totalTimeLimit: 0,          // 总时间限制（秒），0表示不限时
        allowRetry: true,           // 答错后允许重试
        consecutiveMode: false       // 连续答题模式
    };

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 获取容器元素
     * @returns {HTMLElement} 容器 DOM 元素
     */
    function getContainer() {
        var el = document.getElementById(containerId);
        if (!el) {
            // 如果容器不存在，自动创建
            el = document.createElement('div');
            el.id = containerId;
            document.body.appendChild(el);
        }
        return el;
    }

    /**
     * 渲染整个测验界面
     * @param {string} [customContainerId] - 自定义容器 ID
     */
    function render(customContainerId) {
        if (customContainerId) {
            containerId = customContainerId;
        }

        var container = getContainer();
        container.innerHTML = buildQuizHTML();
        bindEvents();

        // 启动计时器
        if (timerEnabled) {
            startTimer();
        }

        updateProgressDisplay();
    }

    /**
     * 构建 Quiz 界面的完整 HTML
     * @returns {string} HTML 字符串
     */
    function buildQuizHTML() {
        if (!questions || questions.length === 0) {
            return buildEmptyHTML();
        }

        var question = questions[currentIndex];
        if (!question) {
            return buildEmptyHTML();
        }

        var html = '';
        html += '<div class="gq-quiz-wrapper">';
        html += buildHeaderHTML(question);
        html += buildQuestionHTML(question);
        html += buildOptionsHTML(question);
        html += buildFeedbackHTML(question);
        html += buildControlsHTML();
        html += '</div>';

        return html;
    }

    /**
     * 构建空状态 HTML
     * @returns {string} HTML 字符串
     */
    function buildEmptyHTML() {
        return '<div class="gq-empty-state">' +
            '<div class="gq-empty-icon">📝</div>' +
            '<h3>暂无题目</h3>' +
            '<p>请先选择语法主题并生成练习</p>' +
            '<button class="gq-btn gq-btn-primary" onclick="GrammarQuiz.startNew()">开始新练习</button>' +
            '</div>';
    }

    /**
     * 构建头部区域（进度条、计时、得分）
     * @param {Object} question - 当前题目
     * @returns {string} HTML 字符串
     */
    function buildHeaderHTML(question) {
        var progressPercent = questions.length > 0
            ? Math.round(((currentIndex) / questions.length) * 100)
            : 0;

        var headerHtml = '<div class="gq-header">';
        headerHtml += '<div class="gq-progress-bar">';
        headerHtml += '<div class="gq-progress-fill" style="width:' + progressPercent + '%"></div>';
        headerHtml += '<span class="gq-progress-text">' + currentIndex + ' / ' + questions.length + '</span>';
        headerHtml += '</div>';

        headerHtml += '<div class="gq-header-info">';
        // 计时显示
        if (timerEnabled) {
            headerHtml += '<div class="gq-timer" id="gq-timer-display">' + formatTime(elapsedTime) + '</div>';
        }
        // 得分显示
        headerHtml += '<div class="gq-score">得分: <strong id="gq-score-value">' + totalScore + '</strong></div>';
        // 连续答题模式下的连续计数
        if (config.consecutiveMode) {
            headerHtml += '<div class="gq-streak">连击: <strong id="gq-streak-value">' + streakCount + '</strong></div>';
        }
        headerHtml += '</div>';
        headerHtml += '</div>';

        return headerHtml;
    }

    /**
     * 构建题目区域
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildQuestionHTML(question) {
        var html = '<div class="gq-question-area">';
        html += '<div class="gq-question-meta">';
        html += '<span class="gq-topic-tag">' + (question.subTopic || question.topic || '') + '</span>';
        html += '<span class="gq-level-badge level-' + (question.level || 'B1') + '">' + (question.level || 'B1') + '</span>';
        html += '</div>';
        html += '<h2 class="gq-question-text" id="gq-question-text">' + escapeHTML(question.question) + '</h2>';
        html += '</div>';
        return html;
    }

    /**
     * 构建选项区域
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildOptionsHTML(question) {
        var options = question.options;
        if (!options || options.length === 0) {
            return '<div class="gq-no-options">该题目没有选项</div>';
        }

        // 判断是否为多选题（答案包含多个字母，如 "AB", "ABC"）
        isMultipleMode = String(question.answer).length > 1 &&
                         /^[A-D]+$/.test(String(question.answer));

        // 打乱选项顺序
        var displayOptions = getShuffledOptions(question);

        var inputType = isMultipleMode ? 'checkbox' : 'radio';
        var groupName = 'gq-option-' + question.id;

        var html = '<div class="gq-options-area" id="gq-options-area">';
        for (var i = 0; i < displayOptions.length; i++) {
            var optLabel = String.fromCharCode(65 + i); // A, B, C, D
            var originalIndex = displayOptions[i].originalIndex;
            var optValue = displayOptions[i].text;

            html += '<label class="gq-option-item" data-index="' + originalIndex + '" data-label="' + optLabel + '">';
            html += '<input type="' + inputType + '" name="' + groupName + '" value="' + optLabel + '" ';
            html += 'class="gq-option-input" id="gq-opt-' + question.id + '-' + optLabel + '" />';
            html += '<span class="gq-option-marker">' + optLabel + '</span>';
            html += '<span class="goption-text">' + escapeHTML(optValue) + '</span>';
            html += '</label>';
        }
        html += '</div>';

        // 多选题需要提交按钮
        if (isMultipleMode) {
            html += '<button class="gq-btn gq-btn-submit" id="gq-submit-multiple" onclick="GrammarQuiz.submitCurrent()">提交答案</button>';
        }

        return html;
    }

    /**
     * 获取打乱后的选项列表
     * @param {Object} question - 题目对象
     * @returns {Array} 包含 {originalIndex, text} 的数组
     */
    function getShuffledOptions(question) {
        var key = question.id;

        if (!config.shuffleOptions && optionMappings[key]) {
            // 不打乱但已有映射，直接使用原始顺序
            var ordered = [];
            for (var j = 0; j < question.options.length; j++) {
                ordered.push({ originalIndex: j, text: question.options[j] });
            }
            return ordered;
        }

        if (!optionMappings[key] || config.shuffleOptions) {
            // 生成新的打乱映射
            var indices = [];
            for (var i = 0; i < question.options.length; i++) {
                indices.push(i);
            }
            if (config.shuffleOptions) {
                indices = shuffleIndices(indices);
            }
            optionMappings[key] = indices;
        }

        var shuffled = [];
        var mapping = optionMappings[key];
        for (var k = 0; k < mapping.length; k++) {
            shuffled.push({
                originalIndex: mapping[k],
                text: question.options[mapping[k]]
            });
        }
        return shuffled;
    }

    /**
     * Fisher-Yates 打乱索引数组
     * @param {Array} arr - 索引数组
     * @returns {Array} 打乱后的数组
     */
    function shuffleIndices(arr) {
        var result = arr.slice();
        for (var i = result.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var temp = result[i];
            result[i] = result[j];
            result[j] = temp;
        }
        return result;
    }

    /**
     * 构建反馈区域（答案反馈 + 解析）
     * @param {Object} question - 题目对象
     * @returns {string} HTML 字符串
     */
    function buildFeedbackHTML(question) {
        var existingResult = getResultForQuestion(question.id);
        if (!existingResult && !config.showImmediateFeedback) {
            return '<div class="gq-feedback-area" id="gq-feedback-area" style="display:none;"></div>';
        }

        var html = '<div class="gq-feedback-area" id="gq-feedback-area"';
        if (!existingResult) {
            html += ' style="display:none;"';
        }
        html += '>';

        if (existingResult) {
            var feedbackClass = existingResult.correct ? 'gq-feedback-correct' : 'gq-feedback-wrong';
            var feedbackIcon = existingResult.correct ? '&#10004;' : '&#10006;';
            var feedbackText = existingResult.correct ? '回答正确！' : '回答错误';

            html += '<div class="gq-feedback-result ' + feedbackClass + '">';
            html += '<span class="gq-feedback-icon">' + feedbackIcon + '</span>';
            html += '<span class="gq-feedback-text">' + feedbackText + '</span>';
            html += '</div>';

            // 显示正确答案
            if (!existingResult.correct) {
                html += '<div class="gq-correct-answer">';
                html += '<strong>正确答案:</strong> ' + escapeHTML(existingResult.correctAnswer);
                html += '</div>';
            }

            // 显示解析
            if (showExplanation && existingResult.explanation) {
                html += '<div class="gq-explanation">';
                html += '<h4>解析</h4>';
                html += '<p>' + escapeHTML(existingResult.explanation) + '</p>';
                html += '</div>';
            }
        }

        html += '</div>';
        return html;
    }

    /**
     * 构建控制按钮区域
     * @returns {string} HTML 字符串
     */
    function buildControlsHTML() {
        var html = '<div class="gq-controls">';

        // 上一题按钮
        html += '<button class="gq-btn gq-btn-nav" id="gq-btn-prev" ';
        html += (currentIndex <= 0 ? 'disabled' : '') + ' ';
        html += 'onclick="GrammarQuiz.prevQuestion()">上一题</button>';

        // 下一题按钮
        html += '<button class="gq-btn gq-btn-nav gq-btn-next" id="gq-btn-next" ';
        html += (currentIndex >= questions.length - 1 ? 'disabled' : '') + ' ';
        html += 'onclick="GrammarQuiz.nextQuestion()">下一题</button>';

        html += '</div>';
        return html;
    }

    /* ======================== 事件处理 ======================== */

    /**
     * 绑定所有 DOM 事件
     */
    function bindEvents() {
        var container = getContainer();

        // 选项点击事件（单选题直接选择即提交）
        var optionInputs = container.querySelectorAll('.gq-option-input[type="radio"]');
        for (var i = 0; i < optionInputs.length; i++) {
            addEvent(optionInputs[i], 'change', handleOptionChange);
        }

        // 键盘快捷键
        addEvent(document, 'keydown', handleKeyDown);
    }

    /**
     * 处理选项变更（单选题）
     * @param {Event} e - 变更事件
     */
    function handleOptionChange(e) {
        if (isMultipleMode) {
            return; // 多选题不自动提交
        }

        var selectedValue = e.target.value;
        submitAnswer(selectedValue);
    }

    /**
     * 处理键盘按键
     * @param {KeyboardEvent} e - 键盘事件
     */
    function handleKeyDown(e) {
        // A/B/C/D 选择选项
        var key = String.fromCharCode(e.keyCode || e.which);
        if (/^[A-D]$/.test(key)) {
            var index = key.charCodeAt(0) - 65; // A=0, B=1, ...
            selectOptionByIndex(index);
            if (!isMultipleMode) {
                submitAnswer(key);
            }
            return;
        }

        // 方向键导航
        switch (e.keyCode || e.which) {
            case 37: // 左箭头 - 上一题
                prevQuestion();
                break;
            case 39: // 右箭头 - 下一题
                nextQuestion();
                break;
            case 13: // 回车 - 提交（多选题）或下一题
                if (isMultipleMode) {
                    submitCurrent();
                } else {
                    nextQuestion();
                }
                break;
        }
    }

    /**
     * 通过索引选择选项
     * @param {number} index - 选项索引 (0-3)
     */
    function selectOptionByIndex(index) {
        var container = getContainer();
        var inputs = container.querySelectorAll('.gq-option-input');
        if (inputs[index]) {
            inputs[index].checked = true;
            // 触发 change 事件以更新视觉状态
            triggerEvent(inputs[index], 'change');
        }
    }

    /**
     * 跨浏览器的事件绑定
     * @param {HTMLElement} element - DOM 元素
     * @param {string} eventType - 事件类型
     * @param {Function} handler - 事件处理函数
     */
    function addEvent(element, eventType, handler) {
        if (element.addEventListener) {
            element.addEventListener(eventType, handler);
        } else if (element.attachEvent) {
            element.attachEvent('on' + eventType, handler);
        }
    }

    /**
     * 触发一个事件
     * @param {HTMLElement} element - DOM 元素
     * @param {string} eventType - 事件类型
     */
    function triggerEvent(element, eventType) {
        if (document.createEvent) {
            var event = document.createEvent('HTMLEvents');
            event.initEvent(eventType, true, true);
            element.dispatchEvent(event);
        } else if (element.fireEvent) {
            element.fireEvent('on' + eventType);
        }
    }

    /* ======================== 答题逻辑 ======================== */

    /**
     * 提交当前题目的答案
     * @param {string} answer - 用户选择的答案（如 "A", "B", "AB" 等）
     * @returns {Object|null} 判定结果
     */
    function submitAnswer(answer) {
        if (!questions || currentIndex >= questions.length) {
            return null;
        }

        var question = questions[currentIndex];

        // 使用 GrammarCore 的判定引擎
        var judgeResult = null;
        if (typeof GrammarCore !== 'undefined' && GrammarCore.judgeAnswer) {
            judgeResult = GrammarCore.judgeAnswer(question, answer);
        } else {
            // 内置简易判定
            judgeResult = internalJudge(question, answer);
        }

        // 记录结果
        userAnswers[question.id] = answer;
        results[currentIndex] = judgeResult;

        // 更新得分
        if (judgeResult.correct) {
            totalScore += 10;
            streakCount++;
            if (streakCount > bestStreak) {
                bestStreak = streakCount;
            }
        } else {
            streakCount = 0;
        }

        // 提交到 GrammarCore（如果可用）
        if (typeof GrammarCore !== 'undefined' && GrammarCore.submitAnswer) {
            GrammarCore.submitAnswer(question.id, answer);
        }

        // 显示反馈
        showFeedback(judgeResult);

        // 标记选项正误
        markOptions(question, judgeResult);

        // 更新显示
        updateProgressDisplay();

        // 触发回调
        if (callbacks.onAnswer) {
            callbacks.onAnswer(judgeResult, question, currentIndex);
        }

        // 自动前进到下一题
        if (config.autoAdvance && judgeResult.correct && currentIndex < questions.length - 1) {
            setTimeout(function() {
                nextQuestion();
            }, 1200);
        }

        return judgeResult;
    }

    /**
     * 内置简易答案判定（当 GrammarCore 不可用时使用）
     * @param {Object} question - 题目
     * @param {string} answer - 用户答案
     * @returns {Object} 判定结果
     */
    function internalJudge(question, answer) {
        var normalizedUser = String(answer).toUpperCase().trim().split('').sort().join('');
        var normalizedCorrect = String(question.answer).toUpperCase().trim().split('').sort().join('');

        return {
            correct: normalizedUser === normalizedCorrect,
            userAnswer: answer,
            correctAnswer: question.answer,
            questionId: question.id,
            timestamp: new Date().getTime(),
            explanation: question.explanation || ''
        };
    }

    /**
     * 标记选项的正确/错误状态
     * @param {Object} question - 题目对象
     * @param {Object} result - 判定结果
     */
    function markOptions(question, result) {
        var container = getContainer();
        var optionItems = container.querySelectorAll('.gq-option-item');

        for (var i = 0; i < optionItems.length; i++) {
            var item = optionItems[i];
            var label = item.getAttribute('data-label');
            item.classList.remove('gq-option-correct', 'gq-option-wrong', 'gq-option-selected');

            // 标记用户选择的选项
            var input = item.querySelector('input');
            if (input && input.checked) {
                item.classList.add('gq-option-selected');
            }

            // 标记正确答案
            var correctLabels = String(result.correctAnswer).toUpperCase().split('');
            if (correctLabels.indexOf(label) !== -1) {
                item.classList.add('gq-option-correct');
            }

            // 标记用户的错误选择
            if (!result.correct && input && input.checked) {
                item.classList.add('gq-option-wrong');
            }
        }
    }

    /**
     * 显示答案反馈
     * @param {Object} result - 判定结果
     */
    function showFeedback(result) {
        var feedbackArea = document.getElementById('gq-feedback-area');
        if (!feedbackArea) {
            return;
        }

        feedbackArea.style.display = 'block';
        feedbackArea.innerHTML = '';

        var feedbackClass = result.correct ? 'gq-feedback-correct' : 'gq-feedback-wrong';
        var feedbackIcon = result.correct ? '&#10004;' : '&#10006;';
        var feedbackText = result.correct ? '回答正确！' : '回答错误';

        var resultDiv = document.createElement('div');
        resultDiv.className = 'gq-feedback-result ' + feedbackClass;
        resultDiv.innerHTML = '<span class="gq-feedback-icon">' + feedbackIcon + '</span>' +
            '<span class="gq-feedback-text">' + feedbackText + '</span>';
        feedbackArea.appendChild(resultDiv);

        if (!result.correct) {
            var correctDiv = document.createElement('div');
            correctDiv.className = 'gq-correct-answer';
            correctDiv.innerHTML = '<strong>正确答案:</strong> ' + escapeHTML(result.correctAnswer);
            feedbackArea.appendChild(correctDiv);
        }

        if (showExplanation && result.explanation) {
            var expDiv = document.createElement('div');
            expDiv.className = 'gq-explanation';
            expDiv.innerHTML = '<h4>解析</h4><p>' + escapeHTML(result.explanation) + '</p>';
            feedbackArea.appendChild(expDiv);
        }
    }

    /**
     * 提交当前多选题的答案
     * @returns {Object|null} 判定结果
     */
    function submitCurrent() {
        var container = getContainer();
        var checkedInputs = container.querySelectorAll('.gq-option-input:checked');
        var selected = [];
        for (var i = 0; i < checkedInputs.length; i++) {
            selected.push(checkedInputs[i].value);
        }
        selected.sort();

        if (selected.length === 0) {
            alert('请至少选择一个选项');
            return null;
        }

        return submitAnswer(selected.join(''));
    }

    /* ======================== 导航控制 ======================== */

    /**
     * 进入下一题
     * @returns {boolean} 是否成功切换
     */
    function nextQuestion() {
        if (currentIndex >= questions.length - 1) {
            // 已是最后一题，完成测验
            completeQuiz();
            return false;
        }

        currentIndex++;
        render();
        resetOptionState();

        if (callbacks.onNext) {
            callbacks.onNext(currentIndex, questions[currentIndex]);
        }
        return true;
    }

    /**
     * 返回上一题
     * @returns {boolean} 是否成功切换
     */
    function prevQuestion() {
        if (currentIndex <= 0) {
            return false;
        }

        currentIndex--;
        render();
        restorePreviousAnswer();

        if (callbacks.onPrev) {
            callbacks.onPrev(currentIndex, questions[currentIndex]);
        }
        return true;
    }

    /**
     * 重置选项状态（用于切换到新题目时）
     */
    function resetOptionState() {
        var container = getContainer();
        var inputs = container.querySelectorAll('.gq-option-input');
        for (var i = 0; i < inputs.length; i++) {
            inputs[i].checked = false;
        }
        var items = container.querySelectorAll('.gq-option-item');
        for (var j = 0; j < items.length; j++) {
            items[j].classList.remove('gq-option-correct', 'gq-option-wrong', 'gq-option-selected');
        }
    }

    /**
     * 恢复上一题已做的选择
     */
    function restorePreviousAnswer() {
        var question = questions[currentIndex];
        if (!question) {
            return;
        }

        var savedAnswer = userAnswers[question.id];
        if (!savedAnswer) {
            return;
        }

        var container = getContainer();
        var labels = savedAnswer.toUpperCase().split('');
        for (var i = 0; i < labels.length; i++) {
            var input = container.querySelector('#gq-opt-' + question.id + '-' + labels[i]);
            if (input) {
                input.checked = true;
            }
        }
    }

    /**
     * 跳转到指定题目
     * @param {number} index - 目标题目索引
     * @returns {boolean} 是否成功跳转
     */
    function goToQuestion(index) {
        if (index < 0 || index >= questions.length) {
            return false;
        }
        currentIndex = index;
        render();
        restorePreviousAnswer();
        return true;
    }

    /* ======================== 计时功能 ======================== */

    /**
     * 启动计时器
     */
    function startTimer() {
        stopTimer();
        elapsedTime = 0;
        timerEnabled = true;
        timerInterval = setInterval(function() {
            elapsedTime++;
            updateTimerDisplay();

            // 检查总时间限制
            if (config.totalTimeLimit > 0 && elapsedTime >= config.totalTimeLimit) {
                stopTimer();
                completeQuiz();
                alert('时间到！测验已自动结束。');
            }

            if (callbacks.onTimerTick) {
                callbacks.onTimerTick(elapsedTime);
            }
        }, 1000);
    }

    /**
     * 停止计时器
     */
    function stopTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    /**
     * 重置计时器
     */
    function resetTimer() {
        stopTimer();
        elapsedTime = 0;
        timerEnabled = false;
        updateTimerDisplay();
    }

    /**
     * 更新计时器显示
     */
    function updateTimerDisplay() {
        var timerEl = document.getElementById('gq-timer-display');
        if (timerEl) {
            timerEl.textContent = formatTime(elapsedTime);
        }
    }

    /**
     * 格式化时间为 MM:SS 格式
     * @param {number} seconds - 秒数
     * @returns {string} 格式化后的时间字符串
     */
    function formatTime(seconds) {
        var mins = Math.floor(seconds / 60);
        var secs = seconds % 60;
        return padZero(mins) + ':' + padZero(secs);
    }

    /**
     * 数字补零
     * @param {number} num - 数字
     * @returns {string} 补零后的字符串
     */
    function padZero(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    /* ======================== 进度与统计 ======================== */

    /**
     * 更新进度条和得分显示
     */
    function updateProgressDisplay() {
        var progressFill = document.querySelector('.gq-progress-fill');
        var progressText = document.querySelector('.gq-progress-text');
        var scoreValue = document.getElementById('gq-score-value');
        var streakValue = document.getElementById('gq-streak-value');

        if (progressFill && questions.length > 0) {
            var percent = Math.round((currentIndex / questions.length) * 100);
            progressFill.style.width = percent + '%';
        }
        if (progressText) {
            progressText.textContent = currentIndex + ' / ' + questions.length;
        }
        if (scoreValue) {
            scoreValue.textContent = totalScore;
        }
        if (streakValue) {
            streakValue.textContent = streakCount;
        }
    }

    /**
     * 获取某道题的判定结果
     * @param {string} questionId - 题目ID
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
     * 完成整个测验
     * @returns {Object} 测验结果摘要
     */
    function completeQuiz() {
        stopTimer();

        var summary = {
            totalQuestions: questions.length,
            answeredCount: Object.keys(userAnswers).length,
            correctCount: 0,
            wrongCount: 0,
            score: totalScore,
            accuracy: 0,
            timeUsed: elapsedTime,
            bestStreak: bestStreak,
            averageTimePerQuestion: questions.length > 0 ? Math.round(elapsedTime / questions.length) : 0,
            details: results.filter(function(r) { return r !== null && r !== undefined; })
        };

        for (var i = 0; i < results.length; i++) {
            if (results[i] && results[i].correct) {
                summary.correctCount++;
            } else if (results[i] && !results[i].correct) {
                summary.wrongCount++;
            }
        }

        if (summary.answeredCount > 0) {
            summary.accuracy = Math.round((summary.correctCount / summary.answeredCount) * 100);
        }

        // 渲染结果页面
        renderResults(summary);

        if (callbacks.onComplete) {
            callbacks.onComplete(summary);
        }

        return summary;
    }

    /**
     * 渲染测验结果页面
     * @param {Object} summary - 结果摘要
     */
    function renderResults(summary) {
        var container = getContainer();
        var accuracyClass = summary.accuracy >= 80 ? 'excellent' :
                            summary.accuracy >= 60 ? 'good' :
                            summary.accuracy >= 40 ? 'fair' : 'poor';

        var html = '<div class="gq-results-wrapper">';
        html += '<h2 class="gq-results-title">测验完成！</h2>';
        html += '<div class="gq-results-score-circle ' + accuracyClass + '">';
        html += '<span class="gq-score-number">' + summary.accuracy + '</span>';
        html += '<span class="gq-score-label">正确率</span>';
        html += '</div>';

        html += '<div class="gq-results-stats">';
        html += '<div class="gq-stat-item"><span class="gq-stat-value">' + summary.correctCount + '</span><span class="gq-stat-label">正确</span></div>';
        html += '<div class="gq-stat-item"><span class="gq-stat-value">' + summary.wrongCount + '</span><span class="gq-stat-label">错误</span></div>';
        html += '<div class="gq-stat-item"><span class="gq-stat-value">' + formatTime(summary.timeUsed) + '</span><span class="gq-stat-label">用时</span></div>';
        html += '<div class="gq-stat-item"><span class="gq-stat-value">' + summary.bestStreak + '</span><span class="gq-stat-label">最长连击</span></div>';
        html += '</div>';

        // 答题详情
        if (summary.details && summary.details.length > 0) {
            html += '<div class="gq-results-details"><h3>答题详情</h3>';
            for (var i = 0; i < summary.details.length; i++) {
                var detail = summary.details[i];
                var icon = detail.correct ? '&#10004;' : '&#10006;';
                var cls = detail.correct ? 'detail-correct' : 'detail-wrong';
                html += '<div class="gq-detail-item ' + cls + '">';
                html += '<span class="gq-detail-icon">' + icon + '</span>';
                html += '<span class="gq-detail-q">Q' + (i + 1) + ': ' + escapeHTML(questions[i].question.substring(0, 40)) + '...</span>';
                html += '</div>';
            }
            html += '</div>';
        }

        html += '<div class="gq-results-actions">';
        html += '<button class="gq-btn gq-btn-primary" onclick="GrammarQuiz.startNew()">再来一次</button>';
        html += '<button class="gq-btn" onclick="GrammarQuiz.reviewMistakes()">查看错题</button>';
        html += '</div>';
        html += '</div>';

        container.innerHTML = html;
    }

    /* ======================== 公开 API 方法 ======================== */

    /**
     * 开始新的测验
     * @param {Object} [options] - 测验选项
     * @param {Array} [options.questions] - 题目数组（如果不传则从 GrammarCore 获取）
     * @param {string} [options.topic] - 语法主题
     * @param {string} [options.category] - 分类
     * @param {number} [options.count=10] - 题目数量
     * @param {boolean} [options.timer=false] - 是否启用计时
     * @param {boolean} [options.consecutive=false] - 是否连续答题模式
     * @param {string} [options.containerId] - 容器 ID
     */
    function startNew(options) {
        options = options || {};

        // 重置状态
        resetState();

        // 应用配置
        if (options.timer) {
            timerEnabled = true;
            config.timeLimit = options.timeLimit || 0;
            config.totalTimeLimit = options.totalTimeLimit || 0;
        }
        if (options.consecutive) {
            config.consecutiveMode = true;
        }
        if (options.showExplanation !== undefined) {
            showExplanation = options.showExplanation;
        }
        if (options.containerId) {
            containerId = options.containerId;
        }

        // 获取题目
        if (options.questions && options.questions.length > 0) {
            questions = options.questions;
        } else if (typeof GrammarCore !== 'undefined' && GrammarCore.createSession) {
            var session = GrammarCore.createSession({
                category: options.category,
                topic: options.topic,
                count: options.count || 10,
                includeMistakes: options.includeMistakes || false
            });
            questions = session ? session.questions : [];
        } else {
            console.warn('GrammarQuiz: 无法获取题目，请提供题目或确保 GrammarCore 已加载');
            questions = [];
        }

        currentIndex = 0;
        render(options.containerId);
    }

    /**
     * 重置所有内部状态
     */
    function resetState() {
        questions = [];
        currentIndex = 0;
        userAnswers = {};
        results = [];
        totalScore = 0;
        streakCount = 0;
        bestStreak = 0;
        elapsedTime = 0;
        optionMappings = {};
        isMultipleMode = false;
        stopTimer();
    }

    /**
     * 设置回调函数
     * @param {string} eventName - 事件名称 (answer, complete, next, prev, timerTick)
     * @param {Function} handler - 回调函数
     */
    function on(eventName, handler) {
        if (callbacks.hasOwnProperty('on' + eventName) || callbacks.hasOwnProperty(eventName)) {
            callbacks[eventName] = handler;
        } else {
            callbacks['on' + eventName] = handler;
        }
    }

    /**
     * 查看错题（跳转到错题复习模式）
     */
    function reviewMistakes() {
        if (typeof GrammarCore !== 'undefined' && GrammarCore.getMistakes) {
            var mistakes = GrammarCore.getMistakes();
            if (mistakes.length === 0) {
                alert('太棒了！没有错题。');
                return;
            }
            var mistakeQuestions = [];
            for (var i = 0; i < mistakes.length; i++) {
                mistakeQuestions.push(mistakes[i].question);
            }
            startNew({
                questions: mistakeQuestions,
                timer: false,
                containerId: containerId
            });
        }
    }

    /**
     * 获取当前测验统计数据
     * @returns {Object} 统计数据
     */
    function getStats() {
        var correct = 0;
        var wrong = 0;
        for (var i = 0; i < results.length; i++) {
            if (results[i]) {
                if (results[i].correct) correct++;
                else wrong++;
            }
        }
        return {
            total: questions.length,
            current: currentIndex,
            answered: Object.keys(userAnswers).length,
            correct: correct,
            wrong: wrong,
            score: totalScore,
            streak: streakCount,
            bestStreak: bestStreak,
            time: elapsedTime
        };
    }

    /**
     * HTML 转义，防止 XSS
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

    /* ======================== 公开 API ======================== */

    return {
        // 核心方法
        startNew: startNew,
        nextQuestion: nextQuestion,
        prevQuestion: prevQuestion,
        goToQuestion: goToQuestion,
        submitCurrent: submitCurrent,
        submitAnswer: submitAnswer,

        // 回调
        on: on,

        // 统计
        getStats: getStats,
        reviewMistakes: reviewMistakes,

        // 配置
        setConfig: function(newConfig) {
            for (var key in newConfig) {
                if (newConfig.hasOwnProperty(key) && config.hasOwnProperty(key)) {
                    config[key] = newConfig[key];
                }
            }
        },
        getConfig: function() {
            var copy = {};
            for (var key in config) {
                if (config.hasOwnProperty(key)) {
                    copy[key] = config[key];
                }
            }
            return copy;
        },

        // 工具
        resetState: resetState,
        destroy: function() {
            stopTimer();
            resetState();
            var container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = '';
            }
        },

        // 内置样式注入（供页面调用一次即可）
        injectStyles: function() {
            if (document.getElementById('grammar-quiz-styles')) {
                return;
            }
            var css = createStylesheet();
            var styleEl = document.createElement('style');
            styleEl.id = 'grammar-quiz-styles';
            styleEl.type = 'text/css';
            if (styleEl.styleSheet) {
                styleEl.styleSheet.cssText = css;
            } else {
                styleEl.appendChild(document.createTextNode(css));
            }
            document.head.appendChild(styleEl);
        }
    };

    /**
     * 创建内置 CSS 样式表
     * @returns {string} CSS 字符串
     */
    function createStylesheet() {
        return [
            '.gq-quiz-wrapper{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:800px;margin:0 auto;padding:20px;color:#333}',
            '.gq-header{margin-bottom:20px}',
            '.gq-progress-bar{background:#e9ecef;border-radius:10px;height:24px;position:relative;overflow:hidden;margin-bottom:10px}',
            '.gq-progress-fill{background:linear-gradient(90deg,#4a90d9,#67b26f);height:100%;border-radius:10px;transition:width 0.3s ease}',
            '.gq-progress-text{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:12px;font-weight:bold;color:#555}',
            '.gq-header-info{display:flex;justify-content:space-between;align-items:center;font-size:14px}',
            '.gq-timer{font-size:18px;font-weight:bold;color:#e74c3c;font-family:monospace}',
            '.gq-score{font-size:16px}.gq-streak{color:#f39c12;font-weight:bold}',
            '.gq-question-area{margin-bottom:24px}',
            '.gq-question-meta{display:flex;gap:8px;margin-bottom:12px}',
            '.gq-topic-tag{background:#e8f4fd;color:#2980b9;padding:4px 12px;border-radius:12px;font-size:13px}',
            '.gq-level-badge{padding:4px 10px;border-radius:12px;font-size:12px;font-weight:bold;color:#fff}',
            '.level-A1,.level-A2{background:#27ae60}.level-B1,.level-B2{background:#3498db}.level-C1,.level-C2{background:#9b59b6}',
            '.gq-question-text{font-size:20px;line-height:1.6;color:#2c3e50}',
            '.gq-options-area{display:flex;flex-direction:column;gap:10px;margin-bottom:20px}',
            '.gq-option-item{display:flex;align-items:center;padding:14px 18px;border:2px solid #ddd;border-radius:10px;cursor:pointer;transition:all 0.2s;background:#fff}',
            '.gq-option-item:hover{border-color:#4a90d9;background:#f8fbff}',
            '.gq-option-item.gq-option-selected{border-color:#4a90d9;background:#eaf2fc}',
            '.gq-option-item.gq-option-correct{border-color:#27ae60;background:#e8f8ef}',
            '.gq-option-item.gq-option-wrong{border-color:#e74c3c;background:#fce8e8}',
            '.gq-option-marker{display:flex;width:32px;height:32px;border-radius:50%;background:#eee;align-items:center;justify-content:center;font-weight:bold;margin-right:14px;flex-shrink:0}',
            '.gq-option-selected .gq-option-marker{background:#4a90d9;color:#fff}',
            '.gq-option-correct .gq-option-marker{background:#27ae60;color:#fff}',
            '.gq-option-wrong .gq-option-marker{background:#e74c3c;color:#fff}',
            '.goption-text{font-size:16px;line-height:1.5}',
            '.gq-option-input{margin-right:8px;transform:scale(1.2)}',
            '.gq-btn-submit{align-self:flex-start;margin-top:8px;padding:10px 28px;font-size:16px}',
            '.gq-feedback-area{margin:20px 0;padding:16px;border-radius:10px;display:none}',
            '.gq-feedback-result{display:flex;align-items:center;gap:10px;padding:12px;border-radius:8px;font-size:16px;font-weight:bold;margin-bottom:10px}',
            '.gq-feedback-correct{background:#d4edda;color:#155724}',
            '.gq-feedback-wrong{background:#f8d7da;color:#721c24}',
            '.gq-feedback-icon{font-size:22px}',
            '.gq-correct-answer{padding:8px 12px;background:#fff3cd;color:#856404;border-radius:6px;margin-bottom:10px}',
            '.gq-explanation{padding:14px;background:#f8f9fa;border-left:4px solid #4a90d9;border-radius:0 8px 8px 0}',
            '.gq-explanation h4{margin:0 0 8px;color:#4a90d9;font-size:15px}',
            '.gq-explanation p{margin:0;color:#555;line-height:1.6}',
            '.gq-controls{display:flex;justify-content:space-between;margin-top:24px}',
            '.gq-btn{padding:10px 24px;border:none;border-radius:8px;font-size:15px;cursor:pointer;transition:all 0.2s;font-weight:500}',
            '.gq-btn:disabled{opacity:0.5;cursor:not-allowed}',
            '.gq-btn-primary{background:linear-gradient(135deg,#4a90d9,#67b26f);color:#fff}',
            .gq-btn-primary:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 4px 12px rgba(74,144,217,0.3)}',
            '.gq-btn-nav{background:#f0f2f5;color:#555}',
            '.gq-btn-nav:hover:not(:disabled){background:#e1e4e8}',
            '.gq-empty-state{text-align:center;padding:60px 20px;color:#999}',
            '.gq-empty-icon{font-size:64px;margin-bottom:16px}',
            '.gq-results-wrapper{text-align:center;padding:40px 20px}',
            '.gq-results-title{font-size:28px;color:#2c3e50;margin-bottom:30px}',
            '.gq-results-score-circle{width:140px;height:140px;border-radius:50%;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;margin-bottom:30px}',
            '.gq-results-score-circle.excellent{background:#d4edda;color:#155724}',
            '.gq-results-score-circle.good{background:#cce5ff;color:#004085}',
            '.gq-results-score-circle.fair{background:#fff3cd;color:#856404}',
            '.gq-results-score-circle.poor{background:#f8d7da;color:#721c24}',
            '.gq-score-number{font-size:42px;font-weight:bold;line-height:1}',
            '.gq-score-label{font-size:14px;margin-top:4px}',
            '.gq-results-stats{display:flex;justify-content:center;gap:30px;margin-bottom:30px;flex-wrap:wrap}',
            '.gq-stat-item{text-align:center}',
            '.gq-stat-value{display:block;font-size:28px;font-weight:bold;color:#2c3e50}',
            '.gq-stat-label{font-size:13px;color:#888}',
            '.gq-results-details{text-align:left;max-width:500px;margin:0 auto 30px}',
            '.gq-results-details h3{margin-bottom:12px;color:#2c3e50}',
            '.gq-detail-item{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:6px;margin-bottom:6px}',
            '.gq-detail-correct{background:#e8f8ef}.gq-detail-wrong{background:#fce8e8}',
            '.gq-detail-icon{font-size:16px}',
            '.gq-detail-q{font-size:14px;color:#444}',
            '.gq-results-actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}'
        ].join('\n');
    }
})();
