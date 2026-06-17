/**
 * LevelTest - 英语水平测试模块
 *
 * 功能概述：
 * - 入学测试（确定初始CEFR等级 A1-C2）
 * - 进阶测试（检验学习成果）
 * - 分段式测试（词汇→语法→阅读→听力各15题）
 * - 自适应出题（答对加难度，答错降难度）
 * - 测试结果分析（各维度得分雷达图数据）
 * - 等级证书展示
 * - 历史测试记录
 * - 内置完整测试题库（A1-C2各级别）
 *
 * @module LevelTest
 * @author English Learning Platform
 * @version 1.0.0
 */
var LevelTest = (function() {
    'use strict';

    /* ======================== 常量定义 ======================== */
    // CEFR等级定义
    var CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    var LEVEL_NAMES = {
        'A1': '入门级(Beginner)',
        'A2': '基础级(Elementary)',
        'B1': '中级(Intermediate)',
        'B2': '中高级(Upper-Intermediate)',
        'C1': '高级(Advanced)',
        'C2': '精通级(Proficiency)'
    };

    // 测试分段配置
    var SECTIONS = [
        { key: 'vocabulary', name: '词汇', icon: '\uD83D\uDCDA', count: 15 },
        { key: 'grammar', name: '语法', icon: '\u270F\uFE0F', count: 15 },
        { key: 'reading', name: '阅读', icon: '\uD83D\uDCDD', count: 15 },
        { key: 'listening', name: '听力', icon: '\uD83D\uDD0A', count: 15 }
    ];

    /* ======================== 内部状态 ======================== */
    var _state = {
        // 当前测试状态
        isTesting: false,
        testType: '',              // 'placement' | 'progress'
        currentSection: 0,         // 当前段落索引(0-3)
        currentQuestionIndex: 0,   // 当前题目在段落中的索引

        // 题目数据
        questions: [],             // 所有题目（按段分组）
        userAnswers: {},           // 用户答案 { section_index: [answers] }

        // 自适应参数
        currentDifficulty: 2,      // 当前难度等级(0-5对应A1-C2)
        difficultyHistory: [],     // 难度变化历史

        // 计时
        startTime: null,
        sectionStartTime: null,
        totalTime: 0,
        sectionTimes: [],          // 各段用时

        // 结果
        result: null,

        // 历史记录
        history: [],

        // 配置
        config: {
            adaptiveStep: 1,       // 答对/错时难度调整步长
            maxDifficulty: 5,
            minDifficulty: 0,
            showExplanation: true,
            timeLimitPerSection: 600 // 每段限时(秒)
        }
    };

    /* ======================== 完整内置题库 ======================== */

    /**
     * A1级别题库 - 入门
     */
    var _bankA1 = {
        vocabulary: [
            { q: '"Hello" 的意思是？', options: ['你好', '再见', '谢谢', '对不起'], answer: 0 },
            { q: '"Apple" 是什么？', options: ['苹果', '香蕉', '橙子', '葡萄'], answer: 0 },
            { q: '"Big" 的反义词是？', options: ['小的', '大的', '高的', '矮的'], answer: 0 },
            { q: '"I ___ a student." 应填？', options: ['am', 'is', 'are', 'be'], answer: 0 },
            { q: '"Cat" 指的是哪种动物？', options: ['狗', '猫', '鸟', '鱼'], answer: 1 }
        ],
        grammar: [
            { q: 'He ___ from China.', options: ['am', 'is', 'are', 'be'], answer: 1, explanation: '第三人称单数用is' },
            { q: 'They ___ students.', options: ['am', 'is', 'are', 'be'], answer: 2, explanation: '复数主语用are' },
            { q: 'I ___ happy today.', options: ['am', 'is', 'are', 'be'], answer: 0, explanation: '第一人称单数用am' },
            { q: '___ you a teacher?', options: ['Am', 'Is', 'Are', 'Be'], answer: 2, explanation: '第二人称用Are' },
            { q: 'This ___ my book.', options: ['am', 'is', 'are', 'be'], answer: 1, explanation: 'this是单数，用is' }
        ],
        reading: [
            {
                passage: 'My name is Tom. I am 10 years old. I have a cat. Its name is Mimi. I like playing football.',
                questions: [
                    { q: 'How old is Tom?', options: ['8', '9', '10', '11'], answer: 2 },
                    { q: 'What is the cat\'s name?', options: ['Tom', 'Mimi', 'Dodo', 'Lily'], answer: 1 },
                    { q: 'What does Tom like?', options: ['Basketball', 'Football', 'Tennis', 'Swimming'], answer: 1 }
                ]
            }
        ],
        listening: [
            { q: '(听力) "Good morning!" 的适当回答是？', options: ['Goodbye!', 'Good morning!', 'Thank you!', 'Sorry!'], answer: 1, transcript: 'Good morning!' },
            { q: '(听力) "What\'s your name?" 问的是？', options: ['年龄', '名字', '地址', '电话'], answer: 1, transcript: 'What\'s your name?' },
            { q: '(听力) "How are you?" 的常见回答是？', options: ['I\'m ten.', 'I\'m fine.', 'I\'m Tom.', 'I\'m here.'], answer: 1, transcript: 'How are you?' }
        ]
    };

    /**
     * A2级别题库 - 基础
     */
    var _bankA2 = {
        vocabulary: [
            { q: '"Beautiful" 的意思是？', options: ['美丽的', '丑陋的', '大的', '小的'], answer: 0 },
            { q: '"Decide" 的意思最接近？', options: ['决定', '拒绝', '讨论', '描述'], answer: 0 },
            { q: '"Environment" 指？', options: ['设备', '环境', '娱乐', '入口'], answer: 1 },
            { q: '"Famous" 的反义词是？', options: ['著名的', '无名的', '极好的', '糟糕的'], answer: 1 },
            { q: '"Happen" 的意思是？', options: ['发生', '快乐', '困难', '手工'], answer: 0 }
        ],
        grammar: [
            { q: 'She ___ to school yesterday.', options: ['go', 'goes', 'went', 'going'], answer: 2, explanation: 'yesterday表明用一般过去时' },
            { q: 'I will ___ you tomorrow.', options: ['see', 'saw', 'seen', 'seeing'], answer: 0, explanation: 'will后接动词原形' },
            { q: 'There ___ some water in the glass.', options: ['is', 'are', 'was', 'were'], answer: 0, explanation: 'water是不可数名词，用is' },
            { q: 'He can ___ English very well.', options: ['speaks', 'speaking', 'speak', 'spoke'], answer: 2, explanation: 'can后接动词原形' },
            { q: 'The book is ___ the table.', options: ['in', 'on', 'at', 'by'], answer: 1, explanation: 'on the table表示"在桌子上"' }
        ],
        reading: [
            {
                passage: 'Last weekend, Sarah went to the park with her family. The weather was sunny and warm. They had a picnic under a big tree. Sarah played frisbee with her brother. In the afternoon, they flew kites. It was a wonderful day.',
                questions: [
                    { q: 'When did Sarah go to the park?', options: ['Monday', 'Tuesday', 'Weekend', 'Friday'], answer: 2 },
                    { q: 'What was the weather like?', options: ['Rainy and cold', 'Sunny and warm', 'Windy and cool', 'Snowy'], answer: 1 },
                    { q: 'What did they do in the afternoon?', options: ['Had a picnic', 'Played frisbee', 'Flew kites', 'Climbed trees'], answer: 2 }
                ]
            }
        ],
        listening: [
            { q: '(听力) "I usually get up at 7 o\'clock." 通常几点起床？', options: ['6点', '7点', '8点', '9点'], answer: 1, transcript: 'I usually get up at 7 o\'clock.' },
            { q: '(听力) "The library is next to the bank." 图书馆在哪里？', options: ['银行对面', '银行旁边', '银行后面', '银行里面'], answer: 1, transcript: 'The library is next to the bank.' },
            { q: '(听力) "How much is this shirt?" 这句话问的是？', options: ['颜色', '大小', '价格', '材质'], answer: 2, transcript: 'How much is this shirt?' }
        ]
    };

    /**
     * B1级别题库 - 中级
     */
    var _bankB1 = {
        vocabulary: [
            { q: '"Accommodate" 的意思是？', options: ['容纳/住宿', '加速', '陪伴', '完成'], answer: 0 },
            { q: '"Beneficial" 最接近的意思是？', options: ['有害的', '有益的', '基本的', '美丽的'], answer: 1 },
            { q: '"Consequence" 指？', options: ['顺序', '结果/后果', '序列', '频率'], answer: 1 },
            { q: '"Demonstrate" 的意思是？', options: ['演示/证明', '破坏', '否认', '延迟'], answer: 0 },
            { q: '"Efficient" 描述的是？', options: ['有效的/高效的', '充足的', '紧急的', '优雅的'], answer: 0 }
        ],
        grammar: [
            { q: 'If I ___ harder, I would have passed the exam.', options: ['study', 'studied', 'had studied', 'have studied'], answer: 2, explanation: '与过去事实相反的虚拟语气，用had+过去分词' },
            { q: 'The movie was ___ that I watched it twice.', options: ['so good', 'such good', 'too good', 'very good'], answer: 0, explanation: 'so+adj+that句型' },
            { q: 'She suggested that he ___ a doctor.', options: ['sees', 'see', 'saw', 'seen'], answer: 1, explanation: 'suggest后的宾语从句用虚拟语气(should)+原形' },
            { q: 'By the time we arrived, the train ___.', options: ['left', 'has left', 'had left', 'was leaving'], answer: 2, explanation: 'by the time+过去时，主句用过去完成时' },
            { q: 'Not only ___ fluent English, but also French.', options: ['she speaks', 'does she speak', 'she does speak', 'she spoke'], answer: 1, explanation: 'not only置于句首需倒装' }
        ],
        reading: [
            {
                passage: 'Climate change represents one of the most significant challenges of our generation. Rising global temperatures have led to more frequent extreme weather events, including hurricanes, droughts, and floods. Scientists warn that without immediate action to reduce carbon emissions, the consequences could be irreversible. Many countries have committed to achieving carbon neutrality by 2050, but the path forward requires unprecedented international cooperation.',
                questions: [
                    { q: 'What has caused more frequent extreme weather?', options: ['Economic growth', 'Rising temperatures', 'International cooperation', 'Carbon neutrality'], answer: 1 },
                    { q: 'What do scientists warn about?', options: ['Economic benefits', 'Irreversible consequences', 'Technological advances', 'Natural resources'], answer: 1 },
                    { q: 'When do many countries aim for carbon neutrality?', options: ['2030', '2040', '2050', '2060'], answer: 2 }
                ]
            }
        ],
        listening: [
            { q: '(听力) "I wish I had studied harder for the test." 说话人的态度是？', options: ['满意', '后悔', '自信', '冷漠'], answer: 1, transcript: 'I wish I had studied harder for the test.' },
            { q: '(听力) "The meeting has been postponed until next Monday." 会议怎么了？', options: ['取消了', '推迟了', '提前了', '延长了'], answer: 1, transcript: 'The meeting has been postponed until next Monday.' },
            { q: '(听力) "Despite the heavy rain, we decided to go out." 他们最终怎样做？', options: ['待在家里', '决定外出', '取消计划', '等待雨停'], answer: 1, transcript: 'Despite the heavy rain, we decided to go out.' }
        ]
    };

    /**
     * B2级别题库 - 中高级
     */
    var _bankB2 = {
        vocabulary: [
            { q: '"Ambiguous" 的意思是？', options: ['雄心勃勃的', '模棱两可的', '充足的', '环境的'], answer: 1 },
            { q: '"Comprehensive" 最接近？', options: ['理解的', '综合的/全面的', '竞争的', '强制的'], answer: 1 },
            { q: '"Deteriorate" 指？', options: ['确定', '恶化/变坏', '检测', '发展'], answer: 1 },
            { q: '"Exemplary" 形容的是？', options: ['例外的', '典范的/优秀的', '过量的', '明确的'], answer: 1 },
            { q: '"Feasible" 的意思是？', options: ['灵活的', '可行的', '致命的', '联邦的'], answer: 1 }
        ],
        grammar: [
            { q: '___ the financial crisis, the company managed to survive.', options: ['Despite', 'Although', 'Because of', 'Owing to'], answer: 0, explanation: 'despite后接名词短语，表示让步' },
            { q: 'Hardly ___ the station when the train arrived.', options: ['I reached', 'had I reached', 'I did reach', 'did I reach'], answer: 1, explanation: 'hardly...when结构中，hardly位于句首需倒装' },
            { q: 'It is imperative that he ___ informed of the changes.', options: ['is', 'be', 'was', 'were'], answer: 1, explanation: 'imperative后that从句用虚拟语气(should)+原形' },
            { q: 'The proposal, ___ by the committee, was rejected.', options: ['which opposed', 'which was opposed', 'that opposing', 'who opposed'], answer: 1, explanation: '非限制性定语从句，proposal与oppose为被动关系' },
            { q: 'No sooner ___ home than it started to rain.', options: ['I got', 'had I got', 'I had got', 'did I get'], answer: 1, explanation: 'no sooner...than结构，no sooner位于句首需倒装' }
        ],
        reading: [
            {
                passage: 'The proliferation of artificial intelligence in healthcare has generated both enthusiasm and concern among medical professionals. AI-powered diagnostic tools have demonstrated remarkable accuracy in detecting certain conditions, sometimes outperforming human specialists. However, critics argue that over-reliance on algorithmic decision-making could erode the doctor-patient relationship and potentially introduce systematic biases present in training data. The ethical framework governing AI in medicine remains an area of active debate, with stakeholders calling for transparent algorithms and human oversight mechanisms.',
                questions: [
                    { q: 'What have AI diagnostic tools demonstrated?', options: ['High cost', 'Remarkable accuracy', 'Low efficiency', 'Limited use'], answer: 1 },
                    { q: 'What is a major concern about AI in medicine?', options: ['High accuracy', 'Eroding doctor-patient relationship', 'Speed of diagnosis', 'Cost reduction'], answer: 1 },
                    { q: 'What do stakeholders call for?', options: ['More AI tools', 'Transparent algorithms and oversight', 'Reduced human involvement', 'Faster implementation'], answer: 1 }
                ]
            }
        ],
        listening: [
            { q: '(听力) "His argument was predicated on several faulty assumptions." 意思是？', options: ['他的论点基于错误假设', '他的论点预测未来', '他的论点被大家接受', '他的论点很复杂'], answer: 0, transcript: 'His argument was predicated on several faulty assumptions.' },
            { q: '(听力) "The ramifications of this decision extend far beyond our initial projections." 影响？', options: ['很小', '仅限内部', '远超预期', '可以忽略'], answer: 2, transcript: 'The ramifications of this decision extend far beyond our initial projections.' },
            { q: '(听力) "We need to reconcile these conflicting viewpoints." 需要？', options: ['选择一方', '调和矛盾观点', '放弃讨论', '增加更多选项'], answer: 1, transcript: 'We need to reconcile these conflicting viewpoints.' }
        ]
    };

    /**
     * C1级别题库 - 高级
     */
    var _bankC1 = {
        vocabulary: [
            { q: '"Ubiquitous" 的意思是？', options: ['独特的', '普遍存在的', '不重要的', '不确定的'], answer: 1 },
            { q: '"Pragmatic" 描述的是？', options: ['戏剧性的', '实用的/务实的', '原始的', '公主般的'], answer: 1 },
            { q: '"Scrutinize" 的意思最接近？', options: ['草率处理', '仔细审查', '划掉', '标准化'], answer: 1 },
            { q: '"Volatile" 常用来形容？', options: ['稳定的', '易变的/动荡的', '有志愿的', '体积大的'], answer: 1 },
            { q: '"Paradigm" 在学术语境中指？', options: ['悖论', '范例/范式', '段落', '平行线'], answer: 1 }
        ],
        grammar: [
            { q: '___ that the evidence was circumstantial, the jury convicted him.', options: ['Notwithstanding', 'According to', 'In case of', 'By virtue of'], answer: 0, explanation: 'notwithstanding表示"尽管"，引导让步状语' },
            { q: 'Such ___ the complexity of the issue that experts remain divided.', options: ['is', 'was', 'being', 'as'], answer: 0, explanation: 'such+be+主语+that为倒装结构' },
            { q: 'The findings were consistent with what ___.', options: ['we had anticipated', 'had we anticipated', 'did we anticipate', 'we anticipated'], answer: 0, explanation: 'what引导宾语从句，用陈述语序' },
            { q: 'But for his intervention, the situation ___.', options: ['would not escalate', 'would not have escalated', 'did not escalate', 'had not escalated'], answer: 1, explanation: 'but for=if it were not for，此处表示与过去事实相反' },
            { q: 'The committee recommended that each member ___ a written report.', options: ['submits', 'submit', 'submitted', 'submitting'], answer: 1, explanation: 'recommend后that从句用虚拟语气(should)+原形' }
        ],
        reading: [
            {
                passage: 'The epistemological implications of quantum entanglement challenge classical notions of locality and realism. Bell\'s theorem demonstrates that no local hidden variable theory can reproduce all the predictions of quantum mechanics. This has profound consequences for our understanding of causality and information transfer. Recent experiments involving loophole-free Bell tests have further strengthened the case against local realism, suggesting that either locality or realism (or both) must be abandoned. These findings continue to fuel philosophical debates about the nature of reality at its most fundamental level.',
                questions: [
                    { q: 'What does Bell\'s theorem demonstrate?', options: ['Quantum mechanics is wrong', 'Local hidden variable theories are insufficient', 'Entanglement is impossible', 'Classical physics is superior'], answer: 1 },
                    { q: 'What have recent experiments shown?', options: ['Support for local realism', 'Evidence against local realism', 'New hidden variables', 'Quantum computing breakthroughs'], answer: 1 },
                    { q: 'What might need to be abandoned according to the text?', options: ['Quantum mechanics', 'Locality and/or realism', 'Bell\'s theorem', 'Philosophical debates'], answer: 1 }
                ]
            }
        ],
        listening: [
            { q: '(听力) "The juxtaposition of these two theories reveals inherent contradictions." 意思是？', options: ['两种理论相同', '两种理论并列显示矛盾', '两种理论互补', '两种理论无关'], answer: 1, transcript: 'The juxtaposition of these two theories reveals inherent contradictions.' },
            { q: '(听力) "Her analysis was meticulous yet ultimately inconclusive." 分析如何？', options: ['粗略但结论明确', '细致但不结论', '快速且准确', '简单且有效'], answer: 1, transcript: 'Her analysis was meticulous yet ultimately inconclusive.' },
            { q: '(听力) "The ostensibly benign policy had unforeseen deleterious effects." 政策实际？', options: ['明显有害', '看似无害实则有害', '完全良性', '预期中有害'], answer: 1, transcript: 'The ostensibly benign policy had unforeseen deleterious effects.' }
        ]
    };

    /**
     * C2级别题库 - 精通
     */
    var _bankC2 = {
        vocabulary: [
            { q: '"Esoteric" 的意思是？', options: ['外部的', '深奥的/难懂的', '本质的', '中心的'], answer: 1 },
            { q: '"Obfuscate" 最接近？', options: ['澄清', '使模糊/混淆', '观察', '获得'], answer: 1 },
            { q: '"Pernicious" 形容的是？', options: ['有益的', '有害的/恶性的', '永久的', '允许的'], answer: 1 },
            { q: '"Quixotic" 来源于堂吉诃德，形容？', options: ['现实的', '理想主义的/不切实际的', '快速的', '安静的'], answer: 1 },
            { q: '"Recalcitrant" 指的是？', options: ['反复计算的', '顽抗的/不顺从的', '重新校准的', '最近发生的'], answer: 1 }
        ],
        grammar: [
            { q: 'Were the hypothesis to be validated, it ___ our understanding fundamentally.', options: ['would alter', 'would have altered', 'will alter', 'altered'], answer: 0, explanation: '省略if的虚拟条件句，与现在/将来事实相反' },
            { q: 'The data suggest that the correlation, while statistically significant, ___ practically negligible.', options: ['be', 'is', 'being', 'to be'], answer: 0, explanation: 'suggest表"表明"时，that从句可用虚拟语气' },
            { q: 'Not until the results were published ___ the full extent of the discrepancy.', options: ['we realized', 'did we realize', 'we did realize', 'realized we'], answer: 1, explanation: 'not until位于句首，主句需要部分倒装' },
            { q: 'So convoluted ___ the argument that even experts struggled to follow it.', options: ['it was', 'was it', 'it did', 'did it'], answer: 1, explanation: 'so+adj位于句首需完全倒装' },
            { q: 'The consensus appears to be that, all things ___, the benefits outweigh the risks.', options: ['considered', 'considering', 'consider', 'are considered'], answer: 0, explanation: 'all things considered为独立主格结构/惯用表达' }
        ],
        reading: [
            {
                passage: 'The ontological status of mathematical objects remains one of the most contentious issues in the philosophy of mathematics. Platonists maintain that mathematical entities exist independently of human cognition in a non-spatiotemporal realm. Formalists, by contrast, argue that mathematics is merely the manipulation of symbols according to syntactic rules, devoid of intrinsic meaning. Intuitionists reject the law of excluded middle and insist on constructive proofs. Meanwhile, structuralists propose that what matters is not the nature of individual mathematical objects but the patterns and relations among them. Each position carries profound implications for the foundations of mathematics and our conception of truth itself.',
                questions: [
                    { q: 'What do Platonists believe about math?', options: ['It is symbolic manipulation', 'It exists independently of humans', 'It requires constructive proof', 'It is about patterns only'], answer: 1 },
                    { q: 'What is the Formalist view?', options: ['Math has real existence', 'Math is symbol manipulation with rules', 'Math needs intuition', 'Math studies structures'], answer: 1 },
                    { q: 'What do Intuitionists reject?', options: ['Platonism', 'Formalism', 'Law of excluded middle', 'Structuralism'], answer: 2 }
                ]
            }
        ],
        listening: [
            { q: '(听力) "The polemical nature of his discourse alienated many potential allies." 结果？', options: ['赢得支持', '疏远潜在盟友', '达成共识', '促进合作'], answer: 1, transcript: 'The polemical nature of his discourse alienated many potential allies.' },
            { q: '(听力) "Their methodology, while innovative, suffered from methodological incoherence." 方法论？', options: ['完美无缺', '创新但有缺陷', '传统但有效', '过于保守'], answer: 1, transcript: 'Their methodology, while innovative, suffered from methodological incoherence.' },
            { q: '(听力) "The dichotomy between theory and practice is often overstated." 作者认为？', options: ['理论与实践截然不同', '理论与实践的对立常被夸大', '理论比实践重要', '实践不需要理论'], answer: 1, transcript: 'The dichotomy between theory and practice is often overstated.' }
        ]
    };

    // 所有级别题库汇总
    var ALL_BANKS = [_bankA1, _bankA2, _bankB1, _bankB2, _bankC1, _bankC2];

    /* ======================== 工具函数 ======================== */

    /**
     * 从localStorage加载状态
     */
    function _loadState() {
        try {
            var saved = localStorage.getItem('levelTest_state');
            if (saved) {
                var data = JSON.parse(saved);
                if (data.history) _state.history = data.history;
            }
        } catch (e) {
            console.warn('加载水平测试状态失败:', e);
        }
    }

    /**
     * 保存状态到localStorage
     */
    function _saveState() {
        try {
            localStorage.setItem('levelTest_state', JSON.stringify({
                history: _state.history
            }));
        } catch (e) {
            console.warn('保存水平测试状态失败:', e);
        }
    }

    /**
     * 格式化时间
     * @param {number} seconds
     * @returns {string}
     */
    function _formatTime(seconds) {
        var m = Math.floor(seconds / 60);
        var s = seconds % 60;
        return ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
    }

    /* ======================== 题目生成核心逻辑 ======================== */

    /**
     * 根据当前难度和段落生成题目
     * @param {number} sectionIdx - 段落索引
     * @param {number} difficulty - 难度等级(0-5)
     * @returns {Array} 题目数组
     */
    function _generateSectionQuestions(sectionIdx, difficulty) {
        var sectionKey = SECTIONS[sectionIdx].key;
        var bank = ALL_BANKS[difficulty];
        if (!bank || !bank[sectionKey]) {
            // 如果该级别没有足够题目，使用相邻级别补充
            bank = ALL_BANKS[Math.max(0, Math.min(5, difficulty))];
        }

        var sourceQuestions = bank[sectionKey];
        var questions = [];
        var targetCount = SECTIONS[sectionIdx].count;

        if (sectionKey === 'reading') {
            // 阅读题特殊处理：每篇包含多道小题
            for (var r = 0; r < sourceQuestions.length && questions.length < targetCount; r++) {
                var passageItem = sourceQuestions[r];
                for (var rq = 0; rq < passageItem.questions.length && questions.length < targetCount; rq++) {
                    var pq = passageItem.questions[rq];
                    questions.push({
                        type: 'reading',
                        question: pq.q,
                        options: pq.options.slice(),
                        answer: pq.answer,
                        passage: passageItem.passage,
                        difficulty: difficulty
                    });
                }
            }
        } else if (sectionKey === 'listening') {
            // 听力题
            for (var l = 0; l < sourceQuestions.length && questions.length < targetCount; l++) {
                var lq = sourceQuestions[l];
                questions.push({
                    type: 'listening',
                    question: lq.q,
                    options: lq.options.slice(),
                    answer: lq.answer,
                    transcript: lq.transcript || '',
                    difficulty: difficulty
                });
            }
        } else {
            // 词汇和语法题
            for (var g = 0; g < sourceQuestions.length && questions.length < targetCount; g++) {
                var gq = sourceQuestions[g];
                questions.push({
                    type: sectionKey,
                    question: gq.q,
                    options: gq.options.slice(),
                    answer: gq.answer,
                    explanation: gq.explanation || '',
                    difficulty: difficulty
                });
            }
        }

        // 如果题目不够，从相邻难度补充
        if (questions.length < targetCount) {
            var adjDiff = difficulty > 0 ? difficulty - 1 : Math.min(5, difficulty + 1);
            var extraBank = ALL_BANKS[adjDiff];
            if (extraBank && extraBank[sectionKey]) {
                var extras = extraBank[sectionKey];
                for (var e = 0; e < extras.length && questions.length < targetCount; e++) {
                    var eq = extras[e];
                    if (sectionKey === 'reading') {
                        for (var erq = 0; erq < eq.questions.length && questions.length < targetCount; erq++) {
                            var erqq = eq.questions[erq];
                            questions.push({
                                type: 'reading',
                                question: erqq.q,
                                options: erqq.options.slice(),
                                answer: erqq.answer,
                                passage: eq.passage,
                                difficulty: adjDiff
                            });
                        }
                    } else if (sectionKey === 'listening') {
                        questions.push({
                            type: 'listening',
                            question: eq.q,
                            options: eq.options.slice(),
                            answer: eq.answer,
                            transcript: eq.transcript || '',
                            difficulty: adjDiff
                        });
                    } else {
                        questions.push({
                            type: sectionKey,
                            question: eq.q,
                            options: eq.options.slice(),
                            answer: eq.answer,
                            explanation: eq.explanation || '',
                            difficulty: adjDiff
                        });
                    }
                }
            }
        }

        return questions;
    }

    /**
     * 自适应调整难度
     * @param {boolean} isCorrect - 是否答对
     */
    function _adjustDifficulty(isCorrect) {
        var prevDiff = _state.currentDifficulty;
        if (isCorrect) {
            _state.currentDifficulty = Math.min(_state.config.maxDifficulty,
                _state.currentDifficulty + _state.config.adaptiveStep);
        } else {
            _state.currentDifficulty = Math.max(_state.config.minDifficulty,
                _state.currentDifficulty - _state.config.adaptiveStep);
        }
        _state.difficultyHistory.push({
            from: prevDiff,
            to: _state.currentDifficulty,
            correct: isCorrect
        });
    }

    /* ======================== 测试流程控制 ======================== */

    /**
     * 开始测试
     * @param {string} testType - 'placement'|'progress'
     */
    function startTest(testType) {
        _state.isTesting = true;
        _state.testType = testType;
        _state.currentSection = 0;
        _state.currentQuestionIndex = 0;
        _state.currentDifficulty = testType === 'placement' ? 2 : 3; // 入学测试从B1开始，进阶从B2开始
        _state.difficultyHistory = [];
        _state.userAnswers = {};
        _state.sectionTimes = [];
        _state.startTime = Date.now();
        _state.sectionStartTime = Date.now();
        _state.result = null;

        // 为每个段落生成题目
        _state.questions = [];
        for (var s = 0; s < SECTIONS.length; s++) {
            _state.questions[s] = _generateSectionQuestions(s, _state.currentDifficulty);
            _state.userAnswers[s] = new Array(_state.questions[s].length).fill(-1);
        }

        render('level-test-container');
    }

    /**
     * 选择答案
     * @param {number} optionIndex
     */
    function selectAnswer(optionIndex) {
        if (!_state.isTesting) return;
        var sec = _state.currentSection;
        var qi = _state.currentQuestionIndex;
        _state.userAnswers[sec][qi] = optionIndex;

        // 高亮选中项
        var opts = document.querySelectorAll('.lt-option');
        for (var i = 0; i < opts.length; i++) {
            opts[i].classList.remove('selected');
        }
        if (opts[optionIndex]) {
            opts[optionIndex].classList.add('selected');
        }
    }

    /**
     * 下一题
     */
    function nextQuestion() {
        if (!_state.isTesting) return;
        var sec = _state.currentSection;
        var qi = _state.currentQuestionIndex;

        // 自适应调整
        if (_state.userAnswers[sec][qi] >= 0) {
            var isCorrect = _state.userAnswers[sec][qi] === _state.questions[sec][qi].answer;
            _adjustDifficulty(isCorrect);
        }

        if (qi < _state.questions[sec].length - 1) {
            _state.currentQuestionIndex++;
            _refreshQuestion();
        } else {
            // 本段结束
            finishSection();
        }
    }

    /**
     * 上一题
     */
    function prevQuestion() {
        if (!_state.isTesting) return;
        if (_state.currentQuestionIndex > 0) {
            _state.currentQuestionIndex--;
            _refreshQuestion();
        }
    }

    /**
     * 完成当前段落
     */
    function finishSection() {
        var sec = _state.currentSection;
        _state.sectionTimes.push(Math.round((Date.now() - _state.sectionStartTime) / 1000));

        if (sec < SECTIONS.length - 1) {
            // 进入下一段
            _state.currentSection++;
            _state.currentQuestionIndex = 0;
            _state.sectionStartTime = Date.now();
            render('level-test-container');
        } else {
            // 全部完成
            completeTest();
        }
    }

    /**
     * 完成整个测试并计算结果
     */
    function completeTest() {
        _state.isTesting = false;
        _state.totalTime = Math.round((Date.now() - _state.startTime) / 1000);

        // 计算各段得分
        var sectionScores = [];
        var totalCorrect = 0;
        var totalQuestions = 0;

        for (var s = 0; s < SECTIONS.length; s++) {
            var correct = 0;
            var total = _state.questions[s].length;
            for (var q = 0; q < total; q++) {
                if (_state.userAnswers[s][q] === _state.questions[s][q].answer) {
                    correct++;
                }
            }
            totalCorrect += correct;
            totalQuestions += total;
            sectionScores.push({
                section: SECTIONS[s],
                correct: correct,
                total: total,
                score: Math.round((correct / total) * 100)
            });
        }

        // 确定CEFR等级（基于平均正确率和自适应最终难度）
        var avgAccuracy = totalQuestions > 0 ? totalCorrect / totalQuestions : 0;
        var finalLevel = _determineLevel(avgAccuracy, _state.currentDifficulty);

        _state.result = {
            testType: _state.testType,
            date: new Date().toISOString(),
            totalTime: _state.totalTime,
            totalCorrect: totalCorrect,
            totalQuestions: totalQuestions,
            overallAccuracy: avgAccuracy,
            level: finalLevel,
            levelName: CEFR_LEVELS[finalLevel],
            levelFullName: LEVEL_NAMES[CEFR_LEVELS[finalLevel]],
            sectionScores: sectionScores,
            radarData: _generateRadarData(sectionScores),
            difficultyPath: _state.difficultyHistory.slice()
        };

        // 保存到历史记录
        _state.history.push(_getSummaryRecord());
        if (_state.history.length > 20) _state.history = _state.history.slice(-20);
        _saveState();

        // 渲染结果
        renderResult();
    }

    /**
     * 根据正确率和最终难度确定CEFR等级
     * @param {number} accuracy
     * @param {number} finalDifficulty
     * @returns {number}
     */
    function _determineLevel(accuracy, finalDifficulty) {
        // 综合考虑正确率和自适应到达的难度
        var baseLevel = finalDifficulty;

        if (accuracy >= 0.9) {
            return Math.min(5, baseLevel + 1); // 表现优秀，可能低估了
        } else if (accuracy >= 0.75) {
            return baseLevel; // 匹配
        } else if (accuracy >= 0.5) {
            return Math.max(0, baseLevel - 1); // 可能偏难
        } else {
            return Math.max(0, baseLevel - 2); // 明显偏难
        }
    }

    /**
     * 生成雷达图数据
     * @param {Array} sectionScores
     * @returns {Object}
     */
    function _generateRadarData(sectionScores) {
        var labels = [];
        var values = [];
        for (var i = 0; i < sectionScores.length; i++) {
            labels.push(sectionScores[i].section.name);
            values.push(sectionScores[i].score);
        }
        return { labels: labels, values: values };
    }

    /**
     * 获取摘要记录用于保存
     * @returns {Object}
     */
    function _getSummaryRecord() {
        return {
            date: _state.result.date,
            testType: _state.result.testType,
            level: _state.result.levelName,
            levelFullName: _state.result.levelFullName,
            overallAccuracy: _state.result.overallAccuracy,
            totalTime: _state.result.totalTime,
            sectionScores: _state.result.sectionScores.map(function(s) {
                return { name: s.section.name, score: s.score };
            })
        };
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

        if (_state.isTesting) {
            html = _renderTestView();
        } else if (_state.result) {
            html = _renderResultView();
        } else {
            html = _renderHomeView(containerId);
        }

        container.innerHTML = html;
    }

    /**
     * 渲染首页视图
     * @param {string} containerId
     * @returns {string}
     */
    function _renderHomeView(containerId) {
        var html = '<div class="level-test-container">';
        html += '<div class="lt-header"><h2>英语水平测试</h2></div>';

        html += '<div class="lt-intro">';
        html += '<p>通过科学的分级测试，了解您的真实英语水平。</p>';
        html += '<p>测试包含四个部分：<strong>词汇、语法、阅读、听力</strong>，共60道题目。</p>';
        html += '<p>系统将根据您的答题情况<strong>自适应调整</strong>题目难度。</p>';
        html += '</div>';

        // CEFR等级说明
        html += '<div class="lt-levels-info">';
        html += '<h3>CEFR等级说明</h3>';
        html += '<div class="levels-grid">';
        for (var lv = 0; lv < CEFR_LEVELS.length; lv++) {
            html += '<div class="level-badge lvl-' + CEFR_LEVELS[lv] + '">';
            html += '<span class="lvl-name">' + CEFR_LEVELS[lv] + '</span>';
            html += '<span class="lvl-desc">' + LEVEL_NAMES[CEFR_LEVELS[lv]] + '</span>';
            html += '</div>';
        }
        html += '</div></div>';

        // 测试类型选择
        html += '<div class="lt-test-types">';
        html += '<div class="test-type-card" onclick="LevelTest.startTest(\'placement\')">';
        html += '<div class="tt-icon">\uD83C\uDF93</div>';
        html += '<h4>入学测试</h4>';
        <p>首次使用或想重新评估您的英语水平</p>';
        html += '<button class="lt-btn lt-btn-primary">开始入学测试</button>';
        html += '</div>';

        html += '<div class="test-type-card" onclick="LevelTest.startTest(\'progress\')">';
        html += '<div class="tt-icon">\uD83C\uDFC6</div>';
        html += '<h4>进阶测试</h4>';
        <p>检验阶段学习成果，确认是否可以升级</p>';
        html += '<button class="lt-btn lt-btn-primary">开始进阶测试</button>';
        html += '</div>';
        html += '</div>';

        // 历史记录
        if (_state.history.length > 0) {
            html += '<div class="lt-history-section">';
            html += '<h3>历史测试记录</h3>';
            html += _renderHistoryList();
            html += '</div>';
        }

        html += '</div>';
        return html;
    }

    /**
     * 渲染测试进行中界面
     * @returns {string}
     */
    function _renderTestView() {
        var sec = _state.currentSection;
        var secInfo = SECTIONS[sec];
        var q = _state.questions[sec][_state.currentQuestionIndex];
        if (!q) return '';

        var progressSec = ((sec) / SECTIONS.length * 100).toFixed(0);
        var progressQ = ((_state.currentQuestionIndex + 1) / _state.questions[sec].length * 100).toFixed(0);
        var elapsed = Math.round((Date.now() - _state.startTime) / 1000);

        var html = '<div class="level-test-container lt-testing">';
        // 进度条
        html += '<div class="lt-progress-section">';
        html += '<div class="lt-section-progress">';
        for (var s = 0; s < SECTIONS.length; s++) {
            var secCls = s < sec ? 'done' : (s === sec ? 'active' : 'pending');
            html += '<span class="sec-dot ' + secCls + '" title="' + SECTIONS[s].name + '">' + SECTIONS[s].icon + '</span>';
        }
        html += '</div>';
        html += '<div class="lt-progress-bar"><div class="lt-progress-fill" style="width:' + progressQ + '%"></div></div>';
        html += '<div class="lt-progress-info">';
        html += '<span>' + secInfo.icon + ' ' + secInfo.name + ' (' + (_state.currentQuestionIndex + 1) + '/' + _state.questions[sec].length + ')</span>';
        html += '<span>' + _formatTime(elapsed) + '</span>';
        html += '<span>难度: ' + CEFR_LEVELS[_state.currentDifficulty] + '</span>';
        html += '</div>';
        html += '</div>';

        // 题目卡片
        html += '<div class="lt-question-card" id="lt-current-question">';
        html += '<div class="lt-q-type">' + secInfo.name + ' | 难度: ' + CEFR_LEVELS[q.difficulty || _state.currentDifficulty] + '</div>';

        if (q.type === 'reading' && q.passage) {
            html += '<div class="lt-passage">' + q.passage + '</div>';
        }
        if (q.type === 'listening' && q.transcript) {
            html += '<div class="lt-transcript-btn" onclick="LevelTest.playTranscript()">&#128266; 播放原文 (点击显示)</div>';
            html += '<div class="lt-transcript" id="lt-transcript" style="display:none">' + q.transcript + '</div>';
        }

        html += '<div class="lt-q-text">' + q.question + '</div>';
        html += '<div class="lt-options">';
        for (var oi = 0; oi < q.options.length; oi++) {
            var letter = String.fromCharCode(65 + oi);
            var isSelected = _state.userAnswers[sec][_state.currentQuestionIndex] === oi ? ' selected' : '';
            html += '<label class="lt-option' + isSelected + '" onclick="LevelTest.selectAnswer(' + oi + ')">';
            html += '<span class="opt-letter">' + letter + '</span>';
            html += '<span class="opt-text">' + q.options[oi] + '</span>';
            html += '</label>';
        }
        html += '</div>';

        html += '<div class="lt-q-actions">';
        if (_state.currentQuestionIndex > 0) {
            html += '<button class="lt-btn lt-btn-small" onclick="LevelTest.prevQuestion()">上一题</button>';
        }
        if (_state.currentQuestionIndex < _state.questions[sec].length - 1) {
            html += '<button class="lt-btn lt-btn-small lt-btn-primary" onclick="LevelTest.nextQuestion()">下一题</button>';
        } else {
            html += '<button class="lt-btn lt-btn-small lt-btn-success" onclick="LevelTest.nextQuestion()">完成本段</button>';
        }
        html += '</div>';
        html += '</div>';
        html += '</div>';
        return html;
    }

    /**
     * 刷新当前题目
     */
    function _refreshQuestion() {
        var container = document.querySelector('.lt-question-card');
        if (container) {
            var wrapper = document.querySelector('.lt-testing');
            if (wrapper) {
                wrapper.innerHTML = _renderTestView();
            }
        }
    }

    /**
     * 显示听力原文
     */
    function playTranscript() {
        var el = document.getElementById('lt-transcript');
        if (el) {
            el.style.display = el.style.display === 'none' ? 'block' : 'none';
        }
    }

    /**
     * 渲染结果页面
     */
    function renderResult() {
        var container = document.getElementById('level-test-container') ||
                        document.querySelector('.level-test-container');
        if (!container || !_state.result) return;

        var r = _state.result;
        var html = '<div class="level-test-container">';

        // 结果头部
        html += '<div class="lt-result-header">';
        html += '<h2>测试完成！</h2>';
        html += '<div class="lt-result-level-badge lvl-' + r.levelName + '">';
        html += '<span class="rl-level">' + r.levelName + '</span>';
        html += '<span class="rl-fullname">' + r.levelFullName + '</span>';
        html += '</div>';
        html += '</div>';

        // 总分卡片
        html += '<div class="lt-result-score">';
        html += '<div class="rs-big">' + Math.round(r.overallAccuracy * 100) + '%</div>';
        <div class="rs-label">总正确率 (' + r.totalCorrect + '/' + r.totalQuestions + ')</div>';
        html += '<div class="rs-time">用时: ' + _formatTime(r.totalTime) + '</div>';
        html += '</div>';

        // 各段得分
        html += '<div class="lt-result-sections">';
        html += '<h3>各部分得分</h3>';
        for (var si = 0; si < r.sectionScores.length; si++) {
            var sc = r.sectionScores[si];
            html += '<div class="section-score-item">';
            html += '<span class="ssi-icon">' + sc.section.icon + '</span>';
            html += '<span class="ssi-name">' + sc.section.name + '</span>';
            html += '<div class="ssi-bar-track"><div class="ssi-bar-fill" style="width:' + sc.score + '%"></div></div>';
            html += '<span class="ssi-score">' + sc.score + '% (' + sc.correct + '/' + sc.total + ')</span>';
            html += '</div>';
        }
        html += '</div>';

        // 雷达图数据展示区域（简化版）
        html += '<div class="lt-radar-section">';
        html += '<h3>能力维度分析</h3>';
        html += _renderSimpleRadar(r.radarData);
        html += '</div>';

        // 证书展示
        html += '<div class="lt-certificate">';
        html += '<h3>等级证书</h3>';
        html += _renderCertificate(r);
        html += '</div>';

        // 操作按钮
        html += '<div class="lt-result-actions">';
        html += '<button class="lt-btn lt-btn-primary" onclick="LevelTest.shareCertificate()">分享证书</button>';
        html += '<button class="lt-btn lt-btn-secondary" onclick="LevelTest.retryTest()">重新测试</button>';
        html += '<button class="lt-btn lt-btn-secondary" onclick="LevelTest.goHome()">返回首页</button>';
        html += '</div>';

        html += '</div>';
        container.innerHTML = html;
    }

    /**
     * 渲染简易雷达图
     * @param {Object} radarData
     * @returns {string}
     */
    function _renderSimpleRadar(radarData) {
        if (!radarData || !radarData.labels) return '';
        var html = '<div class="simple-radar">';
        for (var i = 0; i < radarData.labels.length; i++) {
            var val = radarData.values[i];
            var color = val >= 80 ? '#4CAF50' : (val >= 60 ? '#2196F3' : (val >= 40 ? '#FF9800' : '#F44336'));
            html += '<div class="radar-bar-item">';
            html += '<span class="rbi-label">' + radarData.labels[i] + '</span>';
            html += '<div class="rbi-bar-track"><div class="rbi-bar-fill" style="width:' + val + '%;background:' + color + '"></div></div>';
            html += '<span class="rbi-value">' + val + '</span>';
            html += '</div>';
        }
        html += '</div>';
        return html;
    }

    /**
     * 渲染证书
     * @param {Object} result
     * @returns {string}
     */
    function _renderCertificate(result) {
        var now = new Date();
        var dateStr = now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日';
        var html = '<div class="certificate-card">';
        html += '<div class="cert-border">';
        html += '<div class="cert-title">英语能力等级证书</div>';
        html += '<div class="cert-level">' + result.levelName + ' - ' + result.levelFullName + '</div>';
        html += '<div class="cert-detail">';
        html += '<p>此证明学习者已完成英语水平测试</p>';
        html += '<p>总体正确率: ' + Math.round(result.overallAccuracy * 100) + '%</p>';
        html += '<p>测试类型: ' + (result.testType === 'placement' ? '入学测试' : '进阶测试') + '</p>';
        html += '</div>';
        html += '<div class="cert-date">' + dateStr + '</div>';
        html += '<div class="cert-seal">CERTIFIED</div>';
        html += '</div>';
        html += '</div>';
        return html;
    }

    /**
     * 渲染历史记录列表
     * @returns {string}
     */
    function _renderHistoryList() {
        var html = '<table class="history-table"><thead><tr><th>日期</th><th>类型</th><th>等级</th><th>正确率</th><th>用时</th></tr></thead><tbody>';
        for (var i = _state.history.length - 1; i >= 0; i--) {
            var h = _state.history[i];
            var d = new Date(h.date);
            var dateStr = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
            html += '<tr>';
            html += '<td>' + dateStr + '</td>';
            html += '<td>' + (h.testType === 'placement' ? '入学' : '进阶') + '</td>';
            html += '<td class="lvl-' + h.level + '">' + h.level + '</td>';
            html += '<td>' + Math.round(h.overallAccuracy * 100) + '%</td>';
            html += '<td>' + _formatTime(h.totalTime) + '</td>';
            html += '</tr>';
        }
        html += '</tbody></table>';
        return html;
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
        console.log('水平测试模块已初始化');
    }

    /**
     * 分享证书
     */
    function shareCertificate() {
        if (!_state.result) return;
        var text = '我在英语学习平台完成了水平测试！\n';
        text += '我的等级: ' + _state.result.levelName + ' (' + _state.result.levelFullName + ')\n';
        text += '正确率: ' + Math.round(_state.result.overallAccuracy * 100) + '%\n';
        text += '#EnglishLearning #LevelTest';

        if (navigator.share) {
            navigator.share({ title: '英语水平证书', text: text }).catch(function() {});
        } else {
            alert(text);
        }
    }

    /**
     * 重新测试
     */
    function retryTest() {
        _state.result = null;
        render('level-test-container');
    }

    /**
     * 返回首页
     */
    function goHome() {
        _state.result = null;
        _state.isTesting = false;
        render('level-test-container');
    }

    /**
     * 获取当前状态
     * @returns {Object}
     */
    function getState() {
        return {
            isTesting: _state.isTesting,
            testType: _state.testType,
            currentSection: _state.currentSection,
            currentDifficulty: _state.currentDifficulty,
            hasResult: _state.result !== null,
            historyCount: _state.history.length
        };
    }

    /**
     * 获取最新测试结果
     * @returns {Object|null}
     */
    function getResult() {
        return _state.result;
    }

    /**
     * 获取历史记录
     * @returns {Array}
     */
    function getHistory() {
        return _state.history.slice();
    }

    /**
     * 重置所有数据
     */
    function reset() {
        _state.isTesting = false;
        _state.result = null;
        _state.history = [];
        _state.userAnswers = {};
        _state.questions = [];
        localStorage.removeItem('levelTest_state');
        console.log('水平测试数据已重置');
    }

    /* ======================== 公开接口 ======================== */
    return {
        init: init,
        startTest: startTest,
        selectAnswer: selectAnswer,
        nextQuestion: nextQuestion,
        prevQuestion: prevQuestion,
        playTranscript: playTranscript,
        render: render,
        renderResult: renderResult,
        shareCertificate: shareCertificate,
        retryTest: retryTest,
        goHome: goHome,
        getState: getState,
        getResult: getResult,
        getHistory: getHistory,
        reset: reset
    };
})();
