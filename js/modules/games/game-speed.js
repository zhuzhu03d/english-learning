/**
 * 速度挑战游戏模块
 *
 * 限时快速答题游戏，玩家需要在限定时间内尽可能多地
 * 选择正确的中文翻译，训练词汇反应速度。
 *
 * 功能特性：
 * - 限时答题（30秒/60秒/120秒可选）
 * - 快速选择正确翻译（四选一）
 * - 连击加速系统（连续正确缩短显示时间）
 * - 分数倍率系统（速度越快倍率越高）
 * - 速度排行榜
 * - 视觉特效（屏幕闪烁、分数飘字、连击火焰效果）
 *
 * @module GameSpeed
 * @author English Learning Platform
 * @version 1.0.0
 * @requires game-engine.js (GameEngine)
 */
var GameSpeed = (function() {
    'use strict';

    /* ==================== 引擎继承 ==================== */

    var _engine = null;

    function initEngine(options) {
        _engine = {
            init: typeof GameEngine !== 'undefined' ? GameEngine.init : noop,
            start: typeof GameEngine !== 'undefined' ? GameEngine.start : noop,
            pause: typeof GameEngine !== 'undefined' ? GameEngine.pause : noop,
            resume: typeof GameEngine !== 'undefined' ? GameEngine.resume : noop,
            end: typeof GameEngine !== 'undefined' ? GameEngine.end : noop,
            restart: typeof GameEngine !== 'undefined' ? GameEngine.restart : noop,
            destroy: typeof GameEngine !== 'undefined' ? GameEngine.destroy : noop,

            getState: typeof GameEngine !== 'undefined' ? GameEngine.getState : function() { return 'idle'; },
            canOperate: typeof GameEngine !== 'undefined' ? GameEngine.canOperate : function() { return true; },
            getRemainingTime: typeof GameEngine !== 'undefined' ? GameEngine.getRemainingTime : function() { return 60; },
            formatTime: typeof GameEngine !== 'undefined' ? GameEngine.formatTime : function(s) { return s + 's'; },
            setDuration: typeof GameEngine !== 'undefined' ? GameEngine.setDuration : noop,

            addScore: typeof GameEngine !== 'undefined' ? GameEngine.addScore : function(p) { return 10; },
            addError: typeof GameEngine !== 'undefined' ? GameEngine.addError : noop,
            getScore: typeof GameEngine !== 'undefined' ? GameEngine.getScore : function() { return {totalScore:0, combo:0, correctCount:0, wrongCount:0}; },
            getCombo: typeof GameEngine !== 'undefined' ? GameEngine.getCombo : function() { return 0; },

            setDifficulty: typeof GameEngine !== 'undefined' ? GameEngine.setDifficulty : noop,
            getDifficultyName: typeof GameEngine !== 'undefined' ? GameEngine.getDifficultyName : function() { return '普通'; },
            getCurrentDifficultyConfig: typeof GameEngine !== 'undefined' ? GameEngine.getCurrentDifficultyConfig : function() { return {}; },

            playSound: typeof GameEngine !== 'undefined' ? GameEngine.playSound : noop,
            queueAnimation: typeof GameEngine !== 'undefined' ? GameEngine.queueAnimation : noop,
            showFloatingText: typeof GameEngine !== 'undefined' ? GameEngine.showFloatingText : noop,

            renderGamePanel: typeof GameEngine !== 'undefined' ? GameEngine.renderGamePanel : function() { return ''; },
            renderGameOverScreen: typeof GameEngine !== 'undefined' ? GameEngine.renderGameOverScreen : function() { return ''; },
            updateUI: typeof GameEngine !== 'undefined' ? GameEngine.updateUI : noop,

            saveToLeaderboard: typeof GameEngine !== 'undefined' ? GameEngine.saveToLeaderboard : function() { return true; },
            shuffle: typeof GameEngine !== 'undefined' ? GameEngine.shuffle : defaultShuffle
        };

        if (typeof GameEngine !== 'undefined') {
            _engine.init(options);
        }
        return _engine;
    }

    function noop() {}
    function defaultShuffle(arr) { return arr.slice().sort(function() { return Math.random() - 0.5; }); }

    /* ==================== 示例词汇数据 ==================== */

    var SAMPLE_WORDS = [
        // 基础词汇
        { en: 'hello', zh: '你好', phonetic: '/hə\'loʊ/' },
        { en: 'goodbye', zh: '再见', phonetic: /ˌgʊd\'baɪ/ },
        { en: 'thank you', zh: '谢谢', phonetic: /θæŋk juː/ },
        { en: 'please', zh: '请', phonetic: /pliːz/ },
        { en: 'sorry', zh: '对不起', phonetic: /'sɑːri/ },
        { en: 'yes', zh: '是', phonetic: /jes/ },
        { en: 'no', zh: '不', phonetic: /noʊ/ },
        { en: 'love', zh: '爱', phonetic: /lʌv/ },
        { en: 'happy', zh: '快乐', phonetic: /'hæpi/ },
        { en: 'sad', zh: '悲伤', phonetic: /sæd/ },
        { en: 'big', zh: '大的', phonetic: /bɪg/ },
        { en: 'small', zh: '小的', phonetic: /smɔːl/ },
        { en: 'hot', zh: '热的', phonetic: /hɒt/ },
        { en: 'cold', zh: '冷的', phonetic: /koʊld/ },
        { en: 'fast', zh: '快的', phonetic: /fæst/ },
        { en: 'slow', zh: '慢的', phonetic: /sloʊ/ },
        { en: 'new', zh: '新的', phonetic: /nuː/ },
        { en: 'old', zh: '旧的', phonetic: /oʊld/ },
        { en: 'right', zh: '正确/右边', phonetic: /raɪt/ },
        { en: 'wrong', zh: '错误', phonetic: /rɔːŋ/ },
        // 进阶词汇
        { en: 'beautiful', zh: '美丽的', phonetic: /'bjuːtɪfl/ },
        { en: 'wonderful', zh: '精彩的', phonetic: /'wʌndərfl/ },
        { en: 'important', zh: '重要的', phonetic: /ɪmˈpɔːrtnt/ },
        { en: 'different', zh: '不同的', phonetic: /'dɪfrənt/ },
        { en: 'together', zh: '一起', phonetic: /təˈgeðər/ },
        { en: 'remember', zh: '记住', phonetic: /rɪˈmembər/ },
        { en: 'believe', zh: '相信', phonetic: /bɪˈliːv/ },
        { en: 'practice', zh: '练习', phonetic: /'præktɪs/ },
        { en: 'knowledge', zh: '知识', phonetic: /'nɒlɪdʒ/ },
        { en: 'experience', zh: '经验', phonetic: /ɪkˈspɪriəns/ },
        { en: 'opportunity', zh: '机会', phonetic: /ˌɑːpərˈtuːnəti/ },
        { en: 'environment', zh: '环境', phonetic: /ɪnˈvaɪrənmənt/ },
        { en: 'government', zh: '政府', phonetic: /'gʌvərnmənt/ },
        { en: 'education', zh: '教育', phonetic: /ˌedʒuˈkeɪʃn/ },
        { en: 'technology', zh: '技术', phonetic: /tekˈnɒlədʒi/ },
        { en: 'information', zh: '信息', phonetic: /ˌɪnfərˈmeɪʃn/ },
        { en: 'communication', zh: '交流', phonetic: /kəˌmjuːnɪˈkeɪʃn/ },
        { en: 'development', zh: '发展', phonetic: /dɪˈveləpmənt/ },
        { en: 'achievement', zh: '成就', phonetic: /əˈtʃiːvmənt/ },
        { en: 'confidence', zh: '自信', phonetic: /'kɒnfɪdəns/ }
    ];

    /* ==================== 配置常量 ==================== */

    /** 时间模式配置 */
    var TIME_MODES = {
        quick:   { seconds: 30,  name: '闪电战', description: '30秒极速挑战' },
        normal:  { seconds: 60,  name: '标准赛', description: '60秒标准挑战' },
        long:    { seconds: 120, name: '马拉松', description: '120秒持久战' }
    };

    var DEFAULT_CONFIG = {
        timeMode: 'normal',       // 时间模式
        optionsCount: 4,          // 选项数量
        baseScore: 10,            // 基础分
        comboSpeedBonus: 0.5,     // 连击加速比例(每连击减少显示时间%)
        minDisplayTime: 800,      // 最短显示时间(ms)
        maxDisplayTime: 5000,     // 最长显示时间(ms)
        defaultDisplayTime: 3000, // 默认显示时间(ms)
        speedMultiplier: true,    // 是否启用速度倍率
        showPhonetic: false       // 显示音标
    };

    /* ==================== 内部状态 ==================== */

    var _state = {
        initialized: false,
        config: {},
        container: null,

        // 当前题目
        currentQuestion: null,
        options: [],
        correctIndex: -1,
        questionStartTime: 0,
        questionTimerId: null,
        displayTimeLeft: 0,

        // 连击与速度
        currentCombo: 0,
        maxCombo: 0,
        currentDisplayTime: 3000,
        speedMultiplier: 1.0,

        // 统计
        totalQuestions: 0,
        correctAnswers: 0,
        wrongAnswers: 0,
        avgResponseTime: 0,
        responseTimes: [],
        questionHistory: [],

        // 视觉特效
        screenFlashEl: null,
        isFlashing: false
    };

    /* ==================== 初始化 ==================== */

    /**
     * 初始化速度挑战游戏
     * @param {Object} options - 初始化选项
     * @param {HTMLElement|string} options.container - 游戏容器
     * @param {string} [options.timeMode='normal'] - 时间模式 quick/normal/long
     * @param {string} [options.difficulty='normal'] - 难度
     * @param {Array} [options.words] - 自定义词汇
     * @returns {GameSpeed}
     */
    function init(options) {
        options = options || {};

        // 合并配置
        _state.config = {};
        for (var key in DEFAULT_CONFIG) {
            if (DEFAULT_CONFIG.hasOwnProperty(key)) {
                _state.config[key] = DEFAULT_CONFIG[key];
            }
        }
        for (var optKey in options) {
            if (options.hasOwnProperty(optKey)) {
                _state.config[optKey] = options[optKey];
            }
        }

        // 解析容器
        if (typeof options.container === 'string') {
            _state.container = document.querySelector(options.container);
        } else if (options.container instanceof HTMLElement) {
            _state.container = options.container;
        }

        if (!_state.container) {
            console.error('[GameSpeed] 未找到有效容器');
            return getPublicAPI();
        }

        // 获取时间模式设置
        var timeMode = TIME_MODES[_state.config.timeMode] || TIME_MODES.normal;

        // 初始化引擎
        initEngine({
            container: _state.container,
            difficulty: options.difficulty || 'normal',
            duration: timeMode.seconds,
            isCountdown: true,
            callbacks: {
                onTimerTick: onTimerTick,
                onScoreChange: onScoreChange,
                onGameOver: onGameOver
            }
        });

        // 重置统计
        resetStats();

        _state.initialized = true;
        _state.currentDisplayTime = _state.config.defaultDisplayTime;

        // 渲染界面
        render();

        console.log('[GameSpeed] 初始化完成，模式:', timeMode.name, ', 时长:', timeMode.seconds + 's');
        return getPublicAPI();
    }

    /**
     * 重置统计数据
     */
    function resetStats() {
        _state.currentCombo = 0;
        _state.maxCombo = 0;
        _state.currentDisplayTime = _state.config.defaultDisplayTime;
        _state.speedMultiplier = 1.0;
        _state.totalQuestions = 0;
        _state.correctAnswers = 0;
        _state.wrongAnswers = 0;
        _state.responseTimes = [];
        _state.questionHistory = [];
    }

    /* ==================== 游戏控制 ==================== */

    /**
     * 开始游戏
     * @returns {GameSpeed}
     */
    function start() {
        if (!_state.initialized) {
            console.warn('[GameSpeed] 请先调用init()');
            return getPublicAPI();
        }

        resetStats();
        _engine.start();

        // 开始出题
        setTimeout(function() {
            nextQuestion();
        }, 500);

        return getPublicAPI();
    }

    /**
     * 暂停游戏
     * @returns {GameSpeed}
     */
    function pause() {
        stopQuestionTimer();
        _engine.pause();
        renderPauseOverlay();
        return getPublicAPI();
    }

    /**
     * 恢复游戏
     * @returns {GameSpeed}
     */
    function resume() {
        _engine.resume();
        removePauseOverlay();

        // 恢复题目计时
        if (_state.currentQuestion && _state.displayTimeLeft > 0) {
            startQuestionTimer(_state.displayTimeLeft);
        } else {
            nextQuestion();
        }

        return getPublicAPI();
    }

    /**
     * 结束游戏
     * @returns {GameSpeed}
     */
    function end() {
        stopQuestionTimer();

        // 计算平均响应时间
        if (_state.responseTimes.length > 0) {
            var sum = 0;
            for (var i = 0; i < _state.responseTimes.length; i++) {
                sum += _state.responseTimes[i];
            }
            _state.avgResponseTime = Math.round(sum / _state.responseTimes.length);
        }

        _engine.end({
            success: _state.correctAnswers > _state.wrongAnswers,
            stats: {
                totalQuestions: _state.totalQuestions,
                correct: _state.correctAnswers,
                wrong: _state.wrongAnswers,
                maxCombo: _state.maxCombo,
                avgResponseTime: _state.avgResponseTime
            }
        });

        // 保存到排行榜
        _engine.saveToLeaderboard('speed', {
            score: _engine.getScore().totalScore,
            correct: _state.correctAnswers,
            wrong: _state.wrongAnswers,
            maxCombo: _state.maxCombo,
            avgTime: _state.avgResponseTime,
            accuracy: _state.totalQuestions > 0 ?
                Math.round((_state.correctAnswers / _state.totalQuestions) * 100) : 0
        });

        renderGameOver();
        return getPublicAPI();
    }

    /**
     * 重新开始
     * @returns {GameSpeed}
     */
    function restart() {
        stopQuestionTimer();
        resetStats();
        _engine.restart();
        setTimeout(function() { nextQuestion(); }, 500);
        render();
        return getPublicAPI();
    }

    /* ==================== 核心玩法：题目系统 ==================== */

    /**
     * 生成下一道题目
     */
    function nextQuestion() {
        if (!_engine.canOperate()) return;

        stopQuestionTimer();

        // 选择一个随机单词作为题目
        var allWords = _state.config.words && _state.config.words.length > 0 ?
            _state.config.words : SAMPLE_WORDS;

        var wordIndex = Math.floor(Math.random() * allWords.length);
        var word = allWords[wordIndex];

        _state.currentQuestion = word;
        _state.questionStartTime = Date.now();
        _state.totalQuestions++;

        // 生成选项（包含正确答案和干扰项）
        generateOptions(word, allWords);

        // 根据连击数调整显示时间
        adjustDisplayTimeByCombo();

        // 启动题目计时器
        startQuestionTimer(_state.currentDisplayTime);

        // 渲染题目
        renderQuestion();
    }

    /**
     * 生成选择题选项
     * @param {Object} correctWord - 正确答案单词
     * @param {Array} wordPool - 词汇池
     */
    function generateOptions(correctWord, wordPool) {
        var optionCount = _state.config.optionsCount;
        var options = [{ text: correctWord.zh, isCorrect: true }];

        // 收集干扰项（排除正确答案）
        var distractors = [];
        for (var i = 0; i < wordPool.length; i++) {
            if (wordPool[i].en !== correctWord.en) {
                distractors.push(wordPool[i].zh);
            }
        }

        // 打乱干扰项并选取
        distractors = _engine.shuffle(distractors);

        for (var j = 0; j < optionCount - 1 && j < distractors.length; j++) {
            options.push({ text: distractors[j], isCorrect: false });
        }

        // 如果干扰项不够，补充一些通用错误选项
        while (options.length < optionCount) {
            options.push({ text: '未知选项', isCorrect: false });
        }

        // 打乱选项顺序
        options = _engine.shuffle(options);

        // 记录正确答案索引
        _state.options = options;
        for (var k = 0; k < options.length; k++) {
            if (options[k].isCorrect) {
                _state.correctIndex = k;
                break;
            }
        }
    }

    /**
     * 根据连击数调整显示时间
     */
    function adjustDisplayTimeByCombo() {
        if (_state.currentCombo <= 0) {
            _state.currentDisplayTime = _state.config.defaultDisplayTime;
            _state.speedMultiplier = 1.0;
            return;
        }

        // 连击越高，显示时间越短，但不低于最小值
        var reduction = _state.currentCombo * _state.config.comboSpeedBonus * 100; // ms
        _state.currentDisplayTime = Math.max(
            _state.config.minDisplayTime,
            _state.config.defaultDisplayTime - reduction
        );

        // 计算速度倍率（响应越快倍率越高）
        var speedRatio = _state.config.defaultDisplayTime / _state.currentDisplayTime;
        _state.speedMultiplier = Math.min(3.0, 1.0 + (speedRatio - 1.0) * 0.5);
    }

    /**
     * 启动题目计时器
     * @param {number} duration - 时长(ms)
     */
    function startQuestionTimer(duration) {
        _state.displayTimeLeft = duration;
        updateProgressBar(duration);

        _state.questionTimerId = setInterval(function() {
            _state.displayTimeLeft -= 100;
            updateProgressBar(_state.displayTimeLeft);

            if (_state.displayTimeLeft <= 0) {
                handleTimeout();
            }
        }, 100);
    }

    /**
     * 停止题目计时器
     */
    function stopQuestionTimer() {
        if (_state.questionTimerId) {
            clearInterval(_state.questionTimerId);
            _state.questionTimerId = null;
        }
    }

    /**
     * 更新进度条
     * @param {number} remaining - 剩余时间(ms)
     */
    function updateProgressBar(remaining) {
        var bar = document.getElementById('speed-progress-bar');
        if (!bar) return;

        var percent = (remaining / _state.currentDisplayTime) * 100;
        bar.style.width = Math.max(0, percent) + '%';

        // 颜色变化：绿 -> 黄 -> 红
        if (percent > 50) {
            bar.style.background = '#4caf50';
        } else if (percent > 20) {
            bar.style.background = '#ff9800';
        } else {
            bar.style.background = '#f44336';
        }
    }

    /**
     * 处理超时（未在规定时间内作答）
     */
    function handleTimeout() {
        stopQuestionTimer();
        _state.wrongAnswers++;
        _state.currentCombo = 0;
        _state.currentDisplayTime = _state.config.defaultDisplayTime;
        _state.speedMultiplier = 1.0;

        _engine.addError(5); // 超时扣分

        _engine.showFloatingText('超时!', 'error');
        triggerScreenFlash('#f44336');

        // 记录历史
        recordAnswer(false, -1);

        // 下一题
        setTimeout(function() {
            nextQuestion();
        }, 500);
    }

    /* ==================== 答案处理 ==================== */

    /**
     * 处理玩家选择答案
     * @param {number} selectedIndex - 选择的选项索引
     */
    function handleAnswer(selectedIndex) {
        if (!_engine.canOperate()) return;
        if (_state.currentQuestion === null) return;

        stopQuestionTimer();

        // 计算响应时间
        var responseTime = Date.now() - _state.questionStartTime;
        _state.responseTimes.push(responseTime);

        var isCorrect = selectedIndex === _state.correctIndex;

        if (isCorrect) {
            handleCorrectAnswer(selectedIndex, responseTime);
        } else {
            handleWrongAnswer(selectedIndex);
        }

        // 记录历史
        recordAnswer(isCorrect, selectedIndex);

        // 延迟后进入下一题
        setTimeout(function() {
            nextQuestion();
        }, isCorrect ? 400 : 700);
    }

    /**
     * 处理正确答案
     * @param {number} index - 选中索引
     * @param {number} responseTime - 响应时间(ms)
     */
    function handleCorrectAnswer(index, responseTime) {
        _state.correctAnswers++;
        _state.currentCombo++;

        if (_state.currentCombo > _state.maxCombo) {
            _state.maxCombo = _state.currentCombo;
        }

        // 计算得分：基础分 x 速度倍率 x 难度倍率
        var basePoints = _state.config.baseScore;
        if (_state.config.speedMultiplier) {
            basePoints = Math.floor(basePoints * _state.speedMultiplier);
        }

        // 快速回答额外加分（2秒内+5分）
        if (responseTime < 2000) {
            basePoints += 5;
        }

        _engine.addScore(basePoints);

        // 视觉反馈
        highlightOption(index, true);
        _engine.showFloatingText('+' + basePoints + ' (' + _state.currentCombo + '连击!)', 'success');
        triggerScreenFlash('#4caf50');

        // 高连击特效
        if (_state.currentCombo >= 5) {
            showComboEffect(_state.currentCombo);
        }

        // 更新显示
        updateStatsDisplay();
    }

    /**
     * 处理错误答案
     * @param {number} index - 选中索引
     */
    function handleWrongAnswer(index) {
        _state.wrongAnswers++;
        _state.currentCombo = 0;
        _state.currentDisplayTime = _state.config.defaultDisplayTime;
        _state.speedMultiplier = 1.0;

        _engine.addError();

        // 显示正确答案
        highlightOption(index, false);
        highlightOption(_state.correctIndex, true, true); // 显示正确答案

        _engine.showFloatingText('错误!', 'error');
        triggerScreenFlash('#f44336');

        updateStatsDisplay();
    }

    /**
     * 高亮选项
     * @param {number} index - 选项索引
     * @param {boolean} isCorrect - 是否正确
     * @param {boolean} isReveal - 是否为揭示正确答案
     */
    function highlightOption(index, isCorrect, isReveal) {
        var el = document.getElementById('speed-option-' + index);
        if (!el) return;

        if (isCorrect) {
            el.classList.add(isReveal ? 'reveal-correct' : 'selected-correct');
        } else {
            el.classList.add('selected-wrong');
        }
    }

    /**
     * 记录答案到历史
     * @param {boolean} isCorrect - 是否正确
     * @param {number} selectedIndex - 选择索引
     */
    function recordAnswer(isCorrect, selectedIndex) {
        _state.questionHistory.push({
            word: _state.currentQuestion ? _state.currentQuestion.en : '',
            meaning: _state.currentQuestion ? _state.currentQuestion.zh : '',
            isCorrect: isCorrect,
            selectedIndex: selectedIndex,
            correctIndex: _state.correctIndex,
            timestamp: Date.now()
        });
    }

    /* ==================== 视觉特效 ==================== */

    /**
     * 屏幕闪烁效果
     * @param {string} color - 闪烁颜色
     */
    function triggerScreenFlash(color) {
        if (_state.isFlashing) return;
        _state.isFlashing = true;

        var flash = document.createElement('div');
        flash.className = 'speed-screen-flash';
        flash.style.cssText =
            'position:fixed;top:0;left:0;right:0;bottom:0;' +
            'background:' + color + ';opacity:0.15;z-index:9999;' +
            'pointer-events:none;transition:opacity 0.3s ease;';
        document.body.appendChild(flash);

        requestAnimationFrame(function() {
            flash.style.opacity = '0';
        });

        setTimeout(function() {
            if (flash.parentNode) flash.parentNode.removeChild(flash);
            _state.isFlashing = false;
        }, 350);
    }

    /**
     * 显示连击特效
     * @param {number} combo - 连击数
     */
    function showComboEffect(combo) {
        if (!_state.container) return;

        var effect = document.createElement('div');
        effect.className = 'combo-effect';
        effect.innerHTML =
            '<span class="combo-fire">&#128293;</span>' +
            '<span class="combo-text">' + combo + ' COMBO!</span>';

        effect.style.cssText =
            'position:absolute;top:20%;left:50%;transform:translateX(-50%);' +
            'font-size:32px;font-weight:bold;color:#ff6600;' +
            'text-shadow:0 0 20px rgba(255,102,0,0.8);' +
            'z-index:1000;pointer-events:none;' +
            'animation:comboEffectIn 0.6s ease-out forwards;';

        _state.container.appendChild(effect);

        setTimeout(function() {
            if (effect.parentNode) effect.parentNode.removeChild(effect);
        }, 600);
    }

    /**
     * 更新统计显示
     */
    function updateStatsDisplay() {
        var correctEl = document.getElementById('speed-stat-correct');
        var wrongEl = document.getElementById('speed-stat-wrong');
        var comboEl = document.getElementById('speed-stat-combo');

        if (correctEl) correctEl.textContent = _state.correctAnswers;
        if (wrongEl) wrongEl.textContent = _state.wrongAnswers;
        if (comboEl) comboEl.textContent = _state.currentCombo;
    }

    /* ==================== UI渲染 ==================== */

    /**
     * 渲染完整游戏界面
     */
    function render() {
        if (!_state.container) return;

        var html = '';

        // 顶部面板
        html += _engine.renderGamePanel({
            showTimer: true,
            showScore: true,
            showCombo: true,
            showDifficulty: true
        });

        // 主区域
        html += '<div class="speed-game-area" id="speed-game-area">';

        // 实时统计栏
        html += '<div class="speed-stats-bar">';
        html += '<div class="stat-item"><span class="stat-label">正确</span>' +
            '<strong id="speed-stat-correct" class="stat-value stat-correct">0</strong></div>';
        html += '<div class="stat-item"><span class="stat-label">错误</span>' +
            '<strong id="speed-stat-wrong" class="stat-value stat-wrong">0</strong></div>';
        html += '<div class="stat-item"><span class="stat-label">连击</span>' +
            '<strong id="speed-stat-combo" class="stat-value stat-combo">0</strong></div>';
        html += '<div class="stat-item"><span class="stat-label">倍率</span>' +
            '<strong id="speed-stat-multiplier" class="stat-value">x1.0</strong></div>';
        html += '</div>';

        // 题目区域（初始占位）
        html += '<div id="speed-question-area" class="speed-question-area">';
        html += '<div class="waiting-message">按"开始"按钮开始挑战!</div>';
        html += '</div>';

        html += '</div>'; // game-area

        _state.container.innerHTML = html;

        injectStyles();
    }

    /**
     * 渲染当前题目
     */
    function renderQuestion() {
        var area = document.getElementById('speed-question-area');
        if (!area || !_state.currentQuestion) return;

        var q = _state.currentQuestion;
        var html = '';

        // 英文单词展示
        html += '<div class="question-word-display">';
        html += '<h2 class="english-word">' + escapeHtml(q.en) + '</h2>';
        if (_state.config.showPhonetic && q.phonetic) {
            html += '<span class="word-phonetic">' + escapeHtml(q.phonetic) + '</span>';
        }
        html += '</div>';

        // 进度条
        html += '<div class="speed-timer-bar">';
        html += '<div class="timer-progress" id="speed-progress-bar"></div>';
        html += '</div>';

        // 选项列表
        html += '<div class="speed-options-grid">';

        for (var i = 0; i < _state.options.length; i++) {
            var opt = _state.options[i];
            var optClass = 'speed-option';

            html += '<button class="' + optClass + '" ';
            html += 'id="speed-option-' + i + '" ';
            html += 'data-index="' + i + '" ';
            html += 'onclick="GameSpeed.handleAnswer(' + i + ')">';
            html += '<span class="option-label">' + String.fromCharCode(65 + i) + '</span>';
            html += '<span class="option-text">' + escapeHtml(opt.text) + '</span>';
            html += '</button>';
        }

        html += '</div>'; // options-grid

        // 更新倍率显示
        var multEl = document.getElementById('speed-stat-multiplier');
        if (multEl) {
            multEl.textContent = 'x' + _state.speedMultiplier.toFixed(1);
        }

        area.innerHTML = html;
    }

    /**
     * 渲染游戏结束界面
     */
    function renderGameOver() {
        if (!_state.container) return;

        var scoreData = _engine.getScore();
        var accuracy = _state.totalQuestions > 0 ?
            Math.round((_state.correctAnswers / _state.totalQuestions) * 100) : 0;

        var html = _engine.renderGameOverScreen({
            result: accuracy >= 60 ? 'win' : 'lose',
            score: scoreData.totalScore,
            correct: _state.correctAnswers,
            wrong: _state.wrongAnswers,
            timeUsed: _engine.getElapsedTime()
        });

        // 注入额外统计信息
        var extraStats =
            '<div class="speed-extra-stats">' +
            '<div class="extra-row">' +
            '<div class="extra-stat"><span>总题数</span><strong>' + _state.totalQuestions + '</strong></div>' +
            '<div class="extra-stat"><span>正确率</span><strong>' + accuracy + '%</strong></div>' +
            '</div>' +
            '<div class="extra-row">' +
            '<div class="extra-stat"><span>最大连击</span><strong>' + _state.maxCombo + '</strong></div>' +
            '<div class="extra-stat"><span>平均用时</span><strong>' + (_state.avgResponseTime || 0) + 'ms</strong></div>' +
            '</div>' +
            '</div>';

        html = html.replace(
            '<div class="game-over-actions">',
            extraStats + '<div class="game-over-actions">'
        );

        _state.container.innerHTML = html;
    }

    /**
     * 渲染暂停覆盖层
     */
    function renderPauseOverlay() {
        if (!_state.container) return;
        var overlay = document.createElement('div');
        overlay.className = 'speed-pause-overlay';
        overlay.id = 'speed-pause-overlay';
        overlay.innerHTML = _engine.renderPauseScreen();
        _state.container.appendChild(overlay);
    }

    /**
     * 移除暂停覆盖层
     */
    function removePauseOverlay() {
        var el = document.getElementById('speed-pause-overlay');
        if (el && el.parentNode) el.parentNode.removeChild(el);
    }

    /* ==================== 回调函数 ==================== */

    function onTimerTick(data) {
        var timerEl = document.getElementById('game-timer-value');
        if (timerEl) timerEl.textContent = _engine.formatTime(data.remaining || 0);
    }

    function onScoreChange(data) {
        var scoreEl = document.getElementById('game-score-value');
        if (scoreEl) scoreEl.textContent = data.totalScore || 0;
    }

    function onGameOver(result) {
        renderGameOver();
    }

    /* ==================== 事件绑定 ==================== */

    function bindEvents() {
        var handler = function(e) {
            if (e.key === 'Escape') {
                if (_engine.getState() === 'playing') pause();
                else if (_engine.getState() === 'paused') resume();
            } else if (e.key >= '1' && e.key <= '4') {
                // 数字键快捷选择
                if (_engine.canOperate()) {
                    var idx = parseInt(e.key, 10) - 1;
                    handleAnswer(idx);
                }
            }
        };

        var oldHandler = _state._keyHandler;
        if (oldHandler) document.removeEventListener('keydown', oldHandler);
        _state._keyHandler = handler;
        document.addEventListener('keydown', handler);
    }

    /* ==================== 样式注入 ==================== */

    function injectStyles() {
        if (document.getElementById('game-speed-styles')) return;

        var css = [
            '.speed-game-area{padding:25px;max-width:650px;margin:0 auto;}',

            /* 统计栏 */
            '.speed-stats-bar{display:flex;justify-content:center;gap:25px;padding:12px;background:#f8f9fa;border-radius:12px;margin-bottom:20px;}',
            '.speed-stats-bar .stat-item{text-align:center;}',
            '.speed-stats-bar .stat-label{display:block;font-size:12px;color:#888;}',
            '.speed-stats-bar .stat-value{display:block;font-size:22px;font-weight:bold;}',
            '.stat-correct{color:#4caf50;}', '.stat-wrong{color:#f44336;}', '.stat-combo{color:#ff9800;}',

            /* 题目区 */
            '.speed-question-area{text-align:center;min-height:320px;}',
            '.question-word-display{margin-bottom:20px;padding:20px;background:linear-gradient(135deg,#e3f2fd,#bbdefb);border-radius:16px;}',
            '.english-word{font-size:36px;font-weight:bold;color:#1565c0;margin:0;letter-spacing:2px;}',
            '.word-phonetic{font-size:18px;color:#546e7a;display:block;margin-top:5px;}',

            /* 进度条 */
            '.speed-timer-bar{height:6px;background:#eee;border-radius:3px;margin-bottom:25px;overflow:hidden;}',
            '.timer-progress{height:100%;background:#4caf50;border-radius:3px;transition:width 0.1s linear;width:100%;}',

            /* 选项网格 */
            '.speed-options-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:500px;margin:0 auto;}',
            '.speed-option{display:flex;align-items:center;gap:12px;padding:16px 20px;border:2px solid #e0e0e0;border-radius:12px;background:white;cursor:pointer;font-size:18px;transition:all 0.15s ease;text-align:left;user-select:none;}',
            '.speed-option:hover{border-color:#2196f3;background:#e3f2fd;transform:translateY(-2px);box-shadow:0 4px 12px rgba(33,150,243,0.15);}',
            '.speed-option:active{transform:translateY(0);}',
            '.option-label{width:32px;height:32px;border-radius:50%;background:#e8eaf6;color:#3f51b5;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:14px;flex-shrink:0;}',
            '.option-text{flex:1;color:#333;font-weight:500;}',

            /* 选择结果样式 */
            '.speed-option.selected-correct{border-color:#4caf50;background:#e8f5e9;pointer-events:none;}',
            '.speed-option.selected-wrong{border-color:#f44336;background:#ffebee;pointer-events:none;}',
            '.speed-option.reveal-correct{border-color:#4caf50;background:#c8e6c9;pointer-events:none;animation:revealPulse 0.5s ease;}',
            '@keyframes revealPulse{0%,100%{transform:scale(1);}50%{transform:scale(1.03);}}',

            /* 等待消息 */
            '.waiting-message{font-size:20px;color:#999;padding:60px 20px;}',

            /* 暂停遮罩 */
            '.speed-pause-overlay{position:absolute;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.75);z-index:100;display:flex;align-items:center;justify-content:center;border-radius:12px;}',

            /* 额外统计 */
            '.speed-extra-stats{margin:15px 0;padding:15px;background:#f5f5f5;border-radius:10px;}',
            '.extra-row{display:flex;justify-content:space-around;margin:8px 0;}',
            '.extra-stat{text-align:center;}',
            '.extra-stat span{display:block;font-size:12px;color:#888;}',
            '.extra-stat strong{font-size:18px;color:#333;}',

            /* 连击特效动画 */
            '@keyframes comboEffectIn{0%{opacity:0;transform:translateX(-50%) translateY(20px) scale(0.5);}50%{opacity:1;transform:translateX(-50%) translateY(-10px) scale(1.2);}100%{opacity:0;transform:translateX(-50%) translateY(-30px) scale(1);}}',
            '.combo-effect .combo-fire{font-size:40px;margin-right:8px;}',
            '.combo-effect .combo-text{color:#ff6600;}'
        ].join('\n');

        var style = document.createElement('style');
        style.id = 'game-speed-styles';
        style.textContent = css;
        document.head.appendChild(style);
    }

    /* ==================== 工具方法 ==================== */

    function escapeHtml(str) {
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    function getGameState() {
        return {
            totalQuestions: _state.totalQuestions,
            correct: _state.correctAnswers,
            wrong: _state.wrongAnswers,
            combo: _state.currentCombo,
            maxCombo: _state.maxCombo,
            speedMultiplier: _state.speedMultiplier,
            displayTime: _state.currentDisplayTime,
            score: _engine.getScore()
        };
    }

    /**
     * 设置时间模式
     * @param {string} mode - quick/normal/long
     * @returns {GameSpeed}
     */
    function setTimeMode(mode) {
        if (TIME_MODES[mode]) {
            _state.config.timeMode = mode;
            var tm = TIME_MODES[mode];
            _engine.setDuration(tm.seconds);
            console.log('[GameSpeed] 时间模式切换为:', tm.name);
        }
        return getPublicAPI();
    }

    function destroy() {
        stopQuestionTimer();
        if (_state._keyHandler) document.removeEventListener('keydown', _state._keyHandler);
        _engine.destroy();
        _state.initialized = false;
        if (_state.container) _state.container.innerHTML = '';
        console.log('[GameSpeed] 实例已销毁');
    }

    /* ==================== 公共 API ==================== */

    function getPublicAPI() {
        return {
            init: init,
            start: start,
            pause: pause,
            resume: resume,
            end: end,
            restart: restart,
            destroy: destroy,

            // 游戏操作
            handleAnswer: handleAnswer,
            setTimeMode: setTimeMode,
            nextQuestion: nextQuestion,

            // 状态查询
            getGameState: getGameState,

            // 引擎透传
            getState: function() { return _engine.getState(); },
            getScore: function() { return _engine.getScore(); },
            setDifficulty: function(d) { return _engine.setDifficulty(d); },
            getDifficultyName: function() { return _engine.getDifficultyName(); }
        };
    }

    return getPublicAPI();
})();
