/**
 * 字母重组游戏模块
 *
 * 玩家需要将打乱顺序的字母重新排列成正确的英文单词，
 * 通过这种方式加深对单词拼写的记忆。
 *
 * 功能特性：
 * - 打乱单词字母顺序
 * - 拖拽排列或点击排列双模式
 * - 提示系统（固定首字母、减少选项）
 * - 时间压力模式
 * - 关卡系统（从短单词到长单词递进）
 * - 字母块放入正确位置的动画效果
 *
 * @module GameScramble
 * @author English Learning Platform
 * @version 1.0.0
 * @requires game-engine.js (GameEngine)
 */
var GameScramble = (function() {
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

            addScore: typeof GameEngine !== 'undefined' ? GameEngine.addScore : function(p) { return 10; },
            addError: typeof GameEngine !== 'undefined' ? GameEngine.addError : noop,
            getScore: typeof GameEngine !== 'undefined' ? GameEngine.getScore : function() { return {totalScore: 0, combo: 0}; },
            getCombo: typeof GameEngine !== 'undefined' ? GameEngine.getCombo : function() { return 0; },

            setDifficulty: typeof GameEngine !== 'undefined' ? GameEngine.setDifficulty : noop,
            getDifficultyName: typeof GameEngine !== 'undefined' ? GameEngine.getDifficultyName : function() { return '普通'; },
            getCurrentDifficultyConfig: typeof GameEngine !== 'undefined' ? GameEngine.getCurrentDifficultyConfig : function() { return {hintLimit: 3}; },

            setLevel: typeof GameEngine !== 'undefined' ? GameEngine.setLevel : noop,
            completeLevel: typeof GameEngine !== 'undefined' ? GameEngine.completeLevel : noop,
            setLevelProgress: typeof GameEngine !== 'undefined' ? GameEngine.setLevelProgress : noop,
            getLevelInfo: typeof GameEngine !== 'undefined' ? GameEngine.getLevelInfo : function() { return {current: 1}; },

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

    /**
     * 内置词汇库，按长度分组
     */
    var SAMPLE_WORDS = [
        // 3-4字母 (Level 1)
        { word: 'cat', meaning: '猫', phonetic: '/kæt/' },
        { word: 'dog', meaning: '狗', phonetic: '/dɔːg/' },
        { word: 'sun', meaning: '太阳', phonetic: '/sʌn/' },
        { word: 'run', meaning: '跑', phonetic: '/rʌn/' },
        { word: 'box', meaning: '盒子', phonetic: '/bɒks/' },
        { word: 'pen', meaning: '钢笔', phonetic: '/pen/' },
        { word: 'cup', meaning: '杯子', phonetic: '/kʌp/' },
        { word: 'hat', meaning: '帽子', phonetic: '/hæt/' },
        { word: 'red', meaning: '红色', phonetic: '/red/' },
        { word: 'big', meaning: '大的', phonetic: '/bɪg/' },
        { word: 'hot', meaning: '热的', phonetic: '/hɒt/' },
        { word: 'sky', meaning: '天空', phonetic: '/skaɪ/' },
        // 5-6字母 (Level 2)
        { word: 'apple', meaning: '苹果', phonetic: '/\'æpl/' },
        { word: 'happy', meaning: '快乐的', phonetic: /'hæpi/ },
        { word: 'water', meaning: '水', phonetic: /'wɔːtər/ },
        { word: 'green', meaning: '绿色', phonetic: /'griːn/ },
        { word: 'house', meaning: '房子', phonetic: /haʊs/ },
        { word: 'music', meaning: '音乐', phonetic: /'mjuːzɪk/ },
        { word: 'dream', meaning: '梦想', phonetic: /driːm/ },
        { word: 'smile', meaning: '微笑', phonetic: /smaɪl/ },
        { word: 'world', meaning: '世界', phonetic: /wɜːld/ },
        { word: 'heart', meaning: '心', phonetic: /hɑːrt/ },
        // 7-8字母 (Level 3)
        { word: 'student', meaning: '学生', phonetic: /'stjuːdnt/ },
        { word: 'teacher', meaning: '老师', phonetic: /'tiːtʃər/ },
        { word: 'morning', meaning: '早晨', phonetic: /'mɔːrnɪŋ/ },
        { word: 'evening', meaning: '傍晚', phonetic: /'iːvnɪŋ/ },
        { word: 'weather', meaning: '天气', phonetic: /'weðər/ },
        { word: 'country', meaning: '国家', phonetic: /'kʌntri/ },
        { word: 'library', meaning: '图书馆', phonetic: /'laɪbreri/ },
        { word: 'garden', meaning: '花园', phonetic: /'gɑːrdn/ },
        // 9+字母 (Level 4)
        { word: 'beautiful', meaning: '美丽的', phonetic: /'bjuːtɪfl/ },
        { word: 'different', meaning: '不同的', phonetic: /'dɪfrənt/ },
        { word: 'important', meaning: '重要的', phonetic: /ɪmˈpɔːrtnt/ },
        { word: 'knowledge', meaning: '知识', phonetic: /'nɒlɪdʒ/ },
        { word: 'adventure', meaning: '冒险', phonetic: /əd'ventʃər/ },
        { word: 'excellent', meaning: '优秀的', phonetic: /'eksələnt/ }
    ];

    /* ==================== 配置常量 ==================== */

    var DEFAULT_CONFIG = {
        timeLimit: 120,           // 时间限制(秒)
        inputMode: 'click',       // 输入模式: 'click'(点击) 或 'drag'(拖拽)
        hintCost: 5,              // 使用提示扣分
        correctBonus: 15,         // 正确基础分
        timePressure: false,      // 是否启用时间压力模式
        showMeaning: true,        // 是否显示词义提示
        lockFirstLetter: false,   // 是否锁定首字母
        wordsPerLevel: 8          // 每关词汇数
    };

    /* ==================== 内部状态 ==================== */

    var _state = {
        initialized: false,
        config: {},
        container: null,

        // 当前关卡状态
        currentLevel: 1,
        maxLevel: 10,
        currentWordIndex: 0,      // 当前在第几个单词
        levelWords: [],           // 本关的单词列表

        // 当前题目状态
        currentWord: null,        // 当前目标单词
        scrambledLetters: [],     // 打乱后的字母数组
        userAnswer: [],           // 用户已选中的字母
        availableLetters: [],     // 可用字母池
        lockedIndices: [],        // 被锁定的位置索引

        // 统计
        totalCorrect: 0,
        totalWrong: 0,
        hintsUsed: 0,

        // 拖拽相关
        dragSource: null,
        dragTarget: null
    };

    /* ==================== 初始化 ==================== */

    /**
     * 初始化字母重组游戏
     * @param {Object} options - 初始化选项
     * @param {HTMLElement|string} options.container - 游戏容器
     * @param {string} [options.difficulty='normal'] - 难度
     * @param {number} [options.timeLimit=120] - 时间限制
     * @param {string} [options.inputMode='click'] - 输入模式 click/drag
     * @param {boolean} [options.timePressure=false] - 时间压力模式
     * @param {Array} [options.words] - 自定义词汇
     * @returns {GameScramble}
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
            console.error('[GameScramble] 未找到有效容器');
            return getPublicAPI();
        }

        // 初始化引擎
        initEngine({
            container: _state.container,
            difficulty: options.difficulty || 'normal',
            duration: _state.config.timeLimit,
            isCountdown: true,
            callbacks: {
                onTimerTick: onTimerTick,
                onScoreChange: onScoreChange,
                onGameOver: onGameOver
            }
        });

        _state.initialized = true;

        // 加载关卡
        loadLevel(1);

        // 渲染界面
        render();

        console.log('[GameScramble] 初始化完成，输入模式:', _state.config.inputMode);
        return getPublicAPI();
    }

    /* ==================== 关卡与词汇管理 ==================== */

    /**
     * 加载指定关卡
     * @param {number} levelNum - 关卡号
     */
    function loadLevel(levelNum) {
        _state.currentLevel = levelNum;
        _state.currentWordIndex = 0;
        _state.totalCorrect = 0;
        _state.totalWrong = 0;
        _state.hintsUsed = 0;

        // 根据关卡选择词汇（难度递增：短词 -> 长词）
        var allWords = _state.config.words && _state.config.words.length > 0 ?
            _state.config.words : SAMPLE_WORDS;

        var selectedWords = selectWordsByLevel(allWords, levelNum, _state.config.wordsPerLevel);

        _state.levelWords = selectedWords;

        if (_engine.setLevel) {
            _engine.setLevel(levelNum, '第' + levelNum + '关');
        }

        // 加载第一个单词
        loadWord(0);
    }

    /**
     * 根据关卡选择合适长度的词汇
     * @param {Array} allWords - 全部词汇
     * @param {number} level - 关卡号
     * @param {number} count - 需要数量
     * @returns {Array} 选中的词汇
     */
    function selectWordsByLevel(allWords, level, count) {
        // 根据关卡确定单词长度范围
        var minLen, maxLen;
        if (level <= 2) {
            minLen = 3; maxLen = 4;
        } else if (level <= 4) {
            minLen = 5; maxLen = 6;
        } else if (level <= 7) {
            minLen = 7; maxLen = 8;
        } else {
            minLen = 9; maxLen = 20;
        }

        // 过滤符合长度范围的词汇
        var pool = [];
        for (var i = 0; i < allWords.length; i++) {
            var w = allWords[i];
            if (w.word.length >= minLen && w.word.length <= maxLen) {
                pool.push(w);
            }
        }

        // 如果池子不够，扩大范围
        if (pool.length < count) {
            pool = allWords.slice();
        }

        // 随机选取
        var result = [];
        var usedIndices = [];

        while (result.length < count && pool.length > 0) {
            var idx = Math.floor(Math.random() * pool.length);
            if (usedIndices.indexOf(idx) === -1) {
                usedIndices.push(idx);
                result.push(pool[idx]);
            }
            // 防止死循环
            if (usedIndices.length >= pool.length) break;
        }

        return result;
    }

    /**
     * 加载指定索引的单词
     * @param {number} index - 单词在关卡中的索引
     */
    function loadWord(index) {
        if (index >= _state.levelWords.length) {
            // 关卡内所有单词已完成
            handleLevelComplete();
            return;
        }

        _state.currentWordIndex = index;
        _state.currentWord = _state.levelWords[index];
        _state.userAnswer = [];
        _state.lockedIndices = [];

        // 打乱字母
        prepareScrambledLetters(_state.currentWord.word);

        // 更新进度
        var progress = (index / _state.levelWords.length) * 100;
        if (_engine.setLevelProgress) {
            _engine.setLevelProgress(progress);
        }

        // 渲染当前单词区域
        renderCurrentWord();
    }

    /**
     * 准备打乱的字母
     * @param {string} word - 目标单词
     */
    function prepareScrambledLetters(word) {
        var letters = word.toUpperCase().split('');

        // 打乱字母顺序（确保和原序不同）
        var shuffled = _engine.shuffle(letters);

        // 检查是否恰好和原序相同，如果是则重新打乱
        var isSame = true;
        for (var i = 0; i < letters.length; i++) {
            if (letters[i] !== shuffled[i]) {
                isSame = false;
                break;
            }
        }
        if (isSame && letters.length > 1) {
            shuffled = _engine.shuffle(letters);
        }

        _state.scrambledLetters = shuffled.slice();
        _state.availableLetters = shuffled.map(function(letter, idx) {
            return {
                letter: letter,
                originalIndex: idx,
                used: false
            };
        });

        // 如果启用了首字母锁定
        if (_state.config.lockFirstLetter || _state.currentLevel >= 5) {
            _state.lockedIndices = [0];
            // 将第一个字母设为已使用并放入答案区
            _state.availableLetters[0].used = true;
            _state.userAnswer.push({
                letter: word[0].toUpperCase(),
                sourceIndex: 0,
                locked: true
            });
        }
    }

    /* ==================== 游戏控制 ==================== */

    /**
     * 开始游戏
     * @returns {GameScramble}
     */
    function start() {
        if (!_state.initialized) {
            console.warn('[GameScramble] 请先调用init()');
            return getPublicAPI();
        }
        _engine.start();
        render();
        return getPublicAPI();
    }

    /**
     * 暂停游戏
     * @returns {GameScramble}
     */
    function pause() {
        _engine.pause();
        renderPauseOverlay();
        return getPublicAPI();
    }

    /**
     * 恢复游戏
     * @returns {GameScramble}
     */
    function resume() {
        _engine.resume();
        removePauseOverlay();
        return getPublicAPI();
    }

    /**
     * 结束游戏
     * @returns {GameScramble}
     */
    function end() {
        _engine.end({
            success: _state.totalCorrect >= Math.floor(_state.levelWords.length / 2)
        });

        _engine.saveToLeaderboard('scramble', {
            score: _engine.getScore().totalScore,
            correct: _state.totalCorrect,
            wrong: _state.totalWrong,
            hints: _state.hintsUsed,
            level: _state.currentLevel
        });

        renderGameOver();
        return getPublicAPI();
    }

    /**
     * 重新开始
     * @returns {GameScramble}
     */
    function restart() {
        loadLevel(_state.currentLevel);
        _engine.restart();
        render();
        return getPublicAPI();
    }

    /**
     * 下一关
     * @returns {GameScramble}
     */
    function nextLevel() {
        if (_state.currentLevel >= _state.maxLevel) {
            end();
            return getPublicAPI();
        }
        _engine.completeLevel();
        loadLevel(_state.currentLevel + 1);
        render();
        setTimeout(function() { _engine.start(); }, 800);
        return getPublicAPI();
    }

    /* ==================== 核心玩法逻辑 ==================== */

    /**
     * 处理字母点击（点击模式）
     * @param {number} letterIndex - 可用字母池中的索引
     */
    function handleLetterClick(letterIndex) {
        if (!_engine.canOperate()) return;

        var letterObj = _state.availableLetters[letterIndex];
        if (!letterObj || letterObj.used) return;

        // 将字母添加到答案中
        letterObj.used = true;
        _state.userAnswer.push({
            letter: letterObj.letter,
            sourceIndex: letterIndex,
            locked: false
        });

        _engine.playSound('click');

        // 渲染更新
        renderCurrentWord();

        // 自动检查：如果答案长度等于单词长度则验证
        if (_state.userAnswer.length === _state.currentWord.word.length) {
            setTimeout(function() {
                verifyAnswer();
            }, 300);
        }
    }

    /**
     * 处理答案区字母点击（移除字母）
     * @param {number} answerIndex - 答案区的索引
     */
    function handleAnswerClick(answerIndex) {
        if (!_engine.canOperate()) return;

        var answerItem = _state.userAnswer[answerIndex];
        if (!answerItem || answerItem.locked) return; // 锁定的不能移除

        // 归还字母到可用池
        _state.availableLetters[answerItem.sourceIndex].used = false;

        // 从答案中移除
        _state.userAnswer.splice(answerIndex, 1);

        _engine.playSound('click');
        renderCurrentWord();
    }

    /**
     * 处理拖拽开始
     * @param {DragEvent} e - 拖拽事件
     * @param {number} index - 字母索引
     */
    function handleDragStart(e, index) {
        _state.dragSource = index;
        e.dataTransfer.setData('text/plain', String(index));
        e.dataTransfer.effectAllowed = 'move';
    }

    /**
     * 处理拖拽经过
     * @param {DragEvent} e - 拖拽事件
     */
    function handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    }

    /**
     * 处理放置
     * @param {DragEvent} e - 放置事件
     * @param {number} targetIndex - 目标位置索引
     */
    function handleDrop(e, targetIndex) {
        e.preventDefault();
        var sourceIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);

        if (isNaN(sourceIdx)) return;

        // 实现字母交换或移动逻辑
        executeDragAction(sourceIdx, targetIndex);
    }

    /**
     * 执行拖拽操作
     * @param {number} fromIndex - 来源索引
     * @param {number} toIndex - 目标索引
     */
    function executeDragAction(fromIndex, toIndex) {
        // 简化处理：交换用户答案中的两个位置
        if (fromIndex < _state.userAnswer.length && toIndex < _state.userAnswer.length) {
            var temp = _state.userAnswer[fromIndex];
            _state.userAnswer[fromIndex] = _state.userAnswer[toIndex];
            _state.userAnswer[toIndex] = temp;
            renderCurrentWord();
        }
    }

    /**
     * 验证答案
     */
    function verifyAnswer() {
        var userStr = '';
        for (var i = 0; i < _state.userAnswer.length; i++) {
            userStr += _state.userAnswer[i].letter;
        }
        var correctStr = _state.currentWord.word.toUpperCase();

        if (userStr === correctStr) {
            handleCorrectAnswer();
        } else {
            handleWrongAnswer();
        }
    }

    /**
     * 处理正确答案
     */
    function handleCorrectAnswer() {
        _state.totalCorrect++;

        // 计算得分（考虑提示使用情况）
        var baseScore = _state.config.correctBonus;
        var hintPenalty = _state.hintsUsed * _state.config.hintCost;
        var finalScore = Math.max(0, baseScore - hintPenalty + _state.currentWord.word.length);

        _engine.addScore(finalScore);

        // 成功动画
        _engine.showFloatingText('+' + finalScore + ' 正确!', 'success');
        _engine.queueAnimation('success');

        // 显示正确动画效果
        animateSuccess();

        // 延迟后加载下一个单词
        setTimeout(function() {
            _state.hintsUsed = 0; // 重置本词提示计数
            loadWord(_state.currentWordIndex + 1);
        }, 1000);
    }

    /**
     * 处理错误答案
     */
    function handleWrongAnswer() {
        _state.totalWrong++;
        _engine.addError();

        // 错误反馈动画
        _engine.showFloatingText('再试试!', 'error');
        _engine.queueAnimation('failure');
        animateError();

        // 抖动效果后清空答案让用户重试
        setTimeout(function() {
            resetCurrentAnswer();
        }, 800);
    }

    /**
     * 重置当前答案
     */
    function resetCurrentAnswer() {
        // 归还所有非锁定字母
        for (var i = 0; i < _state.userAnswer.length; i++) {
            var item = _state.userAnswer[i];
            if (!item.locked && item.sourceIndex !== undefined) {
                _state.availableLetters[item.sourceIndex].used = false;
            }
        }

        // 只保留锁定的字母
        var lockedItems = [];
        for (var j = 0; j < _state.userAnswer.length; j++) {
            if (_state.userAnswer[j].locked) {
                lockedItems.push(_state.userAnswer[j]);
            }
        }
        _state.userAnswer = lockedItems;

        renderCurrentWord();
    }

    /**
     * 使用提示功能
     */
    function useHint() {
        if (!_engine.canOperate()) return;

        var config = _engine.getCurrentDifficultyConfig();
        if (_state.hintsUsed >= config.hintLimit) {
            _engine.showFloatingText('提示次数已用完!', 'error');
            return;
        }

        var targetWord = _state.currentWord.word.toUpperCase();
        var currentAnswer = getCurrentAnswerString();

        // 找到第一个错误的位置并修正
        for (var i = 0; i < targetWord.length; i++) {
            var needsFix = false;

            if (i >= currentAnswer.length) {
                needsFix = true; // 位置为空
            } else if (currentAnswer[i] !== targetWord[i]) {
                needsFix = true; // 字母不匹配
            }

            // 跳过已锁定的位置
            if (_state.lockedIndices.indexOf(i) !== -1) continue;

            if (needsFix) {
                // 清空当前位置及之后的非锁定答案
                resetFromPosition(i);

                // 找到正确的字母并放入
                placeCorrectLetter(i, targetWord[i]);

                _state.hintsUsed++;
                _engine.addError(Math.floor(_state.config.hintCost / 2));
                _engine.showFloatingText('提示: 第' + (i + 1) + '位是 ' + targetWord[i], 'combo');
                break;
            }
        }

        renderCurrentWord();
    }

    /**
     * 获取当前答案字符串
     * @returns {string}
     */
    function getCurrentAnswerString() {
        var str = '';
        for (var i = 0; i < _state.userAnswer.length; i++) {
            str += _state.userAnswer[i].letter;
        }
        return str;
    }

    /**
     * 从指定位置开始重置答案
     * @param {number} startPos - 起始位置
     */
    function resetFromPosition(startPos) {
        var toRemove = [];
        for (var i = startPos; i < _state.userAnswer.length; i++) {
            if (!_state.userAnswer[i].locked) {
                toRemove.push(i);
            }
        }
        // 从后往前删除避免索引问题
        for (var j = toRemove.length - 1; j >= 0; j--) {
            var item = _state.userAnswer[toRemove[j]];
            if (item.sourceIndex !== undefined) {
                _state.availableLetters[item.sourceIndex].used = false;
            }
            _state.userAnswer.splice(toRemove[j], 1);
        }
    }

    /**
     * 在指定位置放置正确的字母
     * @param {number} position - 位置
     * @param {string} letter - 字母
     */
    function placeCorrectLetter(position, letter) {
        // 在可用字母池中找到该字母
        for (var i = 0; i < _state.availableLetters.length; i++) {
            var avail = _state.availableLetters[i];
            if (!avail.used && avail.letter === letter) {
                avail.used = true;
                _state.userAnswer.splice(position, 0, {
                    letter: letter,
                    sourceIndex: i,
                    locked: false,
                    hinted: true
                });
                return;
            }
        }
    }

    /**
     * 处理关卡完成
     */
    function handleLevelComplete() {
        _engine.playSound('complete');
        _engine.setLevelProgress(100);

        showLevelCompleteDialog();
    }

    /* ==================== 动画效果 ==================== */

    /**
     * 正确答案动画
     */
    function animateSuccess() {
        var slots = document.querySelectorAll('.answer-slot');
        for (var i = 0; i < slots.length; i++) {
            (function(slot) {
                slot.classList.add('correct-flash');
                setTimeout(function() {
                    slot.classList.remove('correct-flash');
                }, 600);
            })(slots[i]);
        }
    }

    /**
     * 错误答案动画
     */
    function animateError() {
        var area = document.getElementById('scramble-answer-area');
        if (area) {
            area.classList.add('shake-animation');
            setTimeout(function() {
                area.classList.remove('shake-animation');
            }, 500);
        }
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
            showLevel: true,
            showProgress: true
        });

        // 主游戏区域
        html += '<div class="scramble-game-area" id="scramble-game-area">';

        // 单词信息区
        html += '<div class="word-info-section">';
        html += '<div class="word-progress">' +
            _state.currentWordIndex + ' / ' + _state.levelWords.length + '</div>';
        if (_state.config.showMeaning && _state.currentWord) {
            html += '<div class="word-meaning">意思: <strong>' +
                escapeHtml(_state.currentWord.meaning) + '</strong></div>';
            if (_state.currentWord.phonetic) {
                html += '<div class="word-phonetic">' +
                    escapeHtml(_state.currentWord.phonetic) + '</div>';
            }
        }
        html += '</div>';

        // 答案区（放置槽位）
        html += '<div class="scramble-answer-area" id="scramble-answer-area">';
        html += renderAnswerSlots();
        html += '</div>';

        // 可用字母区
        html += '<div class="scramble-letter-pool" id="scramble-letter-pool">';
        html += renderLetterPool();
        html += '</div>';

        // 操作按钮
        html += '<div class="scramble-actions">';
        html += '<button class="btn btn-hint" id="scramble-btn-hint" onclick="GameScramble.useHint()">';
        html += '&#128161; 提示 (' +
            (_engine.getCurrentDifficultyConfig().hintLimit - _state.hintsUsed) + ')</button>';
        html += '<button class="btn btn-clear" id="scramble-btn-clear" onclick="GameScramble.resetCurrentAnswer()">';
        html += '&#8634; 重置</button>';
        html += '<button class="btn btn-submit" id="scramble-btn-submit" onclick="GameScramble.verifyAnswer()">';
        html += '&#10004; 确认</button>';
        html += '</div>';

        html += '</div>'; // game-area

        // 底部统计
        html += '<div class="scramble-footer">';
        html += '<span>正确: <strong class="stat-correct">' + _state.totalCorrect + '</strong></span>';
        html += '<span>错误: <strong class="stat-wrong">' + _state.totalWrong + '</strong></span>';
        html += '</div>';

        _state.container.innerHTML = html;

        bindEvents();
        injectStyles();
    }

    /**
     * 仅渲染当前单词区域（局部刷新）
     */
    function renderCurrentWord() {
        var infoSection = _state.container.querySelector('.word-info-section');
        var answerArea = document.getElementById('scramble-answer-area');
        var letterPool = document.getElementById('scramble-letter-pool');
        var footer = _state.container.querySelector('.scramble-footer');

        if (infoSection) {
            infoSection.innerHTML =
                '<div class="word-progress">' + _state.currentWordIndex + ' / ' + _state.levelWords.length + '</div>' +
                (_state.config.showMeaning && _state.currentWord ?
                    '<div class="word-meaning">意思: <strong>' + escapeHtml(_state.currentWord.meaning) + '</strong></div>' +
                    (_state.currentWord.phonetic ? '<div class="word-phonetic">' + escapeHtml(_state.currentWord.phonetic) + '</div>' : '')
                    : '');
        }

        if (answerArea) {
            answerArea.innerHTML = renderAnswerSlots();
        }

        if (letterPool) {
            letterPool.innerHTML = renderLetterPool();
        }

        if (footer) {
            footer.innerHTML =
                '<span>正确: <strong class="stat-correct">' + _state.totalCorrect + '</strong></span>' +
                '<span>错误: <strong class="stat-wrong">' + _state.totalWrong + '</strong></span>';
        }

        // 更新提示按钮
        var hintBtn = document.getElementById('scramble-btn-hint');
        if (hintBtn) {
            hintBtn.innerHTML = '&#128161; 提示 (' +
                (_engine.getCurrentDifficultyConfig().hintLimit - _state.hintsUsed) + ')';
        }

        bindEvents();
    }

    /**
     * 渲染答案槽位
     * @returns {string} HTML字符串
     */
    function renderAnswerSlots() {
        var html = '';
        var targetLen = _state.currentWord ? _state.currentWord.word.length : 0;

        for (var i = 0; i < targetLen; i++) {
            var isLocked = _state.lockedIndices.indexOf(i) !== -1;
            var hasContent = i < _state.userAnswer.length;
            var content = hasContent ? _state.userAnswer[i].letter : '';
            var isHinted = hasContent && _state.userAnswer[i].hinted;

            var classes = ['answer-slot'];
            if (isLocked) classes.push('locked');
            if (isHinted) classes.push('hinted');
            if (hasContent && !isLocked) classes.push('filled');

            html += '<div class="' + classes.join(' ') + '" ';
            html += 'data-answer-index="' + i + '" ';
            if (hasContent && !isLocked) {
                html += 'onclick="GameScramble.handleAnswerClick(' + i + ')" ';
            }
            if (_state.config.inputMode === 'drag') {
                html += 'ondragover="GameScramble.handleDragOver(event)" ';
                html += 'ondrop="GameScramble.handleDrop(event,' + i + ')" ';
            }
            html += '>';
            html += content || '_';
            html += '</div>';
        }

        return html;
    }

    /**
     * 渲染可用字母池
     * @returns {string} HTML字符串
     */
    function renderLetterPool() {
        var html = '';

        for (var i = 0; i < _state.availableLetters.length; i++) {
            var item = _state.availableLetters[i];

            if (item.used) {
                // 已使用的显示为空占位
                html += '<div class="letter-tile used"></div>';
            } else {
                html += '<div class="letter-tile available" ';
                html += 'data-pool-index="' + i + '" ';
                html += 'onclick="GameScramble.handleLetterClick(' + i + ')" ';

                if (_state.config.inputMode === 'drag') {
                    html += 'draggable="true" ';
                    html += 'ondragstart="GameScramble.handleDragStart(event,' + i + ')" ';
                }

                html += '>' + item.letter + '</div>';
            }
        }

        return html;
    }

    /**
     * 渲染游戏结束界面
     */
    function renderGameOver() {
        if (!_state.container) return;

        var scoreData = _engine.getScore();
        var html = _engine.renderGameOverScreen({
            result: _state.totalCorrect > _state.totalWrong ? 'win' : 'lose',
            score: scoreData.totalScore,
            correct: _state.totalCorrect,
            wrong: _state.totalWrong,
            timeUsed: _engine.getElapsedTime(),
            level: _state.currentLevel
        });

        _state.container.innerHTML = html;
    }

    /**
     * 渲染暂停覆盖层
     */
    function renderPauseOverlay() {
        if (!_state.container) return;
        var overlay = document.createElement('div');
        overlay.className = 'scramble-pause-overlay';
        overlay.id = 'scramble-pause-overlay';
        overlay.innerHTML = _engine.renderPauseScreen();
        _state.container.appendChild(overlay);
    }

    /**
     * 移除暂停覆盖层
     */
    function removePauseOverlay() {
        var el = document.getElementById('scramble-pause-overlay');
        if (el && el.parentNode) el.parentNode.removeChild(el);
    }

    /**
     * 显示关卡完成对话框
     */
    function showLevelCompleteDialog() {
        if (!_state.container) return;

        var dialog = document.createElement('div');
        dialog.className = 'level-complete-dialog scramble-level-complete';
        dialog.id = 'scramble-level-dialog';

        var isLast = _state.currentLevel >= _state.maxLevel;

        dialog.innerHTML =
            '<div class="dialog-content">' +
            '<h3>&#127881; 第 ' + _state.currentLevel + ' 关完成!</h3>' +
            '<div class="dialog-stats">' +
            '<p>正确: <strong class="stat-correct">' + _state.totalCorrect + '</strong></p>' +
            '<p>错误: <strong class="stat-wrong">' + _state.totalWrong + '</strong></p>' +
            '<p>用时: <strong>' + _engine.formatTime(_engine.getElapsedTime()) + '</strong></p>' +
            '</div>' +
            '<button class="btn btn-primary" id="scramble-btn-next">' +
            (isLast ? '查看结果' : '下一关') + '</button>' +
            '</div>';

        _state.container.appendChild(dialog);

        var btn = document.getElementById('scramble-btn-next');
        if (btn) {
            btn.addEventListener('click', function() {
                if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
                nextLevel();
            });
        }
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
        // 键盘快捷键
        var handler = function(e) {
            if (e.key === 'Escape') {
                if (_engine.getState() === 'playing') pause();
                else if (_engine.getState() === 'paused') resume();
            } else if (e.key === 'Enter') {
                if (_engine.canOperate()) verifyAnswer();
            }
        };

        // 移除旧的再绑定新的
        var oldHandler = _state._keyHandler;
        if (oldHandler) {
            document.removeEventListener('keydown', oldHandler);
        }
        _state._keyHandler = handler;
        document.addEventListener('keydown', handler);
    }

    /* ==================== 样式注入 ==================== */

    function injectStyles() {
        if (document.getElementById('game-scramble-styles')) return;

        var css = [
            '.scramble-game-area { padding: 25px; max-width: 600px; margin: 0 auto; }',

            /* 单词信息区 */
            '.word-info-section { text-align: center; margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 12px; }',
            '.word-progress { font-size: 14px; color: #888; margin-bottom: 8px; }',
            '.word-meaning { font-size: 22px; color: #333; margin-bottom: 4px; }',
            '.word-phonetic { font-size: 16px; color: #666; }',

            /* 答案区 */
            '.scramble-answer-area { display: flex; justify-content: center; gap: 8px; margin-bottom: 25px; min-height: 60px; flex-wrap: wrap; }',
            '.answer-slot { width: 48px; height: 56px; border: 2px dashed #bbb; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: bold; color: #333; background: #fafafa; transition: all 0.2s; cursor: pointer; }',
            '.answer-slot.filled { border-style: solid; border-color: #2196f3; background: #e3f2fd; cursor: pointer; }',
            '.answer-slot.locked { border-color: #4caf50; background: #e8f5e9; cursor: default; color: #4caf50; }',
            '.answer-slot.hinted { border-color: #ff9800; background: #fff3e0; color: #ff9800; }',

            /* 字母池 */
            '.scramble-letter-pool { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; margin-bottom: 25px; min-height: 56px; }',
            '.letter-tile { width: 46px; height: 54px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: bold; cursor: pointer; transition: all 0.15s ease; user-select: none; }',
            '.letter-tile.available { background: linear-gradient(135deg, #2196f3, #1976d2); color: white; box-shadow: 0 3px 8px rgba(33,150,243,0.3); }',
            '.letter-tile.available:hover { transform: translateY(-3px); box-shadow: 0 6px 12px rgba(33,150,243,0.4); }',
            '.letter-tile.available:active { transform: translateY(0); }',
            '.letter-tile.used { background: transparent; border: 2px dashed #ddd; cursor: default; }',

            /* 操作按钮 */
            '.scramble-actions { display: flex; justify-content: center; gap: 12px; margin-bottom: 20px; }',
            '.scramble-actions .btn { padding: 10px 20px; border: none; border-radius: 8px; font-size: 14px; cursor: pointer; transition: all 0.2s; }',
            '.btn-hint { background: #ff9800; color: white; }',
            '.btn-hint:hover { background: #f57c00; }',
            '.btn-clear { background: #9e9e9e; color: white; }',
            '.btn-clear:hover { background: #757575; }',
            '.btn-submit { background: #4caf50; color: white; font-weight: bold; }',
            '.btn-submit:hover { background: #388e3c; }',

            /* 底部统计 */
            '.scramble-footer { display: flex; justify-content: center; gap: 30px; padding: 12px; background: #f5f5f5; border-radius: 8px; font-size: 14px; color: #666; }',
            '.stat-correct { color: #4caf50; }',
            '.stat-wrong { color: #f44336; }',

            /* 动画 */
            '@keyframes shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-8px)} 40%{transform:translateX(8px)} 60%{transform:translateX(-6px)} 80%{transform:translateX(6px)} }',
            '.shake-animation { animation: shake 0.5s ease; }',
            '@keyframes correctFlash { 0%{background:#e8f5e9} 50%{background:#a5d6a7} 100%{background:#e8f5e9} }',
            '.correct-flash { animation: correctFlash 0.6s ease; }',

            /* 暂停遮罩 */
            '.scramble-pause-overlay { position: absolute; top:0;left:0;right:0;bottom:0; background:rgba(0,0,0,0.75); z-index:100; display:flex; align-items:center; justify-content:center; border-radius:12px; }',

            /* 关卡对话框 */
            '.scramble-level-complete { position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); background:white; border-radius:16px; padding:30px; text-align:center; z-index:200; box-shadow:0 10px 40px rgba(0,0,0,0.3); min-width:280px; animation:popIn 0.3s ease; }',
            '@keyframes popIn{from{transform:translate(-50%,-50%) scale(0.8); opacity:0;} to{transform:translate(-50%,-50%) scale(1); opacity:1;} }',
            '.scramble-level-complete h3{color:#4caf50;margin-bottom:15px;font-size:22px;}',
            '.dialog-stats p{margin:8px 0;color:#666;font-size:14px;}'
        ].join('\n');

        var style = document.createElement('style');
        style.id = 'game-scramble-styles';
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
            level: _state.currentLevel,
            wordIndex: _state.currentWordIndex,
            totalWords: _state.levelWords.length,
            correct: _state.totalCorrect,
            wrong: _state.totalWrong,
            hintsUsed: _state.hintsUsed,
            currentWord: _state.currentWord ? _state.currentWord.word : null,
            score: _engine.getScore()
        };
    }

    function destroy() {
        if (_state._keyHandler) {
            document.removeEventListener('keydown', _state._keyHandler);
        }
        _engine.destroy();
        _state.initialized = false;
        if (_state.container) _state.container.innerHTML = '';
        console.log('[GameScramble] 实例已销毁');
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
            nextLevel: nextLevel,
            handleLetterClick: handleLetterClick,
            handleAnswerClick: handleAnswerClick,
            verifyAnswer: verifyAnswer,
            useHint: useHint,
            resetCurrentAnswer: resetCurrentAnswer,

            // 拖拽接口
            handleDragStart: handleDragStart,
            handleDragOver: handleDragOver,
            handleDrop: handleDrop,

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
