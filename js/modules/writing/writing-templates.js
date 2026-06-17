/**
 * 写作模板模块 (Writing Templates Module)
 *
 * 功能概述：
 * - 内置写作模板库（按类型分类：记叙文、议论文、书信、图表描述、邮件、演讲稿、日记）
 * - 每个模板包含：段落结构大纲、常用表达、过渡词、开头/结尾范例
 * - 模板搜索与筛选（按类型、难度、关键词）
 * - 用户自定义模板（支持修改结构并保存到 localStorage）
 * - 导出模板为写作提纲
 * - 句首引导语库（按段落提供）
 * - 连接词/过渡短语库（按用途分类）
 *
 * 依赖：无外部依赖，纯原生 JavaScript 实现
 * 兼容性：ES5，支持 IE9+ 及现代浏览器
 *
 * @module WritingTemplates
 * @author English Learning Platform
 * @version 1.0.0
 */
var WritingTemplates = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */

    /** 内置模板库 */
    var _builtinTemplates = [];

    /** 用户自定义模板列表 */
    var _customTemplates = [];

    /** 事件监听器注册表 */
    var _listeners = {};

    /** 配置项 */
    var _config = {
        storagePrefix: 'writing_tpl_',
        maxCustomTemplates: 30
    };

    /* ======================== 内置模板数据初始化 ======================== */

    /**
     * 初始化内置写作模板库
     * 包含7种常见文体类型的完整模板
     * @private
     */
    function _initBuiltinTemplates() {
        _builtinTemplates = [

            // ---- 记叙文模板 ----
            {
                id: 'tpl_narrative_001',
                type: 'narrative',
                typeName: '记叙文',
                title: '个人经历记叙文',
                description: '用于描述个人经历、回忆或故事的经典记叙文模板，适合讲述难忘的经历。',
                difficulty: 'medium',
                structure: [
                    { index: 0, label: '开头引入', guidance: '用引人入胜的方式开篇，交代时间、地点或背景，吸引读者注意。', wordRange: '40-60词' },
                    { index: 1, label: '事件发展', guidance: '按照时间顺序详细叙述事件经过，使用具体的细节和感官描写。', wordRange: '80-120词' },
                    { index: 2, label: '高潮部分', guidance: '描述事件中最关键、最紧张或最感人的时刻，突出情感变化。', wordRange: '60-100词' },
                    { index: 3, label: '结局收尾', guidance: '交代事件的结局，可以加入反思或感悟，给读者留下深刻印象。', wordRange: '50-80词' }
                ],
                usefulPhrases: [
                    'It was a day that I will never forget.',
                    'Looking back on that moment, I realize...',
                    'Little did I know that this would change everything.',
                    'The memory of that day is still vivid in my mind.',
                    'What started as an ordinary day turned into something extraordinary.'
                ],
                transitionWords: ['first of all', 'then', 'afterwards', 'meanwhile', 'suddenly', 'eventually', 'in the end'],
                sampleOpening: 'I still remember the day when everything changed. It was a sunny afternoon in July, and I had no idea that the next few hours would leave such a deep mark on my life. The air was warm and filled with the sound of cicadas, creating the perfect backdrop for what was about to unfold.',
                sampleClosing: 'That experience taught me more than any textbook ever could. It showed me that life\'s most valuable lessons often come from unexpected places. Now, whenever I face uncertainty, I remind myself of that day and find the courage to move forward, knowing that every challenge carries within it the seed of growth.'
            },

            // ---- 议论文模板 ----
            {
                id: 'tpl_argumentative_001',
                type: 'argumentative',
                typeName: '议论文',
                title: '标准议论文模板',
                description: '经典的五段式议论文结构，包含论点陈述、论证展开和结论总结。',
                difficulty: 'hard',
                structure: [
                    { index: 0, label: '引言段', guidance: '介绍话题背景，引出争议点，明确表明自己的立场（thesis statement）。', wordRange: '50-70词' },
                    { index: 1, label: '论据一', guidance: '提出第一个支撑论点的理由，配合具体例证或数据说明。', wordRange: '70-100词' },
                    { index: 2, label: '论据二', guidance: '提出第二个支撑论点的理由，从不同角度进一步论证。', wordRange: '70-100词' },
                    { index: 3, label: '反驳让步', guidance: '承认反方观点的合理性，但指出其不足之处，加强己方立场。', wordRange: '60-90词' },
                    { index: 4, label: '总结段', guidance: '重申主要观点，升华主题，提出建议或展望未来。', wordRange: '50-70词' }
                ],
                usefulPhrases: [
                    'It is widely believed that...',
                    'There is no denying that...',
                    'From my perspective...',
                    'A compelling argument can be made that...',
                    'This issue has sparked heated debate recently.',
                    'Both sides of the argument have valid points.'
                ],
                transitionWords: ['firstly', 'secondly', 'moreover', 'furthermore', 'however', 'on the other hand', 'in conclusion', 'to sum up'],
                sampleOpening: 'In today\'s rapidly evolving world, few topics generate as much discussion and disagreement as [topic]. While some people firmly believe that [opinion A], others argue just as passionately for [opinion B]. After careful consideration of both perspectives, I am convinced that [your position], and this essay will explore the reasons behind this view.',
                sampleClosing: 'In conclusion, while there are certainly arguments to be made on both sides of this issue, the evidence strongly supports the position that [restate position]. By taking the steps outlined above, we can work towards a solution that benefits everyone involved. The key lies in finding balance and approaching the issue with an open mind.'
            },

            // ---- 书信模板 ----
            {
                id: 'tpl_letter_001',
                type: 'letter',
                typeName: '书信',
                title: '正式书信模板',
                description: '适用于求职信、申请信、投诉信等正式书信的标准格式模板。',
                difficulty: 'easy',
                structure: [
                    { index: 0, label: '称呼与开场', guidance: '使用恰当的称呼，简短寒暄后直接说明写信目的。', wordRange: '20-30词' },
                    { index: 1, label: '正文第一段', guidance: '详细阐述写信的主要原因或请求的具体内容。', wordRange: '60-80词' },
                    { index: 2, label: '正文第二段', guidance: '补充说明相关背景信息、个人资质或具体要求。', wordRange: '50-70词' },
                    { index: 3, label: '结尾与落款', guidance: '表达期待回复的愿望，使用恰当的结束语和签名格式。', wordRange: '20-30词' }
                ],
                usefulPhrases: [
                    'I am writing to inquire about...',
                    'I would like to apply for the position of...',
                    'Thank you for considering my application.',
                    'I look forward to hearing from you soon.',
                    'Please do not hesitate to contact me if you require further information.',
                    'I would appreciate it if you could...'
                ],
                transitionWords: ['firstly', 'in addition', 'furthermore', 'regarding this matter', 'with respect to', 'finally'],
                sampleOpening: 'Dear Sir or Madam,\n\nI am writing to express my strong interest in [position/opportunity] at your esteemed organization. Having followed your company\'s work in [field] for some time, I am excited about the possibility of contributing to your team.',
                sampleClosing: 'Thank you for taking the time to review my application. I welcome the opportunity to discuss how my skills and experience align with your needs. I look forward to hearing from you at your earliest convenience.\n\nYours faithfully,\n[Your Name]'
            },

            // ---- 图表描述模板 ----
            {
                id: 'tpl_chart_001',
                type: 'chart',
                typeName: '图表描述',
                title: '数据图表分析模板',
                description: '用于描述和分析各类图表（折线图、柱状图、饼图）的数据趋势模板。',
                difficulty: 'medium',
                structure: [
                    { index: 0, label: '图表概述', guidance: '说明图表的主题、类型、时间范围和数据来源。', wordRange: '30-50词' },
                    { index: 1, label: '总体趋势', guidance: '描述数据的整体走向、最显著的变化或最大差异。', wordRange: '50-70词' },
                    { index: 2, label: '关键数据分析', guidance: '选取2-3个最重要的数据点进行详细描述和比较。', wordRange: '70-100词' },
                    { index: 3, label: '原因分析与总结', guidance: '分析造成这些数据变化的可能原因，给出简要结论。', wordRange: '40-60词' }
                ],
                usefulPhrases: [
                    'The chart illustrates/shows/demonstrates...',
                    'According to the data presented...',
                    'There was a significant increase/decrease in...',
                    'The figures reveal that...',
                    'By comparison,... accounts for the largest/smallest proportion.',
                    'Over the period shown, ... experienced a steady rise/fall.'
                ],
                transitionWords: ['overall', 'specifically', 'in particular', 'compared to', 'whereas', 'conversely', 'it is worth noting that'],
                sampleOpening: 'The [line graph/bar chart/pie chart] illustrates [what the chart shows] over the period from [start year] to [end year]. The data is measured in [units] and provides a clear picture of how [subject] has evolved during this timeframe.',
                sampleClosing: 'In summary, the data clearly indicates that [main trend or pattern]. These changes can likely be attributed to [possible reason(s)]. Understanding these trends is essential for [relevance/significance].'
            },

            // ---- 邮件模板 ----
            {
                id: 'tpl_email_001',
                type: 'email',
                typeName: '邮件',
                title: '商务邮件模板',
                description: '适用于工作沟通、商务往来场景的专业邮件写作模板。',
                difficulty: 'easy',
                structure: [
                    { index: 0, label: '邮件主题行', guidance: '简洁明了地概括邮件内容，让对方一眼了解邮件目的。', wordRange: '5-10词' },
                    { index: 1, label: '称呼与开场白', guidance: '根据关系选择合适的称呼，礼貌地开始对话。', wordRange: '15-25词' },
                    { index: 2, label: '主要内容', guidance: '清晰有条理地传达核心信息，分点说明更佳。', wordRange: '80-120词' },
                    { index: 3, label: '行动呼吁与结尾', guidance: '明确下一步行动或期待对方的回应，专业地结束邮件。', wordRange: '20-35词' }
                ],
                usefulPhrases: [
                    'I hope this email finds you well.',
                    'I am reaching out regarding...',
                    'Please find attached...',
                    'Could you please let me know...',
                    'I would appreciate your feedback on this matter.',
                    'Best regards / Kind regards'
                ],
                transitionWords: ['regarding', 'with regard to', 'in reference to', 'additionally', 'please note that', 'moving forward'],
                sampleOpening: 'Subject: [Clear and Specific Subject Line]\n\nDear [Name],\n\nI hope this email finds you well. I am writing to follow up on our recent discussion about [topic] and to share some updates that I think will be of interest to you.',
                sampleClosing: 'Please let me know if you have any questions or need additional information. I look forward to hearing from you soon.\n\nBest regards,\n[Your Name]\n[Your Title/Position]'
            },

            // ---- 演讲稿模板 ----
            {
                id: 'tpl_speech_001',
                type: 'speech',
                typeName: '演讲稿',
                title: '说服性演讲模板',
                description: '用于课堂展示、公开演讲的说服性演讲稿结构模板。',
                difficulty: 'hard',
                structure: [
                    { index: 0, label: '开场吸引', guidance: '用一个引人注目的问题、故事或数据抓住听众注意力。', wordRange: '40-60词' },
                    { index: 1, label: '观点阐述', guidance: '清晰表达你的核心主张，让听众明白你要讲什么。', wordRange: '50-70词' },
                    { index: 2, label: '论证展开', guidance: '用2-3个有力的论据支撑你的观点，每个配以实例。', wordRange: '120-180词' },
                    { index: 3, label: '应对反对意见', guidance: '预判可能的质疑并提前回应，增强说服力。', wordRange: '40-60词' },
                    { index: 4, label: '号召行动', guidance: '以强有力的号召结束，激发听众采取行动或改变想法。', wordRange: '40-60词' }
                ],
                usefulPhrases: [
                    'Have you ever wondered...?',
                    'Imagine a world where...',
                    'Let me ask you this:',
                    'The evidence speaks for itself.',
                    'Now, you might be thinking...',
                    'Together, we can make a difference.',
                    'The choice is ours to make.'
                ],
                transitionWords: ['let us consider', 'think about this', 'here\'s the thing', 'what this means is', 'the bottom line is', 'so here\'s my challenge to you'],
                sampleOpening: 'Have you ever stopped to think about [thought-provoking question]? [Pause for effect]. I know I hadn\'t, until [personal anecdote or striking fact]. Today, I want to share with you why [topic] matters more than most of us realize, and what each of us can do about it.',
                sampleClosing: 'So here is my challenge to each of you: [specific call to action]. It won\'t be easy, but nothing worthwhile ever is. Together, we have the power to [positive outcome]. The question is not whether we can make a difference -- it\'s whether we choose to. Thank you.'
            },

            // ---- 日记模板 ----
            {
                id: 'tpl_diary_001',
                type: 'diary',
                typeName: '日记',
                title: '英文日记模板',
                description: '记录日常生活、情感和思考的个人日记写作模板。',
                difficulty: 'easy',
                structure: [
                    { index: 0, label: '日期天气', guidance: '写明日期、星期和天气情况，设定日记的基本情境。', wordRange: '10-15词' },
                    { index: 1, label: '今日要事', guidance: '记录今天发生的最重要的事情，按时间顺序叙述。', wordRange: '60-100词' },
                    { index: 2, label: '感受与反思', guidance: '表达对今天事件的真实感受和个人思考。', wordRange: '50-80词' },
                    { index: 3, label: '明日计划', guidance: '简单列出明天的计划或期望。', wordRange: '20-30词' }
                ],
                usefulPhrases: [
                    'Today was one of those days when...',
                    'I couldn\'t help but feel...',
                    'What surprised me most was...',
                    'Looking back, I realize that...',
                    'Tomorrow, I hope to...',
                    'All in all, it was a [adjective] day.'
                ],
                transitionWords: ['in the morning', 'later on', 'after that', 'by the time', 'towards the end of the day', 'before I knew it'],
                sampleOpening: 'Dear Diary,\n\n[Day of week], [Date]\nWeather: [sunny/cloudy/rainy/etc.]\n\nToday was [general feeling about the day]. I woke up feeling [emotion] because [reason]. The day started with [morning event], which set the tone for everything that followed.',
                sampleClosing: 'As I write this entry, I feel [current emotion]. Today taught me that [lesson learned]. Tomorrow, I plan to [tomorrow\'s goal]. I wonder what surprises tomorrow will bring. Until then, good night!\n\n-- [Your Name]'
            }
        ];
    }

    /* ======================== 连接词/过渡短语库 ======================== */

    /**
     * 连接词库，按用途分类组织
     * 用于在写作中提供过渡表达的参考
     * @type {Object}
     */
    var _transitionPhraseLibrary = {

        /** 递进/补充 (Addition) */
        addition: {
            label: '递进/补充',
            phrases: [
                { phrase: 'and', level: 'basic', chinese: '和' },
                { phrase: 'also', level: 'basic', chinese: '也' },
                { phrase: 'too', level: 'basic', chinese: '也' },
                { phrase: 'as well as', level: 'basic', chinese: '以及' },
                { phrase: 'in addition', level: 'intermediate', chinese: '此外' },
                { phrase: 'furthermore', level: 'advanced', chinese: '此外/而且' },
                { phrase: 'moreover', level: 'advanced', chinese: '而且' },
                { phrase: 'additionally', level: 'advanced', chinese: '另外' },
                { phrase: 'besides', level: 'intermediate', chinese: '况且' },
                { phrase: 'what is more', level: 'intermediate', chinese: '更重要的是' },
                { phrase: 'not only... but also...', level: 'advanced', chinese: '不但...而且...' },
                { phrase: 'apart from this', level: 'intermediate', chinese: '除此之外' }
            ]
        },

        /** 转折/对比 (Contrast) */
        contrast: {
            label: '转折/对比',
            phrases: [
                { phrase: 'but', level: 'basic', chinese: '但是' },
                { phrase: 'however', level: 'intermediate', chinese: '然而' },
                { phrase: 'although', level: 'intermediate', chinese: '虽然' },
                { phrase: 'though', level: 'basic', chinese: '虽然' },
                { phrase: 'yet', level: 'intermediate', chinese: '然而/但是' },
                { phrase: 'nevertheless', level: 'advanced', chinese: '尽管如此' },
                { phrase: 'nonetheless', level: 'advanced', chinese: '尽管如此' },
                { phrase: 'on the contrary', level: 'advanced', chinese: '恰恰相反' },
                { phrase: 'on the other hand', level: 'intermediate', chinese: '另一方面' },
                { phrase: 'in contrast', level: 'intermediate', chinese: '相比之下' },
                { phrase: 'conversely', level: 'advanced', chinese: '相反地' },
                { phrase: 'despite this', level: 'intermediate', chinese: '尽管如此' },
                { phrase: 'while', level: 'intermediate', chinese: '然而/当...时候' },
                { phrase: 'whereas', level: 'advanced', chinese: '然而（用于对比）' },
                { phrase: 'unlike', level: 'intermediate', chinese: '不像' }
            ]
        },

        /** 原因/结果 (Cause & Effect) */
        causeEffect: {
            label: '原因/结果',
            phrases: [
                { phrase: 'because', level: 'basic', chinese: '因为' },
                { phrase: 'since', level: 'basic', chinese: '因为/自从' },
                { phrase: 'as', level: 'basic', chinese: '因为/作为' },
                { phrase: 'therefore', level: 'intermediate', chinese: '因此' },
                { phrase: 'thus', level: 'intermediate', chinese: ' thus' },
                { phrase: 'hence', level: 'advanced', chinese: '因此' },
                { phrase: 'consequently', level: 'advanced', chinese: '结果是' },
                { phrase: 'as a result', level: 'intermediate', chinese: '结果' },
                { phrase: 'for this reason', level: 'intermediate', chinese: '因为这个原因' },
                { phrase: 'accordingly', level: 'advanced', chinese: '相应地' },
                { phrase: 'this leads to', level: 'intermediate', chinese: '这导致' },
                { phrase: 'due to', level: 'intermediate', chinese: '由于' },
                { phrase: 'owing to', level: 'advanced', chinese: '由于' },
                { phrase: 'resulting in', level: 'intermediate', chinese: '导致' }
            ]
        },

        /** 举例/说明 (Example) */
        example: {
            label: '举例/说明',
            phrases: [
                { phrase: 'for example', level: 'basic', chinese: '例如' },
                { phrase: 'for instance', level: 'intermediate', chinese: '例如' },
                { phrase: 'such as', level: 'basic', chinese: '比如' },
                { phrase: 'like', level: 'basic', chinese: '像' },
                { phrase: 'namely', level: 'advanced', chinese: '即/也就是' },
                { phrase: 'specifically', level: 'intermediate', chinese: '具体来说' },
                { phrase: 'in particular', level: 'intermediate', chinese: '尤其' },
                { phrase: 'to illustrate', level: 'advanced', chinese: '举例说明' },
                { phrase: 'a case in point', level: 'advanced', chinese: '一个典型的例子' },
                { phrase: 'to give an example', level: 'intermediate', chinese: '举个例子' },
                { phrase: 'including', level: 'basic', chinese: '包括' },
                { phrase: 'especially', level: 'intermediate', chinese: '特别是' }
            ]
        },

        /** 总结/结论 (Conclusion) */
        conclusion: {
            label: '总结/结论',
            phrases: [
                { phrase: 'in conclusion', level: 'intermediate', chinese: '总之' },
                { phrase: 'to sum up', level: 'intermediate', chinese: '总而言之' },
                { phrase: 'in summary', level: 'intermediate', chinese: '概括地说' },
                { phrase: 'overall', level: 'intermediate', chinese: '总的来说' },
                { phrase: 'all in all', level: 'intermediate', chinese: '总而言之' },
                { phrase: 'above all', level: 'intermediate', chinese: '最重要的是' },
                { phrase: 'in short', level: 'basic', chinese: '简而言之' },
                { phrase: 'briefly', level: 'basic', chinese: '简要地说' },
                { phrase: 'ultimately', level: 'advanced', chinese: '最终/根本上' },
                { phrase: 'to conclude', level: 'intermediate', chinese: '总之' },
                { phrase: 'in a nutshell', level: 'intermediate', chinese: '简言之' },
                { phrase: 'given these points', level: 'advanced', chinese: '综上所述' }
            ]
        },

        /** 顺序/序列 (Sequence) */
        sequence: {
            label: '顺序/序列',
            phrases: [
                { phrase: 'first', level: 'basic', chinese: '首先' },
                { phrase: 'second', level: 'basic', chinese: '其次' },
                { phrase: 'third', level: 'basic', chinese: '第三' },
                { phrase: 'finally', level: 'basic', chinese: '最后' },
                { phrase: 'next', level: 'basic', chinese: '接下来' },
                { phrase: 'then', level: 'basic', chinese: '然后' },
                { phrase: 'afterwards', level: 'intermediate', chinese: '之后' },
                { phrase: 'subsequently', level: 'advanced', chinese: '随后' },
                { phrase: 'meanwhile', level: 'intermediate', chinese: '与此同时' },
                { phrase: 'in the first place', level: 'intermediate', chinese: '首先' },
                { phrase: 'last but not least', level: 'advanced', chinese: '最后但同样重要的是' },
                { phrase: 'to begin with', level: 'intermediate', chinese: '首先' },
                { phrase: 'at the same time', level: 'intermediate', chinese: '同时' }
            ]
        },

        /** 强调 (Emphasis) */
        emphasis: {
            label: '强调',
            phrases: [
                { phrase: 'indeed', level: 'intermediate', chinese: '确实' },
                { phrase: 'in fact', level: 'basic', chinese: '事实上' },
                { phrase: 'actually', level: 'basic', chinese: '实际上' },
                { phrase: 'certainly', level: 'intermediate', chinese: '当然' },
                { phrase: 'undoubtedly', level: 'advanced', chinese: '毫无疑问' },
                { phrase: 'without a doubt', level: 'advanced', chinese: '毫无疑问' },
                { phrase: 'most importantly', level: 'intermediate', chinese: '最重要的是' },
                { phrase: 'it should be noted that', level: 'advanced', chinese: '值得注意的是' },
                { phrase: 'of course', level: 'basic', chinese: '当然' },
                { phrase: 'clearly', level: 'basic', chinese: '显然' }
            ]
        },

        /** 条件 (Condition) */
        condition: {
            label: '条件',
            phrases: [
                { phrase: 'if', level: 'basic', chinese: '如果' },
                { phrase: 'unless', level: 'intermediate', chinese: '除非' },
                { phrase: 'provided that', level: 'advanced', chinese: '假如/只要' },
                { phrase: 'on condition that', level: 'advanced', chinese: '在...条件下' },
                { phrase: 'assuming that', level: 'advanced', chinese: '假设' },
                { phrase: 'in case', level: 'intermediate', chinese: '以防' },
                { phrase: 'whether or not', level: 'intermediate', chinese: '是否' },
                { phrase: 'only if', level: 'intermediate', chinese: '只有当' }
            ]
        }
    };

    /* ======================== 工具函数 ======================== */

    /**
     * 生成唯一ID
     * @returns {string} 唯一标识符
     * @private
     */
    function _generateId() {
        return 'wt_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 获取当前时间戳字符串
     * @returns {string} 格式化的时间字符串
     * @private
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
     * @private
     */
    function _padZero(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    /**
     * 本地存储读写封装
     * @param {string} key - 存储键名
     * @param {*} value - 存储值（不传则读取）
     * @returns {*} 读取时返回值，写入时无返回
     * @private
     */
    function _storage(key, value) {
        var fullKey = _config.storagePrefix + key;
        if (value === undefined) {
            try {
                var data = localStorage.getItem(fullKey);
                return data ? JSON.parse(data) : null;
            } catch (e) {
                console.warn('WritingTemplates: 本地存储读取失败', e);
                return null;
            }
        } else {
            try {
                localStorage.setItem(fullKey, JSON.stringify(value));
            } catch (e) {
                console.warn('WritingTemplates: 本地存储写入失败', e);
            }
        }
    }

    /**
     * HTML转义防XSS
     * @param {string} str - 待转义字符串
     * @returns {string} 转义后的安全字符串
     * @private
     */
    function _escapeHtml(str) {
        if (!str) return '';
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    /* ======================== 模板查询方法 ======================== */

    /**
     * 获取所有内置模板
     * @returns {Array} 内置模板列表的副本
     */
    function getAllTemplates() {
        return _builtinTemplates.slice();
    }

    /**
     * 获取所有用户自定义模板
     * @returns {Array} 自定义模板列表的副本
     */
    function getCustomTemplates() {
        return _customTemplates.slice();
    }

    /**
     * 获取全部模板（内置+自定义合并列表）
     * @returns {Array} 全部模板列表
     */
    function getAllMergedTemplates() {
        return _builtinTemplates.concat(_customTemplates);
    }

    /**
     * 根据模板ID查找模板（先查自定义再查内置）
     * @param {string} id - 模板ID
     * @returns {Object|null} 找到的模板对象
     */
    function getTemplateById(id) {
        // 先在自定义模板中查找
        for (var i = 0; i < _customTemplates.length; i++) {
            if (_customTemplates[i].id === id) return _customTemplates[i];
        }
        // 再在内置模板中查找
        for (var j = 0; j < _builtinTemplates.length; j++) {
            if (_builtinTemplates[j].id === id) return _builtinTemplates[j];
        }
        return null;
    }

    /**
     * 按类型获取模板
     * @param {string} type - 模板类型标识符
     * @returns {Array} 该类型的所有模板（内置+自定义）
     */
    function getTemplatesByType(type) {
        var result = [];
        var all = getAllMergedTemplates();
        for (var i = 0; i < all.length; i++) {
            if (all[i].type === type) {
                result.push(all[i]);
            }
        }
        return result;
    }

    /**
     * 按难度获取模板
     * @param {string} difficulty - 难度等级: 'easy' | 'medium' | 'hard'
     * @returns {Array} 匹配难度的模板列表
     */
    function getTemplatesByDifficulty(difficulty) {
        var result = [];
        var all = getAllMergedTemplates();
        for (var i = 0; i < all.length; i++) {
            if (all[i].difficulty === difficulty) {
                result.push(all[i]);
            }
        }
        return result;
    }

    /**
     * 搜索模板（按关键词匹配标题、描述、类型名）
     * @param {string} keyword - 搜索关键词
     * @returns {Array} 匹配的模板列表
     */
    function searchTemplates(keyword) {
        if (!keyword || keyword.trim() === '') {
            return getAllMergedTemplates();
        }
        keyword = keyword.toLowerCase().trim();
        var results = [];
        var all = getAllMergedTemplates();

        for (var i = 0; i < all.length; i++) {
            var tpl = all[i];
            // 在标题中搜索
            if (tpl.title && tpl.title.toLowerCase().indexOf(keyword) !== -1) {
                results.push(tpl);
                continue;
            }
            // 在描述中搜索
            if (tpl.description && tpl.description.toLowerCase().indexOf(keyword) !== -1) {
                results.push(tpl);
                continue;
            }
            // 在类型名称中搜索
            if (tpl.typeName && tpl.typeName.indexOf(keyword) !== -1) {
                results.push(tpl);
                continue;
            }
            // 在常用表达中搜索
            if (tpl.usefulPhrases) {
                for (var p = 0; p < tpl.usefulPhrases.length; p++) {
                    if (tpl.usefulPhrases[p].toLowerCase().indexOf(keyword) !== -1) {
                        results.push(tpl);
                        break;
                    }
                }
            }
        }
        return results;
    }

    /**
     * 组合筛选模板（支持多条件组合过滤）
     * @param {Object} filters - 筛选条件对象
     * @param {string} [filters.type] - 类型筛选
     * @param {string} [filters.difficulty] - 难度筛选
     * @param {string} [filters.keyword] - 关键词搜索
     * @returns {Array} 筛选后的模板列表
     */
    function filterTemplates(filters) {
        filters = filters || {};
        var results = getAllMergedTemplates();

        // 按类型筛选
        if (filters.type) {
            var filtered = [];
            for (var i = 0; i < results.length; i++) {
                if (results[i].type === filters.type) {
                    filtered.push(results[i]);
                }
            }
            results = filtered;
        }

        // 按难度筛选
        if (filters.difficulty) {
            var byDiff = [];
            for (var j = 0; j < results.length; j++) {
                if (results[j].difficulty === filters.difficulty) {
                    byDiff.push(results[j]);
                }
            }
            results = byDiff;
        }

        // 按关键词搜索
        if (filters.keyword) {
            results = searchTemplates(filters.keyword);
            // 如果前面已有其他筛选条件，需要取交集
            if (filters.type || filters.difficulty) {
                var keywordResults = searchTemplates(filters.keyword);
                var intersected = [];
                for (var k = 0; k < results.length; k++) {
                    for (var m = 0; m < keywordResults.length; m++) {
                        if (results[k].id === keywordResults[m].id) {
                            intersected.push(results[k]);
                            break;
                        }
                    }
                }
                results = intersected;
            }
        }

        return results;
    }

    /**
     * 获取所有可用的模板类型
     * @returns {Array} 类型列表 [{type, typeName, count}]
     */
    function getTemplateTypes() {
        var typeMap = {};
        var all = getAllMergedTemplates();
        for (var i = 0; i < all.length; i++) {
            var t = all[i];
            if (!typeMap[t.type]) {
                typeMap[t.type] = { type: t.type, typeName: t.typeName, count: 0 };
            }
            typeMap[t.type].count++;
        }
        var types = [];
        for (var key in typeMap) {
            if (typeMap.hasOwnProperty(key)) {
                types.push(typeMap[key]);
            }
        }
        return types;
    }

    /* ======================== 连接词库方法 ======================== */

    /**
     * 获取指定类别的连接词/过渡短语
     * @param {string} category - 类别名称:
     *   'addition' | 'contrast' | 'causeEffect' | 'example' |
     *   'conclusion' | 'sequence' | 'emphasis' | 'condition'
     * @returns {Object|null} 该类别连接词对象 {label, phrases[]} 或 null
     */
    function getTransitionPhrases(category) {
        if (!category) return null;
        var cat = _transitionPhraseLibrary[category];
        if (!cat) {
            // 尝试模糊匹配
            var lowerCat = category.toLowerCase();
            for (var key in _transitionPhraseLibrary) {
                if (_transitionPhraseLibrary.hasOwnProperty(key)) {
                    if (key.indexOf(lowerCat) !== -1 || lowerCat.indexOf(key) !== -1) {
                        return _transitionPhraseLibrary[key];
                    }
                }
            }
            return null;
        }
        // 返回深拷贝避免外部修改
        return {
            label: cat.label,
            phrases: cat.phrases.slice()
        };
    }

    /**
     * 获取所有连接词类别及其标签
     * @returns {Object} 所有类别映射 {categoryId: {label, count}}
     */
    function getTransitionCategories() {
        var categories = {};
        for (var key in _transitionPhraseLibrary) {
            if (_transitionPhraseLibrary.hasOwnProperty(key)) {
                categories[key] = {
                    label: _transitionPhraseLibrary[key].label,
                    count: _transitionPhraseLibrary[key].phrases.length
                };
            }
        }
        return categories;
    }

    /**
     * 搜索连接词（跨类别搜索）
     * @param {string} keyword - 搜索关键词
     * @returns {Array} 匹配的结果 [{category, phraseObj}]
     */
    function searchTransitionPhrases(keyword) {
        if (!keyword) return [];
        keyword = keyword.toLowerCase();
        var results = [];

        for (var catKey in _transitionPhraseLibrary) {
            if (!_transitionPhraseLibrary.hasOwnProperty(catKey)) continue;
            var catData = _transitionPhraseLibrary[catKey];
            for (var i = 0; i < catData.phrases.length; i++) {
                var p = catData.phrases[i];
                if (p.phrase.toLowerCase().indexOf(keyword) !== -1 ||
                    (p.chinese && p.chinese.indexOf(keyword) !== -1)) {
                    results.push({
                        category: catKey,
                        categoryLabel: catData.label,
                        phrase: p.phrase,
                        chinese: p.chinese,
                        level: p.level
                    });
                }
            }
        }
        return results;
    }

    /* ======================== 句首引导语方法 ======================== */

    /**
     * 获取指定模板和段落的句首引导语建议
     * 根据模板类型的段落位置提供合适的句子开头
     * @param {string} templateId - 模板ID
     * @param {number} paragraphIndex - 段落索引（从0开始）
     * @returns {Array} 句首引导语数组
     */
    function getSentenceStarters(templateId, paragraphIndex) {
        var template = getTemplateById(templateId);
        if (!template) return [];

        var starters = [];

        // 根据不同模板类型和段落位置提供针对性的句首引导语
        switch (template.type) {

            case 'narrative':
                starters = _getNarrativeStarters(paragraphIndex);
                break;

            case 'argumentative':
                starters = _getArgumentativeStarters(paragraphIndex);
                break;

            case 'letter':
                starters = _getLetterStarters(paragraphIndex);
                break;

            case 'chart':
                starters = _getChartStarters(paragraphIndex);
                break;

            case 'email':
                starters = _getEmailStarters(paragraphIndex);
                break;

            case 'speech':
                starters = _getSpeechStarters(paragraphIndex);
                break;

            case 'diary':
                starters = _getDiaryStarters(paragraphIndex);
                break;

            default:
                starters = _getDefaultStarters(paragraphIndex);
        }

        return starters;
    }

    /**
     * 记叙文句首引导语
     * @private
     */
    function _getNarrativeStarters(index) {
        var map = {
            0: [
                'It all began when...',
                'I will never forget the day...',
                'The story starts with...',
                'Looking back, I remember...',
                'That particular day changed everything because...',
                'It was one of those moments when...'
            ],
            1: [
                'As the morning progressed...',
                'Soon after, I found myself...',
                'What happened next was unexpected.',
                'The situation began to unfold when...',
                'At that very moment, I realized...',
                'Little did I know that...'
            ],
            2: [
                'Suddenly, everything changed.',
                'Then came the turning point.',
                'Just when I thought...',
                'In that instant, I felt...',
                'The climax arrived when...',
                'Nothing could have prepared me for...'
            ],
            3: [
                'In the end, I learned that...',
                'Looking back on this experience...',
                'This experience has taught me...',
                'Now I understand why...',
                'As I reflect on what happened...',
                'The lesson I took away from this is...'
            ]
        };
        return map[index] || _getDefaultStarters(index);
    }

    /**
     * 议论文句首引导语
     * @private
     */
    function _getArgumentativeStarters(index) {
        var map = {
            0: [
                'In recent years, the issue of... has attracted widespread attention.',
                'There has been much debate about whether...',
                'It is widely acknowledged that...',
                'The question of... has become increasingly important.',
                'Few issues are as controversial as...',
                'Nowadays, ... is a topic of heated discussion.'
            ],
            1: [
                'First and foremost, it should be noted that...',
                'The primary reason for this is...',
                'To begin with, one compelling argument is...',
                'One of the main factors contributing to this is...',
                'Firstly, there is strong evidence suggesting that...',
                'The most significant point is that...'
            ],
            2: [
                'Furthermore, another important aspect to consider is...',
                'In addition to the above, it is worth mentioning that...',
                'Secondly, research has shown that...',
                'Another factor that cannot be ignored is...',
                'Moreover, statistics indicate that...',
                'Beyond this, there is also the consideration of...'
            ],
            3: [
                'Admittedly, some people might argue that...',
                'While it is true that..., this does not change the fact that...',
                'Opponents of this view may suggest that...',
                'Although there are counterarguments, they fail to account for...',
                'Some may contend that..., however...',
                'It could be argued that..., but upon closer examination...'
            ],
            4: [
                'In conclusion, having considered all the evidence, it is clear that...',
                'To sum up, the arguments presented strongly support the view that...',
                'Based on the analysis above, we can conclude that...',
                'Taking everything into account, it is evident that...',
                'Ultimately, the weight of evidence favors...',
                'All things considered, I believe that...'
            ]
        };
        return map[index] || _getDefaultStarters(index);
    }

    /**
     * 书信句首引导语
     * @private
     */
    function _getLetterStarters(index) {
        var map = {
            0: [
                'Dear Sir/Madam,',
                'Dear Mr./Ms. [Last Name],',
                'To Whom It May Concern,',
                'Dear Hiring Manager,',
                'Dear [Name], I hope this letter finds you well.'
            ],
            1: [
                'I am writing to express my interest in...',
                'The purpose of this letter is to...',
                'I would like to bring to your attention...',
                'I am writing to formally request...',
                'This letter serves to inform you about...',
                'I am contacting you regarding...'
            ],
            2: [
                'With respect to my qualifications, I have...',
                'In terms of relevant experience, I...',
                'Additionally, I would like to highlight...',
                'Regarding the specific requirements, I believe...',
                'My background includes extensive experience in...',
                'I believe my skills in... make me a strong candidate.'
            ],
            3: [
                'Thank you for your time and consideration.',
                'I look forward to hearing from you soon.',
                'Please feel free to contact me if you need any further information.',
                'I appreciate your attention to this matter.',
                'I eagerly await your response.',
                'Should you have any questions, please do not hesitate to reach out.'
            ]
        };
        return map[index] || _getDefaultStarters(index);
    }

    /**
     * 图表描述句首引导语
     * @private
     */
    function _getChartStarters(index) {
        var map = {
            0: [
                'The chart/graph/table illustrates...',
                'According to the data presented in the chart...',
                'The figure gives information about...',
                'This bar chart compares...',
                'The pie chart shows the proportion of...',
                'The line graph depicts the changes in...'
            ],
            1: [
                'Overall, it is clear that...',
                'As can be seen from the chart, the general trend is...',
                'At first glance, the most noticeable feature is...',
                'The data reveals several interesting patterns.',
                'A glance at the figures shows that...',
                'It is evident from the chart that...'
            ],
            2: [
                'Specifically, the figure for... stands out as...',
                'Notably, ... accounted for the largest/smallest share.',
                'An interesting observation is that...',
                'In particular, there was a significant change in...',
                'The most striking difference can be seen in...',
                'It is worth noting that...'
            ],
            3: [
                'These trends can be attributed to...',
                'The reasons behind these changes may include...',
                'Overall, the data suggests that...',
                'In conclusion, the chart demonstrates...',
                'Based on the analysis above, it can be concluded that...',
                'The implications of these findings are significant because...'
            ]
        };
        return map[index] || _getDefaultStarters(index);
    }

    /**
     * 邮件句首引导语
     * @private
     */
    function _getEmailStarters(index) {
        var map = {
            0: [
                'Hi [Name],',
                'Dear [Name],',
                'Hello [Name], hope you are doing well.',
                'Good morning/afternoon [Name],'
            ],
            1: [
                'I hope this email finds you well.',
                'I am writing to follow up on our conversation about...',
                'Thank you for your prompt response regarding...',
                'I wanted to reach out to discuss...',
                'I am pleased to inform you that...',
                'This email is to confirm...'
            ],
            2: [
                'Regarding the matter at hand, I would like to point out that...',
                'In reference to your inquiry, please find the details below.',
                'To address your concerns, I have prepared the following information.',
                'Moving forward, I propose that we...',
                'Attached please find the documents related to...',
                'I would like to draw your attention to the following points:'
            ],
            3: [
                'Please let me know if you have any questions.',
                'I look forward to your feedback on this matter.',
                'Kindly confirm receipt of this email at your earliest convenience.',
                'Thank you for your continued support and cooperation.',
                'Do not hesitate to contact me if further clarification is needed.',
                'Best regards,'
            ]
        };
        return map[index] || _getDefaultStarters(index);
    }

    /**
     * 演讲稿句首引导语
     * @private
     */
    function _getSpeechStarters(index) {
        var map = {
            0: [
                'Have you ever wondered...?',
                'Imagine, if you will, a world where...',
                'Let me start by asking you a simple question:',
                'Picture this scenario:',
                'What if I told you that...?',
                'Stand up if you have ever felt...'
            ],
            1: [
                'Today, I want to talk to you about...',
                'The purpose of my speech today is to convince you that...',
                'My message to you today is simple yet powerful:',
                'I stand before you today to address an issue that affects us all.',
                'The topic I have chosen is one that is close to my heart.',
                'Here is what I want you to take away from today:'
            ],
            2: [
                'Consider this: ...',
                'Let me give you a concrete example.',
                'Research conducted by... clearly shows that...',
                'The numbers tell a compelling story.',
                'Think about the last time you...',
                'Here is a statistic that might surprise you:'
            ],
            3: [
                'Now, some of you might be thinking...',
                'You may ask, "But what about...?"',
                'I know what some skeptics would say:',
                'A fair question to raise is...',
                'Let me address the elephant in the room.',
                'I understand the concern that...'
            ],
            4: [
                'So, I ask each of you to...',
                'Together, we have the power to...',
                'The choice is yours: you can either...',
                'Let us not wait another day to...',
                'I challenge you to take one small step today.',
                'Remember: every great change begins with a single action.'
            ]
        };
        return map[index] || _getDefaultStarters(index);
    }

    /**
     * 日记句首引导语
     * @private
     */
    function _getDiaryStarters(index) {
        var map = {
            0: [
                'Dear Diary,',
                'Today is [day], [date].',
                'The weather today was [description].',
                'Here I am again, writing at the end of another day.'
            ],
            1: [
                'Today was one of those days when...',
                'The highlight of my day was definitely...',
                'Something interesting happened today.',
                'I woke up this morning feeling...',
                'My day started with...',
                'If I had to describe today in one word, it would be...'
            ],
            2: [
                'Reflecting on today, I feel...',
                'What struck me most about today was...',
                'I couldn\'t help but think about...',
                'Today made me realize that...',
                'There\'s a part of me that feels...',
                'Looking back, I wish I had...'
            ],
            3: [
                'Tomorrow, I plan to...',
                'I\'m hoping that tomorrow will bring...',
                'My goal for tomorrow is...',
                'I wonder what tomorrow has in store.',
                'As I close this entry, I\'m looking forward to...',
                'Here\'s to a better tomorrow!'
            ]
        };
        return map[index] || _getDefaultStarters(index);
    }

    /**
     * 默认通用句首引导语（当没有特定类型匹配时使用）
     * @private
     */
    function _getDefaultStarters(index) {
        var defaults = [
            ['To begin with,', 'First of all,', 'Let me start by saying that,', 'The purpose of this writing is to...'],
            ['Furthermore,', 'In addition,', 'Another important point is that,', 'It is also worth noting that...'],
            ['On the other hand,', 'However,', 'Despite this,', 'Having said that,'],
            ['In conclusion,', 'To sum up,', 'All in all,', 'Finally,']
        ];
        return defaults[index] || ['Moreover,', 'Additionally,', 'Besides,'];
    }

    /* ======================== 自定义模板管理 ======================== */

    /**
     * 创建新的自定义模板
     * @param {Object} templateData - 模板数据
     * @param {string} templateData.title - 模板标题
     * @param {string} templateData.type - 模板类型
     * @param {string} templateData.description - 描述
     * @param {Array} templateData.structure - 段落结构
     * @param {Array} templateData.usefulPhrases - 常用表达
     * @returns {Object} 新创建的自定义模板对象
     */
    function createCustomTemplate(templateData) {
        if (!templateData || !templateData.title) {
            console.error('WritingTemplates: 自定义模板必须包含标题');
            return null;
        }

        // 检查自定义模板数量限制
        if (_customTemplates.length >= _config.maxCustomTemplates) {
            console.warn('WritingTemplates: 已达到自定义模板数量上限 (' + _config.maxCustomTemplates + ')');
            _emitEvent('templateLimitReached', { maxCount: _config.maxCustomTemplates });
            return null;
        }

        var customTpl = {
            id: _generateId(),
            type: templateData.type || 'custom',
            typeName: templateData.typeName || '自定义',
            title: templateData.title,
            description: templateData.description || '',
            difficulty: templateData.difficulty || 'medium',
            structure: templateData.structure || [],
            usefulPhrases: templateData.usefulPhrases || [],
            transitionWords: templateData.transitionWords || [],
            sampleOpening: templateData.sampleOpening || '',
            sampleClosing: templateData.sampleClosing || '',
            isCustom: true,
            createdAt: _getTimestamp(),
            updatedAt: _getTimestamp()
        };

        _customTemplates.push(customTpl);

        // 持久化保存
        _storage('custom_templates', _customTemplates);

        _emitEvent('templateCreated', customTpl);
        return customTpl;
    }

    /**
     * 更新已有的自定义模板
     * @param {string} templateId - 模板ID
     * @param {Object} updateData - 要更新的字段
     * @returns {Object|null} 更新后的模板对象
     */
    function updateCustomTemplate(templateId, updateData) {
        if (!templateId || !updateData) return null;

        var template = null;
        for (var i = 0; i < _customTemplates.length; i++) {
            if (_customTemplates[i].id === templateId) {
                template = _customTemplates[i];
                break;
            }
        }

        if (!template) {
            console.warn('WritingTemplates: 未找到指定的自定义模板');
            return null;
        }

        // 合并更新数据
        for (var key in updateData) {
            if (updateData.hasOwnProperty(key) && key !== 'id' && key !== 'isCustom') {
                template[key] = updateData[key];
            }
        }
        template.updatedAt = _getTimestamp();

        // 持久化
        _storage('custom_templates', _customTemplates);

        _emitEvent('templateUpdated', template);
        return template;
    }

    /**
     * 删除自定义模板
     * @param {string} templateId - 模板ID
     * @returns {boolean} 是否删除成功
     */
    function deleteCustomTemplate(templateId) {
        for (var i = 0; i < _customTemplates.length; i++) {
            if (_customTemplates[i].id === templateId) {
                var removed = _customTemplates.splice(i, 1)[0];
                _storage('custom_templates', _customTemplates);
                _emitEvent('templateDeleted', { id: templateId, template: removed });
                return true;
            }
        }
        return false;
    }

    /**
     * 基于现有模板创建定制版本（克隆并允许修改）
     * @param {string} sourceTemplateId - 源模板ID
     * @param {Object} modifications - 修改内容
     * @returns {Object|null} 新创建的定制模板
     */
    function customizeTemplate(sourceTemplateId, modifications) {
        var source = getTemplateById(sourceTemplateId);
        if (!source) {
            console.warn('WritingTemplates: 未找到源模板');
            return null;
        }

        // 深拷贝源模板
        var clone = JSON.parse(JSON.stringify(source));

        // 移除源模板的ID，标记为自定义
        delete clone.id;
        clone.isCustom = true;
        clone.basedOn = sourceTemplateId;

        // 应用修改
        if (modifications) {
            for (var key in modifications) {
                if (modifications.hasOwnProperty(key)) {
                    clone[key] = modifications[key];
                }
            }
        }

        // 更新标题标记为定制版
        if (!modifications || !modifications.title) {
            clone.title = clone.title + ' (定制版)';
        }

        return createCustomTemplate(clone);
    }

    /* ======================== 导出功能 ======================== */

    /**
     * 将模板导出为写作提纲（结构化文本格式）
     * @param {string} templateId - 模板ID
     * @returns {string} 格式化的写作提纲文本
     */
    function exportAsOutline(templateId) {
        var template = getTemplateById(templateId);
        if (!template) return '';

        var outline = '';
        outline += '=' .repeat(50) + '\n';
        outline += '  写作提纲: ' + template.title + '\n';
        outline += '  类型: ' + template.typeName + ' | 难度: ' + template.difficulty + '\n';
        outline += '=' .repeat(50) + '\n\n';

        // 输出段落结构
        if (template.structure && template.structure.length > 0) {
            outline += '[段落结构]\n';
            outline += '-'.repeat(40) + '\n';
            for (var i = 0; i < template.structure.length; i++) {
                var para = template.structure[i];
                outline += '\n【第 ' + (para.index + 1) + ' 段】' + para.label;
                if (para.wordRange) {
                    outline += ' (' + para.wordRange + ')';
                }
                outline += '\n';
                outline += '  引导: ' + para.guidance + '\n';
            }
            outline += '\n';
        }

        // 输出常用表达
        if (template.usefulPhrases && template.usefulPhrases.length > 0) {
            outline += '[常用表达]\n';
            outline += '-'.repeat(40) + '\n';
            for (var p = 0; p < template.usefulPhrases.length; p++) {
                outline += '  * ' + template.usefulPhrases[p] + '\n';
            }
            outline += '\n';
        }

        // 输出过渡词
        if (template.transitionWords && template.transitionWords.length > 0) {
            outline += '[推荐过渡词]\n';
            outline += '-'.repeat(40) + '\n';
            outline += '  ' + template.transitionWords.join(' -> ') + '\n\n';
        }

        // 输出开头范例
        if (template.sampleOpening) {
            outline += '[开头范例]\n';
            outline += '-'.repeat(40) + '\n';
            outline += template.sampleOpening + '\n\n';
        }

        // 输出结尾范例
        if (template.sampleClosing) {
            outline += '[结尾范例]\n';
            outline += '-'.repeat(40) + '\n';
            outline += template.sampleClosing + '\n';
        }

        outline += '=' .repeat(50) + '\n';
        outline += '  提纲生成时间: ' + _getTimestamp() + '\n';
        outline += '=' .repeat(50) + '\n';

        return outline;
    }

    /**
     * 将模板导出为JSON对象（供程序化处理）
     * @param {string} templateId - 模板ID
     * @returns {Object} 结构化的模板数据对象
     */
    function exportAsJson(templateId) {
        var template = getTemplateById(templateId);
        if (!template) return null;

        return {
            exportedAt: _getTimestamp(),
            template: template,
            sentenceStarters: getSentenceStartersForAllParagraphs(templateId)
        };
    }

    /**
     * 获取模板所有段落的句首引导语汇总
     * @param {string} templateId - 模板ID
     * @returns {Array} 每个段落的引导语 [{paragraphIndex, label, starters}]
     * @private
     */
    function getSentenceStartersForAllParagraphs(templateId) {
        var template = getTemplateById(templateId);
        if (!template || !template.structure) return [];

        var allStarters = [];
        for (var i = 0; i < template.structure.length; i++) {
            allStarters.push({
                paragraphIndex: template.structure[i].index,
                paragraphLabel: template.structure[i].label,
                starters: getSentenceStarters(templateId, i)
            });
        }
        return allStarters;
    }

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 渲染模板选择面板到容器元素
     * @param {HTMLElement|string} container - 容器元素或CSS选择器
     * @param {Object} [options] - 渲染选项
     * @param {Function} [options.onSelect] - 选择模板时的回调
     */
    function renderTemplatePanel(container, options) {
        options = options || {};
        container = typeof container === 'string' ? document.querySelector(container) : container;
        if (!container) return;

        var templates = filterTemplates(options.filters);
        var types = getTemplateTypes();

        var html = '<div class="wt-template-panel">';
        html += '<div class="wt-panel-header"><h3>写作模板</h3>';
        html += '<span class="wt-template-count">共 ' + templates.length + ' 个模板</span></div>';

        // 类型筛选栏
        html += '<div class="wt-type-filters">';
        html += '<button class="wt-filter-btn active" data-type="">全部</button>';
        for (var t = 0; t < types.length; t++) {
            html += '<button class="wt-filter-btn" data-type="' + types[t].type + '">' +
                    types[t].typeName + '(' + types[t].count + ')</button>';
        }
        html += '</div>';

        // 模板卡片列表
        html += '<div class="wt-template-grid">';
        for (var i = 0; i < templates.length; i++) {
            var tpl = templates[i];
            var diffClass = 'wt-diff-' + (tpl.difficulty || 'medium');
            var customTag = tpl.isCustom ? '<span class="wt-custom-tag">自定义</span>' : '';

            html += '<div class="wt-template-card" data-id="' + tpl.id + '" data-type="' + tpl.type + '">';
            html += '<div class="wt-card-header">';
            html += '<span class="wt-type-badge wt-type-' + tpl.type + '">' + tpl.typeName + '</span>';
            html += customTag;
            html += '<span class="wt-difficulty ' + diffClass + '">' + _getDifficultyLabel(tpl.difficulty) + '</span>';
            html += '</div>';
            html += '<h4 class="wt-template-title">' + _escapeHtml(tpl.title) + '</h4>';
            html += '<p class="wt-template-desc">' + _escapeHtml(tpl.description) + '</p>';

            // 显示段落结构概览
            if (tpl.structure && tpl.structure.length > 0) {
                html += '<div class="wt-structure-preview">';
                html += '<span class="wt-structure-label">结构:</span>';
                for (var s = 0; s < tpl.structure.length; s++) {
                    html += '<span class="wt-structure-item">' + (s + 1) + '.' + tpl.structure[s].label + '</span>';
                }
                html += '</div>';
            }

            html += '<button class="wt-use-btn" data-tpl-id="' + tpl.id + '">使用此模板</button>';
            html += '</div>';
        }

        if (templates.length === 0) {
            html += '<div class="wt-empty-state"><p>未找到匹配的模板</p><p>尝试调整筛选条件</p></div>';
        }

        html += '</div>';  // end grid
        html += '</div>';  // end panel

        container.innerHTML = html;

        // 绑定筛选按钮事件
        var filterBtns = container.querySelectorAll('.wt-filter-btn');
        for (var fb = 0; fb < filterBtns.length; fb++) {
            (function(btn) {
                btn.addEventListener('click', function() {
                    for (var x = 0; x < filterBtns.length; x++) {
                        filterBtns[x].classList.remove('active');
                    }
                    this.classList.add('active');

                    var fType = this.getAttribute('data-type');
                    var cards = container.querySelectorAll('.wt-template-card');
                    for (var c = 0; c < cards.length; c++) {
                        if (!fType || cards[c].getAttribute('data-type') === fType) {
                            cards[c].style.display = '';
                        } else {
                            cards[c].style.display = 'none';
                        }
                    }
                });
            })(filterBtns[fb]);
        }

        // 绑定使用按钮事件
        var useBtns = container.querySelectorAll('.wt-use-btn');
        for (var ub = 0; ub < useBtns.length; ub++) {
            (function(btn) {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    var tplId = this.getAttribute('data-tpl-id');
                    if (typeof options.onSelect === 'function') {
                        options.onSelect(tplId, getTemplateById(tplId));
                    }
                    _emitEvent('templateSelected', { templateId: tplId });
                });
            })(useBtns[ub]);
        }
    }

    /**
     * 渲染连接词参考面板
     * @param {HTMLElement|string} container - 容器元素或CSS选择器
     * @param {Object} [options] - 渲染选项
     */
    function renderTransitionPanel(container, options) {
        options = options || {};
        container = typeof container === 'string' ? document.querySelector(container) : container;
        if (!container) return;

        var categories = getTransitionCategories();
        var defaultCategory = options.defaultCategory || 'addition';

        var html = '<div class="wt-transition-panel">';
        html += '<div class="wt-trans-header"><h3>连接词参考</h3></div>';

        // 分类标签页
        html += '<div class="wt-trans-tabs">';
        for (var catKey in categories) {
            if (categories.hasOwnProperty(catKey)) {
                var isActive = catKey === defaultCategory ? ' active' : '';
                html += '<button class="wt-tab-btn' + isActive + '" data-category="' + catKey + '">' +
                        categories[catKey].label + '</button>';
            }
        }
        html += '</div>';

        // 内容区域
        html += '<div class="wt-trans-content">';
        for (var ck in categories) {
            if (!categories.hasOwnProperty(ck)) continue;
            var displayStyle = ck === defaultCategory ? '' : ' style="display:none;"';
            var catData = _transitionPhraseLibrary[ck];

            html += '<div class="wt-trans-category" data-category="' + ck + '"' + displayStyle + '>';
            html += '<h4>' + catData.label + '</h4>';
            html += '<div class="wt-phrase-list">';

            for (var pi = 0; pi < catData.phrases.length; pi++) {
                var ph = catData.phrases[pi];
                var levelCls = 'wt-level-' + ph.level;
                html += '<div class="wt-phrase-item ' + levelCls + '" data-phrase="' + _escapeHtml(ph.phrase) + '">';
                html += '<span class="wt-phrase-text">' + ph.phrase + '</span>';
                html += '<span class="wt-phrase-chinese">' + ph.chinese + '</span>';
                html += '<span class="wt-phrase-level">' + _getLevelLabel(ph.level) + '</span>';
                html += '</div>';
            }

            html += '</div></div>';  // end category
        }
        html += '</div>';  // end content
        html += '</div>';  // end panel

        container.innerHTML = html;

        // 绑定标签切换事件
        var tabBtns = container.querySelectorAll('.wt-tab-btn');
        for (var tb = 0; tb < tabBtns.length; tb++) {
            (function(btn) {
                btn.addEventListener('click', function() {
                    // 切换标签激活状态
                    for (var t = 0; t < tabBtns.length; t++) tabBtns[t].classList.remove('active');
                    this.classList.add('active');

                    // 切换内容显示
                    var targetCat = this.getAttribute('data-category');
                    var panels = container.querySelectorAll('.wt-trans-category');
                    for (var p = 0; p < panels.length; p++) {
                        if (panels[p].getAttribute('data-category') === targetCat) {
                            panels[p].style.display = '';
                        } else {
                            panels[p].style.display = 'none';
                        }
                    }
                });
            })(tabBtns[tb]);
        }

        // 绑定短语点击事件（复制功能）
        var phraseItems = container.querySelectorAll('.wt-phrase-item');
        for (var itemIdx = 0; itemIdx < phraseItems.length; itemIdx++) {
            (function(item) {
                item.addEventListener('click', function() {
                    var phraseText = this.getAttribute('data-phrase');
                    _emitEvent('phraseSelected', { phrase: phraseText });

                    if (typeof options.onPhraseSelect === 'function') {
                        options.onPhraseSelect(phraseText);
                    }
                });
            })(phraseItems[itemIdx]);
        }
    }

    /* ======================== 辅助方法 ======================== */

    /**
     * 获取难度标签文字
     * @private
     */
    function _getDifficultyLabel(difficulty) {
        var labels = { easy: '简单', medium: '中等', hard: '困难' };
        return labels[difficulty] || difficulty;
    }

    /**
     * 获取词汇级别标签
     * @private
     */
    function _getLevelLabel(level) {
        var labels = { basic: '基础', intermediate: '中级', advanced: '高级' };
        return labels[level] || level;
    }

    /* ======================== 事件系统 ======================== */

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
     * @param {Function} [handler] - 要移除的处理函数（不传则移除该事件全部监听器）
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
                console.error('WritingTemplates 事件错误 [' + event + ']:', e);
            }
        }
    }

    /* ======================== 初始化与持久化 ======================== */

    /**
     * 从本地存储加载自定义模板数据
     */
    function loadFromStorage() {
        var stored = _storage('custom_templates');
        if (stored && Array.isArray(stored)) {
            _customTemplates = stored;
        }
    }

    /**
     * 初始化模块
     * 加载内置模板数据和本地存储的自定义模板
     */
    function init() {
        _initBuiltinTemplates();
        loadFromStorage();
        _emitEvent('initialized', {
            builtinCount: _builtinTemplates.length,
            customCount: _customTemplates.length
        });
    }

    /**
     * 配置模块选项
     * @param {Object} options - 配置项
     */
    function configure(options) {
        if (!options) return;
        if (options.storagePrefix !== undefined) _config.storagePrefix = options.storagePrefix;
        if (options.maxCustomTemplates !== undefined) _config.maxCustomTemplates = options.maxCustomTemplates;
    }

    /**
     * 销毁模块，释放资源
     */
    function destroy() {
        _customTemplates = [];
        _listeners = {};
    }

    // 自动执行初始化
    init();

    /* ======================== 公开 API ======================== */
    return {
        // 模板查询
        getAllTemplates: getAllTemplates,
        getCustomTemplates: getCustomTemplates,
        getAllMergedTemplates: getAllMergedTemplates,
        getTemplateById: getTemplateById,
        getTemplatesByType: getTemplatesByType,
        getTemplatesByDifficulty: getTemplatesByDifficulty,
        searchTemplates: searchTemplates,
        filterTemplates: filterTemplates,
        getTemplateTypes: getTemplateTypes,

        // 连接词库
        getTransitionPhrases: getTransitionPhrases,
        getTransitionCategories: getTransitionCategories,
        searchTransitionPhrases: searchTransitionPhrases,

        // 句首引导语
        getSentenceStarters: getSentenceStarters,

        // 自定义模板管理
        createCustomTemplate: createCustomTemplate,
        updateCustomTemplate: updateCustomTemplate,
        deleteCustomTemplate: deleteCustomTemplate,
        customizeTemplate: customizeTemplate,

        // 导出功能
        exportAsOutline: exportAsOutline,
        exportAsJson: exportAsJson,

        // DOM渲染
        renderTemplatePanel: renderTemplatePanel,
        renderTransitionPanel: renderTransitionPanel,

        // 事件
        on: on,
        off: off,

        // 配置与生命周期
        configure: configure,
        init: init,
        destroy: destroy,
        loadFromStorage: loadFromStorage
    };
})();
