/**
 * ============================================================================
 * SpeakingCore - 口语核心模块 (Speaking Core Module)
 * ============================================================================
 *
 * 功能概述：
 * - 口语练习会话管理（开始、暂停、恢复、结束）
 * - 口话题目库管理（按类别：日常生活/旅行/商务/学术/社交/面试/演讲）
 * - 练习计时器（倒计时模式和正计时模式）
 * - 会话状态机管理（空闲/准备中/口语中/回顾中）
 * - 自动保存会话数据到 localStorage
 * - 事件系统（on/off/emit）用于状态变更通知
 * - 统计数据：总练习时长、完成会话数、平均时长
 * - 题目搜索与筛选（按类别、难度、关键词）
 * - 录音模块和发音评分模块的集成接口
 *
 * 依赖：无外部依赖，纯原生 JavaScript 实现
 * 兼容性：ES5，支持 IE9+ 及现代浏览器
 *
 * @module SpeakingCore
 * @author English Learning Platform
 * @version 1.0.0
 * ============================================================================
 */
var SpeakingCore = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */

    /** 当前激活的口语会话 */
    var _currentSession = null;

    /** 会话状态枚举 */
    var SESSION_STATES = {
        IDLE: 'idle',           // 空闲状态
        PREPARING: 'preparing', // 准备中（选择题目后）
        SPEAKING: 'speaking',   // 口语练习中
        REVIEWING: 'reviewing'  // 回顾中（练习结束后查看结果）
    };

    /** 计时器状态 */
    var _timer = {
        mode: 'count-up',       // 计时模式: 'count-up' 正计时, 'count-down' 倒计时
        duration: 120,          // 倒计时总时长(秒)
        elapsed: 0,             // 已经过的时间(秒)
        remaining: 120,         // 剩余时间(秒)
        isRunning: false,       // 是否正在运行
        timerId: null,          // setInterval 引用
        startTime: null         // 开始时间戳
    };

    /** 配置项 */
    var _config = {
        storagePrefix: 'speaking_core_',
        defaultDuration: 120,            // 默认练习时长(秒)
        autoSaveInterval: 10000,         // 自动保存间隔(ms)
        maxHistoryCount: 100,            // 最大历史记录数
        recordingModule: null,            // 录音模块引用（可选集成）
        pronunciationModule: null         // 发音评分模块引用（可选集成）
    };

    /** 统计数据 */
    var _statistics = {
        totalPracticeTime: 0,     // 总练习时间(秒)
        sessionsCompleted: 0,     // 完成的会话数
        totalSessions: 0,         // 总会话数
        averageDuration: 0        // 平均时长(秒)
    };

    /** 自动保存定时器 */
    var _autoSaveTimer = null;

    /* ======================== 题目库数据 ======================== */

    /**
     * 内置口话题目库
     * 按类别分类：daily_life(日常生活)、travel(旅行)、business(商务)、
     * academic(学术)、social(社交)、interview(面试)、presentation(演讲)
     */
    var _topicBank = [
        // ---- 日常生活 (Daily Life) ----
        {
            id: 'sp001',
            category: 'daily_life',
            categoryName: '日常生活',
            title: 'Describe Your Daily Routine',
            description: '描述你的一天日常作息，包括起床、工作/学习、饮食和休息等。',
            difficulty: 'easy',
            difficultyLabel: '简单',
            suggestedDuration: 60,
            keywords: ['routine', 'schedule', 'habit', 'morning', 'evening'],
            sampleOutline: [
                'Start with when you usually wake up',
                'Describe your morning activities (breakfast, commute)',
                'Talk about work or school routine',
                'Mention evening activities and bedtime'
            ],
            tips: ['使用一般现在时', '加入时间表达词', '注意逻辑顺序']
        },
        {
            id: 'sp002',
            category: 'daily_life',
            categoryName: '日常生活',
            title: 'Talk About Your Hobbies',
            description: '介绍你的兴趣爱好，包括你为什么喜欢以及如何开始这项爱好的。',
            difficulty: 'easy',
            difficultyLabel: '简单',
            suggestedDuration: 90,
            keywords: ['hobby', 'interest', 'leisure', 'activity', 'enjoy'],
            sampleOutline: [
                'Introduce what your hobby is',
                'Explain how you started it',
                'Describe why you enjoy it',
                'Talk about how often you do it'
            ],
            tips: ['使用生动的形容词', '分享个人经历', '可以提到朋友或家人']
        },
        {
            id: 'sp003',
            category: 'daily_life',
            categoryName: '日常生活',
            title: 'Describe Your Favorite Food',
            description: '详细描述你最爱的食物，包括它的外观、味道、做法以及你对它的感情。',
            difficulty: 'easy',
            difficultyLabel: '简单',
            suggestedDuration: 60,
            keywords: ['food', 'taste', 'flavor', 'ingredient', 'cuisine'],
            sampleOutline: [
                'Name the food and where it comes from',
                'Describe its appearance and smell',
                'Explain the taste in detail',
                'Share a personal memory related to this food'
            ],
            tips: ['使用感官词汇', '适当使用比喻', '表达情感']
        },

        // ---- 旅行 (Travel) ----
        {
            id: 'sp004',
            category: 'travel',
            categoryName: '旅行',
            title: 'Describe a Memorable Trip',
            description: '讲述一次难忘的旅行经历，包括目的地、活动、感受和收获。',
            difficulty: 'medium',
            difficultyLabel: '中等',
            suggestedDuration: 120,
            keywords: ['travel', 'destination', 'adventure', 'experience', 'culture'],
            sampleOutline: [
                'Introduce where and when you went',
                'Describe the journey and arrival',
                'Highlight the most memorable activities',
                'Share what you learned from the trip'
            ],
            tips: ['使用过去时态', '按时间顺序叙述', '加入细节描写']
        },
        {
            id: 'sp005',
            category: 'travel',
            categoryName: '旅行',
            title: 'Give Travel Advice to a Foreigner Visiting Your Country',
            description: '为来你国家旅游的外国游客提供建议，包括文化礼仪、必去景点和注意事项。',
            difficulty: 'medium',
            difficultyLabel: '中等',
            suggestedDuration: 120,
            keywords: ['advice', 'culture', 'custom', 'recommendation', 'etiquette'],
            sampleOutline: [
                'Welcome the visitor warmly',
                'Suggest must-visit places',
                'Explain important cultural customs',
                'Give practical tips about transportation and food'
            ],
            tips: ['使用情态动词 should/must/can', '语气友好热情', '结构清晰']
        },
        {
            id: 'sp006',
            category: 'travel',
            categoryName: '旅行',
            title: 'Compare Two Places You Have Visited',
            description: '比较你去过的两个地方，从气候、文化、美食、风景等多个角度进行对比。',
            difficulty: 'hard',
            difficultyLabel: '困难',
            suggestedDuration: 150,
            keywords: ['compare', 'contrast', 'similar', 'different', 'preference'],
            sampleOutline: [
                'Introduce both places briefly',
                'Compare climate and geography',
                'Contrast culture and lifestyle',
                'Share which one you prefer and why'
            ],
            tips: ['使用比较级和最高级', '使用连接词如 however, on the other hand', '保持平衡的对比']
        },

        // ---- 商务 (Business) ----
        {
            id: 'sp007',
            category: 'business',
            categoryName: '商务英语',
            title: 'Introduce Yourself in a Business Setting',
            description: '在商务场合做自我介绍，包括职业背景、专业技能和工作目标。',
            difficulty: 'medium',
            difficultyLabel: '中等',
            suggestedDuration: 90,
            keywords: ['professional', 'background', 'skill', 'career', 'goal'],
            sampleOutline: [
                'Greet professionally and state your name',
                'Describe your current role and company',
                'Highlight key skills and achievements',
                'Express your professional goals'
            ],
            tips: ['保持正式但友好的语气', '突出核心竞争力', '简洁有力']
        },
        {
            id: 'sp008',
            category: 'business',
            categoryName: '商务英语',
            title: 'Present a Product or Service Idea',
            description: '向潜在投资者或客户介绍一个产品或服务创意，说明其价值和市场前景。',
            difficulty: 'hard',
            difficultyLabel: '困难',
            suggestedDuration: 180,
            keywords: ['product', 'service', 'innovation', 'market', 'value'],
            sampleOutline: [
                'Hook the audience with a problem statement',
                'Present your solution clearly',
                'Explain the unique value proposition',
                'Discuss market potential and next steps'
            ],
            tips: ['使用有说服力的语言', '包含数据和例子', '以行动号召结尾']
        },
        {
            id: 'sp009',
            category: 'business',
            categoryName: '商务英语',
            title: 'Handle a Customer Complaint Professionally',
            description: '模拟处理客户投诉的场景，展示专业的沟通技巧和问题解决能力。',
            difficulty: 'medium',
            difficultyLabel: '中等',
            suggestedDuration: 90,
            keywords: ['complaint', 'apology', 'solution', 'customer', 'service'],
            sampleOutline: [
                'Listen actively and acknowledge the issue',
                'Apologize sincerely without making excuses',
                'Offer a concrete solution',
                'Follow up to ensure satisfaction'
            ],
            tips: ['保持冷静和专业', '使用积极语言', '聚焦解决方案']
        },

        // ---- 学术 (Academic) ----
        {
            id: 'sp010',
            category: 'academic',
            categoryName: '学术交流',
            title: 'Explain a Concept from Your Field of Study',
            description: '用通俗易懂的语言解释你所学专业中的一个核心概念。',
            difficulty: 'hard',
            difficultyLabel: '困难',
            suggestedDuration: 150,
            keywords: ['concept', 'theory', 'explain', 'definition', 'example'],
            sampleOutline: [
                'Define the concept simply',
                'Provide background context',
                'Use an analogy or real-world example',
                'Explain its importance and applications'
            ],
            tips: ['避免过多术语', '使用类比帮助理解', '检查听众理解程度']
        },
        {
            id: 'sp011',
            category: 'academic',
            categoryName: '学术交流',
            title: 'Summarize an Article You Recently Read',
            description: '总结一篇你最近读过的文章或论文的主要观点和结论。',
            difficulty: 'medium',
            difficultyLabel: '中等',
            suggestedDuration: 120,
            keywords: ['summary', 'article', 'main idea', 'conclusion', 'argument'],
            sampleOutline: [
                'Introduce the article title and author',
                'State the main thesis or argument',
                'Summarize key supporting points',
                'Share your personal takeaways'
            ],
            tips: ['先概括再展开', '保持客观', '引用原文关键句']
        },
        {
            id: 'sp012',
            category: 'academic',
            categoryName: '学术交流',
            title: 'Participate in a Group Discussion About Technology',
            description: '参与关于科技影响的小组讨论，表达你的观点并回应他人意见。',
            difficulty: 'hard',
            difficultyLabel: '困难',
            suggestedDuration: 150,
            keywords: ['technology', 'impact', 'opinion', 'agree', 'disagree'],
            sampleOutline: [
                'State your position clearly',
                'Provide reasons and evidence',
                'Acknowledge counterarguments',
                'Propose a balanced conclusion'
            ],
            tips: ['使用辩论性语言', '尊重不同观点', '提供具体例证']
        },

        // ---- 社交 (Social) ----
        {
            id: 'sp013',
            category: 'social',
            categoryName: '社交对话',
            title: 'Make Small Talk at a Party',
            description: '模拟在派对上与陌生人闲聊的场景，展示社交技巧。',
            difficulty: 'easy',
            difficultyLabel: '简单',
            suggestedDuration: 60,
            keywords: ['party', 'conversation', 'casual', 'friendly', 'icebreaker'],
            sampleOutline: [
                'Start with a friendly greeting and introduction',
                'Ask open-ended questions',
                'Share something about yourself',
                'Gracefully end the conversation'
            ],
            tips: ['保持轻松愉快的氛围', '多提问少陈述', '注意肢体语言暗示']
        },
        {
            id: 'sp014',
            category: 'social',
            categoryName: '社交对话',
            title: 'Invite a Friend to an Event',
            description: '邀请朋友参加某个活动或聚会，说服对方接受邀请。',
            difficulty: 'easy',
            difficultyLabel: '简单',
            suggestedDuration: 60,
            keywords: ['invite', 'event', 'plan', 'fun', 'together'],
            sampleOutline: [
                'Greet your friend warmly',
                'Describe the event and why it is special',
                'Explain why you want them to come',
                'Confirm time and logistics'
            ],
            tips: ['表达真诚的热情', '强调对方的参与很重要', '给出具体信息']
        },
        {
            id: 'sp015',
            category: 'social',
            categoryName: '社交对话',
            title: 'Give Advice to a Friend Who Is Stressed',
            description: '给一位压力很大的朋友提供建议和支持，展现同理心和沟通技巧。',
            difficulty: 'medium',
            difficultyLabel: '中等',
            suggestedDuration: 90,
            keywords: ['stress', 'advice', 'support', 'relax', 'cope'],
            sampleOutline: [
                'Show empathy and listen first',
                'Validate their feelings',
                'Suggest practical coping strategies',
                'Offer ongoing support'
            ],
            tips: ['先倾听后建议', '避免说"你应该"', '提供多种选项']
        },

        // ---- 面试 (Interview) ----
        {
            id: 'sp016',
            category: 'interview',
            categoryName: '面试技巧',
            title: 'Answer "Tell Me About Yourself"',
            description: '回答面试中最常见的开场问题，做一个有吸引力的自我介绍。',
            difficulty: 'medium',
            difficultyLabel: '中等',
            suggestedDuration: 90,
            keywords: ['interview', 'self-introduction', 'strength', 'experience', 'goal'],
            sampleOutline: [
                'Present a brief professional summary',
                'Highlight relevant experience and skills',
                'Connect past achievements to this role',
                'Express enthusiasm for the opportunity'
            ],
            tips: ['控制在2分钟内', '聚焦与职位相关的内容', '准备一个引人入胜的故事']
        },
        {
            id: 'sp017',
            category: 'interview',
            categoryName: '面试技巧',
            title: 'Describe Your Greatest Achievement',
            description: '用STAR法则（情境-任务-行动-结果）描述你最大的成就。',
            difficulty: 'hard',
            difficultyLabel: '困难',
            suggestedDuration: 120,
            keywords: ['achievement', 'success', 'challenge', 'result', 'STAR'],
            sampleOutline: [
                'Set the situation and context',
                'Describe the task or challenge',
                'Detail the actions you took',
                'Present the measurable results'
            ],
            tips: ['量化成果', '突出个人贡献', '体现成长和学习']
        },
        {
            id: 'sp018',
            category: 'interview',
            categoryName: '面试技巧',
            title: 'Answer "What Is Your Weakness?"',
            description: '诚实但有策略地回答关于弱点的面试问题。',
            difficulty: 'hard',
            difficultyLabel: '困难',
            suggestedDuration: 90,
            keywords: ['weakness', 'improvement', 'self-awareness', 'growth', 'honest'],
            sampleOutline: [
                'Acknowledge a real but manageable weakness',
                'Explain how you identified it',
                'Describe steps you are taking to improve',
                'Show progress and results'
            ],
            tips: ['选择真实但不致命的弱点', '重点放在改进措施上', '避免"我太完美了"式的回答']
        },

        // ---- 演讲 (Presentation) ----
        {
            id: 'sp019',
            category: 'presentation',
            categoryName: '演讲表达',
            title: 'Give a Short Speech About Environmental Protection',
            description: '做一个3分钟的环保主题演讲，呼吁大家采取行动保护环境。',
            difficulty: 'hard',
            difficultyLabel: '困难',
            suggestedDuration: 180,
            keywords: ['environment', 'protection', 'action', 'sustainable', 'future'],
            sampleOutline: [
                'Open with a striking fact or question',
                'Explain the severity of environmental issues',
                'Present actionable solutions for individuals',
                'End with an inspiring call to action'
            ],
            tips: ['开头要抓人注意力', '使用修辞手法增强感染力', '结尾要有力']
        },
        {
            id: 'sp020',
            category: 'presentation',
            categoryName: '演讲表达',
            title: 'Persuade Others to Adopt a Healthy Lifestyle',
            description: '发表演讲说服他人采纳健康的生活方式，包括饮食、运动和心理健康。',
            difficulty: 'medium',
            difficultyLabel: '中等',
            suggestedDuration: 150,
            keywords: ['health', 'lifestyle', 'exercise', 'diet', 'wellness'],
            sampleOutline: [
                'Hook with health statistics or a story',
                'Identify common unhealthy habits',
                'Propose simple sustainable changes',
                'Motivate with benefits and success stories'
            ],
            tips: ['使用数据支撑论点', '建议要切实可行', '激发情感共鸣']
        }
    ];

    /* ======================== 工具函数 ======================== */

    /**
     * 生成唯一ID
     * @returns {string} 唯一标识符
     */
    function _generateId() {
        return 'sc_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 获取当前时间戳字符串
     * @returns {string} 格式化的时间字符串
     */
    function _getTimestamp() {
        var now = new Date();
        var y = now.getFullYear();
        var m = _padZero(now.getMonth() + 1);
        var d = _padZero(now.getDate());
        var h = _padZero(now.getHours());
        var min = _padZero(now.getMinutes());
        var s = _padZero(now.getSeconds());
        return y + '-' + m + '-' + d + ' ' + h + ':' + min + ':' + s;
    }

    /**
     * 数字补零
     * @param {number} num - 需要补零的数字
     * @returns {string} 补零后的字符串
     */
    function _padZero(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    /**
     * 格式化时间显示
     * @param {number} seconds - 秒数
     * @returns {string} 格式化后的时间字符串 MM:SS
     */
    function _formatTime(seconds) {
        if (!seconds || seconds < 0) seconds = 0;
        var m = Math.floor(seconds / 60);
        var s = Math.floor(seconds % 60);
        return _padZero(m) + ':' + _padZero(s);
    }

    /**
     * 格式化长时间显示 HH:MM:SS
     * @param {number} seconds - 秒数
     * @returns {string} 格式化后的时间字符串
     */
    function _formatTimeLong(seconds) {
        if (!seconds || seconds < 0) seconds = 0;
        var h = Math.floor(seconds / 3600);
        var m = Math.floor((seconds % 3600) / 60);
        var s = seconds % 60;
        if (h > 0) {
            return _padZero(h) + ':' + _padZero(m) + ':' + _padZero(s);
        }
        return _padZero(m) + ':' + _padZero(s);
    }

    /**
     * 本地存储读写封装
     * @param {string} key - 存储键名
     * @param {*} [value] - 存储值（不传则读取）
     * @returns {*} 读取时返回值，写入时无返回
     */
    function _storage(key, value) {
        var fullKey = _config.storagePrefix + key;
        if (value === undefined) {
            try {
                var data = localStorage.getItem(fullKey);
                return data ? JSON.parse(data) : null;
            } catch (e) {
                console.warn('SpeakingCore: 本地存储读取失败 - ' + key, e);
                return null;
            }
        } else {
            try {
                localStorage.setItem(fullKey, JSON.stringify(value));
            } catch (e) {
                console.warn('SpeakingCore: 本地存储写入失败 - ' + key, e);
            }
        }
    }

    /* ======================== 事件系统 ======================== */

    /** 事件监听器注册表 */
    var _listeners = {};

    /**
     * 注册事件监听器
     * @param {string} event - 事件名称
     * @param {Function} handler - 事件处理函数
     */
    function on(event, handler) {
        if (!_listeners[event]) {
            _listeners[event] = [];
        }
        _listeners[event].push(handler);
    }

    /**
     * 移除事件监听器
     * @param {string} event - 事件名称
     * @param {Function} [handler] - 要移除的处理函数（不传则移除全部）
     */
    function off(event, handler) {
        if (!_listeners[event]) return;
        if (!handler) {
            _listeners[event] = [];
        } else {
            var filtered = [];
            for (var i = 0; i < _listeners[event].length; i++) {
                if (_listeners[event][i] !== handler) {
                    filtered.push(_listeners[event][i]);
                }
            }
            _listeners[event] = filtered;
        }
    }

    /**
     * 触发事件
     * @private
     * @param {string} event - 事件名称
     * @param {*} data - 事件数据
     */
    function _emitEvent(event, data) {
        if (!_listeners[event]) return;
        for (var i = 0; i < _listeners[event].length; i++) {
            try {
                _listeners[event][i](data);
            } catch (e) {
                console.error('SpeakingCore 事件处理错误 [' + event + ']:', e);
            }
        }
    }

    /* ======================== 会话管理 ======================== */

    /**
     * 开始新的口语练习会话
     * @param {Object} options - 会话选项
     * @param {string} options.topicId - 题目ID
     * @param {string} [options.mode] - 计时模式: 'count-up' 或 'count-down'
     * @param {number} [options.duration] - 自定义练习时长(秒)
     * @returns {Object} 新创建的会话对象
     */
    function startSession(options) {
        options = options || {};

        // 如果已有活跃会话，先结束它
        if (_currentSession && _currentSession.state !== SESSION_STATES.IDLE &&
            _currentSession.state !== SESSION_STATES.REVIEWING) {
            endSession();
        }

        // 获取题目信息
        var topic = null;
        if (options.topicId) {
            topic = getTopicById(options.topicId);
            if (!topic) {
                console.error('SpeakingCore: 未找到题目 - ' + options.topicId);
                return null;
            }
        }

        // 设置计时参数
        var duration = options.duration || (topic ? topic.suggestedDuration : _config.defaultDuration);
        var mode = options.mode || 'count-up';

        // 创建新会话对象
        _currentSession = {
            id: _generateId(),
            topicId: options.topicId || null,
            topic: topic,
            state: SESSION_STATES.PREPARING,
            mode: mode,
            duration: duration,
            actualDuration: 0,
            startedAt: null,
            endedAt: null,
            notes: '',
            score: null,
            recordingId: null,
            pronunciationResult: null,
            createdAt: _getTimestamp()
        };

        // 初始化计时器
        _timer.mode = mode;
        _timer.duration = duration;
        _timer.elapsed = 0;
        _timer.remaining = duration;
        _timer.isRunning = false;

        // 触发会话创建事件
        _emitEvent('sessionCreated', _currentSession);

        return _currentSession;
    }

    /**
     * 准备完成后正式开始口语练习
     * @returns {boolean} 是否成功开始
     */
    function startSpeaking() {
        if (!_currentSession) {
            console.warn('SpeakingCore: 没有活跃的会话');
            return false;
        }

        if (_currentSession.state !== SESSION_STATES.PREPARING) {
            console.warn('SpeakingCore: 当前状态不允许开始 speaking，当前状态: ' + _currentSession.state);
            return false;
        }

        // 更新会话状态
        _currentSession.state = SESSION_STATES.SPEAKING;
        _currentSession.startedAt = _getTimestamp();

        // 启动计时器
        _startTimer();

        // 启动自动保存
        _startAutoSave();

        // 通知录音模块（如果已集成）
        if (_config.recordingModule && typeof _config.recordingModule.startRecording === 'function') {
            try {
                _config.recordingModule.startRecording();
            } catch (e) {
                console.warn('SpeakingCore: 录音模块启动失败', e);
            }
        }

        _emitEvent('speakingStarted', {
            session: _currentSession,
            timer: getTimerInfo()
        });

        return true;
    }

    /**
     * 暂停当前口语练习
     * @returns {boolean} 是否成功暂停
     */
    function pauseSession() {
        if (!_currentSession || _currentSession.state !== SESSION_STATES.SPEAKING) {
            console.warn('SpeakingCore: 当前没有正在进行的口语练习');
            return false;
        }

        // 暂停计时器
        _pauseTimer();

        // 暂停录音模块
        if (_config.recordingModule && typeof _config.recordingModule.pauseRecording === 'function') {
            try {
                _config.recordingModule.pauseRecording();
            } catch (e) {
                console.warn('SpeakingCore: 录音模块暂停失败', e);
            }
        }

        _emitEvent('sessionPaused', {
            session: _currentSession,
            timer: getTimerInfo()
        });

        return true;
    }

    /**
     * 恢复已暂停的口语练习
     * @returns {boolean} 是否成功恢复
     */
    function resumeSession() {
        if (!_currentSession || _currentSession.state !== SESSION_STATES.SPEAKING) {
            // 允许从暂停状态恢复（状态仍为 SPEAKING 但计时器停止）
            if (!_currentSession || !_timer.startTime) {
                console.warn('SpeakingCore: 没有可恢复的会话');
                return false;
            }
        }

        // 恢复计时器
        _resumeTimer();

        // 恢复录音模块
        if (_config.recordingModule && typeof _config.recordingModule.resumeRecording === 'function') {
            try {
                _config.recordingModule.resumeRecording();
            } catch (e) {
                console.warn('SpeakingCore: 录音模块恢复失败', e);
            }
        }

        _emitEvent('sessionResumed', {
            session: _currentSession,
            timer: getTimerInfo()
        });

        return true;
    }

    /**
     * 结束当前口语练习会话
     * @param {Object} [options] - 结束选项
     * @param {string} [options.notes] - 练习笔记
     * @param {number} [options.score] - 自评分数(0-100)
     * @returns {Object|null} 结束后的会话对象
     */
    function endSession(options) {
        options = options || {};

        if (!_currentSession) {
            console.warn('SpeakingCore: 没有活跃的会话可结束');
            return null;
        }

        // 停止计时器和自动保存
        _stopTimer();
        _stopAutoSave();

        // 停止录音模块并获取录音数据
        if (_config.recordingModule) {
            try {
                if (typeof _config.recordingModule.stopRecording === 'function') {
                    _config.recordingModule.stopRecording();
                }
                // 尝试获取最近录音的ID
                if (typeof _config.recordingModule.getLatestRecording === 'function') {
                    var latestRec = _config.recordingModule.getLatestRecording();
                    if (latestRec) {
                        _currentSession.recordingId = latestRec.id;
                    }
                }
            } catch (e) {
                console.warn('SpeakingCore: 录音模块操作失败', e);
            }
        }

        // 更新会话数据
        _currentSession.actualDuration = _timer.elapsed;
        _currentSession.endedAt = _getTimestamp();
        _currentSession.state = SESSION_STATES.REVIEWING;
        if (options.notes) _currentSession.notes = options.notes;
        if (options.score !== undefined) _currentSession.score = options.score;

        // 更新统计数据
        _updateStatistics(_currentSession);

        // 保存到历史记录
        _saveToHistory(_currentSession);

        // 持久化统计数据
        _storage('statistics', _statistics);

        _emitEvent('sessionEnded', {
            session: _currentSession,
            statistics: getStatistics()
        });

        return _currentSession;
    }

    /**
     * 获取当前会话
     * @returns {Object|null} 当前会话对象
     */
    function getCurrentSession() {
        return _currentSession;
    }

    /**
     * 获取当前会话状态
     * @returns {string} 状态字符串
     */
    function getSessionState() {
        return _currentSession ? _currentSession.state : SESSION_STATES.IDLE;
    }

    /**
     * 重置当前会话回到空闲状态
     */
    function resetSession() {
        _stopTimer();
        _stopAutoSave();
        _currentSession = null;
        _timer.elapsed = 0;
        _timer.remaining = _timer.duration;
        _timer.isRunning = false;
        _emitEvent('sessionReset');
    }

    /* ======================== 计时器管理 ======================== */

    /**
     * 启动计时器
     * @private
     */
    function _startTimer() {
        _stopTimer(); // 先清除已有的

        _timer.isRunning = true;
        _timer.startTime = Date.now();

        _timer.timerId = setInterval(function() {
            if (_timer.mode === 'count-up') {
                _timer.elapsed++;
                _emitEvent('timerTick', getTimerInfo());

                // 检查是否超过设定的最大时长
                if (_timer.duration > 0 && _timer.elapsed >= _timer.duration) {
                    _onTimerComplete();
                }
            } else if (_timer.mode === 'count-down') {
                _timer.elapsed++;
                _timer.remaining--;
                _emitEvent('timerTick', getTimerInfo());

                if (_timer.remaining <= 0) {
                    _onTimerComplete();
                }
            }
        }, 1000);
    }

    /**
     * 暂停计时器
     * @private
     */
    function _pauseTimer() {
        if (!_timer.isRunning) return;

        if (_timer.timerId) {
            clearInterval(_timer.timerId);
            _timer.timerId = null;
        }
        _timer.isRunning = false;

        // 记录已经过的时间
        if (_timer.startTime) {
            _timer.elapsed += Math.floor((Date.now() - _timer.startTime) / 1000);
            if (_timer.mode === 'count-down') {
                _timer.remaining = Math.max(0, _timer.duration - _timer.elapsed);
            }
        }
        _timer.startTime = null;
    }

    /**
     * 恢复计时器
     * @private
     */
    function _resumeTimer() {
        if (_timer.isRunning) return;

        _timer.isRunning = true;
        _timer.startTime = Date.now();

        _timer.timerId = setInterval(function() {
            if (_timer.mode === 'count-up') {
                _timer.elapsed++;
                _emitEvent('timerTick', getTimerInfo());

                if (_timer.duration > 0 && _timer.elapsed >= _timer.duration) {
                    _onTimerComplete();
                }
            } else if (_timer.mode === 'count-down') {
                _timer.elapsed++;
                _timer.remaining--;
                _emitEvent('timerTick', getTimerInfo());

                if (_timer.remaining <= 0) {
                    _onTimerComplete();
                }
            }
        }, 1000);
    }

    /**
     * 停止计时器
     * @private
     */
    function _stopTimer() {
        if (_timer.timerId) {
            clearInterval(_timer.timerId);
            _timer.timerId = null;
        }

        // 计算最终经过的时间
        if (_timer.isRunning && _timer.startTime) {
            _timer.elapsed += Math.floor((Date.now() - _timer.startTime) / 1000);
            if (_timer.mode === 'count-down') {
                _timer.remaining = Math.max(0, _timer.duration - _timer.elapsed);
            }
        }
        _timer.isRunning = false;
        _timer.startTime = null;
    }

    /**
     * 计时器完成回调（倒计时结束或达到正计时上限）
     * @private
     */
    function _onTimerComplete() {
        _stopTimer();
        _emitEvent('timerComplete', getTimerInfo());

        // 可以选择自动结束会话
        // 这里只触发事件，由调用者决定是否自动结束
    }

    /**
     * 获取计时器信息
     * @returns {Object} 计时器状态对象
     */
    function getTimerInfo() {
        var displayElapsed = _timer.elapsed;
        var displayRemaining = _timer.remaining;

        // 如果计时器正在运行，计算实时值
        if (_timer.isRunning && _timer.startTime) {
            var additional = Math.floor((Date.now() - _timer.startTime) / 1000);
            displayElapsed = _timer.elapsed + additional;
            if (_timer.mode === 'count-down') {
                displayRemaining = Math.max(0, _timer.duration - displayElapsed);
            }
        }

        return {
            mode: _timer.mode,
            duration: _timer.duration,
            elapsed: displayElapsed,
            remaining: displayRemaining,
            isRunning: _timer.isRunning,
            formattedElapsed: _formatTime(displayElapsed),
            formattedRemaining: _formatTime(displayRemaining),
            progress: _timer.duration > 0 ? (displayElapsed / _timer.duration) * 100 : 0
        };
    }

    /**
     * 手动设置计时器时长
     * @param {number} seconds - 时长(秒)
     */
    function setTimerDuration(seconds) {
        if (seconds && seconds > 0) {
            _timer.duration = seconds;
            _timer.remaining = seconds;
            if (!_timer.isRunning) {
                _timer.elapsed = 0;
            }
            _emitEvent('timerConfigChanged', getTimerInfo());
        }
    }

    /* ======================== 自动保存机制 ======================== */

    /**
     * 启动自动保存定时器
     * @private
     */
    function _startAutoSave() {
        _stopAutoSave();

        _autoSaveTimer = setInterval(function() {
            if (_currentSession && _currentSession.state === SESSION_STATES.SPEAKING) {
                _performAutoSave();
            }
        }, _config.autoSaveInterval);
    }

    /**
     * 停止自动保存定时器
     * @private
     */
    function _stopAutoSave() {
        if (_autoSaveTimer) {
            clearInterval(_autoSaveTimer);
            _autoSaveTimer = null;
        }
    }

    /**
     * 执行自动保存操作
     * @private
     */
    function _performAutoSave() {
        if (!_currentSession) return;

        var saveData = {
            sessionId: _currentSession.id,
            topicId: _currentSession.topicId,
            state: _currentSession.state,
            elapsed: _timer.elapsed,
            remaining: _timer.remaining,
            savedAt: _getTimestamp()
        };

        _storage('autosave', saveData);
        _emitEvent('autoSaved', saveData);
    }

    /* ======================== 统计数据 ======================== */

    /**
     * 更新统计数据
     * @private
     * @param {Object} session - 结束的会话
     */
    function _updateStatistics(session) {
        _statistics.totalPracticeTime += session.actualDuration || 0;
        _statistics.totalSessions++;
        if (session.state === SESSION_STATES.REVIEWING) {
            _statistics.sessionsCompleted++;
        }
        // 重新计算平均时长
        if (_statistics.sessionsCompleted > 0) {
            _statistics.averageDuration = Math.round(
                _statistics.totalPracticeTime / _statistics.sessionsCompleted
            );
        }
    }

    /**
     * 获取统计数据
     * @returns {Object} 统计数据对象
     */
    function getStatistics() {
        // 返回副本防止外部修改
        return {
            totalPracticeTime: _statistics.totalPracticeTime,
            totalPracticeFormatted: _formatTimeLong(_statistics.totalPracticeTime),
            sessionsCompleted: _statistics.sessionsCompleted,
            totalSessions: _statistics.totalSessions,
            averageDuration: _statistics.averageDuration,
            averageDurationFormatted: _formatTime(_statistics.averageDuration)
        };
    }

    /**
     * 重置所有统计数据
     */
    function resetStatistics() {
        _statistics = {
            totalPracticeTime: 0,
            sessionsCompleted: 0,
            totalSessions: 0,
            averageDuration: 0
        };
        _storage('statistics', _statistics);
        _emitEvent('statisticsReset');
    }

    /* ======================== 题目库管理 ======================== */

    /**
     * 获取所有题目
     * @returns {Array} 题目列表（浅拷贝）
     */
    function getAllTopics() {
        return _topicBank.slice();
    }

    /**
     * 按类别获取题目
     * @param {string} category - 类别标识
     * @returns {Array} 该类别的题目列表
     */
    function getTopicsByCategory(category) {
        var result = [];
        for (var i = 0; i < _topicBank.length; i++) {
            if (_topicBank[i].category === category) {
                result.push(_topicBank[i]);
            }
        }
        return result;
    }

    /**
     * 根据ID获取题目详情
     * @param {string} id - 题目ID
     * @returns {Object|null} 题目对象
     */
    function getTopicById(id) {
        for (var i = 0; i < _topicBank.length; i++) {
            if (_topicBank[i].id === id) {
                return _topicBank[i];
            }
        }
        return null;
    }

    /**
     * 按难度获取题目
     * @param {string} difficulty - 难度级别 (easy/medium/hard)
     * @returns {Array} 匹配的题目列表
     */
    function getTopicsByDifficulty(difficulty) {
        var result = [];
        for (var i = 0; i < _topicBank.length; i++) {
            if (_topicBank[i].difficulty === difficulty) {
                result.push(_topicBank[i]);
            }
        }
        return result;
    }

    /**
     * 搜索题目（支持标题、描述、关键词搜索）
     * @param {string} keyword - 搜索关键词
     * @returns {Array} 匹配的题目列表
     */
    function searchTopics(keyword) {
        if (!keyword || keyword.trim() === '') return _topicBank.slice();

        keyword = keyword.toLowerCase().trim();
        var results = [];

        for (var i = 0; i < _topicBank.length; i++) {
            var t = _topicBank[i];
            // 在标题中搜索
            if (t.title.toLowerCase().indexOf(keyword) !== -1) {
                results.push(t);
                continue;
            }
            // 在描述中搜索
            if (t.description.toLowerCase().indexOf(keyword) !== -1) {
                results.push(t);
                continue;
            }
            // 在关键词中搜索
            var kwMatch = false;
            for (var j = 0; j < t.keywords.length; j++) {
                if (t.keywords[j].toLowerCase().indexOf(keyword) !== -1) {
                    kwMatch = true;
                    break;
                }
            }
            if (kwMatch) {
                results.push(t);
                continue;
            }
            // 在类别名中搜索
            if (t.categoryName.indexOf(keyword) !== -1) {
                results.push(t);
            }
        }
        return results;
    }

    /**
     * 组合筛选题目
     * @param {Object} filters - 筛选条件
     * @param {string} [filters.category] - 类别过滤
     * @param {string} [filters.difficulty] - 难度过滤
     * @param {string} [filters.keyword] - 关键词过滤
     * @returns {Array} 筛选后的题目列表
     */
    function filterTopics(filters) {
        filters = filters || {};
        var results = _topicBank.slice();

        // 按类别筛选
        if (filters.category) {
            var filtered = [];
            for (var i = 0; i < results.length; i++) {
                if (results[i].category === filters.category) {
                    filtered.push(results[i]);
                }
            }
            results = filtered;
        }

        // 按难度筛选
        if (filters.difficulty) {
            var filtered2 = [];
            for (var j = 0; j < results.length; j++) {
                if (results[j].difficulty === filters.difficulty) {
                    filtered2.push(results[j]);
                }
            }
            results = filtered2;
        }

        // 按关键词筛选
        if (filters.keyword) {
            results = searchTopics(filters.keyword);
            // 重新应用前面的筛选条件
            if (filters.category) {
                var filtered3 = [];
                for (var k = 0; k < results.length; k++) {
                    if (results[k].category === filters.category) {
                        filtered3.push(results[k]);
                    }
                }
                results = filtered3;
            }
            if (filters.difficulty) {
                var filtered4 = [];
                for (var m = 0; m < results.length; m++) {
                    if (results[m].difficulty === filters.difficulty) {
                        filtered4.push(results[m]);
                    }
                }
                results = filtered4;
            }
        }

        return results;
    }

    /**
     * 获取所有可用类别
     * @returns {Array} 类别列表 [{category, categoryName, count}]
     */
    function getCategories() {
        var catMap = {};
        for (var i = 0; i < _topicBank.length; i++) {
            var t = _topicBank[i];
            if (!catMap[t.category]) {
                catMap[t.category] = {
                    category: t.category,
                    categoryName: t.categoryName,
                    count: 0
                };
            }
            catMap[t.category].count++;
        }
        var categories = [];
        for (var key in catMap) {
            if (catMap.hasOwnProperty(key)) {
                categories.push(catMap[key]);
            }
        }
        return categories;
    }

    /**
     * 获取随机推荐题目
     * @param {string} [difficulty] - 指定难度（可选）
     * @returns {Object|null} 随机题目
     */
    function getRandomTopic(difficulty) {
        var pool = difficulty ? getTopicsByDifficulty(difficulty) : _topicBank;
        if (pool.length === 0) return null;
        var index = Math.floor(Math.random() * pool.length);
        return pool[index];
    }

    /* ======================== 历史记录 ======================== */

    /** 历史记录数组 */
    var _history = [];

    /**
     * 保存会话到历史记录
     * @private
     * @param {Object} session - 要保存的会话
     */
    function _saveToHistory(session) {
        var record = {
            id: session.id,
            topicId: session.topicId,
            topicTitle: session.topic ? session.topic.title : '自由练习',
            category: session.topic ? session.topic.category : 'free',
            difficulty: session.topic ? session.topic.difficulty : 'unknown',
            duration: session.actualDuration,
            score: session.score,
            notes: session.notes,
            recordingId: session.recordingId,
            startedAt: session.startedAt,
            endedAt: session.endedAt,
            createdAt: session.createdAt
        };

        _history.unshift(record);

        // 限制历史记录数量
        if (_history.length > _config.maxHistoryCount) {
            _history = _history.slice(0, _config.maxHistoryCount);
        }

        _storage('history', _history);
    }

    /**
     * 获取历史记录
     * @param {number} [limit] - 返回数量限制
     * @returns {Array} 历史记录列表
     */
    function getHistory(limit) {
        if (limit && limit > 0) {
            return _history.slice(0, limit);
        }
        return _history.slice();
    }

    /**
     * 清空历史记录
     */
    function clearHistory() {
        _history = [];
        _storage('history', []);
        _emitEvent('historyCleared');
    }

    /**
     * 根据ID获取历史记录
     * @param {string} id - 会话ID
     * @returns {Object|null}
     */
    function getHistoryById(id) {
        for (var i = 0; i < _history.length; i++) {
            if (_history[i].id === id) return _history[i];
        }
        return null;
    }

    /* ======================== 模块集成接口 ======================== */

    /**
     * 设置录音模块引用（用于集成录音功能）
     * @param {Object} recordingModule - 录音模块实例
     */
    function setRecordingModule(recordingModule) {
        _config.recordingModule = recordingModule;
        _emitEvent('moduleIntegrated', { type: 'recording' });
    }

    /**
     * 设置发音评分模块引用（用于集成发音评估功能）
     * @param {Object} pronunciationModule - 发音评分模块实例
     */
    function setPronunciationModule(pronunciationModule) {
        _config.pronunciationModule = pronunciationModule;
        _emitEvent('moduleIntegrated', { type: 'pronunciation' });
    }

    /* ======================== 初始化与持久化 ======================== */

    /**
     * 从本地存储恢复数据
     */
    function loadFromStorage() {
        // 恢复统计数据
        var storedStats = _storage('statistics');
        if (storedStats) {
            _statistics = storedStats;
        }

        // 恢复历史记录
        var storedHistory = _storage('history');
        if (storedHistory && Array.isArray(storedHistory)) {
            _history = storedHistory;
        }

        // 检查是否有未完成的自动保存
        var autosave = _storage('autosave');
        if (autosave) {
            _emitEvent('recoveredAutosave', autosave);
        }
    }

    /**
     * 配置模块选项
     * @param {Object} options - 配置项
     */
    function configure(options) {
        if (!options) return;
        if (options.storagePrefix !== undefined) _config.storagePrefix = options.storagePrefix;
        if (options.defaultDuration !== undefined) _config.defaultDuration = options.defaultDuration;
        if (options.autoSaveInterval !== undefined) _config.autoSaveInterval = options.autoSaveInterval;
        if (options.maxHistoryCount !== undefined) _config.maxHistoryCount = options.maxHistoryCount;
    }

    /**
     * 初始化模块
     * @param {Object} [options] - 初始化配置
     * @returns {boolean} 是否初始化成功
     */
    function init(options) {
        if (options && typeof options === 'object') {
            configure(options);
        }

        loadFromStorage();

        console.log('SpeakingCore: 模块初始化完成');
        _emitEvent('initialized');

        return true;
    }

    /**
     * 销毁模块，释放资源
     */
    function destroy() {
        _stopTimer();
        _stopAutoSave();
        _currentSession = null;
        _listeners = {};
        _config.recordingModule = null;
        _config.pronunciationModule = null;
        console.log('SpeakingCore: 模块已销毁');
    }

    // ==================== 初始化加载数据 ====================
    loadFromStorage();

    /* ======================== 公开 API ======================== */
    return {
        // 会话管理
        startSession: startSession,
        startSpeaking: startSpeaking,
        pauseSession: pauseSession,
        resumeSession: resumeSession,
        endSession: endSession,
        getCurrentSession: getCurrentSession,
        getSessionState: getSessionState,
        resetSession: resetSession,

        // 计时器
        getTimerInfo: getTimerInfo,
        setTimerDuration: setTimerDuration,

        // 题目库
        getAllTopics: getAllTopics,
        getTopicsByCategory: getTopicsByCategory,
        getTopicsByDifficulty: getTopicsByDifficulty,
        getTopicById: getTopicById,
        searchTopics: searchTopics,
        filterTopics: filterTopics,
        getCategories: getCategories,
        getRandomTopic: getRandomTopic,

        // 统计数据
        getStatistics: getStatistics,
        resetStatistics: resetStatistics,

        // 历史记录
        getHistory: getHistory,
        clearHistory: clearHistory,
        getHistoryById: getHistoryById,

        // 模块集成
        setRecordingModule: setRecordingModule,
        setPronunciationModule: setPronunciationModule,

        // 事件系统
        on: on,
        off: off,

        // 生命周期
        init: init,
        destroy: destroy,
        configure: configure,
        loadFromStorage: loadFromStorage,

        // 常量暴露
        STATES: SESSION_STATES
    };
})();
