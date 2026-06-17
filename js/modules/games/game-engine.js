/**
 * 游戏引擎核心模块
 *
 * 提供游戏开发的基础框架，包括：
 * - 游戏生命周期管理（初始化、开始、暂停、结束）
 * - 计时器系统（倒计时、正计时、超时处理）
 * - 得分系统（基础分 + 连击加成 + 时间加成）
 * - 难度系统（简单/普通/困难/地狱）
 * - 游戏状态机（IDLE → PLAYING → PAUSED → ENDED）
 * - 音效管理（正确/错误/完成音效）
 * - 动画调度（进入/退出动画队列）
 * - 通用游戏 UI 渲染
 * - 排行榜接口
 *
 * @module GameEngine
 * @author English Learning Platform
 * @version 1.0.0
 */
var GameEngine = (function() {
    'use strict';

    /* ==================== 常量定义 ==================== */

    /** 游戏状态枚举 */
    var GameState = {
        IDLE: 'idle',           // 空闲状态，等待开始
        PLAYING: 'playing',     // 游戏进行中
        PAUSED: 'paused',       // 暂停状态
        ENDED: 'ended'          // 游戏结束
    };

    /** 难度等级枚举 */
    var DifficultyLevel = {
        EASY: 'easy',           // 简单
        NORMAL: 'normal',       // 普通
        HARD: 'hard',           // 困难
        HELL: 'hell'            // 地狱
    };

    /** 难度配置映射表 */
    var DIFFICULTY_CONFIG = {
        easy: {
            name: '简单',
            timeMultiplier: 1.5,      // 时间加成倍率
            scoreMultiplier: 1.0,     // 分数倍率
            hintLimit: 5,             // 提示次数上限
            errorPenalty: 0,          // 错误扣分
            description: '适合初学者，时间充裕'
        },
        normal: {
            name: '普通',
            timeMultiplier: 1.2,
            scoreMultiplier: 1.3,
            hintLimit: 3,
            errorPenalty: 5,
            description: '标准难度，平衡挑战'
        },
        hard: {
            name: '困难',
            timeMultiplier: 1.0,
            scoreMultiplier: 1.8,
            hintLimit: 2,
            errorPenalty: 10,
            description: '高手挑战，时间紧迫'
        },
        hell: {
            name: '地狱',
            timeMultiplier: 0.8,
            scoreMultiplier: 2.5,
            hintLimit: 1,
            errorPenalty: 15,
            description: '极限挑战，只有强者能生存'
        }
    };

    /** 音效类型枚举 */
    var SoundType = {
        CORRECT: 'correct',     // 正确答案音效
        WRONG: 'wrong',         // 错误答案音效
        COMPLETE: 'complete',   // 完成关卡音效
        TIMEOUT: 'timeout',     // 超时音效
        CLICK: 'click',         // 点击音效
        COMBO: 'combo'          // 连击音效
    };

    /** 动画类型枚举 */
    var AnimationType = {
        ENTER: 'enter',         // 进入动画
        EXIT: 'exit',           // 退出动画
        SUCCESS: 'success',     // 成功动画
        FAILURE: 'failure',     // 失败动画
        COMBO: 'combo'          // 连击动画
    };

    /* ==================== 内部状态 ==================== */

    /** 当前游戏状态 */
    var _state = GameState.IDLE;

    /** 当前难度等级 */
    var _difficulty = DifficultyLevel.NORMAL;

    /** 计时器相关状态 */
    var _timerState = {
        duration: 60,              // 总时长（秒）
        remaining: 60,             // 剩余时间（秒）
        elapsed: 0,                // 已用时间（秒）
        isCountdown: true,         // 是否为倒计时模式
        timerId: null,             // 定时器ID
        tickInterval: 1000,        // 计时间隔（毫秒）
        startTime: null,           // 开始时间戳
        pausedTime: 0,             // 暂停累计时间
        lastTickTime: null         // 上次tick时间戳
    };

    /** 得分系统状态 */
    var _scoreState = {
        baseScore: 0,              // 基础得分
        comboCount: 0,             // 当前连击数
        maxCombo: 0,               // 最大连击数
        timeBonus: 0,              // 时间奖励分
        totalScore: 0,             // 总分
        correctCount: 0,           // 正确次数
        wrongCount: 0,             // 错误次数
        comboBonusRate: 0.1        // 连击加成比例（每连击+10%）
    };

    /** 生命值系统 */
    var _livesState = {
        maxLives: 3,               // 最大生命值
        currentLives: 3,           // 当前生命值
        enabled: false             // 是否启用生命值
    };

    /** 关卡信息 */
    var _levelInfo = {
        currentLevel: 1,           // 当前关卡
        maxLevel: 10,              // 最大关卡
        levelName: '',             // 关卡名称
        levelProgress: 0           // 关卡进度 (0-100)
    };

    /** 动画队列 */
    var _animationQueue = [];
    var _isAnimating = false;

    /** 音效缓存 */
    var _soundCache = {};

    /** 回调函数集合 */
    var _callbacks = {
        onStateChange: null,       // 状态变化回调
        onTimerTick: null,         // 计时器回调
        onScoreChange: null,       // 分数变化回调
        onGameOver: null,          // 游戏结束回调
        onLevelComplete: null,     // 关卡完成回调
        onError: null              // 错误回调
    };

    /** 统计数据 */
    var _statistics = {
        gamesPlayed: 0,
        totalPlayTime: 0,
        bestScore: 0,
        averageScore: 0,
        history: []
    };

    /** DOM容器引用 */
    var _container = null;

    /** 配置覆盖项 */
    var _configOverrides = {};

    /* ==================== 初始化方法 ==================== */

    /**
     * 初始化游戏引擎
     * @param {Object} options - 初始化选项
     * @param {HTMLElement|string} options.container - 游戏容器元素或选择器
     * @param {string} [options.difficulty='normal'] - 初始难度
     * @param {number} [options.duration=60] - 游戏时长（秒）
     * @param {boolean} [options.isCountdown=true] - 是否倒计时模式
     * @param {number} [options.maxLives=3] - 最大生命值
     * @param {boolean} [options.enableLives=false] - 是否启用生命值
     * @param {Object} [options.callbacks] - 回调函数集合
     * @returns {GameEngine} 引擎实例（支持链式调用）
     */
    function init(options) {
        options = options || {};

        // 解析容器
        if (typeof options.container === 'string') {
            _container = document.querySelector(options.container);
        } else if (options.container instanceof HTMLElement) {
            _container = options.container;
        }

        if (!_container) {
            console.warn('[GameEngine] 未找到有效的游戏容器');
        }

        // 设置难度
        if (options.difficulty && DIFFICULTY_CONFIG[options.difficulty]) {
            _difficulty = options.difficulty;
        }

        // 设置计时器参数
        if (typeof options.duration === 'number') {
            _timerState.duration = options.duration;
            _timerState.remaining = options.duration;
        }
        if (typeof options.isCountdown === 'boolean') {
            _timerState.isCountdown = options.isCountdown;
        }

        // 设置生命值
        if (typeof options.maxLives === 'number') {
            _livesState.maxLives = options.maxLives;
            _livesState.currentLives = options.maxLives;
        }
        if (typeof options.enableLives === 'boolean') {
            _livesState.enabled = options.enableLives;
        }

        // 注册回调
        if (options.callbacks) {
            for (var key in options.callbacks) {
                if (options.callbacks.hasOwnProperty(key) && _callbacks.hasOwnProperty(key)) {
                    _callbacks[key] = options.callbacks[key];
                }
            }
        }

        // 应用配置覆盖
        applyConfigOverrides();

        // 重置所有状态到初始值
        resetAllStates();

        // 更新状态
        changeState(GameState.IDLE);

        return getPublicAPI();
    }

    /**
     * 应用来自 AppConfig 的配置覆盖
     */
    function applyConfigOverrides() {
        // 尝试从全局 AppConfig 获取游戏配置
        if (typeof AppConfig !== 'undefined' && AppConfig.get) {
            try {
                var gameConfig = AppConfig.get('games');
                if (gameConfig) {
                    _configOverrides = gameConfig;

                    // 应用全局配置
                    if (gameConfig.defaultDifficulty) {
                        _difficulty = gameConfig.defaultDifficulty;
                    }
                    if (gameConfig.defaultDuration) {
                        _timerState.duration = gameConfig.defaultDuration;
                        _timerState.remaining = gameConfig.defaultDuration;
                    }
                    if (gameConfig.soundEnabled !== undefined) {
                        _configOverrides.soundEnabled = gameConfig.soundEnabled;
                    }
                }
            } catch (e) {
                console.warn('[GameEngine] 读取AppConfig失败:', e.message);
            }
        }
    }

    /**
     * 重置所有内部状态
     */
    function resetAllStates() {
        _scoreState.baseScore = 0;
        _scoreState.comboCount = 0;
        _scoreState.maxCombo = 0;
        _scoreState.timeBonus = 0;
        _scoreState.totalScore = 0;
        _scoreState.correctCount = 0;
        _scoreState.wrongCount = 0;

        _timerState.remaining = _timerState.duration;
        _timerState.elapsed = 0;
        _timerState.timerId = null;
        _timerState.startTime = null;
        _timerState.pausedTime = 0;
        _timerState.lastTickTime = null;

        _livesState.currentLives = _livesState.maxLives;

        _levelInfo.currentLevel = 1;
        _levelInfo.levelProgress = 0;

        _animationQueue = [];
        _isAnimating = false;
    }

    /* ==================== 状态机管理 ==================== */

    /**
     * 改变游戏状态
     * @param {string} newState - 新状态
     */
    function changeState(newState) {
        var oldState = _state;
        if (oldState === newState) return;

        _state = newState;

        // 触发状态变化回调
        if (typeof _callbacks.onStateChange === 'function') {
            _callbacks.onStateChange({
                oldState: oldState,
                newState: newState,
                timestamp: Date.now()
            });
        }

        console.log('[GameEngine] 状态变更:', oldState, '->', newState);
    }

    /**
     * 获取当前游戏状态
     * @returns {string} 当前状态
     */
    function getState() {
        return _state;
    }

    /**
     * 检查是否处于指定状态
     * @param {string} state - 要检查的状态
     * @returns {boolean}
     */
    function isState(state) {
        return _state === state;
    }

    /**
     * 是否可以执行操作（仅在PLAYING状态下可操作）
     * @returns {boolean}
     */
    function canOperate() {
        return _state === GameState.PLAYING;
    }

    /* ==================== 生命周期方法 ==================== */

    /**
     * 开始游戏
     * @returns {GameEngine}
     */
    function start() {
        if (_state === GameState.PLAYING) {
            console.warn('[GameEngine] 游戏已在运行中');
            return getPublicAPI();
        }

        resetAllStates();
        changeState(GameState.PLAYING);

        // 启动计时器
        startTimer();

        // 播放背景提示音（可选）
        playSound(SoundType.CLICK);

        console.log('[GameEngine] 游戏开始，难度:', getDifficultyName());
        return getPublicAPI();
    }

    /**
     * 暂停游戏
     * @returns {GameEngine}
     */
    function pause() {
        if (_state !== GameState.PLAYING) {
            console.warn('[GameEngine] 只有在游戏中才能暂停');
            return getPublicAPI();
        }

        changeState(GameState.PAUSED);
        pauseTimer();

        console.log('[GameEngine] 游戏已暂停');
        return getPublicAPI();
    }

    /**
     * 恢复游戏
     * @returns {GameEngine}
     */
    function resume() {
        if (_state !== GameState.PAUSED) {
            console.warn('[GameEngine] 只有暂停状态才能恢复');
            return getPublicAPI();
        }

        changeState(GameState.PLAYING);
        resumeTimer();

        console.log('[GameEngine] 游戏已恢复');
        return getPublicAPI();
    }

    /**
     * 结束游戏
     * @param {Object} [result] - 结束结果信息
     * @returns {GameEngine}
     */
    function end(result) {
        result = result || {};

        // 停止计时器
        stopTimer();

        // 计算最终分数
        calculateFinalScore();

        // 更新统计数据
        updateStatistics(result);

        changeState(GameState.ENDED);

        // 触发结束回调
        if (typeof _callbacks.onGameOver === 'function') {
            _callbacks.onGameOver({
                score: _scoreState.totalScore,
                combo: _scoreState.maxCombo,
                correct: _scoreState.correctCount,
                wrong: _scoreState.wrongCount,
                timeUsed: _timerState.elapsed,
                level: _levelInfo.currentLevel,
                difficulty: _difficulty,
                result: result.success || _scoreState.totalScore > 0 ? 'win' : 'lose',
                timestamp: Date.now()
            });
        }

        // 播放结束音效
        if (result.success || _scoreState.totalScore > 0) {
            playSound(SoundType.COMPLETE);
        } else {
            playSound(SoundType.TIMEOUT);
        }

        console.log('[GameEngine] 游戏结束，最终得分:', _scoreState.totalScore);
        return getPublicAPI();
    }

    /**
     * 重新开始游戏
     * @returns {GameEngine}
     */
    function restart() {
        stopTimer();
        resetAllStates();
        changeState(GameState.IDLE);

        // 短暂延迟后自动开始
        setTimeout(function() {
            start();
        }, 100);

        return getPublicAPI();
    }

    /* ==================== 计时器系统 ==================== */

    /**
     * 启动计时器
     */
    function startTimer() {
        if (_timerState.timerId) {
            clearInterval(_timerState.timerId);
        }

        _timerState.startTime = Date.now();
        _timerState.lastTickTime = Date.now();

        // 根据难度调整实际时长
        var config = getCurrentDifficultyConfig();
        var adjustedDuration = Math.floor(
            _timerState.duration * config.timeMultiplier
        );

        if (_timerState.isCountdown) {
            _timerState.remaining = adjustedDuration;
        } else {
            _timerState.elapsed = 0;
        }

        _timerState.timerId = setInterval(onTimerTick, _timerState.tickInterval);
    }

    /**
     * 计时器每次触发
     */
    function onTimerTick() {
        if (_state !== GameState.PLAYING) return;

        var now = Date.now();

        if (_timerState.isCountdown) {
            _timerState.remaining -= 1;

            // 触发计时器回调
            if (typeof _callbacks.onTimerTick === 'function') {
                _callbacks.onTimerTick({
                    remaining: _timerState.remaining,
                    total: Math.floor(_timerState.duration * getCurrentDifficultyConfig().timeMultiplier),
                    percent: (_timerState.remaining / (
                        _timerState.duration * getCurrentDifficultyConfig().timeMultiplier
                    )) * 100
                });
            }

            // 超时处理
            if (_timerState.remaining <= 0) {
                _timerState.remaining = 0;
                handleTimeout();
            }
        } else {
            _timerState.elapsed += 1;

            if (typeof _callbacks.onTimerTick === 'function') {
                _callbacks.onTimerTick({
                    elapsed: _timerState.elapsed,
                    percent: (_timerState.elapsed / _timerState.duration) * 100
                });
            }

            // 正计时超时
            if (_timerState.elapsed >= _timerState.duration) {
                handleTimeout();
            }
        }

        _timerState.lastTickTime = now;
    }

    /**
     * 处理超时事件
     */
    function handleTimeout() {
        stopTimer();
        playSound(SoundType.TIMEOUT);
        end({ success: false, reason: 'timeout' });
    }

    /**
     * 暂停计时器
     */
    function pauseTimer() {
        if (_timerState.timerId) {
            clearInterval(_timerState.timerId);
            _timerState.timerId = null;
        }
        _timerState.pausedTime += Date.now() - (_timerState.lastTickTime || Date.now());
    }

    /**
     * 恢复计时器
     */
    function resumeTimer() {
        startTimer();
    }

    /**
     * 停止计时器
     */
    function stopTimer() {
        if (_timerState.timerId) {
            clearInterval(_timerState.timerId);
            _timerState.timerId = null;
        }
    }

    /**
     * 获取剩余时间
     * @returns {number} 剩余秒数
     */
    function getRemainingTime() {
        return _timerState.remaining;
    }

    /**
     * 获取已用时间
     * @returns {number} 已用秒数
     */
    function getElapsedTime() {
        return _timerState.elapsed;
    }

    /**
     * 格式化时间显示
     * @param {number} seconds - 秒数
     * @returns {string} 格式化后的时间字符串 MM:SS
     */
    function formatTime(seconds) {
        var mins = Math.floor(Math.abs(seconds) / 60);
        var secs = Math.floor(Math.abs(seconds) % 60);
        var prefix = seconds < 0 ? '-' : '';
        return prefix +
            (mins < 10 ? '0' : '') + mins + ':' +
            (secs < 10 ? '0' : '') + secs;
    }

    /**
     * 设置计时器时长
     * @param {number} seconds - 时长（秒）
     */
    function setDuration(seconds) {
        _timerState.duration = seconds;
        if (_state === GameState.IDLE) {
            _timerState.remaining = seconds;
        }
    }

    /* ==================== 得分系统 ==================== */

    /**
     * 添加基础得分
     * @param {number} points - 得分点数
     * @returns {number} 实际获得分数（含加成）
     */
    function addScore(points) {
        if (!canOperate()) return 0;

        points = points || 10; // 默认每题10分

        _scoreState.correctCount++;
        _scoreState.comboCount++;

        // 更新最大连击
        if (_scoreState.comboCount > _scoreState.maxCombo) {
            _scoreState.maxCombo = _scoreState.comboCount;
        }

        // 计算连击加成
        var comboMultiplier = 1 + (_scoreState.comboCount - 1) * _scoreState.comboBonusRate;
        // 难度倍率
        var difficultyMultiplier = getCurrentDifficultyConfig().scoreMultiplier;

        // 最终得分 = 基础分 x 连击倍率 x 难度倍率
        var finalPoints = Math.floor(points * comboMultiplier * difficultyMultiplier);

        _scoreState.baseScore += finalPoints;
        _scoreState.totalScore = _scoreState.baseScore + _scoreState.timeBonus;

        // 连击音效
        if (_scoreState.comboCount >= 3) {
            playSound(SoundType.COMBO);
        } else {
            playSound(SoundType.CORRECT);
        }

        // 连击动画
        if (_scoreState.comboCount >= 2) {
            queueAnimation(AnimationType.COMBO, {
                count: _scoreState.comboCount
            });
        }

        // 触发分数变化回调
        if (typeof _callbacks.onScoreChange === 'function') {
            _callbacks.onScoreChange({
                baseScore: _scoreState.baseScore,
                totalScore: _scoreState.totalScore,
                combo: _scoreState.comboCount,
                added: finalPoints
            });
        }

        return finalPoints;
    }

    /**
     * 处理错误答案
     * @param {number} [penalty] - 扣分值
     */
    function addError(penalty) {
        if (!canOperate()) return;

        penalty = penalty || getCurrentDifficultyConfig().errorPenalty;

        _scoreState.wrongCount++;
        _scoreState.comboCount = 0; // 重置连击

        // 扣分
        if (penalty > 0 && _scoreState.baseScore >= penalty) {
            _scoreState.baseScore -= penalty;
        } else if (penalty > 0) {
            _scoreState.baseScore = 0;
        }

        _scoreState.totalScore = _scoreState.baseScore + _scoreState.timeBonus;

        // 扣除生命值
        if (_livesState.enabled && _livesState.currentLives > 0) {
            _livesState.currentLives--;
            if (_livesState.currentLives <= 0) {
                end({ success: false, reason: 'no_lives' });
                return;
            }
        }

        playSound(SoundType.WRONG);
        queueAnimation(AnimationType.FAILURE);

        if (typeof _callbacks.onScoreChange === 'function') {
            _callbacks.onScoreChange({
                baseScore: _scoreState.baseScore,
                totalScore: _scoreState.totalScore,
                combo: 0,
                added: -penalty
            });
        }
    }

    /**
     * 计算时间奖励分
     * @returns {number} 时间奖励分
     */
    function calculateTimeBonus() {
        if (_timerState.isCountdown && _timerState.remaining > 0) {
            // 剩余时间越多，奖励越高
            var ratio = _timerState.remaining / (
                _timerState.duration * getCurrentDifficultyConfig().timeMultiplier
            );
            _scoreState.timeBonus = Math.floor(ratio * ratio * 100 * getCurrentDifficultyConfig().scoreMultiplier);
        } else if (!_timerState.isCountdown) {
            // 正计时模式：用的时间越少，奖励越高
            var elapsedRatio = _timerState.elapsed / _timerState.duration;
            if (elapsedRatio < 1) {
                _scoreState.timeBonus = Math.floor((1 - elapsedRatio) * 50 * getCurrentDifficultyConfig().scoreMultiplier);
            }
        }

        _scoreState.totalScore = _scoreState.baseScore + _scoreState.timeBonus;
        return _scoreState.timeBonus;
    }

    /**
     * 计算最终得分
     * @returns {number} 最终总分
     */
    function calculateFinalScore() {
        calculateTimeBonus();
        return _scoreState.totalScore;
    }

    /**
     * 获取当前得分
     * @returns {Object} 得分详情对象
     */
    function getScore() {
        return {
            baseScore: _scoreState.baseScore,
            totalScore: _scoreState.totalScore,
            combo: _scoreState.comboCount,
            maxCombo: _scoreState.maxCombo,
            timeBonus: _scoreState.timeBonus,
            correct: _scoreState.correctCount,
            wrong: _scoreState.wrongCount
        };
    }

    /**
     * 获取当前连击数
     * @returns {number}
     */
    function getCombo() {
        return _scoreState.comboCount;
    }

    /* ==================== 难度系统 ==================== */

    /**
     * 设置难度等级
     * @param {string} level - 难度等级
     * @returns {GameEngine}
     */
    function setDifficulty(level) {
        if (DIFFICULTY_CONFIG[level]) {
            _difficulty = level;
            console.log('[GameEngine] 难度设置为:', getDifficultyName());
        } else {
            console.warn('[GameEngine] 无效的难度等级:', level);
        }
        return getPublicAPI();
    }

    /**
     * 获取当前难度等级
     * @returns {string}
     */
    function getDifficulty() {
        return _difficulty;
    }

    /**
     * 获取当前难度名称
     * @returns {string}
     */
    function getDifficultyName() {
        var config = getCurrentDifficultyConfig();
        return config ? config.name : '未知';
    }

    /**
     * 获取当前难度完整配置
     * @returns {Object}
     */
    function getCurrentDifficultyConfig() {
        return DIFFICULTY_CONFIG[_difficulty] || DIFFICULTY_CONFIG.normal;
    }

    /**
     * 获取所有可用难度列表
     * @returns {Array}
     */
    function getAvailableDifficulties() {
        var list = [];
        for (var key in DifficultyLevel) {
            if (DifficultyLevel.hasOwnProperty(key)) {
                var levelKey = DifficultyLevel[key];
                list.push({
                    key: levelKey,
                    name: DIFFICULTY_CONFIG[levelKey].name,
                    description: DIFFICULTY_CONFIG[levelKey].description
                });
            }
        }
        return list;
    }

    /* ==================== 生命值系统 ==================== */

    /**
     * 设置最大生命值
     * @param {number} lives - 生命值数量
     */
    function setMaxLives(lives) {
        _livesState.maxLives = lives;
        _livesState.currentLives = Math.min(_livesState.currentLives, lives);
    }

    /**
     * 获取当前生命值
     * @returns {Object} 生命值信息
     */
    function getLives() {
        return {
            current: _livesState.currentLives,
            max: _livesState.maxLives,
            enabled: _livesState.enabled
        };
    }

    /**
     * 启用/禁用生命值系统
     * @param {boolean} enabled
     */
    function setLivesEnabled(enabled) {
        _livesState.enabled = enabled;
    }

    /* ==================== 关卡系统 ==================== */

    /**
     * 设置当前关卡
     * @param {number} level - 关卡号
     * @param {string} [name] - 关卡名称
     */
    function setLevel(level, name) {
        _levelInfo.currentLevel = level;
        if (name) {
            _levelInfo.levelName = name;
        }
        _levelInfo.levelProgress = 0;
    }

    /**
     * 更新关卡进度
     * @param {number} progress - 进度百分比 (0-100)
     */
    function setLevelProgress(progress) {
        _levelInfo.levelProgress = Math.min(100, Math.max(0, progress));
    }

    /**
     * 完成当前关卡
     */
    function completeLevel() {
        calculateTimeBonus();

        if (typeof _callbacks.onLevelComplete === 'function') {
            _callbacks.onLevelComplete({
                level: _levelInfo.currentLevel,
                score: _scoreState.totalScore,
                combo: _scoreState.maxCombo,
                timeUsed: _timerState.elapsed
            });
        }

        playSound(SoundType.COMPLETE);
        queueAnimation(AnimationType.SUCCESS);

        _levelInfo.currentLevel++;
        _levelInfo.levelProgress = 0;

        // 重置回合内状态但保留累计分数
        _scoreState.comboCount = 0;
    }

    /**
     * 获取关卡信息
     * @returns {Object}
     */
    function getLevelInfo() {
        return {
            current: _levelInfo.currentLevel,
            max: _levelInfo.maxLevel,
            name: _levelInfo.levelName,
            progress: _levelInfo.levelProgress
        };
    }

    /* ==================== 音效管理 ==================== */

    /**
     * 播放音效
     * @param {string} type - 音效类型
     * @param {Object} [options] - 播放选项
     */
    function playSound(type, options) {
        options = options || {};

        // 检查是否禁用音效
        if (_configOverrides.soundEnabled === false) return;
        if (options.muted) return;

        try {
            // 尝试使用 Web Audio API 或 Audio 元素
            var soundUrl = getSoundUrl(type);
            if (soundUrl) {
                var audio = new Audio(soundUrl);
                audio.volume = options.volume || 0.7;
                audio.play().catch(function(e) {
                    // 静默处理自动播放策略限制
                });
            }
        } catch (e) {
            // 音效播放失败不影响游戏逻辑
            console.debug('[GameEngine] 音效播放失败:', type);
        }
    }

    /**
     * 获取音效文件URL
     * @param {string} type - 音效类型
     * @returns {string|null} 音效URL
     */
    function getSoundUrl(type) {
        var soundMap = {
            correct: 'assets/sounds/correct.mp3',
            wrong: 'assets/sounds/wrong.mp3',
            complete: 'assets/sounds/complete.mp3',
            timeout: 'assets/sounds/timeout.mp3',
            click: 'assets/sounds/click.mp3',
            combo: 'assets/sounds/combo.mp3'
        };
        return soundMap[type] || null;
    }

    /**
     * 预加载音效资源
     */
    function preloadSounds() {
        var types = ['correct', 'wrong', 'complete', 'timeout', 'click', 'combo'];
        for (var i = 0; i < types.length; i++) {
            try {
                var url = getSoundUrl(types[i]);
                if (url) {
                    var audio = new Audio(url);
                    audio.preload = 'auto';
                    _soundCache[types[i]] = audio;
                }
            } catch (e) {
                // 忽略预加载错误
            }
        }
    }

    /* ==================== 动画调度系统 ==================== */

    /**
     * 将动画加入队列
     * @param {string} type - 动画类型
     * @param {Object} [data] - 动画数据
     */
    function queueAnimation(type, data) {
        _animationQueue.push({
            type: type,
            data: data || {},
            timestamp: Date.now()
        });

        if (!_isAnimating) {
            processAnimationQueue();
        }
    }

    /**
     * 处理动画队列
     */
    function processAnimationQueue() {
        if (_animationQueue.length === 0) {
            _isAnimating = false;
            return;
        }

        _isAnimating = true;
        var anim = _animationQueue.shift();

        executeAnimation(anim.type, anim.data, function() {
            processAnimationQueue();
        });
    }

    /**
     * 执行单个动画
     * @param {string} type - 动画类型
     * @param {Object} data - 动画数据
     * @param {Function} callback - 完成回调
     */
    function executeAnimation(type, data, callback) {
        var duration = 300; // 默认动画时长

        switch (type) {
            case AnimationType.SUCCESS:
                duration = 500;
                showFloatingText('+正确!', 'success');
                break;
            case AnimationType.FAILURE:
                duration = 300;
                showFloatingText('错误', 'error');
                break;
            case AnimationType.COMBO:
                duration = 600;
                showFloatingText(data.count + ' 连击!', 'combo');
                break;
            case AnimationType.ENTER:
                duration = 400;
                break;
            case AnimationType.EXIT:
                duration = 300;
                break;
            default:
                duration = 200;
        }

        setTimeout(callback, duration);
    }

    /**
     * 显示飘字效果
     * @param {string} text - 显示文本
     * @param {string} className - CSS类名
     */
    function showFloatingText(text, className) {
        if (!_container) return;

        var el = document.createElement('div');
        el.className = 'game-floating-text ' + (className || '');
        el.textContent = text;
        el.style.cssText =
            'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);' +
            'font-size:24px;font-weight:bold;z-index:1000;' +
            'pointer-events:none;animation:floatUp 0.8s ease-out forwards;';

        // 根据类型设置颜色
        if (className === 'success') el.style.color = '#4caf50';
        else if (className === 'error') el.style.color = '#f44336';
        else if (className === 'combo') el.style.color = '#ff9800';

        _container.appendChild(el);

        // 自动移除
        setTimeout(function() {
            if (el.parentNode) {
                el.parentNode.removeChild(el);
            }
        }, 800);
    }

    /* ==================== UI 渲染方法 ==================== */

    /**
     * 渲染通用游戏UI面板
     * @param {Object} options - 渲染选项
     * @returns {string} HTML字符串
     */
    function renderGamePanel(options) {
        options = options || {};
        var showTimer = options.showTimer !== false;
        var showScore = options.showScore !== false;
        var showLives = options.showLives !== false;
        var showLevel = options.showLevel || false;
        var showCombo = options.showCombo || false;
        var showDifficulty = options.showDifficulty || false;

        var html = '<div class="game-panel">';

        // 顶栏区域
        html += '<div class="game-panel-top">';

        // 左侧：难度和关卡
        html += '<div class="game-panel-left">';
        if (showDifficulty) {
            html += '<span class="game-difficulty-badge difficulty-' + _difficulty + '">' +
                getDifficultyName() + '</span>';
        }
        if (showLevel) {
            html += '<span class="game-level-badge">第' + _levelInfo.currentLevel + '关</span>';
        }
        html += '</div>';

        // 中间：得分
        if (showScore) {
            html += '<div class="game-panel-center">';
            html += '<div class="game-score-display">';
            html += '<span class="score-label">得分</span>';
            html += '<span class="score-value" id="game-score-value">' + _scoreState.totalScore + '</span>';
            if (showCombo && _scoreState.comboCount > 0) {
                html += '<span class="combo-display">' + _scoreState.comboCount + 'x</span>';
            }
            html += '</div>';
            html += '</div>';
        }

        // 右侧：计时器和生命值
        html += '<div class="game-panel-right">';
        if (showTimer) {
            var timeDisplay = _timerState.isCountdown ?
                formatTime(_timerState.remaining) :
                formatTime(_timerState.elapsed);
            var timeClass = _timerState.remaining <= 10 && _timerState.isCountdown ?
                ' timer-warning' : '';
            html += '<div class="game-timer-display' + timeClass + '">';
            html += '<span class="timer-icon">&#9201;</span>';
            html += '<span class="timer-value" id="game-timer-value">' + timeDisplay + '</span>';
            html += '</div>';
        }
        if (showLives && _livesState.enabled) {
            html += renderLivesDisplay();
        }
        html += '</div>'; // panel-right

        html += '</div>'; // panel-top

        // 进度条（可选）
        if (options.showProgress) {
            html += '<div class="game-progress-bar">';
            html += '<div class="progress-fill" style="width:' + _levelInfo.levelProgress + '%"></div>';
            html += '</div>';
        }

        html += '</div>'; // game-panel

        return html;
    }

    /**
     * 渲染生命值显示
     * @returns {string} HTML字符串
     */
    function renderLivesDisplay() {
        var html = '<div class="game-lives-display">';
        for (var i = 0; i < _livesState.maxLives; i++) {
            var isActive = i < _livesState.currentLives;
            html += '<span class="life-heart ' + (isActive ? 'active' : 'lost') + '">' +
                (isActive ? '&#9829;' : '&#9825;') + '</span>';
        }
        html += '</div>';
        return html;
    }

    /**
     * 渲染游戏结束界面
     * @param {Object} result - 结果数据
     * @returns {string} HTML字符串
     */
    function renderGameOverScreen(result) {
        result = result || {};
        var isWin = result.result === 'win';

        var html = '<div class="game-over-screen ' + (isWin ? 'win' : 'lose') + '">';
        html += '<div class="game-over-content">';
        html += '<h2 class="game-over-title">' + (isWin ? '恭喜过关!' : '游戏结束') + '</h2>';

        // 分数展示
        html += '<div class="final-score-section">';
        html += '<div class="final-score-big">' + (result.score || _scoreState.totalScore) + '</div>';
        html += '<div class="score-breakdown">';
        html += '<div class="breakdown-item"><span>基础分</span><span>' +
            (_scoreState.baseScore || 0) + '</span></div>';
        html += '<div class="breakdown-item"><span>时间奖励</span><span>+' +
            (_scoreState.timeBonus || 0) + '</span></div>';
        html += '<div class="breakdown-item"><span>最大连击</span><span>' +
            (_scoreState.maxCombo || 0) + 'x</span></div>';
        html += '</div>';
        html += '</div>';

        // 统计数据
        html += '<div class="game-stats-grid">';
        html += '<div class="stat-item"><span class="stat-label">正确</span>' +
            '<span class="stat-value correct">' + (_scoreState.correctCount || 0) + '</span></div>';
        html += '<div class="stat-item"><span class="stat-label">错误</span>' +
            '<span class="stat-value wrong">' + (_scoreState.wrongCount || 0) + '</span></div>';
        html += '<div class="stat-item"><span class="stat-label">用时</span>' +
            '<span class="stat-value">' + formatTime(result.timeUsed || _timerState.elapsed) + '</span></div>';
        html += '<div class="stat-item"><span class="stat-label">难度</span>' +
            '<span class="stat-value">' + getDifficultyName() + '</span></div>';
        html += '</div>';

        // 操作按钮
        html += '<div class="game-over-actions">';
        html += '<button class="btn btn-restart" onclick="GameEngine.restart()">再来一局</button>';
        html += '<button class="btn btn-home" onclick="GameEngine.goBack()">返回首页</button>';
        html += '</div>';

        html += '</div>'; // content
        html += '</div>'; // screen

        return html;
    }

    /**
     * 渲染暂停界面
     * @returns {string} HTML字符串
     */
    function renderPauseScreen() {
        var html = '<div class="game-pause-overlay">';
        html += '<div class="pause-content">';
        html += '<h2>游戏已暂停</h2>';
        html += '<div class="pause-info">';
        html += '<p>当前得分: <strong>' + _scoreState.totalScore + '</strong></p>';
        html += '<p>当前连击: <strong>' + _scoreState.comboCount + 'x</strong></p>';
        html += '</div>';
        html += '<div class="pause-actions">';
        html += '<button class="btn btn-primary" onclick="GameEngine.resume()">继续游戏</button>';
        html += '<button class="btn btn-secondary" onclick="GameEngine.end({reason:\'quit\'})">退出游戏</button>';
        html += '</div>';
        html += '</div>';
        html += '</div>';
        return html;
    }

    /**
     * 渲染难度选择界面
     * @returns {string} HTML字符串
     */
    function renderDifficultySelector() {
        var difficulties = getAvailableDifficulties();
        var html = '<div class="difficulty-selector">';
        html += '<h3>选择难度</h3>';
        html += '<div class="difficulty-options">';

        for (var i = 0; i < difficulties.length; i++) {
            var d = difficulties[i];
            var isActive = d.key === _difficulty;
            html += '<div class="difficulty-option ' + d.key + (isActive ? ' active' : '') + '" ';
            html += 'data-difficulty="' + d.key + '" onclick="GameEngine.setDifficulty(\'' + d.key + '\')">';
            html += '<span class="diff-name">' + d.name + '</span>';
            html += '<span class="diff-desc">' + d.description + '</span>';
            html += '<span class="diff-multiplier">分数 x' +
                DIFFICULTY_CONFIG[d.key].scoreMultiplier + '</span>';
            html += '</div>';
        }

        html += '</div>';
        html += '</div>';
        return html;
    }

    /**
     * 更新UI中的实时数据显示
     */
    function updateUI() {
        // 更新分数显示
        var scoreEl = document.getElementById('game-score-value');
        if (scoreEl) {
            scoreEl.textContent = _scoreState.totalScore;
        }

        // 更新计时器显示
        var timerEl = document.getElementById('game-timer-value');
        if (timerEl) {
            var timeStr = _timerState.isCountdown ?
                formatTime(_timerState.remaining) :
                formatTime(_timerState.elapsed);
            timerEl.textContent = timeStr;

            // 低时间警告样式
            var parent = timerEl.parentElement;
            if (parent) {
                if (_timerState.remaining <= 10 && _timerState.isCountdown) {
                    parent.classList.add('timer-warning');
                } else {
                    parent.classList.remove('timer-warning');
                }
            }
        }
    }

    /* ==================== 排行榜接口 ==================== */

    /**
     * 保存分数到排行榜
     * @param {string} gameType - 游戏类型标识
     * @param {Object} scoreData - 分数数据
     * @returns {boolean} 是否保存成功
     */
    function saveToLeaderboard(gameType, scoreData) {
        try {
            var storageKey = 'game_leaderboard_' + gameType;
            var leaderboard = JSON.parse(localStorage.getItem(storageKey) || '[]');

            var entry = {
                score: scoreData.score || _scoreState.totalScore,
                combo: scoreData.combo || _scoreState.maxCombo,
                difficulty: _difficulty,
                level: _levelInfo.currentLevel,
                date: new Date().toISOString(),
                correct: _scoreState.correctCount,
                wrong: _scoreState.wrongCount,
                timeUsed: _timerState.elapsed
            };

            leaderboard.push(entry);

            // 按分数排序，保留前100条
            leaderboard.sort(function(a, b) { return b.score - a.score; });
            if (leaderboard.length > 100) {
                leaderboard.length = 100;
            }

            localStorage.setItem(storageKey, JSON.stringify(leaderboard));
            return true;
        } catch (e) {
            console.error('[GameEngine] 保存排行榜失败:', e);
            return false;
        }
    }

    /**
     * 获取排行榜数据
     * @param {string} gameType - 游戏类型标识
     * @param {number} [limit=10] - 返回条数限制
     * @returns {Array} 排行榜数组
     */
    function getLeaderboard(gameType, limit) {
        limit = limit || 10;
        try {
            var storageKey = 'game_leaderboard_' + gameType;
            var leaderboard = JSON.parse(localStorage.getItem(storageKey) || '[]');
            return leaderboard.slice(0, limit);
        } catch (e) {
            console.error('[GameEngine] 读取排行榜失败:', e);
            return [];
        }
    }

    /**
     * 清空指定游戏的排行榜
     * @param {string} gameType - 游戏类型标识
     */
    function clearLeaderboard(gameType) {
        try {
            localStorage.removeItem('game_leaderboard_' + gameType);
        } catch (e) {
            console.error('[GameEngine] 清空排行榜失败:', e);
        }
    }

    /**
     * 获取最佳记录
     * @param {string} gameType - 游戏类型标识
     * @returns {Object|null} 最佳记录
     */
    function getBestRecord(gameType) {
        var board = getLeaderboard(gameType, 1);
        return board.length > 0 ? board[0] : null;
    }

    /* ==================== 统计系统 ==================== */

    /**
     * 更新游戏统计
     * @param {Object} result - 本次结果
     */
    function updateStatistics(result) {
        _statistics.gamesPlayed++;
        _statistics.totalPlayTime += _timerState.elapsed;

        if (_scoreState.totalScore > _statistics.bestScore) {
            _statistics.bestScore = _scoreState.totalScore;
        }

        // 计算平均分
        var totalScores = _statistics.history.reduce(function(sum, r) {
            return sum + r.score;
        }, _scoreState.totalScore);
        _statistics.averageScore = Math.floor(totalScores / _statistics.gamesPlayed);

        // 保存历史记录
        _statistics.history.push({
            score: _scoreState.totalScore,
            date: new Date().toISOString(),
            difficulty: _difficulty,
            result: result
        });

        // 只保留最近50条历史
        if (_statistics.history.length > 50) {
            _statistics.history = _statistics.history.slice(-50);
        }
    }

    /**
     * 获取统计数据
     * @returns {Object}
     */
    function getStatistics() {
        return {
            gamesPlayed: _statistics.gamesPlayed,
            totalPlayTime: _statistics.totalPlayTime,
            bestScore: _statistics.bestScore,
            averageScore: _statistics.averageScore
        };
    }

    /* ==================== 工具方法 ==================== */

    /**
     * 返回上一页/主页
     */
    function goBack() {
        if (typeof window !== 'undefined' && window.history && window.history.length > 1) {
            window.history.back();
        }
    }

    /**
     * 生成唯一ID
     * @returns {string}
     */
    function generateId() {
        return 'game_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 打乱数组顺序（Fisher-Yates算法）
     * @param {Array} array - 待打乱的数组
     * @returns {Array} 打乱后的新数组
     */
    function shuffle(array) {
        var arr = array.slice();
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var temp = arr[i];
            arr[i] = arr[j];
            arr[j] = temp;
        }
        return arr;
    }

    /**
     * 限制数值在范围内
     * @param {number} value - 输入值
     * @param {number} min - 最小值
     * @param {number} max - 最大值
     * @returns {number}
     */
    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    /**
     * 销毁引擎实例，释放资源
     */
    function destroy() {
        stopTimer();
        _animationQueue = [];
        _isAnimating = false;
        _callbacks = {
            onStateChange: null,
            onTimerTick: null,
            onScoreChange: null,
            onGameOver: null,
            onLevelComplete: null,
            onError: null
        };
        _container = null;
        changeState(GameState.IDLE);
        console.log('[GameEngine] 引擎已销毁');
    }

    /* ==================== 公共 API 构造 ==================== */

    /**
     * 构建并返回公共API对象
     * 所有子游戏模块通过继承此API来获得引擎能力
     * @returns {Object} 公共API
     */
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

            // 状态查询
            getState: getState,
            isState: isState,
            canOperate: canOperate,

            // 计时器
            getRemainingTime: getRemainingTime,
            getElapsedTime: getElapsedTime,
            formatTime: formatTime,
            setDuration: setDuration,

            // 得分
            addScore: addScore,
            addError: addError,
            getScore: getScore,
            getCombo: getCombo,

            // 难度
            setDifficulty: setDifficulty,
            getDifficulty: getDifficulty,
            getDifficultyName: getDifficultyName,
            getCurrentDifficultyConfig: getCurrentDifficultyConfig,
            getAvailableDifficulties: getAvailableDifficulties,

            // 生命值
            setMaxLives: setMaxLives,
            getLives: getLives,
            setLivesEnabled: setLivesEnabled,

            // 关卡
            setLevel: setLevel,
            setLevelProgress: setLevelProgress,
            completeLevel: completeLevel,
            getLevelInfo: getLevelInfo,

            // 音效
            playSound: playSound,
            preloadSounds: preloadSounds,

            // 动画
            queueAnimation: queueAnimation,
            showFloatingText: showFloatingText,

            // UI渲染
            renderGamePanel: renderGamePanel,
            renderGameOverScreen: renderGameOverScreen,
            renderPauseScreen: renderPauseScreen,
            renderDifficultySelector: renderDifficultySelector,
            renderLivesDisplay: renderLivesDisplay,
            updateUI: updateUI,

            // 排行榜
            saveToLeaderboard: saveToLeaderboard,
            getLeaderboard: getLeaderboard,
            clearLeaderboard: clearLeaderboard,
            getBestRecord: getBestRecord,

            // 统计
            getStatistics: getStatistics,

            // 工具
            goBack: goBack,
            generateId: generateId,
            shuffle: shuffle,
            clamp: clamp,

            // 常量暴露（供子类使用）
            GameState: GameState,
            DifficultyLevel: DifficultyLevel,
            SoundType: SoundType,
            AnimationType: AnimationType
        };
    }

    // 返回引擎单例
    return getPublicAPI();
})();
