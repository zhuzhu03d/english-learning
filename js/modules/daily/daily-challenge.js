/**
 * DailyChallenge - 每日挑战模块
 *
 * 功能概述：
 * - 每日生成一组混合题型（词汇+语法+阅读）
 * - 题目基于日期种子随机生成（同一天所有用户看到相同题目）
 * - 挑战计时与积分奖励系统
 * - 每日排行榜
 * - 挑战完成分享功能
 * - 7天连续挑战奖励机制
 * - 根据用户等级自适应难度
 *
 * @module DailyChallenge
 * @author English Learning Platform
 * @version 1.0.0
 */
var DailyChallenge = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */
    var _state = {
        // 当前挑战状态
        isActive: false,           // 是否正在进行中
        currentQuestionIndex: 0,   // 当前题目索引
        questions: [],             // 当前题目列表
        userAnswers: [],           // 用户答案记录
        startTime: null,           // 开始时间戳
        endTime: null,             // 结束时间戳
        timerInterval: null,       // 计时器引用
        elapsedSeconds: 0,         // 已用秒数

        // 用户信息
        userId: 'default_user',
        userLevel: 3,              // 用户等级 1-5
        userName: '学习者',

        // 连续挑战统计
        streakDays: 0,             // 连续打卡天数
        lastChallengeDate: null,   // 上次挑战日期
        totalChallenges: 0,        // 累计完成次数

        // 积分系统
        todayPoints: 0,            // 今日获得积分
        totalPoints: 0,            // 累计积分

        // 排行榜数据
        leaderboard: [],

        // 配置参数
        config: {
            questionCount: 10,      // 每日题目数量
            timeLimit: 300,         // 时间限制(秒)
            basePoints: 100,        // 基础积分
            streakBonus: [0, 50, 100, 200, 350, 500, 700, 1000] // 连续奖励
        }
    };

    /* ======================== 内置题库 ======================== */
    // 词汇题库 - 按难度分级
    var _vocabularyBank = [
        // A1-A2 基础词汇
        { level: 1, word: 'abandon', options: ['放弃', '拥抱', '吸收', '抽象'], answer: 0 },
        { level: 1, word: 'benefit', options: ['利益', '美丽', '相信', '之前'], answer: 0 },
        { level: 1, word: 'challenge', options: ['机会', '挑战', '改变', '频道'], answer: 1 },
        { level: 2, word: 'determine', options: ['检测', '决定', '发展', '减少'], answer: 1 },
        { level: 2, word: 'essential', options: ['额外的', '本质的', '估计的', '优秀的'], answer: 1 },
        { level: 2, word: 'flexible', options: ['灵活的', '可能的', '著名的', '流动的'], answer: 0 },

        // B1-B2 中级词汇
        { level: 3, word: 'genuine', options: ['普通的', '一般的', '真正的', '巨大的'], answer: 2 },
        { level: 3, word: 'hesitate', options: ['帮助', '犹豫', '隐藏', '高度'], answer: 1 },
        { level: 3, word: 'inevitable', options: ['不可避免的', '不合理的', '不一致的', '不独立的'], answer: 0 },
        { level: 4, word: 'jeopardize', options: ['庆祝', '嫉妒', '危及', '加入'], answer: 2 },
        { level: 4, word: 'legitimate', options: ['合法的', '立法的', '传奇的', '字面的'], answer: 0 },
        { level: 4, word: 'meticulous', options: ['神秘的', '方法论的', '一丝不苟的', '中世纪的'], answer: 2 },

        // C1-C2 高级词汇
        { level: 5, word: 'ubiquitous', options: ['独特的', '普遍存在的', '不确定的', '未知的'], answer: 1 },
        { level: 5, word: 'pragmatic', options: ['实用的', '原始的', '公主般的', '预言性的'], answer: 0 }
    ];

    // 语法题库
    var _grammarBank = [
        // 基础语法
        { level: 1,
          question: 'She ___ to school every day.',
          options: ['go', 'goes', 'going', 'went'],
          answer: 1,
          explanation: '第三人称单数一般现在时加-s' },
        { level: 1,
          question: 'There ___ many books on the desk.',
          options: ['is', 'are', 'was', 'were'],
          answer: 1,
          explanation: 'There be句型中，复数主语用are' },
        { level: 2,
          question: 'If I ___ you, I would accept the offer.',
          options: ['am', 'was', 'were', 'be'],
          answer: 2,
          explanation: '虚拟语气中be动词统一用were' },
        { level: 2,
          question: 'The book ___ I bought yesterday is very interesting.',
          options: ['who', 'which', 'what', 'where'],
          answer: 1,
          explanation: 'which引导定语从句修饰物' },
        { level: 3,
          question: 'Not only ___ speak English, but also French.',
          options: ['he can', 'can he', 'he does', 'does he'],
          answer: 1,
          explanation: 'not only置于句首需部分倒装' },
        { level: 3,
          question: '___ hard he tried, he couldn\'t solve the problem.',
          options: ['However', 'Whatever', 'Whenever', 'Wherever'],
          answer: 0,
          explanation: 'However + adj/adv 引导让步状语从句' },
        { level: 4,
          question: 'It is high time that we ___ action.',
          options: ['take', 'took', 'have taken', 'will take'],
          answer: 1,
          explanation: 'It is high time that从句用虚拟语气(过去式)' },
        { level: 4,
          question: 'The proposal that he ___ was rejected.',
          options: ['put forward', 'puts forward', 'putting forward', 'to put forward'],
          answer: 0,
          explanation: 'that引导同位语从句，从句用陈述语气' },
        { level: 5,
          question: 'Were it not for your help, I ___ in trouble now.',
          options: ['would be', 'would have been', 'am', 'was'],
          answer: 0,
          explanation: '混合虚拟语气：条件句与过去事实相反，主句与现在相反' },
        { level: 5,
          question: 'But for the rain, we ___ a picnic yesterday.',
          options: ['would have', 'had', 'would have had', 'have'],
          answer: 2,
          explanation: 'but for相当于if虚拟条件，此处与过去事实相反' }
    ];

    // 阅读理解题库
    var _readingBank = [
        {
            level: 1,
            passage: 'The Internet has changed the way people communicate. Email allows us to send messages instantly around the world. Social media helps us stay connected with friends and family.',
            questions: [
                {
                    q: 'What does email allow us to do?',
                    options: ['Make phone calls', 'Send messages instantly', 'Watch videos', 'Play games'],
                    answer: 1
                },
                {
                    q: 'What helps us stay connected with friends?',
                    options: ['Email', 'Social media', 'Television', 'Radio'],
                    answer: 1
                }
            ]
        },
        {
            level: 2,
            passage: 'Climate change is one of the biggest challenges facing our planet. Rising temperatures are causing glaciers to melt and sea levels to rise. Scientists agree that human activities are the main cause of global warming. Reducing carbon emissions is essential to slow down this process.',
            questions: [
                {
                    q: 'What is causing glaciers to melt?',
                    options: ['Human activities', 'Rising temperatures', 'Sea levels', 'Carbon emissions'],
                    answer: 1
                },
                {
                    q: 'What do scientists agree on?',
                    options: ['Glaciers are growing', 'Sea levels are falling', 'Humans cause global warming', 'Carbon is good'],
                    answer: 2
                },
                {
                    q: 'What is essential according to the passage?',
                    options: ['Building more factories', 'Reducing carbon emissions', 'Increasing temperatures', 'Melting glaciers'],
                    answer: 1
                }
            ]
        },
        {
            level: 3,
            passage: 'Artificial intelligence (AI) is rapidly transforming various industries. Machine learning algorithms can analyze vast amounts of data to identify patterns that humans might miss. In healthcare, AI assists doctors in diagnosing diseases more accurately. However, concerns about job displacement and ethical implications remain significant topics of debate among policymakers and researchers alike.',
            questions: [
                {
                    q: 'What can machine learning algorithms do?',
                    options: ['Replace doctors completely', 'Analyze vast amounts of data', 'Create new jobs only', 'Eliminate all ethical concerns'],
                    answer: 1
                },
                {
                    q: 'In which field does AI assist diagnosis?',
                    options: ['Education', 'Finance', 'Healthcare', 'Transportation'],
                    answer: 2
                },
                {
                    q: 'What remains a topic of debate?',
                    options: ['AI\'s effectiveness', 'Job displacement and ethics', 'Data analysis methods', 'Pattern recognition'],
                    answer: 1
                }
            ]
        },
        {
            level: 4,
            passage: 'The concept of neuroplasticity has revolutionized our understanding of the brain\'s capacity for adaptation. Contrary to long-held beliefs that neural development ceases in adulthood, contemporary research demonstrates that the brain retains remarkable malleability throughout life. This phenomenon underpins cognitive rehabilitation strategies and informs educational methodologies that leverage the brain\'s inherent capacity for structural and functional reorganization in response to environmental stimuli and experiential learning.',
            questions: [
                {
                    q: 'What has neuroplasticity revolutionized?',
                    options: ['Brain surgery techniques', 'Understanding of brain adaptation', 'Educational funding models', 'Pharmaceutical research'],
                    answer: 1
                },
                {
                    q: 'What did previous beliefs state about neural development?',
                    options: ['It accelerates in adulthood', 'It never changes', 'It stops in adulthood', 'It continues indefinitely'],
                    answer: 2
                },
                {
                    q: 'What does neuroplasticity underpin?',
                    options: ['Surgical procedures', 'Cognitive rehabilitation', 'Drug development', 'Genetic research'],
                    answer: 1
                }
            ]
        },
        {
            level: 5,
            passage: 'The epistemological foundations of quantum mechanics continue to provoke intense scholarly discourse regarding the nature of reality at subatomic scales. The Copenhagen interpretation, championed by Bohr and Heisenberg, posits that quantum systems exist in superposition until measurement collapses the wave function. Conversely, the many-worlds interpretation proposed by Everett suggests that all possible outcomes actualize in branching parallel universes. These divergent frameworks underscore the profound philosophical implications inherent in reconciling classical intuition with quantum phenomena.',
            questions: [
                {
                    q: 'What does the Copenhagen interpretation propose?',
                    options: ['Parallel universes exist', 'Systems collapse before measurement', 'Superposition exists until measurement', 'Classical physics explains everything'],
                    answer: 2
                },
                {
                    q: 'According to Everett\'s interpretation, what happens to possible outcomes?',
                    options: ['They disappear', 'They become impossible', 'They actualize in parallel universes', 'They remain in superposition'],
                    answer: 2
                },
                {
                    q: 'What do these frameworks highlight?',
                    options: ['Scientific consensus', 'Philosophical implications of quantum phenomena', 'Practical applications', 'Mathematical simplicity'],
                    answer: 1
                }
            ]
        }
    ];

    /* ======================== 工具函数 ======================== */

    /**
     * 基于日期种子的伪随机数生成器
     * 同一天返回相同的随机序列
     * @param {string} dateStr - 日期字符串 YYYY-MM-DD
     * @returns {Function} 返回一个返回0-1之间随机数的函数
     */
    function _createSeededRandom(dateStr) {
        var seed = 0;
        for (var i = 0; i < dateStr.length; i++) {
            seed = ((seed << 5) - seed) + dateStr.charCodeAt(i);
            seed = seed & seed; // 转为32位整数
        }
        return function() {
            seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF;
            return (seed >>> 0) / 0xFFFFFFFF;
        };
    }

    /**
     * Fisher-Yates 洗牌算法（使用种子随机数）
     * @param {Array} array - 待洗牌数组
     * @param {Function} rng - 随机数生成器
     */
    function _shuffle(array, rng) {
        var arr = array.slice();
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var temp = arr[i];
            arr[i] = arr[j];
            arr[j] = temp;
        }
        return arr;
    }

    /**
     * 获取今天的日期字符串
     * @returns {string} YYYY-MM-DD格式
     */
    function _getTodayString() {
        var d = new Date();
        var y = d.getFullYear();
        var m = ('0' + (d.getMonth() + 1)).slice(-2);
        var day = ('0' + d.getDate()).slice(-2);
        return y + '-' + m + '-' + day;
    }

    /**
     * 从localStorage加载状态
     */
    function _loadState() {
        try {
            var saved = localStorage.getItem('dailyChallenge_state');
            if (saved) {
                var data = JSON.parse(saved);
                _state.streakDays = data.streakDays || 0;
                _state.lastChallengeDate = data.lastChallengeDate || null;
                _state.totalChallenges = data.totalChallenges || 0;
                _state.totalPoints = data.totalPoints || 0;
                _state.userId = data.userId || 'default_user';
                _state.userName = data.userName || '学习者';
                _state.userLevel = data.userLevel || 3;
                _state.leaderboard = data.leaderboard || [];
            }
        } catch (e) {
            console.warn('加载每日挑战状态失败:', e);
        }
    }

    /**
     * 保存状态到localStorage
     */
    function _saveState() {
        try {
            var data = {
                streakDays: _state.streakDays,
                lastChallengeDate: _state.lastChallengeDate,
                totalChallenges: _state.totalChallenges,
                totalPoints: _state.totalPoints,
                userId: _state.userId,
                userName: _state.userName,
                userLevel: _state.userLevel,
                leaderboard: _state.leaderboard
            };
            localStorage.setItem('dailyChallenge_state', JSON.stringify(data));
        } catch (e) {
            console.warn('保存每日挑战状态失败:', e);
        }
    }

    /* ======================== 题目生成核心逻辑 ======================== */

    /**
     * 根据用户等级和日期生成今日挑战题目
     * @returns {Array} 生成的题目数组
     */
    function _generateDailyQuestions() {
        var today = _getTodayString();
        var rng = _createSeededRandom(today);
        var level = _state.userLevel;
        var count = _state.config.questionCount;
        var questions = [];

        // 计算各题型数量: 词汇40%, 语法35%, 阅读25%
        var vocabCount = Math.ceil(count * 0.4);
        var grammarCount = Math.ceil(count * 0.35);
        var readingCount = count - vocabCount - grammarCount;

        // 筛选适合当前等级的词汇题（允许上下浮动1级）
        var availableVocab = [];
        for (var v = 0; v < _vocabularyBank.length; v++) {
            var vocabDiff = Math.abs(_vocabularyBank[v].level - level);
            if (vocabDiff <= 1) {
                availableVocab.push(_vocabularyBank[v]);
            }
        }

        // 筛选语法题
        var availableGrammar = [];
        for (var g = 0; g < _grammarBank.length; g++) {
            var gramDiff = Math.abs(_grammarBank[g].level - level);
            if (gramDiff <= 1) {
                availableGrammar.push(_grammarBank[g]);
            }
        }

        // 筛选阅读题
        var availableReading = [];
        for (var r = 0; r < _readingBank.length; r++) {
            var readDiff = Math.abs(_readingBank[r].level - level);
            if (readDiff <= 1) {
                availableReading.push(_readingBank[r]);
            }
        }

        // 洗牌并选取
        var shuffledVocab = _shuffle(availableVocab, rng);
        var shuffledGrammar = _shuffle(availableGrammar, rng);
        var shuffledReading = _shuffle(availableReading, rng);

        // 生成词汇题
        for (var vi = 0; vi < vocabCount && vi < shuffledVocab.length; vi++) {
            var vocabItem = shuffledVocab[vi];
            questions.push({
                type: 'vocabulary',
                id: 'vocab_' + vi,
                question: '"' + vocabItem.word + '" 的意思是？',
                options: vocabItem.options.slice(),
                answer: vocabItem.answer,
                difficulty: vocabItem.level,
                hint: '这是一个' + _getLevelName(vocabItem.level) + '级别的单词'
            });
        }

        // 生成语法题
        for (var gi = 0; gi < grammarCount && gi < shuffledGrammar.length; gi++) {
            var gramItem = shuffledGrammar[gi];
            questions.push({
                type: 'grammar',
                id: 'gram_' + gi,
                question: gramItem.question,
                options: gramItem.options.slice(),
                answer: gramItem.answer,
                difficulty: gramItem.level,
                explanation: gramItem.explanation || '',
                hint: '注意时态和语法的正确使用'
            });
        }

        // 生成阅读题（每篇阅读可能包含多道小题）
        var readingQIdx = 0;
        for (var ri = 0; ri < shuffledReading.length && readingQIdx < readingCount; ri++) {
            var readItem = shuffledReading[ri];
            var readQuestions = readItem.questions;
            for (var rq = 0; rq < readQuestions.length && readingQIdx < readingCount; rq++) {
                var rqItem = readQuestions[rq];
                questions.push({
                    type: 'reading',
                    id: 'read_' + ri + '_' + rq,
                    passage: readItem.passage,
                    question: rqItem.q,
                    options: rqItem.options.slice(),
                    answer: rqItem.answer,
                    difficulty: readItem.level,
                    hint: '请仔细阅读文章内容'
                });
                readingQIdx++;
            }
        }

        // 最终洗牌打乱顺序
        questions = _shuffle(questions, rng);

        // 为每道题添加序号
        for (var qi = 0; qi < questions.length; qi++) {
            questions[qqi].index = qi + 1;
        }

        return questions;
    }

    /**
     * 获取等级名称
     * @param {number} level - 等级数字
     * @returns {string} 等级名称
     */
    function _getLevelName(level) {
        var names = ['', '初级(A1)', '基础(A2)', '中级(B1)', '进阶(B2)', '高级(C1)', '精通(C2)'];
        return names[level] || '未知';
    }

    /* ======================== 计时器管理 ======================== */

    /**
     * 启动计时器
     */
    function _startTimer() {
        _state.elapsedSeconds = 0;
        _state.timerInterval = setInterval(function() {
            _state.elapsedSeconds++;

            // 更新计时显示
            var timerEl = document.getElementById('dc-timer-display');
            if (timerEl) {
                timerEl.textContent = _formatTime(_state.elapsedSeconds);
            }

            // 时间限制检查
            if (_state.elapsedSeconds >= _state.config.timeLimit) {
                _onTimeUp();
            }
        }, 1000);
    }

    /**
     * 停止计时器
     */
    function _stopTimer() {
        if (_state.timerInterval) {
            clearInterval(_state.timerInterval);
            _state.timerInterval = null;
        }
    }

    /**
     * 时间到处理
     */
    function _onTimeUp() {
        _stopTimer();
        _showNotification('时间到！将自动提交您的答案。');
        setTimeout(function() {
            submitChallenge();
        }, 2000);
    }

    /**
     * 格式化时间显示
     * @param {number} seconds - 总秒数
     * @returns {string} 格式化时间 MM:SS
     */
    function _formatTime(seconds) {
        var m = Math.floor(seconds / 60);
        var s = seconds % 60;
        return ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
    }

    /* ======================== 积分计算 ======================== */

    /**
     * 计算本次挑战获得的积分
     * @param {Object} result - 挑战结果对象
     * @returns {Object} 积分详情
     */
    function _calculatePoints(result) {
        var accuracy = result.correctCount / result.totalQuestions;
        var timeUsed = result.timeUsed;

        // 基础分：正确率 * 基础积分
        var baseScore = Math.floor(accuracy * _state.config.basePoints);

        // 时间奖励：越快越高（最快给满分，最慢给0分）
        var optimalTime = _state.config.questionCount * 15; // 每题理想用时15秒
        var timeBonus = 0;
        if (timeUsed < optimalTime) {
            timeBonus = Math.floor((1 - timeUsed / optimalTime) * 50);
        }

        // 难度奖励
        var diffBonus = _state.userLevel * 10;

        // 连续挑战奖励
        var streakBonus = _state.config.streakBonus[Math.min(_state.streakDays, 7)] || 0;

        var total = baseScore + timeBonus + diffBonus + streakBonus;

        return {
            baseScore: baseScore,
            timeBonus: timeBonus,
            diffBonus: diffBonus,
            streakBonus: streakBonus,
            total: total,
            accuracy: accuracy
        };
    }

    /* ======================== 排行榜管理 ======================== */

    /**
     * 更新排行榜
     * @param {string} userName - 用户名
     * @param {number} score - 得分
     * @param {number} accuracy - 正确率
     */
    function _updateLeaderboard(userName, score, accuracy) {
        var today = _getTodayString();

        // 检查是否已在今日排行榜中
        var existingIdx = -1;
        for (var i = 0; i < _state.leaderboard.length; i++) {
            if (_state.leaderboard[i].date === today && _state.leaderboard[i].userId === _state.userId) {
                existingIdx = i;
                break;
            }
        }

        var entry = {
            userId: _state.userId,
            userName: userName,
            score: score,
            accuracy: accuracy,
            date: today,
            timestamp: Date.now()
        };

        if (existingIdx >= 0) {
            // 更新已有记录（取更高分）
            if (score > _state.leaderboard[existingIdx].score) {
                _state.leaderboard[existingIdx] = entry;
            }
        } else {
            _state.leaderboard.push(entry);
        }

        // 按分数排序
        _state.leaderboard.sort(function(a, b) {
            return b.score - a.score;
        });

        // 只保留前100名
        if (_state.leaderboard.length > 100) {
            _state.leaderboard = _state.leaderboard.slice(0, 100);
        }

        _saveState();
    }

    /* ======================== 连续挑战管理 ======================== */

    /**
     * 更新连续挑战天数
     */
    function _updateStreak() {
        var today = _getTodayString();
        var yesterday = _getYesterdayString();

        if (_state.lastChallengeDate === yesterday) {
            // 昨天也完成了，连续天数+1
            _state.streakDays++;
        } else if (_state.lastChallengeDate !== today) {
            // 断了或首次，重置为1
            _state.streakDays = 1;
        }
        // 如果今天已经完成过，保持不变

        _state.lastChallengeDate = today;
        _state.totalChallenges++;
        _saveState();
    }

    /**
     * 获取昨天的日期字符串
     * @returns {string}
     */
    function _getYesterdayString() {
        var d = new Date();
        d.setDate(d.getDate() - 1);
        var y = d.getFullYear();
        var m = ('0' + (d.getMonth() + 1)).slice(-2);
        var day = ('0' + d.getDate()).slice(-2);
        return y + '-' + m + '-' + day;
    }

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 渲染挑战主页
     * @param {string} containerId - 容器元素ID
     */
    function render(containerId) {
        var container = document.getElementById(containerId);
        if (!container) {
            console.error('容器元素不存在:', containerId);
            return;
        }

        var today = _getTodayString();
        var isCompleted = _state.lastChallengeDate === today;
        var streakInfo = _getStreakInfo();

        var html = '<div class="daily-challenge-container">';
        html += '<div class="dc-header">';
        html += '<h2>每日挑战</h2>';
        html += '<span class="dc-date">' + today + '</span>';
        html += '</div>';

        // 连续挑战展示区
        html += '<div class="dc-streak-banner">';
        html += '<div class="streak-fire">' + _getFireEmoji(streakInfo.days) + '</div>';
        html += '<div class="streak-info">';
        html += '<span class="streak-count">已连续 ' + streakInfo.days + ' 天</span>';
        html += '<span class="streak-next">再坚持 ' + streakInfo.nextReward + ' 天可获得额外奖励</span>';
        html += '</div>';
        html += '</div>';

        // 主操作区
        if (!_state.isActive) {
            if (isCompleted) {
                html += '<div class="dc-completed">';
                html += '<div class="completed-icon">&#10004;</div>';
                <p>今日挑战已完成！明天再来吧~</p>';
                html += '<button class="dc-btn dc-btn-secondary" onclick="DailyChallenge.viewResult()">查看今日成绩</button>';
                html += '</div>';
            } else {
                html += '<div class="dc-start-section">';
                html += '<div class="dc-preview">';
                html += '<p class="dc-level">当前难度：<strong>' + _getLevelName(_state.userLevel) + '</strong></p>';
                html += '<p class="dc-count">题目数量：' + _state.config.questionCount + ' 道</p>';
                html += '<p class="dc-time">限时：' + Math.floor(_state.config.timeLimit / 60) + ' 分钟</p>';
                html += '<p class="dc-types">题型：词汇 + 语法 + 阅读</p>';
                html += '</div>';
                html += '<button class="dc-btn dc-btn-primary" onclick="DailyChallenge.startChallenge()">开始今日挑战</button>';
                html += '</div>';
            }
        } else {
            html += _renderInProgress();
        }

        // 排行榜区域
        html += '<div class="dc-leaderboard-section">';
        html += '<h3>今日排行榜</h3>';
        html += _renderLeaderboard();
        html += '</div>';

        html += '</div>';

        container.innerHTML = html;
    }

    /**
     * 获取连续挑战信息
     * @returns {Object}
     */
    function _getStreakInfo() {
        var days = _state.streakDays;
        var nextReward = 7 - (days % 7);
        if (nextReward === 0) nextReward = 7;
        return { days: days, nextReward: nextReward };
    }

    /**
     * 根据连续天数获取火焰emoji
     * @param {number} days
     * @returns {string}
     */
    function _getFireEmoji(days) {
        if (days >= 7) return '\uD83D\uDD25\uD83D\uDD25\uD83D\uDD25';
        if (days >= 3) return '\uD83D\uDD25\uD83D\uDD25';
        if (days >= 1) return '\uD83D\uDD25';
        return '\u2728';
    }

    /**
     * 渲染进行中的挑战界面
     * @returns {string}
     */
    function _renderInProgress() {
        var q = _state.questions[_state.currentQuestionIndex];
        if (!q) return '';

        var progress = ((_state.currentQuestionIndex + 1) / _state.questions.length * 100).toFixed(1);

        var html = '';
        html += '<div class="dc-progress-bar"><div class="dc-progress-fill" style="width:' + progress + '%"></div></div>';
        html += '<div class="dc-question-nav">';
        html += '<span id="dc-timer-display">' + _formatTime(_state.elapsedSeconds) + '</span>';
        html += '<span>' + (_state.currentQuestionIndex + 1) + ' / ' + _state.questions.length + '</span>';
        html += '</div>';

        html += '<div class="dc-question-card" id="dc-current-question">';
        html += '<div class="q-type-badge q-type-' + q.type + '">' + _getTypeLabel(q.type) + '</div>';

        // 阅读题显示文章
        if (q.type === 'reading' && q.passage) {
            html += '<div class="reading-passage">' + q.passage + '</div>';
        }

        html += '<div class="q-text">' + q.question + '</div>';
        html += '<div class="q-options">';
        for (var i = 0; i < q.options.length; i++) {
            var optLetter = String.fromCharCode(65 + i);
            html += '<label class="q-option" onclick="DailyChallenge.selectAnswer(' + i + ')">';
            html += '<span class="opt-letter">' + optLetter + '</span>';
            html += '<span class="opt-text">' + q.options[i] + '</span>';
            html += '</label>';
        }
        html += '</div>';

        html += '<div class="q-actions">';
        if (_state.currentQuestionIndex > 0) {
            html += '<button class="dc-btn dc-btn-small" onclick="DailyChallenge.prevQuestion()">上一题</button>';
        }
        if (_state.currentQuestionIndex < _state.questions.length - 1) {
            html += '<button class="dc-btn dc-btn-small dc-btn-primary" onclick="DailyChallenge.nextQuestion()">下一题</button>';
        } else {
            html += '<button class="dc-btn dc-btn-small dc-btn-success" onclick="DailyChallenge.submitChallenge()">提交答案</button>';
        }
        html += '</div>';
        html += '</div>';

        return html;
    }

    /**
     * 获取题型标签
     * @param {string} type
     * @returns {string}
     */
    function _getTypeLabel(type) {
        var labels = { vocabulary: '词汇', grammar: '语法', reading: '阅读' };
        return labels[type] || '未知';
    }

    /**
     * 渲染排行榜
     * @returns {string}
     */
    function _renderLeaderboard() {
        var todayEntries = [];
        for (var i = 0; i < _state.leaderboard.length; i++) {
            if (_state.leaderboard[i].date === _getTodayString()) {
                todayEntries.push(_state.leaderboard[i]);
            }
        }

        if (todayEntries.length === 0) {
            return '<p class="empty-leaderboard">暂无排名数据，快来挑战吧！</p>';
        }

        var html = '<table class="leaderboard-table"><thead><tr><th>排名</th><th>用户</th><th>得分</th><th>正确率</th></tr></thead><tbody>';
        var displayCount = Math.min(todayEntries.length, 10);
        for (var j = 0; j < displayCount; j++) {
            var entry = todayEntries[j];
            var rankIcon = j === 0 ? '\uD83E\uDB47' : (j === 1 ? '\uD83E\uDB48' : (j === 2 ? '\uD83E\uDB49' : (j + 1)));
            var isMe = entry.userId === _state.userId ? ' class="my-row"' : '';
            html += '<tr' + isMe + '>';
            html += '<td>' + rankIcon + '</td>';
            html += '<td>' + entry.userName + '</td>';
            html += '<td>' + entry.score + '</td>';
            html += '<td>' + (entry.accuracy * 100).toFixed(1) + '%</td>';
            html += '</tr>';
        }
        html += '</tbody></table>';
        return html;
    }

    /**
     * 渲染结果页面
     * @param {Object} result - 结果数据
     * @param {Object} points - 积分详情
     */
    function _renderResult(result, points) {
        var container = document.getElementById('daily-challenge-container') ||
                        document.querySelector('.daily-challenge-container');
        if (!container) return;

        var streakInfo = _getStreakInfo();
        var isMilestone = streakInfo.days > 0 && streakInfo.days % 7 === 0;

        var html = '<div class="dc-result-container">';
        html += '<div class="result-header">';
        html += '<h2>挑战完成!</h2>';
        if (isMilestone) {
            html += '<div class="milestone-badge">7天连续挑战达成! +' + _state.config.streakBonus[7] + '额外积分</div>';
        }
        html += '</div>';

        // 成绩概览
        html += '<div class="result-score-card">';
        html += '<div class="score-big">' + points.total + '</div>';
        html += '<div class="score-label">总积分</div>';
        html += '</div>';

        // 详细数据
        html += '<div class="result-details">';
        html += '<div class="detail-item"><span class="detail-label">正确率</span><span class="detail-value">' + (result.correctCount / result.totalQuestions * 100).toFixed(1) + '%</span></div>';
        html += '<div class="detail-item"><span class="detail-label">正确数</span><span class="detail-value">' + result.correctCount + '/' + result.totalQuestions + '</span></div>';
        html += '<div class="detail-item"><span class="detail-label">用时</span><span class="detail-value">' + _formatTime(result.timeUsed) + '</span></div>';
        html += '<div class="detail-item"><span class="detail-label">连续天数</span><span class="detail-value">' + streakInfo.days + '天</span></div>';
        html += '</div>';

        // 积分明细
        html += '<div class="points-breakdown">';
        html += '<h4>积分明细</h4>';
        html += '<div class="pb-row"><span>基础得分</span><span>+' + points.baseScore + '</span></div>';
        html += '<div class="pb-row"><span>时间奖励</span><span>+' + points.timeBonus + '</span></div>';
        html += '<div class="pb-row"><span>难度奖励</span><span>+' + points.diffBonus + '</span></div>';
        if (points.streakBonus > 0) {
            html += '<div class="pb-row pb-bonus"><span>连续挑战奖励</span><span>+' + points.streakBonus + '</span></div>';
        }
        html += '<div class="pb-total"><span>总计</span><span>' + points.total + '</span></div>';
        html += '</div>';

        // 答题回顾
        html += '<div class="result-review">';
        html += '<h4>答题回顾</h4>';
        for (var i = 0; i < _state.questions.length; i++) {
            var q = _state.questions[i];
            var ua = _state.userAnswers[i];
            var isCorrect = ua === q.answer;
            var statusClass = isCorrect ? 'correct' : 'wrong';
            html += '<div class="review-item ' + statusClass + '">';
            html += '<span class="review-status">' + (isCorrect ? '\u2713' : '\u2717') + '</span>';
            html += '<span class="review-q">' + q.question.substring(0, 30) + '...</span>';
            if (!isCorrect) {
                html += '<span class="review-correct">正确答案: ' + q.options[q.answer] + '</span>';
            }
            html += '</div>';
        }
        html += '</div>';

        // 操作按钮
        html += '<div class="result-actions">';
        html += '<button class="dc-btn dc-btn-primary" onclick="DailyChallenge.shareResult()">分享成绩</button>';
        html += '<button class="dc-btn dc-btn-secondary" onclick="DailyChallenge.render(\'daily-challenge-container\')">返回首页</button>';
        html += '</div>';

        html += '</div>';
        container.innerHTML = html;
    }

    /**
     * 显示通知消息
     * @param {string} message - 消息文本
     * @param {string} type - 类型: info/success/warning/error
     */
    function _showNotification(message, type) {
        type = type || 'info';
        var notification = document.createElement('div');
        notification.className = 'dc-notification dc-notification-' + type;
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(function() {
            notification.classList.add('dc-notification-show');
        }, 10);

        setTimeout(function() {
            notification.classList.remove('dc-notification-show');
            setTimeout(function() {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    /* ======================== 公开API方法 ======================== */

    /**
     * 初始化模块
     * @param {Object} options - 配置选项
     * @param {string} options.containerId - 渲染容器ID
     * @param {string} options.userId - 用户ID
     * @param {string} options.userName - 用户名
     * @param {number} options.userLevel - 用户等级(1-5)
     * @param {number} options.questionCount - 题目数量
     */
    function init(options) {
        options = options || {};
        _loadState();

        if (options.userId) _state.userId = options.userId;
        if (options.userName) _state.userName = options.userName;
        if (options.userLevel) _state.userLevel = Math.max(1, Math.min(5, options.userLevel));
        if (options.questionCount) _state.config.questionCount = options.questionCount;

        if (options.containerId) {
            render(options.containerId);
        }

        console.log('每日挑战模块已初始化 - 用户等级: ' + _getLevelName(_state.userLevel));
    }

    /**
     * 开始今日挑战
     */
    function startChallenge() {
        var today = _getTodayString();
        if (_state.lastChallengeDate === today) {
            _showNotification('今日挑战已完成，请明天再来!', 'warning');
            return;
        }

        // 生成题目
        _state.questions = _generateDailyQuestions();
        _state.userAnswers = new Array(_state.questions.length).fill(-1);
        _state.currentQuestionIndex = 0;
        _state.isActive = true;
        _state.startTime = Date.now();
        _state.endTime = null;
        _state.todayPoints = 0;

        // 启动计时
        _startTimer();

        // 刷新UI
        render('daily-challenge-container');
        _showNotification('挑战开始！加油！', 'success');
    }

    /**
     * 选择答案
     * @param {number} optionIndex - 选项索引
     */
    function selectAnswer(optionIndex) {
        if (!_state.isActive) return;

        _state.userAnswers[_state.currentQuestionIndex] = optionIndex;

        // 高亮选中项
        var options = document.querySelectorAll('.q-option');
        for (var i = 0; i < options.length; i++) {
            options[i].classList.remove('selected');
        }
        if (options[optionIndex]) {
            options[optionIndex].classList.add('selected');
        }
    }

    /**
     * 下一题
     */
    function nextQuestion() {
        if (!_state.isActive) return;
        if (_state.currentQuestionIndex < _state.questions.length - 1) {
            _state.currentQuestionIndex++;
            _refreshQuestion();
        }
    }

    /**
     * 上一题
     */
    function prevQuestion() {
        if (!_state.isActive) return;
        if (_state.currentQuestionIndex > 0) {
            _state.currentQuestionIndex--;
            _refreshQuestion();
        }
    }

    /**
     * 刷新当前题目显示
     */
    function _refreshQuestion() {
        var qContainer = document.getElementById('dc-current-question');
        if (qContainer) {
            var q = _state.questions[_state.currentQuestionIndex];
            var progress = ((_state.currentQuestionIndex + 1) / _state.questions.length * 100).toFixed(1);

            document.querySelector('.dc-progress-fill').style.width = progress + '%';
            document.querySelector('.dc-question-nav span:last-child').textContent =
                (_state.currentQuestionIndex + 1) + ' / ' + _state.questions.length;

            var html = '<div class="q-type-badge q-type-' + q.type + '">' + _getTypeLabel(q.type) + '</div>';
            if (q.type === 'reading' && q.passage) {
                html += '<div class="reading-passage">' + q.passage + '</div>';
            }
            html += '<div class="q-text">' + q.question + '</div>';
            html += '<div class="q-options">';
            for (var i = 0; i < q.options.length; i++) {
                var optLetter = String.fromCharCode(65 + i);
                var isSelected = _state.userAnswers[_state.currentQuestionIndex] === i ? ' selected' : '';
                html += '<label class="q-option' + isSelected + '" onclick="DailyChallenge.selectAnswer(' + i + ')">';
                html += '<span class="opt-letter">' + optLetter + '</span>';
                html += '<span class="opt-text">' + q.options[i] + '</span>';
                html += '</label>';
            }
            html += '</div>';

            html += '<div class="q-actions">';
            if (_state.currentQuestionIndex > 0) {
                html += '<button class="dc-btn dc-btn-small" onclick="DailyChallenge.prevQuestion()">上一题</button>';
            }
            if (_state.currentQuestionIndex < _state.questions.length - 1) {
                html += '<button class="dc-btn dc-btn-small dc-btn-primary" onclick="DailyChallenge.nextQuestion()">下一题</button>';
            } else {
                html += '<button class="dc-btn dc-btn-small dc-btn-success" onclick="DailyChallenge.submitChallenge()">提交答案</button>';
            }
            html += '</div>';

            qContainer.innerHTML = html;
        }
    }

    /**
     * 提交挑战答案
     */
    function submitChallenge() {
        if (!_state.isActive) return;

        // 检查是否有未答题目
        var unanswered = 0;
        for (var i = 0; i < _state.userAnswers.length; i++) {
            if (_state.userAnswers[i] === -1) unanswered++;
        }

        if (unanswered > 0) {
            if (!confirm('您还有 ' + unanswered + ' 道题未作答，确定要提交吗？')) {
                return;
            }
        }

        _stopTimer();
        _state.endTime = Date.now();
        _state.isActive = false;

        // 统计结果
        var correctCount = 0;
        for (var j = 0; j < _state.questions.length; j++) {
            if (_state.userAnswers[j] === _state.questions[j].answer) {
                correctCount++;
            }
        }

        var result = {
            correctCount: correctCount,
            totalQuestions: _state.questions.length,
            timeUsed: _state.elapsedSeconds,
            accuracy: correctCount / _state.questions.length,
            date: _getTodayString()
        };

        // 计算积分
        var points = _calculatePoints(result);

        // 更新状态
        _state.todayPoints = points.total;
        _state.totalPoints += points.total;
        _updateStreak();
        _updateLeaderboard(_state.userName, points.total, result.accuracy);
        _saveState();

        // 渲染结果
        _renderResult(result, points);
        _showNotification('挑战完成！获得 ' + points.total + ' 积分', 'success');

        // 触发完成事件
        if (typeof _state.onComplete === 'function') {
            _state.onComplete(result, points);
        }
    }

    /**
     * 分享挑战结果
     */
    function shareResult() {
        var text = '我在英语学习平台完成了每日挑战！\n';
        text += '正确率: ' + (_state.todayPoints > 0 ? '优秀!' : '继续努力!');
        text += '\n连续挑战: ' + _state.streakDays + ' 天\n';
        text += '来一起学习英语吧! #EnglishLearning';

        if (navigator.share) {
            navigator.share({
                title: '每日挑战成绩',
                text: text
            }).catch(function(e) {
                _copyToClipboard(text);
            });
        } else {
            _copyToClipboard(text);
        }
    }

    /**
     * 复制到剪贴板
     * @param {string} text
     */
    function _copyToClipboard(text) {
        var textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            _showNotification('已复制到剪贴板', 'success');
        } catch (e) {
            _showNotification('复制失败，请手动复制', 'error');
        }
        document.body.removeChild(textarea);
    }

    /**
     * 查看今日成绩
     */
    function viewResult() {
        // 可以从本地存储恢复上次结果或显示简单提示
        _showNotification('功能开发中...', 'info');
    }

    /**
     * 获取当前状态
     * @returns {Object}
     */
    function getState() {
        return {
            isActive: _state.isActive,
            streakDays: _state.streakDays,
            totalChallenges: _state.totalChallenges,
            totalPoints: _state.totalPoints,
            userLevel: _state.userLevel,
            isCompletedToday: _state.lastChallengeDate === _getTodayString(),
            todayPoints: _state.todayPoints
        };
    }

    /**
     * 设置用户等级
     * @param {number} level - 等级(1-5)
     */
    function setUserLevel(level) {
        _state.userLevel = Math.max(1, Math.min(5, level));
        _saveState();
    }

    /**
     * 设置完成回调
     * @param {Function} callback
     */
    function onComplete(callback) {
        _state.onComplete = callback;
    }

    /**
     * 重置所有数据（仅用于测试）
     */
    function reset() {
        _state.streakDays = 0;
        _state.lastChallengeDate = null;
        _state.totalChallenges = 0;
        _state.totalPoints = 0;
        _state.leaderboard = [];
        _state.isActive = false;
        _state.questions = [];
        _state.userAnswers = [];
        _stopTimer();
        localStorage.removeItem('dailyChallenge_state');
        console.log('每日挑战数据已重置');
    }

    /* ======================== 公开接口 ======================== */
    return {
        init: init,
        startChallenge: startChallenge,
        selectAnswer: selectAnswer,
        nextQuestion: nextQuestion,
        prevQuestion: prevQuestion,
        submitChallenge: submitChallenge,
        shareResult: shareResult,
        viewResult: viewResult,
        render: render,
        getState: getState,
        setUserLevel: setUserLevel,
        onComplete: onComplete,
        reset: reset
    };
})();
