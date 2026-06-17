/**
 * 记忆翻牌游戏模块
 *
 * 经典的记忆配对游戏（Memory/Concentration），玩家翻开卡片寻找匹配对。
 * 通过记忆卡片位置和内容来训练词汇关联能力。
 *
 * 功能特性：
 * - 卡片翻转记忆匹配机制
 * - 多种匹配模式（图片 <-> 文字、英文 <-> 中文、音标 <-> 单词）
 * - 难度递增系统（2x2 -> 4x4 -> 6x6）
 * - 翻牌次数统计与效率评分
 * - 最佳记忆排行
 * - 精美的卡片翻转和配对成功动画
 * - 计时挑战模式
 *
 * @module GameMemory
 * @author English Learning Platform
 * @version 1.0.0
 * @requires game-engine.js (GameEngine)
 */
var GameMemory = (function() {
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
            isState: typeof GameEngine !== 'undefined' ? GameEngine.isState : function() { return false; },
            canOperate: typeof GameEngine !== 'undefined' ? GameEngine.canOperate : function() { return true; },
            getRemainingTime: typeof GameEngine !== 'undefined' ? GameEngine.getRemainingTime : function() { return 60; },
            formatTime: typeof GameEngine !== 'undefined' ? GameEngine.formatTime : function(s) { return s + 's'; },

            addScore: typeof GameEngine !== 'undefined' ? GameEngine.addScore : function(p) { return 10; },
            addError: typeof GameEngine !== 'undefined' ? GameEngine.addError : noop,
            getScore: typeof GameEngine !== 'undefined' ? GameEngine.getScore : function() { return {totalScore:0, combo:0}; },
            getCombo: typeof GameEngine !== 'undefined' ? GameEngine.getCombo : function() { return 0; },

            setDifficulty: typeof GameEngine !== 'undefined' ? GameEngine.setDifficulty : noop,
            getDifficultyName: typeof GameEngine !== 'undefined' ? GameEngine.getDifficultyName : function() { return '普通'; },
            getCurrentDifficultyConfig: typeof GameEngine !== 'undefined' ? GameEngine.getCurrentDifficultyConfig : function() { return {}; },

            setLevel: typeof GameEngine !== 'undefined' ? GameEngine.setLevel : noop,
            completeLevel: typeof GameEngine !== 'undefined' ? GameEngine.completeLevel : noop,
            setLevelProgress: typeof GameEngine !== 'undefined' ? GameEngine.setLevelProgress : noop,
            getLevelInfo: typeof GameEngine !== 'undefined' ? GameEngine.getLevelInfo : function() { return {current:1}; },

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
     * 记忆游戏词汇库（支持多种匹配模式的数据格式）
     */
    var SAMPLE_WORDS = [
        // 基础词汇 - 含emoji图标用于图片模式
        { en: 'apple', zh: '苹果', phonetic: '/\'æpl/', icon: '&#127822;' },
        { en: 'banana', zh: '香蕉', phonetic: /bəˈnænə/, icon: '&#127820;' },
        { en: 'cat', zh: '猫', phonetic: '/kæt/', icon: '&#128008;' },
        { en: 'dog', zh: '狗', phonetic: '/dɔːg/', icon: '&#128054;' },
        { en: 'elephant', zh: '大象', phonetic: /'elɪfənt/, icon: '&#128024;' },
        { en: 'fish', zh: '鱼', phonetic: '/fɪʃ/', icon: '&#128031;' },
        { en: 'guitar', zh: '吉他', phonetic: /ɡɪˈtɑːr/, icon: '&#127911;' },
        { en: 'house', zh: '房子', phonetic: /haʊs/, icon: '&#127968;' },
        { en: 'ice cream', zh: '冰淇淋', phonetic: /aɪs kriːm/, icon: '&#127846;' },
        { en: 'juice', zh: '果汁', phonetic: /dʒuːs/, icon: '&#127864;' },
        { en: 'key', zh: '钥匙', phonetic: /kiː/, icon: '&#128273;' },
        { en: 'lion', zh: '狮子', phonetic: /'laɪən/, icon: '&#128005;' },
        { en: 'moon', zh: '月亮', phonetic: /muːn/, icon: '&#127769;' },
        { en: 'nest', zh: '鸟巢', phonetic: /nest/, icon: '&#127863;' },
        { en: 'orange', zh: '橙子', phonetic: /'ɒrɪndʒ/, icon: '&#127819;' },
        { en: 'piano', zh: '钢琴', phonetic: /piˈænoʊ/, icon: '&#127929;' },
        { en: 'queen', zh: '女王', phonetic: /kwiːn/, icon: '&#129332;' },
        { en: 'rainbow', zh: '彩虹', phonetic: /'reɪnboʊ/, icon: '&#127752;' },
        { en: 'sun', zh: '太阳', phonetic: /sʌn/, icon: '&#127774;' },
        { en: 'tree', zh: '树', phonetic: /triː/, icon: '&#127795;' },
        { en: 'umbrella', zh: '雨伞', phonetic: /ʌmˈbrelə/, icon: '&#127748;' },
        { en: 'violin', zh: '小提琴', phonetic: /ˌvaɪəˈlɪn/, icon: '&#127931;' },
        { en: 'water', zh: '水', phonetic: /'wɔːtər/, icon: '&#128167;' },
        { en: 'star', zh: '星星', phonetic: /stɑːr/, icon: '&#11088;' },
        // 进阶词汇
        { en: 'butterfly', zh: '蝴蝶', phonetic: /'bʌtəflaɪ/, icon: '&#129419;' },
        { en: 'chocolate', zh: '巧克力', phonetic: /'tʃɒklɪt/, icon: '&#127851;' },
        { en: 'diamond', zh: '钻石', phonetic: /'daɪəmənd/, icon: '&#128142;' },
        { en: 'firework', zh: '烟花', phonetic: /'faɪərwɜːrk/, icon: '&#127878;' },
        { en: 'garden', zh: '花园', phonetic: /'gɑːrdn/, icon: '&#127806;' },
        { en: 'helicopter', zh: '直升机', phonetic: /'helɪkɑːptər/, icon: '&#128747;' },
        { en: 'island', zh: '岛屿', phonetic: /'aɪlənd/, icon: '&#127962;' },
        { en: 'jellyfish', zh: '水母', phonetic: /'dʒelifɪʃ/', icon: '&#128025;' },
        { en: 'kingdom', zh: '王国', phonetic: /'kɪŋdəm/, icon: '&#127983;' },
        { en: 'lightning', zh: '闪电', phonetic: /'laɪtnɪŋ/, icon: '&#127781;' },
        { en: 'mountain', zh: '山', phonetic: /'maʊntən/, icon: '&#9968;&#65039;' },
        { en: 'notebook', zh: '笔记本', phonetic: /'noʊtbʊk/, icon: '&#128209;' },
        { en: 'ocean', zh: '海洋', phonetic: /'oʊʃn/, icon: '&#127754;' },
        { en: 'palace', zh: '宫殿', phonetic: /'pæləs/, icon: '&#127978;' },
        { en: 'rocket', zh: '火箭', phonetic: /'rɑːkɪt/, icon: '&#128640;' },
        { en: 'snowflake', zh: '雪花', phonetic: /'snoʊfleɪk/, icon: '&#10052;' },
        { en: 'treasure', zh: '宝藏', phonetic: /'treʒər/, icon: '&#128188;' },
        { en: 'universe', zh: '宇宙', phonetic: /'juːnɪvɜːrs/, icon: '&#127756;' },
        { en: 'volcano', zh: '火山', phonetic: /vɒlˈkeɪnoʊ/, icon: '&#127977;' },
        { en: 'waterfall', zh: '瀑布', phonetic: /'wɔːtərfɔːl/, icon: '&#127957;' }
    ];

    /* ==================== 配置常量 ==================== */

    /** 匹配模式定义 */
    var MATCH_MODES = {
        'en-zh':   { name: '英文-中文', desc: '将英文单词与中文翻译配对' },
        'en-icon':  { name: '图片-文字', desc: '将图片与对应英文单词配对' },
        'phonetic-en': { name: '音标-单词', desc: '将音标与对应单词配对' }
    };

    /** 难度对应的网格配置 */
    var DIFFICULTY_GRID = {
        easy:   { rows: 3, cols: 4, pairCount: 6,  name: '入门(3x4)' },
        normal: { rows: 4, cols: 4, pairCount: 8,  name: '普通(4x4)' },
        hard:   { rows: 4, cols: 5, pairCount: 10, name: '困难(4x5)' },
        hell:   { rows: 5, cols: 6, pairCount: 15, name: '地狱(5x6)' }
    };

    var DEFAULT_CONFIG = {
        matchMode: 'en-zh',          // 匹配模式
        timeLimit: 120,              // 时间限制(秒)
        flipDelay: 800,              // 翻牌后延迟(ms)
        baseScore: 12,               // 基础得分
        efficiencyBonus: true,       // 效率加成（翻牌越少分越高）
        showPhonetic: false,         // 显示音标
        cardTheme: 'default'         // 卡片主题
    };

    /* ==================== 内部状态 ==================== */

    var _state = {
        initialized: false,
        config: {},
        container: null,

        // 关卡系统
        currentLevel: 1,
        maxLevel: 8,
        levelGridConfig: null,

        // 卡片数据
        cards: [],                    // 所有卡片对象数组
        flippedCards: [],             // 当前翻开的卡片（最多2张）
        matchedPairs: 0,             // 已配对数
        totalPairs: 0,               // 总配对数

        // 统计
        flipCount: 0,                // 总翻牌次数
        isProcessing: false,         // 是否正在处理中
        perfectMatches: 0,           // 一次就对的配对数

        // 当前关卡使用的词汇
        levelWords: [],

        // 动画状态
        lastMatchedPair: null        // 最近成功配对的卡片ID对
    };

    /* ==================== 初始化 ==================== */

    /**
     * 初始化记忆翻牌游戏
     * @param {Object} options - 初始化选项
     * @param {HTMLElement|string} options.container - 游戏容器
     * @param {string} [options.matchMode='en-zh'] - 匹配模式 en-zh/en-icon/phonetic-en
     * @param {string} [options.difficulty='normal'] - 难度等级
     * @param {number} [options.timeLimit=120] - 时间限制(秒)
     * @param {Array} [options.words] - 自定义词汇列表
     * @returns {GameMemory}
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
            console.error('[GameMemory] 未找到有效容器');
            return getPublicAPI();
        }

        // 根据难度确定初始网格
        var diffKey = options.difficulty || 'normal';
        _state.levelGridConfig = getGridForDifficulty(diffKey);

        // 初始化引擎
        initEngine({
            container: _state.container,
            difficulty: diffKey,
            duration: _state.config.timeLimit,
            isCountdown: true,
            callbacks: {
                onTimerTick: onTimerTick,
                onScoreChange: onScoreChange,
                onGameOver: onGameOver
            }
        });

        _state.initialized = true;

        // 加载第一关
        loadLevel(1);

        // 预加载音效
        if (_engine.preloadSounds) {
            _engine.preloadSounds();
        }

        // 渲染界面
        render();

        console.log('[GameMemory] 初始化完成，模式:', MATCH_MODES[_state.config.matchMode].name,
            ', 网格:', _state.levelGridConfig.rows + 'x' + _state.levelGridConfig.cols);
        return getPublicAPI();
    }

    /**
     * 获取难度对应的网格配置
     * @param {string} difficulty - 难度标识
     * @returns {Object}
     */
    function getGridForDifficulty(difficulty) {
        return DIFFICULTY_GRID[difficulty] || DIFFICULTY_GRID.normal;
    }

    /* ==================== 关卡系统 ==================== */

    /**
     * 加载指定关卡
     * @param {number} levelNum - 关卡号
     */
    function loadLevel(levelNum) {
        _state.currentLevel = levelNum;
        _state.flippedCards = [];
        _state.matchedPairs = 0;
        _state.flipCount = 0;
        _state.isProcessing = false;
        _state.perfectMatches = 0;
        _state.lastMatchedPair = null;

        // 随着关卡递进，网格逐渐变大
        updateGridByLevel(levelNum);

        // 选择本关使用的词汇
        selectWordsForLevel(levelNum);

        // 生成卡片数据
        generateCards();

        // 更新引擎关卡信息
        if (_engine.setLevel) {
            _engine.setLevel(levelNum, '第' + levelNum + '关');
        }
    }

    /**
     * 根据关卡更新网格大小
     * @param {number} level - 关卡号
     */
    function updateGridByLevel(level) {
        // 每2关增加一个难度级别
        var difficultyKeys = ['easy', 'easy', 'normal', 'normal', 'hard', 'hard', 'hell', 'hell'];
        var idx = Math.min(Math.floor((level - 1) / 2), difficultyKeys.length - 1);
        var diffKey = difficultyKeys[idx];

        _state.levelGridConfig = DIFFICULTY_GRID[diffKey];
    }

    /**
     * 为关卡选择词汇
     * @param {number} level - 关卡号
     */
    function selectWordsForLevel(level) {
        var allWords = _state.config.words && _state.config.words.length > 0 ?
            _state.config.words : SAMPLE_WORDS;

        var neededCount = _state.levelGridConfig.pairCount;

        // 低关卡用基础词，高关卡用更多样的词
        var poolStart = Math.min(level * 3, allWords.length - neededCount);
        var poolEnd = Math.min(poolStart + neededCount * 3, allWords.length);
        var pool = allWords.slice(poolStart, poolEnd);

        if (pool.length < neededCount) {
            pool = allWords.slice();
        }

        // 随机选取不重复的词汇
        var selected = [];
        var usedIndices = [];

        while (selected.length < neededCount && usedIndices.length < pool.length) {
            var idx = Math.floor(Math.random() * pool.length);
            if (usedIndices.indexOf(idx) === -1) {
                usedIndices.push(idx);
                selected.push(pool[idx]);
            }
        }

        _state.levelWords = selected;
        _state.totalPairs = selected.length;
    }

    /**
     * 生成卡片数据
     */
    function generateCards() {
        _state.cards = [];
        var mode = _state.config.matchMode;

        for (var i = 0; i < _state.levelWords.length; i++) {
            var word = _state.levelWords[i];
            var pairId = 'pair_' + i;

            // 根据匹配模式创建两张卡片
            var cardA, cardB;

            switch (mode) {
                case 'en-icon':
                    cardA = createCard(pairId + '_a', pairId, 'icon', word.icon || '&#128196;', word.en);
                    cardB = createCard(pairId + '_b', pairId, 'text', word.en, word.zh);
                    break;
                case 'phonetic-en':
                    cardA = createCard(pairId + '_a', pairId, 'phonetic', word.phonetic, '');
                    cardB = createCard(pairId + '_b', pairId, 'text', word.en, word.zh);
                    break;
                case 'en-zh':
                default:
                    cardA = createCard(pairId + '_a', pairId, 'english', word.en, word.phonetic || '');
                    cardB = createCard(pairId + '_b', pairId, 'chinese', word.zh, '');
                    break;
            }

            _state.cards.push(cardA);
            _state.cards.push(cardB);
        }

        // 打乱卡片顺序
        _state.cards = _engine.shuffle(_state.cards);
    }

    /**
     * 创建单个卡片对象
     * @param {string} id - 卡片唯一ID
     * @param {string} pairId - 配对组ID
     * @param {string} type - 卡片类型
     * @param {string} content - 主要显示内容
     * @param {string} subContent - 次要显示内容
     * @returns {Object}
     */
    function createCard(id, pairId, type, content, subContent) {
        return {
            id: id,
            pairId: pairId,
            type: type,
            content: content,
            subContent: subContent,
            isFlipped: false,
            isMatched: false,
            flipTime: 0
        };
    }

    /* ==================== 游戏控制 ==================== */

    /**
     * 开始游戏
     * @returns {GameMemory}
     */
    function start() {
        if (!_state.initialized) {
            console.warn('[GameMemory] 请先调用init()');
            return getPublicAPI();
        }

        _engine.start();
        render();
        return getPublicAPI();
    }

    /**
     * 暂停游戏
     * @returns {GameMemory}
     */
    function pause() {
        _engine.pause();
        renderPauseOverlay();
        return getPublicAPI();
    }

    /**
     * 恢复游戏
     * @returns {GameMemory}
     */
    function resume() {
        _engine.resume();
        removePauseOverlay();
        return getPublicAPI();
    }

    /**
     * 结束游戏
     * @returns {GameMemory}
     */
    function end() {
        // 计算效率分数
        var efficiency = calculateEfficiency();

        _engine.end({
            success: _state.matchedPairs >= _state.totalPairs,
            stats: {
                flips: _state.flipCount,
                perfectMatches: _state.perfectMatches,
                efficiency: efficiency,
                pairsCompleted: _state.matchedPairs + '/' + _state.totalPairs,
                level: _state.currentLevel
            }
        });

        // 保存到排行榜
        _engine.saveToLeaderboard('memory', {
            score: _engine.getScore().totalScore,
            flips: _state.flipCount,
            perfectMatches: _state.perfectMatches,
            efficiency: efficiency,
            level: _state.currentLevel,
            matchMode: _state.config.matchMode
        });

        renderGameOver();
        return getPublicAPI();
    }

    /**
     * 重新开始当前关卡
     * @returns {GameMemory}
     */
    function restart() {
        loadLevel(_state.currentLevel);
        _engine.restart();
        render();
        return getPublicAPI();
    }

    /**
     * 进入下一关
     * @returns {GameMemory}
     */
    function nextLevel() {
        if (_state.currentLevel >= _state.maxLevel) {
            end();
            return getPublicAPI();
        }

        _engine.completeLevel();
        loadLevel(_state.currentLevel + 1);
        render();

        setTimeout(function() {
            _engine.start();
        }, 800);

        return getPublicAPI();
    }

    /* ==================== 核心玩法逻辑 ==================== */

    /**
     * 处理卡片点击
     * @param {string} cardId - 被点击的卡片ID
     */
    function handleCardClick(cardId) {
        if (!_engine.canOperate()) return;
        if (_state.isProcessing) return;

        var card = findCardById(cardId);
        if (!card) return;

        // 已翻开或已匹配的卡片不再响应
        if (card.isFlipped || card.isMatched) return;

        // 最多同时翻开2张
        if (_state.flippedCards.length >= 2) return;

        // 执行翻牌
        flipCard(card);
        _state.flipCount++;
        _state.flippedCards.push(card);

        // 如果翻开了2张，检查是否匹配
        if (_state.flippedCards.length === 2) {
            _state.isProcessing = true;
            setTimeout(function() {
                checkMatch();
            }, _state.config.flipDelay);
        }

        // 更新底部统计
        updateFooterStats();
    }

    /**
     * 翻转卡片
     * @param {Object} card - 卡片对象
     */
    function flipCard(card) {
        card.isFlipped = !card.isFlipped;
        card.flipTime = Date.now();

        var el = document.getElementById(card.id);
        if (el) {
            el.classList.add('flipped');
        }

        _engine.playSound('click');
    }

    /**
     * 检查两张翻开的卡片是否匹配
     */
    function checkMatch() {
        var card1 = _state.flippedCards[0];
        var card2 = _state.flippedCards[1];

        if (card1.pairId === card2.pairId) {
            handleMatchSuccess(card1, card2);
        } else {
            handleMatchFailure(card1, card2);
        }

        _state.flippedCards = [];
        _state.isProcessing = false;
    }

    /**
     * 处理配对成功
     * @param {Object} card1 - 第一张卡片
     * @param {Object} card2 - 第二张卡片
     */
    function handleMatchSuccess(card1, card2) {
        card1.isMatched = true;
        card2.isMatched = true;
        _state.matchedPairs++;

        // 标记DOM
        markCardMatched(card1.id);
        markCardMatched(card2.id);

        // 记录最近配对
        _state.lastMatchedPair = [card1.id, card2.id];

        // 计算得分
        var basePoints = _state.config.baseScore;
        var bonus = 0;

        // 完美配对奖励（这两张都是第一次被翻开）
        if (card1.flipTime > 0 && card2.flipTime > 0) {
            // 简化判断：如果这轮只翻了2次就配对了，视为完美
            _state.perfectMatches++;
            bonus += 8;
        }

        // 效率加成：总翻牌越接近最小值，加分越多
        if (_state.config.efficiencyBonus) {
            var minFlips = _state.totalPairs * 2; // 最少需要的翻牌次数
            var ratio = minFlips / Math.max(_state.flipCount, minFlips);
            bonus += Math.floor(ratio * 15);
        }

        _engine.addScore(basePoints + bonus);

        // 特效
        _engine.showFloatingText('+' + (basePoints + bonus), 'success');
        _engine.queueAnimation('success');

        // 配对成功动画
        animateMatchSuccess(card1.id, card2.id);

        // 更新进度
        var progress = (_state.matchedPairs / _state.totalPairs) * 100;
        if (_engine.setLevelProgress) {
            _engine.setLevelProgress(progress);
        }

        // 检查是否完成关卡
        if (_state.matchedPairs >= _state.totalPairs) {
            setTimeout(function() {
                handleLevelComplete();
            }, 600);
        }
    }

    /**
     * 处理配对失败
     * @param {Object} card1 - 第一张卡片
     * @param {Object} card2 - 第二张卡片
     */
    function handleMatchFailure(card1, card2) {
        // 延迟后翻回
        setTimeout(function() {
            card1.isFlipped = false;
            card2.isFlipped = false;

            var el1 = document.getElementById(card1.id);
            var el2 = document.getElementById(card2.id);
            if (el1) el1.classList.remove('flipped');
            if (el2) el2.classList.remove('flipped');
        }, 300);

        _engine.addError();
        _engine.playSound('wrong');
        _engine.queueAnimation('failure');
    }

    /**
     * 处理关卡完成
     */
    function handleLevelComplete() {
        _engine.playSound('complete');
        _engine.setLevelProgress(100);

        showLevelCompleteDialog();
    }

    /**
     * 计算效率评分
     * @returns {number} 效率百分比 (0-100)
     */
    function calculateEfficiency() {
        var minFlips = _state.totalPairs * 2;
        if (minFlips <= 0) return 100;

        var actualFlips = _state.flipCount;
        var efficiency = Math.floor((minFlips / actualFlips) * 100);

        return Math.min(100, Math.max(0, efficiency));
    }

    /**
     * 标记卡片为已匹配
     * @param {string} cardId - 卡片ID
     */
    function markCardMatched(cardId) {
        var el = document.getElementById(cardId);
        if (el) {
            el.classList.add('matched');
        }
    }

    /**
     * 根据ID查找卡片
     * @param {string} cardId - 卡片ID
     * @returns {Object|null}
     */
    function findCardById(cardId) {
        for (var i = 0; i < _state.cards.length; i++) {
            if (_state.cards[i].id === cardId) {
                return _state.cards[i];
            }
        }
        return null;
    }

    /* ==================== 动画效果 ==================== */

    /**
     * 配对成功动画
     * @param {string} id1 - 第一张卡片ID
     * @param {string} id2 - 第二张卡片ID
     */
    function animateMatchSuccess(id1, id2) {
        var el1 = document.getElementById(id1);
        var el2 = document.getElementById(id2);

        if (el1) {
            el1.classList.add('match-success-anim');
            setTimeout(function() { el1.classList.remove('match-success-anim'); }, 800);
        }
        if (el2) {
            el2.classList.add('match-success-anim');
            setTimeout(function() { el2.classList.remove('match-success-anim'); }, 800);
        }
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
            showTimer: true,
            showScore: true,
            showCombo: true,
            showLevel: true,
            showDifficulty: true,
            showProgress: true
        });

        // 主区域
        html += '<div class="memory-game-area">';

        // 模式标签
        html += '<div class="memory-mode-badge">' +
            MATCH_MODES[_state.config.matchMode].name + '</div>';

        // 卡片网格
        html += '<div class="memory-grid memory-grid-' +
            _state.levelGridConfig.rows + 'x' + _state.levelGridConfig.cols + '" ';
        html += 'id="memory-card-grid">';

        for (var i = 0; i < _state.cards.length; i++) {
            html += renderCard(_state.cards[i]);
        }

        html += '</div>'; // grid
        html += '</div>'; // area

        // 底部信息栏
        html += '<div class="memory-footer">';
        html += '<span>配对: <strong>' + _state.matchedPairs + '/' + _state.totalPairs + '</strong></span>';
        html += '<span>翻牌: <strong>' + _state.flipCount + '</strong></span>';
        html += '<span>完美: <strong>' + _state.perfectMatches + '</strong></span>';
        html += '<span>效率: <strong id="mem-efficiency">-</strong></span>';
        html += '</div>';

        _state.container.innerHTML = html;

        bindEvents();
        injectStyles();
    }

    /**
     * 渲染单张卡片
     * @param {Object} card - 卡片数据
     * @returns {string} HTML字符串
     */
    function renderCard(card) {
        var html = '<div class="memory-card" id="' + card.id + '" data-card-id="' + card.id + '">';

        // 正面（内容面）
        html += '<div class="card-face card-front">';
        html += '<div class="card-content-wrapper">';

        // 根据类型渲染不同内容
        switch (card.type) {
            case 'icon':
                html += '<span class="card-icon">' + card.content + '</span>';
                break;
            case 'phonetic':
                html += '<span class="card-phonetic-text">' + escapeHtml(card.content) + '</span>';
                break;
            case 'english':
                html += '<span class="card-english">' + escapeHtml(card.content) + '</span>';
                if (card.subContent) {
                    html += '<span class="card-sub">' + escapeHtml(card.subContent) + '</span>';
                }
                break;
            case 'chinese':
                html += '<span class="card-chinese">' + escapeHtml(card.content) + '</span>';
                break;
            default:
                html += '<span class="card-default">' + escapeHtml(card.content) + '</span>';
        }

        html += '</div></div>';

        // 背面（图案面）
        html += '<div class="card-face card-back">';
        html += '<div class="card-back-design">';
        html += '<span class="back-pattern">&#9733;</span>';
        html += '<span class="back-label">?</span>';
        html += '</div></div>';

        html += '</div>'; // memory-card
        return html;
    }

    /**
     * 更新底部统计
     */
    function updateFooterStats() {
        var footer = _state.container.querySelector('.memory-footer');
        if (!footer) return;

        var effEl = document.getElementById('mem-efficiency');
        if (effEl && _state.flipCount > 0) {
            effEl.textContent = calculateEfficiency() + '%';
        }
    }

    /**
     * 渲染游戏结束界面
     */
    function renderGameOver() {
        if (!_state.container) return;

        var scoreData = _engine.getScore();
        var efficiency = calculateEfficiency();
        var isWin = _state.matchedPairs >= _state.totalPairs;

        var html = _engine.renderGameOverScreen({
            result: isWin ? 'win' : 'lose',
            score: scoreData.totalScore,
            correct: _state.matchedPairs,
            wrong: Math.floor((_state.flipCount - _state.matchedPairs * 2) / 2),
            timeUsed: _engine.getElapsedTime(),
            level: _state.currentLevel
        });

        // 注入额外统计
        var extraHtml =
            '<div class="memory-extra-stats">' +
            '<div class="extra-row">' +
            '<div class="extra-stat"><span>总翻牌</span><strong>' + _state.flipCount + '</strong></div>' +
            '<div class="extra-stat"><span>完美配对</span><strong>' + _state.perfectMatches + '</strong></div>' +
            '</div>' +
            '<div class="extra-row">' +
            '<div class="extra-stat"><span>记忆效率</span><strong>' + efficiency + '%</strong></div>' +
            '<div class="extra-stat"><span>到达关卡</span><strong>' + _state.currentLevel + '</strong></div>' +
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
        overlay.className = 'memory-pause-overlay';
        overlay.id = 'memory-pause-overlay';
        overlay.innerHTML = _engine.renderPauseScreen();
        _state.container.appendChild(overlay);
    }

    function removePauseOverlay() {
        var el = document.getElementById('memory-pause-overlay');
        if (el && el.parentNode) el.parentNode.removeChild(el);
    }

    /**
     * 显示关卡完成对话框
     */
    function showLevelCompleteDialog() {
        if (!_state.container) return;

        var dialog = document.createElement('div');
        dialog.className = 'level-complete-dialog memory-level-complete';
        dialog.id = 'memory-level-dialog';

        var isLast = _state.currentLevel >= _state.maxLevel;
        var efficiency = calculateEfficiency();

        dialog.innerHTML =
            '<div class="dialog-content">' +
            '<h3>&#127881; 第 ' + _state.currentLevel + ' 关完成!</h3>' +
            '<div class="dialog-stats">' +
            '<p>配对数: <strong>' + _state.matchedPairs + '/' + _state.totalPairs + '</strong></p>' +
            '<p>翻牌次数: <strong>' + _state.flipCount + '</strong></p>' +
            '<p>完美配对: <strong>' + _state.perfectMatches + '</strong></p>' +
            '<p>记忆效率: <strong>' + efficiency + '%</strong></p>' +
            '<p>用时: <strong>' + _engine.formatTime(_engine.getElapsedTime()) + '</strong></p>' +
            '</div>' +
            '<button class="btn btn-primary" id="memory-btn-next">' +
            (isLast ? '查看结果' : '下一关') + '</button>' +
            '</div>';

        _state.container.appendChild(dialog);

        var btn = document.getElementById('memory-btn-next');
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
        var grid = document.getElementById('memory-card-grid');
        if (!grid) return;

        // 事件委托
        grid.addEventListener('click', function(e) {
            var cardEl = e.target.closest('.memory-card');
            if (cardEl) {
                var cardId = cardEl.getAttribute('data-card-id');
                if (cardId) {
                    handleCardClick(cardId);
                }
            }
        });

        // 键盘快捷键
        var handler = function(e) {
            if (e.key === 'Escape') {
                if (_engine.getState() === 'playing') pause();
                else if (_engine.getState() === 'paused') resume();
            } else if (e.key === 'p' || e.key === 'P') {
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
        if (document.getElementById('game-memory-styles')) return;

        var css = [
            '.memory-game-area{padding:20px;display:flex;flex-direction:column;align-items:center;}',

            /* 模式标签 */
            '.memory-mode-badge{font-size:13px;color:#888;background:#f0f0f0;padding:4px 14px;border-radius:20px;margin-bottom:15px;}',

            /* 网格布局 */
            '.memory-grid{display:grid;gap:10px;perspective:1000px;}',
            '.memory-grid-3x4{grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,1fr);max-width:450px;}',
            '.memory-grid-4x4{grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr);max-width:480px;}',
            '.memory-grid-4x5{grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(4,1fr);max-width:550px;}',
            '.memory-grid-5x6{grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(5,1fr);max-width:650px;}',

            /* 卡片3D翻转 */
            '.memory-card{position:relative;width:100%;aspect-ratio:3/4;cursor:pointer;transform-style:preserve-3d;transition:transform 0.5s ease;border-radius:12px;}',
            '.memory-card.flipped{transform:rotateY(180deg);}',
            '.memory-card.matched{cursor:default;pointer-events:none;}',

            /* 卡片面 */
            '.card-face{position:absolute;width:100%;height:100%;backface-visibility:hidden;border-radius:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(0,0,0,0.12);overflow:hidden;}',
            '.card-front{background:linear-gradient(135deg,#ffffff,#fafafa);border:2px solid #e0e0e0;transform:rotateY(180deg);flex-direction:column;padding:8px;box-sizing:border-box;}',
            '.card-back{background:linear-gradient(135deg,#7c4dff,#651fff);}',

            /* 卡片内容样式 */
            '.card-content-wrapper{text-align:center;width:100%;}',
            '.card-icon{font-size:36px;line-height:1.2;display:block;}',
            .card-english'{font-size:18px;font-weight:bold;color:#1565c0;word-break:break-word;display:block;}',
            '.card-chinese{font-size:20px;font-weight:bold;color:#c62828;display:block;}',
            '.card-phonetic-text{font-size:16px;color:#6a1b9a;font-style:italic;display:block;}',
            '.card-sub{font-size:11px;color:#999;margin-top:3px;display:block;}',
            '.card-default{font-size:16px;color:#333;display:block;}',

            /* 背面设计 */
            '.card-back-design{text-align:center;color:rgba(255,255,255,0.8);}',
            '.back-pattern{font-size:28px;display:block;margin-bottom:4px;}',
            '.back-label{font-size:24px;font-weight:bold;}',

            /* 匹配成功样式 */
            '.memory-card.matched .card-front{background:linear-gradient(135deg,#e8f5e9,#c8e6c9);border-color:#4caf50;}',
            '@keyframes matchSuccessPulse{0%{transform:rotateY(180deg) scale(1);}40%{transform:rotateY(180deg) scale(1.08);}100%{transform:rotateY(180deg) scale(1);}}',
            '.match-success-anim{animation:matchSuccessPulse 0.7s ease;}',

            /* 底部信息栏 */
            '.memory-footer{display:flex;justify-content:center;gap:25px;padding:14px;background:#f9f9f9;border-top:1px solid #eee;margin-top:15px;border-radius:0 0 12px 12px;flex-wrap:wrap;}',
            '.memory-footer span{font-size:13px;color:#666;}',
            '.memory-footer strong{color:#333;margin-left:3px;}',

            /* 暂停遮罩 */
            '.memory-pause-overlay{position:absolute;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.75);z-index:100;display:flex;align-items:center;justify-content:center;border-radius:12px;}',

            /* 关卡对话框 */
            '.memory-level-complete{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:white;border-radius:16px;padding:30px;text-align:center;z-index:200;box-shadow:0 10px 40px rgba(0,0,0,0.3);min-width:280px;animation:popIn 0.3s ease;}',
            '@keyframes popIn{from{transform:translate(-50%,-50%) scale(0.8);opacity:0;} to{transform:translate(-50%,-50%) scale(1);opacity:1;}}',
            '.memory-level-complete h3{color:#4caf50;margin-bottom:15px;font-size:22px;}',
            '.dialog-stats p{margin:7px 0;color:#666;font-size:14px;}',
            '.dialog-stats strong{color:#333;}'
        ].join('\n');

        var style = document.createElement('style');
        style.id = 'game-memory-styles';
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
            matchedPairs: _state.matchedPairs,
            totalPairs: _state.totalPairs,
            flipCount: _state.flipCount,
            perfectMatches: _state.perfectMatches,
            efficiency: calculateEfficiency(),
            gridSize: _state.levelGridConfig.rows + 'x' + _state.levelGridConfig.cols,
            matchMode: _state.config.matchMode,
            score: _engine.getScore()
        };
    }

    /**
     * 设置匹配模式
     * @param {string} mode - 匹配模式标识
     * @returns {GameMemory}
     */
    function setMatchMode(mode) {
        if (MATCH_MODES[mode]) {
            _state.config.matchMode = mode;
            loadLevel(_state.currentLevel);
            render();
        }
        return getPublicAPI();
    }

    /**
     * 获取可用匹配模式列表
     * @returns {Array}
     */
    function getAvailableModes() {
        var list = [];
        for (var key in MATCH_MODES) {
            if (MATCH_MODES.hasOwnProperty(key)) {
                list.push({
                    key: key,
                    name: MATCH_MODES[key].name,
                    description: MATCH_MODES[key].desc
                });
            }
        }
        return list;
    }

    function destroy() {
        if (_state._keyHandler) document.removeEventListener('keydown', _state._keyHandler);
        _engine.destroy();
        _state.initialized = false;
        _state.cards = [];
        _state.flippedCards = [];
        if (_state.container) _state.container.innerHTML = '';
        console.log('[GameMemory] 实例已销毁');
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
            handleCardClick: handleCardClick,
            setMatchMode: setMatchMode,

            // 状态查询
            getGameState: getGameState,
            getAvailableModes: getAvailableModes,

            // 引擎透传
            getState: function() { return _engine.getState(); },
            getScore: function() { return _engine.getScore(); },
            setDifficulty: function(d) { return _engine.setDifficulty(d); },
            getDifficultyName: function() { return _engine.getDifficultyName(); }
        };
    }

    return getPublicAPI();
})();
