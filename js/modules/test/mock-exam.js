/**
 * MockExam - 通用模拟考试引擎
 *
 * 功能概述：
 * - 可配置考试模板（题目数量、时间、分值分布）
 * - 多种考试模式（练习/模拟/正式）
 * - 完整答题卡系统（可跳题、标记不确定、已答/未答状态）
 * - 倒计时提醒（剩余5分钟警告）
 * - 自动交卷功能
 * - 智能评分引擎（客观题自动评分+主观题自评）
 * - 成绩单生成与展示
 * - 错题回顾模式
 * - 考试统计分析（用时分布、正确率分布）
 * - 内置CET-6/雅思/托福等模板配置
 *
 * @module MockExam
 * @author English Learning Platform
 * @version 1.0.0
 */
var MockExam = (function() {
    'use strict';

    /* ======================== 常量定义 ======================== */

    // 考试模式枚举
    var EXAM_MODES = {
        PRACTICE: 'practice',     // 练习模式：无时间限制，可看答案
        SIMULATION: 'simulation', // 模拟模式：有时间限制，有倒计时
        FORMAL: 'formal'          // 正式模式：严格计时，不可暂停
    };

    // 题目类型枚举
    var QUESTION_TYPES = {
        SINGLE_CHOICE: 'single_choice',      // 单选题
        MULTIPLE_CHOICE: 'multiple_choice',   // 多选题
        TRUE_FALSE: 'true_false',             // 判断题
        FILL_BLANK: 'fill_blank',            // 填空题
        SHORT_ANSWER: 'short_answer',         // 简答题
        ESSAY: 'essay'                        // 作文/论述题
    };

    /* ======================== 内置考试模板 ======================== */

    /**
     * 预设考试模板库
     */
    var EXAM_TEMPLATES = {
        // CET-6 六级考试模板
        cet6: {
            id: 'cet6',
            name: '大学英语六级(CET-6)',
            description: '按照六级考试大纲设计，总分710分',
            totalTime: 130, // 分钟
            sections: [
                { name: '写作', key: 'writing', time: 30, weight: 15, type: 'subjective' },
                { name: '听力', key: 'listening', time: 30, weight: 35, type: 'objective' },
                { name: '阅读', key: 'reading', time: 40, weight: 35, type: 'objective' },
                { name: '翻译', key: 'translation', time: 30, weight: 15, type: 'subjective' }
            ],
            passingScore: 425,
            totalScore: 710,
            questionConfig: {
                writing: { count: 1, type: QUESTION_TYPES.ESSAY, scoreEach: 106.5 },
                listening: { count: 25, type: QUESTION_TYPES.SINGLE_CHOICE, scoreEach: 9.94 },
                reading: { count: 30, type: 'mixed', scoreEach: 8.28 },
                translation: { count: 1, type: QUESTION_TYPES.SHORT_ANSWER, scoreEach: 106.5 }
            }
        },

        // IELTS 雅思模板
        ielts: {
            id: 'ielts',
            name: '雅思(IELTS)模拟',
            description: '学术类雅思考试模拟，满分9分',
            totalTime: 165, // 分钟（不含口语）
            sections: [
                { name: '听力', key: 'listening', time: 30, weight: 25, type: 'objective' },
                { name: '阅读', key: 'reading', time: 60, weight: 25, type: 'objective' },
                { name: '写作Task1', key: 'writing1', time: 20, weight: 16.5, type: 'subjective' },
                { name: '写作Task2', key: 'writing2', time: 40, weight: 33.5, type: 'subjective' }
            ],
            passingScore: 6.0,
            totalScore: 9.0,
            scoringType: 'band', // 雅思使用band评分
            questionConfig: {
                listening: { count: 40, type: QUESTION_TYPES.SINGLE_CHOICE, scoreEach: 0.225 },
                reading: { count: 40, type: 'mixed', scoreEach: 0.225 },
                writing1: { count: 1, type: QUESTION_TYPES.ESSAY, maxScore: 9 },
                writing2: { count: 1, type: QUESTION_TYPES.ESSAY, maxScore: 9 }
            }
        },

        // TOEFL 托福模板
        toefl: {
            id: 'toefl',
            name: '托福(TOEFL)模拟',
            description: '托福iBT考试模拟，满分120分',
            totalTime: 180, // 分钟（不含口语约17分钟）
            sections: [
                { name: '阅读', key: 'reading', time: 54, weight: 30, type: 'objective' },
                { name: '听力', key: 'listening', time: 41, weight: 30, type: 'objective' },
                { name: '口语', key: 'speaking', time: 17, weight: 20, type: 'subjective' },
                { name: '写作', key: 'writing', time: 50, weight: 20, type: 'subjective' }
            ],
            passingScore: 80,
            totalScore: 120,
            questionConfig: {
                reading: { count: 30, type: QUESTION_TYPES.SINGLE_CHOICE, scoreEach: 1.2 },
                listening: { count: 28, type: QUESTION_TYPES.SINGLE_CHOICE, scoreEach: 1.29 },
                speaking: { count: 4, type: QUESTION_TYPES.SHORT_ANSWER, maxScore: 30 },
                writing: { count: 2, type: QUESTION_TYPES.ESSAY, maxScore: 30 }
            }
        },

        // 自定义通用模板
        custom: {
            id: 'custom',
            name: '自定义考试',
            description: '根据需要自由配置的通用考试模板',
            totalTime: 60,
            sections: [
                { name: '第一部分', key: 'part1', time: 30, weight: 50, type: 'objective' },
                { name: '第二部分', key: 'part2', time: 30, weight: 50, type: 'mixed' }
            ],
            passingScore: 60,
            totalScore: 100,
            questionConfig: {}
        }
    };

    /* ======================== 内置示例题库（用于各模板） ======================== */

    /**
     * CET-6 示例题目
     */
    var _cet6Questions = {
        listening: [
            { id: 'c6_l1', type: 'single_choice', q: 'What does the man imply about the project?', options: ['It is too expensive', 'It needs more planning', 'It will start next month', 'It has been cancelled'], answer: 1, score: 9.94, transcript: 'M: The project deadline is approaching, but we still haven\'t finalized the budget.\nW: Perhaps we should reconsider the timeline before committing resources.' },
            { id: 'c6_l2', type: 'single_choice', q: 'According to the speaker, what is the main cause of urban pollution?', options: ['Industrial emissions', 'Vehicle exhaust', 'Agricultural runoff', 'Construction dust'], answer: 1, score: 9.94, transcript: 'While industrial emissions contribute significantly, studies consistently show that vehicle exhaust accounts for over 60% of urban air pollution in metropolitan areas.' },
            { id: 'c6_l3', type: 'single_choice', q: 'What can be inferred about the woman\'s attitude?', options: ['She is enthusiastic', 'She is skeptical', 'She is indifferent', 'She is confused'], answer: 1, score: 9.94, transcript: 'W: I find the methodology in this study rather questionable. The sample size seems inadequate for such broad conclusions.' },
            { id: 'c6_l4', type: 'single_choice', q: 'What does the research suggest about remote work?', options: ['It reduces productivity', 'It increases job satisfaction', 'It has no significant effect', 'It depends on the industry'], answer: 1, score: 9.94, transcript: 'Recent meta-analyses indicate that remote work arrangements correlate positively with employee satisfaction metrics, though productivity outcomes vary considerably across sectors.' },
            { id: 'c6_l5', type: 'single_choice', q: 'Why does the professor mention the 2008 financial crisis?', options: ['As a historical example', 'To predict future trends', 'To criticize current policies', 'As an unrelated topic'], answer: 0, score: 9.94, transcript: 'The 2008 financial crisis serves as a pertinent case study for understanding systemic risk in interconnected markets.' }
        ],
        reading: [
            { id: 'c6_r1', type: 'single_choice', passage: 'The phenomenon of "digital nomadism" represents a fundamental shift in how knowledge workers conceptualize the relationship between geography and productivity. Enabled by ubiquitous connectivity and cloud-based collaboration tools, professionals increasingly opt for location-independent lifestyles that allow them to work from anywhere – from beachside cafes in Bali to mountain cabins in the Swiss Alps.\n\nProponents argue that this flexibility enhances creativity and well-being by breaking free from the constraints of traditional office environments. Critics, however, point out potential downsides including social isolation, blurred work-life boundaries, and challenges in building long-term professional relationships.', q: 'What is the main idea of this passage?', options: ['Digital tools are improving offices', 'Remote work offers both benefits and drawbacks', 'Everyone should become a digital nomad', 'Traditional offices are obsolete'], answer: 1, score: 8.28 },
            { id: 'c6_r2', type: 'single_choice', passage: 'Neuroplasticity research has revolutionized our understanding of brain development throughout the lifespan. Contrary to long-held beliefs that neural maturation ceases in early adulthood, contemporary neuroscience demonstrates that the adult brain retains remarkable capacity for structural and functional reorganization in response to environmental demands and experiential learning.\n\nThis discovery has profound implications for educational methodologies, rehabilitation strategies, and cognitive enhancement approaches. It suggests that deliberate practice and targeted mental training can produce measurable changes in brain architecture even in older adults.', q: 'What does neuroplasticity research challenge?', options: ['The importance of education', 'The belief that brain development stops in adulthood', 'The effectiveness of rehabilitation', 'The value of mental training'], answer: 1, score: 8.28 },
            { id: 'c6_r3', type: 'multiple_choice', passage: 'Climate change mitigation requires coordinated action across multiple dimensions: technological innovation, policy reform, behavioral adaptation, and international cooperation. No single intervention is sufficient; rather, a portfolio approach combining renewable energy deployment, energy efficiency improvements, sustainable agriculture practices, and carbon pricing mechanisms offers the most promising pathway toward net-zero emissions.', q: 'Which of the following are mentioned as necessary for climate action? (Select all that apply)', options: ['Technological innovation', 'Policy reform', 'Behavioral adaptation', 'International cooperation'], answer: [0, 1, 2, 3], score: 8.28 }
        ]
    };

    /**
     * IELTS 示例题目
     */
    var _ieltsQuestions = {
        listening: [
            { id: 'i_l1', type: 'single_choice', q: 'How much does the gym membership cost per month?', options: ['$25', '$35', '$45', '$55'], answer: 1, score: 0.225, transcript: 'The monthly fee for full access to all facilities including the swimming pool and sauna is thirty-five dollars.' },
            { id: 'i_l2', type: 'single_choice', q: 'When is the library closed?', options: ['Monday', 'Sunday', 'Wednesday afternoon', 'Never'], answer: 1, score: 0.225, transcript: 'Please note that the university library remains open every day except Sundays, when it undergoes routine maintenance.' },
            { id: 'i_l3', type: 'fill_blank', q: 'The lecture will take place in Building ___.', options: ['A', 'B', 'C', 'D'], answer: 2, score: 0.225, transcript: 'All students attending Professor Williams\' lecture on macroeconomics should proceed to Building C, Room 205 at 2 PM sharp.' },
            { id: 'i_l4', type: 'single_choice', q: 'What must students bring to the field trip?', options: ['Lunch', 'Notebook', 'Camera', 'Water bottle'], answer: 0, score: 0.225, transcript: 'Remember to pack your own lunch as there won\'t be any food available at the research station. All other equipment will be provided.' }
        ],
        reading: [
            { id: 'i_r1', type: 'single_choice', passage: 'The Great Barrier Reef, stretching over 2,300 kilometers along the northeastern coast of Australia, is the world\'s largest coral reef system. Composed of nearly 3,000 individual reefs and 900 islands, this natural wonder supports an extraordinary diversity of marine life including over 1,500 species of fish, 400 types of coral, and 240 species of birds.\n\nHowever, the reef faces unprecedented threats from climate change, ocean acidification, agricultural runoff, and coral bleaching events. Scientists warn that without immediate and sustained intervention, up to 90% of coral cover could be lost by 2050.', q: 'What percentage of coral cover could be lost by 2050 according to scientists?', options: ['50%', '70%', '90%', '100%'], answer: 2, score: 0.225 },
            { id: 'i_r2', type: 'true_false', passage: 'Bilingualism has been shown to confer numerous cognitive advantages. Research indicates that individuals who speak more than one language demonstrate enhanced executive function, greater cognitive flexibility, and delayed onset of age-related cognitive decline. The constant need to manage two language systems appears to strengthen neural pathways associated with attention control and task-switching abilities.', q: 'Bilingual people always have higher IQ scores than monolinguals.', options: ['True', 'False', 'Not Given'], answer: 1, score: 0.225 },
            { id: 'i_r3', type: 'single_choice', passage: 'The concept of "sustainable development" gained prominence following the 1987 Brundtland Commission report, which defined it as "development that meets the needs of the present without compromising the ability of future generations to meet their own needs." This definition established three pillars: economic viability, environmental protection, and social equity.', q: 'According to the Brundtland Commission, sustainable development involves how many pillars?', options: ['Two', 'Three', 'Four', 'Five'], answer: 1, score: 0.225 }
        ]
    };

    /**
     * TOEFL 示例题目
     */
    var _toeflQuestions = {
        reading: [
            { id: 't_r1', type: 'single_choice', passage: 'Photosynthesis is the biochemical process by which plants, algae, and certain bacteria convert light energy into chemical energy stored in glucose molecules. This process occurs primarily within chloroplasts, specialized organelles containing chlorophyll pigments that absorb specific wavelengths of electromagnetic radiation.\n\nThe overall chemical equation for photosynthesis can be summarized as: 6CO2 + 6H2O + light energy → C6H12O6 + 6O2. This deceptively simple equation masks a complex series of reactions collectively known as the Calvin cycle and light-dependent reactions, each involving multiple enzymatic steps and electron transport chains.', q: 'Where does photosynthesis primarily occur?', options: ['Mitochondria', 'Nucleus', 'Chloroplasts', 'Ribosomes'], answer: 2, score: 1.2 },
            { id: 't_r2', type: 'single_choice', passage: 'The Industrial Revolution, spanning roughly from 1760 to 1840, fundamentally transformed human society through mechanization, urbanization, and the transition from agrarian to manufacturing economies. This period witnessed unprecedented technological innovations including the steam engine, power loom, and spinning jenny, which dramatically increased production capacity while reducing reliance on manual labor.\n\nHowever, these advances came at considerable social cost. Urban centers became overcrowded, working conditions were often hazardous, child labor was widespread, and environmental degradation accelerated as factories belched smoke into the atmosphere and dumped waste into waterways.', q: 'According to the passage, what was a negative consequence of the Industrial Revolution?', options: ['Decreased production', 'Improved working conditions', 'Environmental degradation', 'Reduced urbanization'], answer: 2, score: 1.2 },
            { id: 't_r3', type: 'single_choice', passage: 'Game theory, a branch of mathematics developed by John von Neumann and Oskar Morgenstern in the 1940s, provides a framework for analyzing strategic interactions between rational decision-makers. The concept of Nash equilibrium, introduced by John Nash in 1951, describes a situation where no player can unilaterally improve their outcome by changing their strategy, given that all other players maintain their current strategies.\n\nApplications of game theory extend far beyond economics into evolutionary biology, political science, computer science, and even philosophy. The prisoner\'s dilemma, perhaps the most famous game-theoretic scenario, illustrates why individuals might not cooperate even when cooperation appears mutually beneficial.', q: 'Who introduced the concept of Nash equilibrium?', options: ['John von Neumann', 'Oskar Morgenstern', 'John Nash', 'Albert Einstein'], answer: 2, score: 1.2 }
        ],
        listening: [
            { id: 't_l1', type: 'single_choice', q: 'What is the professor mainly discussing?', options: ['Ancient history', 'Marine biology', 'Economic theories', 'Artificial intelligence'], answer: 2, score: 1.29, transcript: 'Today we\'re going to explore some fundamental concepts in microeconomics, specifically focusing on supply and demand dynamics and how they determine market equilibrium prices.' },
            { id: 't_l2', type: 'single_choice', q: 'What does the student ask about?', options: ['Exam schedule', 'Office hours', 'Research opportunities', 'Course prerequisites'], answer: 2, score: 1.29, transcript: 'Professor, I was wondering if there might be any research assistant positions available in your lab this semester? I\'m particularly interested in your work on behavioral economics.' }
        ]
    };

    /* ======================== 内部状态 ======================== */
    var _state = {
        // 考试基本信息
        examId: null,
        templateId: null,
        mode: EXAM_MODES.PRACTICE,

        // 当前使用的模板配置
        template: null,
        customConfig: null,

        // 题目数据
        questions: [],           // 所有题目列表
        currentQuestionIndex: 0, // 当前题目索引

        // 用户答案
        answers: {},              // { questionId: userAnswer }
        answerSheet: {},          // 答题卡状态

        // 计时系统
        startTime: null,
        elapsedTime: 0,
        timerInterval: null,
        timeLimit: 0,             // 总时限(秒)
        sectionTimeLimits: {},    // 各段时限
        sectionStartTime: null,
        sectionElapsed: {},
        warningsShown: { fiveMin: false },

        // 标记系统
        markedQuestions: [],      // 标记为不确定的题目ID

        // 结果数据
        result: null,
        reviewMode: false,        // 是否在错题回顾模式

        // 统计数据
        stats: {
            questionTimes: {},    // 每道题用时
            firstAnswerChanges: 0 // 改答案次数
        },

        // 配置
        config: {
            autoSubmitOnTimeUp: true,
            showCorrectAnswer: true,
            allowReview: true,
            shuffleQuestions: false,
            warnAtRemaining: 300  // 剩余秒数时警告(默认5分钟)
        }
    };

    /* ======================== 工具函数 ======================== */

    function _loadState() {
        try {
            var saved = localStorage.getItem('mockExam_state');
            if (saved) {
                var data = JSON.parse(saved);
                // 可恢复中断的考试
            }
        } catch (e) {}
    }

    function _saveState() {
        try {
            localStorage.setItem('mockExam_state', JSON.stringify({}));
        } catch (e) {}
    }

    function _formatTime(seconds) {
        var h = Math.floor(seconds / 3600);
        var m = Math.floor((seconds % 3600) / 60);
        var s = seconds % 60;
        if (h > 0) return h + ':' + ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
        return ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
    }

    function _generateId() {
        return 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    }

    /* ======================== 考试初始化核心逻辑 ======================== */

    /**
     * 创建新考试
     * @param {Object} options - 考试配置
     * @param {string} options.templateId - 模板ID (cet6|ielts|toefl|custom)
     * @param {string} options.mode - 考试模式 (practice|simulation|formal)
     * @param {Array} options.questions - 自定义题目数组（可选）
     * @param {Object} options.customConfig - 自定义配置覆盖
     */
    function createExam(options) {
        options = options || {};

        // 选择模板
        var templateId = options.templateId || 'custom';
        _state.templateId = templateId;
        _state.template = EXAM_TEMPLATES[templateId] ? _deepCopy(EXAM_TEMPLATES[templateId]) : _deepCopy(EXAM_TEMPLATES.custom);

        // 应用自定义配置
        if (options.customConfig) {
            _state.customConfig = options.customConfig;
            _applyCustomConfig(options.customConfig);
        }

        // 设置模式
        _state.mode = options.mode || EXAM_MODES.PRACTICE;

        // 生成或加载题目
        if (options.questions && options.questions.length > 0) {
            _state.questions = options.questions;
        } else {
            _state.questions = _generateQuestionsFromTemplate(templateId);
        }

        // 初始化答题卡和答案
        _initializeAnswerData();

        // 设置时间限制
        _state.timeLimit = (_state.template.totalTime || 60) * 60; // 转换为秒
        if (_state.mode === EXAM_MODES.PRACTICE) {
            _state.timeLimit = 0; // 练习模式无限制
        }

        // 初始化统计
        _state.stats = { questionTimes: {}, firstAnswerChanges: 0 };
        _state.warningsShown = { fiveMin: false };
        _state.markedQuestions = [];
        _state.reviewMode = false;
        _state.result = null;
        _state.examId = _generateId();

        console.log('考试已创建: ' + _state.template.name + ' | 模式: ' + _state.mode +
                    ' | 题目数: ' + _state.questions.length);
    }

    /**
     * 深拷贝对象
     * @param {*} obj
     * @returns {*}
     */
    function _deepCopy(obj) {
        if (obj === null || typeof obj !== 'object') return obj;
        if (obj instanceof Array) {
            var copy = [];
            for (var i = 0; i < obj.length; i++) {
                copy[i] = _deepCopy(obj[i]);
            }
            return copy;
        }
        var copyObj = {};
        for (var key in obj) {
            if (obj.hasOwnProperty(key)) {
                copyObj[key] = _deepCopy(obj[key]);
            }
        }
        return copyObj;
    }

    /**
     * 应用自定义配置到模板
     * @param {Object} customConfig
     */
    function _applyCustomConfig(customConfig) {
        if (customConfig.name) _state.template.name = customConfig.name;
        if (customConfig.totalTime) _state.template.totalTime = customConfig.totalTime;
        if (customConfig.sections) _state.template.sections = customConfig.sections;
        if (customConfig.passingScore !== undefined) _state.template.passingScore = customConfig.passingScore;
        if (customConfig.totalScore) _state.template.totalScore = customConfig.totalScore;
        if (customConfig.questionConfig) _state.template.questionConfig = customConfig.questionConfig;
    }

    /**
     * 根据模板生成示例题目
     * @param {string} templateId
     * @returns {Array}
     */
    function _generateQuestionsFromTemplate(templateId) {
        var questions = [];

        switch (templateId) {
            case 'cet6':
                questions = _buildCET6Questions();
                break;
            case 'ielts':
                questions = _buildIELTSQuestions();
                break;
            case 'toefl':
                questions = _buildTOEFLQuestions();
                break;
            default:
                questions = _buildDefaultQuestions();
                break;
        }

        // 为每道题添加序号
        for (var i = 0; i < questions.length; i++) {
            questions[i].index = i + 1;
            if (!questions[i].id) questions[i].id = _generateId();
        }

        return questions;
    }

    /**
     * 构建CET-6示例题目集
     * @returns {Array}
     */
    function _buildCET6Questions() {
        var qs = [];

        // 写作题
        qs.push({
            id: 'c6_writing_1',
            type: QUESTION_TYPES.ESSAY,
            section: 'writing',
            sectionName: '写作',
            q: 'Directions: For this part, you are allowed 30 minutes to write an essay on the topic "The Impact of Social Media on Interpersonal Communication". You should write at least 150 words but no more than 200 words.',
            prompt: 'Social media platforms have transformed how people communicate with each other. Discuss both positive and negative effects of social media on interpersonal relationships.',
            referenceAnswer: '',
            maxScore: 106.5,
            scoringCriteria: ['Content completeness', 'Language accuracy', 'Coherence', 'Vocabulary range']
        });

        // 听力题
        var listenBank = _cet6Questions.listening || [];
        for (var l = 0; l < listenBank.length; l++) {
            var lq = _deepCopy(listenBank[l]);
            lq.section = 'listening';
            lq.sectionName = '听力';
            qs.push(lq);
        }

        // 补充更多听力题以达到目标数量
        while (qs.filter(function(q) { return q.section === 'listening'; }).length < 25) {
            var extraL = {
                id: 'c6_l_extra_' + qs.length,
                type: QUESTION_TYPES.SINGLE_CHOICE,
                section: 'listening',
                sectionName: '听力',
                q: 'What can be inferred from the conversation?',
                options: ['Option A', 'Option B', 'Option C', 'Option D'],
                answer: Math.floor(Math.random() * 4),
                score: 9.94,
                transcript: 'Sample conversation text for additional listening comprehension item.'
            };
            qs.push(extraL);
        }

        // 阅读题
        var readBank = _cet6Questions.reading || [];
        for (var r = 0; r < readBank.length; r++) {
            var rq = _deepCopy(readBank[r]);
            rq.section = 'reading';
            rq.sectionName = '阅读';
            qs.push(rq);
        }

        // 补充阅读题
        while (qs.filter(function(q) { return q.section === 'reading'; }).length < 30) {
            var extraR = {
                id: 'c6_r_extra_' + qs.length,
                type: QUESTION_TYPES.SINGLE_CHOICE,
                section: 'reading',
                sectionName: '阅读',
                passage: 'Sample reading passage for additional comprehension items. This text provides context for answering questions about vocabulary, inference, and detailed understanding.',
                q: 'What is the main purpose of this passage?',
                options: ['To inform', 'To persuade', 'To entertain', 'To describe'],
                answer: 0,
                score: 8.28
            };
            qs.push(extraR);
        }

        // 翻译题
        qs.push({
            id: 'c6_trans_1',
            type: QUESTION_TYPES.SHORT_ANSWER,
            section: 'translation',
            sectionName: '翻译',
            q: '请将以下中文段落翻译成英文：\n\n随着中国经济的快速发展，越来越多的外国学生选择来华留学。他们不仅学习汉语，还深入了解中国的历史和文化。这种文化交流有助于增进各国人民之间的相互理解和友谊。',
            referenceAnswer: 'With the rapid development of China\'s economy, more and more foreign students choose to study in China. They not only learn Chinese but also gain a deep understanding of Chinese history and culture. Such cultural exchange helps enhance mutual understanding and friendship among people of all countries.',
            maxScore: 106.5,
            keyPoints: ['随着...快速发展', '不仅...还...', '深入了解', '增进']
        });

        return qs;
    }

    /**
     * 构建IELTS示例题目集
     * @returns {Array}
     */
    function _buildIELTSQuestions() {
        var qs = [];

        // 听力
        var iListen = _ieltsQuestions.listening || [];
        for (var il = 0; il < iListen.length; il++) {
            var iq = _deepCopy(iListen[il]);
            iq.section = 'listening';
            iq.sectionName = '听力';
            qs.push(iq);
        }
        while (qs.filter(function(q) { return q.section === 'listening'; }).length < 40) {
            qs.push({
                id: 'i_l_extra_' + qs.length,
                type: QUESTION_TYPES.SINGLE_CHOICE,
                section: 'listening',
                sectionName: '听力',
                q: 'What does the speaker say about ___?',
                options: ['Choice A', 'Choice B', 'Choice C', 'Choice D'],
                answer: Math.floor(Math.random() * 4),
                score: 0.225,
                transcript: 'Additional IELTS listening item transcript.'
            });
        }

        // 阅读
        var iRead = _ieltsQuestions.reading || [];
        for (var ir = 0; ir < iRead.length; ir++) {
            var irq = _deepCopy(iRead[ir]);
            irq.section = 'reading';
            irq.sectionName = '阅读';
            qs.push(irq);
        }
        while (qs.filter(function(q) { return q.section === 'reading'; }).length < 40) {
            qs.push({
                id: 'i_r_extra_' + qs.length,
                type: QUESTION_TYPES.SINGLE_CHOICE,
                section: 'reading',
                sectionName: '阅读',
                passage: 'Supplementary IELTS reading passage covering academic topics across various disciplines including science, humanities, and social sciences.',
                q: 'According to the passage, which statement is correct?',
                options: ['Statement A', 'Statement B', 'Statement C', 'Statement D'],
                answer: 0,
                score: 0.225
            });
        }

        // 写作
        qs.push({
            id: 'i_w1_1',
            type: QUESTION_TYPES.ESSAY,
            section: 'writing1',
            sectionName: '写作Task1',
            q: 'Task 1: The chart below shows the percentage of household income spent on different categories in a European country in 2010 and 2020. Summarize the information by selecting and reporting the main features, and make comparisons where relevant.',
            prompt: '(图表描述任务 - 提供数据图表供考生分析)',
            maxScore: 9,
            wordRequirement: 'at least 150 words'
        });
        qs.push({
            id: 'i_w2_1',
            type: QUESTION_TYPES.ESSAY,
            section: 'writing2',
            sectionName: '写作Task2',
            q: 'Task 2: Some people believe that universities should focus on providing academic skills for future careers, while others think that universities should prepare students for life in general. Discuss both views and give your own opinion.',
            prompt: '(议论文 - 讨论双方观点并给出自己的看法)',
            maxScore: 9,
            wordRequirement: 'at least 250 words'
        });

        return qs;
    }

    /**
     * 构建TOEFL示例题目集
     * @returns {Array}
     */
    function _buildTOEFLQuestions() {
        var qs = [];

        // 阅读
        var tRead = _toeflQuestions.reading || [];
        for (var tr = 0; tr < tRead.length; tr++) {
            var tq = _deepCopy(tRead[tr]);
            tq.section = 'reading';
            tq.sectionName = '阅读';
            qs.push(tq);
        }
        while (qs.filter(function(q) { return q.section === 'reading'; }).length < 30) {
            qs.push({
                id: 't_r_extra_' + qs.length,
                type: QUESTION_TYPES.SINGLE_CHOICE,
                section: 'reading',
                sectionName: '阅读',
                passage: 'Additional TOEFL reading passage covering academic subjects. TOEFL passages typically come from university-level textbooks across disciplines like biology, history, literature, and social sciences.',
                q: 'The author mentions ___ in order to:',
                options: ['Illustrate a concept', 'Contrast two ideas', 'Provide evidence', 'Introduce a topic'],
                answer: 0,
                score: 1.2
            });
        }

        // 听力
        var tListen = _toeflQuestions.listening || [];
        for (var tl = 0; tl < tListen.length; tl++) {
            var tlq = _deepCopy(tListen[tl]);
            tlq.section = 'listening';
            tlq.sectionName = '听力';
            qs.push(tlq);
        }
        while (qs.filter(function(q) { return q.section === 'listening'; }).length < 28) {
            qs.push({
                id: 't_l_extra_' + qs.length,
                type: QUESTION_TYPES.SINGLE_CHOICE,
                section: 'listening',
                sectionName: '听力',
                q: 'What does the professor imply when he says this?',
                options: ['Implication A', 'Implication B', 'Implication C', 'Implication D'],
                answer: Math.floor(Math.random() * 4),
                score: 1.29,
                transcript: 'Supplementary TOEFL listening item featuring academic lecture or campus conversation content.'
            });
        }

        // 口语
        for (var ts = 0; ts < 4; ts++) {
            qs.push({
                id: 't_s_' + (ts + 1),
                type: QUESTION_TYPES.SHORT_ANSWER,
                section: 'speaking',
                sectionName: '口语',
                q: 'Speaking Task ' + (ts + 1) + ': Please respond to the following prompt. You have 45 seconds to prepare and 60 seconds to speak.',
                prompt: ts === 0 ? 'Describe a person who has influenced you greatly.' :
                      (ts === 1 ? 'Do you agree or disagree: Students should have part-time jobs during university?' :
                       (ts === 2 ? 'Summarize the main points from the lecture you just heard.' :
                        'Discuss the advantages and disadvantages of online education.')),
                maxScore: 7.5,
                prepTime: 45,
                responseTime: 60
            });
        }

        // 写作
        qs.push({
            id: 't_w_integrated',
            type: QUESTION_TYPES.ESSAY,
            section: 'writing',
            sectionName: '写作-综合',
            q: 'Integrated Writing Task: Summarize the points made in the lecture, explaining how they cast doubt on the points made in the reading passage.',
            prompt: 'You have 20 minutes to plan and write your response. Your response should be 150-225 words.',
            maxScore: 15
        });
        qs.push({
            id: 't_w_independent',
            type: QUESTION_TYPES.ESSAY,
            section: 'writing',
            sectionName: '写作-独立',
            q: 'Independent Writing Task: Do you agree or disagree with the following statement? It is better to work in a team than to work alone. Use specific reasons and examples to support your answer.',
            prompt: 'You have 30 minutes to plan and write your response. Your response should be at least 300 words.',
            maxScore: 15
        });

        return qs;
    }

    /**
     * 构建默认示例题目集
     * @returns {Array}
     */
    function _buildDefaultQuestions() {
        var defaultQs = [];
        var topics = [
            { q: 'What does "ubiquitous" mean?', options: ['Rare', 'Present everywhere', 'Unique', 'Ancient'], answer: 1, type: 'single_choice' },
            { q: 'Choose the correct sentence:', options: ['He don\'t like apples.', 'He doesn\'t like apples.', 'He not like apples.', 'He didn\'t likes apples.'], answer: 1, type: 'single_choice' },
            { q: '"The proposal was unanimously approved" means:', options: ['Rejected by everyone', 'Approved by everyone', 'Delayed indefinitely', 'Modified heavily'], answer: 1, type: 'single_choice' },
            { q: 'Which word is a synonym for "benevolent"?', options: ['Cruel', 'Kind', 'Indifferent', 'Angry'], answer: 1, type: 'single_choice' },
            { q: 'Select the grammatically correct option:', options: ['Neither Tom or Jerry came', 'Neither Tom nor Jerry came', 'Either Tom nor Jerry comes not', 'Neither Tom and Jerry came'], answer: 1, type: 'single_choice' },
            { q: 'The antonym of "ephemeral" is:', options: ['Temporary', 'Permanent', 'Beautiful', 'Simple'], answer: 1, type: 'single_choice' },
            { q: '"To corroborate" means to:', options: ['Deny', 'Confirm', 'Ignore', 'Create'], answer: 1, type: 'single_choice' },
            { q: 'Choose the correct form: She suggested that he ___ earlier.', options: ['come', 'comes', 'came', 'coming'], answer: 0, type: 'single_choice' },
            { q: 'What does "pragmatic" describe?', options: ['Emotional approach', 'Practical approach', 'Theoretical approach', 'Artistic approach'], answer: 1, type: 'single_choice' },
            { q: 'The phrase "by and large" means:', options: ['In detail', 'Generally speaking', 'Rarely', 'Completely'], answer: 1, type: 'single_choice' }
        ];

        for (var i = 0; i < topics.length; i++) {
            defaultQs.push({
                id: 'default_q_' + i,
                type: topics[i].type,
                section: 'part1',
                sectionName: '第一部分',
                q: topics[i].q,
                options: topics[i].options,
                answer: topics[i].answer,
                score: 10
            });
        }

        // 加一道主观题
        defaultQs.push({
            id: 'default_essay_1',
            type: QUESTION_TYPES.ESSAY,
            section: 'part2',
            sectionName: '第二部分',
            q: 'Please write a short essay (100-150 words) on the following topic:\n"The Importance of Lifelong Learning"',
            maxScore: 50,
            scoringCriteria: ['Content', 'Organization', 'Language use', 'Vocabulary']
        });

        return defaultQs;
    }

    /**
     * 初始化答题数据结构
     */
    function _initializeAnswerData() {
        _state.answers = {};
        _state.answerSheet = {};
        for (var i = 0; i < _state.questions.length; i++) {
            var qid = _state.questions[i].id;
            _state.answers[qid] = null;
            _state.answerSheet[qid] = {
                answered: false,
                marked: false,
                visited: false,
                timeSpent: 0
            };
        }
    }

    /* ======================== 考试流程控制 ======================== */

    /**
     * 开始考试
     */
    function startExam() {
        _state.currentQuestionIndex = 0;
        _state.startTime = Date.now();
        _state.elapsedTime = 0;
        _state.sectionStartTime = Date.now();

        // 启动计时器
        if (_state.timeLimit > 0) {
            _startTimer();
        }

        render('mock-exam-container');
    }

    /**
     * 启动计时器
     */
    function _startTimer() {
        if (_state.timerInterval) clearInterval(_state.timerInterval);
        _state.timerInterval = setInterval(function() {
            _state.elapsedTime++;
            _updateTimerDisplay();

            // 时间警告检查
            var remaining = _state.timeLimit - _state.elapsedTime;
            if (!_state.warningsShown.fiveMin && remaining <= _state.config.warnAtRemaining && remaining > 0) {
                _state.warningsShown.fiveMin = true;
                _showWarning('注意：剩余时间不足5分钟！');
            }

            // 自动交卷
            if (_state.elapsedTime >= _state.timeLimit && _state.config.autoSubmitOnTimeUp) {
                submitExam();
            }
        }, 1000);
    }

    /**
     * 更新计时器显示
     */
    function _updateTimerDisplay() {
        var el = document.getElementById('me-timer');
        if (el) {
            if (_state.timeLimit > 0) {
                var remaining = _state.timeLimit - _state.elapsedTime;
                el.textContent = _formatTime(remaining) + ' (剩余)';
                if (remaining <= 300) el.classList.add('timer-warning');
            } else {
                el.textContent = _formatTime(_state.elapsedTime) + ' (已用)';
            }
        }
    }

    /**
     * 显示警告
     * @param {string} msg
     */
    function _showWarning(msg) {
        var warningEl = document.createElement('div');
        warningEl.className = 'me-warning-overlay';
        warningEl.innerHTML = '<div class="me-warning-box"><p>' + msg + '</p><button onclick="this.closest(\'.me-warning-overlay\').remove()">确定</button></div>';
        document.body.appendChild(warningEl);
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
     * 回答当前题目
     * @param {*} answer - 答案内容
     */
    function answerQuestion(answer) {
        if (_state.reviewMode) return;
        var q = _getCurrentQuestion();
        if (!q) return;

        var qid = q.id;

        // 记录是否修改过答案
        if (_state.answers[qid] !== null && _state.answers[qid] !== undefined && _state.answers[qid] !== answer) {
            _state.stats.firstAnswerChanges++;
        }

        _state.answers[qid] = answer;
        _state.answerSheet[qid].answered = true;

        // 更新UI
        _highlightSelectedAnswer(answer);
    }

    /**
     * 获取当前题目
     * @returns {Object|null}
     */
    function _getCurrentQuestion() {
        if (_state.currentQuestionIndex >= 0 && _state.currentQuestionIndex < _state.questions.length) {
            return _state.questions[_state.currentQuestionIndex];
        }
        return null;
    }

    /**
     * 高亮选中答案
     * @param {*} answer
     */
    function _highlightSelectedAnswer(answer) {
        var opts = document.querySelectorAll('.me-option');
        for (var i = 0; i < opts.length; i++) {
            opts[i].classList.remove('selected');
        }
        // 根据answer类型找到对应选项并高亮
        if (typeof answer === 'number' && opts[answer]) {
            opts[answer].classList.add('selected');
        }
    }

    /**
     * 标记/取消标记当前题目
     */
    function toggleMarkCurrent() {
        var q = _getCurrentQuestion();
        if (!q) return;
        toggleMark(q.id);
    }

    /**
     * 标记/取消标记指定题目
     * @param {string} questionId
     */
    function toggleMark(questionId) {
        if (!_state.answerSheet[questionId]) return;
        _state.answerSheet[questionId].marked = !_state.answerSheet[questionId].marked;

        var idx = _state.markedQuestions.indexOf(questionId);
        if (idx >= 0 && !_state.answerSheet[questionId].marked) {
            _state.markedQuestions.splice(idx, 1);
        } else if (idx < 0 && _state.answerSheet[questionId].marked) {
            _state.markedQuestions.push(questionId);
        }

        // 刷新答题卡显示
        _refreshAnswerSheetCell(questionId);
    }

    /**
     * 刷新答题卡单个格子
     * @param {string} questionId
     */
    function _refreshAnswerSheetCell(questionId) {
        var cell = document.querySelector('[data-qid="' + questionId + '"]');
        if (cell) {
            cell.className = 'as-cell';
            if (_state.answerSheet[questionId].answered) cell.classList.add('answered');
            if (_state.answerSheet[questionId].marked) cell.classList.add('marked');
        }
    }

    /**
     * 下一题
     */
    function nextQuestion() {
        if (_state.currentQuestionIndex < _state.questions.length - 1) {
            _recordQuestionTime();
            _state.currentQuestionIndex++;
            renderQuestionArea();
        }
    }

    /**
     * 上一题
     */
    function prevQuestion() {
        if (_state.currentQuestionIndex > 0) {
            _recordQuestionTime();
            _state.currentQuestionIndex--;
            renderQuestionArea();
        }
    }

    /**
     * 跳转到指定题目
     * @param {number} index
     */
    function jumpToQuestion(index) {
        if (index >= 0 && index < _state.questions.length) {
            _recordQuestionTime();
            _state.currentQuestionIndex = index;
            renderQuestionArea();
        }
    }

    /**
     * 记录当前题目用时
     */
    function _recordQuestionTime() {
        var q = _getCurrentQuestion();
        if (q && _state.sectionStartTime) {
            var spent = Math.round((Date.now() - _state.sectionStartTime) / 1000);
            _state.stats.questionTimes[q.id] = (_state.stats.questionTimes[q.id] || 0) + spent;
            _state.sectionStartTime = Date.now();
        }
    }

    /**
     * 提交试卷
     */
    function submitExam() {
        _stopTimer();
        _recordQuestionTime();

        // 计算成绩
        _state.result = _calculateResults();

        // 保存结果
        _saveResult();

        render('mock-exam-container');
    }

    /* ======================== 评分引擎 ======================== */

    /**
     * 计算考试结果
     * @returns {Object}
     */
    function _calculateResults() {
        var totalPossible = 0;
        var totalEarned = 0;
        var correctCount = 0;
        var wrongCount = 0;
        var unanswerCount = 0;
        var sectionScores = {};
        var wrongQuestions = []; // 错题列表

        // 按段统计
        var sections = _state.template.sections || [];
        for (var si = 0; si < sections.length; si++) {
            sectionScores[sections[si].key] = { earned: 0, possible: 0, correct: 0, total: 0 };
        }

        for (var i = 0; i < _state.questions.length; i++) {
            var q = _state.questions[i];
            var userAns = _state.answers[q.id];
            var qScore = q.score || 0;
            var isObjective = _isObjectiveType(q.type);

            totalPossible += qScore;

            // 更新段分数
            var secKey = q.section || 'default';
            if (!sectionScores[secKey]) sectionScores[secKey] = { earned: 0, possible: 0, correct: 0, total: 0 };
            sectionScores[secKey].possible += qScore;
            sectionScores[secKey].total++;

            if (isObjective) {
                if (userAns === null || userAns === undefined || userAns === '') {
                    unanswerCount++;
                } else {
                    var isCorrect = _checkAnswer(userAns, q.answer, q.type);
                    if (isCorrect) {
                        totalEarned += qScore;
                        correctCount++;
                        sectionScores[secKey].earned += qScore;
                        sectionScores[secKey].correct++;
                    } else {
                        wrongCount++;
                        wrongQuestions.push({
                            question: q,
                            userAnswer: userAns,
                            correctAnswer: q.answer
                        });
                    }
                }
            } else {
                // 主观题：基于作答长度简单估算
                if (userAns && typeof userAns === 'string' && userAns.length > 0) {
                    var estimatedScore = _estimateSubjectiveScore(userAns, q.maxScore || qScore);
                    totalEarned += estimatedScore;
                    sectionScores[secKey].earned += estimatedScore;
                } else {
                    unanswerCount++;
                }
            }
        }

        // 计算百分比得分
        var percentScore = totalPossible > 0 ? (totalEarned / totalPossible * 100) : 0;
        var passStatus = percentScore >= (_state.template.passingScore / _state.template.totalScore * 100) ? 'pass' : 'fail';

        // 统计分析
        var analysis = _generateAnalysis(correctCount, wrongCount, unanswerCount, wrongQuestions);

        return {
            examId: _state.examId,
            templateName: _state.template.name,
            templateId: _state.templateId,
            mode: _state.mode,
            date: new Date().toISOString(),
            totalScore: Math.round(totalEarned),
            maxScore: _state.template.totalScore || Math.round(totalPossible),
            percentScore: Math.round(percentScore * 10) / 10,
            passStatus: passStatus,
            passingScore: _state.template.passingScore,
            correctCount: correctCount,
            wrongCount: wrongCount,
            unanswerCount: unanswerCount,
            totalQuestions: _state.questions.length,
            sectionScores: sectionScores,
            wrongQuestions: wrongQuestions,
            analysis: analysis,
            timeUsed: _state.elapsedTime,
            stats: _state.stats
        };
    }

    /**
     * 判断是否为客观题类型
     * @param {string} type
     * @returns {boolean}
     */
    function _isObjectiveType(type) {
        return type === QUESTION_TYPES.SINGLE_CHOICE ||
               type === QUESTION_TYPES.MULTIPLE_CHOICE ||
               type === QUESTION_TYPES.TRUE_FALSE ||
               type === QUESTION_TYPES.FILL_BLANK;
    }

    /**
     * 检查答案是否正确
     * @param {*} userAnswer
     * @param {*} correctAnswer
     * @param {string} type
     * @returns {boolean}
     */
    function _checkAnswer(userAnswer, correctAnswer, type) {
        if (type === QUESTION_TYPES.MULTIPLE_CHOICE) {
            if (!Array.isArray(userAnswer)) userAnswer = [userAnswer];
            if (!Array.isArray(correctAnswer)) correctAnswer = [correctAnswer];
            if (userAnswer.length !== correctAnswer.length) return false;
            for (var i = 0; i < correctAnswer.length; i++) {
                if (userAnswer.indexOf(correctAnswer[i]) === -1) return false;
            }
            return true;
        }
        return userAnswer === correctAnswer;
    }

    /**
     * 估算主观题得分
     * @param {string} answerText
     * @param {number} maxScore
     * @returns {number}
     */
    function _estimateSubjectiveScore(answerText, maxScore) {
        var len = answerText.length;
        if (len < 20) return Math.round(maxScore * 0.2);
        if (len < 50) return Math.round(maxScore * 0.4);
        if (len < 100) return Math.round(maxScore * 0.6);
        if (len < 200) return Math.round(maxScore * 0.75);
        return Math.round(maxScore * 0.85); // 上限85%，需人工评阅确认
    }

    /**
     * 生成分析报告
     * @param {number} correct
     * @param {number} wrong
     * @param {number} unanswer
     * @param {Array} wrongQuestions
     * @returns {Object}
     */
    function _generateAnalysis(correct, wrong, unanswer, wrongQuestions) {
        var total = correct + wrong + unanswer;
        var accuracy = total > 0 ? (correct / (correct + wrong) * 100) : 0;
        var completionRate = total > 0 ? ((correct + wrong) / total * 100) : 0;

        // 用时分布
        var times = Object.values(_state.stats.questionTimes);
        var avgTime = times.length > 0 ? (times.reduce(function(a, b) { return a + b; }, 0) / times.length) : 0;
        var fastCount = 0, normalCount = 0, slowCount = 0;
        for (var t = 0; t < times.length; t++) {
            if (times[t] < avgTime * 0.5) fastCount++;
            else if (times[t] > avgTime * 2) slowCount++;
            else normalCount++;
        }

        // 正确率分布
        var easyCorrect = 0, mediumCorrect = 0, hardCorrect = 0;
        var easyTotal = 0, mediumTotal = 0, hardTotal = 0;
        for (var wqi = 0; wqi < wrongQuestions.length; wqi++) {
            // 简单分类：前半题为简单，中间中等，后面困难
            var qIdx = _findQuestionIndex(wrongQuestions[wqi].question.id);
            if (qIdx < _state.questions.length / 3) hardTotal++;
            else if (qIdx < _state.questions.length * 2 / 3) mediumTotal++;
            else easyTotal++;
        }

        return {
            overallAccuracy: Math.round(accuracy * 10) / 10,
            completionRate: Math.round(completionRate * 10) / 10,
            timeDistribution: { fast: fastCount, normal: normalCount, slow: slowCount, averageSeconds: Math.round(avgTime) },
            answerChangeCount: _state.stats.firstAnswerChanges,
            markedCount: _state.markedQuestions.length,
            suggestions: _generateSuggestions(accuracy, completionRate)
        };
    }

    /**
     * 查找题目索引
     * @param {string} qid
     * @returns {number}
     */
    function _findQuestionIndex(qid) {
        for (var i = 0; i < _state.questions.length; i++) {
            if (_state.questions[i].id === qid) return i;
        }
        return -1;
    }

    /**
     * 生成学习建议
     * @param {number} accuracy
     * @param {number} completionRate
     * @returns {Array<string>}
     */
    function _generateSuggestions(accuracy, completionRate) {
        var suggestions = [];
        if (accuracy < 60) suggestions.push('正确率偏低，建议先巩固基础知识再进行练习。');
        else if (accuracy >= 85) suggestions.push('正确率很高！可以尝试更高难度的题目。');

        if (completionRate < 80) suggestions.push('完成率偏低，注意合理分配时间，不要在某一道题上花费过多时间。');

        if (_state.stats.firstAnswerChanges > _state.questions.length * 0.3) {
            suggestions.push('改答案频率较高，建议第一遍仔细思考后再做决定。');
        }

        if (suggestions.length === 0) suggestions.push('表现良好，继续保持！');

        return suggestions;
    }

    /**
     * 保存考试结果
     */
    function _saveResult() {
        try {
            var results = [];
            var saved = localStorage.getItem('mockExam_results');
            if (saved) results = JSON.parse(saved);
            results.push({
                examId: _state.examId,
                templateName: _state.template.name,
                date: _state.result.date,
                score: _state.result.totalScore,
                maxScore: _state.result.maxScore,
                passStatus: _state.result.passStatus,
                accuracy: _state.result.analysis.overallAccuracy
            });
            // 只保留最近50条记录
            if (results.length > 50) results = results.slice(-50);
            localStorage.setItem('mockExam_results', JSON.stringify(results));
        } catch (e) {}
    }

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 渲染主界面
     * @param {string} containerId
     */
    function render(containerId) {
        var container = document.getElementById(containerId);
        if (!container) return;

        var html = '';
        if (_state.result && !_state.reviewMode) {
            html = _renderResultView();
        } else if (_state.reviewMode) {
            html = _renderReviewMode();
        } else if (_state.questions.length > 0) {
            html = _renderExamView();
        } else {
            html = _renderHomeView(containerId);
        }
        container.innerHTML = html;
    }

    /**
     * 渲染首页
     * @param {string} containerId
     * @returns {string}
     */
    function _renderHomeView(containerId) {
        var html = '<div class="mock-exam-container">';
        html += '<div class="me-header"><h2>通用模拟考试</h2></div>';

        html += '<div class="me-intro">';
        html += '<p>支持多种考试模式的通用模拟考试引擎。</p>';
        html += '<p>可选择预设模板或自定义考试配置。</p>';
        html += '</div>';

        // 模板选择
        html += '<div class="me-template-selection"><h3>选择考试模板</h3>';
        var templateIds = Object.keys(EXAM_TEMPLATES);
        for (var ti = 0; ti < templateIds.length; ti++) {
            var tmpl = EXAM_TEMPLATES[templateIds[ti]];
            html += '<div class="template-card" onclick="MockExam.selectTemplate(\'' + templateIds[ti] + '\')">';
            html += '<h4>' + tmpl.name + '</h4>';
            <p>' + (tmpl.description || '') + '</p>';
            html += '<span class="tmpl-info">时长:' + tmpl.totalTime + 'min | 满分:' + tmpl.totalScore + '</span>';
            html += '</div>';
        }
        html += '</div>';

        // 模式选择
        html += '<div class="me-mode-selection"><h3>选择考试模式</h3>';
        html += '<div class="mode-options">';
        html += '<label class="mode-option"><input type="radio" name="examMode" value="practice" checked> 练习模式(无时限)</label>';
        html += '<label class="mode-option"><input type="radio" name="examMode" value="simulation"> 模拟模式(有时限)</label>';
        html += '<label class="mode-option"><input type="radio" name="examMode" value="formal"> 正式模式(严格)</label>';
        html += '</div></div>';

        // 开始按钮
        html += '<div class="me-start-area">';
        html += '<button class="me-btn me-btn-primary" onclick="MockExam.startFromHome()">开始考试</button>';
        html += '</div>';

        // 历史记录
        html += _renderHistorySection();

        html += '</div>';
        return html;
    }

    /**
     * 从首页开始考试
     */
    function startFromHome() {
        var modeInput = document.querySelector('input[name="examMode"]:checked');
        var mode = modeInput ? modeInput.value : 'practice';
        createExam({ templateId: _state.templateId || 'custom', mode: mode });
        startExam();
    }

    /**
     * 选择模板
     * @param {string} templateId
     */
    function selectTemplate(templateId) {
        _state.templateId = templateId;
        // 高亮选中的卡片
        var cards = document.querySelectorAll('.template-card');
        for (var i = 0; i < cards.length; i++) {
            cards[i].classList.remove('selected');
        }
        event.currentTarget.classList.add('selected');
    }

    /**
     * 渲染历史记录区域
     * @returns {string}
     */
    function _renderHistorySection() {
        try {
            var saved = localStorage.getItem('mockExam_results');
            if (!saved) return '';
            var results = JSON.parse(saved);
            if (results.length === 0) return '';

            var html = '<div class="me-history-section"><h3>最近考试记录</h3>';
            html += '<table class="history-table"><thead><tr><th>考试</th><th>日期</th><th>得分</th><th>状态</th></tr></thead><tbody>';
            var showCount = Math.min(results.length, 10);
            for (var i = results.length - 1; i >= results.length - showCount; i--) {
                var r = results[i];
                var d = new Date(r.date);
                html += '<tr>';
                html += '<td>' + r.templateName + '</td>';
                html += '<td>' + d.toLocaleDateString() + '</td>';
                html += '<td>' + r.score + '/' + r.maxScore + '</td>';
                html += '<td class="' + r.passStatus + '">' + (r.passStatus === 'pass' ? '通过' : '未通过') + '</td>';
                html += '</tr>';
            }
            html += '</tbody></table></div>';
            return html;
        } catch (e) {
            return '';
        }
    }

    /**
     * 渲染考试界面
     * @returns {string}
     */
    function _renderExamView() {
        var q = _getCurrentQuestion();
        if (!q) return '<p>没有可用题目</p>';

        var progress = ((_state.currentQuestionIndex + 1) / _state.questions.length * 100).toFixed(1);

        var html = '<div class="mock-exam-container me-exam-mode">';

        // 顶部工具栏
        html += '<div class="me-topbar">';
        html += '<div class="me-timer" id="me-timer">' +
               (_state.timeLimit > 0 ? _formatTime(_state.timeLimit - _state.elapsedTime) + ' (剩余)' :
                _formatTime(_state.elapsedTime) + ' (已用)') + '</div>';
        html += '<div class="me-progress-info">';
        html += '<span>' + (_state.currentQuestionIndex + 1) + ' / ' + _state.questions.length + '</span>';
        html += '<span class="me-mode-badge">' + _getModeLabel(_state.mode) + '</span>';
        html += '</div>';
        html += '<div class="me-topbar-actions">';
        if (_state.mode !== EXAM_MODES.FORMAL) {
            html += '<button class="me-btn me-btn-small" onclick="MockExam.submitExam()">交卷</button>';
        }
        html += '</div>';
        html += '</div>';

        // 进度条
        html += '<div class="me-progress-bar"><div class="me-progress-fill" style="width:' + progress + '%"></div></div>';

        // 主体：左侧题目 + 右侧答题卡
        html += '<div class="me-exam-body">';

        // 左侧题目区
        html += '<div class="me-question-area" id="me-question-area">';
        html += _renderQuestionCard(q);
        html += _renderQuestionNavigation();
        html += '</div>';

        // 右侧答题卡
        html += '<div class="me-answer-sheet-area">';
        html += _renderAnswerSheet();
        html += '</div>';

        html += '</div>'; // end body
        html += '</div>'; // end container
        return html;
    }

    /**
     * 获取模式标签
     * @param {string} mode
     * @returns {string}
     */
    function _getModeLabel(mode) {
        var labels = { practice: '练习', simulation: '模拟', formal: '正式' };
        return labels[mode] || mode;
    }

    /**
     * 渲染题目卡片
     * @param {Object} q
     * @returns {string}
     */
    function _renderQuestionCard(q) {
        var userAns = _state.answers[q.id];
        var isMarked = _state.answerSheet[q.id] && _state.answerSheet[q.id].marked;

        var html = '<div class="me-question-card">';
        html += '<div class="qc-header">';
        html += '<span class="qc-number">第 ' + (q.index || (_state.currentQuestionIndex + 1)) + ' 题</span>';
        html += '<span class="qc-section">' + (q.sectionName || '') + '</span>';
        html += '<span class="qc-type">' + _getTypeLabel(q.type) + '</span>';
        if (isMarked) html += '<span class="qc-marked">&#9733; 已标记</span>';
        html += '</div>';

        // 文章/段落（如果有）
        if (q.passage) {
            html += '<div class="qc-passage">' + q.passage.replace(/\n/g, '<br>') + '</div>';
        }

        // 题目文本
        html += '<div class="qc-text">' + q.q + '</div>';

        // 提示信息（如果有）
        if (q.prompt) {
            html += '<div class="qc-prompt">' + q.prompt + '</div>';
        }

        // 选项区域
        html += '<div class="qc-options">';
        if (q.type === QUESTION_TYPES.SINGLE_CHOICE || q.type === QUESTION_TYPES.TRUE_FALSE) {
            html += _renderSingleChoiceOptions(q, userAns);
        } else if (q.type === QUESTION_TYPES.MULTIPLE_CHOICE) {
            html += _renderMultipleChoiceOptions(q, userAns);
        } else if (q.type === QUESTION_TYPES.FILL_BLANK) {
            html += _renderFillBlankOptions(q, userAns);
        } else if (q.type === QUESTION_TYPES.SHORT_ANSWER || q.type === QUESTION_TYPES.ESSAY) {
            html += _renderSubjectiveInput(q, userAns);
        }
        html += '</div>';

        // 操作按钮
        html += '<div class="qc-actions">';
        html += '<button class="me-btn me-btn-small" onclick="MockExam.toggleMarkCurrent()">' +
               (isMarked ? '取消标记' : '标记不确定') + '</button>';
        html += '</div>';

        html += '</div>'; // end card
        return html;
    }

    /**
     * 渲染单选题选项
     * @param {Object} q
     * @param {*} userAns
     * @returns {string}
     */
    function _renderSingleChoiceOptions(q, userAns) {
        var html = '';
        for (var i = 0; i < q.options.length; i++) {
            var letter = String.fromCharCode(65 + i);
            var cls = (userAns === i) ? 'me-option selected' : 'me-option';
            html += '<label class="' + cls + '" onclick="MockExam.answerQuestion(' + i + ')">';
            html += '<span class="opt-letter">' + letter + '</span>';
            html += '<span class="opt-text">' + q.options[i] + '</span>';
            html += '</label>';
        }
        return html;
    }

    /**
     * 渲染多选题选项
     * @param {Object} q
     * @param {Array} userAns
     * @returns {string}
     */
    function _renderMultipleChoiceOptions(q, userAns) {
        userAns = userAns || [];
        var html = '';
        for (var i = 0; i < q.options.length; i++) {
            var letter = String.fromCharCode(65 + i);
            var isSelected = userAns.indexOf(i) >= 0;
            var cls = isSelected ? 'me-option selected multi' : 'me-option multi';
            html += '<label class="' + cls + '" onclick="MockExam.toggleMultiOption(' + i + ')">';
            html += '<span class="opt-checkbox">' + (isSelected ? '&#9745;' : '&#9744;') + '</span>';
            html += '<span class="opt-text">' + q.options[i] + '</span>';
            html += '</label>';
        }
        return html;
    }

    /**
     * 切换多选选项
     * @param {number} optionIdx
     */
    function toggleMultiOption(optionIdx) {
        var q = _getCurrentQuestion();
        if (!q || q.type !== QUESTION_TYPES.MULTIPLE_CHOICE) return;

        var current = _state.answers[q.id];
        if (!Array.isArray(current)) current = current !== null ? [current] : [];

        var idx = current.indexOf(optionIdx);
        if (idx >= 0) {
            current.splice(idx, 1);
        } else {
            current.push(optionIdx);
        }
        _state.answers[q.id] = current;
        _state.answerSheet[q.id].answered = current.length > 0;

        renderQuestionArea();
    }

    /**
     * 渲染填空题选项
     * @param {Object} q
     * @param {*} userAns
     * @returns {string}
     */
    function _renderFillBlankOptions(q, userAns) {
        var html = '<div class="fill-blank-input">';
        html += '<input type="text" class="me-input" placeholder="输入你的答案..." ';
        html += 'value="' + (userAns || '') + '" ';
        html += 'oninput="MockExam.answerQuestion(this.value)">';
        html += '</div>';
        return html;
    }

    /**
     * 渲染主观题输入区
     * @param {Object} q
     * @param {string} userAns
     * @returns {string}
     */
    function _renderSubjectiveInput(q, userAns) {
        var html = '<div class="subjective-input">';
        html += '<textarea class="me-textarea" placeholder="在此输入你的答案..." ';
        html += 'oninput="MockExam.answerQuestion(this.value)">' + (userAns || '') + '</textarea>';
        if (q.wordRequirement) {
            html += '<div class="word-count">字数: <span id="me-wc">' + (userAns ? userAns.length : 0) + '</span> (' + q.wordRequirement + ')</div>';
        }
        html += '</div>';
        return html;
    }

    /**
     * 获取题型标签
     * @param {string} type
     * @returns {string}
     */
    function _getTypeLabel(type) {
        var labels = {};
        labels[QUESTION_TYPES.SINGLE_CHOICE] = '单选';
        labels[QUESTION_TYPES.MULTIPLE_CHOICE] = '多选';
        labels[QUESTION_TYPES.TRUE_FALSE] = '判断';
        labels[QUESTION_TYPES.FILL_BLANK] = '填空';
        labels[QUESTION_TYPES.SHORT_ANSWER] = '简答';
        labels[QUESTION_TYPES.ESSAY] = '作文';
        return labels[type] || '未知';
    }

    /**
     * 渲染题目导航按钮
     * @returns {string}
     */
    function _renderQuestionNavigation() {
        var html = '<div class="qc-navigation">';
        if (_state.currentQuestionIndex > 0) {
            html += '<button class="me-btn me-btn-nav" onclick="MockExam.prevQuestion()">&laquo; 上一题</button>';
        }
        if (_state.currentQuestionIndex < _state.questions.length - 1) {
            html += '<button class="me-btn me-btn-nav me-btn-primary" onclick="MockExam.nextQuestion()">下一题 &raquo;</button>';
        } else {
            html += '<button class="me-btn me-btn-nav me-btn-success" onclick="MockExam.submitExam()">提交试卷</button>';
        }
        html += '</div>';
        return html;
    }

    /**
     * 仅刷新题目区域（不重新渲染整个页面）
     */
    function renderQuestionArea() {
        var area = document.getElementById('me-question-area');
        if (area) {
            var q = _getCurrentQuestion();
            if (q) {
                var html = _renderQuestionCard(q) + _renderQuestionNavigation();
                area.innerHTML = html;
            }
        }
        // 更新进度条
        var progressFill = document.querySelector('.me-progress-fill');
        if (progressFill) {
            var pct = ((_state.currentQuestionIndex + 1) / _state.questions.length * 100).toFixed(1);
            progressFill.style.width = pct + '%';
        }
        var progressInfo = document.querySelector('.me-progress-info span:first-child');
        if (progressInfo) {
            progressInfo.textContent = (_state.currentQuestionIndex + 1) + ' / ' + _state.questions.length;
        }
    }

    /**
     * 渲染答题卡
     * @returns {string}
     */
    function _renderAnswerSheet() {
        var html = '<div class="answer-sheet-panel">';
        html += '<h4>答题卡</h4>';

        // 按段分组
        var sections = _state.template.sections || [{ key: 'all', name: '全部题目' }];
        for (var si = 0; si < sections.length; si++) {
            var secKey = sections[si].key;
            html += '<div class="as-group">';
            html += '<span class="as-group-name">' + sections[si].name + '</span>';
            html += '<div class="as-grid">';

            for (var qi = 0; qi < _state.questions.length; qi++) {
                var qItem = _state.questions[qi];
                // 如果有多个section则过滤，否则全部显示
                if (sections.length > 1 && qItem.section !== secKey) continue;

                var status = _state.answerSheet[qItem.id] || {};
                var cls = 'as-cell';
                if (status.answered) cls += ' answered';
                if (status.marked) cls += ' marked';

                html += '<div class="' + cls + '" data-qid="' + qItem.id + '" ';
                html += 'title="第' + (qItem.index || qi + 1) + '题 ' + (qItem.sectionName || '') + '" ';
                html += 'onclick="MockExam.jumpToQuestion(' + qi + ')">';
                html += (qItem.index || qi + 1);
                html += '</div>';
            }
            html += '</div></div>';
        }

        // 图例
        html += '<div class="as-legend">';
        html += '<span class="legend-item"><span class="as-cell"></span> 未答</span>';
        html += '<span class="legend-item"><span class="as-cell answered"></span> 已答</span>';
        html += '<span class="legend-item"><span class="as-cell marked"></span> 标记</span>';
        html += '</div>';

        // 快速操作
        html += '<div class="as-quick-actions">';
        html += '<button class="me-btn me-btn-tiny" onclick="MockExam.goToUnanswered()">未答题</button>';
        html += '<button class="me-btn me-btn-tiny" onclick="MockExam.goToMarked()">已标记</button>';
        html += '</div>';

        html += '</div>';
        return html;
    }

    /**
     * 跳转到未答题目
     */
    function goToUnanswered() {
        for (var i = 0; i < _state.questions.length; i++) {
            var qid = _state.questions[i].id;
            if (!_state.answerSheet[qid].answered) {
                jumpToQuestion(i);
                return;
            }
        }
        alert('所有题目都已作答！');
    }

    /**
     * 跳转到标记题目
     */
    function goToMarked() {
        if (_state.markedQuestions.length === 0) {
            alert('没有标记的题目');
            return;
        }
        var firstMarked = _state.markedQuestions[0];
        for (var i = 0; i < _state.questions.length; i++) {
            if (_state.questions[i].id === firstMarked) {
                jumpToQuestion(i);
                return;
            }
        }
    }

    /**
     * 渲染结果页面
     * @returns {string}
     */
    function _renderResultView() {
        var r = _state.result;
        if (!r) return '';

        var passCls = r.passStatus === 'pass' ? 'pass' : 'fail';

        var html = '<div class="mock-exam-container">';
        html += '<div class="me-result-header"><h2>考试成绩单</h2></div>';

        // 成绩卡片
        html += '<div class="me-score-card ' + passCls + '">';
        html += '<div class="score-big">' + r.totalScore + '</div>';
        <div class="score-max">/ ' + r.maxScore + '</div>';
        <div class="score-percent">' + r.percentScore + '%</div>';
        <div class="score-status">' + (r.passStatus === 'pass' ? '恭喜通过!' : '未达到及格线') + '</div>';
        html += '</div>';

        // 基本信息
        html += '<div class="me-result-basic">';
        html += '<div class="rb-row"><span>考试名称:</span><strong>' + r.templateName + '</strong></div>';
        html += '<div class="rb-row"><span>考试模式:</span><strong>' + _getModeLabel(r.mode) + '</strong></div>';
        html += '<div class="rb-row"><span>用时:</span><strong>' + _formatTime(r.timeUsed) + '</strong></div>';
        html += '<div class="rb-row"><span>正确率:</span><strong>' + r.analysis.overallAccuracy + '%</strong></div>';
        html += '<div class="rb-row"><span>完成率:</span><strong>' + r.analysis.completionRate + '%</strong></div>';
        html += '</div>';

        // 各段得分
        html += '<div class="me-section-scores"><h3>各部分得分</h3>';
        var sKeys = Object.keys(r.sectionScores);
        for (var sk = 0; sk < sKeys.length; sk++) {
            var ss = r.sectionScores[sKeys[sk]];
            var pct = ss.possible > 0 ? (ss.earned / ss.possible * 100) : 0;
            html += '<div class="ss-row">';
            html += '<span class="ss-name">' + sKeys[sk] + '</span>';
            html += '<div class="ss-bar"><div class="ss-bar-fill" style="width:' + pct + '%"></div></div>';
            html += '<span class="ss-detail">' + Math.round(ss.earned) + '/' + Math.round(ss.possible) +
                   ' (' + ss.correct + '/' + ss.total + ')</span>';
            html += '</div>';
        }
        html += '</div>';

        // 统计分析
        html += '<div class="me-analysis"><h3>考试分析</h3>';
        html += '<div class="analysis-grid">';
        html += '<div class="analysis-item"><span class="ai-label">平均每题用时</span><span class="ai-value">' + r.analysis.timeDistribution.averageSeconds + '秒</span></div>';
        html += '<div class="analysis-item"><span class="ai-label">修改答案次数</span><span class="ai-value">' + r.analysis.answerChangeCount + '次</span></div>';
        html += '<div class="analysis-item"><span class="ai-label">标记题目数</span><span class="ai-value">' + r.analysis.markedCount + '道</span></div>';
        html += '<div class="analysis-item"><span class="ai-label">快速作答</span><span class="ai-value">' + r.analysis.timeDistribution.fast + '道</span></div>';
        html += '<div class="analysis-item"><span class="ai-label">正常作答</span><span class="ai-value">' + r.analysis.timeDistribution.normal + '道</span></div>';
        html += '<div class="analysis-item"><span class="ai-label">耗时较长</span><span class="ai-value">' + r.analysis.timeDistribution.slow + '道</span></div>';
        html += '</div>';

        // 学习建议
        html += '<div class="me-suggestions"><h4>学习建议</h4><ul>';
        for (var sug = 0; sug < r.analysis.suggestions.length; sug++) {
            html += '<li>' + r.analysis.suggestions[sug] + '</li>';
        }
        html += '</ul></div>';
        html += '</div>';

        // 操作按钮
        html += '<div class="me-result-actions">';
        if (r.wrongQuestions && r.wrongQuestions.length > 0) {
            html += '<button class="me-btn me-btn-primary" onclick="MockExam.enterReviewMode()">错题回顾 (' + r.wrongQuestions.length + '道)</button>';
        }
        html += '<button class="me-btn me-btn-secondary" onclick="MockExam.retryExam()">再考一次</button>';
        html += '<button class="me-btn me-btn-secondary" onclick="MockExam.goHome()">返回首页</button>';
        html += '</div>';

        html += '</div>';
        return html;
    }

    /**
     * 进入错题回顾模式
     */
    function enterReviewMode() {
        if (!_state.result || !_state.result.wrongQuestions || _state.result.wrongQuestions.length === 0) return;
        _state.reviewMode = true;
        _state.currentQuestionIndex = 0;
        render('mock-exam-container');
    }

    /**
     * 渲染错题回顾模式
     * @returns {string}
     */
    function _renderReviewMode() {
        var wrongQs = _state.result.wrongQuestions;
        if (!wrongQs || wrongQs.length === 0) return '<p>无错题</p>';

        var idx = _state.currentQuestionIndex % wrongQs.length;
        var wq = wrongQs[idx];

        var html = '<div class="mock-exam-container me-review-mode">';
        html += '<div class="review-header">';
        html += '<h3>错题回顾 (' + (idx + 1) + '/' + wrongQs.length + ')</h3>';
        html += '<button class="me-btn me-btn-small" onclick="MockExam.exitReviewMode()">退出回顾</button>';
        html += '</div>';

        var q = wq.question;
        html += '<div class="review-question-card">';
        if (q.passage) html += '<div class="review-passage">' + q.passage.replace(/\n/g, '<br>') + '</div>';
        html += '<div class="review-q-text">' + q.q + '</div>';

        // 显示用户答案（错误）和正确答案
        html += '<div class="review-answer-comparison">';
        html += '<div class="review-your-answer wrong">';
        html += '<span class="ra-label">你的答案:</span>';
        if (q.options && typeof wq.userAnswer === 'number') {
            html += '<span class="ra-value">' + String.fromCharCode(65 + wq.userAnswer) + '. ' + q.options[wq.userAnswer] + '</span>';
        } else {
            html += '<span class="ra-value">' + (wq.userAnswer || '未作答') + '</span>';
        }
        html += '</div>';

        html += '<div class="review-correct-answer correct">';
        html += '<span class="ra-label">正确答案:</span>';
        if (q.options && typeof q.answer === 'number') {
            html += '<span class="ra-value">' + String.fromCharCode(65 + q.answer) + '. ' + q.options[q.answer] + '</span>';
        } else if (Array.isArray(q.answer)) {
            var ansStr = [];
            for (var ai = 0; ai < q.answer.length; ai++) {
                ansStr.push(String.fromCharCode(65 + q.answer[ai]));
            }
            html += '<span class="ra-value">' + ansStr.join(', ') + '</span>';
        } else {
            html += '<span class="ra-value">' + q.answer + '</span>';
        }
        html += '</div>';
        html += '</div>';

        // 解析（如果有）
        if (q.explanation) {
            html += '<div class="review-explanation"><strong>解析:</strong> ' + q.explanation + '</div>';
        }
        if (q.referenceAnswer) {
            html += '<div class="review-reference"><strong>参考答案:</strong> ' + q.referenceAnswer + '</div>';
        }

        html += '</div>'; // end card

        // 导航
        html += '<div class="review-nav">';
        html += '<button class="me-btn me-btn-nav" onclick="MockExam.prevReviewQuestion()">&laquo; 上一题</button>';
        html += '<button class="me-btn me-btn-nav me-btn-primary" onclick="MockExam.nextReviewQuestion()">下一题 &raquo;</button>';
        html += '</div>';

        html += '</div>';
        return html;
    }

    /**
     * 下一道错题
     */
    function nextReviewQuestion() {
        if (!_state.result || !_state.result.wrongQuestions) return;
        _state.currentQuestionIndex++;
        if (_state.currentQuestionIndex >= _state.result.wrongQuestions.length) {
            _state.currentQuestionIndex = 0;
        }
        render('mock-exam-container');
    }

    /**
     * 上一道错题
     */
    function prevReviewQuestion() {
        if (!_state.result || !_state.result.wrongQuestions) return;
        _state.currentQuestionIndex--;
        if (_state.currentQuestionIndex < 0) {
            _state.currentQuestionIndex = _state.result.wrongQuestions.length - 1;
        }
        render('mock-exam-container');
    }

    /**
     * 退出回顾模式
     */
    function exitReviewMode() {
        _state.reviewMode = false;
        render('mock-exam-container');
    }

    /**
     * 重考
     */
    function retryExam() {
        _state.result = null;
        _state.reviewMode = false;
        _state.questions = [];
        _state.answers = {};
        render('mock-exam-container');
    }

    /**
     * 返回首页
     */
    function goHome() {
        _stopTimer();
        _state.result = null;
        _state.reviewMode = false;
        _state.questions = [];
        _state.answers = {};
        _state.examId = null;
        render('mock-exam-container');
    }

    /* ======================== 公开API方法 ======================== */

    /**
     * 初始化模块
     * @param {Object} options
     */
    function init(options) {
        options = options || {};
        _loadState();
        if (options.containerId) {
            render(options.containerId);
        }
        console.log('通用模拟考试引擎已初始化');
    }

    /**
     * 使用完全自定义配置创建考试
     * @param {Object} config - 自定义考试配置
     */
    function createCustomExam(config) {
        createExam({
            templateId: 'custom',
            mode: config.mode || EXAM_MODES.PRACTICE,
            questions: config.questions || [],
            customConfig: {
                name: config.name || '自定义考试',
                totalTime: config.totalTime || 60,
                sections: config.sections || [],
                passingScore: config.passingScore || 60,
                totalScore: config.totalScore || 100,
                questionConfig: config.questionConfig || {}
            }
        });
        startExam();
    }

    /**
     * 获取当前状态
     * @returns {Object}
     */
    function getState() {
        return {
            examId: _state.examId,
            templateId: _state.templateId,
            mode: _state.mode,
            isRunning: _state.questions.length > 0 && !_state.result,
            hasResult: _state.result !== null,
            isReviewMode: _state.reviewMode,
            currentQuestion: _state.currentQuestionIndex,
            totalQuestions: _state.questions.length,
            answeredCount: Object.values(_state.answers).filter(function(a) { return a !== null && a !== undefined && a !== ''; }).length
        };
    }

    /**
     * 获取考试结果
     * @returns {Object|null}
     */
    function getResult() {
        return _state.result;
    }

    /**
     * 获取所有可用模板列表
     * @returns {Array}
     */
    function getTemplates() {
        var list = [];
        var keys = Object.keys(EXAM_TEMPLATES);
        for (var i = 0; i < keys.length; i++) {
            list.push({ id: keys[i], name: EXAM_TEMPLATES[keys[i]].name });
        }
        return list;
    }

    /**
     * 重置所有数据
     */
    function reset() {
        _stopTimer();
        _state.examId = null;
        _state.templateId = null;
        _state.questions = [];
        _state.answers = {};
        _state.answerSheet = {};
        _state.result = null;
        _state.reviewMode = false;
        _state.markedQuestions = [];
        localStorage.removeItem('mockExam_state');
        localStorage.removeItem('mockExam_results');
        console.log('模拟考试数据已重置');
    }

    /* ======================== 公开接口 ======================== */
    return {
        // 初始化与生命周期
        init: init,
        reset: reset,

        // 考试创建与控制
        createExam: createExam,
        createCustomExam: createCustomExam,
        startExam: startExam,
        submitExam: submitExam,

        // 答题交互
        answerQuestion: answerQuestion,
        toggleMarkCurrent: toggleMarkCurrent,
        toggleMark: toggleMark,
        nextQuestion: nextQuestion,
        prevQuestion: prevQuestion,
        jumpToQuestion: jumpToQuestion,
        goToUnanswered: goToUnanswered,
        goToMarked: goToMarked,
        toggleMultiOption: toggleMultiOption,

        // 渲染方法
        render: render,
        renderQuestionArea: renderQuestionArea,

        // 结果与回顾
        getResult: getResult,
        enterReviewMode: enterReviewMode,
        exitReviewMode: exitReviewMode,
        nextReviewQuestion: nextReviewQuestion,
        prevReviewQuestion: prevReviewQuestion,
        retryExam: retryExam,
        goHome: goHome,
        startFromHome: startFromHome,
        selectTemplate: selectTemplate,

        // 状态查询
        getState: getState,
        getTemplates: getTemplates,

        // 常量引用
        MODES: EXAM_MODES,
        TYPES: QUESTION_TYPES,
        TEMPLATES: EXAM_TEMPLATES
    };
})();
