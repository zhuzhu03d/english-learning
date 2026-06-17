/**
 * AI写作批改模块 (AI Writing Review Module)
 *
 * 功能概述：
 * - 基于规则的模拟AI批改引擎（无需实际API调用）
 * - 语法错误检测（常见ESL学习者错误模式）
 * - 词汇等级分析（基础/中级/高级词汇分类）
 * - 句子结构分析（简单句/并列句/复合句检测）
 * - 连贯性分析（段落过渡、逻辑流）
 * - 综合评分系统（0-100分），含5个维度子评分
 * - 生成详细反馈与具体修改建议
 * - 问题句子颜色标记（按严重程度分级）
 * - 与历史提交对比，展示进步趋势
 * - 根据作文类型提供针对性写作建议
 * - 导出结构化批改报告
 * - 与 WritingCore 模块集成
 *
 * 依赖：无外部依赖，纯原生 JavaScript 实现
 * 兼容性：ES5，支持 IE9+ 及现代浏览器
 *
 * @module WritingAI
 * @author English Learning Platform
 * @version 1.0.0
 */
var WritingAI = (function() {
    'use strict';

    /* ======================== 内部状态 ======================== */

    /** 上一次的批改结果（用于对比进步） */
    var _lastReviewResult = null;

    /** 历史批改记录（用于趋势分析） */
    var _reviewHistory = [];

    /** 事件监听器注册表 */
    var _listeners = {};

    /** 配置项 */
    var _config = {
        storagePrefix: 'writing_ai_',
        maxReviewHistory: 20,
        severityColors: {
            error: '#dc3545',      // 红色 - 严重错误
            warning: '#ffc107',     // 黄色 - 警告
            info: '#17a2b8',        // 蓝色 - 提示信息
            success: '#28a745'      // 绿色 - 做得好的地方
        },
        scoreWeights: {
            grammar: 25,           // 语法权重
            vocabulary: 20,         // 词汇权重
            coherence: 20,          // 连贯性权重
            content: 20,            // 内容权重
            structure: 15           // 结构权重
        }
    };

    /* ======================== 语法错误检测规则库 ======================== */

    /**
     * 常见ESL学习者语法错误模式库
     * 每条规则包含：模式正则、错误类型、严重程度、修正建议说明
     * @type {Array}
     */
    var _grammarRules = [
        // ---- 主谓一致错误 ----
        {
            id: 'gr_001',
            pattern: /\b(he|she|it)\s+(have|has)(?!n\b)/gi,
            type: 'subject_verb_agreement',
            severity: 'error',
            description: '主谓不一致：第三人称单数应使用 "has" 而非 "have"',
            suggestion: '将 "have" 改为 "has"',
            example: 'He have -> He has'
        },
        {
            id: 'gr_002',
            pattern: /\b(they|we|you|I)\s+has\b/gi,
            type: 'subject_verb_agreement',
            severity: 'error',
            description: '主谓不一致：复数主语或I/you应使用 "have" 而非 "has"',
            suggestion: '将 "has" 改为 "have"',
            example: 'They has -> They have'
        },
        {
            id: 'gr_003',
            pattern: /\b(he|she|it)\s+(don't|do not)\b/gi,
            type: 'subject_verb_agreement',
            severity: 'error',
            description: '主谓不一致：第三人称单数否定形式应为 "doesn\'t"',
            suggestion: '将 "don\'t/do not" 改为 "doesn\'t/does not"',
            example: 'He don\'t -> He doesn\'t'
        },

        // ---- 时态相关错误 ----
        {
            id: 'gr_004',
            pattern: /\byesterday\s+\w+ed?\s+(will|shall|going to)\b/gi,
            type: 'tense_error',
            severity: 'error',
            description: '时态冲突："yesterday" 表示过去时间，不应使用将来时态',
            suggestion: '使用过去时态代替将来时态',
            example: 'Yesterday I will go -> Yesterday I went'
        },
        {
            id: 'gr_005',
            pattern: /\b(I|We|They)\s+(goes|goes)\b/gi,
            type: 'tense_error',
            severity: 'error',
            description: '动词形式错误：第一/二人称复数不应使用第三人称单数形式',
            suggestion: '使用动词原形 "go"',
            example: 'I goes -> I go'
        },

        // ---- 冠词错误 ----
        {
            id: 'gr_006',
            pattern: /\b(a|an)\s+[aeiouAEIOU][a-z]*\s+(is|was|are|were)\b/g,
            type: 'article_error',
            severity: 'warning',
            description: '冠词使用建议：元音开头的单词前通常用 "an" 而非 "a"',
            suggestion: '检查是否需要将 "a" 改为 "an"',
            example: 'a apple -> an apple'
        },
        {
            id: 'gr_007',
            pattern: /\ban\s+[^aeiouAEIOU\s][a-z]*\b/g,
            type: 'article_error',
            severity: 'warning',
            description: '冠词使用建议：辅音开头的单词前通常用 "a" 而非 "an"',
            suggestion: '检查是否需要将 "an" 改为 "a"',
            example: 'an book -> a book'
        },
        {
            id: 'gr_008',
            pattern: /\b(school|home|work|class|bed|hospital|prison|college|university)\b(?!\s+(building|room|area))/gi,
            type: 'article_usage',
            severity: 'info',
            description: '冠词用法提示：这些地点名词前通常不加冠词',
            suggestion: '确认是否需要去掉前面的冠词',
            example: 'go to the school -> go to school (如果指去上学)'
        },

        // ---- 常见拼写/用词错误 ----
        {
            id: 'gr_009',
            pattern: /\btheir\s+is\b|\bthere\s+are\s+many\s+peoples\b/gi,
            type: 'word_choice',
            severity: 'error',
            description: '词汇混淆："their" 和 "there" 用法不同；"people" 通常不可数',
            suggestion: '"there is/are" 用于存在句；"people" 本身已是复数概念',
            example: 'Their is -> There is / many peoples -> many people'
        },
        {
            id: 'gr_010',
            pattern: /\b(your|you're)\s+(welcome|right|wrong|fault|turn|opinion)\b/gi,
            type: 'word_choice',
            severity: 'warning',
            description: '易混词提示：确认此处应该用 "your"（你的）还是 "you\'re"（你是）',
            suggestion: '"your" + 名词 / "you\'re" = "you are"',
            example: 'Your welcome -> You\'re welcome'
        },
        {
            id: 'gr_011',
            pattern: /\bits\s+a\s+(good|great|nice|bad|interesting)\s+(to|for)\b/gi,
            type: 'expression',
            severity: 'info',
            description: '表达建议："It\'s good to..." 是常见表达，但可以尝试更多样化的表达方式',
            suggestion: '考虑使用更具体的表达，如 "It is beneficial/advisable to..."',
            example: 'It\'s good to -> It is beneficial to'
        },

        // ---- 句式结构问题 ----
        {
            id: 'gr_012',
            pattern: /\b(because|so)\s*,\s*\w/gi,
            type: 'sentence_structure',
            severity: 'error',
            description: '连词误用：英语中 "because" 和 "so" 不能同时出现在同一句中',
            suggestion: '只用其中一个：要么用 "because..." 要么用 "..., so ..."',
            example: 'Because it rained, so I stayed home. -> Because it rained, I stayed home.'
        },
        {
            id: 'gr_013',
            pattern: /\balthough\s+.+,\s+but\b/gi,
            type: 'sentence_structure',
            severity: 'error',
            description: '连词重复：英语中 "although" 和 "but" 不能同时使用',
            suggestion: '只用 "although..." 或 "..., but..." 其中之一',
            example: 'Although he tried hard, but he failed. -> Although he tried hard, he failed.'
        },
        {
            id: 'gr_014',
            pattern: /\bvery\s+(very|really|extremely|incredibly)\b/gi,
            type: 'word_choice',
            severity: 'warning',
            description: '副词堆叠：避免连续使用多个程度副词',
            suggestion: '选择一个最恰当的程度副词即可',
            example: 'very very good -> extremely good / very good'
        },

        // ---- 大小写和标点 ----
        {
            id: 'gr_015',
            pattern: /\bi\b(?!\s*(?:['\u2019]m|['\u2019]ve|['\u2019]ll|['\u2019]d|am|was))/g,
            type: 'capitalization',
            severity: 'warning',
            description: '大小写：代词 "I" 应始终大写',
            suggestion: '将小写的 "i" 改为大写的 "I"',
            example: 'i think -> I think'
        },
        {
            id: 'gr_016',
            pattern: /\s+,|,\s{2,}/g,
            type: 'punctuation',
            severity: 'warning',
            description: '标点格式：逗号前不应有空格，逗号后应只有一个空格',
            suggestion: '调整空格位置',
            example: 'hello , world -> hello, world'
        },
        {
            id: 'gr_017',
            pattern: /[.!?]\s*[a-z]/g,
            type: 'capitalization',
            severity: 'warning',
            description: '大小写：句号/问号/感叹号后的首字母应大写',
            suggestion: '检查句首字母大写',
            example: 'hello. world -> Hello. World'
        },

        // ---- 介词搭配问题 ----
        {
            id: 'gr_018',
            pattern: /\b(depend|rely)\s+in\b/gi,
            type: 'preposition',
            severity: 'error',
            description: '介词搭配错误："depend/rely" 后应接 "on" 而非 "in"',
            suggestion: '将 "depend in" 改为 "depend on"',
            example: 'depend in -> depend on'
        },
        {
            id: 'gr_019',
            pattern: /\b(interested|interested)\s+(about|for)\b/gi,
            type: 'preposition',
            severity: 'error',
            description: '介词搭配错误："interested" 后应接 "in" 而非 "about/for"',
            suggestion: '将 "interested about/for" 改为 "interested in"',
            example: 'interested about -> interested in'
        },
        {
            id: 'gr_020',
            pattern: /\b(good\s+in|good\s+at)\b/gi,
            type: 'preposition',
            severity: 'warning',
            description: '介词搭配提示："be good at" 是标准搭配，"be good in" 较少见',
            suggestion: '优先使用 "be good at [doing something]"',
            example: 'good in English -> good at English'
        },

        // ---- 中式英语表达 ----
        {
            id: 'gr_021',
            pattern: /\b(very|really)\s+(like|love|enjoy|hate)\b/gi,
            type: 'chinese_english',
            severity: 'info',
            description: '中式英语倾向：中文常说"很喜欢"，但英文中可尝试更丰富的表达',
            suggestion: '尝试 "really enjoy", "am fond of", "am passionate about" 等',
            example: 'very like -> really like / enjoy / am fond of'
        },
        {
            id: 'gr_022',
            pattern: /\b(open\s+the\s+light|close\s+the\s+light)\b/gi,
            type: 'chinese_english',
            severity: 'warning',
            description: '中式英语："开灯"是 "turn on the light"，不是 "open the light"',
            suggestion: '使用 "turn on/off the light"',
            example: 'open the light -> turn on the light'
        },
        {
            id: 'gr_023',
            pattern: /\b(noisy\s+in\s+here|quiet\s+in\s+here)\b/gi,
            type: 'chinese_english',
            severity: 'info',
            description: '中式英语："这里很吵/安静" 不需要 "in here"，直接说 "it is noisy/quiet here"',
            suggestion: '简化为 "It is noisy/quiet here."',
            example: 'noisy in here -> It is noisy here'
        }
    ];

    /* ======================== 词汇等级分类库 ======================== */

    /**
     * 词汇等级分类字典
     * 用于分析文章中使用的词汇复杂度
     * @type {Object}
     */
    var _vocabularyLevels = {

        /** 基础词汇（初级/初中水平） */
        basic: [
            'the','be','to','of','and','a','in','that','have','I','it','for','not','on','with',
            'he','as','you','do','at','this','but','his','by','from','they','we','say','her','she',
            'or','an','will','my','one','all','would','there','their','what','so','up','out','if',
            'about','who','get','which','go','me','when','make','can','like','time','no','just',
            'him','know','take','people','into','year','your','good','some','could','them','see',
            'other','than','then','now','look','only','come','its','over','think','also','back',
            'after','use','two','how','our','work','first','well','way','even','new','want',
            'because','any','these','give','day','most','us','is','are','was','were','been',
            'being','has','had','does','did','should','must','may','need',
            'student','school','teacher','book','friend','family','home','food','water','money',
            'happy','sad','big','small','good','bad','hot','cold','new','old','long','short',
            'morning','night','today','tomorrow','yesterday','always','never','often','sometimes',
            'think','know','want','need','love','hate','like','hope','believe','feel','understand',
            'walk','run','eat','sleep','read','write','speak','listen','learn','study','teach',
            'house','car','bus','train','phone','computer','room','door','window','table','chair',
            'city','country','world','life','time','thing','man','woman','child','boy','girl',
            'hand','eye','head','face','body','heart','mind','name','place','problem','question',
            'answer','idea','story','game','music','movie','picture','color','number','letter',
            'important','different','same','first','last','next','right','wrong','true','false',
            'easy','hard','fast','slow','high','low','strong','weak','young','old','rich','poor',
            'beautiful','ugly','clean','dirty','safe','dangerous','sure','clear','simple'
        ],

        /** 中级词汇（高中/大学四级水平） */
        intermediate: [
            'however','although','though','because','since','while','whether','if','unless','until',
            'furthermore','moreover','additionally','besides','likewise','similarly','equally',
            'therefore','thus','hence','consequently','accordingly','as a result',
            'in contrast','conversely','despite','in spite of','regardless','nevertheless',
            'first','second','third','finally','next','then','afterwards','subsequently',
            'in conclusion','to sum up','overall','above all','in general',
            'for example','for instance','such as','namely','specifically','including',
            'advantage','disadvantage','benefit','drawback','impact','effect','influence',
            'factor','aspect','element','component','feature','characteristic','attribute',
            'phenomenon','tendency','trend','pattern','situation','circumstance','condition',
            'approach','method','strategy','technique','solution','measure','action','step',
            'perspective','standpoint','attitude','belief','value','principle','standard',
            'responsibility','role','function','purpose','goal','objective','aim','target',
            'achievement','accomplishment','contribution','effort','attempt','challenge',
            'opportunity','possibility','potential','requirement','demand','necessity',
            'increase','decrease','rise','fall','grow','decline','improve','reduce','enhance',
            'promote','encourage','support','maintain','preserve','protect','establish',
            'create','develop','produce','provide','offer','supply','deliver','introduce',
            'environment','nature','animal','plant','energy','pollution','climate',
            'development','change','improvement','growth','progress','success','future','history',
            'language','english','word','sentence','paragraph','essay','article','paper',
            'writing','reading','speaking','listening','vocabulary','grammar','pronunciation',
            'education','knowledge','university','college','information','technology','internet',
            'social','political','economic','environmental','international','national','local',
            'global','modern','traditional','popular','common','main','major','minor',
            'primary','secondary','positive','negative','effective','successful','significant',
            'essential','obvious','apparent','certain','likely','available','necessary',
            'possible','impossible','able','unable','public','private','personal',
            'interesting','exciting','boring','amazing','wonderful','excellent','perfect',
            'serious','careful','helpful','harmful','dangerous','healthy','obviously',
            'certainly','definitely','absolutely','completely','totally','entirely','fully',
            'highly','deeply','widely','increasingly','decreasingly','especially','particularly',
            'generally','normally','typically','actually','indeed','of course','admittedly'
        ],

        /** 高级词汇（六级/雅思/托福水平） */
        advanced: [
            'ubiquitous','prevalent','predominant','paramount','imperative','indispensable',
            'substantial','considerable','remarkable','extraordinary','exceptional','phenomenal',
            'deteriorate','exacerbate','alleviate','mitigate','ameliorate','eradicate',
            'scrutinize','contemplate','articulate','elucidate','substantiate','corroborate',
            'paradigm','phenomenon','consensus','controversy','dilemma','implication',
            'perspective','methodology','framework','infrastructure','configuration',
            'comprehensive','sophisticated','meticulous','meticulous','nuanced','multifaceted',
            'indispensable','instrumental','pivotal','fundamental','rudimentary','preliminary',
            'contemporary','conventional','innovative','revolutionary','groundbreaking',
            'inevitable','indispensable','indispensable','unprecedented','unparalleled',
            'detrimental','adverse','deleterious','detrimental','catastrophic','devastating',
            'beneficial','advantageous','favorable','constructive','productive','fruitful',
            'ambiguous','equivocal','contentious','debatable','questionable','problematic',
            'legitimate','justified','valid','credible','authentic','genuine','veritable',
            'proficient','competent','adequate','sufficient','optimal','ideal','optimum',
            'simultaneously','concurrently','sequentially','respectively','accordingly',
            'notwithstanding','irrespective','regardless','nevertheless','nonetheless',
            'predominantly','primarily','essentially','fundamentally','inherently',
            'inevitably','undoubtedly','undeniably','unquestionably','indisputably',
            'exceedingly','excessively','excessively','moderately','marginally','negligibly',
            'facilitate','expedite','accelerate','stimulate','catalyze','engender',
            'constitute','comprise','encompass','incorporate','integrate','assimilate',
            'accumulate','aggregate','consolidate','synthesize','formulate','conceptualize',
            'perceive','discern','comprehend','appreciate','acknowledge','recognize',
            'manifest','embody','epitomize','exemplify','illustrate','demonstrate',
            'acquire','attain','accomplish','achieve','accomplish','realize','actualize',
            'endeavor','strive','aspire','pursue','undertake','embark','commence',
            'diminish','curtail','impede','hinder','obstruct','hamper','impede',
            'fluctuate','oscillate','vacillate','diverge','deviate','depart','stray',
            'augment','bolster','reinfortify','fortify','strengthen','solidify',
            'perpetuate','perpetuate','perpetuate','sustain','maintain','uphold','preserve',
            'compensate','counterbalance','offset','neutralize','nullify','invalidate',
            'proliferate','burgeon','flourish','thrive','prosper','boom','surge'
        ]
    };

    /* ======================== 工具函数 ======================== */

    /**
     * 生成唯一ID
     * @returns {string}
     * @private
     */
    function _generateId() {
        return 'wai_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 获取当前时间戳字符串
     * @returns {string}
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
     * @private
     */
    function _padZero(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    /**
     * 本地存储读写封装
     * @private
     */
    function _storage(key, value) {
        var fullKey = _config.storagePrefix + key;
        if (value === undefined) {
            try {
                var data = localStorage.getItem(fullKey);
                return data ? JSON.parse(data) : null;
            } catch (e) {
                return null;
            }
        } else {
            try {
                localStorage.setItem(fullKey, JSON.stringify(value));
            } catch (e) {
                console.warn('WritingAI: 本地存储写入失败', e);
            }
        }
    }

    /**
     * 将文本拆分为句子列表
     * @param {string} text - 待分析的文本
     * @returns {Array} 句子数组
     * @private
     */
    function _splitIntoSentences(text) {
        if (!text || text.trim() === '') return [];

        // 使用正则分割句子（处理 . ! ? 以及引号内的结束符）
        var sentences = text.split(/(?<=[.!?])\s+/);

        var result = [];
        for (var i = 0; i < sentences.length; i++) {
            var s = sentences[i].trim();
            if (s.length > 2) {  // 过滤太短的片段
                result.push({
                    text: s,
                    index: i,
                    originalIndex: i
                });
            }
        }
        return result;
    }

    /**
     * HTML转义防XSS
     * @private
     */
    function _escapeHtml(str) {
        if (!str) return '';
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    /* ======================== 核心分析方法 ======================== */

    /**
     * 执行完整的写作批改分析
     * 这是模块的核心方法，对输入文本进行多维度分析
     *
     * @param {Object|string} input - 写作内容（字符串或包含content字段的对象）
     * @param {Object} [options] - 分析选项
     * @param {string} [options.essayType] - 作文类型（影响评分标准和建议）
     * @param {number} [options.targetWordCount] - 目标字数
     * @returns {Object} 完整的批改结果对象
     */
    function review(input, options) {
        options = options || {};

        // 处理输入参数
        var content = '';
        if (typeof input === 'string') {
            content = input;
        } else if (input && typeof input === 'object' && input.content) {
            content = input.content;
        }

        if (!content || content.trim() === '') {
            console.warn('WritingAI: 没有可供分析的内容');
            return null;
        }

        var essayType = options.essayType || 'general';
        var targetWordCount = options.targetWordCount || 300;

        // 开始多维分析
        var sentences = _splitIntoSentences(content);
        var wordList = content.match(/[a-zA-Z]+/g) || [];

        // 1. 语法错误检测
        var grammarResult = _analyzeGrammar(content, sentences);

        // 2. 词汇等级分析
        var vocabResult = _analyzeVocabulary(wordList);

        // 3. 句子结构分析
        var structureResult = _analyzeSentenceStructure(sentences);

        // 4. 连贯性分析
        var coherenceResult = _analyzeCoherence(sentences, content);

        // 5. 内容质量分析
        var contentResult = _analyzeContent(content, sentences, essayType);

        // 计算各维度分数
        var grammarScore = _calculateGrammarScore(grammarResult);
        var vocabScore = _calculateVocabScore(vocabResult);
        var coherenceScore = _calculateCoherenceScore(coherenceResult);
        var contentScore = _calculateContentScore(contentResult, targetWordCount);
        var structureScore = _calculateStructureScore(structureResult, essayType);

        // 计算加权总分
        var w = _config.scoreWeights;
        var overallScore = Math.round(
            (grammarScore * w.grammar +
             vocabScore * w.vocabulary +
             coherenceScore * w.coherence +
             contentScore * w.content +
             structureScore * w.structure) / 100
        );

        // 确保分数在合理范围内
        overallScore = Math.max(0, Math.min(100, overallScore));

        // 构建完整的结果对象
        var result = {
            reviewId: _generateId(),
            reviewedAt: _getTimestamp(),
            essayType: essayType,

            // 总分与各维度分
            overallScore: overallScore,
            scores: {
                grammar: grammarScore,
                vocabulary: vocabScore,
                coherence: coherenceScore,
                content: contentScore,
                structure: structureScore
            },

            // 各维度详细数据
            grammar: grammarResult,
            vocabulary: vocabResult,
            sentenceStructure: structureResult,
            coherence: coherenceResult,
            content: contentResult,

            // 文本统计
            textStats: {
                totalWords: wordList.length,
                totalSentences: sentences.length,
                totalCharacters: content.replace(/\s/g, '').length,
                avgWordsPerSentence: sentences.length > 0 ?
                    Math.round((wordList.length / sentences.length) * 10) / 10 : 0,
                avgWordLength: wordList.length > 0 ?
                    Math.round(wordList.reduce(function(sum, w) { return sum + w.length; }, 0) /
                              wordList.length * 10) / 10 : 0
            },

            // 问题句子高亮数据
            highlightedSentences: _buildHighlightedSentences(sentences, grammarResult),

            // 综合反馈
            feedback: _generateFeedback(result),
            suggestions: _generateSuggestions(essayType, overallScore, grammarResult, vocabResult),

            // 进步对比
            improvement: _compareWithPrevious(result)
        };

        // 更新内部状态
        _lastReviewResult = result;
        _reviewHistory.unshift({
            reviewId: result.reviewId,
            overallScore: result.overallScore,
            scores: result.scores,
            reviewedAt: result.reviewedAt,
            essayType: result.essayType,
            textStats: result.textStats
        });

        // 限制历史记录数量
        if (_reviewHistory.length > _config.maxReviewHistory) {
            _reviewHistory = _reviewHistory.slice(0, _config.maxReviewHistory);
        }

        // 持久化历史
        _storage('review_history', _reviewHistory);

        // 触发事件
        _emitEvent('reviewCompleted', result);

        return result;
    }

    /* ======================== 语法分析引擎 ======================== */

    /**
     * 语法错误检测分析
     * 遍历所有语法规则，匹配文本中的错误模式
     * @private
     * @param {string} text - 原始文本
     * @param {Array} sentences - 句子数组
     * @returns {Object} 语法分析结果
     */
    function _analyzeGrammar(text, sentences) {
        var errors = [];
        var errorCountBySeverity = { error: 0, warning: 0, info: 0 };
        var errorCountByType = {};

        for (var i = 0; i < _grammarRules.length; i++) {
            var rule = _grammarRules[i];
            var matches = text.match(rule.pattern);

            if (matches) {
                for (var m = 0; m < matches.length; m++) {
                    var errorEntry = {
                        ruleId: rule.id,
                        matchedText: matches[m],
                        type: rule.type,
                        severity: rule.severity,
                        description: rule.description,
                        suggestion: rule.suggestion,
                        example: rule.example
                    };

                    // 定位错误所在的句子
                    for (var s = 0; s < sentences.length; s++) {
                        if (sentences[s].text.indexOf(matches[m]) !== -1) {
                            errorEntry.sentenceIndex = s;
                            break;
                        }
                    }

                    errors.push(errorEntry);

                    // 统计
                    errorCountBySeverity[rule.severity]++;
                    errorCountByType[rule.type] = (errorCountByType[rule.type] || 0) + 1;
                }
            }
        }

        // 计算每千词错误率
        var totalWords = (text.match(/[a-zA-Z]+/g) || []).length;
        var errorRate = totalWords > 0 ?
            Math.round((errors.length / totalWords) * 1000 * 10) / 10 : 0;

        return {
            totalErrors: errors.length,
            errors: errors,
            errorRate: errorRate,
            bySeverity: errorCountBySeverity,
            byType: errorCountByType
        };
    }

    /**
     * 计算语法得分
     * 基于错误数量和严重程度计算0-100分
     * @private
     */
    function _calculateGrammarScore(grammarResult) {
        if (!grammarResult) return 100;

        var baseScore = 100;
        var errors = grammarResult.errors;

        // 严重错误扣分最多
        var deduction = 0;
        for (var i = 0; i < errors.length; i++) {
            switch (errors[i].severity) {
                case 'error':   deduction += 8; break;
                case 'warning': deduction += 3; break;
                case 'info':    deduction += 1; break;
            }
        }

        // 错误率额外惩罚
        if (grammarResult.errorRate > 50) deduction += 10;
        else if (grammarResult.errorRate > 30) deduction += 5;
        else if (grammarResult.errorRate > 15) deduction += 2;

        return Math.max(0, Math.min(100, baseScore - deduction));
    }

    /* ======================== 词汇分析引擎 ======================== */

    /**
     * 词汇等级分析
     * 分析文章中使用的词汇分布情况
     * @private
     * @param {Array} wordList - 单词列表
     * @returns {Object} 词汇分析结果
     */
    function _analyzeVocabulary(wordList) {
        var stats = {
            basic: { count: 0, words: [] },
            intermediate: { count: 0, words: [] },
            advanced: { count: 0, words: [] },
            unknown: { count: 0, words: [] },
            uniqueWords: [],
            repetitionMap: {},
            diversityRatio: 0
        };

        // 构建词汇查找集合（提高性能）
        var basicSet = {};
        for (var b = 0; b < _vocabularyLevels.basic.length; b++) {
            basicSet[_vocabularyLevels.basic[b].toLowerCase()] = true;
        }

        var interSet = {};
        for (var im = 0; im < _vocabularyLevels.intermediate.length; im++) {
            interSet[_vocabularyLevels.intermediate[im].toLowerCase()] = true;
        }

        var advSet = {};
        for (var a = 0; a < _vocabularyLevels.advanced.length; a++) {
            advSet[_vocabularyLevels.advanced[a].toLowerCase()] = true;
        }

        // 分类每个单词
        for (var i = 0; i < wordList.length; i++) {
            var wordLower = wordList[i].toLowerCase();

            // 统计词频
            stats.repetitionMap[wordLower] = (stats.repetitionMap[wordLower] || 0) + 1;

            // 词汇等级分类
            if (basicSet[wordLower]) {
                stats.basic.count++;
                if (stats.basic.words.indexOf(wordLower) === -1) {
                    stats.basic.words.push(wordLower);
                }
            } else if (interSet[wordLower]) {
                stats.intermediate.count++;
                if (stats.intermediate.words.indexOf(wordLower) === -1) {
                    stats.intermediate.words.push(wordLower);
                }
            } else if (advSet[wordLower]) {
                stats.advanced.count++;
                if (stats.advanced.words.indexOf(wordLower) === -1) {
                    stats.advanced.words.push(wordLower);
                }
            } else {
                stats.unknown.count++;
                if (stats.unknown.words.indexOf(wordLower) === -1) {
                    stats.unknown.words.push(wordLower);
                }
            }
        }

        // 收集所有唯一词
        var allUniqueKeys = [];
        for (var key in stats.repetitionMap) {
            if (stats.repetitionMap.hasOwnProperty(key)) {
                allUniqueKeys.push(key);
            }
        }
        stats.uniqueWords = allUniqueKeys;

        // 计算词汇多样性比率（不重复词数 / 总词数）
        stats.diversityRatio = wordList.length > 0 ?
            Math.round((allUniqueKeys.length / wordList.length) * 1000) / 10 : 0;

        // 找出高频重复词（出现3次以上）
        stats.frequentRepeats = [];
        for (var rk in stats.repetitionMap) {
            if (stats.repetitionMap.hasOwnProperty(rk) && stats.repetitionMap[rk] >= 3) {
                stats.frequentRepeats.push({
                    word: rk,
                    count: stats.repetitionMap[rk]
                });
            }
        }
        // 按频次排序
        stats.frequentRepeats.sort(function(a, b) { return b.count - a.count; });

        return stats;
    }

    /**
     * 计算词汇得分
     * @private
     */
    function _calculateVocabScore(vocabResult) {
        if (!vocabResult || vocabResult.basic.count === 0) return 60;

        var total = vocabResult.basic.count + vocabResult.intermediate.count +
                     vocabResult.advanced.count + vocabResult.unknown.count;
        if (total === 0) return 60;

        var score = 60;  // 基础分

        // 高级词汇加分
        var advRatio = vocabResult.advanced.count / total;
        score += Math.round(advRatio * 200);  // 最高加20分

        // 中级词汇加分
        var interRatio = vocabResult.intermediate.count / total;
        score += Math.round(interRatio * 80);   // 最高加8分

        // 词汇多样性奖励
        if (vocabResult.diversityRatio > 70) score += 8;
        else if (vocabResult.diversityRatio > 55) score += 4;

        // 过度重复扣分
        if (vocabResult.frequentRepeats && vocabResult.frequentRepeats.length > 3) {
            score -= (vocabResult.frequentRepeats.length - 3) * 2;
        }

        return Math.max(0, Math.min(100, score));
    }

    /* ======================== 句子结构分析引擎 ======================== */

    /**
     * 句子结构分析
     * 检测简单句、并列句、复合句等
     * @private
     * @param {Array} sentences - 句子数组
     * @returns {Object} 结构分析结果
     */
    function _analyzeSentenceStructure(sentences) {
        var types = {
            simple: 0,       // 简单句（一个主谓结构）
            compound: 0,     // 并列句（由 and/but/or 等连接的两个独立分句）
            complex: 0,      // 复合句（含有从句）
            compoundComplex: 0  // 并列复合句
        };

        var sentenceDetails = [];

        for (var i = 0; i < sentences.length; i++) {
            var sent = sentences[i].text;
            var classification = _classifySentence(sent);
            types[classification.type]++;
            sentenceDetails.push({
                text: sent,
                index: i,
                type: classification.type,
                clauseCount: classification.clauseCount,
                wordCount: (sent.match(/[a-zA-Z]+/g) || []).length
            });
        }

        // 计算平均句长
        var totalWords = 0;
        for (var j = 0; j < sentenceDetails.length; j++) {
            totalWords += sentenceDetails[j].wordCount;
        }
        var avgSentenceLength = sentenceDetails.length > 0 ?
            Math.round(totalWords / sentenceDetails.length * 10) / 10 : 0;

        return {
            distribution: types,
            details: sentenceDetails,
            avgSentenceLength: avgSentenceLength,
            totalSentences: sentences.length
        };
    }

    /**
     * 对单个句子进行结构分类
     * 通过检测连接词和从句引导词来判断句子类型
     * @private
     * @param {string} sentence - 单个句子文本
     * @returns {Object} 分类结果 {type, clauseCount}
     */
    function _classifySentence(sentence) {
        var lower = sentence.toLowerCase();
        var clauseCount = 1;

        // 从句引导词列表
        var subordinators = [
            'because','since','although','though','while','whereas','if','unless',
            'when','whenever','where','wherever','before','after','until','once',
            'that','which','who','whom','whose','what','whatever','whoever',
            'as soon as','in order that','so that','provided that','even though',
            'in case','now that','seeing that','given that'
        ];

        // 检测从句
        var subClauseCount = 0;
        for (var s = 0; s < subordinators.length; s++) {
            if (lower.indexOf(subordinators[s]) !== -1) {
                subClauseCount++;
            }
        }

        // 检测并列连词（独立分句之间的连接）
        var coordinators = [' , but ', ' , and ', ' , or ', ' , yet ', ' , so ', ' , nor ', ' , for '];
        var coordClauseCount = 0;
        for (var c = 0; c < coordinators.length; c++) {
            if (lower.indexOf(coordinators[c]) !== -1) {
                coordClauseCount++;
            }
        }

        clauseCount = 1 + subClauseCount + coordClauseCount;

        // 分类判断
        if (subClauseCount > 0 && coordClauseCount > 0) {
            return { type: 'compoundComplex', clauseCount: clauseCount };
        } else if (subClauseCount > 0) {
            return { type: 'complex', clauseCount: clauseCount };
        } else if (coordClauseCount > 0) {
            return { type: 'compound', clauseCount: clauseCount };
        } else {
            return { type: 'simple', clauseCount: 1 };
        }
    }

    /**
     * 计算结构得分
     * @private
     */
    function _calculateStructureScore(structureResult, essayType) {
        if (!structureResult || structureResult.totalSentences === 0) return 60;

        var dist = structureResult.distribution;
        var total = structureResult.totalSentences;
        var score = 65;  // 基础分

        // 句型多样性评估
        var typeCount = 0;
        if (dist.simple > 0) typeCount++;
        if (dist.compound > 0) typeCount++;
        if (dist.complex > 0) typeCount++;
        if (dist.compoundComplex > 0) typeCount++;

        // 多样的句型加分
        if (typeCount >= 3) score += 15;
        else if (typeCount >= 2) score += 8;

        // 简单句比例过高扣分（过于单调）
        var simpleRatio = dist.simple / total;
        if (simpleRatio > 0.85) score -= 12;
        else if (simpleRatio > 0.7) score -= 6;

        // 平均句长评估
        var avgLen = structureResult.avgSentenceLength;
        if (avgLen >= 12 && avgLen <= 22) score += 8;  // 理想范围
        else if (avgLen >= 8 && avgLen <= 28) score += 4;
        else if (avgLen < 6) score -= 8;  // 太短

        // 根据作文类型调整
        if (essayType === 'narrative') {
            // 记叙文允许较多简单句
            if (simpleRatio > 0.6) score += 3;
        } else if (essayType === 'argumentative') {
            // 议论文期望更多复合句
            var complexRatio = (dist.complex + dist.compoundComplex) / total;
            if (complexRatio > 0.35) score += 5;
        }

        return Math.max(0, Math.min(100, score));
    }

    /* ======================== 连贯性分析引擎 ======================== */

    /**
     * 连贯性分析
     * 检查段落过渡、逻辑连接词使用情况
     * @private
     */
    function _analyzeCoherence(sentences, fullText) {
        var transitionUsage = [];
        var missingTransitions = [];

        // 常用过渡词列表
        var transitions = [
            'however','therefore','moreover','furthermore','additionally','nevertheless',
            'consequently','meanwhile','otherwise','instead','thus','hence','accordingly',
            'in addition','on the other hand','in contrast','as a result','for example',
            'for instance','in conclusion','to sum up','in summary','first','second',
            'finally','overall','above all','in general','specifically','in particular',
            'although','though','because','since','while','yet','still','also','too',
            'similarly','likewise','equally','conversely','accordingly','meanwhile',
            'in fact','indeed','actually','of course','admittedly','besides','anyway'
        ];

        // 检测每句话开头是否有过渡词
        for (var i = 0; i < sentences.length; i++) {
            var sentText = sentences[i].text.trim();
            var firstWords = sentText.split(/\s+/).slice(0, 3).join(' ').toLowerCase();

            var foundTransition = null;
            for (var t = 0; t < transitions.length; t++) {
                if (firstWords.indexOf(transitions[t]) !== -1 ||
                    sentText.toLowerCase().indexOf(transitions[t]) < 8) {
                    foundTransition = transitions[t];
                    break;
                }
            }

            transitionUsage.push({
                sentenceIndex: i,
                hasTransition: !!foundTransition,
                transition: foundTransition
            });

            // 非首句且没有过渡词的句子标记为可能需要改进
            if (i > 0 && !foundTransition && i < sentences.length - 1) {
                missingTransitions.push(i);
            }
        }

        // 检查段落分隔（双换行）
        var paragraphs = fullText.split(/\n\s*\n/).filter(function(p) {
            return p.trim().length > 0;
        });

        // 逻辑连贯性评分因素
        var transitionRate = sentences.length > 1 ?
            Math.round((transitionUsage.filter(function(t) { return t.hasTransition; }).length /
                       (sentences.length - 1)) * 100) : 100;

        return {
            transitionUsage: transitionUsage,
            transitionRate: transitionRate,
            missingTransitions: missingTransitions.slice(0, 5),  // 只返回前5个建议
            paragraphCount: paragraphs.length,
            avgParagraphsLength: paragraphs.length > 0 ?
                Math.round(paragraphs.reduce(function(sum, p) {
                    return sum + (p.match(/[a-zA-Z]+/g) || []).length;
                }, 0) / paragraphs.length) : 0
        };
    }

    /**
     * 计算连贯性得分
     * @private
     */
    function _calculateCoherenceScore(coherenceResult) {
        if (!coherenceResult) return 70;

        var score = 70;  // 基础分

        // 过渡词使用率
        if (coherenceResult.transitionRate >= 60) score += 15;
        else if (coherenceResult.transitionRate >= 40) score += 8;
        else if (coherenceResult.transitionRate >= 20) score += 3;
        else score -= 5;

        // 缺失过渡词过多扣分
        if (coherenceResult.missingTransitions &&
            coherenceResult.missingTransitions.length > 5) {
            score -= 5;
        }

        // 段落数量合理性
        if (coherenceResult.paragraphCount >= 3 &&
            coherenceResult.paragraphCount <= 6) {
            score += 5;
        } else if (coherenceResult.paragraphCount === 1) {
            score -= 10;  // 只有一段通常不够
        }

        return Math.max(0, Math.min(100, score));
    }

    /* ======================== 内容质量分析引擎 ======================== */

    /**
     * 内容质量分析
     * 评估内容的完整性、深度和相关性
     * @private
     */
    function _analyzeContent(text, sentences, essayType) {
        var wordCount = (text.match(/[a-zA-Z]+/g) || []).length;
        var sentenceCount = sentences.length;

        // 检测内容完整性指标
        var hasOpening = false;
        var hasClosing = false;
        var hasExamples = false;
        var hasOpinion = false;

        // 开头检测（引入性语句）
        var openingPatterns = [
            /^In (recent|today's|modern)/i,
            /^(There|It)\s+is\s+(no denying|widely acknowledged)/i,
            /^(Have you ever|Imagine|Let me)/i,
            /^(Dear|To whom)/i,
            /^(Today|Yesterday|This morning)/i
        ];
        if (sentences.length > 0) {
            for (var o = 0; o < openingPatterns.length; o++) {
                if (openingPatterns[o].test(sentences[0].text)) {
                    hasOpening = true;
                    break;
                }
            }
            // 即使没有匹配模式，有内容也算有开头
            if (!hasOpening && sentences.length > 0) hasOpening = true;
        }

        // 结尾检测
        var closingPatterns = [
            /(In conclusion|To sum up|Overall|All in all|In short|Finally|Thank you|Best regards|Good night)/i
        ];
        if (sentences.length > 0) {
            var lastSent = sentences[sentences.length - 1].text;
            for (var c = 0; c < closingPatterns.length; c++) {
                if (closingPatterns[c].test(lastSent)) {
                    hasClosing = true;
                    break;
                }
            }
        }

        // 例证检测
        var examplePatterns = [/for example/i, /for instance/i, /such as/i, /like/i, /e\.?g\.?/i];
        for (var ex = 0; ex < sentences.length; ex++) {
            for (var ep = 0; ep < examplePatterns.length; ep++) {
                if (examplePatterns[ep].test(sentences[ex].text)) {
                    hasExamples = true;
                    break;
                }
            }
            if (hasExamples) break;
        }

        // 观点表达检测
        var opinionPatterns = [
            /I (think|believe|feel|argue|agree|disagree|consider)/i,
            /In my opinion|From my perspective|Personally/i,
            /It is (clear|obvious|evident|important)/i
        ];
        for (var op = 0; op < sentences.length; op++) {
            for (var opp = 0; opp < opinionPatterns.length; opp++) {
                if (opinionPatterns[opp].test(sentences[op].text)) {
                    hasOpinion = true;
                    break;
                }
            }
            if (hasOpinion) break;
        }

        return {
            wordCount: wordCount,
            sentenceCount: sentenceCount,
            hasOpening: hasOpening,
            hasClosing: hasClosing,
            hasExamples: hasExamples,
            hasOpinion: hasOpinion,
            completenessFlags: {
                opening: hasOpening,
                closing: hasClosing,
                examples: hasExamples,
                opinion: hasOpinion
            }
        };
    }

    /**
     * 计算内容得分
     * @private
     */
    function _calculateContentScore(contentResult, targetWordCount) {
        if (!contentResult) return 60;

        var score = 65;  // 基础分

        // 字数达标评估
        var ratio = contentResult.wordCount / targetWordCount;
        if (ratio >= 0.9 && ratio <= 1.3) score += 15;   // 理想范围
        else if (ratio >= 0.7 && ratio <= 1.5) score += 8;
        else if (ratio < 0.5) score -= 15;               // 字数太少

        // 完整性加分
        if (contentResult.hasOpening) score += 5;
        if (contentResult.hasClosing) score += 5;
        if (contentResult.hasExamples) score += 5;
        if (contentResult.hasOpinion) score += 3;

        // 句子数量过少扣分
        if (contentResult.sentenceCount < 5) score -= 10;
        else if (contentResult.sentenceCount < 8) score -= 5;

        return Math.max(0, Math.min(100, score));
    }

    /* ======================== 反馈生成 ======================== */

    /**
     * 生成综合反馈文字
     * @private
     */
    function _generateFeedback(result) {
        if (!result) return '';

        var parts = [];
        var score = result.overallScore;

        // 总体评价
        if (score >= 90) {
            parts.push('这是一篇非常出色的作品！你的英语写作能力已经达到了很高的水平。');
        } else if (score >= 80) {
            parts.push('整体表现很好！这篇文章展示了扎实的写作功底。');
        } else if (score >= 70) {
            parts.push('这是一篇不错的文章，有一些亮点也有提升空间。');
        } else if (score >= 60) {
            parts.push('文章基本完成了写作任务，但在多个方面还有改进余地。');
        } else {
            parts.push('这篇文章还需要更多的练习和修改。不要灰心，继续努力！');
        }

        // 各维度简评
        if (result.scores.grammar >= 80) {
            parts.push('语法方面表现良好，错误较少。');
        } else if (result.scores.grammar < 60) {
            parts.push('语法方面需要重点关注，存在一些常见的错误模式。');
        }

        if (result.scores.vocabulary >= 75) {
            parts.push('词汇运用较为丰富，展现了不错的词汇积累。');
        } else if (result.scores.vocabulary < 55) {
            parts.push('建议扩大词汇量，尝试使用更多样化的表达方式。');
        }

        if (result.scores.coherence >= 75) {
            parts.push('文章结构清晰，段落间衔接自然。');
        } else if (result.scores.coherence < 55) {
            parts.push('注意加强段落间的逻辑联系，适当使用过渡词。');
        }

        return parts.join('\n\n');
    }

    /**
     * 生成具体修改建议
     * @private
     */
    function _generateSuggestions(essayType, overallScore, grammarResult, vocabResult) {
        var suggestions = [];

        // 基于语法的建议
        if (grammarResult && grammarResult.bySeverity) {
            if (grammarResult.bySeverity.error > 3) {
                suggestions.push({
                    category: 'grammar',
                    priority: 'high',
                    text: '发现多处语法错误，建议重点复习主谓一致、时态和介词搭配。'
                });
            }
            if (grammarResult.bySeverity.warning > 5) {
                suggestions.push({
                    category: 'grammar',
                    priority: 'medium',
                    text: '有一些需要注意的表达习惯问题，如冠词使用和大小写规范。'
                });
            }
        }

        // 基于词汇的建议
        if (vocabResult) {
            if (vocabResult.frequentRepeats && vocabResult.frequentRepeats.length > 2) {
                var repeatWords = vocabResult.frequentRepeats.slice(0, 3).map(function(r) {
                    return r.word + '(' + r.count + '次)';
                }).join(', ');
                suggestions.push({
                    category: 'vocabulary',
                    priority: 'medium',
                    text: '以下词语使用频率过高，建议替换为同义词：' + repeatWords
                });
            }
            if (vocabResult.advanced.count === 0 && vocabResult.intermediate.count > 5) {
                suggestions.push({
                    category: 'vocabulary',
                    priority: 'low',
                    text: '尝试在文章中融入一些高级词汇，以提升语言的表现力。'
                });
            }
        }

        // 基于作文类型的特定建议
        switch (essayType) {
            case 'argumentative':
                suggestions.push({
                    category: 'structure',
                    priority: 'medium',
                    text: '议论文建议采用"论点-论据-反驳-总结"的四段或五段结构。'
                });
                break;
            case 'narrative':
                suggestions.push({
                    category: 'structure',
                    priority: 'low',
                    text: '记叙文注意使用生动的细节描写和感官语言来增强感染力。'
                });
                break;
            case 'chart':
                suggestions.push({
                    category: 'structure',
                    priority: 'high',
                    text: '图表描述务必先总述趋势，再分析关键数据点，最后给出结论。'
                });
                break;
            case 'letter':
                suggestions.push({
                    category: 'format',
                    priority: 'medium',
                    text: '书信类写作注意格式规范：称呼、正文、结束语、落款缺一不可。'
                });
                break;
        }

        // 基于总体分数的建议
        if (overallScore < 70) {
            suggestions.push({
                category: 'general',
                priority: 'high',
                text: '建议多阅读优秀范文，模仿其结构和表达方式，逐步提升写作水平。'
            });
        }

        return suggestions;
    }

    /* ======================== 句子高亮构建 ======================== */

    /**
     * 构建带颜色标记的问题句子列表
     * @private
     */
    function _buildHighlightedSentences(sentences, grammarResult) {
        if (!sentences || !grammarResult) return [];

        var highlighted = [];

        for (var i = 0; i < sentences.length; i++) {
            var sentErrors = [];
            var maxSeverity = null;

            // 收集该句子中的所有错误
            for (var e = 0; e < grammarResult.errors.length; e++) {
                if (grammarResult.errors[e].sentenceIndex === i) {
                    sentErrors.push(grammarResult.errors[e]);
                    // 确定最高严重级别
                    if (!maxSeverity ||
                        _severityRank(maxSeverity) < _severityRank(grammarResult.errors[e].severity)) {
                        maxSeverity = grammarResult.errors[e].severity;
                    }
                }
            }

            highlighted.push({
                index: i,
                originalText: sentences[i].text,
                displayText: sentences[i].text,
                errors: sentErrors,
                severity: maxSeverity || 'success',  // 无错误的句子标记为成功
                color: maxSeverity ? (_config.severityColors[maxSeverity] || '#28a745') :
                                      _config.severityColors.success
            });
        }

        return highlighted;
    }

    /**
     * 严重程度排名（用于比较哪个更严重）
     * @private
     */
    function _severityRank(severity) {
        var ranks = { error: 3, warning: 2, info: 1, success: 0 };
        return ranks[severity] || 0;
    }

    /* ======================== 历史对比功能 ======================== */

    /**
     * 与上一次批改结果进行对比
     * @private
     */
    function _compareWithPrevious(currentResult) {
        if (!_lastReviewResult) {
            return { hasPrevious: false };
        }

        var prev = _lastReviewResult;
        var curr = currentResult;

        return {
            hasPrevious: true,
            previousScore: prev.overallScore,
            currentScore: curr.overallScore,
            scoreChange: curr.overallScore - prev.overallScore,
            scoreChangePercent: prev.overallScore > 0 ?
                Math.round(((curr.overallScore - prev.overallScore) / prev.overallScore) * 100) : 0,
            dimensionChanges: {
                grammar: curr.scores.grammar - prev.scores.grammar,
                vocabulary: curr.scores.vocabulary - prev.scores.vocabulary,
                coherence: curr.scores.coherence - prev.scores.coherence,
                content: curr.scores.content - prev.scores.content,
                structure: curr.scores.structure - prev.scores.structure
            },
            previousReviewedAt: prev.reviewedAt
        };
    }

    /**
     * 获取上次批改结果
     * @returns {Object|null}
     */
    function getLastReview() {
        return _lastReviewResult;
    }

    /**
     * 获取批改历史记录
     * @param {number} [limit] - 返回数量限制
     * @returns {Array}
     */
    function getReviewHistory(limit) {
        if (limit && limit > 0) {
            return _reviewHistory.slice(0, limit);
        }
        return _reviewHistory.slice();
    }

    /**
     * 获取分数趋势数据（用于图表渲染）
     * @returns {Array} [{date, score}]
     */
    function getScoreTrend() {
        var trend = [];
        for (var i = _reviewHistory.length - 1; i >= 0; i--) {
            trend.push({
                date: _reviewHistory[i].reviewedAt,
                score: _reviewHistory[i].overallScore,
                grammar: _reviewHistory[i].scores.grammar,
                vocabulary: _reviewHistory[i].scores.vocabulary,
                coherence: _reviewHistory[i].scores.coherence
            });
        }
        return trend;
    }

    /* ======================== DOM 渲染方法 ======================== */

    /**
     * 渲染批改报告面板到容器元素
     * @param {HTMLElement|string} container - 容器元素或选择器
     * @param {Object} reviewResult - 批改结果对象
     */
    function renderReviewReport(container, reviewResult) {
        container = typeof container === 'string' ? document.querySelector(container) : container;
        if (!container || !reviewResult) return;

        var html = '<div class="wai-review-report">';
        html += '<div class="wai-report-header">';
        html += '<h3>写作批改报告</h3>';
        html += '<span class="wai-review-time">批改时间: ' + reviewResult.reviewedAt + '</span>';
        html += '</div>';

        // 总分展示
        var scoreClass = reviewResult.overallScore >= 80 ? 'high' :
                         (reviewResult.overallScore >= 60 ? 'medium' : 'low');
        html += '<div class="wai-score-display">';
        html += '<div class="wai-score-circle wai-score-' + scoreClass + '">';
        html += '<span class="wai-score-number">' + reviewResult.overallScore + '</span>';
        html += '<span class="wai-score-label">总分</span></div>';

        // 各维度分数条
        var dimNames = {
            grammar: '语法', vocabulary: '词汇', coherence: '连贯性',
            content: '内容', structure: '结构'
        };
        var dims = ['grammar', 'vocabulary', 'coherence', 'content', 'structure'];
        html += '<div class="wai-dimension-scores">';
        for (var d = 0; d < dims.length; d++) {
            var dscore = reviewResult.scores[dims[d]];
            var dcls = dscore >= 80 ? 'high' : (dscore >= 60 ? 'medium' : 'low');
            html += '<div class="wai-dim-item">';
            html += '<span class="wai-dim-name">' + dimNames[dims[d]] + '</span>';
            html += '<div class="wai-dim-bar-wrap"><div class="wai-dim-bar wai-dim-' + dcls +
                    '" style="width:' + dscore + '%"></div></div>';
            html += '<span class="wai-dim-value">' + dscore + '</span>';
            html += '</div>';
        }
        html += '</div></div>';  // end dimension-scores, score-display

        // 文本统计
        var ts = reviewResult.textStats;
        html += '<div class="wai-text-stats"><h4>文本统计</h4>';
        html += '<div class="wai-stats-grid">';
        html += '<div class="wai-stat"><span class="wai-stat-val">' + ts.totalWords + '</span><span class="wai-stat-lbl">总词数</span></div>';
        html += '<div class="wai-stat"><span class="wai-stat-val">' + ts.totalSentences + '</span><span class="wai-stat-lbl">句子数</span></div>';
        html += '<div class="wai-stat"><span class="wai-stat-val">' + ts.avgWordsPerSentence + '</span><span class="wai-stat-lbl">均句长</span></div>';
        html += '<div class="wai-stat"><span class="wai-stat-val">' + ts.avgWordLength + '</span><span class="wai-stat-lbl">均词长</span></div>';
        html += '</div></div>';

        // 问题句子高亮区域
        if (reviewResult.highlightedSentences && reviewResult.highlightedSentences.length > 0) {
            html += '<div class="wai-highlight-section"><h4>逐句分析</h4>';
            html += '<div class="wai-sentence-list">';
            for (var si = 0; si < reviewResult.highlightedSentences.length; si++) {
                var sent = reviewResult.highlightedSentences[si];
                var sevIcon = sent.severity === 'error' ? '&#10060;' :
                              (sent.severity === 'warning' ? '&#9888;' :
                               (sent.severity === 'info' ? '&#8505;' : '&#9989;'));
                html += '<div class="wai-sent-item wai-sev-' + sent.severity + '">';
                html += '<span class="wai-sev-icon">' + sevIcon + '</span>';
                html += '<span class="wai-sent-num">' + (si + 1) + '</span>';
                html += '<span class="wai-sent-text">' + _escapeHtml(sent.originalText) + '</span>';
                if (sent.errors && sent.errors.length > 0) {
                    html += '<div class="wai-sent-errors">';
                    for (var ei = 0; ei < sent.errors.length; ei++) {
                        html += '<div class="wai-error-tip">' +
                                _escapeHtml(sent.errors[ei].description) + '</div>';
                    }
                    html += '</div>';
                }
                html += '</div>';
            }
            html += '</div></div>';  // end sentence-list, highlight-section
        }

        // 综合反馈
        if (reviewResult.feedback) {
            html += '<div class="wai-feedback-section"><h4>综合评价</h4>';
            html += '<div class="wai-feedback-text">' +
                    _escapeHtml(reviewResult.feedback).replace(/\n\n/g, '</p><p>') + '</div>';
            html += '</div>';
        }

        // 修改建议
        if (reviewResult.suggestions && reviewResult.suggestions.length > 0) {
            html += '<div class="wai-suggestions-section"><h4>改进建议</h4>';
            html += '<ul class="wai-suggestion-list">';
            for (var sg = 0; sg < reviewResult.suggestions.length; sg++) {
                var sug = reviewResult.suggestions[sg];
                var priClass = sug.priority === 'high' ? 'wai-pri-high' :
                               (sug.priority === 'medium' ? 'wai-pri-medium' : 'wai-pri-low');
                html += '<li class="' + priClass + '">';
                html += '<span class="wai-sug-cat">[' + sug.category + ']</span> ';
                html += _escapeHtml(sug.text);
                html += '</li>';
            }
            html += '</ul></div>';
        }

        // 进步对比
        if (reviewResult.improvement && reviewResult.improvement.hasPrevious) {
            var imp = reviewResult.improvement;
            var changeSymbol = imp.scoreChange >= 0 ? '+' : '';
            var changeColor = imp.scoreChange >= 0 ? 'wai-change-up' : 'wai-change-down';
            html += '<div class="wai-improvement-section"><h4>进步对比</h4>';
            html += '<div class="wai-compare-row">';
            html += '<span>上次: ' + imp.previousScore + ' 分</span>';
            html += '<span class="' + changeColor + '">' + changeSymbol + imp.scoreChange + ' 分 (' +
                    changeSymbol + imp.scoreChangePercent + '%)</span>';
            html += '<span>本次: ' + imp.currentScore + ' 分</span>';
            html += '</div></div>';
        }

        html += '</div>';  // end report
        container.innerHTML = html;

        _emitEvent('reportRendered', { container: container, result: reviewResult });
    }

    /* ======================== 导出功能 ======================== */

    /**
     * 导出批改报告为结构化JSON对象
     * @param {Object} reviewResult - 批改结果
     * @returns {Object} 可序列化的报告对象
     */
    function exportReport(reviewResult) {
        if (!reviewResult) reviewResult = _lastReviewResult;
        if (!reviewResult) return null;

        return {
            exportVersion: '1.0',
            exportedAt: _getTimestamp(),
            report: reviewResult,
            summary: {
                overallScore: reviewResult.overallScore,
                dimensions: reviewResult.scores,
                totalErrors: reviewResult.grammar ? reviewResult.grammar.totalErrors : 0,
                wordCount: reviewResult.textStats ? reviewResult.textStats.totalWords : 0,
                sentenceCount: reviewResult.textStats ? reviewResult.textStats.totalSentences : 0
            }
        };
    }

    /* ======================== 事件系统 ======================== */

    function on(event, handler) {
        if (!_listeners[event]) _listeners[event] = [];
        _listeners[event].push(handler);
    }

    function off(event, handler) {
        if (!_listeners[event]) return;
        if (!handler) {
            _listeners[event] = [];
        } else {
            var filtered = [];
            for (var i = 0; i < _listeners[event].length; i++) {
                if (_listeners[event][i] !== handler) filtered.push(_listeners[event][i]);
            }
            _listeners[event] = filtered;
        }
    }

    function _emitEvent(event, data) {
        if (!_listeners[event]) return;
        for (var i = 0; i < _listeners[event].length; i++) {
            try {
                _listeners[event][i](data);
            } catch (e) {
                console.error('WritingAI 事件错误 [' + event + ']:', e);
            }
        }
    }

    /* ======================== 初始化与生命周期 ======================== */

    /**
     * 初始化模块
     * 加载本地存储的历史批改记录
     */
    function init() {
        var storedHistory = _storage('review_history');
        if (storedHistory && Array.isArray(storedHistory)) {
            _reviewHistory = storedHistory;
        }
        _emitEvent('initialized', { historyCount: _reviewHistory.length });
    }

    /**
     * 配置模块选项
     * @param {Object} options - 配置项
     */
    function configure(options) {
        if (!options) return;
        if (options.storagePrefix !== undefined) _config.storagePrefix = options.storagePrefix;
        if (options.maxReviewHistory !== undefined) _config.maxReviewHistory = options.maxReviewHistory;
        if (options.scoreWeights) {
            for (var key in options.scoreWeights) {
                if (options.scoreWeights.hasOwnProperty(key) && _config.scoreWeights.hasOwnProperty(key)) {
                    _config.scoreWeights[key] = options.scoreWeights[key];
                }
            }
        }
        if (options.severityColors) {
            for (var ck in options.severityColors) {
                if (options.severityColors.hasOwnProperty(ck)) {
                    _config.severityColors[ck] = options.severityColors[ck];
                }
            }
        }
    }

    /**
     * 销毁模块
     */
    function destroy() {
        _lastReviewResult = null;
        _reviewHistory = [];
        _listeners = {};
    }

    // 自动初始化
    init();

    /* ======================== 公开 API ======================== */
    return {
        // 核心分析
        review: review,

        // 历史与对比
        getLastReview: getLastReview,
        getReviewHistory: getReviewHistory,
        getScoreTrend: getScoreTrend,

        // 导出
        exportReport: exportReport,

        // DOM渲染
        renderReviewReport: renderReviewReport,

        // 事件
        on: on,
        off: off,

        // 配置与生命周期
        configure: configure,
        init: init,
        destroy: destroy
    };
})();
