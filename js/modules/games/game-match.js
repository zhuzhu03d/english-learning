/**
 * 单词配对游戏模块
 *
 * 玩家通过翻牌匹配英文单词与对应的中文翻译，训练词汇记忆能力。
 * 支持多种网格尺寸、计时挑战模式、关卡递进系统。
 *
 * 功能特性：
 * - 卡片网格布局（4x4, 6x6 可选）
 * - 翻牌匹配机制（英文 <-> 中文）
 * - CSS 3D 翻转动画
 * - 配对成功/失败反馈
 * - 连击系统
 * - 计时挑战模式
 * - 关卡递进（难度递增）
 *
 * @module GameMatch
 * @author English Learning Platform
 * @version 1.0.0
 * @requires game-engine.js (GameEngine)
 */
var GameMatch = (function() {
    'use strict';

    /* ==================== 继承 GameEngine ==================== */

    /** 引用游戏引擎的方法和状态 */
    var _engine = null;

    /**
     * 初始化引擎引用并继承能力
     * @param {Object} options - 初始化选项
     * @returns {GameMatch} 游戏实例
     */
    function initEngine(options) {
        // 创建引擎实例的代理，将GameEngine的能力注入到本模块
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
            canOperate: typeof GameEngine !== 'undefined' ? GameEngine.canOperate : function() { return false; },

            getRemainingTime: typeof GameEngine !== 'undefined' ? GameEngine.getRemainingTime : function() { return 60; },
            formatTime: typeof GameEngine !== 'undefined' ? GameEngine.formatTime : function(s) { return s + 's'; },
            setDuration: typeof GameEngine !== 'undefined' ? GameEngine.setDuration : noop,

            addScore: typeof GameEngine !== 'undefined' ? GameEngine.addScore : function() { return 10; },
            addError: typeof GameEngine !== 'undefined' ? GameEngine.addError : noop,
            getScore: typeof GameEngine !== 'undefined' ? GameEngine.getScore : function() { return {totalScore: 0}; },
            getCombo: typeof GameEngine !== 'undefined' ? GameEngine.getCombo : function() { return 0; },

            setDifficulty: typeof GameEngine !== 'undefined' ? GameEngine.setDifficulty : noop,
            getDifficulty: typeof GameEngine !== 'undefined' ? GameEngine.getDifficulty : function() { return 'normal'; },
            getDifficultyName: typeof GameEngine !== 'undefined' ? GameEngine.getDifficultyName : function() { return '普通'; },
            getCurrentDifficultyConfig: typeof GameEngine !== 'undefined' ? GameEngine.getCurrentDifficultyConfig : function() { return {}; },

            setLevel: typeof GameEngine !== 'undefined' ? GameEngine.setLevel : noop,
            completeLevel: typeof GameEngine !== 'undefined' ? GameEngine.completeLevel : noop,
            getLevelInfo: typeof GameEngine !== 'undefined' ? GameEngine.getLevelInfo : function() { return {current: 1}; },

            playSound: typeof GameEngine !== 'undefined' ? GameEngine.playSound : noop,
            queueAnimation: typeof GameEngine !== 'undefined' ? GameEngine.queueAnimation : noop,
            showFloatingText: typeof GameEngine !== 'undefined' ? GameEngine.showFloatingText : noop,

            renderGamePanel: typeof GameEngine !== 'undefined' ? GameEngine.renderGamePanel : function() { return ''; },
            renderGameOverScreen: typeof GameEngine !== 'undefined' ? GameEngine.renderGameOverScreen : function() { return ''; },
            updateUI: typeof GameEngine !== 'undefined' ? GameEngine.updateUI : noop,

            saveToLeaderboard: typeof GameEngine !== 'undefined' ? GameEngine.saveToLeaderboard : function() { return true; },
            shuffle: typeof GameEngine !== 'undefined' ? GameEngine.shuffle : defaultShuffle,
            generateId: typeof GameEngine !== 'undefined' ? GameEngine.generateId : function() { return 'id_' + Math.random(); }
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
     * 内置示例词汇库
     * 按难度分级，包含英文、中文、音标
     */
    var SAMPLE_WORDS = [
        // Level 1 - 基础词汇
        { en: 'apple', zh: '苹果', phonetic: '/\'æpl/' },
        { en: 'book', zh: '书本', phonetic: '/bʊk/' },
        { en: 'cat', zh: '猫', phonetic: '/kæt/' },
        { en: 'dog', zh: '狗', phonetic: '/dɔːg/' },
        { en: 'egg', zh: '鸡蛋', phonetic: '/eg/' },
        { en: 'fish', zh: '鱼', phonetic: '/fɪʃ/' },
        { en: 'girl', zh: '女孩', phonetic: '/gɜːl/' },
        { en: 'hand', zh: '手', phonetic: '/hænd/' },
        { en: 'ice', zh: '冰', phonetic: '/aɪs/' },
        { en: 'jump', zh: '跳跃', phonetic: '/dʒʌmp/' },
        { en: 'king', zh: '国王', phonetic: '/kɪŋ/' },
        { en: 'lion', zh: '狮子', phonetic: '/\'laɪən/' },
        { en: 'moon', zh: '月亮', phonetic: '/muːn/' },
        { en: 'night', zh: '夜晚', phonetic: '/naɪt/' },
        { en: 'orange', zh: '橙子', phonetic: '/\'ɒrɪndʒ/' },
        { en: 'pen', zh: '钢笔', phonetic: '/pen/' },
        { en: 'queen', zh: '女王', phonetic: '/kwiːn/' },
        { en: 'rain', zh: '雨', phonetic: '/reɪn/' },
        { en: 'sun', zh: '太阳', phonetic: '/sʌn/' },
        { en: 'tree', zh: '树', phonetic: '/triː/' },
        { en: 'umbrella', zh: '雨伞', phonetic: '/ʌm\'brelə/' },
        { en: 'van', zh: '面包车', phonetic: '/væn/' },
        { en: 'water', zh: '水', phonetic: '/\'wɔːtər/' },
        { en: 'box', zh: '盒子', phonetic: '/bɒks/' },
        { en: 'yellow', zh: '黄色', phonetic: /'jeləʊ/ },
        { en: 'zoo', zh: '动物园', phonetic: '/zuː/' },
        // Level 2 - 进阶词汇
        { en: 'beautiful', zh: '美丽的', phonetic: '/\'bjuːtɪfl/' },
        { en: 'computer', zh: '电脑', phonetic: '/kəm\'pjuːtər/' },
        { en: 'different', zh: '不同的', phonetic: /'dɪfrənt/ },
        { en: 'education', zh: '教育', phonetic: /ˌedʒu\'keɪʃn/ },
        { en: 'family', zh: '家庭', phonetic: /'fæməli/ },
        { en: 'government', zh: '政府', phonetic: /'gʌvənmənt/ },
        { en: 'hospital', zh: '医院', phonetic: /'hɒspɪtl/ },
        { en: 'important', zh: '重要的', phonetic: /ɪm\'pɔːtnt/ },
        { en: 'journey', zh: '旅程', phonetic: /'dʒɜːni/ },
        { en: 'knowledge', zh: '知识', phonetic: /'nɒlɪdʒ/ },
        { en: 'language', zh: '语言', phonetic: /'læŋgwɪdʒ/ },
        { en: 'mountain', zh: '山', phonetic: /'maʊntən/ },
        { en: 'national', zh: '国家的', phonetic: /'næʃnəl/ },
        { en: 'opportunity', zh: '机会', phonetic: /ˌɒpə\'tjuːnəti/ },
        { en: 'practice', zh: '练习', phonetic: /'præktɪs/ },
        { en: 'question', zh: '问题', phonetic: /'kwestʃən/ },
        { en: 'remember', zh: '记住', phonetic: /rɪ\'membər/ },
        { en: 'science', zh: '科学', phonetic: /'saɪəns/ },
        { en: 'together', zh: '一起', phonetic: /tə\'geðər/ },
        { en: 'understand', zh: '理解', phonetic: /ˌʌndə\'stænd/ },
        // Level 3 - 高级词汇
        { en: 'accomplish', zh: '完成', phonetic: /ə\'kʌmplɪʃ/ },
        { en: 'beneficial', zh: '有益的', phonetic: /ˌbenɪ\'fɪʃl/ },
        { en: 'consequence', zh: '后果', phonetic: /'kɒnsɪkwəns/ },
        { en: 'demonstrate', zh: '证明', phonetic: /'demənstreɪt/ },
        { en: 'environment', zh: '环境', phonetic: /ɪn\'vaɪrənmənt/ },
        { en: 'fascinating', zh: '迷人的', phonetic: /'fæsɪneɪtɪŋ/ },
        { en: 'genuine', zh: '真实的', phonetic: /'dʒenjuɪn/ },
        { en: 'hesitate', zh: '犹豫', phonetic: /'hezɪteɪt/ }
    ];

    /* ==================== 游戏配置常量 ==================== */

    /** 网格配置 */
    var GRID_CONFIG = {
        '4x4': { rows: 4, cols: 4, pairCount: 8, name: '简单模式' },
        '4x5': { rows: 4, cols: 5, pairCount: 10, name: '普通模式' },
        '6x6': { rows: 6, cols: 6, pairCount: 18, name: '困难模式' }
    };

    /** 默认游戏配置 */
    var DEFAULT_CONFIG = {
        gridSize: '4x4',
        timeLimit: 90,
        flipDelay: 800,          // 翻牌后自动翻回延迟(ms)
        matchScore: 15,          // 配对成功基础分
        comboBonus: 5,           // 连击额外加分
        showPhonetic: false,     // 是否显示音标
        allowRetry: true         // 允许重试
    };

    /* ==================== 内部状态 ==================== */

    /** 游戏内部状态 */
    var _state = {
        initialized: false,
        gridConfig: null,            // 当前网格配置
        cards: [],                   // 所有卡片数据
        flippedCards: [],            // 当前已翻开但未匹配的卡片
        matchedPairs: 0,             // 已配对数
        totalPairs: 0,               // 总配对数
        flipCount: 0,                // 总翻牌次数
        isProcessing: false,         // 是否正在处理中（防止连点）
        currentLevel: 1,             // 当前关卡
        maxLevel: 5,                 // 最大关卡
        levelWords: [],              // 当前关卡使用的词汇
        config: {},                  // 合并后的配置
        container: null              // DOM容器
    };

    /* ==================== 初始化方法 ==================== */

    /**
     * 初始化单词配对游戏
     * @param {Object} options - 初始化选项
     * @param {HTMLElement|string} options.container - 游戏容器
     * @param {string} [options.gridSize='4x4'] - 网格大小 ('4x4', '4x5', '6x6')
     * @param {number} [options.timeLimit=90] - 时间限制（秒）
     * @param {string} [options.difficulty='normal'] - 难度等级
     * @param {Array} [options.words] - 自定义词汇列表
     * @param {boolean} [options.showPhonetic=false] - 显示音标
     * @returns {GameMatch} 游戏实例
     */
    function init(options) {
        options = options || {};

        // 合并默认配置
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
            console.error('[GameMatch] 未找到有效的游戏容器');
            return getPublicAPI();
        }

        // 设置网格配置
        var gridSize = _state.config.gridSize;
        if (GRID_CONFIG[gridSize]) {
            _state.gridConfig = GRID_CONFIG[gridSize];
        } else {
            _state.gridConfig = GRID_CONFIG['4x4'];
        }

        // 初始化继承的引擎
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

        // 预加载音效
        if (_engine.preloadSounds) {
            _engine.preloadSounds();
        }

        // 加载第一关
        loadLevel(1);

        // 渲染初始界面
        render();

        console.log('[GameMatch] 初始化完成，网格:', gridSize, ', 词汇对:', _state.gridConfig.pairCount);
        return getPublicAPI();
    }

    /* ==================== 关卡系统 ==================== */

    /**
     * 加载指定关卡
     * @param {number} levelNum - 关卡号
     */
    function loadLevel(levelNum) {
        _state.currentLevel = levelNum;
        _state.matchedPairs = 0;
        _state.flippedCards = [];
        _state.flipCount = 0;
        _state.isProcessing = false;

        // 根据关卡选择词汇
        var pairCount = _state.gridConfig.pairCount;
        var words = selectWordsForLevel(levelNum, pairCount);

        _state.levelWords = words;
        _state.totalPairs = pairCount;

        // 生成卡片数据
        generateCards(words);

        // 更新引擎关卡信息
        if (_engine.setLevel) {
            _engine.setLevel(levelNum, '第' + levelNum + '关');
        }
    }

    /**
     * 为指定关卡选择词汇
     * @param {number} level - 关卡号
     * @param {number} count - 需要的词汇对数量
     * @returns {Array} 选中的词汇数组
     */
    function selectWordsForLevel(level, count) {
        var allWords = _state.config.words && _state.config.words.length > 0 ?
            _state.config.words : SAMPLE_WORDS;

        // 根据关卡调整词汇池：低关卡用简单词，高关卡用复杂词
        var poolStart = 0;
        var poolEnd = allWords.length;

        if (level <= 2) {
            poolEnd = Math.min(26, allWords.length); // 只用前26个基础词
        } else if (level <= 4) {
            poolStart = 0;
            poolEnd = Math.min(46, allWords.length); // 用基础+进阶
        } else {
            poolStart = Math.max(0, allWords.length - 20); // 高关卡偏向高级词
            poolEnd = allWords.length;
        }

        var pool = allWords.slice(poolStart, poolEnd);

        // 如果池子不够大，使用全部词汇
        if (pool.length < count) {
            pool = allWords;
        }

        // 随机选取指定数量的词汇
        var selected = [];
        var indices = [];

        while (selected.length < count && indices.length < pool.length) {
            var idx = Math.floor(Math.random() * pool.length);
            if (indices.indexOf(idx) === -1) {
                indices.push(idx);
                selected.push(pool[idx]);
            }
        }

        return selected;
    }

    /**
     * 根据词汇生成卡片数据
     * @param {Array} words - 词汇数组
     */
    function generateCards(words) {
        _state.cards = [];

        for (var i = 0; i < words.length; i++) {
            var word = words[i];
            var pairId = 'pair_' + i;

            // 英文卡片
            _state.cards.push({
                id: 'card_en_' + i,
                pairId: pairId,
                type: 'english',
                content: word.en,
                subContent: _state.config.showPhonetic ? word.phonetic : '',
                isFlipped: false,
                isMatched: false
            });

            // 中文卡片
            _state.cards.push({
                id: 'card_zh_' + i,
                pairId: pairId,
                type: 'chinese',
                content: word.zh,
                subContent: '',
                isFlipped: false,
                isMatched: false
            });
        }

        // 打乱卡片顺序
        _state.cards = _engine.shuffle(_state.cards);
    }

    /* ==================== 游戏控制方法 ==================== */

    /**
     * 开始游戏
     * @returns {GameMatch}
     */
    function start() {
        if (!_state.initialized) {
            console.warn('[GameMatch] 请先调用init()初始化游戏');
            return getPublicAPI();
        }

        _engine.start();
        render();
        return getPublicAPI();
    }

    /**
     * 暂停游戏
     * @returns {GameMatch}
     */
    function pause() {
        _engine.pause();
        renderPauseOverlay();
        return getPublicAPI();
    }

    /**
     * 恢复游戏
     * @returns {GameMatch}
     */
    function resume() {
        _engine.resume();
        removePauseOverlay();
        return getPublicAPI();
    }

    /**
     * 结束游戏
     * @returns {GameMatch}
     */
    function end() {
        _engine.end({ success: _state.matchedPairs >= _state.totalPairs });

        // 保存到排行榜
        _engine.saveToLeaderboard('match', {
            score: _engine.getScore().totalScore,
            combo: _engine.getCombo(),
            flips: _state.flipCount,
            pairs: _state.matchedPairs + '/' + _state.totalPairs,
            level: _state.currentLevel
        });

        renderGameOver();
        return getPublicAPI();
    }

    /**
     * 重新开始当前关卡
     * @returns {GameMatch}
     */
    function restart() {
        loadLevel(_state.currentLevel);
        _engine.restart();
        render();
        return getPublicAPI();
    }

    /**
     * 进入下一关
     * @returns {GameMatch}
     */
    function nextLevel() {
        if (_state.currentLevel >= _state.maxLevel) {
            // 已通关所有关卡
            end();
            return getPublicAPI();
        }

        _engine.completeLevel();
        loadLevel(_state.currentLevel + 1);
        render();

        // 自动开始下一关
        setTimeout(function() {
            _engine.start();
        }, 1000);

        return getPublicAPI();
    }

    /* ==================== 核心玩法逻辑 ==================== */

    /**
     * 处理卡片点击事件
     * @param {string} cardId - 被点击的卡片ID
     */
    function handleCardClick(cardId) {
        // 检查是否可以操作
        if (!_engine.canOperate()) return;
        if (_state.isProcessing) return;

        // 查找卡片
        var card = findCardById(cardId);
        if (!card) return;

        // 已翻开或已匹配的卡片不再响应
        if (card.isFlipped || card.isMatched) return;

        // 最多同时翻开两张牌
        if (_state.flippedCards.length >= 2) return;

        // 执行翻牌
        flipCard(card);
        _state.flipCount++;

        // 将卡片加入已翻开列表
        _state.flippedCards.push(card);

        // 检查是否翻开了两张牌
        if (_state.flippedCards.length === 2) {
            _state.isProcessing = true;
            setTimeout(function() {
                checkMatch();
            }, _state.config.flipDelay);
        }
    }

    /**
     * 翻转卡片
     * @param {Object} card - 卡片对象
     */
    function flipCard(card) {
        card.isFlipped = !card.isFlipped;

        // 更新DOM
        var el = document.getElementById(card.id);
        if (el) {
            if (card.isFlipped) {
                el.classList.add('flipped');
            } else {
                el.classList.remove('flipped');
            }
        }

        // 播放翻牌音效
        _engine.playSound('click');
    }

    /**
     * 检查两张翻开的卡片是否匹配
     */
    function checkMatch() {
        var card1 = _state.flippedCards[0];
        var card2 = _state.flippedCards[1];

        if (card1.pairId === card2.pairId) {
            // 匹配成功!
            handleMatchSuccess(card1, card2);
        } else {
            // 匹配失败
            handleMatchFailure(card1, card2);
        }

        // 清空已翻开列表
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

        // 更新DOM样式
        markCardAsMatched(card1.id);
        markCardAsMatched(card2.id);

        // 增加已配对计数
        _state.matchedPairs++;

        // 计算得分（考虑翻牌效率）
        var efficiencyBonus = Math.max(0, 5 - Math.floor(_state.flipCount / (_state.matchedPairs * 2)));
        var score = _state.config.matchScore + efficiencyBonus;
        _engine.addScore(score);

        // 更新进度
        var progress = (_state.matchedPairs / _state.totalPairs) * 100;
        if (_engine.setLevelProgress) {
            _engine.setLevelProgress(progress);
        }

        // 特效
        _engine.queueAnimation('success');

        // 检查是否完成当前关卡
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
        // 翻回两张卡片
        setTimeout(function() {
            card1.isFlipped = false;
            card2.isFlipped = false;

            var el1 = document.getElementById(card1.id);
            var el2 = document.getElementById(card2.id);
            if (el1) el1.classList.remove('flipped');
            if (el2) el2.classList.remove('flipped');
        }, 300);

        // 记录错误
        _engine.addError();

        // 错误特效
        _engine.queueAnimation('failure');
    }

    /**
     * 处理关卡完成
     */
    function handleLevelComplete() {
        _engine.playSound('complete');

        // 显示过关提示
        showLevelCompleteDialog();

        // 更新进度到100%
        if (_engine.setLevelProgress) {
            _engine.setLevelProgress(100);
        }
    }

    /**
     * 标记卡片为已匹配状态
     * @param {string} cardId - 卡片ID
     */
    function markCardAsMatched(cardId) {
        var el = document.getElementById(cardId);
        if (el) {
            el.classList.add('matched');
        }
    }

    /**
     * 根据ID查找卡片
     * @param {string} cardId - 卡片ID
     * @returns {Object|null} 卡片对象
     */
    function findCardById(cardId) {
        for (var i = 0; i < _state.cards.length; i++) {
            if (_state.cards[i].id === cardId) {
                return _state.cards[i];
            }
        }
        return null;
    }

    /* ==================== 回调函数 ==================== */

    /**
     * 计时器回调
     * @param {Object} data - 计时器数据
     */
    function onTimerTick(data) {
        updateTimerDisplay(data);
    }

    /**
     * 分数变化回调
     * @param {Object} data - 分数数据
     */
    function onScoreChange(data) {
        updateScoreDisplay(data);
    }

    /**
     * 游戏结束回调
     * @param {Object} result - 结果数据
     */
    function onGameOver(result) {
        renderGameOver();
    }

    /* ==================== UI渲染方法 ==================== */

    /**
     * 渲染完整游戏界面
     */
    function render() {
        if (!_state.container) return;

        var html = '';

        // 游戏面板（得分、计时器等）
        html += _engine.renderGamePanel({
            showTimer: true,
            showScore: true,
            showCombo: true,
            showLevel: true,
            showDifficulty: true,
            showProgress: true
        });

        // 游戏主区域
        html += '<div class="match-game-area">';
        html += '<div class="match-grid match-grid-' +
            _state.gridConfig.rows + 'x' + _state.gridConfig.cols + '" ';
        html += 'id="match-card-grid">';

        // 渲染所有卡片
        for (var i = 0; i < _state.cards.length; i++) {
            html += renderCard(_state.cards[i], i);
        }

        html += '</div>'; // match-grid
        html += '</div>'; // match-game-area

        // 底部信息栏
        html += '<div class="match-game-footer">';
        html += '<span class="match-info">配对: <strong>' +
            _state.matchedPairs + '/' + _state.totalPairs + '</strong></span>';
        html += '<span class="match-info">翻牌: <strong>' +
            _state.flipCount + '</strong></span>';
        html += '<span class="match-info">关卡: <strong>' +
            _state.currentLevel + '/' + _state.maxLevel + '</strong></span>';
        html += '</div>';

        _state.container.innerHTML = html;

        // 绑定事件
        bindEvents();

        // 注入样式
        injectStyles();
    }

    /**
     * 渲染单张卡片
     * @param {Object} card - 卡片数据
     * @param {number} index - 卡片索引
     * @returns {string} HTML字符串
     */
    function renderCard(card, index) {
        var html = '<div class="match-card" id="' + card.id + '" data-card-id="' + card.id + '">';

        // 卡片正面（显示内容）
        html += '<div class="card-face card-front">';
        html += '<div class="card-content-wrapper">';
        html += '<span class="card-main-text">' + escapeHtml(card.content) + '</span>';
        if (card.subContent) {
            html += '<span class="card-sub-text">' + escapeHtml(card.subContent) + '</span>';
        }
        html += '</div>';
        html += '</div>';

        // 卡片背面（图案面）
        html += '<div class="card-face card-back">';
        html += '<div class="card-back-pattern">';
        html += '<span class="back-icon">&#9733;</span>';
        html += '<span class="back-text">?</span>';
        html += '</div>';
        html += '</div>';

        html += '</div>'; // match-card

        return html;
    }

    /**
     * 渲染游戏结束界面
     */
    function renderGameOver() {
        if (!_state.container) return;

        var scoreData = _engine.getScore();
        var isWin = _state.matchedPairs >= _state.totalPairs;

        var html = _engine.renderGameOverScreen({
            result: isWin ? 'win' : 'lose',
            score: scoreData.totalScore,
            correct: _state.matchedPairs,
            wrong: Math.floor((_state.flipCount - _state.matchedPairs * 2) / 2),
            timeUsed: _engine.getElapsedTime(),
            level: _state.currentLevel
        });

        // 添加额外统计
        html = html.replace(
            '</div>\s*<div class="game-over-actions">',
            '<div class="match-extra-stats">' +
            '<div class="extra-stat"><span>总翻牌次数</span><strong>' + _state.flipCount + '</strong></div>' +
            '<div class="extra-stat"><span>完成配对</span><strong>' + _state.matchedPairs + '/' + _state.totalPairs + '</strong></div>' +
            '<div class="extra-stat"><span>到达关卡</span><strong>' + _state.currentLevel + '</strong></div>' +
            '</div></div><div class="game-over-actions">'
        );

        _state.container.innerHTML = html;
    }

    /**
     * 渲染暂停覆盖层
     */
    function renderPauseOverlay() {
        if (!_state.container) return;

        var overlay = document.createElement('div');
        overlay.className = 'match-pause-overlay';
        overlay.id = 'match-pause-overlay';
        overlay.innerHTML = _engine.renderPauseScreen();
        _state.container.appendChild(overlay);
    }

    /**
     * 移除暂停覆盖层
     */
    function removePauseOverlay() {
        var overlay = document.getElementById('match-pause-overlay');
        if (overlay && overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
        }
    }

    /**
     * 显示关卡完成对话框
     */
    function showLevelCompleteDialog() {
        if (!_state.container) return;

        var dialog = document.createElement('div');
        dialog.className = 'level-complete-dialog';
        dialog.id = 'level-complete-dialog';

        var isLastLevel = _state.currentLevel >= _state.maxLevel;
        var btnText = isLastLevel ? '查看结果' : '下一关';

        dialog.innerHTML =
            '<div class="dialog-content">' +
            '<h3>&#127881; 第 ' + _state.currentLevel + ' 关完成!</h3>' +
            '<div class="dialog-stats">' +
            '<p>配对数: <strong>' + _state.matchedPairs + '/' + _state.totalPairs + '</strong></p>' +
            '<p>翻牌次数: <strong>' + _state.flipCount + '</strong></p>' +
            '<p>用时: <strong>' + _engine.formatTime(_engine.getElapsedTime()) + '</strong></p>' +
            '</div>' +
            '<button class="btn btn-primary" id="btn-next-level">' + btnText + '</button>' +
            '</div>';

        _state.container.appendChild(dialog);

        // 绑定按钮事件
        var btn = document.getElementById('btn-next-level');
        if (btn) {
            btn.addEventListener('click', function() {
                if (dialog.parentNode) {
                    dialog.parentNode.removeChild(dialog);
                }
                nextLevel();
            });
        }
    }

    /**
     * 更新计时器显示
     * @param {Object} data - 计时器数据
     */
    function updateTimerDisplay(data) {
        var timerEl = document.getElementById('game-timer-value');
        if (timerEl) {
            timerEl.textContent = _engine.formatTime(data.remaining || data.elapsed || 0);
        }
    }

    /**
     * 更新分数显示
     * @param {Object} data - 分数数据
     */
    function updateScoreDisplay(data) {
        var scoreEl = document.getElementById('game-score-value');
        if (scoreEl) {
            scoreEl.textContent = data.totalScore || 0;
        }

        // 更新底部配对信息
        var footer = _state.container.querySelector('.match-game-footer');
        if (footer) {
            var pairInfo = footer.querySelector('.match-info strong');
            if (pairInfo) {
                pairInfo.textContent = _state.matchedPairs + '/' + _state.totalPairs;
            }
        }
    }

    /* ==================== 事件绑定 ==================== */

    /**
     * 绑定DOM事件
     */
    function bindEvents() {
        var grid = document.getElementById('match-card-grid');
        if (!grid) return;

        // 使用事件委托绑定卡片点击
        grid.addEventListener('click', function(e) {
            var cardEl = e.target.closest('.match-card');
            if (cardEl) {
                var cardId = cardEl.getAttribute('data-card-id');
                if (cardId) {
                    handleCardClick(cardId);
                }
            }
        });

        // 键盘快捷键
        document.addEventListener('keydown', handleKeyDown);
    }

    /**
     * 键盘事件处理
     * @param {KeyboardEvent} e - 键盘事件
     */
    function handleKeyDown(e) {
        switch (e.key) {
            case 'Escape':
                if (_engine.getState() === 'playing') {
                    pause();
                } else if (_engine.getState() === 'paused') {
                    resume();
                }
                break;
            case 'p':
            case 'P':
                if (_engine.getState() === 'playing') {
                    pause();
                } else if (_engine.getState() === 'paused') {
                    resume();
                }
                break;
        }
    }

    /* ==================== 样式注入 ==================== */

    /**
     * 注入游戏专用CSS样式
     */
    function injectStyles() {
        if (document.getElementById('game-match-styles')) return;

        var css = [
            '.match-game-area { padding: 20px; display: flex; justify-content: center; align-items: center; min-height: 400px; }',
            '.match-grid { display: grid; gap: 10px; perspective: 1000px; }',
            '.match-grid-4x4 { grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(4, 1fr); max-width: 500px; }',
            '.match-grid-4x5 { grid-template-columns: repeat(5, 1fr); grid-template-rows: repeat(4, 1fr); max-width: 600px; }',
            '.match-grid-6x6 { grid-template-columns: repeat(6, 1fr); grid-template-rows: repeat(6, 1fr); max-width: 650px; }',

            /* 卡片3D翻转效果 */
            '.match-card { position: relative; width: 100%; aspect-ratio: 3/4; cursor: pointer; transform-style: preserve-3d; transition: transform 0.5s ease; }',
            '.match-card.flipped { transform: rotateY(180deg); }',
            '.match-card.matched { cursor: default; pointer-events: none; }',
            '.match-card.matched .card-front { background: linear-gradient(135deg, #4caf50, #8bc34a); }',

            /* 卡片面 */
            '.card-face { position: absolute; width: 100%; height: 100%; backface-visibility: hidden; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 8px rgba(0,0,0,0.15); }',
            '.card-front { background: linear-gradient(135deg, #ffffff, #f5f5f5); border: 2px solid #e0e0e0; transform: rotateY(180deg); flex-direction: column; padding: 8px; box-sizing: border-box; }',
            '.card-back { background: linear-gradient(135deg, #2196f3, #1976d2); }',

            /* 卡片内容 */
            '.card-content-wrapper { text-align: center; }',
            '.card-main-text { font-size: 16px; font-weight: bold; color: #333; word-break: break-word; }',
            '.card-sub-text { font-size: 12px; color: #888; margin-top: 4px; display: block; }',
            '.card-back-pattern { text-align: center; color: rgba(255,255,255,0.7); }',
            '.back-icon { font-size: 28px; display: block; margin-bottom: 5px; }',
            '.back-text { font-size: 24px; font-weight: bold; }',

            /* 匹配成功动画 */
            '@keyframes matchPulse { 0% { transform: rotateY(180deg) scale(1); } 50% { transform: rotateY(180deg) scale(1.08); } 100% { transform: rotateY(180deg) scale(1); } }',
            '.match-card.matched { animation: matchPulse 0.5s ease; }',

            /* 底部信息栏 */
            '.match-game-footer { display: flex; justify-content: center; gap: 30px; padding: 15px; background: #f9f9f9; border-top: 1px solid #eee; }',
            '.match-info { font-size: 14px; color: #666; }',
            '.match-info strong { color: #333; margin-left: 4px; }',

            /* 暂停遮罩 */
            '.match-pause-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.7); z-index: 100; display: flex; align-items: center; justify-content: center; border-radius: 12px; }',

            /* 关卡完成对话框 */
            '.level-complete-dialog { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: white; border-radius: 16px; padding: 30px; text-align: center; z-index: 200; box-shadow: 0 10px 40px rgba(0,0,0,0.3); min-width: 280px; animation: popIn 0.3s ease; }',
            '@keyframes popIn { from { transform: translate(-50%, -50%) scale(0.8); opacity: 0; } to { transform: translate(-50%, -50%) scale(1); opacity: 1; } }',
            '.level-complete-dialog h3 { color: #4caf50; margin-bottom: 15px; font-size: 22px; }',
            '.dialog-stats p { margin: 8px 0; color: #666; font-size: 14px; }',
            '.dialog-stats strong { color: #333; }',
            '.btn-primary { background: #2196f3; color: white; border: none; padding: 10px 30px; border-radius: 8px; font-size: 16px; cursor: pointer; margin-top: 15px; transition: background 0.2s; }',
            '.btn-primary:hover { background: #1976d2; }'
        ].join('\n');

        var style = document.createElement('style');
        style.id = 'game-match-styles';
        style.textContent = css;
        document.head.appendChild(style);
    }

    /* ==================== 工具方法 ==================== */

    /**
     * HTML转义，防止XSS
     * @param {string} str - 待转义字符串
     * @returns {string} 转义后的字符串
     */
    function escapeHtml(str) {
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    /**
     * 获取游戏状态（供外部查询）
     * @returns {Object} 完整游戏状态
     */
    function getGameState() {
        return {
            level: _state.currentLevel,
            matchedPairs: _state.matchedPairs,
            totalPairs: _state.totalPairs,
            flipCount: _state.flipCount,
            engineState: _engine.getState(),
            score: _engine.getScore()
        };
    }

    /**
     * 设置网格大小
     * @param {string} size - 网格大小标识 ('4x4', '4x5', '6x6')
     * @returns {GameMatch}
     */
    function setGridSize(size) {
        if (GRID_CONFIG[size]) {
            _state.config.gridSize = size;
            _state.gridConfig = GRID_CONFIG[size];
            loadLevel(_state.currentLevel);
            render();
        }
        return getPublicAPI();
    }

    /**
     * 使用自定义词汇
     * @param {Array} words - 词汇数组 [{en:'...',zh:'...'}]
     * @returns {GameMatch}
     */
    function setCustomWords(words) {
        if (words && Array.isArray(words)) {
            _state.config.words = words;
            loadLevel(_state.currentLevel);
            render();
        }
        return getPublicAPI();
    }

    /**
     * 销毁游戏实例
     */
    function destroy() {
        document.removeEventListener('keydown', handleKeyDown);
        _engine.destroy();
        _state.initialized = false;
        _state.cards = [];
        _state.flippedCards = [];
        if (_state.container) {
            _state.container.innerHTML = '';
        }
        console.log('[GameMatch] 游戏实例已销毁');
    }

    /* ==================== 公共 API ==================== */

    function getPublicAPI() {
        return {
            // 生命周期
            init: init,
            start: start,
            pause: pause,
            resume: resume,
            end: end,
            restart: restart,
            destroy: destroy,

            // 游戏操作
            nextLevel: nextLevel,
            setGridSize: setGridSize,
            setCustomWords: setCustomWords,

            // 状态查询
            getGameState: getGameState,

            // 引擎接口透传
            getState: function() { return _engine.getState(); },
            getScore: function() { return _engine.getScore(); },
            getRemainingTime: function() { return _engine.getRemainingTime(); },
            setDifficulty: function(d) { return _engine.setDifficulty(d); },
            getDifficultyName: function() { return _engine.getDifficultyName(); }
        };
    }

    return getPublicAPI();
})();
