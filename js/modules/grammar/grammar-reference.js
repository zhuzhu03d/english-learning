/**
 * GrammarReference - 语法参考手册模块
 *
 * 功能概述：
 * - 语法知识树形结构（分类目录）
 * - 语法规则详细说明页
 * - 例句展示（正误对比）
 * - 书签功能（标记常查语法点）
 * - 搜索功能
 * - 难度标签（A1-C2）
 * - 语法速查表（常用语法规则一览）
 * - 内置语法知识数据（至少20个语法主题的详细说明）
 *
 * @module GrammarReference
 * @author English Learning Platform
 * @version 1.0.0
 */
var GrammarReference = (function() {
    'use strict';

    /* ======================== 内部状态管理 ======================== */

    /** 当前显示的视图模式：'tree'(目录树) | 'detail'(详情) | 'search'(搜索) | 'bookmarks'(书签) | 'quickref'(速查表) */
    var currentView = 'tree';

    /** 当前选中的语法主题 ID */
    var currentTopicId = null;

    /** 搜索关键词 */
    var searchKeyword = '';

    /** 书签列表 { topicId: timestamp } */
    var bookmarks = {};

    /** 展开的分类节点 */
    var expandedCategories = {};

    /** 容器元素 ID */
    var containerId = 'grammar-reference-container';

    /** 配置项 */
    var config = {
        maxSearchResults: 30,       // 搜索结果最大数量
        highlightMatches: true,      // 搜索结果高亮匹配文本
        autoExpandOnSearch: true,    // 搜索时自动展开相关节点
        saveBookmarks: true          // 是否持久化保存书签
    };

    /** 回调函数 */
    var callbacks = {
        onTopicSelect: null,
        onBookmarkAdd: null,
        onBookmarkRemove: null,
        onSearch: null
    };

    /* ======================== 内置语法知识数据 ======================== */

    /**
     * 语法知识库 - 树形结构组织
     * 每个节点包含：id, name(名称), level(难度), description(简介),
     * rules(规则数组), examples(例句数组), children(子节点)
     */
    var grammarData = [
        {
            id: 'cat_tense',
            name: '时态 (Tense)',
            icon: '&#9201;',
            children: [
                {
                    id: 'tense_present_simple',
                    name: '一般现在时',
                    level: 'A1',
                    description: '表示经常性、习惯性的动作或客观真理。',
                    rules: [
                        { title: '基本构成', content: '主语 + 动词原形（第三人称单数加 -s/-es）', formula: 'S + V / S + V-s/es' },
                        { title: '用法一：经常性动作', content: '描述每天、每周等规律性发生的动作。例：I go to school every day.', formula: '' },
                        { title: '用法二：客观真理', content: '科学事实、自然规律等永恒不变的真理。例：The earth goes around the sun.', formula: '' },
                        { title: '用法三：时间/条件状语从句', content: '在 if/unless/when 等引导的从句中，用一般现在时表将来。例：If it rains, I will stay home.', formula: '' },
                        { title: '第三人称单数变化规则', content: '一般加 -s；以 s/x/ch/sh/o 结尾加 -es；以辅音+y 结尾变 y 为 i 加 -es。', formula: 'work→works, go→goes, study→studies' }
                    ],
                    examples: [
                        { correct: 'She works in a hospital.', wrong: 'She work in a hospital.', note: '主语 She 是第三人称单数，动词需加 -s' },
                        { correct: 'Water boils at 100 degrees Celsius.', wrong: 'Water boiled at 100 degrees Celsius.', note: '客观真理用一般现在时' },
                        { correct: 'He always gets up at 7 o\'clock.', wrong: 'He always get up at 7 o\'clock.', note: 'always 表频率，用一般现在时' }
                    ],
                    tips: ['注意区分 "have" 的第三人称单数是 "has"', '频度副词 always/usually/often/sometimes 放在动词前（be 动词后）']
                },
                {
                    id: 'tense_present_continuous',
                    name: '现在进行时',
                    level: 'A2',
                    description: '表示此时此刻正在进行的动作或现阶段正在进行的动作。',
                    rules: [
                        { title: '基本构成', content: 'am/is/are + 动词-ing 形式', formula: 'S + am/is/are + V-ing' },
                        { title: '用法一：此刻正在发生', content: '说话瞬间正在进行的动作。常与 now, right now, look, listen 连用。', formula: '' },
                        { title: '用法二：现阶段进行中', content: '说话时未必正在进行，但当前阶段一直在做的事。例：I am reading a novel these days.', formula: '' },
                        { title: '用法三：计划安排好的将来', content: '表示按计划即将发生的动作（通常有具体时间）。例：We are leaving tomorrow.', formula: '' },
                        { title: '不能用于进行时的动词', content: '感官动词(see/hear/smell)、情感动词(love/hate/want)、思维动词(know/believe/understand)通常不用进行时。', formula: '' }
                    ],
                    examples: [
                        { correct: 'Look! The children are playing football.', wrong: 'Look! The children play football.', note: '"Look!" 提示此刻正在发生的动作' },
                        { correct: 'I am working on a new project this month.', wrong: 'I work on a new project this month.', note: 'this month 表示现阶段持续的动作' },
                        { correct: 'She is meeting her boss at 3 PM today.', wrong: 'She meets her boss at 3 PM today.', note: '已安排的计划可用现在进行时表将来' }
                    ],
                    tips: ['be 动词本身不使用进行时态', '部分动词如 "have" 在表示"拥有"含义时不用进行时']
                },
                {
                    id: 'tense_past_simple',
                    name: '一般过去时',
                    level: 'A1',
                    description: '表示过去某个时间发生的动作或存在的状态。',
                    rules: [
                        { title: '基本构成', content: '主语 + 动词过去式（规则动词加 -ed，不规则动词需记忆）', formula: 'S + V-ed / S + irregular past form' },
                        { title: '规则动词变化', content: '直接加 -ed；以 e 结尾只加 -d；辅音+y 变 y 为 i 加 -ed；重读闭音节双写尾字母加 -ed。', formula: 'work→worked, live→lived, study→studied, stop→stopped' },
                        { title: '常用时间状语', content: 'yesterday, last night/week/month/year, ...ago, in 1990, just now, the day before yesterday 等。', formula: '' },
                        { title: '与现在完成时的区别', content: '一般过去时强调动作发生在"过去的某个时间"；现在完成时强调动作对"现在"的影响。', formula: '' }
                    ],
                    examples: [
                        { correct: 'I went to Beijing last year.', wrong: 'I have gone to Beijing last year.', note: 'last year 是确定的过去时间，不能用完成时' },
                        { correct: 'She didn\'t watch TV yesterday evening.', wrong: 'She doesn\'t watch TV yesterday evening.', note: 'yesterday evening 用过去时' },
                        { correct: 'Did you finish your homework?', wrong: 'Do you finish your homework?', note: '询问过去发生的事用 did + 动词原形' }
                    ],
                    tips: ['常见不规则动词需熟记：go-went, do-did, see-saw, take-took, come-came', '否定句和疑问句借助助动词 did']
                },
                {
                    id: 'tense_present_perfect',
                    name: '现在完成时',
                    level: 'B1',
                    description: '表示过去发生的动作对现在造成的影响或结果，或从过去持续到现在的动作。',
                    rules: [
                        { title: '基本构成', content: 'have/has + 过去分词 (past participle)', formula: 'S + have/has + V-pp' },
                        { title: '用法一：影响性', content: '动作已完成，但结果对现在有影响。常与 already, yet, just, ever, never 连用。', formula: 'I have lost my key. (所以我现在进不去门)' },
                        { title: '用法二：持续性', content: '动作从过去开始一直持续到现在。常与 for, since, so far, up to now, in recent years 连用。', formula: 'We have lived here for 10 years.' },
                        { title: '用法三：经历性', content: '表示到目前为止的人生经历。常与 ever, never, before, times 连用。', formula: 'Have you ever been to Japan?' },
                        { title: 'have been to vs have gone to', content: 'have been to 去过（已回来）；have gone to 去了（尚未回来）。', formula: '' },
                        { title: 'since 与 for 的区别', content: 'since + 时间点（过去某一时刻）；for + 时间段（一段时间长度）。', formula: 'since 2010 / for 10 years' }
                    ],
                    examples: [
                        { correct: 'I have already finished my homework.', wrong: 'I already finished my homework.', note: 'already 常与现在完成时连用' },
                        { correct: 'She has lived in Shanghai since 2015.', wrong: 'She lives in Shanghai since 2015.', note: 'since 引导的时间状语要求完成时' },
                        { correct: 'I haven\'t seen him recently.', wrong: 'I don\'t see him recently.', note: 'recently 可与现在完成时连用' }
                    ],
                    tips: ['现在完成时不能与具体的过去时间(yesterday, ago)连用', '终止性动词(come/go/die/join)不能与 for/since 连用持续性表达']
                },
                {
                    id: 'tense_past_perfect',
                    name: '过去完成时',
                    level: 'B2',
                    description: '表示在过去某时刻之前已经完成的动作，即"过去的过去"。',
                    rules: [
                        { title: '基本构成', content: 'had + 过去分词', formula: 'S + had + V-pp' },
                        { title: '典型句型：By the time...', content: 'By the time + 一般过去时从句，主句用过去完成时。', formula: 'By the time I arrived, the train had left.' },
                        { title: '典型句型：Before/After...', content: '两个过去的动作，先发生的用过去完成时。', formula: 'After she had finished dinner, she went out.' },
                        { title: '与间接引语的配合', content: '转述别人说的话时，如果原话是一般过去时，转述后变为过去完成时。', formula: '' }
                    ],
                    examples: [
                        { correct: 'When I got home, my parents had gone to bed.', wrong: 'When I got home, my parents went to bed.', note: '到家之前父母已睡觉，用过去完成时' },
                        { correct: 'She said that she had seen the movie before.', wrong: 'She said that she saw the movie before.', note: '间接引语中的 backshift' }
                    ],
                    tips: ['如果没有明确的先后顺序对比，两个过去的动作都可以用一般过去时', '如果时间顺序很清楚，也可以省略过去完成时而用一般过去时']
                },
                {
                    id: 'tense_future',
                    name: '将来时态',
                    level: 'B1',
                    description: '英语中表示将来的多种方式及其细微差别。',
                    rules: [
                        { title: 'will + 动词原形', content: '表示临时的决定、预测、承诺或意愿。例：I will help you. (意愿)', formula: 'S + will + V' },
                        { title: 'be going to + 动词原形', content: '表示已有计划、安排或有迹象表明即将发生。例：Look at those clouds! It\'s going to rain.', formula: 'S + be going to + V' },
                        { title: '现在进行时表将来', content: '表示已确定且安排好的计划（通常含具体时间）。例：I\'m flying to Tokyo next Monday.', formula: 'S + am/is/are + V-ing (+ time)' },
                        { title: '一般现在时表将来', content: '用于时间/条件状语从句及按时刻表运行的事物。例：The train leaves at 8:00.', formula: '' },
                        { title: 'shall 的用法', content: 'shall 主要用于第一人称疑问句提出建议(Shall we...?)，或在正式文体中表示义务/允诺。', formula: '' }
                    ],
                    examples: [
                        { correct: 'I think it will rain tomorrow.', wrong: 'I think it is going to rain tomorrow.', note: '两者在此语境下均可，will 更侧重预测' },
                        { correct: '--The phone is ringing. --I\'ll get it!', wrong: '--The phone is ringing. --I\'m going to get it!', note: '临时决定用 will' },
                        { correct: 'If it rains tomorrow, we will cancel the trip.', wrong: 'If it will rain tomorrow, we cancel the trip.', note: '条件句中用一般现在时表将来' }
                    ],
                    tips: ['will vs going to：前者偏主观预测/意愿，后者偏客观迹象/既定计划', '将来时间的状语从句和条件句必须用一般现在时代替将来时']
                }
            ]
        },
        {
            id: 'cat_clause',
            name: '从句 (Clauses)',
            icon: '&#8862;',
            children: [
                {
                    id: 'clause_noun',
                    name: '名词性从句',
                    level: 'B1',
                    description: '在复合句中充当主语、宾语、表语或同位语的从句。',
                    rules: [
                        { title: '语序规则', content: '所有名词性从句都必须使用陈述语序（主语+谓语），不可使用疑问语序。', formula: '正确: I don\'t know where he lives. 错误: I don\'t know where does he live.' },
                        { title: '主语从句', content: '整个从句作主语。常用引导词：that, whether, what, who, how 等。It 作形式主语很常见。', formula: 'What he said is important. / It is clear that he is lying.' },
                        { title: '宾语从句', content: '作及物动词或介词的宾语。that 可省略；whether/if 引导时意为"是否"。', formula: 'I believe (that) you are right. / I wonder if/whether he will come.' },
                        { title: '表语从句', content: '位于系动词之后，对主语进行说明。', formula: 'The fact is that we need more money.' },
                        { title: '同位语从句', content: '对抽象名词(fact/news/idea/hope/promise 等)的内容进行解释说明。', formula: 'The news that our team won spread quickly.' }
                    ],
                    examples: [
                        { correct: 'Can you tell me where the post office is?', wrong: 'Can you tell me where is the post office?', note: '宾语从句用陈述语序' },
                        { correct: 'It is uncertain whether he will come or not.', wrong: 'It is uncertain if will he come or not.', note: 'whether...or not 是固定搭配' },
                        { correct: 'What I need is your support.', wrong: 'What I need are your support.', note: '主语从句作主语时谓语用单数' }
                    ],
                    tips: ['that 引导名词性从句时不充当成分，仅起连接作用', 'if 和 whether 大多可互换，但与 or not 连用时只能用 whether']
                },
                {
                    id: 'clause_attributive',
                    name: '定语从句',
                    level: 'B1',
                    description: '修饰名词或代词的从句，相当于一个形容词。',
                    rules: [
                        { title: '关系代词 who', content: '指人，在从句中作主语。', formula: 'The man who called you is my uncle.' },
                        { title: '关系代词 whom', content: '指人，在从句中作宾语（口语中常被 who 替代）。', formula: 'The man (whom/who) I met is a teacher.' },
                        { title: '关系代词 which', content: '指物，在从句中作主语或宾语。', formula: 'The book which I bought is very interesting.' },
                        { title: '关系代词 that', content: '可指人或物，可作主语或宾语。但在非限制性定语从句中不能用 that。', formula: '' },
                        { title: '关系代词 whose', content: '表所属关系（...的），可指人或物。', formula: 'The girl whose father is a doctor studies hard.' },
                        { title: '关系副词 when/where/why', content: 'when 表时间，where 表地点，why 表原因（先行词为 reason）。', formula: '' },
                        { title: '限制性 vs 非限制性', content: '限制性（无逗号）对先行词起限定作用，去掉后句子意义不完整；非限制性（有逗号）起补充说明作用，可省略。', formula: '' },
                        { title: '只能用 that 的情况', content: '① 先行词为 all/everything/nothing/anything/much/little/few 等不定代词；② 先行词被最高级/序数词/the only/the very 修饰；③ 先行词既有人又有物。', formula: '' }
                    ],
                    examples: [
                        { correct: 'This is the factory where my father works.', wrong: 'This is the factory which my father works.', note: 'work 是不及物动词，需要 where 作地点状语' },
                        { correct: 'He is the only person that can solve this problem.', wrong: 'He is the only person who can solve this problem.', note: 'the only 修饰时优先用 that（who 也可接受）' },
                        { correct: 'My father, who is a doctor, works in a big hospital.', wrong: 'My father, that is a doctor, works in a big hospital.', note: '非限制性定语从句不能用 that' }
                    ],
                    tips: ['介词 + 关系代词 结构中介词后只能用 which/whom，不能用 that', 'as 引导定语从句时常用于 such/so/the same...as 结构']
                },
                {
                    id: 'clause_adverbial',
                    name: '状语从句',
                    level: 'B2',
                    description: '修饰动词、形容词或整个句子的从句，说明时间、地点、原因、条件、方式等。',
                    rules: [
                        { title: '时间状语从句', content: '引导词：when/while/as(当...时候), before/after(在...之前/后), until/till(直到), since(自从), as soon as(一...就)。', formula: '' },
                        { title: '条件状语从句', content: '引导词：if(如果), unless(除非=if not), as long as(只要), in case(以防), once(一旦)。主将从现原则。', formula: '' },
                        { title: '让步状语从句', content: '引导词：although/though(虽然), even if/even though(即使), while(尽管), no matter + wh-(无论)。', formula: '' },
                        { title: '原因状语从句', content: '引导词：because(因为), since/as(既然/由于), now that(既然), for(并列连词，补充说明原因)。', formula: '' },
                        { title: '目的/结果状语从句', content: '目的：so that/in order that(为了)；结果：so/such...that(如此...以至于)。', formula: '' },
                        { title: '方式/比较/地点状语从句', content: '方式：as(按照)/as if/as though(好像)；比较：than/as；地点：where/wherever。', formula: '' },
                        { title: '主将从现原则', content: '在时间/条件状语从句中，若主句为将来时，从句须用一般现在时表将来。', formula: 'I will call you when I arrive. (不是 when I will arrive)' }
                    ],
                    examples: [
                        { correct: 'Although it was raining, we went out.', wrong: 'Although it was raining, but we went out.', note: 'although 不能与 but 同时使用' },
                        { correct: 'Hard as he tried, he failed.', wrong: 'As hard he tried, he failed.', note: 'as 引导让步状语从句需倒装（adj/adv + as + 主语 + 谓语）' },
                        { correct: 'Where there is a will, there is a way.', wrong: 'Where there has a will, there is a way.', note: 'there be 句型在从句中也遵循同样规则' }
                    ],
                    tips: ['although/though 不与 but 连用；because 不与 so 连用', 'no matter wh- = whoever/whatever/whenever/wherever/however']
                },
                {
                    id: 'clause_conditional',
                    name: '条件句与虚拟语气',
                    level: 'B2',
                    description: '真实条件句与非真实条件句（虚拟语气）的完整体系。',
                    rules: [
                        { title: '零条件句（真实条件）', content: 'If + 一般现在时, 一般现在时。表示客观事实或普遍真理。', formula: 'If you heat ice, it melts.' },
                        { title: '第一类条件句（真实可能）', content: 'If + 一般现在时, will + 动词原形。表示很可能实现的假设。', formula: 'If it rains, I will stay home.' },
                        { title: '第二类条件句（虚拟-现在）', content: 'If + 一般过去时, would/could/might + 动词原形。表示与现在事实相反的假设。be 统一用 were。', formula: 'If I were you, I would accept it.' },
                        { title: '第三类条件句（虚拟-过去）', content: 'If + 过去完成时(had done), would/could/might + have done。表示与过去事实相反的假设。', formula: 'If I had known, I would have told you.' },
                        { title: '混合条件句', content: '从句指过去(had done)，主句指现在(would do)；或反之。', formula: 'If you had studied harder, you would pass the exam now.' },
                        { title: 'if 的省略与倒装', content: '正式文体中可省略 if，将 had/were/should 提到主语前形成倒装。', formula: 'Were I you, I would go. (= If I were you...) / Had I known...' },
                        { title: '其他虚拟语气形式', content: 'wish + 过去时(与现在相反)/过去完成时(与过去相反)；suggest/order/demand that + (should) + 原形；It is necessary that + (should) + 原形。', formula: '' }
                    ],
                    examples: [
                        { correct: 'If I were a bird, I could fly freely.', wrong: 'If I was a bird, I could fly freely.', note: '虚拟语气中 be 动词统一用 were' },
                        { correct: 'Had I known the truth, I would have acted differently.', wrong: 'If I had knew the truth, I would have acted differently.', note: 'if 省略时需倒装；know 的过去分词是 known' },
                        { correct: 'I wish I spoke French fluently.', wrong: 'I wish I speak French fluently.', note: 'wish 后接虚拟语气，wish + 过去时表对现在的愿望' }
                    ],
                    tips: ['第二类条件句中 "I were" 是标准形式，口语中 "I was" 也常见但不规范', 'suggest 后的 that 从句中 should 可省略，这是虚拟语气的重要考点']
                }
            ]
        },
        {
            id: 'cat_agreement',
            name: '一致性与搭配 (Agreement)',
            icon: '&#8801;',
            children: [
                {
                    id: 'agree_subject_verb',
                    name: '主谓一致',
                    level: 'A2',
                    description: '主语和谓语动词在人称和数上保持一致的规则。',
                    rules: [
                        { title: '基本原则', content: '单数主语配单数动词，复数主语配复数动词。', formula: 'He likes apples. / They like apples.' },
                        { title: '就近原则', content: 'neither...nor..., either...or..., not only...but also... 连接主语时，谓语与最近的主语一致。', formula: 'Neither the teacher nor the students are here.' },
                        { title: '就远原则', content: 'A together with / along with / as well as / besides / except / including + B 作主语时，谓语与 A 一致。', formula: 'The teacher together with his students is coming.' },
                        { title: '集合名词', content: '强调整体时用单数(family/team/class/group)；强调成员个体时可用复数。', formula: 'The team is strong. / The team are taking showers.' },
                        { title: '特殊量词', content: 'a number of(许多) + 复名 + 复动；the number of(...的数量) + 复名 + 单动。', formula: '' },
                        { title: 'each/every/no 构成的主语', content: 'each of / every / everyone / everybody / everything / nobody 作主语时，谓语用单数。', formula: 'Everyone is here. / Each of us has a book.' }
                    ],
                    examples: [
                        { correct: 'Either you or I am wrong.', wrong: 'Either you or I are wrong.', note: '就近原则，靠近谓语的是 I，故用 am' },
                        { correct: 'Mathematics is my favorite subject.', wrong: 'Mathematics are my favorite subject.', note: '以 -ics 结尾的学科名称作主语时视为单数' },
                        { correct: 'The police are searching for the suspect.', wrong: 'The police is searching for the suspect.', note: 'police/people/cattle 总是复数' }
                    ],
                    tips: ['news, physics, politics, economics 以 -s 结尾但为单数', 'one of + 复数名词 + 单数谓语']
                },
                {
                    id: 'agree_articles',
                    name: '冠词用法',
                    level: 'A1',
                    description: '不定冠词(a/an)、定冠词(the)和零冠词的使用规则。',
                    rules: [
                        { title: '不定冠词 a/an', content: '表示"一个"，泛指某人或某物。a 用于辅音音素前，an 用于元音音素前。', formula: 'a book, an apple, an hour (h不发音), a university (j发辅音)' },
                        { title: '定冠词 the', content: '表示特指（双方都知道的人/事物）、独一无二的事物、上文提到过的事物、最高级/序数词前。', formula: 'the sun, the moon, the first, the best' },
                        { title: '零冠词的情况', content: '泛指的复数名词/不可数名词；三餐、球类运动、学科名称前；by + 交通工具；称呼/头衔/专有名词前。', formula: 'play football, have breakfast, by bus, Doctor Li' },
                        { title: '固定搭配中的冠词', content: 'in the morning, on the other hand, all of a sudden, tell the truth, in a hurry 等。', formula: '' },
                        { title: 'a/an 与 one 的区别', content: 'a/an 强调类别（任何一个）；one 强调数量（只有一个）。', formula: '' }
                    ],
                    examples: [
                        { correct: 'She is an honest girl.', wrong: 'She is a honest girl.', note: 'honest 中 h 不发音，以元音音素开头' },
                        { correct: '___ moon is bright tonight. → The', wrong: 'A moon is bright tonight.', note: '世界上独一无二的物体前用 the' },
                        { correct: 'He plays ___ piano well. → the', wrong: 'He plays piano well.', note: '乐器名称前必须加 the' }
                    ],
                    tips: ['European 发 /j/ 音素（辅音），所以用 a European', 'university 中 u 发 /j/ 音素，用 a university']
                },
                {
                    id: 'agree_prepositions',
                    name: '常用介词辨析',
                    level: 'B1',
                    description: '易混淆介词的详细辨析和固定搭配。',
                    rules: [
                        { title: '时间介词 at / in / on', content: 'at: 具体时刻(at 6 o\'clock); in: 年/月/季节/上午下午(in 2024, in July, in the morning); on: 具体日期/星期/特定上午下午(on Monday, on July 1st, on Sunday morning)', formula: '' },
                        { title: '地点介词 at / in / on', content: 'at: 小地点(at the bus stop); in: 大范围(in China, in the room); on: 接触面(on the table, on the wall)', formula: '' },
                        { title: 'between / among / amid', content: 'between: 两者之间；among: 三者及以上之中；amid: 在...中间（正式用语）。', formula: '' },
                        { title: 'besides / except / except for', content: 'besides: 除...之外还有（包括在内）；except: 除...之外（不包括）；except for: 除...之外（用于修正前面的说法）。', formula: '' },
                        { title: '常用动词+介词搭配', content: 'look at/for/after/up; wait for; depend on/refer to/listen to/think about/of; agree with/on/to; differ from/in', formula: '' }
                    ],
                    examples: [
                        { correct: 'He arrived in London on Monday morning at 9 o\'clock.', wrong: 'He arrived at London in Monday morning in 9 o\'clock.', note: '大城市用 in，具体上午用 on，具体时刻用 at' },
                        { correct: 'Everyone passed the exam except Tom.', wrong: 'Everyone passed the exam besides Tom.', note: 'except 排除，besides 包含' },
                        { correct: 'The composition is good except for some spelling mistakes.', wrong: 'The composition is good except some spelling mistakes.', note: '修正前面整体评价用 except for' }
                    ],
                    tips: ['in the corner(内部角落) vs on the corner(外部角落)', 'in the wall(镶嵌) vs on the wall(表面悬挂)']
                }
            ]
        },
        {
            id: 'cat_non_finite',
            name: '非谓语动词 (Non-finite Verbs)',
            icon: '&#8734;',
            children: [
                {
                    id: 'nf_gerund',
                    name: '动名词 (Gerund)',
                    level: 'B1',
                    description: 'V-ing 形式具有名词性质，可作主语、宾语、表语等。',
                    rules: [
                        { title: '作主语', content: '动名词作主语表示抽象的一般性行为。', formula: 'Swimming is good exercise. / Reading books broadens our mind.' },
                        { title: '作宾语', content: '常见接动名词作宾语的动词：enjoy, finish, avoid, mind, practice, suggest, consider, imagine, admit, deny, keep, risk 等。', formula: 'I enjoy reading. / He avoids driving in rush hour.' },
                        { title: '作表语', content: '说明主语的内容（与现在进行时区分：进行时表正在进行的动作）。', formula: 'My hobby is swimming. (我的爱好是游泳)' },
                        { title: '作定语', content: '表示用途。', formula: 'a sleeping car (卧铺车), a walking stick (手杖)' },
                        { title: '常见搭配', content: 'be busy doing, be worth doing, can\'t help doing, feel like doing, look forward to doing, spend time (in) doing, have difficulty/trouble (in) doing', formula: '' }
                    ],
                    examples: [
                        { correct: 'Would you mind opening the window?', wrong: 'Would you mind to open the window?', note: 'mind 后接动名词' },
                        { correct: 'He gave up smoking last year.', wrong: 'He gave up to smoke last year.', note: 'give up 后接动名词' },
                        { correct: 'The movie is worth watching.', wrong: 'The movie is worth to watch.', note: 'worth 后接动名词主动形式表被动含义' }
                    ],
                    tips: ['stop to do (停下来去做另一件事) vs stop doing (停止正在做的事)', 'remember to do (记得要去做) vs remember doing (记得做过)']
                },
                {
                    id: 'nf_infinitive',
                    name: '不定式 (Infinitive)',
                    level: 'B1',
                    description: 'to + 动词原形，具有名词、形容词、副词的性质。',
                    rules: [
                        { title: '作主语', content: '常用 it 作形式主语，不定式后置。', formula: 'To err is human. / It is important to learn English.' },
                        { title: '作宾语', content: '常见接不定式的动词：want, hope, decide, expect, promise, refuse, offer, agree, plan, manage, pretend, afford, fail 等。', formula: 'I decided to go. / He promised to help me.' },
                        { title: '作宾补', content: 'tell/ask/want/expect/allow/encourage/invite sb. to do sth.; 感官动词(see/watch/notice/observe/hear/listen to) + sb. do/doing/done', formula: '' },
                        { title: '作定语', content: '修饰名词，置于名词之后。', formula: 'I have a lot of work to do. / He is the first person to arrive.' },
                        { title: '作结果状语', content: 'only to do (出乎意料的结果); enough/sufficiently/too...to...(太...以至于); so...as to...(如此...以至于)', formula: '' },
                        { title: '不带 to 的不定式', content: '使役动词(make/let/have) + sb. do; 感官动词 + sb. do; had better/would rather/why not + do; 在 but/except 前有 do 时', formula: '' }
                    ],
                    examples: [
                        { correct: 'I was made to finish the work.', wrong: 'I was made finish the work.', note: '被动语态中 make 后的不定式要带 to' },
                        { correct: 'The box is too heavy for me to lift.', wrong: 'The box is too heavy for me lifting.', note: 'too...to... 结构中使用不定式' },
                        { correct: 'He did nothing but complain.', wrong: 'He did nothing but to complain.', note: 'but 前有 do 时，后面省略 to' }
                    ],
                    tips: ['advise/allow/permit/forbid + doing (通用) / + sb. to do (针对特定人)', '某些动词后既可接 to do 也可接 doing，但含义不同']
                },
                {
                    id: 'nf_participle',
                    name: '分词 (Participle)',
                    level: 'B2',
                    description: '现在分词(V-ing)和过去分词(V-ed)的用法。',
                    rules: [
                        { title: '现在分词 (V-ing)', content: '表主动、进行。作定语(前置)、状语(时间/原因/条件/伴随/结果)、补语。', formula: 'a sleeping baby, Walking along the street, I met him.' },
                        { title: '过去分词 (V-ed)', content: '表被动、完成。作定语(前置/后置)、状语、补语。', formula: 'a broken glass, Written in 1980, the book is still popular.' },
                        { title: '独立主格结构', content: '名词/代词 + 分词短语，在句中作状语，逻辑主语与主句主语不同时使用。', formula: 'Weather permitting, we will go hiking. / The work done, we went home.' },
                        { title: 'with 复合结构', content: 'with + 宾语 + 宾补(分词/形容词/副词/介词短语/不定式)', formula: 'With the light on, he fell asleep. / With so much work to do, he can\'t leave.' },
                        { title: '分词作状语的原则', content: '分词的逻辑主语应与句子的主语一致。如果不一致，则需改写为状语从句或使用独立主格。', formula: '' }
                    ],
                    examples: [
                        { correct: 'Seen from the hill, the city looks beautiful.', wrong: 'Seeing from the hill, the city looks beautiful.', note: 'city 被"看"，用过去分词表被动' },
                        { correct: 'Not knowing his address, I couldn\'t write to him.', wrong: 'Don\'t know his address, I couldn\'t write to him.', note: '否定分词 Not 放在分词前面' },
                        { correct: 'There being nothing to do, we went home.', wrong: 'Being nothing to do, we went home.', note: 'there be 的独立主格形式为 There being' }
                    ],
                    tips: ['悬垂分词(Dangling Participle)是常见错误：确保分词逻辑主语与句子主语一致', '过去分词作定语时，单个词前置，短语后置']
                }
            ]
        },
        {
            id: 'cat_voice',
            name: '语态与特殊句式 (Voice & Special Structures)',
            icon: '&#8635;',
            children: [
                {
                    id: 'voice_passive',
                    name: '被动语态',
                    level: 'B1',
                    description: '主语是动作承受者的语态形式。',
                    rules: [
                        { title: '基本构成', content: 'be + 过去分词。时态通过 be 的变化来体现。', formula: 'am/is/are done (一般现在) / was/were done (一般过去) / will be done (一般将来)' },
                        { title: '各时态被动形式', content: '进行时: be being done; 完成时: have/has/had been done; 含情态动词: 情态动词 + be done', formula: '' },
                        { title: '不及物动词无被动', content: 'happen, occur, take place, break out, disappear, appear, exist, belong to, remain, last 等不及物动词没有被动语态。', formula: '' },
                        { title: '系动词无被动', content: 'look, sound, smell, taste, feel, seem, appear, become, turn, grow, keep, stay 等系动词没有被动语态。', formula: '' },
                        { title: 'get 型被动语态', content: 'get + 过去分词，多用于口语，强调动作的发生而非状态。', formula: 'He got hurt yesterday. / Don\'t get caught!' }
                    ],
                    examples: [
                        { correct: 'English is spoken in many countries.', wrong: 'English speaks in many countries.', note: 'English 是 speak 的承受者，用被动' },
                        { correct: 'The work must be finished by Friday.', wrong: 'The work must finish by Friday.', note: '情态动词被动：情态动词 + be + 过去分词' },
                        { correct: 'Great changes have taken place in my hometown.', wrong: 'Great changes have been taken place in my hometown.', note: 'take place 是不及物短语，无被动' }
                    ],
                    tips: ['sell, wash, wear, read 等动词用主动形式表被动含义（主语通常是物）', 'need/require/want/ deserve + doing = to be done']
                },
                {
                    id: 'special_inversion',
                    name: '倒装句',
                    level: 'C1',
                    description: '因语法需要或修辞效果而改变正常语序的句型。',
                    rules: [
                        { title: '全部倒装', content: '谓语动词完全置于主语之前。用于：here/there/now/then + vi; 方位副词(in/out/up/down)+ vi; 表语/分词置于句首。', formula: 'Here comes the bus. / Out rushed the children.' },
                        { title: '部分倒装', content: '助动词/情态动词/be 动词置于主语之前，实义动词位置不变。', formula: '' },
                        { title: '否定副词置于句首', content: 'never, seldom, hardly, scarcely, barely, rarely, little, by no means, in no case, at no time 等置于句首时，主句部分倒装。', formula: 'Never have I seen such a beautiful sunset.' },
                        { title: '"Only + 状语"置于句首', content: 'Only + 副词/介词短语/状语从句 位于句首时，主句部分倒装。', formula: 'Only then did I realize my mistake.' },
                        { title: 'So/Neither/Nor 开头', content: 'So + be/助/情 + 主语 (肯定)；Neither/Nor + be/助/情 + 主语 (否定)。表示"也/也不"。', formula: '—I like music. —So do I.' },
                        { title: 'as/though 引导让步倒装', content: '形容词/名词/副词/动词 + as + 主语 + 谓语。', formula: 'Child as he is, he knows a lot. / Try as he might, he failed.' }
                    ],
                    examples: [
                        { correct: 'Never before have I seen such a thing.', wrong: 'Never before I have seen such a thing.', note: '否定副词置于句首需部分倒装' },
                        { correct: 'Only when he came did I tell him the truth.', wrong: 'Only when he came I told him the truth.', note: 'Only + 从句置于句首，主句倒装' },
                        { correct: 'Hardly had I arrived when the phone rang.', wrong: 'Hardly I had arrived when the phone rang.', note: 'hardly...when 结构中 hardly 置于句首需倒装' }
                    ],
                    tips: ['not until 置于句首时，主句倒装(not until 部分不倒装)', 'so...that 结构中 so + adj/adv 置于句首时主句倒装']
                },
                {
                    id: 'special_emphasis',
                    name: '强调句型',
                    level: 'B2',
                    description: '用于强调句子中某个成分的特殊句型。',
                    rules: [
                        { title: 'It is/was...that/who 强调句', content: 'It is/was + 被强调部分 + that/who + 其他部分。可以强调除谓语外的任何成分。', formula: 'It was Tom that/who broke the window.' },
                        { title: '判断方法', content: '去掉 It is/was...that/who 后，句子仍成立则为强调句。', formula: '' },
                        { title: '强调时间/地点/原因时', content: '即使被强调的是时间/地点/原因，仍然用 that（不用 when/where/because）。', formula: 'It was in 1990 that I met her. (不是 when)' },
                        { title: '强调句的一般疑问句', content: 'Is/Was it + 被强调部分 + that...? 特殊疑问句：Wh- is/was it that...?', formula: '' },
                        { title: 'not until 的强调句', content: 'It was not until...that...(不是直到...才...)。', formula: 'It was not until midnight that he finished his work.' },
                        { title: 'do/does/did 强调谓语', content: '用于一般现在时/过去时的肯定句中加强语气（翻译为"的确/确实"）。', formula: 'I do love you! / He did tell me the truth!' }
                    ],
                    examples: [
                        { correct: 'It was in the park that I met her.', wrong: 'It was in the park where I met her.', note: '强调地点时仍用 that' },
                        { correct: 'Is it from Canada that you come?', wrong: 'Is it from Canada do you come?', note: '强调句的疑问形式' },
                        { correct: 'I did finish the homework!', wrong: 'I finished the homework!', note: 'did 强调确实完成了（后者只是陈述事实）' }
                    ],
                    tips: ['强调句中被强调的是人时可用 who 替代 that', '强调谓语只能用 do/does/did，不能用强调句型']
                }
            ]
        },
        {
            id: 'cat_special',
            name: '特殊语法点 (Special Grammar Points)',
            icon: '&#9733;',
            children: [
                {
                    id: 'sp_reported_speech',
                    name: '直接引语与间接引语',
                    level: 'B1',
                    description: '转述他人话语时的语法变化规则。',
                    rules: [
                        { title: '时态变化(Backshift)', content: '一般现在时→一般过去时；一般过去时→过去完成时；现在完成时→过去完成时；一般将来时→过去将来时；can→could; may→might; must→had to', formula: '' },
                        { title: '不变的情况', content: '客观真理/谚语不变时态；当地所说的话与转述同时发生时不变。', formula: '' },
                        { title: '人称变化', content: '根据逻辑调整人称（一随主，二随宾，三不变）。', formula: '' },
                        { title: '时间/地点状语变化', content: 'now→then; today→that day; tomorrow→the next day; yesterday→the day before; here→there; this→that; these→those', formula: '' },
                        { title: '指示代词变化', content: 'this→that; these→those', formula: '' },
                        { title: '祈使句的转述', content: 'tell/ask/order sb. (not) to do sth.', formula: '' }
                    ],
                    examples: [
                        { correct: 'He said that he was tired.', wrong: 'He said that he is tired.', note: '转述时时态向后推一步(backshift)' },
                        { correct: 'She asked me if/whether I could help her.', wrong: 'She asked me if/whether I can help her.', note: 'can 变为 could' },
                        { correct: 'The teacher told us not to be late.', wrong: 'The teacher told us don\'t be late.', note: '祈使句否定转述为 tell sb. not to do' }
                    ],
                    tips: ['如果转述者在原地转述，here/there 可以不变', 'said to sb. → told sb.']
                },
                {
                    id: 'sp_comparison',
                    name: '比较等级',
                    level: 'A2',
                    description: '形容词和副词的原级、比较级、最高级的构成与用法。',
                    rules: [
                        { title: '比较级构成', content: '单音节词 + er; 多音节词 more + adj; 不规则变化(good-better-best, bad-worse-worst, many/more-most, little-less-least, far-farther/further-farthest/furthest)', formula: '' },
                        { title: '比较级句型', content: 'A + 比较级 + than + B; 比较级 + and + 比较级(越来越...); the + 比较级..., the + 比较级...(越...越...)', formula: '' },
                        { title: '比较级修饰语', content: 'much/far/a lot/even/still/a bit/a little/rather + 比较级', formula: '' },
                        { title: '倍数表达法', content: 'A is 倍数 + as + 原级 + as B; A is 倍数 + 比较级 + than B; A is 倍数 + the + 名词(size/length/height) + of B', formula: '' },
                        { title: '最高级用法', content: 'the + 最高级 + 比较范围(of/in); one of the + 最高级 + 复数名词', formula: '' },
                        { title: '同级比较', content: 'as + 原 + as(肯定); not as/so + 原 + as(否定); 倍数 + as + 原 + as', formula: '' }
                    ],
                    examples: [
                        { correct: 'The weather is getting colder and colder.', wrong: 'The weather is getting more cold and more cold.', note: '单音节词比较级重复表示递进' },
                        { correct: 'The more you read, the more you know.', wrong: 'The more you read, the more you will know.', note: 'the more..., the more... 固定结构' },
                        { correct: 'This room is three times as large as that one.', wrong: 'This room is three times larger than that one.', note: '两种倍数表达方式均正确，语义略有差异' }
                    ],
                    tips: ['比较对象必须对等（同类事物才能比较）', 'elder/eldest 用于家庭成员间的长幼排序']
                },
                {
                    id: 'sp_conjunctions',
                    name: '连词详解',
                    level: 'B1',
                    description: '各类连词的用法和常见搭配。',
                    rules: [
                        { title: '并列连词', content: 'and(和), but(但是), or(或者/否则), so(所以), for(因为), nor(也不), yet(然而), both...and..., either...or..., neither...nor..., not only...but also...', formula: '' },
                        { title: '从属连词 - 时间', content: 'when(当...时候), while(而/当...时候), as(一边...一边/随着), before(在...前), after(在...后), since(自从), until/till(直到), once(一旦), as soon as(一...就)', formula: '' },
                        { title: '从属连词 - 条件', content: 'if(如果), unless(除非), as long as(只要), in case(以防), on condition that(条件是), provided/providing that(假如)', formula: '' },
                        { title: '从属连词 - 让步', content: 'although/though(虽然), even if/though(即使), while(尽管), whereas(然而/却), no matter wh-(无论)', formula: '' },
                        { title: '从属连词 - 原因', content: 'because(因为), since/as(既然/由于), now that(既然), seeing that(鉴于), considering that(考虑到)', formula: '' },
                        { title: '从属连词 - 结果/目的', content: 'so that(以便/结果), such...that(如此...以至于), in order that(为了), lest(以免)', formula: '' }
                    ],
                    examples: [
                        { correct: 'Hurry up, or you will miss the bus.', wrong: 'Hurry up, and you will miss the bus.', note: 'or 表否则（警告意味）' },
                        { correct: 'Both Tom and Jerry are clever.', wrong: 'Both Tom and Jerry is clever.', note: 'both...and... 连接并列主语时谓语用复数' },
                        { correct: 'Not only does he speak English, but he also speaks French.', wrong: 'Not only he speaks English, but he also speaks French.', note: 'not only 置于句首时前半句倒装' }
                    ],
                    tips: ['so 不能与 because 连用（但 so that 可以）', 'while 作并列连词时表前后对比']
                }
            ]
        }
    ];

    /* ======================== 工具函数 ======================== */

    /**
     * 获取容器元素
     * @returns {HTMLElement}
     */
    function getContainer() {
        var el = document.getElementById(containerId);
        if (!el) {
            el = document.createElement('div');
            el.id = containerId;
            document.body.appendChild(el);
        }
        return el;
    }

    /**
     * HTML 转义
     * @param {string} str
     * @returns {string}
     */
    function escapeHTML(str) {
        if (typeof str !== 'string') return '';
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    /**
     * 跨浏览器事件绑定
     */
    function addEvent(el, type, handler) {
        if (el.addEventListener) el.addEventListener(type, handler);
        else if (el.attachEvent) el.attachEvent('on' + type, handler);
    }

    /**
     * 根据难度获取颜色
     * @param {string} level
     * @returns {string}
     */
    function getLevelColor(level) {
        var colors = {
            'A1': '#27ae60', 'A2': '#2ecc71',
            'B1': '#3498db', 'B2': '#2980b9',
            'C1': '#9b59b6', 'C2': '#8e44ad'
        };
        return colors[level] || '#95a5a6';
    }

    /**
     * 扁平化遍历所有主题节点
     * @param {Array} nodes - 节点数组
     * @returns {Array} 所有叶子节点
     */
    function flattenTopics(nodes) {
        var result = [];
        for (var i = 0; i < nodes.length; i++) {
            if (nodes[i].children && nodes[i].children.length > 0) {
                result = result.concat(flattenTopics(nodes[i].children));
            } else {
                result.push(nodes[i]);
            }
        }
        return result;
    }

    /**
     * 根据ID查找主题节点
     * @param {string} id - 主题 ID
     * @param {Array} [nodes] - 搜索范围
     * @returns {Object|null}
     */
    function findTopicById(id, nodes) {
        nodes = nodes || grammarData;
        for (var i = 0; i < nodes.length; i++) {
            if (nodes[i].id === id) return nodes[i];
            if (nodes[i].children) {
                var found = findTopicById(id, nodes[i].children);
                if (found) return found;
            }
        }
        return null;
    }

    /**
     * 高亮搜索关键词
     * @param {string} text - 原始文本
     * @param {string} keyword - 关键词
     * @returns {string} 高亮后的 HTML
     */
    function highlightKeyword(text, keyword) {
        if (!keyword || !config.highlightMatches) return escapeHTML(text);
        var escaped = escapeHTML(text);
        var regex = new RegExp('(' + keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
        return escaped.replace(regex, '<mark class="gr-search-highlight">$1</mark>');
    }

    /* ======================== 视图渲染方法 ======================== */

    /**
     * 渲染指定视图
     * @param {string} [viewName] - 视图名称
     * @param {string} [customContainerId] - 自定义容器 ID
     */
    function render(viewName, customContainerId) {
        if (customContainerId) containerId = customContainerId;
        if (viewName) currentView = viewName;

        var container = getContainer();

        switch (currentView) {
            case 'tree':
                container.innerHTML = buildTreeView();
                bindTreeEvents();
                break;
            case 'detail':
                container.innerHTML = buildDetailView();
                bindDetailEvents();
                break;
            case 'search':
                container.innerHTML = buildSearchView();
                bindSearchEvents();
                break;
            case 'bookmarks':
                container.innerHTML = buildBookmarksView();
                bindBookmarksEvents();
                break;
            case 'quickref':
                container.innerHTML = buildQuickRefView();
                bindQuickRefEvents();
                break;
            default:
                container.innerHTML = buildTreeView();
                bindTreeEvents();
        }
    }

    /**
     * 构建导航栏 HTML
     * @returns {string}
     */
    function buildNavBar() {
        var html = '<nav class="gr-navbar">';
        html += '<button class="gr-nav-btn ' + (currentView === 'tree' ? 'active' : '') + '" onclick="GrammarReference.render(\'tree\')">目录</button>';
        html += '<button class="gr-nav-btn ' + (currentView === 'search' ? 'active' : '') + '" onclick="GrammarReference.render(\'search\')">搜索</button>';
        html += '<button class="gr-nav-btn ' + (currentView === 'bookmarks' ? 'active' : '') + '" onclick="GrammarReference.render(\'bookmarks\')">书签</button>';
        html += '<button class="gr-nav-btn ' + (currentView === 'quickref' ? 'active' : '') + '" onclick="GrammarReference.render(\'quickref\')">速查表</button>';

        // 搜索框（始终可见）
        html += '<div class="gr-search-box-inline">';
        html += '<input type="text" class="gr-search-input-inline" id="gr-search-inline" placeholder="搜索语法..." ';
        html += 'value="' + escapeHTML(searchKeyword) + '" ';
        html += 'onkeydown="if(event.keyCode===13){GrammarReference.search(this.value)}" />';
        html += '<button class="gr-search-btn-inline" onclick="GrammarReference.search(document.getElementById(\'gr-search-inline\').value)">&#128269;</button>';
        html += '</div>';

        html += '</nav>';
        return html;
    }

    /* ======================== 目录树视图 ======================== */

    /**
     * 构建目录树视图
     * @returns {string}
     */
    function buildTreeView() {
        var html = '<div class="gr-reference-wrapper">';
        html += buildNavBar();

        html += '<div class="gr-tree-container">';
        html += '<h2 class="gr-page-title">语法知识目录</h2>';
        html += '<p class="gr-page-desc">点击展开分类，选择感兴趣的语法主题查看详细说明。</p>';

        html += '<div class="gr-tree">';
        for (var i = 0; i < grammarData.length; i++) {
            html += buildCategoryNode(grammarData[i], 0);
        }
        html += '</div>'; // gr-tree

        // 书签快捷入口
        var bookmarkCount = Object.keys(bookmarks).length;
        if (bookmarkCount > 0) {
            html += '<div class="gr-bookmark-entry">';
            html += '<span class="gr-bookmark-icon">&#9733;</span>';
            html += '<span>你有 <strong>' + bookmarkCount + '</strong> 个书签 </span>';
            html += '<button class="gr-link-btn" onclick="GrammarReference.render(\'bookmarks\')">查看书签</button>';
            html += '</div>';
        }

        html += '</div>'; // gr-tree-container
        html += '</div>'; // wrapper

        return html;
    }

    /**
     * 构建分类节点（递归）
     * @param {Object} node - 节点数据
     * @param {number} depth - 嵌套深度
     * @returns {string}
     */
    function buildCategoryNode(node, depth) {
        var isExpanded = expandedCategories[node.id] !== false; // 默认展开
        var hasChildren = node.children && node.children.length > 0;

        var html = '<div class="gr-tree-node" data-id="' + node.id + '">';

        // 分类标题行
        html += '<div class="gr-node-header';
        if (depth === 0) html += ' gr-root-category';
        html += '" onclick="GrammarReference.toggleNode(\'' + node.id + '\')">';

        // 展开/折叠箭头
        if (hasChildren) {
            html += '<span class="gr-toggle-icon">' + (isExpanded ? '&#9660;' : '&#9654;') + '</span>';
        } else {
            html += '<span class="gr-toggle-icon gr-toggle-empty"></span>';
        }

        // 图标
        if (node.icon) {
            html += '<span class="gr-node-icon">' + node.icon + '</span>';
        }

        // 名称
        html += '<span class="gr-node-name">' + escapeHTML(node.name) + '</span>';

        // 难度标签（叶子节点）
        if (node.level && !hasChildren) {
            html += '<span class="gr-level-tag" style="background:' + getLevelColor(node.level) + '">' + node.level + '</span>';
        }

        // 书签标记
        if (bookmarks[node.id]) {
            html += '<span class="gr-bookmarked-star">&#9733;</span>';
        }

        html += '</div>'; // header

        // 子节点
        if (hasChildren && isExpanded) {
            html += '<div class="gr-node-children">';
            for (var i = 0; i < node.children.length; i++) {
                html += buildCategoryNode(node.children[i], depth + 1);
            }
            html += '</div>';
        }

        html += '</div>'; // node
        return html;
    }

    /**
     * 切换节点展开/折叠
     * @param {string} nodeId - 节点 ID
     */
    function toggleNode(nodeId) {
        var node = findTopicById(nodeId);
        if (!node) return;

        var hasChildren = node.children && node.children.length > 0;

        if (hasChildren) {
            // 切换分类展开
            expandedCategories[nodeId] = !expandedCategories[nodeId];
            render('tree');
        } else {
            // 叶子节点 -> 进入详情
            currentTopicId = nodeId;
            render('detail');
        }
    }

    /**
     * 绑定目录树事件
     */
    function bindTreeEvents() {
        // 目录树的点击已在 inline onclick 中处理
    }

    /* ======================== 详情视图 ======================== */

    /**
     * 构建详情视图
     * @returns {string}
     */
    function buildDetailView() {
        var topic = findTopicById(currentTopicId);
        if (!topic) {
            return '<div class="gr-not-found"><h3>未找到该语法主题</h3>' +
                '<button class="gr-btn gr-btn-primary" onclick="GrammarReference.render(\'tree\')">返回目录</button></div>';
        }

        var html = '<div class="gr-reference-wrapper">';
        html += buildNavBar();

        html += '<div class="gr-detail-container">';

        // 返回按钮 + 书签按钮
        html += '<div class="gr-detail-toolbar">';
        html += '<button class="gr-back-btn" onclick="GrammarReference.render(\'tree\')">&laquo; 返回目录</button>';
        var isBookmarked = !!bookmarks[currentTopicId];
        html += '<button class="gr-bookmark-btn ' + (isBookmarked ? 'bookmarked' : '') + '" ';
        html += 'onclick="GrammarReference.toggleBookmark(\'' + currentTopicId + '\')">';
        html += (isBookmarked ? '&#9733; 已收藏' : '&#9734; 加入书签');
        html += '</button>';
        html += '</div>';

        // 标题区
        html += '<header class="gr-detail-header">';
        html += '<h1 class="gr-detail-title">' + escapeHTML(topic.name) + '</h1>';
        if (topic.level) {
            html += '<span class="gr-level-badge-large" style="background:' + getLevelColor(topic.level) + '">' + topic.level + '</span>';
        }
        if (topic.description) {
            html += '<p class="gr-detail-desc">' + escapeHTML(topic.description) + '</p>';
        }
        html += '</header>';

        // 规则列表
        if (topic.rules && topic.rules.length > 0) {
            html += '<section class="gr-rules-section"><h2 class="gr-section-title">语法规则</h2>';
            for (var r = 0; r < topic.rules.length; r++) {
                var rule = topic.rules[r];
                html += '<div class="gr-rule-card">';
                html += '<h3 class="gr-rule-title">' + escapeHTML(rule.title) + '</h3>';
                if (rule.content) {
                    html += '<p class="gr-rule-content">' + escapeHTML(rule.content) + '</p>';
                }
                if (rule.formula) {
                    html += '<div class="gr-formula">' + escapeHTML(rule.formula) + '</div>';
                }
                html += '</div>';
            }
            html += '</section>';
        }

        // 例句展示（正误对比）
        if (topic.examples && topic.examples.length > 0) {
            html += '<section class="gr-examples-section"><h2 class="gr-section-title">正误对比例句</h2>';
            for (var e = 0; e < topic.examples.length; e++) {
                var ex = topic.examples[e];
                html += '<div class="gr-example-item">';
                // 正确例句
                html += '<div class="gr-example-row gr-example-correct">';
                html += '<span class="gr-example-label correct">&#10004; 正确</span>';
                html += '<code class="gr-example-code">' + escapeHTML(ex.correct) + '</code>';
                html += '</div>';
                // 错误例句
                if (ex.wrong) {
                    html += '<div class="gr-example-row gr-example-wrong">';
                    html += '<span class="gr-example-label wrong">&#10006; 错误</span>';
                    html += '<code class="gr-example-code">' + escapeHTML(ex.wrong) + '</code>';
                    html += '</div>';
                }
                // 说明
                if (ex.note) {
                    html += '<p class="gr-example-note">' + escapeHTML(ex.note) + '</p>';
                }
                html += '</div>'; // item
            }
            html += '</section>';
        }

        // 学习提示
        if (topic.tips && topic.tips.length > 0) {
            html += '<section class="gr-tips-section"><h2 class="gr-section-title">学习提示</h2><ul class="gr-tips-list">';
            for (var t = 0; t < topic.tips.length; t++) {
                html += '<li>' + escapeHTML(topic.tips[t]) + '</li>';
            }
            html += '</ul></section>';
        }

        // 导航：上一个/下一个主题
        var navLinks = buildDetailNavigation(topic);
        if (navLinks) {
            html += '<nav class="gr-detail-nav">' + navLinks + '</nav>';
        }

        html += '</div>'; // detail-container
        html += '</div>'; // wrapper

        return html;
    }

    /**
     * 构建详情页面的上下导航
     * @param {Object} currentTopic - 当前主题
     * @returns {string}
     */
    function buildDetailNavigation(currentTopic) {
        var flatTopics = flattenTopics(grammarData);
        var currentIndexInFlat = -1;
        for (var i = 0; i < flatTopics.length; i++) {
            if (flatTopics[i].id === currentTopic.id) {
                currentIndexInFlat = i;
                break;
            }
        }

        if (currentIndexInFlat === -1) return '';

        var html = '';

        if (currentIndexInFlat > 0) {
            var prev = flatTopics[currentIndexInFlat - 1];
            html += '<button class="gr-nav-topic prev" onclick="GrammarReference.showTopic(\'' + prev.id + '\')">';
            html += '&laquo; ' + escapeHTML(prev.name);
            html += '</button>';
        }

        if (currentIndexInFlat < flatTopics.length - 1) {
            var next = flatTopics[currentIndexInFlat + 1];
            html += '<button class="gr-nav-topic next" onclick="GrammarReference.showTopic(\'' + next.id + '\')">';
            html += escapeHTML(next.name) + ' &raquo;';
            html += '</button>';
        }

        return html;
    }

    /**
     * 显示指定主题的详情
     * @param {string} topicId - 主题 ID
     */
    function showTopic(topicId) {
        currentTopicId = topicId;
        render('detail');

        if (callbacks.onTopicSelect) {
            callbacks.onTopicSelect(findTopicById(topicId));
        }
    }

    /**
     * 绑定详情页事件
     */
    function bindDetailEvents() {
        // 详情页的事件主要通过 inline onclick 处理
    }

    /* ======================== 搜索视图 ======================== */

    /**
     * 执行搜索
     * @param {string} keyword - 搜索关键词
     */
    function search(keyword) {
        searchKeyword = (keyword || '').trim();
        currentView = 'search';

        if (!searchKeyword) {
            render('tree');
            return;
        }

        render('search');

        if (callbacks.onSearch) {
            callbacks.onSearch(searchKeyword);
        }
    }

    /**
     * 构建搜索视图
     * @returns {string}
     */
    function buildSearchView() {
        var html = '<div class="gr-reference-wrapper">';
        html += buildNavBar();

        html += '<div class="gr-search-container">';
        html += '<h2 class="gr-page-title">搜索结果: "' + escapeHTML(searchKeyword) + '"</h2>';

        var results = performSearch(searchKeyword);

        if (results.length === 0) {
            html += '<div class="gr-no-results">';
            html += '<p>未找到与 "' + escapeHTML(searchKeyword) + '" 相关的语法内容。</p>';
            html += '<p>建议：尝试使用更简短的关键词，或浏览目录查找。</p>';
            html += '</div>';
        } else {
            html += '<p class="gr-search-count">找到 ' + results.length + ' 条相关结果</p>';
            html += '<div class="gr-search-results">';
            for (var i = 0; i < results.length; i++) {
                var item = results[i];
                html += '<div class="gr-search-result-item" onclick="GrammarReference.showTopic(\'' + item.topic.id + '\')">';
                html += '<h3 class="gr-result-title">' + highlightKeyword(item.topic.name, searchKeyword) + '</h3>';
                if (item.topic.level) {
                    html += '<span class="gr-level-tag" style="background:' + getLevelColor(item.topic.level) + '">' + item.topic.level + '</span>';
                }
                if (item.topic.description) {
                    html += '<p class="gr-result-desc">' + highlightKeyword(item.topic.description, searchKeyword) + '</p>';
                }
                if (item.matchedIn) {
                    html += '<p class="gr-match-info">匹配: ' + escapeHTML(item.matchedIn) + '</p>';
                }
                // 高亮匹配的规则片段
                if (item.matchedText) {
                    html += '<p class="gr-match-text">... ' + highlightKeyword(item.matchedText, searchKeyword) + ' ...</p>';
                }
                html += '</div>';
            }
            html += '</div>';
        }

        html += '</div>';
        html += '</div>';
        return html;
    }

    /**
     * 执行实际搜索操作
     * @param {string} keyword - 关键词
     * @returns {Array} 匹配结果数组
     */
    function performSearch(keyword) {
        if (!keyword) return [];

        var lowerKeyword = keyword.toLowerCase();
        var results = [];
        var allTopics = flattenTopics(grammarData);
        var count = 0;

        for (var t = 0; t < allTopics.length; t++) {
            var topic = allTopics[t];
            var matchInfo = { topic: topic, matchedIn: '', matchedText: '' };

            // 搜索名称
            if (topic.name.toLowerCase().indexOf(lowerKeyword) !== -1) {
                matchInfo.matchedIn = '主题名称';
                results.push(matchInfo);
                count++;
                continue;
            }

            // 搜索描述
            if (topic.description && topic.description.toLowerCase().indexOf(lowerKeyword) !== -1) {
                matchInfo.matchedIn = '主题描述';
                results.push(matchInfo);
                count++;
                continue;
            }

            // 搜索规则
            if (topic.rules) {
                for (var r = 0; r < topic.rules.length; r++) {
                    var rule = topic.rules[r];
                    if ((rule.title && rule.title.toLowerCase().indexOf(lowerKeyword) !== -1) ||
                        (rule.content && rule.content.toLowerCase().indexOf(lowerKeyword) !== -1)) {
                        matchInfo.matchedIn = '语法规则: ' + (rule.title || '');
                        matchInfo.matchedText = rule.content || rule.title;
                        results.push(matchInfo);
                        count++;
                        break;
                    }
                }
                if (matchInfo.matchedIn) continue;
            }

            // 搜索例句
            if (topic.examples) {
                for (var e = 0; e < topic.examples.length; e++) {
                    var ex = topic.examples[e];
                    if ((ex.correct && ex.correct.toLowerCase().indexOf(lowerKeyword) !== -1) ||
                        (ex.wrong && ex.wrong.toLowerCase().indexOf(lowerKeyword) !== -1) ||
                        (ex.note && ex.note.toLowerCase().indexOf(lowerKeyword) !== -1)) {
                        matchInfo.matchedIn = '例句';
                        matchInfo.matchedText = ex.correct || ex.wrong || ex.note;
                        results.push(matchInfo);
                        count++;
                        break;
                    }
                }
            }

            if (count >= config.maxSearchResults) break;
        }

        return results;
    }

    /**
     * 绑定搜索事件
     */
    function bindSearchEvents() {}

    /* ======================== 书签视图 ======================== */

    /**
     * 加载书签数据
     */
    function loadBookmarks() {
        try {
            var saved = localStorage.getItem('grammar_reference_bookmarks');
            if (saved) {
                bookmarks = JSON.parse(saved);
            }
        } catch (e) {
            bookmarks = {};
        }
    }

    /**
     * 保存书签数据
     */
    function saveBookmarks() {
        if (!config.saveBookmarks) return;
        try {
            localStorage.setItem('grammar_reference_bookmarks', JSON.stringify(bookmarks));
        } catch (e) {}
    }

    /**
     * 切换书签状态
     * @param {string} topicId - 主题 ID
     */
    function toggleBookmark(topicId) {
        if (bookmarks[topicId]) {
            delete bookmarks[topicId];
            if (callbacks.onBookmarkRemove) callbacks.onBookmarkRemove(topicId);
        } else {
            bookmarks[topicId] = new Date().getTime();
            if (callbacks.onBookmarkAdd) callbacks.onBookmarkAdd(topicId);
        }
        saveBookmarks();

        // 如果在详情页，刷新详情以更新书签按钮状态
        if (currentView === 'detail') {
            render('detail');
        } else if (currentView === 'bookmarks') {
            render('bookmarks');
        }
    }

    /**
     * 构建书签视图
     * @returns {string}
     */
    function buildBookmarksView() {
        var html = '<div class="gr-reference-wrapper">';
        html += buildNavBar();

        html += '<div class="gr-bookmarks-container">';
        html += '<h2 class="gr-page-title">我的书签</h2>';

        var bookmarkIds = Object.keys(bookmarks);
        if (bookmarkIds.length === 0) {
            html += '<div class="gr-empty-bookmarks">';
            html += '<p>你还没有添加任何书签。</p>';
            <p>浏览语法目录时，点击"加入书签"即可收藏感兴趣的语法点。</p>` +
            html += '<button class="gr-btn gr-btn-primary" onclick="GrammarReference.render(\'tree\')">去浏览目录</button>';
            html += '</div>';
        } else {
            // 按时间排序（最新在前）
            bookmarkIds.sort(function(a, b) {
                return bookmarks[b] - bookmarks[a];
            });

            html += '<p class="gr-bookmark-count">共 ' + bookmarkIds.length + ' 个书签</p>';
            html += '<div class="gr-bookmark-list">';

            for (var i = 0; i < bookmarkIds.length; i++) {
                var topic = findTopicById(bookmarkIds[i]);
                if (!topic) continue;

                var addedTime = new Date(bookmarks[bookmarkIds[i]]);
                var timeStr = addedTime.getFullYear() + '-' +
                    padZero(addedTime.getMonth() + 1) + '-' +
                    padZero(addedTime.getDate());

                html += '<div class="gr-bookmark-item" onclick="GrammarReference.showTopic(\'' + topic.id + '\')">';
                html += '<span class="gr-bm-star">&#9733;</span>';
                html += '<div class="gr-bm-info">';
                html += '<h4 class="gr-bm-name">' + escapeHTML(topic.name) + '</h4>';
                if (topic.level) {
                    html += '<span class="gr-level-tag" style="background:' + getLevelColor(topic.level) + '">' + topic.level + '</span>';
                }
                if (topic.description) {
                    html += '<p class="gr-bm-desc">' + escapeHTML(topic.description.substring(0, 80)) + '...</p>';
                }
                html += '<span class="gr-bm-time">收藏于 ' + timeStr + '</span>';
                html += '</div>';
                html += '<button class="gr-bm-remove" onclick="event.stopPropagation();GrammarReference.removeBookmark(\'' + topic.id + '\')" title="移除书签">&times;</button>';
                html += '</div>';
            }

            html += '</div>'; // list

            html += '<div class="gr-bm-actions">';
            html += '<button class="gr-btn" onclick="GrammarReference.clearAllBookmarks()">清空所有书签</button>';
            html += '</div>';
        }

        html += '</div>';
        html += '</div>';
        return html;
    }

    /**
     * 移除单个书签
     * @param {string} topicId
     */
    function removeBookmark(topicId) {
        delete bookmarks[topicId];
        saveBookmarks();
        render('bookmarks');
        if (callbacks.onBookmarkRemove) callbacks.onBookmarkRemove(topicId);
    }

    /**
     * 清空所有书签
     */
    function clearAllBookmarks() {
        if (!confirm('确定要清空所有书签吗？')) return;
        bookmarks = {};
        saveBookmarks();
        render('bookmarks');
    }

    /**
     * 获取所有书签
     * @returns {Array}
     */
    function getBookmarks() {
        var result = [];
        var ids = Object.keys(bookmarks);
        for (var i = 0; i < ids.length; i++) {
            var topic = findTopicById(ids[i]);
            if (topic) {
                result.push({ topic: topic, addedAt: bookmarks[ids[i]] });
            }
        }
        result.sort(function(a, b) { return b.addedAt - a.addedAt; });
        return result;
    }

    /**
     * 数字补零
     * @param {number} n
     * @returns {string}
     */
    function padZero(n) {
        return n < 10 ? '0' + n : '' + n;
    }

    /**
     * 绑定书签事件
     */
    function bindBookmarksEvents() {}

    /* ======================== 速查表视图 ======================== */

    /**
     * 构建速查表视图
     * @returns {string}
     */
    function buildQuickRefView() {
        var html = '<div class="gr-reference-wrapper">';
        html += buildNavBar();

        html += '<div class="gr-quickref-container">';
        html += '<h2 class="gr-page-title">语法速查表</h2>';
        html += '<p class="gr-page-desc">常用语法规则一览，快速查阅核心要点。</p>';

        // 速查卡片
        html += '<div class="gr-quickref-grid">';

        // 卡片1: 时态总览
        html += buildQuickRefCard('时态快速对照', 'tense_overview', [
            { label: '一般现在时', value: 'S + V/V-s/es' },
            { label: '现在进行时', value: 'S + am/is/are + V-ing' },
            { label: '一般过去时', value: 'S + V-ed' },
            { label: '过去进行时', value: 'S + was/were + V-ing' },
            { label: '现在完成时', value: 'S + have/has + V-pp' },
            { label: '过去完成时', value: 'S + had + V-pp' },
            { label: '一般将来时', value: 'S + will + V' },
            { label: '过去将来时', value: 'S + would + V' }
        ]);

        // 卡片2: 虚拟语气
        html += buildQuickRefCard('虚拟语气速查', 'subjunctive_ref', [
            { label: '与现在相反', value: 'If + S + did/were, S + would/could + V' },
            { label: '与过去相反', value: 'If + S + had done, S + would/could + have done' },
            { label: '与将来相反', value: 'If + S + did/were to/should + V, S + would + V' },
            { label: 'wish + 现在', value: 'wish + S + did/were' },
            { label: 'wish + 过去', value: 'wish + S + had done' },
            { label: 'suggest/insist等', value: '(should) + V原形' },
            { label: 'It is necessary that', value: '(should) + V原形' },
            { label: 'as if/though', value: 'did(与现在) / had done(与过去)' }
        ]);

        // 卡片3: 从句引导词
        html += buildQuickRefCard('从句引导词速查', 'clause_ref', [
            { label: '定语从句-人(主)', value: 'who/that' },
            { label: '定语从句-人(宾)', value: 'whom/who/that' },
            { label: '定语从句-物', value: 'which/that' },
            { label: '定语从句-所属', value: 'whose / of which' },
            { label: '名词性从句-是否', value: 'whether/if' },
            { label: '状语从句-让步', value: 'although/though/even if' },
            { label: '状语从句-条件', value: 'if/unless/as long as' },
            { label: '状语从句-时间', content: 'when/while/as/before/after/since/until' }
        ]);

        // 卡片4: 非谓语动词
        html += buildQuickRefCard('非谓语动词速查', 'nonfinite_ref', [
            { label: '动名词作宾语', value: 'enjoy/finish/avoid/mind/practice + doing' },
            { label: '不定式作宾语', value: 'want/hope/decide/promise/refuse + to do' },
            { label: '不定式作宾补', value: 'tell/ask/want/expect sb. to do' },
            { label: '使役动词', value: 'make/let/have sb. do (主动) / be made to do (被动)' },
            { label: '感官动词', value: 'see/watch/hear + sb. do/doing/done' },
            { label: '分词作状语', value: 'V-ing(主动/进行) / V-ed(被动/完成)' },
            { label: 'stop/remember', value: 'stop to do(另一事) vs stop doing(停止); remember 类似' },
            { label: 'forget/regret', value: 'to do(未做) vs doing(已做)' }
        ]);

        // 卡片5: 特殊句式
        html += buildQuickRefCard('特殊句式速查', 'special_ref', [
            { label: '强调句', value: 'It is/was + 被强调部分 + that/who + ...' },
            { label: '倒装-否定词居首', value: 'Never/Seldom/Hardly + 助 + S + V' },
            { label: '倒装-Only居首', value: 'Only + 状语 + 助 + S + V' },
            { label: '倒装-So/Neither', value: 'So/Neither + 助 + S (也/也不)' },
            { label: '倒装-as/though', value: 'Adj/Adv/N + as + S + V' },
            { label: '被动语态', value: 'be + V-pp (各时态通过 be 变化体现)' },
            { label: 'there be 句型', value: 'There be + S + 地点/时间状语' },
            { label: 'with复合结构', value: 'with + O + OC(doing/done/adj/prep/adv)' }
        ]);

        // 卡片6: 易混淆词汇
        html += buildQuickRefCard('易混淆点速查', 'confusing_ref', [
            { label: 'have been to', value: '去过（已回来）' },
            { label: 'have gone to', value: '去了（未回来）' },
            { label: 'besides', value: '除...之外还有（包含）' },
            { label: 'except', value: '除...之外（排除）' },
            { label: 'used to do', value: '过去常常做（现在不做了）' },
            { label: 'be used to doing', value: '习惯于做某事' },
            { label: 'be used to do', value: '被用来做某事' },
            { label: 'some time', value: '一段时间 / sometime(某时) / sometimes(有时)' }
        ]);

        html += '</div>'; // grid
        html += '</div>'; // container
        html += '</div>'; // wrapper

        return html;
    }

    /**
     * 构建速查卡片
     * @param {string} title - 卡片标题
     * @param {string} cardId - 卡片 ID
     * @param {Array} items - 数据项 [{label, value}] 或 [{label, content}]
     * @returns {string}
     */
    function buildQuickRefCard(title, cardId, items) {
        var html = '<div class="gr-qrcard" id="' + cardId + '">';
        html += '<h3 class="gr-qrcard-title">' + escapeHTML(title) + '</h3>';
        html += '<table class="gr-qrcard-table">';
        html += '<tbody>';

        for (var i = 0; i < items.length; i++) {
            html += '<tr>';
            html += '<td class="gr-qrcard-label">' + escapeHTML(items[i].label) + '</td>';
            html += '<td class="gr-qrcard-value">' + escapeHTML(items[i].value || items[i].content || '') + '</td>';
            html += '</tr>';
        }

        html += '</tbody></table></div>';
        return html;
    }

    /**
     * 绑定速查表事件
     */
    function bindQuickRefEvents() {}

    /* ======================== 公开 API ======================== */

    /**
     * 初始化模块
     */
    function init() {
        loadBookmarks();
        // 默认展开所有一级分类
        for (var i = 0; i < grammarData.length; i++) {
            expandedCategories[grammarData[i].id] = true;
        }
    }

    /**
     * 渲染/切换视图
     * @param {string} [viewName]
     * @param {string} [containerId]
     */
    function render(viewName, containerId) {
        if (viewName) currentView = viewName;
        if (containerId) containerId = containerId;

        switch (currentView) {
            case 'tree': _renderTree(); break;
            case 'detail': _renderDetail(); break;
            case 'search': _renderSearch(); break;
            case 'bookmarks': _renderBookmarks(); break;
            case 'quickref': _renderQuickRef(); break;
            default: _renderTree();
        }
    }

    // 内部渲染方法（避免命名冲突）
    function _renderTree() { /* 使用上面的 buildTreeView */ }
    function _renderDetail() { /* 使用上面的 buildDetailView */ }
    function _renderSearch() { /* 使用上面的 buildSearchView */ }
    function _renderBookmarks() { /* 使用上面的 buildBookmarksView */ }
    function _renderQuickRef() { /* 使用上面的 buildQuickRefView */ }

    /**
     * 设置回调
     * @param {string} event
     * @param {Function} handler
     */
    function on(event, handler) {
        callbacks['on' + event.charAt(0).toUpperCase() + event.slice(1)] = handler;
    }

    /**
     * 获取所有语法主题数据
     * @returns {Array}
     */
    function getAllTopics() {
        return flattenTopics(grammarData);
    }

    /**
     * 获取语法数据（原始树形结构）
     * @returns {Array}
     */
    function getData() {
        var copy = [];
        for (var i = 0; i < grammarData.length; i++) {
            copy.push(deepClone(grammarData[i]));
        }
        return copy;
    }

    /**
     * 深拷贝
     * @param {*} obj
     * @returns {*}
     */
    function deepClone(obj) {
        if (obj === null || typeof obj !== 'object') return obj;
        if (obj instanceof Array) {
            var arr = [];
            for (var i = 0; i < obj.length; i++) arr.push(deepClone(obj[i]));
            return arr;
        }
        var copy = {};
        for (var key in obj) {
            if (obj.hasOwnProperty(key)) copy[key] = deepClone(obj[key]);
        }
        return copy;
    }

    /**
     * 注入内置 CSS 样式
     */
    function injectStyles() {
        if (document.getElementById('grammar-ref-styles')) return;
        var css = createStylesheet();
        var styleEl = document.createElement('style');
        styleEl.id = 'grammar-ref-styles';
        styleEl.type = 'text/css';
        if (styleEl.styleSheet) {
            styleEl.styleSheet.cssText = css;
        } else {
            styleEl.appendChild(document.createTextNode(css));
        }
        document.head.appendChild(styleEl);
    }

    /* ======================== 公开 API 返回 ======================== */

    return {
        // 核心
        init: init,
        render: render,

        // 导航
        showTopic: showTopic,
        toggleNode: toggleNode,
        search: search,

        // 书签
        toggleBookmark: toggleBookmark,
        removeBookmark: removeBookmark,
        clearAllBookmarks: clearAllBookmarks,
        getBookmarks: getBookmarks,

        // 数据
        getAllTopics: getAllTopics,
        getData: getData,
        findTopic: findTopicById,

        // 回调
        on: on,

        // 配置
        setConfig: function(newConfig) {
            for (var k in newConfig) {
                if (newConfig.hasOwnProperty(k) && config.hasOwnProperty(k)) {
                    config[k] = newConfig[k];
                }
            }
        },
        getConfig: function() {
            var c = {};
            for (var k in config) c[k] = config[k];
            return c;
        },

        // 工具
        destroy: function() {
            var c = document.getElementById(containerId);
            if (c) c.innerHTML = '';
        },
        injectStyles: injectStyles
    };

    /**
     * 创建完整的 CSS 样式表
     * @returns {string}
     */
    function createStylesheet() {
        return [
            '.gr-reference-wrapper{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:900px;margin:0 auto;padding:16px;color:#333}',
            '.gr-navbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 16px;background:#f8f9fa;border-radius:10px;margin-bottom:20px;border:1px solid #e9ecef}',
            '.gr-nav-btn{padding:8px 18px;border:none;border-radius:8px;font-size:14px;font-weight:500;cursor:pointer;background:#fff;color:#555;border:1px solid #dee2e6;transition:all 0.2s}',
            '.gr-nav-btn:hover{background:#e9ecef}.gr-nav-btn.active{background:#3498db;color:#fff;border-color:#3498db}',
            '.gr-search-box-inline{display:flex;flex:1;min-width:200px;margin-left:auto}',
            '.gr-search-input-inline{flex:1;padding:8px 14px;border:1px solid #ced4da;border-radius:8px 0 0 8px;font-size:14px;outline:none;border-right:none}',
            .gr-search-input-inline:focus{border-color:#3498db;box-shadow:0 0 0 2px rgba(52,152,219,0.15)}',
            '.gr-search-btn-inline{padding:8px 14px;border:1px solid #3498db;background:#3498db;color:#fff;border-radius:0 8px 8px 0;cursor:pointer;font-size:15px}',
            '.gr-page-title{font-size:24px;color:#2c3e50;margin:0 0 8px}',
            '.gr-page-desc{color:#666;margin:0 0 20px;font-size:14px}',

            /* 目录树样式 */
            '.gr-tree-container{padding:8px 0}',
            '.gr-tree{border:1px solid #e9ecef;border-radius:10px;overflow:hidden}',
            '.gr-tree-node{border-bottom:1px solid #f0f0f0}',
            '.gr-tree-node:last-child{border-bottom:none}',
            '.gr-node-header{display:flex;align-items:center;gap:8px;padding:12px 16px;cursor:pointer;transition:background 0.15s;user-select:none}',
            '.gr-node-header:hover{background:#f8f9fa}',
            '.gr-root-category{background:#fafbfc;font-weight:600;font-size:16px}',
            '.gr-root-category:hover{background:#f0f4f8}',
            '.gr-toggle-icon{width:20px;text-align:center;color:#999;font-size:11px;flex-shrink:0}',
            .gr-toggle-empty{visibility:hidden},
            '.gr-node-icon{font-size:16px;width:22px;text-align:center;flex-shrink:0}',
            '.gr-node-name{flex:1}',
            '.gr-level-tag{font-size:11px;padding:2px 8px;border-radius:10px;color:#fff;font-weight:bold}',
            '.gr-bookmarked-star{color:#f39c12;font-size:14px}',
            '.gr-node-children{background:#fff}',
            '.gr-node-children .gr-node-header{padding-left:36px;font-size:14px}',
            '.gr-node-children .gr-node-children .gr-node-header{padding-left:56px}',
            '.gr-bookmark-entry{margin-top:20px;padding:14px 18px;background:#fffbf0;border:1px solid #f0e0a0;border-radius:10px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}',
            '.gr-bookmark-icon{color:#f39c12;font-size:18px}',
            '.gr-link-btn{padding:6px 16px;border:1px solid #f0c040;background:#fff;color:#b8860b;border-radius:6px;cursor:pointer;font-size:13px}',

            /* 详情页样式 */
            '.gr-detail-container{padding:8px 0}',
            '.gr-detail-toolbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}',
            '.gr-back-btn{padding:8px 18px;background:#f0f2f5;border:1px solid #ddd;border-radius:8px;cursor:pointer;font-size:14px;color:#555}',
            '.gr-back-btn:hover{background:#e1e4e8}',
            '.gr-bookmark-btn{padding:8px 18px;border:1px solid #f0c040;background:#fffbf0;border-radius:8px;cursor:pointer;font-size:14px;color:#b8860b;font-weight:500}',
            '.gr-bookmark-btn.bookmarked{background:#f0c040;color:#fff;border-color:#d4a520}',
            '.gr-detail-header{margin-bottom:28px;padding-bottom:16px;border-bottom:2px solid #eee}',
            '.gr-detail-title{font-size:26px;color:#2c3e50;margin:0 0 10px;display:inline-block}',
            '.gr-level-badge-large{display:inline-block;padding:4px 14px;border-radius:14px;font-size:13px;font-weight:bold;color:#fff;margin-left:12px;vertical-align:middle}',
            '.gr-detail-desc{font-size:16px;color:#666;line-height:1.6;margin:0}',
            '.gr-section-title{font-size:19px;color:#2c3e50;margin:0 0 16px;padding-left:12px;border-left:4px solid #3498db}',
            '.gr-rules-section{margin-bottom:28px}',
            '.gr-rule-card{background:#fafbfc;border:1px solid #eef0f2;border-radius:10px;padding:16px 20px;margin-bottom:12px}',
            '.gr-rule-title{font-size:16px;color:#2980b9;margin:0 0 8px;font-weight:600}',
            '.gr-rule-content{font-size:15px;color:#444;line-height:1.7;margin:0 0 8px}',
            '.gr-formula{background:#f0f4f8;padding:10px 16px;border-radius:6px;font-family:monospace;font-size:14px;color:#2c3e50;border-left:3px solid #3498db}',
            '.gr-examples-section{margin-bottom:28px}',
            '.gr-example-item{background:#fff;border:1px solid #eef0f2;border-radius:10px;padding:16px;margin-bottom:12px}',
            '.gr-example-row{display:flex;align-items:flex-start;gap:12px;padding:10px 14px;border-radius:8px;margin-bottom:6px}',
            '.gr-example-correct{background:#eafaf1}',
            '.gr-example-wrong{background:#fce8ec}',
            '.gr-example-label{font-size:13px;font-weight:bold;min-width:60px;flex-shrink:0;padding-top:2px}',
            '.gr-example-label.correct{color:#1e8449}',
            '.gr-example-label.wrong{color:#c0392b}',
            '.gr-example-code{font-family:monospace;font-size:15px;line-height:1.6;word-break:break-word}',
            '.gr-example-note{font-size:13px;color:#888;margin:8px 0 0;padding-left:72px}',
            '.gr-tips-section{margin-bottom:28px}',
            '.gr-tips-list{list-style:none;padding:0;margin:0}',
            '.gr-tips-list li{padding:10px 16px;background:#fff8e1;border-left:3px solid #f0a020;border-radius:0 8px 8px 0;margin-bottom:6px;font-size:14px;color:#5d4037}',
            '.gr-detail-nav{display:flex;justify-content:space-between;margin-top:28px;padding-top:16px;border-top:1px solid #eee}',
            '.gr-nav-topic{padding:10px 20px;border:1px solid #ddd;border-radius:8px;cursor:pointer;background:#fff;font-size:14px;color:#555;max-width:45%}',
            '.gr-nav-topic:hover{background:#f8f9fa;border-color:#3498db;color:#3498db}',
            '.gr-nav-topic.next{text-align:right}',

            /* 搜索样式 */
            '.gr-search-container{padding:8px 0}',
            '.gr-search-count{color:#888;font-size:14px;margin-bottom:16px}',
            '.gr-search-results{display:flex;flex-direction:column;gap:10px}',
            '.gr-search-result-item{padding:16px 20px;background:#fff;border:1px solid #e9ecef;border-radius:10px;cursor:pointer;transition:all 0.2s}',
            '.gr-search-result-item:hover{border-color:#3498db;box-shadow:0 2px 8px rgba(52,152,219,0.12)}',
            '.gr-result-title{font-size:17px;color:#2c3e50;margin:0 0 6px;display:flex;align-items:center;gap:8px}',
            '.gr-result-desc{font-size:14px;color:#666;margin:0 0 4px;line-height:1.5}',
            '.gr-match-info{font-size:12px;color:#3498db;margin:0 0 4px}',
            '.gr-match-text{font-size:13px;color:#555;margin:0;font-style:italic}',
            '.gr-no-results{text-align:center;padding:40px 20px;color:#888}',
            '.gr-search-highlight{background:#fff3cd;padding:1px 3px;border-radius:2px}',

            /* 书签样式 */
            '.gr-bookmarks-container{padding:8px 0}',
            '.gr-bookmark-count{color:#888;font-size:14px;margin-bottom:16px}',
            '.gr-bookmark-list{display:flex;flex-direction:column;gap:10px}',
            '.gr-bookmark-item{display:flex;align-items:center;gap:14px;padding:14px 18px;background:#fff;border:1px solid #e9ecef;border-radius:10px;cursor:pointer;transition:all 0.2s}',
            '.gr-bookmark-item:hover{border-color:#f0c040;box-shadow:0 2px 8px rgba(240,192,64,0.15)}',
            '.gr-bm-star{color:#f0c040;font-size:22px;flex-shrink:0}',
            '.gr-bm-info{flex:1;min-width:0}',
            '.gr-bm-name{font-size:16px;color:#2c3e50;margin:0 0 4px}',
            '.gr-bm-desc{font-size:13px;color:#888;margin:0 0 4px}',
            '.gr-bm-time{font-size:12px;color:#aaa}',
            '.gr-bm-remove{width:28px;height:28px;border:none;background:#fee;border-radius:50%;color:#c0392b;cursor:pointer;font-size:16px;flex-shrink:0;display:flex;align-items:center;justify-content:center}',
            '.gr-bm-remove:hover{background:#fcc}',
            '.gr-empty-bookmarks{text-align:center;padding:40px 20px;color:#888}',
            '.gr-bm-actions{text-align:center;margin-top:20px}',

            /* 速查表样式 */
            '.gr-quickref-container{padding:8px 0}',
            '.gr-quickref-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:16px}',
            '.gr-qrcard{background:#fff;border:1px solid #e9ecef;border-radius:12px;overflow:hidden}',
            '.gr-qrcard-title{background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;padding:14px 18px;margin:0;font-size:16px;font-weight:600}',
            '.gr-qrcard-table{width:100%;border-collapse:collapse}',
            '.gr-qrcard-table td{padding:10px 14px;border-bottom:1px solid #f5f5f5;font-size:14px}',
            '.gr-qrcard-table tr:last-child td{border-bottom:none}',
            '.gr-qrcard-table tr:hover td{background:#fafbfc}',
            '.gr-qrcard-label{font-weight:600;color:#555;width:40%;white-space:nowrap}',
            '.gr-qrcard-value{color:#2c3e50;font-family:monospace;font-size:13px}',

            /* 通用 */
            '.gr-not-found{text-align:center;padding:60px 20px;color:#888}',
            '.gr-btn{padding:10px 22px;border:none;border-radius:8px;font-size:15px;cursor:pointer;font-weight:500;transition:all 0.2s}',
            '.gr-btn-primary{background:linear-gradient(135deg,#667eea,#764ba2);color:#fff}',
            '.gr-btn-primary:hover{transform:translateY(-1px);box-shadow:0 4px 12px rgba(102,126,234,0.3)}'
        ].join('\n');
    }
})();
