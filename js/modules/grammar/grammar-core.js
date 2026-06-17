/**
 * GrammarCore - 语法练习核心模块
 *
 * 功能概述：
 * - 语法题库管理（按主题分类：时态、从句、虚拟语气等）
 * - 练习生成器（根据用户水平生成练习）
 * - 答题判定引擎
 * - 进度跟踪（每个语法主题的掌握度）
 * - 错题收集
 * - 练习会话管理
 * - 与后端 API 通信同步进度
 *
 * @module GrammarCore
 * @author English Learning Platform
 * @version 1.0.0
 */
var GrammarCore = (function() {
    'use strict';

    /* ======================== 内部状态管理 ======================== */

    /** 当前用户等级：beginner(初学者), intermediate(中级), advanced(高级) */
    var currentLevel = 'intermediate';

    /** 题库数据存储 */
    var questionBank = {};

    /** 用户进度记录，按语法主题存储掌握度百分比 */
    var progressData = {};

    /** 错题收集列表 */
    var mistakeCollection = [];

    /** 当前练习会话信息 */
    var currentSession = null;

    /** 会话历史记录 */
    var sessionHistory = [];

    /** API 基础地址 */
    var apiBaseUrl = '/api/grammar';

    /** 是否已初始化标志 */
    var isInitialized = false;

    /** 配置选项 */
    var config = {
        maxMistakesPerTopic: 50,       // 每个主题最多保存错题数
        sessionTimeout: 30,            // 会话超时时间（分钟）
        autoSaveInterval: 30000,       // 自动保存间隔（毫秒）
        retryWrongAnswers: true,       // 答错后是否允许重试
        showExplanation: true          // 是否显示解析
    };

    /* ======================== 内置示例题库数据 ======================== */

    /**
     * 内置语法题库 - 包含各主题的示例题目
     * 每道题目包含：id, topic(主题), level(难度), type(题型),
     * question(问题), options(选项), answer(答案), explanation(解析)
     */
    var builtInQuestionBank = {

        // ---------- 时态类 ----------
        tense: [
            {
                id: 'tense_001',
                topic: 'present_simple',
                subTopic: '一般现在时',
                level: 'A1',
                type: 'choice',
                question: 'She ___ to school every day.',
                options: ['go', 'goes', 'going', 'gone'],
                answer: 'B',
                explanation: '主语 She 是第三人称单数，一般现在时动词需加 -s。'
            },
            {
                id: 'tense_002',
                topic: 'present_continuous',
                subTopic: '现在进行时',
                level: 'A2',
                type: 'choice',
                question: 'Look! The children ___ in the garden.',
                options: ['play', 'played', 'are playing', 'have played'],
                answer: 'C',
                explanation: '"Look!" 表示正在发生的动作，使用现在进行时 be + doing。'
            },
            {
                id: 'tense_003',
                topic: 'past_simple',
                subTopic: '一般过去时',
                level: 'A1',
                type: 'choice',
                question: 'I ___ to the cinema yesterday.',
                options: ['go', 'went', 'have gone', 'was going'],
                answer: 'B',
                explanation: '"yesterday" 是过去时间状语，需用一般过去时。'
            },
            {
                id: 'tense_004',
                topic: 'present_perfect',
                subTopic: '现在完成时',
                level: 'B1',
                type: 'choice',
                question: 'I ___ already ___ the book.',
                options: ['have...read', 'has...read', 'had...read', 'am...reading'],
                answer: 'A',
                explanation: '"already" 常与现在完成时连用，表示动作已完成并对现在有影响。'
            },
            {
                id: 'tense_005',
                topic: 'past_perfect',
                subTopic: '过去完成时',
                level: 'B2',
                type: 'choice',
                question: 'By the time we arrived, the train ___.',
                options: ['left', 'had left', 'has left', 'was leaving'],
                answer: 'B',
                explanation: '"By the time..." 结构中，先发生的动作用过去完成时 had done。'
            },
            {
                id: 'tense_006',
                topic: 'future_tense',
                subTopic: '将来时',
                level: 'B1',
                type: 'fill',
                question: 'I promise I ___ (call) you tomorrow.',
                answer: 'will call',
                alternatives: ["'ll call"],
                explanation: '表示承诺或意愿时，常用 will + 动词原形。'
            }
        ],

        // ---------- 从句类 ----------
        clause: [
            {
                id: 'clause_001',
                topic: 'noun_clause',
                subTopic: '名词性从句',
                level: 'B1',
                type: 'choice',
                question: 'I don\'t know ___.',
                options: ['where does he live', 'where he lives', 'where he live', 'where did he live'],
                answer: 'B',
                explanation: '名词性从句中语序应为陈述语序，不用疑问句语序。'
            },
            {
                id: 'clause_002',
                topic: 'attributive_clause',
                subTopic: '定语从句',
                level: 'B1',
                type: 'choice',
                question: 'This is the book ___ I bought yesterday.',
                options: ['who', 'which', 'what', 'whom'],
                answer: 'B',
                explanation: '先行词是物(book)，关系代词用 which 或 that。'
            },
            {
                id: 'clause_003',
                topic: 'adverbial_clause',
                subTopic: '状语从句',
                level: 'B2',
                type: 'choice',
                question: '___ it was raining, we went out for a walk.',
                options: ['Although', 'Because of', 'Despite', 'In spite of'],
                answer: 'A',
                explanation: '引导让步状语从句需用连词 Although/Though，后面接完整句子。'
            },
            {
                id: 'clause_004',
                topic: 'conditional_clause',
                subTopic: '条件状语从句',
                level: 'B1',
                type: 'choice',
                question: 'If I ___ you, I would accept the offer.',
                options: ['am', 'was', 'were', 'be'],
                answer: 'C',
                explanation: '虚拟语气条件句中，be 动词统一用 were，不论人称。'
            }
        ],

        // ---------- 虚拟语气 ----------
        subjunctive: [
            {
                id: 'subj_001',
                topic: 'subjunctive_mood',
                subTopic: '虚拟语气基本用法',
                level: 'B2',
                type: 'choice',
                question: 'I suggest that he ___ there at once.',
                options: ['go', 'goes', 'went', 'will go'],
                answer: 'A',
                explanation: 'suggest 后的 that 从句中，谓语动词用 should + 动词原形，should 可省略。'
            },
            {
                id: 'subj_002',
                topic: 'wish_subjunctive',
                subTopic: 'wish 虚拟语气',
                level: 'B2',
                type: 'choice',
                question: 'I wish I ___ more about computers.',
                options: ['know', 'knew', 'had known', 'would know'],
                answer: 'B',
                explanation: 'wish + 一般过去时表示对现在的愿望（与事实相反）。'
            },
            {
                id: 'subj_003',
                topic: 'mixed_conditional',
                subTopic: '混合条件句',
                level: 'C1',
                type: 'choice',
                question: 'If you had studied harder, you ___ the exam now.',
                options: ['pass', 'passed', 'would pass', 'would have passed'],
                answer: 'C',
                explanation: '混合条件句：从句指过去(had studied)，主句指现在(would pass)。'
            }
        ],

        // ---------- 主谓一致 ----------
        subject_verb: [
            {
                id: 'sv_001',
                topic: 'subject_verb_agreement',
                subTopic: '主谓一致基本原则',
                level: 'A2',
                type: 'choice',
                question: 'Neither the teacher nor the students ___ here.',
                options: ['is', 'are', 'was', 'be'],
                answer: 'B',
                explanation: 'neither...nor 连接两个主语时，谓语遵循就近原则，与 students 一致用 are。'
            },
            {
                id: 'sv_002',
                topic: 'collective_nouns',
                subTopic: '集合名词的主谓一致',
                level: 'B1',
                type: 'choice',
                question: 'The team ___ having a meeting now.',
                options: ['is', 'are', 'were', 'been'],
                answer: 'A',
                explanation: '集合名词 team 强调整体时用单数；强调成员个体时可用复数。此处强调整体。'
            }
        ],

        // ---------- 冠词与介词 ----------
        articles_prepositions: [
            {
                id: 'ap_001',
                topic: 'articles',
                subTopic: '冠词用法',
                level: 'A1',
                type: 'choice',
                question: '___ moon goes around ___ earth.',
                options: ['The...the', 'A...a', 'The.../', '/...the'],
                answer: 'A',
                explanation: '世界上独一无二的事物前用定冠词 the。'
            },
            {
                id: 'ap_002',
                topic: 'prepositions',
                subTopic: '介词辨析',
                level: 'A2',
                type: 'choice',
                question: 'He arrived ___ London ___ 5 o\'clock ___ Monday morning.',
                options: ['at...in...on', 'in...at...on', 'to...on...in', 'in...at...in'],
                answer: 'B',
                explanation: '大城市用 in，具体时刻用 at，具体某一天的上午/下午/晚上用 on。'
            }
        ],

        // ---------- 非谓语动词 ----------
        non_finite: [
            {
                id: 'nf_001',
                topic: 'gerund',
                subTopic: '动名词',
                level: 'B1',
                type: 'choice',
                question: 'Would you mind ___ the window?',
                options: ['open', 'opening', 'to open', 'opened'],
                answer: 'B',
                explanation: 'mind 后接动名词 doing 作宾语，表示介意做某事。'
            },
            {
                id: 'nf_002',
                topic: 'infinitive',
                subTopic: '不定式',
                level: 'B1',
                type: 'choice',
                question: 'I decided ___ a new car.',
                options: ['buy', 'buying', 'to buy', 'bought'],
                answer: 'C',
                explanation: 'decide 后接不定式 to do 作宾语，表示决定做某事。'
            },
            {
                id: 'nf_003',
                topic: 'participle',
                subTopic: '分词',
                level: 'B2',
                type: 'choice',
                question: 'The book ___ by him is very popular.',
                options: ['writing', 'wrote', 'written', 'write'],
                answer: 'C',
                explanation: 'book 与 write 是被动关系，用过去分词 written 作后置定语。'
            }
        ],

        // ---------- 被动语态 ----------
        passive_voice: [
            {
                id: 'pv_001',
                topic: 'passive_basic',
                subTopic: '被动语态基本形式',
                level: 'A2',
                type: 'choice',
                question: 'English ___ in many countries.',
                options: ['speaks', 'spoke', 'is spoken', 'speaking'],
                answer: 'C',
                explanation: '一般现在时的被动语态结构为 am/is/are + 过去分词。'
            },
            {
                id: 'pv_002',
                topic: 'passive_with_modal',
                subTopic: '含情态动词的被动语态',
                level: 'B1',
                type: 'choice',
                question: 'The work must ___ by tomorrow.',
                options: ['finish', 'finished', 'be finished', 'finishing'],
                answer: 'C',
                explanation: '情态动词的被动语态为：情态动词 + be + 过去分词。'
            }
        ],

        // ---------- 直接引语与间接引语 ----------
        reported_speech: [
            {
                id: 'rs_001',
                topic: 'reported_statement',
                subTopic: '间接引语陈述句',
                level: 'B1',
                type: 'choice',
                question: 'He said, "I am tired." -> He said that he ___.',
                options: ['is tired', 'was tired', 'tired', 'has been tired'],
                answer: 'B',
                explanation: '转述时，时态需向后推一步（backshift），am 变成 was。'
            }
        ],

        // ---------- 倒装与强调 ----------
        inversion_emphasis: [
            {
                id: 'ie_001',
                topic: 'inversion',
                subTopic: '倒装句',
                level: 'C1',
                type: 'choice',
                question: 'Never before ___ such a beautiful sunset.',
                options: ['I have seen', 'have I seen', 'I saw', 'did I see'],
                answer: 'B',
                explanation: '否定副词置于句首时，句子需要部分倒装（助动词提前）。'
            },
            {
                id: 'ie_002',
                topic: 'emphasis',
                subTopic: '强调句型',
                level: 'B2',
                type: 'choice',
                question: 'It was in the park ___ I met her.',
                options: ['where', 'which', 'that', 'when'],
                answer: 'C',
                explanation: '强调句型 It is/was + 被强调部分 + that + 其他成分。'
            }
        ]
    };

    /* ======================== 工具函数 ======================== */

    /**
     * 生成唯一标识符
     * @returns {string} UUID 格式的字符串
     */
    function generateId() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            var r = Math.random() * 16 | 0;
            var v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    /**
     * 获取当前时间戳
     * @returns {number} 时间戳（毫秒）
     */
    function getTimestamp() {
        return new Date().getTime();
    }

    /**
     * Fisher-Yates 洗牌算法 - 数组随机排序
     * @param {Array} arr - 待打乱的数组
     * @returns {Array} 打乱后的新数组
     */
    function shuffleArray(arr) {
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
     * 深拷贝对象
     * @param {*} obj - 待拷贝的对象
     * @returns {*} 拷贝后的对象
     */
    function deepClone(obj) {
        if (obj === null || typeof obj !== 'object') {
            return obj;
        }
        if (obj instanceof Array) {
            var arrCopy = [];
            for (var i = 0; i < obj.length; i++) {
                arrCopy[i] = deepClone(obj[i]);
            }
            return arrCopy;
        }
        var objCopy = {};
        for (var key in obj) {
            if (obj.hasOwnProperty(key)) {
                objCopy[key] = deepClone(obj[key]);
            }
        }
        return objCopy;
    }

    /**
     * 将难度等级转换为数值以便比较
     * @param {string} level - 难度等级 (A1-C2)
     * @returns {number} 对应数值
     */
    function levelToNumber(level) {
        var levels = {
            'A1': 1, 'A2': 2,
            'B1': 3, 'B2': 4,
            'C1': 5, 'C2': 6
        };
        return levels[level] || 3;
    }

    /**
     * 根据用户等级获取匹配的难度范围
     * @param {string} userLevel - 用户等级
     * @returns {Array} 匹配的难度级别数组
     */
    function getLevelRange(userLevel) {
        switch (userLevel) {
            case 'beginner':   return ['A1', 'A2'];
            case 'intermediate': return ['A1', 'A2', 'B1', 'B2'];
            case 'advanced':    return ['B1', 'B2', 'C1', 'C2'];
            default:           return ['A1', 'A2', 'B1'];
        }
    }

    /**
     * 安全地执行 JSON 解析
     * @param {string} str - JSON 字符串
     * @param {*} defaultValue - 解析失败时的默认值
     * @returns {*} 解析结果或默认值
     */
    function safeJsonParse(str, defaultValue) {
        try {
            return JSON.parse(str);
        } catch (e) {
            return defaultValue !== undefined ? defaultValue : null;
        }
    }

    /* ======================== 题库管理 ======================== */

    /**
     * 加载内置题库到内存
     * @private
     */
    function loadBuiltInBank() {
        questionBank = deepClone(builtInQuestionBank);
    }

    /**
     * 初始化题库
     * 如果 localStorage 中有缓存则优先加载，否则使用内置题库
     * @public
     */
    function initQuestionBank() {
        var cachedBank = safeJsonParse(localStorage.getItem('grammar_question_bank'), null);
        if (cachedBank && Object.keys(cachedBank).length > 0) {
            questionBank = cachedBank;
        } else {
            loadBuiltInBank();
        }
        isInitialized = true;
    }

    /**
     * 获取所有可用的语法主题分类
     * @returns {Object} 主题分类对象，键为主题名，值为该主题下的子主题和题目数量
     */
    function getTopics() {
        var topics = {};
        for (var category in questionBank) {
            if (questionBank.hasOwnProperty(category)) {
                var questions = questionBank[category];
                var subTopics = {};
                for (var i = 0; i < questions.length; i++) {
                    var q = questions[i];
                    var subKey = q.subTopic || q.topic;
                    if (!subTopics[subKey]) {
                        subTopics[subKey] = { count: 0, levels: [] };
                    }
                    subTopics[subKey].count++;
                    if (subTopics[subKey].levels.indexOf(q.level) === -1) {
                        subTopics[subKey].levels.push(q.level);
                    }
                }
                topics[category] = {
                    displayName: getCategoryDisplayName(category),
                    totalQuestions: questions.length,
                    subTopics: subTopics
                };
            }
        }
        return topics;
    }

    /**
     * 获取分类的中文名称
     * @param {string} category - 分类标识
     * @returns {string} 中文显示名称
     */
    function getCategoryDisplayName(category) {
        var names = {
            'tense': '时态',
            'clause': '从句',
            'subjunctive': '虚拟语气',
            'subject_verb': '主谓一致',
            'articles_prepositions': '冠词与介词',
            'non_finite': '非谓语动词',
            'passive_voice': '被动语态',
            'reported_speech': '直接引语与间接引语',
            'inversion_emphasis': '倒装与强调'
        };
        return names[category] || category;
    }

    /**
     * 向题库添加新题目
     * @param {Object} question - 题目对象
     * @returns {boolean} 是否添加成功
     */
    function addQuestion(question) {
        if (!question || !question.topic || !question.question || !question.answer) {
            console.error('GrammarCore: 题目缺少必要字段');
            return false;
        }
        if (!question.id) {
            question.id = generateId();
        }
        if (!question.level) {
            question.level = 'B1';
        }
        if (!question.type) {
            question.type = 'choice';
        }

        // 确定所属分类
        var category = determineCategory(question.topic);
        if (!questionBank[category]) {
            questionBank[category] = [];
        }
        questionBank[category].push(question);

        // 自动持久化
        saveQuestionBank();
        return true;
    }

    /**
     * 根据主题确定所属分类
     * @param {string} topic - 主题标识
     * @returns {string} 分类名称
     */
    function determineCategory(topic) {
        var mapping = {
            'present_simple': 'tense', 'present_continuous': 'tense',
            'past_simple': 'tense', 'present_perfect': 'tense',
            'past_perfect': 'tense', 'future_tense': 'tense',
            'noun_clause': 'clause', 'attributive_clause': 'clause',
            'adverbial_clause': 'clause', 'conditional_clause': 'clause',
            'subjunctive_mood': 'subjunctive', 'wish_subjunctive': 'subjunctive',
            'mixed_conditional': 'subjunctive',
            'subject_verb_agreement': 'subjunctive', 'collective_nouns': 'subjunctive',
            'articles': 'articles_prepositions', 'prepositions': 'articles_prepositions',
            'gerund': 'non_finite', 'infinitive': 'non_finite', 'participle': 'non_finite',
            'passive_basic': 'passive_voice', 'passive_with_modal': 'passive_voice',
            'reported_statement': 'reported_speech',
            'inversion': 'inversion_emphasis', 'emphasis': 'inversion_emphasis'
        };
        return mapping[topic] || 'other';
    }

    /**
     * 保存题库到本地存储
     * @private
     */
    function saveQuestionBank() {
        try {
            localStorage.setItem('grammar_question_bank', JSON.stringify(questionBank));
        } catch (e) {
            console.warn('GrammarCore: 无法保存题库到本地存储', e);
        }
    }

    /**
     * 从指定分类获取所有题目
     * @param {string} [category] - 分类名称，不传则获取全部
     * @returns {Array} 题目数组
     */
    function getQuestions(category) {
        if (category && questionBank[category]) {
            return deepClone(questionBank[category]);
        }
        var allQuestions = [];
        for (var cat in questionBank) {
            if (questionBank.hasOwnProperty(cat)) {
                allQuestions = allQuestions.concat(deepClone(questionBank[cat]));
            }
        }
        return allQuestions;
    }

    /**
     * 根据主题筛选题目
     * @param {string} topic - 主题名称
     * @returns {Array} 匹配的题目数组
     */
    function getQuestionsByTopic(topic) {
        var results = [];
        for (var cat in questionBank) {
            if (questionBank.hasOwnProperty(cat)) {
                var questions = questionBank[cat];
                for (var i = 0; i < questions.length; i++) {
                    if (questions[i].topic === topic || questions[i].subTopic === topic) {
                        results.push(deepClone(questions[i]));
                    }
                }
            }
        }
        return results;
    }

    /* ======================== 练习生成器 ======================== */

    /**
     * 根据用户水平和参数生成练习
     * @param {Object} [options] - 生成选项
     * @param {string} [options.category] - 指定分类
     * @param {string} [options.topic] - 指定主题
     * @param {string} [options.level] - 指定难度
     * @param {number} [options.count=10] - 题目数量
     * @param {boolean} [options.shuffle=true] - 是否随机打乱顺序
     * @param {boolean} [options.includeMistakes=false] - 是否包含错题
     * @returns {Object} 练习对象，包含题目数组和元信息
     */
    function generateExercise(options) {
        options = options || {};
        var count = options.count || 10;
        var shuffle = options.shuffle !== false;
        var targetCategory = options.category;
        var targetTopic = options.topic;
        var targetLevel = options.level || currentLevel;
        var includeMistakes = options.includeMistakes || false;

        // 收集候选题目
        var candidates = [];
        var levelRange = getLevelRange(targetLevel);

        if (targetCategory && questionBank[targetCategory]) {
            candidates = filterByLevel(questionBank[targetCategory], levelRange);
        } else if (targetTopic) {
            candidates = filterByLevel(getQuestionsByTopic(targetTopic), levelRange);
        } else {
            for (var cat in questionBank) {
                if (questionBank.hasOwnProperty(cat)) {
                    candidates = candidates.concat(
                        filterByLevel(questionBank[cat], levelRange)
                    );
                }
            }
        }

        // 如果包含错题，优先加入错题
        if (includeMistakes && mistakeCollection.length > 0) {
            var mistakeIds = {};
            for (var m = 0; m < mistakeCollection.length; m++) {
                mistakeIds[mistakeCollection[m].questionId] = true;
            }
            var prioritized = [];
            var normal = [];
            for (var c = 0; c < candidates.length; c++) {
                if (mistakeIds[candidates[c].id]) {
                    prioritized.push(candidates[c]);
                } else {
                    normal.push(candidates[c]);
                }
            }
            candidates = prioritized.concat(normal);
        }

        // 截取并打乱
        if (candidates.length > count) {
            candidates = candidates.slice(0, count);
        }
        if (shuffle) {
            candidates = shuffleArray(candidates);
        }

        // 创建练习会话
        var exercise = {
            id: generateId(),
            questions: candidates,
            totalCount: candidates.length,
            currentIndex: 0,
            correctCount: 0,
            wrongCount: 0,
            answers: {},
            startTime: getTimestamp(),
            status: 'active',      // active, paused, completed
            settings: {
                category: targetCategory,
                topic: targetTopic,
                level: targetLevel,
                count: count,
                includeMistakes: includeMistakes
            }
        };

        currentSession = exercise;
        return exercise;
    }

    /**
     * 按难度级别过滤题目
     * @param {Array} questions - 题目数组
     * @param {Array} levelRange - 允许的难度级别
     * @returns {Array} 过滤后的题目
     */
    function filterByLevel(questions, levelRange) {
        var results = [];
        for (var i = 0; i < questions.length; i++) {
            if (levelRange.indexOf(questions[i].level) !== -1) {
                results.push(deepClone(questions[i]));
            }
        }
        return results;
    }

    /* ======================== 答题判定引擎 ======================== */

    /**
     * 判定答案是否正确
     * @param {Object} question - 题目对象
     * @param {string|Array} userAnswer - 用户提交的答案
     * @returns {Object} 判定结果对象
     */
    function judgeAnswer(question, userAnswer) {
        var result = {
            correct: false,
            userAnswer: userAnswer,
            correctAnswer: question.answer,
            questionId: question.id,
            timestamp: getTimestamp(),
            explanation: question.explanation || ''
        };

        if (question.type === 'choice') {
            // 选择题判定
            var normalizedUser = String(userAnswer).toUpperCase().trim();
            var normalizedCorrect = String(question.answer).toUpperCase().trim();

            if (normalizedUser === normalizedCorrect) {
                result.correct = true;
            } else {
                // 处理多选情况（如 "AB" 对比 "BA"）
                var sortedUser = normalizedUser.split('').sort().join('');
                var sortedCorrect = normalizedCorrect.split('').sort().join('');
                if (sortedUser === sortedCorrect) {
                    result.correct = true;
                }
            }
        } else if (question.type === 'fill') {
            // 填空题判定 - 忽略大小写和多余空格
            var fillAnswer = normalizeFillAnswer(userAnswer);
            var correctFillAnswer = normalizeFillAnswer(question.answer);
            if (fillAnswer === correctFillAnswer) {
                result.correct = true;
            } else if (question.alternatives) {
                // 检查备选答案
                for (var i = 0; i < question.alternatives.length; i++) {
                    if (normalizeFillAnswer(question.alternatives[i]) === fillAnswer) {
                        result.correct = true;
                        break;
                    }
                }
            }
        } else if (question.type === 'correct') {
            // 改错题判定
            var corrUser = String(userAnswer).toLowerCase().trim();
            var corrCorrect = String(question.answer).toLowerCase().trim();
            result.correct = (corrUser === corrCorrect);
        }

        return result;
    }

    /**
     * 规范化填空题答案（忽略大小写、首尾空格、多余空格）
     * @param {string} answer - 原始答案
     * @returns {string} 规范化后的答案
     */
    function normalizeFillAnswer(answer) {
        if (typeof answer !== 'string') {
            return '';
        }
        return answer.toLowerCase().replace(/\s+/g, '').trim();
    }

    /**
     * 提交单个答案并更新会话状态
     * @param {string} questionId - 题目ID
     * @param {string|Array} userAnswer - 用户答案
     * @returns {Object} 判定结果
     */
    function submitAnswer(questionId, userAnswer) {
        if (!currentSession) {
            console.error('GrammarCore: 没有活动的练习会话');
            return null;
        }

        // 找到对应题目
        var question = null;
        for (var i = 0; i < currentSession.questions.length; i++) {
            if (currentSession.questions[i].id === questionId) {
                question = currentSession.questions[i];
                break;
            }
        }

        if (!question) {
            console.error('GrammarCore: 未找到题目 ID=' + questionId);
            return null;
        }

        // 判定答案
        var result = judgeAnswer(question, userAnswer);

        // 记录答案
        currentSession.answers[questionId] = result;

        // 更新统计
        if (result.correct) {
            currentSession.correctCount++;
        } else {
            currentSession.wrongCount++;
            // 收集错题
            collectMistake(question, userAnswer, result);
        }

        // 推进当前索引
        currentSession.currentIndex++;

        // 检查是否完成
        if (currentSession.currentIndex >= currentSession.totalCount) {
            completeSession();
        }

        // 更新进度
        updateProgress(question.topic, result.correct);

        return result;
    }

    /* ======================== 进度跟踪 ======================== */

    /**
     * 加载进度数据
     * @private
     */
    function loadProgress() {
        var saved = safeJsonParse(localStorage.getItem('grammar_progress'), {});
        progressData = saved;
    }

    /**
     * 保存进度数据
     * @private
     */
    function saveProgress() {
        try {
            localStorage.setItem('grammar_progress', JSON.stringify(progressData));
        } catch (e) {
            console.warn('GrammarCore: 无法保存进度数据', e);
        }
    }

    /**
     * 更新某个主题的学习进度
     * @param {string} topic - 主题名称
     * @param {boolean} isCorrect - 本次答题是否正确
     */
    function updateProgress(topic, isCorrect) {
        if (!progressData[topic]) {
            progressData[topic] = {
                totalAttempts: 0,
                correctCount: 0,
                mastery: 0,
                lastPractice: null,
                history: []
            };
        }

        var data = progressData[topic];
        data.totalAttempts++;
        data.lastPractice = new Date().toISOString();

        if (isCorrect) {
            data.correctCount++;
        }

        // 计算掌握度（加权算法：最近20次答题的正确率）
        data.history.push(isCorrect ? 1 : 0);
        if (data.history.length > 20) {
            data.history.shift();
        }

        var recentSum = 0;
        for (var i = 0; i < data.history.length; i++) {
            recentSum += data.history[i];
        }
        data.mastery = Math.round((recentSum / data.history.length) * 100);

        saveProgress();
    }

    /**
     * 获取某个主题的进度信息
     * @param {string} topic - 主题名称
     * @returns {Object|null} 进度信息对象
     */
    function getProgress(topic) {
        if (topic) {
            return progressData[topic] ? deepClone(progressData[topic]) : null;
        }
        return deepClone(progressData);
    }

    /**
     * 获取总体学习统计
     * @returns {Object} 总体统计数据
     */
    function getOverallStats() {
        var stats = {
            totalTopics: 0,
            masteredTopics: 0,
            learningTopics: 0,
            notStartedTopics: 0,
            totalAttempts: 0,
            overallAccuracy: 0,
            totalMistakes: mistakeCollection.length,
            totalSessions: sessionHistory.length
        };

        var totalAccuracySum = 0;
        var accuracyCount = 0;

        for (var topic in progressData) {
            if (progressData.hasOwnProperty(topic)) {
                stats.totalTopics++;
                stats.totalAttempts += progressData[topic].totalAttempts;

                if (progressData[topic].mastery >= 80) {
                    stats.masteredTopics++;
                } else if (progressData[topic].mastery >= 30) {
                    stats.learningTopics++;
                } else {
                    stats.notStartedTopics++;
                }

                if (progressData[topic].totalAttempts > 0) {
                    totalAccuracySum += (progressData[topic].correctCount / progressData[topic].totalAttempts) * 100;
                    accuracyCount++;
                }
            }
        }

        stats.overallAccuracy = accuracyCount > 0 ? Math.round(totalAccuracySum / accuracyCount) : 0;
        return stats;
    }

    /**
     * 重置某个主题的进度
     * @param {string} topic - 主题名称
     */
    function resetProgress(topic) {
        if (progressData[topic]) {
            delete progressData[topic];
            saveProgress();
        }
    }

    /**
     * 重置所有进度数据
     */
    function resetAllProgress() {
        progressData = {};
        mistakeCollection = [];
        sessionHistory = [];
        saveProgress();
        localStorage.removeItem('grammar_mistakes');
        localStorage.removeItem('grammar_sessions');
    }

    /* ======================== 错题收集 ======================== */

    /**
     * 收集一道错题
     * @param {Object} question - 题目对象
     * @param {*} userAnswer - 用户错误答案
     * @param {Object} judgeResult - 判定结果
     * @private
     */
    function collectMistake(question, userAnswer, judgeResult) {
        var mistake = {
            id: generateId(),
            questionId: question.id,
            question: deepClone(question),
            wrongAnswer: userAnswer,
            correctAnswer: question.answer,
            topic: question.topic,
            subTopic: question.subTopic,
            timestamp: getTimestamp(),
            timesWrong: 1,
            lastWrong: new Date().toISOString()
        };

        // 检查是否已有相同题目的错题记录
        var existingIndex = -1;
        for (var i = 0; i < mistakeCollection.length; i++) {
            if (mistakeCollection[i].questionId === question.id) {
                existingIndex = i;
                break;
            }
        }

        if (existingIndex !== -1) {
            // 更新已有记录
            mistakeCollection[existingIndex].wrongAnswer = userAnswer;
            mistakeCollection[existingIndex].timesWrong++;
            mistakeCollection[existingIndex].lastWrong = new Date().toISOString();
        } else {
            // 新增错题
            mistakeCollection.push(mistake);
        }

        // 限制每个主题的错题数量
        trimMistakes();
        saveMistakes();
    }

    /**
     * 裁剪错题集合，确保不超过上限
     * @private
     */
    function trimMistakes() {
        if (mistakeCollection.length <= config.maxMistakesPerTopic * 10) {
            return;
        }
        // 按错误次数排序，保留错误次数多的
        mistakeCollection.sort(function(a, b) {
            return b.timesWrong - a.timesWrong;
        });
        mistakeCollection = mistakeCollection.slice(0, config.maxMistakesPerTopic * 10);
    }

    /**
     * 保存错题到本地存储
     * @private
     */
    function saveMistakes() {
        try {
            localStorage.setItem('grammar_mistakes', JSON.stringify(mistakeCollection));
        } catch (e) {
            console.warn('GrammarCore: 无法保存错题数据', e);
        }
    }

    /**
     * 加载错题数据
     * @private
     */
    function loadMistakes() {
        var saved = safeJsonParse(localStorage.getItem('grammar_mistakes'), []);
        mistakeCollection = saved;
    }

    /**
     * 获取所有错题
     * @param {string} [topic] - 可选的主题过滤
     * @returns {Array} 错题数组
     */
    function getMistakes(topic) {
        if (topic) {
            var filtered = [];
            for (var i = 0; i < mistakeCollection.length; i++) {
                if (mistakeCollection[i].topic === topic || mistakeCollection[i].subTopic === topic) {
                    filtered.push(deepClone(mistakeCollection[i]));
                }
            }
            return filtered;
        }
        return deepClone(mistakeCollection);
    }

    /**
     * 移除一条错题（答对后调用）
     * @param {string} mistakeId - 错题ID
     * @returns {boolean} 是否移除成功
     */
    function removeMistake(mistakeId) {
        for (var i = 0; i < mistakeCollection.length; i++) {
            if (mistakeCollection[i].id === mistakeId) {
                mistakeCollection.splice(i, 1);
                saveMistakes();
                return true;
            }
        }
        return false;
    }

    /**
     * 清空所有错题
     */
    function clearMistakes() {
        mistakeCollection = [];
        saveMistakes();
    }

    /* ======================== 练习会话管理 ======================== */

    /**
     * 创建新的练习会话
     * @param {Object} [options] - 练习选项（传递给 generateExercise）
     * @returns {Object} 会话对象
     */
    function createSession(options) {
        // 如果有未完成的会话，先结束它
        if (currentSession && currentSession.status === 'active') {
            pauseSession();
        }

        var exercise = generateExercise(options);
        exercise.status = 'active';
        currentSession = exercise;
        return exercise;
    }

    /**
     * 暂停当前会话
     * @returns {Object|null} 会话快照
     */
    function pauseSession() {
        if (!currentSession || currentSession.status !== 'active') {
            return null;
        }
        currentSession.status = 'paused';
        currentSession.pausedAt = getTimestamp();
        saveCurrentSession();
        return deepClone(currentSession);
    }

    /**
     * 恢复暂停的会话
     * @returns {Object|null} 恢复后的会话
     */
    function resumeSession() {
        if (!currentSession || currentSession.status !== 'paused') {
            return null;
        }
        currentSession.status = 'active';
        delete currentSession.pausedAt;
        return deepClone(currentSession);
    }

    /**
     * 完成当前会话
     * @returns {Object} 完成的会话摘要
     */
    function completeSession() {
        if (!currentSession) {
            return null;
        }

        currentSession.status = 'completed';
        currentSession.endTime = getTimestamp();
        currentSession.duration = currentSession.endTime - currentSession.startTime;
        currentSession.score = currentSession.totalCount > 0
            ? Math.round((currentSession.correctCount / currentSession.totalCount) * 100)
            : 0;

        // 记录到历史
        var summary = {
            id: currentSession.id,
            score: currentSession.score,
            correctCount: currentSession.correctCount,
            wrongCount: currentSession.wrongCount,
            totalCount: currentSession.totalCount,
            duration: currentSession.duration,
            completedAt: new Date().toISOString(),
            settings: currentSession.settings
        };
        sessionHistory.unshift(summary);

        // 只保留最近50条历史
        if (sessionHistory.length > 50) {
            sessionHistory = sessionHistory.slice(0, 50);
        }

        saveSessions();
        syncToServer(summary);
        return summary;
    }

    /**
     * 获取当前活动会话
     * @returns {Object|null} 当前会话
     */
    function getCurrentSession() {
        return currentSession ? deepClone(currentSession) : null;
    }

    /**
     * 获取会话历史
     * @param {number} [limit=20] - 返回条数限制
     * @returns {Array} 历史记录数组
     */
    function getSessionHistory(limit) {
        limit = limit || 20;
        return sessionHistory.slice(0, limit);
    }

    /**
     * 保存当前会话
     * @private
     */
    function saveCurrentSession() {
        try {
            localStorage.setItem('grammar_current_session', JSON.stringify(currentSession));
        } catch (e) {
            console.warn('GrammarCore: 无法保存当前会话');
        }
    }

    /**
     * 保存会话历史
     * @private
     */
    function saveSessions() {
        try {
            localStorage.setItem('grammar_sessions', JSON.stringify(sessionHistory));
        } catch (e) {
            console.warn('GrammarCore: 无法保存会话历史');
        }
    }

    /**
     * 尝试恢复上次未完成的会话
     * @returns {Object|null} 恢复的会话
     */
    function restoreLastSession() {
        var saved = safeJsonParse(localStorage.getItem('grammar_current_session'), null);
        if (saved && (saved.status === 'active' || saved.status === 'paused')) {
            currentSession = saved;
            return deepClone(currentSession);
        }
        return null;
    }

    /* ======================== API 通信 ======================== */

    /**
     * 与后端服务器同步进度数据
     * @param {Object} sessionSummary - 会话摘要
     * @private
     */
    function syncToServer(sessionSummary) {
        if (typeof XMLHttpRequest === 'undefined') {
            return;
        }

        try {
            var xhr = new XMLHttpRequest();
            xhr.open('POST', apiBaseUrl + '/sync', true);
            xhr.setRequestHeader('Content-Type', 'application/json');
            xhr.timeout = 10000;

            xhr.onreadystatechange = function() {
                if (xhr.readyState === 4) {
                    if (xhr.status === 200) {
                        var response = safeJsonParse(xhr.responseText, {});
                        if (response.success) {
                            console.log('GrammarCore: 进度同步成功');
                        }
                    }
                }
            };

            xhr.send(JSON.stringify({
                session: sessionSummary,
                progress: progressData,
                mistakes: mistakeCollection.length,
                timestamp: getTimestamp()
            }));
        } catch (e) {
            console.warn('GrammarCore: 同步失败（离线模式）', e);
        }
    }

    /**
     * 从服务器拉取最新题库
     * @param {Function} callback - 回调函数
     */
    function fetchRemoteBank(callback) {
        if (typeof XMLHttpRequest === 'undefined') {
            if (callback) callback(null, '不支持网络请求');
            return;
        }

        try {
            var xhr = new XMLHttpRequest();
            xhr.open('GET', apiBaseUrl + '/questions', true);
            xhr.timeout = 15000;

            xhr.onreadystatechange = function() {
                if (xhr.readyState === 4) {
                    if (xhr.status === 200) {
                        var response = safeJsonParse(xhr.responseText, null);
                        if (response && response.questions) {
                            questionBank = response.questions;
                            saveQuestionBank();
                            if (callback) callback(response, null);
                        } else {
                            if (callback) callback(null, '无效的服务器响应');
                        }
                    } else {
                        if (callback) callback(null, 'HTTP ' + xhr.status);
                    }
                }
            };

            xhr.onerror = function() {
                if (callback) callback(null, '网络请求失败');
            };

            xhr.send();
        } catch (e) {
            if (callback) callback(null, e.message);
        }
    }

    /**
     * 设置 API 基础地址
     * @param {string} url - API 基础地址
     */
    function setApiBaseUrl(url) {
        apiBaseUrl = url;
    }

    /* ======================== 配置管理 ======================== */

    /**
     * 更新配置项
     * @param {Object} newConfig - 新配置对象
     */
    function setConfig(newConfig) {
        if (newConfig && typeof newConfig === 'object') {
            for (var key in newConfig) {
                if (newConfig.hasOwnProperty(key) && config.hasOwnProperty(key)) {
                    config[key] = newConfig[key];
                }
            }
        }
    }

    /**
     * 获取当前配置
     * @returns {Object} 配置副本
     */
    function getConfig() {
        return deepClone(config);
    }

    /**
     * 设置用户等级
     * @param {string} level - 等级 (beginner/intermediate/advanced)
     */
    function setLevel(level) {
        var validLevels = ['beginner', 'intermediate', 'advanced'];
        if (validLevels.indexOf(level) !== -1) {
            currentLevel = level;
            try {
                localStorage.setItem('grammar_user_level', level);
            } catch (e) {}
        }
    }

    /**
     * 获取当前用户等级
     * @returns {string} 当前等级
     */
    function getLevel() {
        return currentLevel;
    }

    /* ======================== 初始化 ======================== */

    /**
     * 模块初始化方法
     * 加载所有本地缓存的数据，准备就绪
     * @public
     */
    function init() {
        if (isInitialized) {
            return;
        }

        // 加载用户等级
        var savedLevel = localStorage.getItem('grammar_user_level');
        if (savedLevel) {
            currentLevel = savedLevel;
        }

        // 加载各项数据
        initQuestionBank();
        loadProgress();
        loadMistakes();

        // 加载会话历史
        var savedSessions = safeJsonParse(localStorage.getItem('grammar_sessions'), []);
        sessionHistory = savedSessions;

        // 尝试恢复上次会话
        restoreLastSession();

        isInitialized = true;
        console.log('GrammarCore: 模块初始化完成');
    }

    /**
     * 销毁模块，清理资源
     * @public
     */
    function destroy() {
        if (currentSession && currentSession.status === 'active') {
            pauseSession();
        }
        isInitialized = false;
        currentSession = null;
    }

    /* ======================== 公开 API ======================== */

    return {
        // 初始化
        init: init,
        destroy: destroy,

        // 题库管理
        initQuestionBank: initQuestionBank,
        getTopics: getTopics,
        addQuestion: addQuestion,
        getQuestions: getQuestions,
        getQuestionsByTopic: getQuestionsByTopic,
        fetchRemoteBank: fetchRemoteBank,

        // 练习生成
        generateExercise: generateExercise,
        createSession: createSession,

        // 答题判定
        judgeAnswer: judgeAnswer,
        submitAnswer: submitAnswer,

        // 进度跟踪
        getProgress: getProgress,
        getOverallStats: getOverallStats,
        resetProgress: resetProgress,
        resetAllProgress: resetAllProgress,

        // 错题收集
        getMistakes: getMistakes,
        removeMistake: removeMistake,
        clearMistakes: clearMistakes,

        // 会话管理
        getCurrentSession: getCurrentSession,
        pauseSession: pauseSession,
        resumeSession: resumeSession,
        completeSession: completeSession,
        getSessionHistory: getSessionHistory,
        restoreLastSession: restoreLastSession,

        // 配置
        setConfig: setConfig,
        getConfig: getConfig,
        setLevel: setLevel,
        getLevel: getLevel,
        setApiBaseUrl: setApiBaseUrl,

        // 工具方法（供其他模块使用）
        shuffleArray: shuffleArray,
        deepClone: deepClone,
        normalizeFillAnswer: normalizeFillAnswer,
        levelToNumber: levelToNumber,
        getLevelRange: getLevelRange
    };
})();
