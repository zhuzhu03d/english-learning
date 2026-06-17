/**
 * 猜词游戏模块（Hangman）
 *
 * 经典的猜词游戏，玩家通过猜测字母来揭示隐藏的英文单词。
 * 每次猜错会逐步绘制绞刑架图形，错误次数达到上限则游戏失败。
 *
 * 功能特性：
 * - 绞刑架图形渲染（Canvas 逐步绘制，共7个部位）
 * - 虚拟字母键盘（已选/未选/正确/错误状态可视化）
 * - 提示系统（显示一个字母、显示词义、显示分类）
 * - 生命值系统（最多6次错误机会）
 * - 分类模式（按主题分类猜词：动物、食物、运动等）
 * - 经典模式和困难模式（限制提示次数）
 * - 键盘输入支持
 *
 * @module GameHangman
 * @author English Learning Platform
 * @version 1.0.0
 * @requires game-engine.js (GameEngine)
 */
var GameHangman = (function() {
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
            getRemainingTime: typeof GameEngine !== 'undefined' ? GameEngine.getRemainingTime : function() { return 0; },
            formatTime: typeof GameEngine !== 'undefined' ? GameEngine.formatTime : function(s) { return s + 's'; },

            addScore: typeof GameEngine !== 'undefined' ? GameEngine.addScore : function(p) { return 10; },
            addError: typeof GameEngine !== 'undefined' ? GameEngine.addError : noop,
            getScore: typeof GameEngine !== 'undefined' ? GameEngine.getScore : function() { return {totalScore:0}; },
            getCombo: typeof GameEngine !== 'undefined' ? GameEngine.getCombo : function() { return 0; },

            setDifficulty: typeof GameEngine !== 'undefined' ? GameEngine.setDifficulty : noop,
            getDifficultyName: typeof GameEngine !== 'undefined' ? GameEngine.getDifficultyName : function() { return '普通'; },
            getCurrentDifficultyConfig: typeof GameEngine !== 'undefined' ? GameEngine.getCurrentDifficultyConfig : function() { return {hintLimit:3, errorPenalty:5}; },

            setLevel: typeof GameEngine !== 'undefined' ? GameEngine.setLevel : noop,
            completeLevel: typeof GameEngine !== 'undefined' ? GameEngine.completeLevel : noop,
            setLevelProgress: typeof GameEngine !== 'undefined' ? GameEngine.setLevelProgress : noop,

            playSound: typeof GameEngine !== 'undefined' ? GameEngine.playSound : noop,
            queueAnimation: typeof GameEngine !== 'undefined' ? GameEngine.queueAnimation : noop,
            showFloatingText: typeof GameEngine !== 'undefined' ? GameEngine.showFloatingText : noop,

            renderGamePanel: typeof GameEngine !== 'undefined' ? GameEngine.renderGamePanel : function() { return ''; },
            renderGameOverScreen: typeof GameEngine !== 'undefined' ? GameEngine.renderGameOverScreen : function() { return ''; },

            saveToLeaderboard: typeof GameEngine !== 'undefined' ? GameEngine.saveToLeaderboard : function() { return true; }
        };

        if (typeof GameEngine !== 'undefined') {
            _engine.init(options);
        }
        return _engine;
    }

    function noop() {}

    /* ==================== 示例词汇数据（按分类） ==================== */

    /**
     * 分类词汇库
     */
    var CATEGORIZED_WORDS = {
        animals: {
            name: '动物',
            icon: '&#128024;',
            words: [
                { word: 'elephant', zh: '大象', phonetic: /'elɪfənt/ },
                { word: 'giraffe', zh: '长颈鹿', phonetic: /dʒɪˈrɑːf/ },
                { word: 'dolphin', zh: '海豚', phonetic: /ˈdɒlfɪn/ },
                { word: 'penguin', zh: '企鹅', phonetic: /ˈpeŋgwɪn/ },
                { word: 'kangaroo', zh: '袋鼠', phonetic: /ˌkæŋgəˈruː/ },
                { word: 'butterfly', zh: '蝴蝶', phonetic: /ˈbʌtəflaɪ/ },
                { word: 'crocodile', zh: '鳄鱼', phonetic: /ˈkrɒkədaɪl/ },
                { word: 'parrot', zh: '鹦鹉', phonetic: /ˈpærət/ },
                { word: 'squirrel', zh: '松鼠', phonetic: /ˈskwɪrəl/ },
                { word: 'mosquito', zh: '蚊子', phonetic: /məˈskiːtoʊ/ }
            ]
        },
        food: {
            name: '食物',
            icon: '&#127829;',
            words: [
                { word: 'spaghetti', zh: '意大利面', phonetic: /spəˈgeti/ },
                { word: 'hamburger', zh: '汉堡包', phonetic: /ˈhæmbɜːrgər/ },
                { word: 'sandwich', zh: '三明治', phonetic: /ˈsænwɪtʃ/ },
                { word: 'chocolate', zh: '巧克力', phonetic: /ˈtʃɒklɪt/ },
                { word: 'strawberry', zh: '草莓', phonetic: /ˈstrɔːberi/ },
                { word: 'pineapple', zh: '菠萝', phonetic: /ˈpaɪnˌæpl/ },
                { word: 'broccoli', zh: '西兰花', phonetic: /ˈbrɒkəli/ },
                { word: 'cucumber', zh: '黄瓜', phonetic: /ˈkjuːkʌmbər/ },
                { word: 'pancake', zh: '煎饼', phonetic: /ˈpænkeɪk/ },
                { word: 'dumpling', zh: '饺子', phonetic: /ˈdʌmplɪŋ/ }
            ]
        },
        sports: {
            name: '运动',
            icon: '&#9917;',
            words: [
                { word: 'basketball', zh: '篮球', phonetic: /ˈbæskɪtbɔːl/ },
                { word: 'volleyball', zh: '排球', phonetic: /ˈvɒlibɔːl/ },
                { word: 'swimming', zh: '游泳', phonetic: /ˈswɪmɪŋ/ },
                { word: 'skateboarding', zh: '滑板', phonetic: /ˈskeɪtbɔːrdɪŋ/ },
                { word: 'badminton', zh: '羽毛球', phonetic: /ˈbædmɪntən/ },
                { word: 'marathon', zh: '马拉松', phonetic: /ˈmærəθɒn/ },
                { word: 'gymnastics', zh: '体操', phonetic: /dʒɪmˈnæstɪks/ },
                { word: 'wrestling', zh: '摔跤', phonetic: /ˈreslɪŋ/ },
                { word: 'archery', zh: '射箭', phonetic: /ˈɑːrtʃəri/ },
                { word: 'surfing', zh: '冲浪', phonetic: /ˈsɜːrfɪŋ/ }
            ]
        },
        nature: {
            name: '自然',
            icon: '&#127795;',
            words: [
                { word: 'waterfall', zh: '瀑布', phonetic: /ˈwɔːtərfɔːl/ },
                { word: 'mountain', zh: '山', phonetic: /ˈmaʊntən/ },
                { word: 'rainbow', zh: '彩虹', phonetic: /ˈreɪnboʊ/ },
                { word: 'thunderstorm', zh: '雷暴', phonetic: /ˈθʌndərstɔːrm/ },
                { word: 'earthquake', zh: '地震', phonetic: /ˈɜːrθkweɪk/ },
                { word: 'volcano', zh: '火山', phonetic: /vɒlˈkeɪnoʊ/ },
                { word: 'desert', zh: '沙漠', phonetic: /ˈdezərt/ },
                { word: 'forest', zh: '森林', phonetic: /ˈfɒrɪst/ },
                { word: 'island', zh: '岛屿', phonetic: /ˈaɪlənd/ },
                { word: 'canyon', zh: '峡谷', phonetic: /ˈkænjən/ }
            ]
        },
        technology: {
            name: '科技',
            icon: '&#128187;',
            words: [
                { word: 'computer', zh: '电脑', phonetic: /kəmˈpjuːtər/ },
                { word: 'keyboard', zh: '键盘', phonetic: /ˈkiːbɔːrd/ },
                { word: 'internet', zh: '互联网', phonetic: /ˈɪntərnet/ },
                { word: 'software', zh: '软件', phonetic: /ˈsɒftwer/ },
                { word: 'hardware', zh: '硬件', phonetic: /ˈhɑːrdwer/ },
                { word: 'database', zh: '数据库', phonetic: /ˈdeɪtəbeɪs/ },
                { word: 'algorithm', zh: '算法', phonetic: /ˈælɡərɪðəm/ },
                { word: 'bluetooth', zh: '蓝牙', phonetic: /'bluːtuːθ/ },
                { word: 'wireless', zh: '无线', phonetic: /ˈwaɪərləs/ },
                { word: 'artificial', zh: '人工的', phonetic: /ˌɑːrtɪˈfɪʃl/ }
            ]
        },
        daily: {
            name: '日常',
            icon: '&#128197;',
            words: [
                { word: 'umbrella', zh: '雨伞', phonetic: /ʌmˈbrelə/ },
                { word: 'birthday', zh: '生日', phonetic: /ˈbɜːrθdeɪ/ },
                { word: 'hospital', zh: '医院', phonetic: /ˈhɒspɪtl/ },
                { word: 'airport', zh: '机场', phonetic: /ˈerpɔːrt/ },
                { word: 'library', zh: '图书馆', phonetic: /ˈlaɪbreri/ },
                { word: 'restaurant', zh: '餐厅', phonetic: /ˈrestərɒnt/ },
                { word: 'supermarket', zh: '超市', phonetic: /'suːpərmɑːrkɪt/ },
                { word: 'university', zh: '大学', phonetic: /ˌjuːnɪˈvɜːrsəti/ },
                { word: 'apartment', zh: '公寓', phonetic: /əˈpɑːrtmənt/ },
                { word: 'neighborhood', zh: '社区', phonetic: /ˈneɪbərhʊd/ }
            ]
        }
    };

    /* ==================== 配置常量 ==================== */

    /** 绞刑架绘制部位定义 */
    var HANGMAN_PARTS = [
        { name: 'head', draw: drawHead },           // 头
        { name: 'body', draw: drawBody },             // 身体
        { name: 'leftArm', draw: drawLeftArm },       // 左臂
        { name: 'rightArm', draw: drawRightArm },     // 右臂
        { name: 'leftLeg', draw: drawLeftLeg },       // 左腿
        { name: 'rightLeg', draw: drawRightLeg },     // 右腿
        { name: 'face', draw: drawFace }              // 表情（死亡表情）
    ];

    var MAX_WRONG_GUESSES = 6; // 最大错误次数

    var DEFAULT_CONFIG = {
        category: null,              // 指定分类，null为随机
        maxWrongGuesses: 6,          // 最大错误次数
        hintCost: 10,                // 提示扣分
        correctBonus: 20,            // 正确基础分
        difficultyMode: 'classic',   // classic(经典) 或 hard(困难)
        showCategoryHint: true,      // 是否显示分类提示
        canvasWidth: 220,            // Canvas宽度
        canvasHeight: 260            // Canvas高度
    };

    /* ==================== 内部状态 ==================== */

    var _state = {
        initialized: false,
        config: {},
        container: null,

        // 当前单词
        currentWord: null,
        currentCategory: null,
        displayWord: [],             // 显示状态数组 (每个位置是否已揭示)
        guessedLetters: [],          // 已猜测的字母列表
        correctLetters: [],          // 正确猜测的字母
        wrongLetters: [],            // 错误猜测的字母

        // 游戏进度
        wrongCount: 0,               // 当前错误次数
        totalWordsCompleted: 0,      // 完成的单词数
        hintsUsed: 0,               // 使用提示次数
        currentRound: 1,            // 当前回合
        maxRounds: 5,               // 总回合数

        // Canvas相关
        canvas: null,
        ctx: null,
        partsDrawn: 0,

        // 游戏结果
        isWon: false,
        isLost: false,

        // 历史记录
        roundHistory: []
    };

    /* ==================== 初始化 ==================== */

    /**
     * 初始化猜词游戏
     * @param {Object} options - 初始化选项
     * @param {HTMLElement|string} options.container - 游戏容器
     * @param {string} [options.difficulty='normal'] - 难度
     * @param {string} [options.category] - 指定分类
     * @param {string} [options.difficultyMode='classic'] - classic/hard
     * @returns {GameHangman}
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
            console.error('[GameHangman] 未找到有效容器');
            return getPublicAPI();
        }

        // 初始化引擎（不使用计时器，用错误次数作为限制）
        initEngine({
            container: _state.container,
            difficulty: options.difficulty || 'normal',
            duration: 0,
            isCountdown: false,
            enableLives: true,
            maxLives: _state.config.maxWrongGuesses,
            callbacks: {
                onScoreChange: onScoreChange,
                onGameOver: onGameOver
            }
        });

        _state.initialized = true;

        // 选择第一个单词
        selectNewWord();

        // 渲染界面
        render();

        console.log('[GameHangman] 初始化完成');
        return getPublicAPI();
    }

    /* ==================== 单词选择 ==================== */

    /**
     * 选择新单词
     */
    function selectNewWord() {
        var category = _state.config.category;
        var categories = Object.keys(CATEGORIZED_WORDS);

        // 如果没有指定分类则随机选择
        if (!category || !CATEGORIZED_WORDS[category]) {
            category = categories[Math.floor(Math.random() * categories.length)];
        }

        _state.currentCategory = CATEGORIZED_WORDS[category];
        var wordList = _state.currentCategory.words;

        // 随机选一个词（避免重复）
        var usedWords = [];
        for (var h = 0; h < _state.roundHistory.length; h++) {
            if (_state.roundHistory[h].word) {
                usedWords.push(_state.roundHistory[h].word.toLowerCase());
            }
        }

        var availableWords = [];
        for (var i = 0; i < wordList.length; i++) {
            if (usedWords.indexOf(wordList[i].word.toLowerCase()) === -1) {
                availableWords.push(wordList[i]);
            }
        }

        // 如果都用过了就重置
        if (availableWords.length === 0) {
            availableWords = wordList;
        }

        var selected = availableWords[Math.floor(Math.random() * availableWords.length)];

        // 设置当前单词
        _state.currentWord = selected.word.toUpperCase();
        _state.displayWord = [];
        _state.guessedLetters = [];
        _state.correctLetters = [];
        _state.wrongLetters = [];
        _state.wrongCount = 0;
        _state.partsDrawn = 0;
        _state.isWon = false;
        _state.isLost = false;

        // 初始化显示状态
        for (var j = 0; j < _state.currentWord.length; j++) {
            _state.displayWord.push(false); // 全部隐藏
        }

        // 更新引擎关卡信息
        if (_engine.setLevel) {
            _engine.setLevel(_state.currentRound, '第' + _state.currentRound + '轮');
        }
    }

    /* ==================== 游戏控制 ==================== */

    /**
     * 开始游戏
     * @returns {GameHangman}
     */
    function start() {
        if (!_state.initialized) {
            console.warn('[GameHangman] 请先调用init()');
            return getPublicAPI();
        }

        _engine.start();

        // 初始化Canvas
        initCanvas();

        // 绘制初始绞刑架底座
        drawGallows();

        console.log('[GameHangman] 游戏开始，目标单词长度:', _state.currentWord.length);
        return getPublicAPI();
    }

    /**
     * 暂停游戏
     * @returns {GameHangman}
     */
    function pause() {
        _engine.pause();
        renderPauseOverlay();
        return getPublicAPI();
    }

    /**
     * 恢复游戏
     * @returns {GameHangman}
     */
    function resume() {
        _engine.resume();
        removePauseOverlay();
        return getPublicAPI();
    }

    /**
     * 结束游戏
     * @returns {GameHangman}
     */
    function end() {
        _engine.end({
            success: _state.totalWordsCompleted > 0,
            roundsPlayed: _state.currentRound
        });

        _engine.saveToLeaderboard('hangman', {
            score: _engine.getScore().totalScore,
            wordsCompleted: _state.totalWordsCompleted,
            rounds: _state.currentRound,
            hintsUsed: _state.hintsUsed
        });

        renderGameOver();
        return getPublicAPI();
    }

    /**
     * 重新开始
     * @returns {GameHangman}
     */
    function restart() {
        _state.currentRound = 1;
        _state.totalWordsCompleted = 0;
        _state.hintsUsed = 0;
        _state.roundHistory = [];

        selectNewWord();
        _engine.restart();
        render();
        setTimeout(function() { initCanvas(); drawGallows(); }, 100);

        return getPublicAPI();
    }

    /* ==================== 核心玩法：猜测逻辑 ==================== */

    /**
     * 处理字母猜测
     * @param {string} letter - 猜测的字母（大写）
     */
    function guessLetter(letter) {
        if (!_engine.canOperate()) return;
        if (!letter || letter.length !== 1) return;

        letter = letter.toUpperCase();

        // 已猜过的字母不再处理
        if (_state.guessedLetters.indexOf(letter) !== -1) {
            _engine.showFloatingText('已经猜过这个字母!', 'error');
            return;
        }

        // 记录猜测
        _state.guessedLetters.push(letter);

        // 检查字母是否在单词中
        var positions = [];
        for (var i = 0; i < _state.currentWord.length; i++) {
            if (_state.currentWord[i] === letter) {
                positions.push(i);
            }
        }

        if (positions.length > 0) {
            // 猜对了!
            handleCorrectGuess(letter, positions);
        } else {
            // 猜错了!
            handleWrongGuess(letter);
        }

        // 更新UI
        updateDisplay();
    }

    /**
     * 处理正确猜测
     * @param {string} letter - 字母
     * @param {Array} positions - 字母出现的位置
     */
    function handleCorrectGuess(letter, positions) {
        _state.correctLetters.push(letter);

        // 揭示所有该字母的位置
        for (var i = 0; i < positions.length; i++) {
            _state.displayWord[positions[i]] = true;
        }

        // 计算得分（首次出现的字母得分更高）
        var basePoints = _state.config.correctBonus;
        var bonus = positions.length > 1 ? positions.length * 3 : 0; // 多位置奖励
        _engine.addScore(basePoints + bonus);

        _engine.playSound('correct');

        // 检查是否完成单词
        checkWinCondition();
    }

    /**
     * 处理错误猜测
     * @param {string} letter - 字母
     */
    function handleWrongGuess(letter) {
        _state.wrongLetters.push(letter);
        _state.wrongCount++;
        _state.partsDrawn++;

        _engine.addError(_state.config.maxWrongGuesses === 6 ? 8 : 12);
        _engine.playSound('wrong');

        // 绘制下一个绞刑架部位
        drawNextPart();

        // 检查是否失败
        if (_state.wrongCount >= _state.config.maxWrongGuesses) {
            handleLose();
        }
    }

    /**
     * 检查胜利条件
     */
    function checkWinCondition() {
        var allRevealed = true;
        for (var i = 0; i < _state.displayWord.length; i++) {
            if (!_state.displayWord[i]) {
                allRevealed = false;
                break;
            }
        }

        if (allRevealed) {
            handleWin();
        }
    }

    /**
     * 处理本局胜利
     */
    function handleWin() {
        _state.isWon = true;
        _state.totalWordsCompleted++;

        _engine.playSound('complete');
        _engine.showFloatingText('正确! ' + _state.currentWord, 'success');
        _engine.queueAnimation('success');

        // 记录本轮历史
        recordRound(true);

        // 绘制胜利表情
        drawWinFace();

        // 延迟后进入下一轮或结束
        setTimeout(function() {
            nextRound();
        }, 2000);
    }

    /**
     * 处理本局失败
     */
    function handleLose() {
        _state.isLost = true;

        _engine.playSound('timeout');
        _engine.showFloatingText('游戏结束! 答案: ' + _state.currentWord, 'error');

        // 揭示全部答案
        for (var i = 0; i < _state.displayWord.length; i++) {
            _state.displayWord[i] = true;
        }

        // 绘制失败表情
        drawLoseFace();

        // 记录本轮历史
        recordRound(false);

        updateDisplay();

        // 延迟后进入下一轮或结束
        setTimeout(function() {
            nextRound();
        }, 2500);
    }

    /**
     * 进入下一轮
     */
    function nextRound() {
        _state.currentRound++;

        if (_state.currentRound > _state.maxRounds) {
            // 所有回合结束
            end();
            return;
        }

        _engine.completeLevel();
        selectNewWord();
        render();

        // 重置Canvas
        setTimeout(function() {
            initCanvas();
            drawGallows();
        }, 100);
    }

    /**
     * 记录本轮数据
     * @param {boolean} won - 是否胜利
     */
    function recordRound(won) {
        _state.roundHistory.push({
            word: _state.currentWord,
            meaning: _state.currentWordObj ? _state.currentWordObj.zh : '',
            category: _state.currentCategory ? _state.currentCategory.name : '',
            won: won,
            wrongCount: _state.wrongCount,
            guessesUsed: _state.guessedLetters.length,
            hintsUsed: _state.hintsUsed
        });
    }

    /* ==================== 提示系统 ==================== */

    /**
     * 使用提示：显示一个未猜测的正确字母
     */
    function useLetterHint() {
        if (!_engine.canOperate()) return;
        if (_state.isWon || _state.isLost) return;

        var config = _engine.getCurrentDifficultyConfig();
        if (_state.hintsUsed >= config.hintLimit && _state.config.difficultyMode === 'hard') {
            _engine.showFloatingText('困难模式下提示次数已用完!', 'error');
            return;
        }

        // 找一个未揭示且未猜测的字母
        var unrevealedIndices = [];
        for (var i = 0; i < _state.currentWord.length; i++) {
            if (!_state.displayWord[i]) {
                var ch = _state.currentWord[i];
                if (_state.guessedLetters.indexOf(ch) === -1) {
                    unrevealedIndices.push({ index: i, letter: ch });
                }
            }
        }

        if (unrevealedIndices.length === 0) {
            _engine.showFloatingText('没有可提示的字母!', 'error');
            return;
        }

        // 随机选择一个
        var pick = unrevealedIndices[Math.floor(Math.random() * unrevealedIndices.length)];
        _state.hintsUsed++;

        // 扣除提示分数
        _engine.addError(Math.floor(_state.config.hintCost / 2));

        // 自动填入该字母
        guessLetter(pick.letter);

        _engine.showFloatingText('提示: ' + pick.letter, 'combo');
    }

    /**
     * 使用提示：显示词义
     */
    function useMeaningHint() {
        if (!_engine.canOperate()) return;
        if (_state.isWon || _state.isLost) return;

        var wordObj = findCurrentWordObj();
        if (wordObj) {
            _state.hintsUsed++;
            _engine.addError(Math.floor(_state.config.hintCost / 2));
            _engine.showFloatingText('词义: ' + wordObj.zh, 'combo');
        }
    }

    /**
     * 查找当前单词对象
     * @returns {Object|null}
     */
    function findCurrentWordObj() {
        if (!_state.currentCategory) return null;
        var words = _state.currentCategory.words;
        for (var i = 0; i < words.length; i++) {
            if (words[i].word.toUpperCase() === _state.currentWord) {
                return words[i];
            }
        }
        return null;
    }

    /* ==================== Canvas 绘制系统 ==================== */

    /**
     * 初始化Canvas
     */
    function initCanvas() {
        var canvasEl = document.getElementById('hangman-canvas');
        if (!canvasEl) return;

        _state.canvas = canvasEl;
        _state.ctx = canvasEl.getContext('2d');

        // 设置尺寸
        canvasEl.width = _state.config.canvasWidth;
        canvasEl.height = _state.config.canvasHeight;
    }

    /**
     * 绘制绞刑架底座
     */
    function drawGallows() {
        var ctx = _state.ctx;
        if (!ctx) return;

        var w = _state.canvas.width;
        var h = _state.canvas.height;

        ctx.strokeStyle = '#5D4037';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';

        ctx.beginPath();
        // 底座
        ctx.moveTo(20, h - 20);
        ctx.lineTo(w - 30, h - 20);
        // 立柱
        ctx.moveTo(60, h - 20);
        ctx.lineTo(60, 25);
        // 横梁
        ctx.lineTo(w - 80, 25);
        // 绳子
        ctx.lineTo(w - 80, 50);
        ctx.stroke();
    }

    /**
     * 绘制下一个绞刑架部位
     */
    function drawNextPart() {
        if (_state.partsDrawn <= 0 || _state.partsDrawn > HANGMAN_PARTS.length) return;

        var part = HANGMAN_PARTS[_state.partsDrawn - 1];
        if (part.draw && _state.ctx) {
            part.draw(_state.ctx, _state.canvas.width, _state.canvas.height);
        }
    }

    /** 绘制头部 */
    function drawHead(ctx, w, h) {
        var cx = w - 80, cy = 75, r = 22;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }

    /** 绘制身体 */
    function drawBody(ctx, w, h) {
        var x = w - 80;
        ctx.beginPath();
        ctx.moveTo(x, 97);
        ctx.lineTo(x, 170);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }

    /** 绘制左臂 */
    function drawLeftArm(ctx, w, h) {
        var x = w - 80;
        ctx.beginPath();
        ctx.moveTo(x, 115);
        ctx.lineTo(x - 28, 150);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }

    /** 绘制右臂 */
    function drawRightArm(ctx, w, h) {
        var x = w - 80;
        ctx.beginPath();
        ctx.moveTo(x, 115);
        ctx.lineTo(x + 28, 150);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }

    /** 绘制左腿 */
    function drawLeftLeg(ctx, w, h) {
        var x = w - 80;
        ctx.beginPath();
        ctx.moveTo(x, 170);
        ctx.lineTo(x - 25, h - 55);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }

    /** 绘制右腿 */
    function drawRightLeg(ctx, w, h) {
        var x = w - 80;
        ctx.beginPath();
        ctx.moveTo(x, 170);
        ctx.lineTo(x + 25, h - 55);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }

    /** 绘制胜利表情 */
    function drawWinFace(ctx, w, h) {
        if (!ctx) { ctx = _state.ctx; w = _state.canvas.width; h = _state.canvas.height; }
        var cx = w - 80, cy = 75;

        // 笑眼
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(cx - 8, cy - 3, 3, 0, Math.PI * 2);
        ctx.arc(cx + 8, cy - 3, 3, 0, Math.PI * 2);
        ctx.fill();

        // 微笑
        ctx.beginPath();
        ctx.arc(cx, cy + 5, 10, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    /** 绘制失败表情 */
    function drawLoseFace(ctx, w, h) {
        if (!ctx) { ctx = _state.ctx; w = _state.canvas.width; h = _state.canvas.height; }
        var cx = w - 80, cy = 75;

        // X眼睛
        ctx.strokeStyle = '#e53935';
        ctx.lineWidth = 2.5;

        // 左眼X
        ctx.beginPath();
        ctx.moveTo(cx - 11, cy - 7); ctx.lineTo(cx - 5, cy - 1);
        ctx.moveTo(cx - 5, cy - 7); ctx.lineTo(cx - 11, cy - 1);
        ctx.stroke();

        // 右眼X
        ctx.beginPath();
        ctx.moveTo(cx + 5, cy - 7); ctx.lineTo(cx + 11, cy - 1);
        ctx.moveTo(cx + 11, cy - 7); ctx.lineTo(cx + 5, cy - 1);
        ctx.stroke();

        // 悲伤嘴
        ctx.beginPath();
        ctx.arc(cx, cy + 16, 8, 1.2 * Math.PI, 1.8 * Math.PI);
        ctx.stroke();
    }

    /* ==================== UI渲染 ==================== */

    /**
     * 渲染完整界面
     */
    function render() {
        if (!_state.container) return;

        var html = '';

        // 顶部面板
        html += _engine.renderGamePanel({
            showTimer: false,
            showScore: true,
            showCombo: false,
            showLives: true,
            showLevel: true,
            showDifficulty: true
        });

        // 主区域
        html += '<div class="hangman-game-area">';

        // 上半部分：Canvas + 单词显示
        html += '<div class="hangman-top-section">';

        // Canvas区域
        html += '<div class="hangman-canvas-container">';
        html += '<canvas id="hangman-canvas" width="' + _state.config.canvasWidth +
            '" height="' + _state.config.canvasHeight + '"></canvas>';
        html += '</div>';

        // 单词显示区域
        html += '<div class="hangman-word-display" id="hangman-word-display">';
        html += renderWordDisplay();
        html += '</div>';

        // 分类提示
        if (_state.config.showCategoryHint && _state.currentCategory) {
            html += '<div class="category-hint">';
            html += '<span class="category-icon">' + _state.currentCategory.icon + '</span>';
            html += '<span>分类: <strong>' + _state.currentCategory.name + '</strong></span>';
            html += '</div>';
        }

        html += '</div>'; // top-section

        // 字母键盘
        html += '<div class="hangman-keyboard" id="hangman-keyboard">';
        html += renderKeyboard();
        html += '</div>';

        // 操作按钮
        html += '<div class="hangman-actions">';
        html += '<button class="btn btn-hint" onclick="GameHangman.useLetterHint()">';
        html += '&#128161; 字母提示 (' +
            (_engine.getCurrentDifficultyConfig().hintLimit - _state.hintsUsed) + ')</button>';
        html += '<button class="btn btn-meaning" onclick="GameHangman.useMeaningHint()">';
        html += '&#128218; 词义提示</button>';
        html += '<button class="btn btn-skip" onclick="GameHangman.skipWord()">';
        html: '&#9205; 跳过</button>';
        html += '</div>';

        // 底部统计
        html += '<div class="hangman-footer">';
        html += '<span>已完成: <strong>' + _state.totalWordsCompleted + '/' + _state.maxRounds + '</strong></span>';
        html += '<span>本轮错误: <strong class="wrong-count">' + _state.wrongCount + '/' + _state.config.maxWrongGuesses + '</strong></span>';
        html += '</div>';

        html += '</div>'; // game-area

        _state.container.innerHTML = html;

        bindEvents();
        injectStyles();
    }

    /**
     * 渲染单词显示区
     * @returns {string} HTML字符串
     */
    function renderWordDisplay() {
        var html = '<div class="word-slots">';

        for (var i = 0; i < _state.currentWord.length; i++) {
            var revealed = _state.displayWord[i];
            var letter = revealed ? _state.currentWord[i] : '';

            html += '<span class="word-slot ' + (revealed ? 'revealed' : '') + '">';
            html += letter || '_';
            html += '</span>';
        }

        html += '</div>';
        return html;
    }

    /**
     * 渲染虚拟键盘
     * @returns {string} HTML字符串
     */
    function renderKeyboard() {
        var rows = [
            ['Q','W','E','R','T','Y','U','I','O','P'],
            ['A','S','D','F','G','H','J','K','L'],
            ['Z','X','C','V','B','N','M']
        ];

        var html = '';

        for (var r = 0; r < rows.length; r++) {
            html += '<div class="keyboard-row">';
            for (var c = 0; c < rows[r].length; c++) {
                var letter = rows[r][c];
                var stateClass = getKeyState(letter);

                html += '<button class="key-btn ' + stateClass + '" ';
                html += 'data-letter="' + letter + '" ';
                html += 'onclick="GameHangman.guessLetter(\'' + letter + '\')" ';

                if (stateClass === 'used') {
                    html += 'disabled';
                }

                html += '>' + letter + '</button>';
            }
            html += '</div>';
        }

        return html;
    }

    /**
     * 获取按键状态CSS类名
     * @param {string} letter - 字母
     * @returns {string} CSS类名
     */
    function getKeyState(letter) {
        if (_state.correctLetters.indexOf(letter) !== -1) return 'correct';
        if (_state.wrongLetters.indexOf(letter) !== -1) return 'wrong';
        if (_state.guessedLetters.indexOf(letter) !== -1) return 'used';
        return '';
    }

    /**
     * 局部更新显示（避免全量重绘）
     */
    function updateDisplay() {
        // 更新单词显示
        var wordArea = document.getElementById('hangman-word-display');
        if (wordArea) {
            wordArea.innerHTML = renderWordDisplay();
        }

        // 更新键盘状态
        var keyboard = document.getElementById('hangman-keyboard');
        if (keyboard) {
            keyboard.innerHTML = renderKeyboard();
        }

        // 更新底部统计
        var footer = _state.container.querySelector('.hangman-footer');
        if (footer) {
            footer.innerHTML =
                '<span>已完成: <strong>' + _state.totalWordsCompleted + '/' + _state.maxRounds + '</strong></span>' +
                '<span>本轮错误: <strong class="wrong-count">' + _state.wrongCount + '/' + _state.config.maxWrongGuesses + '</strong></span>';
        }

        // 更新提示按钮
        var hintBtn = _state.container.querySelector('.btn-hint');
        if (hintBtn) {
            hintBtn.innerHTML = '&#128161; 字母提示 (' +
                (_engine.getCurrentDifficultyConfig().hintLimit - _state.hintsUsed) + ')';
        }
    }

    /**
     * 跳过当前单词
     */
    function skipWord() {
        if (!_engine.canOperate()) return;

        // 揭示答案
        for (var i = 0; i < _state.displayWord.length; i++) {
            _state.displayWord[i] = true;
        }

        _state.isLost = true;
        _engine.addError(15);
        recordRound(false);

        drawLoseFace();
        updateDisplay();

        _engine.showFloatingText('跳过! 答案: ' + _state.currentWord, 'error');

        setTimeout(function() {
            nextRound();
        }, 2000);
    }

    /**
     * 渲染游戏结束界面
     */
    function renderGameOver() {
        if (!_state.container) return;

        var scoreData = _engine.getScore();
        var winRate = _state.maxRounds > 0 ?
            Math.round((_state.totalWordsCompleted / _state.maxRounds) * 100) : 0;

        var html = _engine.renderGameOverScreen({
            result: winRate >= 50 ? 'win' : 'lose',
            score: scoreData.totalScore,
            timeUsed: 0,
            level: _state.currentRound
        });

        // 注入额外统计
        var extraHtml =
            '<div class="hangman-extra-stats">' +
            '<div class="extra-row">' +
            '<div class="extra-stat"><span>完成单词</span><strong>' + _state.totalWordsCompleted + '/' + _state.maxRounds + '</strong></div>' +
            '<div class="extra-stat"><span>胜率</span><strong>' + winRate + '%</strong></div>' +
            '</div>' +
            '<div class="extra-row">' +
            '<div class="extra-stat"><span>使用提示</span><strong>' + _state.hintsUsed + '</strong></div>' +
            '</div>' +
            '</div>';

        html = html.replace('<div class="game-over-actions">', extraHtml + '<div class="game-over-actions">');

        _state.container.innerHTML = html;
    }

    /**
     * 渲染暂停覆盖层
     */
    function renderPauseOverlay() {
        if (!_state.container) return;
        var overlay = document.createElement('div');
        overlay.className = 'hangman-pause-overlay';
        overlay.id = 'hangman-pause-overlay';
        overlay.innerHTML = _engine.renderPauseScreen();
        _state.container.appendChild(overlay);
    }

    function removePauseOverlay() {
        var el = document.getElementById('hangman-pause-overlay');
        if (el && el.parentNode) el.parentNode.removeChild(el);
    }

    /* ==================== 回调与事件 ==================== */

    function onScoreChange(data) {
        var scoreEl = document.getElementById('game-score-value');
        if (scoreEl) scoreEl.textContent = data.totalScore || 0;
    }

    function onGameOver(result) {
        renderGameOver();
    }

    function bindEvents() {
        // 物理键盘支持
        var handler = function(e) {
            var key = e.key.toUpperCase();

            // A-Z键直接猜测
            if (/^[A-Z]$/.test(key)) {
                if (_engine.canOperate()) {
                    guessLetter(key);
                }
            } else if (e.key === 'Escape') {
                if (_engine.getState() === 'playing') pause();
                else if (_engine.getState() === 'paused') resume();
            }
        };

        var oldHandler = _state._keyHandler;
        if (oldHandler) document.removeEventListener('keydown', oldHandler);
        _state._keyHandler = handler;
        document.addEventListener('keydown', handler);
    }

    /* ==================== 样式注入 ==================== */

    function injectStyles() {
        if (document.getElementById('game-hangman-styles')) return;

        var css = [
            '.hangman-game-area{padding:20px;max-width:700px;margin:0 auto;}',

            /* 上半部分布局 */
            '.hangman-top-section{display:flex;gap:25px;align-items:flex-start;margin-bottom:20px;}',
            '@media(max-width:600px){.hangman-top-section{flex-direction:column;align-items:center;}}',

            /* Canvas容器 */
            '.hangman-canvas-container{flex-shrink:0;background:#fafafa;border-radius:12px;padding:10px;border:1px solid #eee;}',
            '#hangman-canvas{display:block;border-radius:8px;}',

            /* 单词显示 */
            '.hangman-word-display{flex:1;text-align:center;padding:20px;}',
            '.word-slots{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:15px;}',
            '.word-slot{width:40px;height:52px;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:bold;color:#1565c0;border-bottom:3px solid #1565c0;margin:0 3px;transition:all 0.3s;}',
            '.word-slot.revealed{color:#2e7d32;border-bottom-color:#4caf50;animation:revealPop 0.4s ease;}',
            '@keyframes revealPop{0%{transform:scale(0.5);opacity:0;}60%{transform:scale(1.15);}100%{transform:scale(1);opacity:1;}}',

            /* 分类提示 */
            '.category-hint{text-align:center;font-size:14px;color:#888;padding:8px 16px;background:#f0f0f0;border-radius:20px;display:inline-block;}',
            '.category-icon{margin-right:5px;}',

            /* 键盘 */
            '.hangman-keyboard{max-width:520px;margin:0 auto 20px;}',
            '.keyboard-row{display:flex;justify-content:center;gap:5px;margin-bottom:5px;}',
            '.key-btn{width:38px;height:46px;border:2px solid #ddd;border-radius:8px;background:white;font-size:16px;font-weight:bold;cursor:pointer;transition:all 0.15s;color:#333;user-select:none;}',
            '.key-btn:hover:not(:disabled){border-color:#2196f3;background:#e3f2fd;transform:translateY(-2px);}',
            '.key-btn:active:not(:disabled){transform:translateY(0);}',
            '.key-btn.correct{background:#c8e6c9;border-color:#4caf50;color:#2e7d32;pointer-events:none;}',
            '.key-btn.wrong{background:#ffcdd2;border-color:#ef5350;color:#c62828;pointer-events:none;text-decoration:line-through;}',
            '.key-btn.used{background:#eeeeee;color:#bbb;pointer-events:none;}',

            /* 操作按钮 */
            '.hangman-actions{display:flex;justify-content:center;gap:10px;margin-bottom:15px;flex-wrap:wrap;}',
            '.hangman-actions .btn{padding:8px 18px;border:none;border-radius:8px;font-size:13px;cursor:pointer;transition:all 0.2s;}',
            '.btn-hint{background:#ff9800;color:white;}.btn-hint:hover{background:#f57c00;}',
            '.btn-meaning{background:#9c27b0;color:white;}.btn-meaning:hover{background:#7b1fa2;}',
            .btn-skip{background:#607d8b;color:white;}.btn-skip:hover{background:#455a64;}',

            /* 底部统计 */
            '.hangman-footer{display:flex;justify-content:center;gap:30px;padding:12px;background:#f5f5f5;border-radius:8px;font-size:14px;color:#666;}',
            '.wrong-count{color:#f44336;}',

            /* 暂停遮罩 */
            '.hangman-pause-overlay{position:absolute;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.75);z-index:100;display:flex;align-items:center;justify-content:center;border-radius:12px;}',

            /* 额外统计 */
            '.hangman-extra-stats{margin:15px 0;padding:15px;background:#f5f5f5;border-radius:10px;}',
            '.extra-row{display:flex;justify-content:space-around;margin:8px 0;}',
            '.extra-stat{text-align:center;}',
            '.extra-stat span{display:block;font-size:12px;color:#888;}',
            '.extra-stat strong{font-size:18px;color:#333;}'
        ].join('\n');

        var style = document.createElement('style');
        style.id = 'game-hangman-styles';
        style.textContent = css;
        document.head.appendChild(style);
    }

    /* ==================== 工具方法 ==================== */

    function getGameState() {
        return {
            currentRound: _state.currentRound,
            maxRounds: _state.maxRounds,
            completed: _state.totalWordsCompleted,
            wrongCount: _state.wrongCount,
            maxWrong: _state.config.maxWrongGuesses,
            wordLength: _state.currentWord ? _state.currentWord.length : 0,
            lettersGuessed: _state.guessedLetters.length,
            isWon: _state.isWon,
            isLost: _state.isLost,
            score: _engine.getScore()
        };
    }

    /**
     * 设置分类
     * @param {string} category - 分类标识
     * @returns {GameHangman}
     */
    function setCategory(category) {
        if (CATEGORIZED_WORDS[category]) {
            _state.config.category = category;
            restart();
        }
        return getPublicAPI();
    }

    /**
     * 获取可用分类列表
     * @returns {Array}
     */
    function getCategories() {
        var list = [];
        for (var key in CATEGORIZED_WORDS) {
            if (CATEGORIZED_WORDS.hasOwnProperty(key)) {
                list.push({
                    key: key,
                    name: CATEGORIZED_WORDS[key].name,
                    icon: CATEGORIZED_WORDS[key].icon,
                    count: CATEGORIZED_WORDS[key].words.length
                });
            }
        }
        return list;
    }

    function destroy() {
        if (_state._keyHandler) document.removeEventListener('keydown', _state._keyHandler);
        _engine.destroy();
        _state.initialized = false;
        if (_state.container) _state.container.innerHTML = '';
        console.log('[GameHangman] 实例已销毁');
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
            guessLetter: guessLetter,
            useLetterHint: useLetterHint,
            useMeaningHint: useMeaningHint,
            skipWord: skipWord,
            setCategory: setCategory,

            // 状态查询
            getGameState: getGameState,
            getCategories: getCategories,

            // 引擎透传
            getState: function() { return _engine.getState(); },
            getScore: function() { return _engine.getScore(); },
            setDifficulty: function(d) { return _engine.setDifficulty(d); },
            getDifficultyName: function() { return _engine.getDifficultyName(); }
        };
    }

    return getPublicAPI();
})();
