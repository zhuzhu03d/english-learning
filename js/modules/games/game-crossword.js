/**
 * 填字游戏模块
 *
 * 经典的填字游戏（Crossword Puzzle），玩家根据横向和纵向的线索提示，
 * 在交叉网格中填入正确的英文单词。
 *
 * 功能特性：
 * - 交叉网格生成算法（自动布局单词使它们交叉）
 * - 横向/纵向线索显示
 * - 单元格选中高亮（当前词、关联交叉词）
 * - 键盘导航（方向键移动、Tab切换方向、Backspace删除）
 * - 输入验证（逐格验证、整行/列完成检测）
 * - 完成度检测与自动检查
 * - 多种难度（网格大小和词汇数量）
 * - 提示功能（显示一个字母、显示整个单词）
 *
 * @module GameCrossword
 * @author English Learning Platform
 * @version 1.0.0
 * @requires game-engine.js (GameEngine)
 */
var GameCrossword = (function() {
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

            setDifficulty: typeof GameEngine !== 'undefined' ? GameEngine.setDifficulty : noop,
            getDifficultyName: typeof GameEngine !== 'undefined' ? GameEngine.getDifficultyName : function() { return '普通'; },
            getCurrentDifficultyConfig: typeof GameEngine !== 'undefined' ? GameEngine.getCurrentDifficultyConfig : function() { return {hintLimit:3}; },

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

    /* ==================== 示例词汇数据 ==================== */

    /**
     * 填字游戏词汇库（带线索）
     */
    var WORD_BANK = [
        // 短词汇 (3-5字母)
        { word: 'CAT', clue: '一种常见的宠物，会喵喵叫', answer: '猫' },
        { word: 'DOG', clue: '人类最忠诚的朋友', answer: '狗' },
        { word: 'SUN', clue: '天空中最亮的恒星', answer: '太阳' },
        { word: 'MOON', clue: '地球的天然卫星', answer: '月亮' },
        { word: 'BOOK', clue: '用来阅读的工具', answer: '书' },
        { word: 'TREE', clue: '有树干、树枝和树叶的植物', answer: '树' },
        { word: 'FISH', clue: '生活在水中的动物', answer: '鱼' },
        { word: 'BIRD', clue: '有翅膀会飞的动物', answer: '鸟' },
        { word: 'RAIN', clue: '从云中落下的水滴', answer: '雨' },
        { word: 'SNOW', clue: '冬天飘落的白色结晶', answer: '雪' },
        { word: 'STAR', clue: '夜空中闪烁的光点', answer: '星星' },
        { word: 'CAKE', clue: '生日时吃的甜点', answer: '蛋糕' },
        { word: 'MILK', clue: '白色的营养饮品', answer: '牛奶' },
        { word: 'EGGS', clue: '母鸡产的食物', answer: '鸡蛋' },
        { word: 'RICE', clue: '亚洲人的主食之一', answer: '米饭' },
        // 中等词汇 (6-8字母)
        { word: 'APPLE', clue: '红色或绿色的水果",An apple a day"', answer: '苹果' },
        { word: 'HAPPY', clue: '开心的情绪状态', answer: '快乐' },
        { word: 'WATER', clue: '生命之源，无色透明的液体', answer: '水' },
        { word: 'MUSIC', clue: '由声音组成的艺术形式', answer: '音乐' },
        { word: 'SCHOOL', clue: '学生学习的地方', answer: '学校' },
        { word: 'FRIEND', clue: '和你关系很好的人', answer: '朋友' },
        { word: 'SUMMER', clue: '一年中最热的季节', answer: '夏天' },
        { word: 'WINTER', clue: '一年中最冷的季节', answer: '冬天' },
        { word: 'FLOWER', clue: '植物上美丽的部分', answer: '花' },
        { word: 'GARDEN', clue: '种植花草的地方', answer: '花园' },
        { word: 'FAMILY', clue: '父母和子女组成的小组', answer: '家庭' },
        { word: 'HEALTH', clue: '身体良好的状态', answer: '健康' },
        { word: 'TRAVEL', clue: '去远方游玩', answer: '旅行' },
        // 较长词汇 (9+字母)
        { word: 'BEAUTIFUL', clue: '形容非常好看的事物', answer: '美丽的' },
        { word: 'IMPORTANT', clue: '具有重大意义或影响的', answer: '重要的' },
        { word: 'DIFFERENT', clue: '不相同的，有区别的', answer: '不同的' },
        { word: 'KNOWLEDGE', clue: '通过学习获得的信息和理解', answer: '知识' },
        { word: 'EDUCATION', clue: '系统性的学习和教学过程', answer: '教育' },
        { word: 'ADVENTURE', clue: '充满刺激和不寻常的经历', answer: '冒险' },
        { word: 'EXCELLENT', clue: '非常好的，优秀的', answer: '优秀的' },
        { word: 'WONDERFUL', clue: '令人惊叹的，极好的', answer: '精彩的' },
        { word: 'CONFIDENCE', clue: '相信自己能力的心理状态', answer: '自信' },
        { word: 'CHALLENGE', clue: '需要努力才能完成的任务', answer: '挑战' }
    ];

    /* ==================== 配置常量 ==================== */

    /** 难度对应的网格配置 */
    var DIFFICULTY_GRID = {
        easy:   { rows: 9,  cols: 9,  wordCount: 6,  name: '简单' },
        normal: { rows: 11, cols: 11, wordCount: 10, name: '普通' },
        hard:   { rows: 13, cols: 13, wordCount: 14, name: '困难' },
        hell:   { rows: 15, cols: 15, wordCount: 18, name: '地狱' }
    };

    var DEFAULT_CONFIG = {
        difficulty: 'normal',
        timeLimit: 0,               // 0表示不限时
        hintCost: 8,                // 字母提示扣分
        wordHintCost: 20,           // 整词提示扣分
        correctBonus: 12,           // 每个正确字母得分
        wordCompleteBonus: 30,      // 完成一个单词额外奖励
        autoCheck: true,            // 自动检查输入
        showCluePanel: true         // 显示线索面板
    };

    /* ==================== 内部状态 ==================== */

    var _state = {
        initialized: false,
        config: {},
        container: null,

        // 网格数据
        grid: [],                    // 二维数组 grid[row][col] = cell对象
        gridSize: { rows: 11, cols: 11 },
        words: [],                   // 放置在网格中的单词列表

        // 当前输入状态
        currentCell: null,          // {row, col} 当前选中的单元格
        currentDirection: 'across', // across(横) 或 down(纵)
        currentWordIndex: -1,       // 当前正在填写的单词索引

        // 用户输入
        userGrid: [],                // 用户填写的网格

        // 统计
        cellsFilled: 0,
        cellsCorrect: 0,
        totalCells: 0,
        wordsCompleted: 0,
        hintsUsed: 0,
        wrongInputs: 0,

        // 游戏进度
        isCompleted: false,
        startTime: null,
        elapsedTime: 0
    };

    /* ==================== 初始化 ==================== */

    /**
     * 初始化填字游戏
     * @param {Object} options - 初始化选项
     * @param {HTMLElement|string} options.container - 游戏容器
     * @param {string} [options.difficulty='normal'] - 难度等级
     * @param {number} [options.timeLimit=0] - 时间限制(秒)，0为不限时
     * @returns {GameCrossword}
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
            console.error('[GameCrossword] 未找到有效容器');
            return getPublicAPI();
        }

        // 获取难度对应的网格大小
        var diffConfig = DIFFICULTY_GRID[_state.config.difficulty] || DIFFICULTY_GRID.normal;
        _state.gridSize = { rows: diffConfig.rows, cols: diffConfig.cols };

        // 初始化引擎
        initEngine({
            container: _state.container,
            difficulty: options.difficulty || 'normal',
            duration: _state.config.timeLimit || 600,
            isCountdown: _state.config.timeLimit > 0,
            callbacks: {
                onTimerTick: onTimerTick,
                onScoreChange: onScoreChange,
                onGameOver: onGameOver
            }
        });

        _state.initialized = true;

        // 生成填字网格
        generateGrid();

        // 渲染界面
        render();

        console.log('[GameCrossword] 初始化完成，网格:', diffConfig.rows + 'x' + diffConfig.cols,
            ', 单词数:', _state.words.length);
        return getPublicAPI();
    }

    /* ==================== 网格生成算法 ==================== */

    /**
     * 生成填字游戏网格
     * 使用回溯算法将单词放置到网格中使其相互交叉
     */
    function generateGrid() {
        var rows = _state.gridSize.rows;
        var cols = _state.gridSize.cols;
        var targetWordCount = DIFFICULTY_GRID[_state.config.difficulty].wordCount;

        // 初始化空网格
        _state.grid = [];
        _state.userGrid = [];
        for (var r = 0; r < rows; r++) {
            _state.grid[r] = [];
            _state.userGrid[r] = [];
            for (var c = 0; c < cols; c++) {
                _state.grid[r][c] = { letter: '', isActive: false, number: 0, wordIndices: [] };
                _state.userGrid[r][c] = '';
            }
        }

        // 选择要使用的单词
        var selectedWords = selectWords(targetWordCount);

        // 按长度排序（长词优先放置更容易成功）
        selectedWords.sort(function(a, b) { return b.word.length - a.word.length; });

        // 放置第一个单词（水平居中）
        _state.words = [];

        if (selectedWords.length > 0) {
            placeFirstWord(selectedWords[0]);
        }

        // 尝试放置剩余单词
        for (var w = 1; w < selectedWords.length && _state.words.length < targetWordCount; w++) {
            tryPlaceWord(selectedWords[w], 50); // 最多尝试50次找位置
        }

        // 编号单元格
        assignCellNumbers();

        // 计算总格子数
        countTotalCells();

        console.log('[GameCrossword] 成功放置', _state.words.length, '个单词');
    }

    /**
     * 选择用于游戏的单词
     * @param {number} count - 需要的数量
     * @returns {Array}
     */
    function selectWords(count) {
        var pool = WORD_BANK.slice();
        var result = [];
        var used = [];

        while (result.length < count && pool.length > 0) {
            var idx = Math.floor(Math.random() * pool.length);
            var word = pool[idx];

            // 避免重复选择
            if (used.indexOf(word.word) === -1) {
                used.push(word.word);
                result.push(word);
            }

            pool.splice(idx, 1);
        }

        return result;
    }

    /**
     * 放置第一个单词（水平居中于网格上方区域）
     * @param {Object} wordData - 单词数据
     */
    function placeFirstWord(wordData) {
        var word = wordData.word.toUpperCase();
        var startRow = 1;
        var startCol = Math.floor((_state.gridSize.cols - word.length) / 2);

        if (startCol < 0) startCol = 0;

        var wordInfo = {
            word: word,
            clue: wordData.clue,
            answer: wordData.answer,
            direction: 'across',
            startRow: startRow,
            startCol: startCol,
            number: 0,
            isComplete: false
        };

        // 写入网格
        for (var i = 0; i < word.length; i++) {
            var c = startCol + i;
            if (c < _state.gridSize.cols) {
                _state.grid[startRow][c].letter = word[i];
                _state.grid[startRow][c].isActive = true;
                _state.grid[startRow][c].wordIndices.push(_state.words.length);
            }
        }

        _state.words.push(wordInfo);
    }

    /**
     * 尝试放置一个单词（寻找交叉点）
     * @param {Object} wordData - 单词数据
     * @param {number} maxAttempts - 最大尝试次数
     * @returns {boolean} 是否成功
     */
    function tryPlaceWord(wordData, maxAttempts) {
        var word = wordData.word.toUpperCase();
        var rows = _state.gridSize.rows;
        var cols = _state.gridSize.cols;

        for (var attempt = 0; attempt < maxAttempts; attempt++) {
            // 决定方向（交替尝试横纵）
            var direction = attempt % 2 === 0 ? 'down' : 'across';

            // 寻找一个可以交叉的位置
            var placements = findPlacementPositions(word, direction);

            if (placements.length > 0) {
                // 随机选择一个位置
                var placement = placements[Math.floor(Math.random() * placements.length)];

                if (isValidPlacement(word, placement.row, placement.col, direction)) {
                    // 执行放置
                    executePlacement(wordData, word, placement.row, placement.col, direction);
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * 寻找可能的放置位置
     * @param {string} word - 要放置的单词
     * @param {string} direction - 方向
     * @returns {Array} 可能的位置数组
     */
    function findPlacementPositions(word, direction) {
        var positions = [];
        var rows = _state.gridSize.rows;
        var cols = _state.gridSize.cols;

        for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
                var cell = _state.grid[r][c];
                if (!cell.isActive) continue;

                // 检查这个活跃单元格是否可以作为交叉点
                for (var wi = 0; wi < word.length; wi++) {
                    if (word[wi] === cell.letter) {
                        // 计算起始位置
                        var startR, startC;
                        if (direction === 'across') {
                            startR = r;
                            startC = c - wi;
                        } else {
                            startR = r - wi;
                            startC = c;
                        }

                        positions.push({ row: startR, col: startC });
                    }
                }
            }
        }

        return positions;
    }

    /**
     * 验证放置是否合法
     * @param {string} word - 单词
     * @param {number} startRow - 起始行
     * @param {number} startCol - 起始列
     * @param {string} direction - 方向
     * @returns {boolean}
     */
    function isValidPlacement(word, startRow, startCol, direction) {
        var rows = _state.gridSize.rows;
        var cols = _state.gridSize.cols;
        var len = word.length;
        var crossCount = 0; // 交叉点计数

        // 检查边界
        if (direction === 'across') {
            if (startCol < 0 || startCol + len > cols) return false;
            if (startRow < 0 || startRow >= rows) return false;

            // 检查前后是否有空间（单词不能紧贴其他单词）
            if (startCol > 0 && _state.grid[startRow][startCol - 1].isActive) return false;
            if (startCol + len < cols && _state.grid[startRow][startCol + len].isActive) return false;

            for (var i = 0; i < len; i++) {
                var cell = _state.grid[startRow][startCol + i];
                if (cell.isActive) {
                    if (cell.letter !== word[i]) return false; // 字母冲突
                    crossCount++;
                } else {
                    // 检查垂直方向是否有冲突
                    if (startRow > 0 && _state.grid[startRow - 1][startCol + i].isActive) return false;
                    if (startRow < rows - 1 && _state.grid[startRow + 1][startCol + i].isActive) return false;
                }
            }
        } else {
            if (startRow < 0 || startRow + len > rows) return false;
            if (startCol < 0 || startCol >= cols) return false;

            if (startRow > 0 && _state.grid[startRow - 1][startCol].isActive) return false;
            if (startRow + len < rows && _state.grid[startRow + len][startCol].isActive) return false;

            for (var j = 0; j < len; j++) {
                var cell2 = _state.grid[startRow + j][startCol];
                if (cell2.isActive) {
                    if (cell2.letter !== word[j]) return false;
                    crossCount++;
                } else {
                    if (startCol > 0 && _state.grid[startRow + j][startCol - 1].isActive) return false;
                    if (startCol < cols - 1 && _state.grid[startRow + j][startCol + 1].isActive) return false;
                }
            }
        }

        // 至少需要一个交叉点（除了第一个单词）
        return _state.words.length === 0 || crossCount >= 1;
    }

    /**
     * 执行单词放置
     */
    function executePlacement(wordData, word, startRow, startCol, direction) {
        var wordInfo = {
            word: word,
            clue: wordData.clue,
            answer: wordData.answer,
            direction: direction,
            startRow: startRow,
            startCol: startCol,
            number: 0,
            isComplete: false
        };

        var len = word.length;
        for (var i = 0; i < len; i++) {
            var r = direction === 'across' ? startRow : startRow + i;
            var c = direction === 'across' ? startCol + i : startCol;

            _state.grid[r][c].letter = word[i];
            _state.grid[r][c].isActive = true;
            _state.grid[r][c].wordIndices.push(_state.words.length);
        }

        _state.words.push(wordInfo);
    }

    /**
     * 为单元格分配编号（按从左到右、从上到下的顺序）
     */
    function assignCellNumbers() {
        var num = 1;
        var rows = _state.gridSize.rows;
        var cols = _state.gridSize.cols;

        for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
                var cell = _state.grid[r][c];
                if (!cell.isActive) continue;

                // 检查是否需要编号（单词起点或交叉点）
                var needsNumber = false;

                // 横向单词起点
                if ((c === 0 || !_state.grid[r][c - 1].isActive) &&
                    c + 1 < cols && _state.grid[r][c + 1].isActive) {
                    needsNumber = true;
                }

                // 纵向单词起点
                if ((r === 0 || !_state.grid[r - 1][c].isActive) &&
                    r + 1 < rows && _state.grid[r + 1][c].isActive) {
                    needsNumber = true;
                }

                if (needsNumber) {
                    cell.number = num++;

                    // 更新关联单词的编号
                    for (var w = 0; w < cell.wordIndices.length; w++) {
                        var wIdx = cell.wordIndices[w];
                        if (_state.words[wIdx]) {
                            var wd = _state.words[wIdx];
                            if ((wd.direction === 'across' && wd.startCol === c && wd.startRow === r) ||
                                (wd.direction === 'down' && wd.startRow === r && wd.startCol === c)) {
                                wd.number = cell.number;
                            }
                        }
                    }
                }
            }
        }
    }

    /**
     * 计算总活动格子数
     */
    function countTotalCells() {
        _state.totalCells = 0;
        for (var r = 0; r < _state.gridSize.rows; r++) {
            for (var c = 0; c < _state.gridSize.cols; c++) {
                if (_state.grid[r][c].isActive) {
                    _state.totalCells++;
                }
            }
        }
    }

    /* ==================== 游戏控制 ==================== */

    /**
     * 开始游戏
     * @returns {GameCrossword}
     */
    function start() {
        if (!_state.initialized) {
            console.warn('[GameCrossword] 请先调用init()');
            return getPublicAPI();
        }

        _state.startTime = Date.now();
        _engine.start();

        // 选中第一个单元格
        selectFirstCell();

        return getPublicAPI();
    }

    /**
     * 暂停游戏
     * @returns {GameCrossword}
     */
    function pause() {
        _engine.pause();
        renderPauseOverlay();
        return getPublicAPI();
    }

    /**
     * 恢复游戏
     * @returns {GameCrossword}
     */
    function resume() {
        _engine.resume();
        removePauseOverlay();
        return getPublicAPI();
    }

    /**
     * 结束游戏
     * @returns {GameCrossword}
     */
    function end() {
        _state.elapsedTime = Math.floor((Date.now() - (_state.startTime || Date.now())) / 1000);

        _engine.end({
            success: _state.isCompleted,
            stats: {
                completed: _state.wordsCompleted,
                total: _state.words.length,
                accuracy: _state.cellsFilled > 0 ?
                    Math.round((_state.cellsCorrect / Math.max(_state.cellsFilled, 1)) * 100) : 0
            }
        });

        _engine.saveToLeaderboard('crossword', {
            score: _engine.getScore().totalScore,
            wordsCompleted: _state.wordsCompleted,
            totalWords: _state.words.length,
            accuracy: _state.cellsFilled > 0 ?
                Math.round((_state.cellsCorrect / Math.max(_state.cellsFilled, 1)) * 100) : 0,
            hintsUsed: _state.hintsUsed,
            timeUsed: _state.elapsedTime
        });

        renderGameOver();
        return getPublicAPI();
    }

    /**
     * 重新开始
     * @returns {GameCrossword}
     */
    function restart() {
        // 清空用户输入
        clearUserInput();
        _state.cellsFilled = 0;
        _state.cellsCorrect = 0;
        _state.wordsCompleted = 0;
        _state.hintsUsed = 0;
        _state.wrongInputs = 0;
        _state.isCompleted = false;
        _state.currentCell = null;
        _state.currentDirection = 'across';

        // 重置单词完成状态
        for (var i = 0; i < _state.words.length; i++) {
            _state.words[i].isComplete = false;
        }

        _engine.restart();
        selectFirstCell();
        render();
        return getPublicAPI();
    }

    /**
     * 清空用户输入
     */
    function clearUserInput() {
        for (var r = 0; r < _state.gridSize.rows; r++) {
            for (var c = 0; c < _state.gridSize.cols; c++) {
                _state.userGrid[r][c] = '';
            }
        }
    }

    /* ==================== 核心玩法：输入处理 ==================== */

    /**
     * 选中第一个可用单元格
     */
    function selectFirstCell() {
        for (var r = 0; r < _state.gridSize.rows; r++) {
            for (var c = 0; c < _state.gridSize.cols; c++) {
                if (_state.grid[r][c].isActive) {
                    selectCell(r, c);
                    return;
                }
            }
        }
    }

    /**
     * 选中指定单元格
     * @param {number} row - 行号
     * @param {number} col - 列号
     */
    function selectCell(row, col) {
        if (row < 0 || row >= _state.gridSize.rows || col < 0 || col >= _state.gridSize.cols) return;
        if (!_state.grid[row][col].isActive) return;

        // 如果点击的是同一个单元格，切换方向
        if (_state.currentCell && _state.currentCell.row === row && _state.currentCell.col === col) {
            toggleDirection();
        }

        _state.currentCell = { row: row, col: col };
        updateCurrentWordIndex();
        highlightCurrentWord();
        updateClueDisplay();
        renderGridFocus();
    }

    /**
     * 切换输入方向
     */
    function toggleDirection() {
        _state.currentDirection = _state.currentDirection === 'across' ? 'down' : 'across';
        updateCurrentWordIndex();
        highlightCurrentWord();
        updateClueDisplay();
    }

    /**
     * 更新当前单词索引
     */
    function updateCurrentWordIndex() {
        if (!_state.currentCell) return;

        var r = _state.currentCell.row;
        var c = _state.currentCell.col;
        var cell = _state.grid[r][c];

        _state.currentWordIndex = -1;

        for (var i = 0; i < cell.wordIndices.length; i++) {
            var wIdx = cell.wordIndices[i];
            var word = _state.words[wIdx];
            if (word && word.direction === _state.currentDirection) {
                _state.currentWordIndex = wIdx;
                break;
            }
        }
    }

    /**
     * 处理字母输入
     * @param {string} letter - 输入的字母
     */
    function inputLetter(letter) {
        if (!_engine.canOperate()) return;
        if (!_state.currentCell) return;

        letter = letter.toUpperCase();
        if (!/^[A-Z]$/.test(letter)) return;

        var r = _state.currentCell.row;
        var c = _state.currentCell.col;
        var correctLetter = _state.grid[r][c].letter;

        // 写入用户输入
        var wasEmpty = _state.userGrid[r][c] === '';
        _state.userGrid[r][c] = letter;

        if (wasEmpty) _state.cellsFilled++;

        // 验证
        if (letter === correctLetter) {
            if (_state.userGrid[r][c] !== correctLetter || wasEmpty) {
                _state.cellsCorrect++;
            }
            _engine.addScore(_state.config.correctBonus);
            _engine.playSound('correct');

            // 移动到下一个单元格
            moveToNextCell();
        } else {
            _state.wrongInputs++;
            _engine.addError();
            _engine.playSound('wrong');

            // 标记错误
            markCellError(r, c);
        }

        // 检查当前单词是否完成
        checkCurrentWordComplete();

        // 检查整个网格是否完成
        checkPuzzleComplete();

        // 更新UI
        renderGridContent();
        updateStatsDisplay();
    }

    /**
     * 处理删除操作（退格键）
     */
    function handleBackspace() {
        if (!_engine.canOperate() || !_state.currentCell) return;

        var r = _state.currentCell.row;
        var c = _state.currentCell.col;

        // 如果当前格子有内容，清除它
        if (_state.userGrid[r][c] !== '') {
            _state.userGrid[r][c] = '';
            if (_state.cellsFilled > 0) _state.cellsFilled--;
        } else {
            // 否则移动到上一个格子并清除
            moveToPrevCell();
            if (_state.currentCell) {
                var pr = _state.currentCell.row;
                var pc = _state.currentCell.col;
                _state.userGrid[pr][pc] = '';
                if (_state.cellsFilled > 0) _state.cellsFilled--;
            }
        }

        renderGridContent();
    }

    /**
     * 移动到下一个单元格
     */
    function moveToNextCell() {
        if (!_state.currentCell) return;

        var r = _state.currentCell.row;
        var c = _state.currentCell.col;
        var nextR = r, nextC = c;

        if (_state.currentDirection === 'across') {
            nextC = c + 1;
        } else {
            nextR = r + 1;
        }

        // 检查是否还在当前单词范围内
        if (isInCurrentWord(nextR, nextC)) {
            selectCell(nextR, nextC);
        } else {
            // 到达单词末尾，跳到下一个单词
            jumpToNextWord();
        }
    }

    /**
     * 移动到上一个单元格
     */
    function moveToPrevCell() {
        if (!_state.currentCell) return;

        var r = _state.currentCell.row;
        var c = _state.currentCell.col;
        var prevR = r, prevC = c;

        if (_state.currentDirection === 'across') {
            prevC = c - 1;
        } else {
            prevR = r - 1;
        }

        if (isInCurrentWord(prevR, prevC)) {
            selectCell(prevR, prevC);
        }
    }

    /**
     * 检查坐标是否在当前单词范围内
     */
    function isInCurrentWord(row, col) {
        if (_state.currentWordIndex < 0 || _state.currentWordIndex >= _state.words.length) return false;

        var word = _state.words[_state.currentWordIndex];
        var len = word.word.length;

        if (word.direction === 'across') {
            return row === word.startRow && col >= word.startCol && col < word.startCol + len;
        } else {
            return col === word.startCol && row >= word.startRow && row < word.startRow + len;
        }
    }

    /**
     * 跳转到下一个单词
     */
    function jumpToNextWord() {
        var nextIdx = (_state.currentWordIndex + 1) % _state.words.length;
        var word = _state.words[nextIdx];

        if (word) {
            _state.currentDirection = word.direction;
            selectCell(word.startRow, word.startCol);
        }
    }

    /**
     * 键盘方向键导航
     * @param {string} direction - up/down/left/right
     */
    function navigate(direction) {
        if (!_state.currentCell) return;

        var r = _state.currentCell.row;
        var c = _state.currentCell.col;

        switch (direction) {
            case 'up': r--; break;
            case 'down': r++; break;
            case 'left': c--; break;
            case 'right': c++; break;
        }

        // 寻找最近的活跃单元格
        findNearestActiveCell(r, c, direction);
    }

    /**
     * 寻找指定方向上最近的活跃单元格
     */
    function findNearestActiveCell(row, col, direction) {
        var maxStep = Math.max(_state.gridSize.rows, _state.gridSize.cols);
        var dr = 0, dc = 0;

        switch (direction) {
            case 'up': dr = -1; break;
            case 'down': dr = 1; break;
            case 'left': dc = -1; break;
            case 'right': dc = 1; break;
        }

        for (var step = 1; step <= maxStep; step++) {
            var nr = row + dr * step;
            var nc = col + dc * step;

            if (nr >= 0 && nr < _state.gridSize.rows && nc >= 0 && nc < _state.gridSize.cols) {
                if (_state.grid[nr][nc].isActive) {
                    selectCell(nr, nc);
                    return;
                }
            }
        }
    }

    /**
     * 检查当前单词是否已完成
     */
    function checkCurrentWordComplete() {
        if (_state.currentWordIndex < 0 || _state.currentWordIndex >= _state.words.length) return;

        var word = _state.words[_state.currentWordIndex];
        if (word.isComplete) return;

        var isComplete = true;
        for (var i = 0; i < word.word.length; i++) {
            var r = word.direction === 'across' ? word.startRow : word.startRow + i;
            var c = word.direction === 'across' ? word.startCol + i : word.startCol;

            if (_state.userGrid[r][c] !== _state.grid[r][c].letter) {
                isComplete = false;
                break;
            }
        }

        if (isComplete) {
            word.isComplete = true;
            _state.wordsCompleted++;
            _engine.addScore(_state.config.wordCompleteBonus);
            _engine.playSound('complete');
            _engine.showFloatingText('单词完成! +' + _state.config.wordCompleteBonus, 'success');

            highlightCompletedWord(_state.currentWordIndex);
        }
    }

    /**
     * 检查整个谜题是否完成
     */
    function checkPuzzleComplete() {
        var allDone = true;
        for (var i = 0; i < _state.words.length; i++) {
            if (!_state.words[i].isComplete) {
                allDone = false;
                break;
            }
        }

        if (allDone && !_state.isCompleted) {
            _state.isCompleted = true;
            _engine.setLevelProgress(100);
            handlePuzzleComplete();
        }
    }

    /**
     * 处理谜题完成
     */
    function handlePuzzleComplete() {
        _engine.playSound('complete');
        _engine.queueAnimation('success');

        setTimeout(function() {
            end();
        }, 1500);
    }

    /* ==================== 提示系统 ==================== */

    /**
     * 显示当前单元格的正确字母
     */
    function useLetterHint() {
        if (!_engine.canOperate()) return;
        if (!_state.currentCell) return;

        var config = _engine.getCurrentDifficultyConfig();
        if (_state.hintsUsed >= config.hintLimit) {
            _engine.showFloatingText('提示次数已用完!', 'error');
            return;
        }

        var r = _state.currentCell.row;
        var c = _state.currentCell.col;
        var correctLetter = _state.grid[r][c].letter;

        _state.hintsUsed++;
        _state.userGrid[r][c] = correctLetter;
        if (_state.userGrid[r][c] === '') _state.cellsFilled++;
        _state.cellsCorrect++;

        _engine.addError(_state.config.hintCost);
        _engine.showFloatingText('提示: ' + correctLetter, 'combo');

        checkCurrentWordComplete();
        checkPuzzleComplete();
        renderGridContent();
        updateStatsDisplay();
        moveToNextCell();
    }

    /**
     * 显示当前完整单词
     */
    function useWordHint() {
        if (!_engine.canOperate()) return;
        if (_state.currentWordIndex < 0) return;

        var word = _state.words[_state.currentWordIndex];
        if (word.isComplete) {
            _engine.showFloatingText('这个单词已经完成了!', 'error');
            return;
        }

        _state.hintsUsed += 2;

        // 填入所有字母
        for (var i = 0; i < word.word.length; i++) {
            var r = word.direction === 'across' ? word.startRow : word.startRow + i;
            var c = word.direction === 'across' ? word.startCol + i : word.startCol;

            if (_state.userGrid[r][c] !== word.word[i]) {
                if (_state.userGrid[r][c] === '') _state.cellsFilled++;
                _state.userGrid[r][c] = word.word[i];
                _state.cellsCorrect++;
            }
        }

        _engine.addError(_state.config.wordHintCost);
        word.isComplete = true;
        _state.wordsCompleted++;

        _engine.showFloatingText('揭示: ' + word.word, 'combo');

        checkPuzzleComplete();
        renderGridContent();
        updateStatsDisplay();
    }

    /**
     * 标记单元格错误
     */
    function markCellError(row, col) {
        var el = document.getElementById('cw-cell-' + row + '-' + col);
        if (el) {
            el.classList.add('error-shake');
            setTimeout(function() {
                el.classList.remove('error-shake');
            }, 500);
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
            showTimer: _state.config.timeLimit > 0,
            showScore: true,
            showCombo: false,
            showLevel: true,
            showDifficulty: true,
            showProgress: true
        });

        // 主区域：左右布局（网格 + 线索）
        html += '<div class="crossword-layout">';

        // 左侧：网格
        html += '<div class="crossword-grid-section">';
        html += renderGrid();
        html += '</div>';

        // 右侧：线索面板
        html += '<div class="crossword-clue-section">';
        html += renderCluePanel();
        html += '</div>';

        html += '</div>'; // layout

        // 操作按钮
        html += '<div class="crossword-actions">';
        html += '<button class="btn btn-hint" onclick="GameCrossword.useLetterHint()">';
        html += '&#128161; 字母提示 (' +
            (_engine.getCurrentDifficultyConfig().hintLimit - _state.hintsUsed) + ')</button>';
        html += '<button class="btn btn-word-hint" onclick="GameCrossword.useWordHint()">';
        html += '&#128220; 揭示单词</button>';
        html += '<button class="btn btn-check" onclick="GameCrossword.checkAllAnswers()">';
        html: '&#9989; 检查答案</button>';
        html += '</div>';

        // 底部统计
        html += '<div class="crossword-footer">';
        html += '<span>完成单词: <strong>' + _state.wordsCompleted + '/' + _state.words.length + '</strong></span>';
        html += '<span>正确率: <strong id="cw-accuracy">-</strong></span>';
        html += '</div>';

        _state.container.innerHTML = html;

        bindEvents();
        injectStyles();
    }

    /**
     * 渲染填字网格
     * @returns {string} HTML字符串
     */
    function renderGrid() {
        var html = '<table class="crossword-grid" id="crossword-grid">';

        for (var r = 0; r < _state.gridSize.rows; r++) {
            html += '<tr>';
            for (var c = 0; c < _state.gridSize.cols; c++) {
                var cell = _state.grid[r][c];
                var userVal = _state.userGrid[r][c] || '';

                if (cell.isActive) {
                    html += '<td class="cw-cell active" ';
                    html += 'id="cw-cell-' + r + '-' + c + '" ';
                    html += 'data-row="' + r + '" data-col="' + c + '" ';
                    html += 'onclick="GameCrossword.selectCell(' + r + ',' + c + ')">';
                    if (cell.number > 0) {
                        html += '<span class="cell-number">' + cell.number + '</span>';
                    }
                    html += '<span class="cell-input">' + escapeHtml(userVal) + '</span>';
                    html += '</td>';
                } else {
                    html += '<td class="cw-cell inactive"></td>';
                }
            }
            html += '</tr>';
        }

        html += '</table>';
        return html;
    }

    /**
     * 渲染线索面板
     * @returns {string} HTML字符串
     */
    function renderCluePanel() {
        var html = '<div class="clue-panel">';

        // 横向线索
        html += '<div class="clue-group">';
        html += '<h4 class="clue-title">&#8594; 横向 (Across)</h4>';
        html += '<ul class="clue-list">';
        for (var i = 0; i < _state.words.length; i++) {
            var w = _state.words[i];
            if (w.direction === 'across') {
                html += '<li class="clue-item ' + (w.isComplete ? 'completed' : '') + '" ';
                html += 'data-word-index="' + i + '" ';
                html += 'onclick="GameCrossword.clickClue(' + i + ')">';
                html += '<span class="clue-num">' + w.number + '.</span> ';
                html += '<span class="clue-text">' + escapeHtml(w.clue) + '</span>';
                html += '<span class="clue-length">(' + w.word.length + ')</span>';
                html += '</li>';
            }
        }
        html += '</ul></div>';

        // 纵向线索
        html += '<div class="clue-group">';
        html += '<h4 class="clue-title">&#8595; 纵向 (Down)</h4>';
        html += '<ul class="clue-list">';
        for (var j = 0; j < _state.words.length; j++) {
            var w2 = _state.words[j];
            if (w2.direction === 'down') {
                html += '<li class="clue-item ' + (w2.isComplete ? 'completed' : '" ');
                html += 'data-word-index="' + j + '" ';
                html += 'onclick="GameCrossword.clickClue(' + j + ')">';
                html += '<span class="clue-num">' + w2.number + '.</span> ';
                html += '<span class="clue-text">' + escapeHtml(w2.clue) + '</span>';
                html += '<span class="clue-length">(' + w2.word.length + ')</span>';
                html += '</li>';
            }
        }
        html += '</ul></div>';

        // 当前线索高亮区
        html += '<div id="current-clue-display" class="current-clue-display">';
        html += '<span class="current-clue-label">当前:</span>';
        html += '<span id="current-clue-text">点击网格开始</span>';
        html += '</div>';

        html += '</div>'; // clue-panel
        return html;
    }

    /**
     * 点击线索项
     * @param {number} wordIndex - 单词索引
     */
    function clickClue(wordIndex) {
        if (wordIndex < 0 || wordIndex >= _state.words.length) return;

        var word = _state.words[wordIndex];
        _state.currentDirection = word.direction;
        selectCell(word.startRow, word.startCol);
    }

    /**
     * 高亮当前单词
     */
    function highlightCurrentWord() {
        // 先移除所有高亮
        var highlighted = document.querySelectorAll('.cw-cell.highlight-current');
        for (var i = 0; i < highlighted.length; i++) {
            highlighted[i].classList.remove('highlight-current');
        }

        if (_state.currentWordIndex < 0) return;

        var word = _state.words[_state.currentWordIndex];
        if (!word) return;

        for (var j = 0; j < word.word.length; j++) {
            var r = word.direction === 'across' ? word.startRow : word.startRow + j;
            var c = word.direction === 'across' ? word.startCol + j : word.startCol;
            var el = document.getElementById('cw-cell-' + r + '-' + c);
            if (el) el.classList.add('highlight-current');
        }
    }

    /**
     * 高亮已完成的单词
     * @param {number} wordIndex - 单词索引
     */
    function highlightCompletedWord(wordIndex) {
        var word = _state.words[wordIndex];
        if (!word) return;

        for (var i = 0; i < word.word.length; i++) {
            var r = word.direction === 'across' ? word.startRow : word.startRow + i;
            var c = word.direction === 'across' ? word.startCol + i : word.startCol;
            var el = document.getElementById('cw-cell-' + r + '-' + c);
            if (el) el.classList.add('word-complete');
        }

        // 在线索面板标记完成
        var clueItems = document.querySelectorAll('.clue-item[data-word-index="' + wordIndex + '"]');
        for (var j = 0; j < clueItems.length; j++) {
            clueItems[j].classList.add('completed');
        }
    }

    /**
     * 更新网格焦点显示
     */
    function renderGridFocus() {
        // 移除旧焦点
        var focused = document.querySelectorAll('.cw-cell.focused');
        for (var i = 0; i < focused.length; i++) {
            focused[i].classList.remove('focused');
        }

        // 设置新焦点
        if (_state.currentCell) {
            var el = document.getElementById('cw-cell-' +
                _state.currentCell.row + '-' + _state.currentCell.col);
            if (el) el.classList.add('focused');
        }
    }

    /**
     * 更新网格内容（局部刷新）
     */
    function renderGridContent() {
        for (var r = 0; r < _state.gridSize.rows; r++) {
            for (var c = 0; c < _state.gridSize.cols; c++) {
                if (_state.grid[r][c].isActive) {
                    var inputEl = document.querySelector('#cw-cell-' + r + '-' + c + ' .cell-input');
                    if (inputEl) {
                        inputEl.textContent = _state.userGrid[r][c] || '';
                    }
                }
            }
        }
    }

    /**
     * 更新线索显示
     */
    function updateClueDisplay() {
        var textEl = document.getElementById('current-clue-text');
        if (!textEl) return;

        if (_state.currentWordIndex >= 0 && _state.currentWordIndex < _state.words.length) {
            var word = _state.words[_state.currentWordIndex];
            var dirLabel = word.direction === 'across' ? '横' : '纵';
            textEl.textContent = word.number + ' ' + dirLabel + ': ' + word.clue;
        } else {
            textEl.textContent = '点击网格开始';
        }
    }

    /**
     * 更新统计显示
     */
    function updateStatsDisplay() {
        var footer = _state.container.querySelector('.crossword-footer');
        if (footer) {
            var accEl = document.getElementById('cw-accuracy');
            if (accEl && _state.cellsFilled > 0) {
                accEl.textContent = Math.round((_state.cellsCorrect / _state.cellsFilled) * 100) + '%';
            }
        }
    }

    /**
     * 检查所有答案
     */
    function checkAllAnswers() {
        var errors = 0;
        for (var r = 0; r < _state.gridSize.rows; r++) {
            for (var c = 0; c < _state.gridSize.cols; c++) {
                if (_state.grid[r][c].isActive && _state.userGrid[r][c] !== '') {
                    if (_state.userGrid[r][c] !== _state.grid[r][c].letter) {
                        errors++;
                        markCellError(r, c);
                    }
                }
            }
        }

        if (errors === 0 && _state.cellsFilled === _state.totalCells) {
            _engine.showFloatingText('全部正确!', 'success');
        } else if (errors > 0) {
            _engine.showFloatingText('发现 ' + errors + ' 个错误', 'error');
        } else {
            _engine.showFloatingText('还有 ' + (_state.totalCells - _state.cellsFilled) + ' 个空格', 'combo');
        }
    }

    /**
     * 渲染游戏结束界面
     */
    function renderGameOver() {
        if (!_state.container) return;

        var scoreData = _engine.getScore();
        var accuracy = _state.cellsFilled > 0 ?
            Math.round((_state.cellsCorrect / _state.cellsFilled) * 100) : 0;

        var html = _engine.renderGameOverScreen({
            result: _state.isCompleted ? 'win' : 'lose',
            score: scoreData.totalScore,
            timeUsed: _state.elapsedTime,
            level: 1
        });

        var extraHtml =
            '<div class="crossword-extra-stats">' +
            '<div class="extra-row">' +
            '<div class="extra-stat"><span>完成单词</span><strong>' + _state.wordsCompleted + '/' + _state.words.length + '</strong></div>' +
            '<div class="extra-stat"><span>正确率</span><strong>' + accuracy + '%</strong></div>' +
            '</div>' +
            '<div class="extra-row">' +
            '<div class="extra-stat"><span>使用提示</span><strong>' + _state.hintsUsed + '</strong></div>' +
            '<div class="extra-stat"><span>用时</span><strong>' + _state.formatTime(_state.elapsedTime) + '</strong></div>' +
            '</div>' +
            '</div>';

        html = html.replace('<div class="game-over-actions">', extraHtml + '<div class="game-over-actions">');
        _state.container.innerHTML = html;
    }

    function renderPauseOverlay() {
        if (!_state.container) return;
        var overlay = document.createElement('div');
        overlay.className = 'crossword-pause-overlay';
        overlay.id = 'cw-pause-overlay';
        overlay.innerHTML = _engine.renderPauseScreen();
        _state.container.appendChild(overlay);
    }

    function removePauseOverlay() {
        var el = document.getElementById('cw-pause-overlay');
        if (el && el.parentNode) el.parentNode.removeChild(el);
    }

    /* ==================== 回调与事件 ==================== */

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

    function bindEvents() {
        var handler = function(e) {
            if (!_state.currentCell) return;

            switch (e.key) {
                case 'ArrowUp': e.preventDefault(); navigate('up'); break;
                case 'ArrowDown': e.preventDefault(); navigate('down'); break;
                case 'ArrowLeft': e.preventDefault(); navigate('left'); break;
                case 'ArrowRight': e.preventDefault(); navigate('right'); break;
                case 'Tab':
                    e.preventDefault();
                    toggleDirection();
                    break;
                case 'Backspace':
                    e.preventDefault();
                    handleBackspace();
                    break;
                case 'Delete':
                    e.preventDefault();
                    if (_state.currentCell) {
                        var r = _state.currentCell.row, c = _state.currentCell.col;
                        _state.userGrid[r][c] = '';
                        renderGridContent();
                    }
                    break;
                case 'Escape':
                    if (_engine.getState() === 'playing') pause();
                    else if (_engine.getState() === 'paused') resume();
                    break;
                default:
                    if (/^[a-zA-Z]$/.test(e.key)) {
                        inputLetter(e.key);
                    }
                    break;
            }
        };

        var oldHandler = _state._keyHandler;
        if (oldHandler) document.removeEventListener('keydown', oldHandler);
        _state._keyHandler = handler;
        document.addEventListener('keydown', handler);
    }

    /* ==================== 样式注入 ==================== */

    function injectStyles() {
        if (document.getElementById('game-crossword-styles')) return;

        var css = [
            '.crossword-layout{display:flex;gap:20px;padding:15px;max-width:950px;margin:0 auto;}',
            '@media(max-width:768px){.crossword-layout{flex-direction:column;}}',

            /* 网格区域 */
            '.crossword-grid-section{flex-shrink:0;}',
            '.crossword-grid{border-collapse:collapse;border:2px solid #333;background:white;}',
            '.cw-cell{width:34px;height:34px;border:1px solid #ccc;text-align:center;position:relative;padding:0;font-family:monospace;font-size:17px;font-weight:bold;}',

            /* 活跃单元格 */
            '.cw-cell.active{background:#fff;border-color:#bbb;cursor:pointer;transition:background 0.15s;}',
            '.cw-cell.active:hover{background:#e3f2fd;}',
            '.cw-cell.active.focused{background:#bbdefb;border-color:#1976d2;box-shadow:inset 0 0 0 2px #1976d2;z-index:2;}',
            '.cw-cell.active.highlight-current{background:#e8f5e9;}',

            /* 非活跃单元格 */
            '.cw-cell.inactive{background:#333;}',

            /* 单元格内元素 */
            '.cell-number{position:absolute;top:1px;left:2px;font-size:9px;color:#666;font-weight:normal;line-height:1;}',
            '.cell-input{display:block;line-height:32px;color:#1565c0;}',

            /* 已完成单词 */
            '.cw-cell.word-complete .cell-input{color:#2e7d32;font-weight:bold;}',
            '.cw-cell.word-complete{background:#e8f5e9 !important;}',

            /* 错误动画 */
            '@keyframes errorShake{0%,100%{transform:translateX(0);}25%{transform:translateX(-4px);}50%{transform:translateX(4px);}75%{transform:translateX(-3px);}}',
            '.cw-cell.error-shake{animation:errorShake 0.4s ease;background:#ffebee !important;border-color:#ef5350;}',

            /* 线索面板 */
            '.crossword-clue-section{flex:1;min-width:250px;max-width:350px;}',
            '.clue-panel{background:#f9f9f9;border-radius:12px;padding:15px;border:1px solid #eee;height:100%;box-sizing:border-box;overflow-y:auto;max-height:500px;}',
            '.clue-group{margin-bottom:15px;}',
            '.clue-title{font-size:14px;color:#555;margin:0 0 8px 0;padding-bottom:5px;border-bottom:1px solid #ddd;}',
            '.clue-list{list-style:none;padding:0;margin:0;}',
            '.clue-item{padding:6px 8px;border-radius:6px;cursor:pointer;font-size:13px;display:flex;align-items:center;gap:6px;transition:background 0.15s;line-height:1.4;}',
            '.clue-item:hover{background:#e3f2fd;}',
            '.clue-item.completed{opacity:0.5;text-decoration:line-through;}',
            '.clue-item.active-clue{background:#bbdefb;font-weight:bold;}',
            '.clue-num{font-weight:bold;color:#1976d6;min-width:20px;flex-shrink:0;}',
            '.clue-text{flex:1;color:#333;}',
            '.clue-length{color:#999;font-size:11px;flex-shrink:0;}',

            /* 当前线索显示 */
            '.current-clue-display{margin-top:12px;padding:10px;background:#e3f2fd;border-radius:8px;font-size:13px;}',
            '.current-clue-label{font-weight:bold;color:#1976d6;}',
            '#current-clue-text{color:#333;}',

            /* 操作按钮 */
            '.crossword-actions{display:flex;justify-content:center;gap:10px;padding:15px 0;flex-wrap:wrap;}',
            '.crossword-actions .btn{padding:8px 18px;border:none;border-radius:8px;font-size:13px;cursor:pointer;transition:all 0.2s;}',
            '.btn-hint{background:#ff9800;color:white;}.btn-hint:hover{background:#f57c00;}',
            '.btn-word-hint{background:#9c27b0;color:white;}.btn-word-hint:hover{background:#7b1fa2;}',
            '.btn-check{background:#4caf50;color:white;}.btn-check:hover{background:#388e3c;}',

            /* 底部统计 */
            '.crossword-footer{display:flex;justify-content:center;gap:30px;padding:12px;background:#f5f5f5;border-radius:8px;font-size:14px;color:#666;}',

            /* 暂停遮罩 */
            '.crossword-pause-overlay{position:absolute;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.75);z-index:100;display:flex;align-items:center;justify-content:center;border-radius:12px;}',

            /* 额外统计 */
            '.crossword-extra-stats{margin:15px 0;padding:15px;background:#f5f5f5;border-radius:10px;}',
            '.extra-row{display:flex;justify-content:space-around;margin:8px 0;}',
            '.extra-stat{text-align:center;}',
            '.extra-stat span{display:block;font-size:12px;color:#888;}',
            '.extra-stat strong{font-size:18px;color:#333;}'
        ].join('\n');

        var style = document.createElement('style');
        style.id = 'game-crossword-styles';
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
            wordsTotal: _state.words.length,
            wordsCompleted: _state.wordsCompleted,
            cellsFilled: _state.cellsFilled,
            cellsCorrect: _state.cellsCorrect,
            totalCells: _state.totalCells,
            hintsUsed: _state.hintsUsed,
            isCompleted: _state.isCompleted,
            currentDirection: _state.currentDirection,
            score: _engine.getScore()
        };
    }

    function destroy() {
        if (_state._keyHandler) document.removeEventListener('keydown', _state._keyHandler);
        _engine.destroy();
        _state.initialized = false;
        if (_state.container) _state.container.innerHTML = '';
        console.log('[GameCrossword] 实例已销毁');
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
            selectCell: selectCell,
            inputLetter: inputLetter,
            handleBackspace: handleBackspace,
            navigate: navigate,
            toggleDirection: toggleDirection,
            useLetterHint: useLetterHint,
            useWordHint: useWordHint,
            clickClue: clickClue,
            checkAllAnswers: checkAllAnswers,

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
