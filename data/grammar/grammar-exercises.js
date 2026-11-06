var grammarExercises = [
  // ============================================================
  // 12 大核心考点 x 70 题：时态10 / 冠词6 / 介词6 / 从句8 / 非谓语6 /
  // 情态5 / 被动5 / 比较5 / 代词5 / 主谓一致4 / 倒装强调4 / 虚拟6
  // 每题解析用中文讲清"为什么"并给出记忆口诀或对比。
  // seed-grammar.js（server/worker 两栈）读取本文件灌入 grammar_topics /
  // grammar_rules / grammar_exercises 三表。
  // ============================================================

  // ---------------- 1. 时态（B1 综合，10 题） ----------------
  {
    id: "gram-tenses",
    topic: "Tenses",
    titleCn: "时态",
    level: "B1",
    category: "tenses",
    icon: "⏰",
    explanation: {
      en: "Tenses tell the listener WHEN an action happens: past, present, or future, and whether it is finished or still in progress. The key is to find the time signal in the sentence (yesterday, since, by, look, etc.) and match it with the right tense.",
      cn: "时态告诉听者动作发生在什么时候：过去、现在还是将来，以及动作是已完成还是正在进行。解题关键是找句子里的时间信号词（yesterday、since、by、look 等），再把信号词和正确的时态配对。"
    },
    rules: [
      "一般现在时表习惯和事实；现在进行时表此刻正在发生（常配 now / Look! / Listen!）",
      "现在完成时（have done）连接过去和现在，常配 since / for / already / yet；过去完成时（had done）表示'过去的过去'",
      "将来完成时（will have done）表示将来某点之前已完成，常配 by + 将来时间；有迹象的预测用 be going to"
    ],
    examples: [
      { en: "I have lived here since 2015.", cn: "从 2015 年起我就住在这里（一直延续到现在）。" },
      { en: "When I arrived, the film had already started.", cn: "我到的时候电影已经开始了（'到达'之前发生的过去）。" },
      { en: "By next Friday, we will have finished the report.", cn: "到下周五，我们就完成报告了（将来那一点之前完成）。" }
    ],
    questions: [
      {
        sentence: "By this time next month, we ___ the whole project.",
        options: ["will finish", "will have finished", "have finished", "are finishing"],
        answer: 1,
        explanation: "by + 将来时间点（by this time next month）是将来完成时的信号词，表示'到将来那一刻之前已经完成'，用 will have done。口诀：'by 到之时事已毕'。对比：will finish 只说将来要做，没有'届时已完成'的含义。"
      },
      {
        sentence: "I ___ in this city since I was born.",
        options: ["live", "lived", "have lived", "had lived"],
        answer: 2,
        explanation: "since + 过去时间点，动作从过去一直延续到说话的现在，必须用现在完成时 have lived。口诀：'since 点、for 段，完成时来相伴'。对比：lived 是纯过去，等于说'现在不住这儿了'，与 since 矛盾。"
      },
      {
        sentence: "She couldn't open the door because she ___ her keys at the office.",
        options: ["left", "has left", "had left", "leaves"],
        answer: 2,
        explanation: "过去发生了两件事：先把钥匙忘在办公室（先），后来开不了门（后）。'过去的过去'要用过去完成时 had left。口诀：'过去的过去，had 打头阵'。对比：has left 是现在完成，不能和 couldn't 这个过去主句搭配。"
      },
      {
        sentence: "Listen! Someone ___ the piano upstairs.",
        options: ["plays", "played", "is playing", "has played"],
        answer: 2,
        explanation: "Listen! / Look! 是现在进行时的经典信号词，提示动作此刻正在进行，用 is playing。口诀：'Look、Listen 一出现，be + doing 立刻现'。对比：plays 是一般现在时，只表习惯性动作，听不到'此刻'的声音。"
      },
      {
        sentence: "Water ___ at 100 degrees Celsius at sea level.",
        options: ["boil", "boils", "is boiling", "boiled"],
        answer: 1,
        explanation: "科学事实和普遍真理永远用一般现在时；主语 water 是不可数名词（第三人称单数），动词加 -s 变 boils。口诀：'真理事实不会老，一般现在时到老'。"
      },
      {
        sentence: "I ___ you were in hospital — why didn't you tell me earlier?",
        options: ["don't know", "didn't know", "haven't known", "hadn't known"],
        answer: 1,
        explanation: "说话人'刚才不知道、现在知道了'，指过去某段时间的状态，用一般过去时 didn't know。这是英语思维的经典点：中文说'我不知道'，英文要用 I didn't know。对比：hadn't known 需要再往前的一个过去参照点，此处没有。"
      },
      {
        sentence: "They ___ TV when the earthquake hit the city.",
        options: ["watched", "were watching", "have watched", "are watching"],
        answer: 1,
        explanation: "'地震来袭'是打入的短动作，'看电视'是正在进行的长动作，长动作用过去进行时 were watching 作背景。口诀：'长动作 was/were doing，短动作一般过去来打断'。"
      },
      {
        sentence: "This is the first time I ___ Beijing opera live.",
        options: ["see", "saw", "have seen", "had seen"],
        answer: 2,
        explanation: "固定句型：This / It is the first (second...) time + 现在完成时，强调到目前为止的经历积累，用 have seen。口诀：'第一次做某事，完成时来报到'。"
      },
      {
        sentence: "By the end of last year, she ___ more than 3,000 English words.",
        options: ["learned", "has learned", "had learned", "was learning"],
        answer: 2,
        explanation: "by + 过去时间点（by the end of last year）是过去完成时的信号词：到去年年底之前已经学会，'过去的过去'用 had learned。口诀：'by 过去点，had 来算账'。对比：has learned 是现在完成，时间基准错了。"
      },
      {
        sentence: "Look at those black clouds! It ___ rain any minute.",
        options: ["will", "is going to", "shall", "would"],
        answer: 1,
        explanation: "乌云密布是有明显迹象的预测，用 be going to（is going to rain）。口诀：'有迹象用 going to，拍脑袋用 will'。对比：will 多表达临时决定或主观预言，看不出依据。"
      }
    ]
  },

  // ---------------- 2. 冠词（A2，6 题） ----------------
  {
    id: "gram-articles",
    topic: "Articles",
    titleCn: "冠词",
    level: "A2",
    category: "articles",
    icon: "🔤",
    explanation: {
      en: "English has three article choices: a / an (indefinite, first mention or one of many), the (definite, we know which one), and zero article (no article). The choice between a and an depends on SOUND, not spelling.",
      cn: "英语冠词只有三个选择：a / an（不定冠词，首次提及或'其中之一'）、the（定冠词，双方都知道指哪个）、零冠词（不加）。a 和 an 的区分看'发音'而不是拼写，这是中国人最容易错的地方。"
    },
    rules: [
      "a + 辅音音素开头的词；an + 元音音素开头的词（看读音不看字母）",
      "the 用于特指、上文提过、独一无二的事物、最高级、序数词、江河海洋、含复数形式的国名",
      "零冠词：泛指的复数或不可数名词、三餐、球类运动、多数专有名词（China、English）"
    ],
    examples: [
      { en: "I saw a dog. The dog was black.", cn: "先 a dog（第一次提），再 the dog（已指明是哪只）。" },
      { en: "She is an honest girl.", cn: "honest 的 h 不发音，以元音音素开头，用 an。" },
      { en: "We have lunch at school and play basketball after class.", cn: "三餐、球类前不加冠词。" }
    ],
    questions: [
      {
        sentence: "Everyone believes she is ___ honest girl.",
        options: ["a", "an", "the", "/"],
        answer: 1,
        explanation: "honest 拼写以辅音字母 h 开头，但 h 不发音，实际读音 /ˈɒnɪst/ 以元音音素开头，所以用 an。口诀：'a / an 看音不看字'。同类词：hour（an hour）、honest、honor。"
      },
      {
        sentence: "___ Yellow River is the second longest river in China.",
        options: ["A", "An", "The", "/"],
        answer: 2,
        explanation: "江河湖海等地理名称前习惯加定冠词 the：the Yellow River、the Yangtze River、the Pacific。对比：普通国名城市名前不加冠词（China、Beijing）。口诀：'江海山河要 the，城市国家光着来'。"
      },
      {
        sentence: "I usually have ___ breakfast at half past six.",
        options: ["a", "an", "the", "/"],
        answer: 3,
        explanation: "三餐（breakfast / lunch / dinner）前不加任何冠词，这是零冠词固定用法。口诀：'三餐球类棋类，光着身子来'。对比：特指某一顿时可说 The breakfast was delicious（那顿早饭很好吃）。"
      },
      {
        sentence: "Kevin is ___ tallest boy in our class.",
        options: ["a", "an", "the", "/"],
        answer: 2,
        explanation: "形容词最高级前必须加 the：the tallest、the best、the most beautiful。口诀：'最高级、序数词，the 字不能少'。对比：a most interesting book 中的 a most = '非常'，不是最高级，别混淆。"
      },
      {
        sentence: "My uncle was sent to ___ United States on business last month.",
        options: ["a", "an", "the", "/"],
        answer: 2,
        explanation: "国名中含普通名词复数（States）或以 the 开头为固定形式的，要加 the：the United States、the Netherlands、the Philippines。对比：China、Japan、France 等单一国名前不加。"
      },
      {
        sentence: "There is ___ \"u\" in the word \"cup\".",
        options: ["a", "an", "the", "/"],
        answer: 0,
        explanation: "字母 u 的读音是 /ju:/，以辅音音素 /j/ 开头，所以用 a（a \"u\"）。对比：an umbrella（/ʌ/ 元音开头）。再次强化口诀：'a / an 看音不看字'——字母、单词一视同仁。"
      }
    ]
  },

  // ---------------- 3. 介词（A2，6 题） ----------------
  {
    id: "gram-prepositions",
    topic: "Prepositions",
    titleCn: "介词",
    level: "A2",
    category: "prepositions",
    icon: "📍",
    explanation: {
      en: "Prepositions show time, place, and relationships. Chinese often needs no preposition where English requires one, so they must be learned as fixed patterns: in/on/at for time and place, for/since for duration, and verb + preposition collocations.",
      cn: "介词表示时间、地点和关系。中文常不需要介词而英文必须用，所以要把它们当固定搭配来背：in/on/at 表时间和地点，for/since 表时长和起点，动词与介词的搭配（congratulate...on 等）要整块记忆。"
    },
    rules: [
      "时间三兄弟：at + 时刻，on + 具体某天/某天上下午，in + 年月季节世纪",
      "地点三兄弟：at + 小地点/门口站点，on + 表面，in + 大地方/内部",
      "for + 一段时间（时长），since + 过去起点；固定搭配 congragulate / praise sb on sth 等整块记"
    ],
    examples: [
      { en: "The meeting starts at 9:00 on Monday in June.", cn: "at 时刻、on 某天、in 月份，三层各归各位。" },
      { en: "Let's meet at the school gate.", cn: "at 校门口（具体小地点）。" },
      { en: "I have studied English for six years, since 2020.", cn: "for + 时长，since + 起点。" }
    ],
    questions: [
      {
        sentence: "My birthday is ___ March 12th, so we'll have a party then.",
        options: ["in", "on", "at", "for"],
        answer: 1,
        explanation: "具体到某一天（March 12th）用 on；只说月份才用 in（in March）。口诀：'年月季 in，日子 on，时刻 at'。对比：on the morning of May 1st（某天的上午也用 on）。"
      },
      {
        sentence: "The famous singer arrived ___ Beijing late last night.",
        options: ["at", "in", "on", "to"],
        answer: 1,
        explanation: "arrive + in + 大地方（城市、国家），arrive + at + 小地点（车站、机场、门口）。口诀：'大 in 小 at'。对比：reach 和 get to 后面不加介词（reach Beijing / get to Beijing）。"
      },
      {
        sentence: "I have been waiting for you ___ two hours!",
        options: ["since", "for", "from", "during"],
        answer: 1,
        explanation: "two hours 是一段时间（时长），用 for；since 后面必须接时间起点（since 3 o'clock）。口诀：'for 配一段，since 配一点'。during 后接名词表示'在……期间'，不与时长连用。"
      },
      {
        sentence: "The bank is ___ the bookstore and the coffee shop.",
        options: ["among", "between", "in", "on"],
        answer: 1,
        explanation: "两者之间用 between ... and ...；三者或以上用 among。口诀：'between 二，among 三'。本句只有书店和咖啡店两个参照物，用 between。"
      },
      {
        sentence: "She walked ___ the shop without going in — it was too crowded.",
        options: ["across", "through", "past", "into"],
        answer: 2,
        explanation: "walk past = 从旁边经过（没有进去），与 without going in 呼应。对比：across 从表面横穿（across the street），through 从内部穿过（through the forest），into 进入。"
      },
      {
        sentence: "The head teacher congratulated us ___ winning the basketball final.",
        options: ["for", "on", "at", "with"],
        answer: 1,
        explanation: "固定搭配：congratulate sb on (doing) sth，'就某事祝贺某人'必须用 on。口诀：'贺喜必带 on'。同类固定搭配：praise sb for（表扬用 for）、blame sb for，一个一个整块记，不要按中文习惯硬套。"
      }
    ]
  },

  // ---------------- 4. 从句（B2，8 题） ----------------
  {
    id: "gram-clauses",
    topic: "Clauses",
    titleCn: "从句",
    level: "B2",
    category: "clauses",
    icon: "🌿",
    explanation: {
      en: "A clause inside another clause needs a connector. The golden rule: choose the connector by what the clause LACKS. If the clause lacks a subject or object, use what / who / which; if it lacks an adverbial (time, place, reason), use when / where / why; if it lacks nothing, use that.",
      cn: "从句的核心选词法则是'缺什么补什么'：从句缺主语或宾语，用 what / which / who；缺时间、地点、原因状语，用 when / where / why；什么都不缺，用 that。名词性从句一律用陈述语序，这是中国学生的第二大丢分点。"
    },
    rules: [
      "连接词选择：缺主/宾用 what/which/who，缺状语用 when/where/why，不缺用 that",
      "定语从句：which/that 指物作主宾，who 指人，whose 表所属，where/when 作状语；非限制性（有逗号）不能用 that",
      "同位语从句（news/fact/word + that）中的 that 只起连接作用不可省略；hardly...when 与 no sooner...than 都是'一……就……'，连词固定搭配不互换"
    ],
    examples: [
      { en: "What he said at the meeting surprised everyone.", cn: "主语从句缺主语，用 what（= the thing that）。" },
      { en: "This is the house where Lu Xun once lived.", cn: "从句缺地点状语（lived 后不缺宾语），用 where。" },
      { en: "The news that our team won spread quickly.", cn: "that 引导同位语从句，解释 news 的内容，that 不可省。" }
    ],
    questions: [
      {
        sentence: "___ makes this school special is its focus on creativity.",
        options: ["That", "Which", "What", "It"],
        answer: 2,
        explanation: "主语从句中缺主语（is 前面的从句没有'主语'），'缺啥补啥'，用 what（= the thing that）。口诀：'缺啥补啥，不缺才 that'。对比：That 引导名词性从句时不充当成分，本句从句缺主语，所以不行。"
      },
      {
        sentence: "The reason ___ he was late was that the subway broke down.",
        options: ["which", "why", "that...of", "how"],
        answer: 1,
        explanation: "reason 后的定语从句用 why 引导（= for which），从句 he was late 不缺主宾，缺原因状语。固定链条：The reason why... is that...（注意是 that 不是 because）。口诀：'原因 why 来引，表语 that 接'。"
      },
      {
        sentence: "This is the museum ___ we visited last week.",
        options: ["where", "which", "when", "what"],
        answer: 1,
        explanation: "visit 是及物动词，从句 we visited 缺宾语，'缺啥补啥'用 which/that。迷惑项 where 的陷阱：不能一看到地点名词就选 where——只有从句不缺主宾、缺地点状语时才用 where（如 the museum ___ I worked）。口诀：'缺主宾 which/that，缺状语 where/when'。"
      },
      {
        sentence: "Hardly had he sat down ___ the phone rang.",
        options: ["than", "when", "then", "that"],
        answer: 1,
        explanation: "固定搭配 hardly...when...（刚……就……），when 不能换成 than。成对记忆口诀：'hardly 配 when，no sooner 配 than'——两对搭配各配各的，绝不能串门。"
      },
      {
        sentence: "I will lend you the money ___ you promise to pay it back on time.",
        options: ["in case", "even if", "provided that", "as if"],
        answer: 2,
        explanation: "provided that = on condition that，'只要/以……为条件'，引导条件状语从句，符合'按时还钱'这一借款条件的语境。对比：in case 以防万一，even if 即使让步，as if 好像，语义均不通。"
      },
      {
        sentence: "Mo Yan, ___ novels have been translated into many languages, won the Nobel Prize.",
        options: ["who", "whose", "which", "that"],
        answer: 1,
        explanation: "从句中 novels 前缺定语（谁的小说），表示所属关系用 whose（= his novels）。口诀：'后面差个'谁的'，whose 补上'。注意：逗号后的非限制性定语从句不能用 that，可用 who/which/whose。"
      },
      {
        sentence: "___ he failed many times, he never thought of giving up.",
        options: ["Despite", "Although", "Because of", "In spite of"],
        answer: 1,
        explanation: "后面接的是完整句子（he failed...），让步要用连词 Although。口诀：'despite / in spite of 后接名词，although / though 后接句子'。Because of 表原因，与 never gave up 的转折逻辑矛盾。"
      },
      {
        sentence: "Word came ___ the missing climbers had been found alive.",
        options: ["which", "what", "that", "when"],
        answer: 2,
        explanation: "同位语从句：that 从句解释 word（消息）的具体内容，从句成分完整，that 只起连接作用、不可省略、不能换成 which。对比：定语从句的 that 在句中充当主语或宾语，可换 which（限制性）。判断法：看从句自身完不完整。"
      }
    ]
  },

  // ---------------- 5. 非谓语动词（B2，6 题） ----------------
  {
    id: "gram-nonfinite",
    topic: "Non-finite Verbs",
    titleCn: "非谓语动词",
    level: "B2",
    category: "non_finite",
    icon: "🔗",
    explanation: {
      en: "Non-finite verbs (to do, doing, done) cannot act as the main verb. Choosing among them involves two questions: (1) Does the pattern require to do or doing? (2) Is the relationship with the noun active (doing) or passive (done)?",
      cn: "非谓语动词（to do / doing / done）不能单独作谓语。选择分两步：第一步看固定搭配要求 to do 还是 doing（如 look forward to doing）；第二步看与逻辑主语的关系——主动用 doing，被动用 done。这两步能解决绝大多数非谓语题目。"
    },
    rules: [
      "to 是介词的短语后接 doing：look forward to / be used to / devote...to / object to",
      "分词作定语或状语：与修饰对象是主动关系用现在分词 doing，被动关系用过去分词 done",
      "make / see / hear sb do（主动省 to）→ 被动时 to 要回来：be made to do；stop to do 停下来去做另一事，stop doing 停止手头的事"
    ],
    examples: [
      { en: "I look forward to hearing from you.", cn: "to 是介词，后接 hearing。" },
      { en: "Seen from the hill, the town looks beautiful.", cn: "镇子'被看'，用过去分词 Seen。" },
      { en: "He was made to work twelve hours a day.", cn: "主动 made him work 省了 to，被动要把 to 还回来。" }
    ],
    questions: [
      {
        sentence: "I'm writing to apply for the position and look forward to ___ from you soon.",
        options: ["hear", "hearing", "have heard", "be heard"],
        answer: 1,
        explanation: "look forward to 中的 to 是介词（= towards），后面接动名词 hearing。口诀：'to 是介词用 doing'。同族短语：be used to doing 习惯于、devote ... to doing、object to doing。对比：want to do / hope to do 中的 to 是不定式符号，接原形——按短语整体记，别按感觉。"
      },
      {
        sentence: "___ from the top of the hill, the park looks like a huge green carpet.",
        options: ["Seeing", "Seen", "To see", "Having seen"],
        answer: 1,
        explanation: "分词作状语时，逻辑主语是主句主语 the park：公园是'被看'的，被动关系用过去分词 Seen。口诀：'主动 doing，被动 done'。对比：Seeing 的逻辑主语得是人（Who sees?），而主句主语是公园，主被动错位。"
      },
      {
        sentence: "The workers were made ___ fourteen hours a day in the old society.",
        options: ["work", "to work", "working", "worked"],
        answer: 1,
        explanation: "主动句 make sb do sth 中省略 to，但变成被动（sb be made to do）后，to 必须还回来。口诀：'使役被动 to 回家'。同族：be seen to do / be heard to do / be let do（let 是唯一不还 to 的例外）。"
      },
      {
        sentence: "I would rather stay at home and read than ___ shopping on such a hot day.",
        options: ["go", "to go", "going", "went"],
        answer: 0,
        explanation: "固定结构 would rather do A than do B，'宁愿做 A 也不做 B'，前后都用动词原形。对比：prefer doing A to doing B（意思相近但结构完全不同，to 是介词）。两套结构不要互相污染。"
      },
      {
        sentence: "The problem ___ at yesterday's meeting seems to have no easy solution.",
        options: ["discussing", "discussed", "being discussed", "to discuss"],
        answer: 1,
        explanation: "problem 与 discuss 是被动关系，且昨天已经讨论完（不是正在讨论），用过去分词 discussed 作后置定语（= which was discussed）。对比：being discussed 表示'此刻正在被讨论'，与 yesterday 冲突；to discuss 表将来。口诀：'done 被动又完成，doing 主动正在进行'。"
      },
      {
        sentence: "The students stopped ___ a rest, for they had been cutting rice for three hours.",
        options: ["having", "to have", "have", "had"],
        answer: 1,
        explanation: "stop to do = 停下（手中的事）去做另一件事；stop doing = 停止正在做的事。这里是'停下割稻去休息'，是换一件事，用 to have。口诀：'stop to do 转场干别的，stop doing 收手不干了'。后面 for they had been cutting...（累了）也印证是要歇口气。"
      }
    ]
  },

  // ---------------- 6. 情态动词（A2，5 题） ----------------
  {
    id: "gram-modals",
    topic: "Modal Verbs",
    titleCn: "情态动词",
    level: "A2",
    category: "modals",
    icon: "🔑",
    explanation: {
      en: "Modal verbs (can, may, must, should...) add meanings like ability, permission, obligation, and guessing to the main verb. They never take -s and are always followed by the base verb. Chinese speakers must especially separate mustn't (forbidden) from don't have to (not necessary).",
      cn: "情态动词给主要动词加上'能力、许可、义务、推测'等含义。它后接动词原形、第三人称单数不加 s。中国人最易混的一对：mustn't 是'禁止'，don't have to 是'不必'——意思几乎相反，千万别按中文字面套。"
    },
    rules: [
      "must 表义务或肯定推测；mustn't = 禁止，don't have to = 不必（两码事）",
      "can/could 表能力或许可，could 还能表过去能力或更礼貌的请求；may/might 表可能，might 把握更小",
      "should 表建议和'按理应该'；推测把握度排序：must（肯定）> should（按理）> may > might > can't（肯定不是）"
    ],
    examples: [
      { en: "You mustn't smoke here, but you don't have to leave.", cn: "不能抽烟（禁止），但也不必离开（没有离开的义务）。" },
      { en: "May I borrow your pen? — Yes, you may.", cn: "May I 表请求许可，比 Can I 正式。" },
      { en: "The light is on, so he must be at home.", cn: "灯亮着（依据）→ must be 表有把握的肯定推测。" }
    ],
    questions: [
      {
        sentence: "You ___ keep quiet in the library — it's the rule for everyone.",
        options: ["can", "may", "must", "would"],
        answer: 2,
        explanation: "图书馆保持安静是规章要求的义务，用 must（必须）。口诀辨析三兄弟：must 必须（义务）、mustn't 禁止、don't have to 不必。对比：can/may 只表'可以'，没有强制性。"
      },
      {
        sentence: "___ I use your dictionary for a minute? — Sure, here you are.",
        options: ["Must", "Should", "May", "Need"],
        answer: 2,
        explanation: "向对方请求许可用 May I...?（较正式礼貌）或 Can I...?（口语）。对比：Must I...? 问的是'我必须吗'（肯定回答要用 must），语义完全不同；回答许可用 may/can，不用 must。"
      },
      {
        sentence: "My grandfather is a good swimmer — when he was young, he ___ swim across this river.",
        options: ["can", "could", "may", "must"],
        answer: 1,
        explanation: "谈过去（when he was young）的一般能力用 could（can 的过去式）。口诀：'现在能 can，过去能 could'。对比：can 没有过去式用法，was able to 更强调'某一次成功做到了'。"
      },
      {
        sentence: "It's almost midnight. You ___ go to bed now, or you'll be sleepy in class.",
        options: ["should", "mustn't", "can", "would"],
        answer: 0,
        explanation: "给对方提建议（'你该睡了'）用 should。对比：must 语气太强，是命令不是建议；mustn't 是'千万别去睡'，正好说反。口诀：'should 是建议，must 是命令'。"
      },
      {
        sentence: "The living-room light is on, so both parents ___ be at home.",
        options: ["must", "can't", "needn't", "shouldn't"],
        answer: 0,
        explanation: "灯亮着是有依据的肯定推测，把握很大用 must be（一定在家）。口诀：'有据 must 肯定，无据 may/might，否定推测用 can't（不可能），不用 mustn't'。对比：can't be = 肯定不在，语义相反。"
      }
    ]
  },

  // ---------------- 7. 被动语态（B1，5 题） ----------------
  {
    id: "gram-passive",
    topic: "Passive Voice",
    titleCn: "被动语态",
    level: "B1",
    category: "voice",
    icon: "🔄",
    explanation: {
      en: "Use the passive when the receiver of the action matters more than the doer, or the doer is unknown/obvious. The formula is: be (in the right tense) + past participle. The tense is shown ONLY by the be verb; the participle never changes.",
      cn: "当动作的承受者比执行者更重要、或执行者不明自明时用被动语态。公式：be（随时态变化）+ 过去分词。时态信息全部体现在 be 动词上，过去分词永远不变——抓住这一点，被动语态就没有难题。"
    },
    rules: [
      "一般现在 am/is/are done；一般过去 was/were done；将来 will be done",
      "进行时被动中间加 being：am/is/are being done；过去进行 was/were being done",
      "情态动词被动：must/can/should + be + done；完成时被动：have/has/had been done"
    ],
    examples: [
      { en: "The room is cleaned every day.", cn: "一般现在被动：is + cleaned。" },
      { en: "A new hospital is being built near our school.", cn: "进行被动：is being built（正在被建）。" },
      { en: "The report must be handed in before Friday.", cn: "情态被动：must be handed in。" }
    ],
    questions: [
      {
        sentence: "Paper ___ by Cai Lun about two thousand years ago.",
        options: ["invented", "was invented", "is invented", "has invented"],
        answer: 1,
        explanation: "纸是'被发明'的（承受者作主语），ago 是过去时间，用一般过去被动 was invented。口诀：'见被动，先想 be + done，再把时态安在 be 上'。对比：invented 缺 be 动词，has invented 是主动完成，主谓关系都错了。"
      },
      {
        sentence: "The new library ___ at present, so we can't borrow books there yet.",
        options: ["is built", "is being built", "has been built", "will be built"],
        answer: 1,
        explanation: "at present（此刻）表正在进行，'图书馆正在被建'用现在进行被动 is being built。口诀：'进行被动夹 being：be + being + done'。对比：is built 是经常性动作，has been built 是已经建好，都与'还不能借书'矛盾。"
      },
      {
        sentence: "A new model of the phone ___ to the market next month.",
        options: ["will release", "will be released", "is releasing", "releases"],
        answer: 1,
        explanation: "手机是'被投放'市场的，next month 表将来，用 will be released（将来被动）。口诀：'will 后被动加 be done'。对比：will release 是主动（手机自己发布？），主宾关系颠倒。"
      },
      {
        sentence: "All homework must ___ in before Friday afternoon.",
        options: ["hand", "be handed", "is handed", "handed"],
        answer: 1,
        explanation: "情态动词的被动结构：must + be + 过去分词，作业是'被上交'的，用 be handed in。口诀：'情态被动 = 情态动词 + be + done'。对比：must hand 是主动（作业自己交自己），is handed 不能直接跟在 must 后。"
      },
      {
        sentence: "Thousands of trees ___ along the river every spring.",
        options: ["plant", "are planted", "is planted", "planted"],
        answer: 1,
        explanation: "树是'被种'的（被动），主语 thousands of trees 是复数，every spring 表一般性规律，用 are planted。双考点合一：被动 + 主谓一致。口诀：'被动先想 be done，单复数再落到 be 上'。"
      }
    ]
  },

  // ---------------- 8. 比较结构（B1，5 题） ----------------
  {
    id: "gram-comparison",
    topic: "Comparison",
    titleCn: "比较结构",
    level: "B1",
    category: "comparison",
    icon: "⚖️",
    explanation: {
      en: "Comparison has three levels: as...as (equal), comparative + than (two things), the most (three or more). Two special patterns cause most mistakes: modifying comparatives requires much / far / even / a lot (never very), and 'the + comparative..., the + comparative...' means 'the more..., the more...'.",
      cn: "比较分三档：as...as（同级）、比较级 + than（两者）、the most（三者以上）。两大易错点：修饰比较级要用 much / far / even / a lot，不能用 very；'the + 比较级..., the + 比较级...' 表示'越……越……'。倍数表达（twice as...as）也要整块记。"
    },
    rules: [
      "修饰比较级：much / far / even / a little / a lot + 比较级；very 只修饰原级",
      "'the + 比较级 + 主谓, the + 比较级 + 主谓' = 越……就越……",
      "倍数三句型：A is twice as...as B = A is twice the + n. of B = A is twice -er than B"
    ],
    examples: [
      { en: "Today is much hotter than yesterday.", cn: "much 修饰比较级 hotter，very 不行。" },
      { en: "The more you practice, the easier it becomes.", cn: "'越练越容易'：the + 比较级，the + 比较级。" },
      { en: "This room is twice as large as that one.", cn: "倍数放在 as...as 前面。" }
    ],
    questions: [
      {
        sentence: "This math problem is ___ more difficult than the one we did yesterday.",
        options: ["very", "so", "much", "too"],
        answer: 2,
        explanation: "修饰比较级 more difficult 只能用 much / far / even / a lot。口诀：'very 不配比较级，much / far / even 才配对'。对比：very / so / too 都只能修饰原级（very difficult），看到比较级就把它们排除。"
      },
      {
        sentence: "The harder you work, ___ grades you will get.",
        options: ["the better", "better", "the best", "more better"],
        answer: 0,
        explanation: "'the + 比较级 + 主谓，the + 比较级 + 主谓'表示'越……越……'：越努力，成绩越好。前半句已用 the harder，后半句必须 the better 呼应。口诀：'两个 the 手拉手，越……越……到白头'。more better 双重比较级，直接排除。"
      },
      {
        sentence: "This new box is three times ___ heavy as the old one.",
        options: ["so", "as", "than", "more"],
        answer: 1,
        explanation: "倍数 + as...as 是同级比较的倍数句型：three times as heavy as（是……的三倍重）。口诀：'倍数当家，as...as 跟班'。对比：three times more than 是另一句型（比……多三倍），不能和 as...as 混搭。"
      },
      {
        sentence: "After a whole day's hard work, nothing seems ___ than a hot bath.",
        options: ["relaxing", "more relaxing", "most relaxing", "the most relaxing"],
        answer: 1,
        explanation: "句中 hidden 比较对象是 nothing（= 没有任何事）和 a hot bath，两者相比用比较级 more relaxing，than 也给出提示。口诀：'见了 than 找比较级，highest 级要 three 加一'。most relaxing 缺少三者比较的语境。"
      },
      {
        sentence: "Although they are twins, Tom is not ___ tall as his brother.",
        options: ["so", "as", "than", "more"],
        answer: 1,
        explanation: "not as/so...as 表示'不如……那样……'，本题空后已有 as，构成 not as tall as。口诀：'原级比较 as...as，否定把 as 换 so 也行，但第二个 as 不能动'。注意：not so...as 中第一个 as 换成 so，第二个永远保留 as。"
      }
    ]
  },

  // ---------------- 9. 代词（A2，5 题） ----------------
  {
    id: "gram-pronouns",
    topic: "Pronouns",
    titleCn: "代词",
    level: "A2",
    category: "pronouns",
    icon: "👥",
    explanation: {
      en: "Pronouns replace nouns, and their FORM changes with their job in the sentence: subject pronouns (I, he), object pronouns (me, him), possessive adjectives (my, his) + noun, and possessive pronouns (mine, his) standing alone. Most errors come from mixing these roles.",
      cn: "代词的'格'由它在句中的职位决定：作主语用主格（I / he），作宾语或介词宾语用宾格（me / him），形容词性物主代词（my / his）后面必须跟名词，名词性物主代词（mine / his）单独使用。口诀：'看职位，选格子'。"
    },
    rules: [
      "主格作主语，宾格作动词/介词宾语：between you and me（介词后用宾格）",
      "形容词性物主代词（my/your/his）+ 名词；名词性物主代词（mine/yours/his）单独用 = 形容词性 + 名词",
      "both 两者都 / neither 两者都不 / either 两者任一；all / none / any 用于三者以上"
    ],
    examples: [
      { en: "This is your book. That one is mine.", cn: "mine = my book，名词性物主代词独立使用。" },
      { en: "Just between you and me, he is leaving.", cn: "介词 between 后用宾格 me。" },
      { en: "He has two pens, but neither works.", cn: "两者都不，用 neither。" }
    ],
    questions: [
      {
        sentence: "This schoolbag is mine. Where is ___?",
        options: ["you", "your", "yours", "yourself"],
        answer: 2,
        explanation: "空格后没有名词，需要单独使用的名词性物主代词 yours（= your schoolbag）。口诀：'形容词性的带名词，名词性的自己站'。对比：your 后面必须跟名词，单独站岗的位置轮不到它。"
      },
      {
        sentence: "Just between you and ___, I don't really like the plan.",
        options: ["I", "me", "my", "mine"],
        answer: 1,
        explanation: "between 是介词，介词后面一律用宾格 me。口诀：'介词身后站宾格'。同类：for me / with him / to us。中文'你和我之间'没有格的变化，这是中文母语者的高频错误点。"
      },
      {
        sentence: "I tried both keys, but ___ of them opened the heavy door.",
        options: ["none", "neither", "either", "both"],
        answer: 1,
        explanation: "前句 both keys 说明是两把钥匙，'两把都不'用 neither（谓语按单数处理）。口诀：'both 全都行，neither 全不行，either 任你选——都是'俩'字辈；三者以上才用 all / none / any'。对比：none 用于三者以上。"
      },
      {
        sentence: "Mr. Li is a friend of ___. We have known each other for twenty years.",
        options: ["me", "my", "mine", "I"],
        answer: 2,
        explanation: "双重所有格 a friend of mine = '我的（一个）朋友'，of 后面接名词性物主代词。口诀：'of 后要独立，mine / yours / his 站好位'。对比：a friend of me 不成立；a friend of my 是残缺（my 后面缺名词）。"
      },
      {
        sentence: "Tomorrow morning Tom and ___ are going to visit the science museum.",
        options: ["me", "my", "mine", "I"],
        answer: 3,
        explanation: "空格与 Tom 共同作主语（后面谓语是 are going），主语位置用主格 I。判断技巧：把 Tom and 去掉再读一遍——'___ am going' 只能填 I。口诀：'拆开念一念，主格宾格立刻现'。"
      }
    ]
  },

  // ---------------- 10. 主谓一致（B1，4 题） ----------------
  {
    id: "gram-agreement",
    topic: "Subject-Verb Agreement",
    titleCn: "主谓一致",
    level: "B1",
    category: "agreement",
    icon: "🤝",
    explanation: {
      en: "The verb must agree with the true subject in number. Three rules solve most questions: proximity (with neither...nor / either...or, the verb agrees with the NEARER subject), whole-unit subjects (time, money, distance = singular), and special quantifiers (the number of = singular; a number of = plural).",
      cn: "谓语动词必须和'真正的主语'在数上一致。三大规则：①就近原则——neither...nor / either...or 连接主语时，谓语和最近的主语一致；②整体原则——时间、金钱、距离作主语当单数；③the number of（……的数量）+ 单数，a number of（许多）+ 复数。"
    },
    rules: [
      "就近原则：neither...nor / either...or / not only...but also，谓语随最近的主语",
      "Ten years / five dollars / two miles 作整体概念，谓语用单数",
      "The number of + 复数名词 + 单数谓语；A number of + 复数名词 + 复数谓语"
    ],
    examples: [
      { en: "Neither the students nor the teacher is in the room.", cn: "谓语与最近的 teacher 一致，用 is。" },
      { en: "Ten years is a long time to wait.", cn: "十年作为一段时间整体，单数。" },
      { en: "The number of visitors is growing; a number of visitors come daily.", cn: "数量在增长（单数）；许多游客（复数）。" }
    ],
    questions: [
      {
        sentence: "Neither the students nor the teacher ___ in the classroom now.",
        options: ["are", "is", "were", "be"],
        answer: 1,
        explanation: "neither...nor 连接两个主语时用就近原则：谓语与最近的 the teacher（单数）一致，且 now 提示一般现在时，用 is。口诀：'or / nor 就近不就远'。对比：若把主语换成 neither the teacher nor the students，就要用 are。"
      },
      {
        sentence: "Ten years ___ really a short time in history.",
        options: ["is", "are", "were", "have been"],
        answer: 0,
        explanation: "Ten years（十年）在这里不是十个'一年'，而是一段时间的整体概念，谓语用单数 is。口诀：'时间金钱距离段，看作整体用单数'。同类：Five thousand dollars is a lot of money。"
      },
      {
        sentence: "The number of students taking online courses ___ increasing year by year.",
        options: ["are", "is", "have been", "were"],
        answer: 1,
        explanation: "The number of + 复数名词 意思是'……的数量'，真正主语是 number（单数），谓语用 is。口诀：'the number 数字本身单，a number 许多跟复数'。对比：A number of students are...（许多学生，复数）。"
      },
      {
        sentence: "Each of the boys in this class ___ his own schoolbag.",
        options: ["have", "has", "are having", "were having"],
        answer: 1,
        explanation: "each / every / everyone / everybody 作主语或修饰主语时，谓语一律用单数。Each of the boys + has。口诀：'each / every 孤家寡人，永远单数'。对比：The boys each have...（each 作同位语时谓语跟复数主语，位置变了规则也变）。"
      }
    ]
  },

  // ---------------- 11. 倒装与强调（B2，4 题） ----------------
  {
    id: "gram-inversion",
    topic: "Inversion & Emphasis",
    titleCn: "倒装与强调",
    level: "B2",
    category: "inversion_emphasis",
    icon: "🎩",
    explanation: {
      en: "Inversion puts (part of) the verb before the subject for emphasis, triggered by negative or limiting words at the start (never, not only, only when, so + adj/adv). The emphatic sentence It is/was + ... + that can highlight any part except the verb — remove the frame and the sentence should still be complete.",
      cn: "倒装 = 把（部分）动词提到主语前面以示强调。触发器：否定词或 only / so / such 开头（never, not only, only when, so + 形副词）。强调句 It is/was + 强调部分 + that：把 It is...that 去掉后句子仍完整就是强调句，不完整就是定语从句——这是最快的判断法。"
    },
    rules: [
      "否定/限制词句首 → 部分倒装（助动词提前）：Never have I... / Not only did he... / Only then did I... / So loudly did she... ",
      "部分倒装 = 只把助动词/情态动词提到主语前，实义动词留在原地",
      "强调句：It is/was + 被强调部分 + that（强调人可用 who）；去掉框架句子必须完整"
    ],
    examples: [
      { en: "Never have I seen such a mess.", cn: "Never 句首，助动词 have 提到主语 I 前。" },
      { en: "Only after the rain stopped did we continue the match.", cn: "only + 状语句首，did 提前。" },
      { en: "It was Tom that broke the window.", cn: "强调 Tom；去掉 It was...that → Tom broke the window 仍完整。" }
    ],
    questions: [
      {
        sentence: "Not only ___ the exam, but he also got the highest score in class.",
        options: ["he passed", "did he pass", "he did pass", "passed he"],
        answer: 1,
        explanation: "Not only 置于句首引导分句时必须部分倒装：助动词 did 提前到主语 he 之前，实义动词 pass 还原成原形。口诀：'否定句首来站岗，助动提前主语让'。对比：he passed 不倒装，是最高频错误；passed he 连助动词都没有，无从倒起。"
      },
      {
        sentence: "It was in 2008 ___ I first came to Beijing.",
        options: ["when", "which", "that", "since"],
        answer: 2,
        explanation: "强调句判断法：去掉 It was...that，剩下 in 2008 I first came to Beijing 依然完整 → 是强调句，只能用 that。口诀：'去框试读句完整，强调句型 that 定'。迷惑项 when：看到时间就选 when 是定势错误——强调句不管强调什么，一律 that（强调人可 who）。"
      },
      {
        sentence: "Only when you lose something ___ its true value.",
        options: ["you realize", "you will realize", "do you realize", "you do realize"],
        answer: 2,
        explanation: "Only + 状语（only when...）位于句首时，主句部分倒装：助动词 do 提前 → do you realize。口诀：'only 状语句首站，主句倒装别偷懒'。注意：倒装只发生在主句，only when 引导的从句本身不倒装。"
      },
      {
        sentence: "So loudly ___ that everyone in the hall heard her clearly.",
        options: ["she spoke", "did she speak", "she did speak", "spoke she"],
        answer: 1,
        explanation: "So + 副词（so loudly）置于句首，主句部分倒装，借助动词 did 提前：did she speak。口诀：'so / such 开头也倒装，助动提前记心上'。后半句 that everyone heard her 是结果状语从句，与 so...that 呼应。"
      }
    ]
  },

  // ---------------- 12. 虚拟语气（B2，6 题） ----------------
  {
    id: "gram-subjunctive",
    topic: "Subjunctive Mood",
    titleCn: "虚拟语气",
    level: "B2",
    category: "subjunctive",
    icon: "💭",
    explanation: {
      en: "The subjunctive describes unreal or imagined situations by 'shifting the verb one step into the past': unreal present uses past forms (if I were / I wish I knew), unreal past uses past perfect (if I had studied), and verbs of suggestion demand should + base verb (should can be omitted).",
      cn: "虚拟语气的本质是'时态往回退一步'来标记'不真实'：与现在相反用过去式（if I were / I wish I knew），与过去相反用过去完成（if I had studied），suggest / insist / demand 等词后的从句用 (should) + 动词原形。抓住'退一步'这个总纲，虚拟就不再零散。"
    },
    rules: [
      "与现在相反：If + 过去式（be 一律 were），主句 would + 原形；与过去相反：If + had done，主句 would have done",
      "wish + 过去式 = 但愿现在（事实相反）；wish + had done = 后悔过去",
      "suggest / demand / insist / order 等后的 that 从句用 (should) + 动词原形；It's (high) time + 过去式 = 该……了"
    ],
    examples: [
      { en: "If I were you, I would accept the offer.", cn: "与现在相反，be 一律用 were。" },
      { en: "If I had known earlier, I would have told you.", cn: "与过去相反：had known / would have told。" },
      { en: "The doctor suggested that he take more exercise.", cn: "suggest 后 (should) take，should 省略。" }
    ],
    questions: [
      {
        sentence: "If I ___ you, I would take the job without hesitation.",
        options: ["am", "was", "were", "be"],
        answer: 2,
        explanation: "与现在事实相反的虚拟条件句，be 动词不论人称一律用 were（If I were you 是固定表达）。口诀：'虚拟世界里，人人都是 were'。对比：was 是口语中的迁就写法，考试按 were 处理；am 是陈述语气，直接排除。"
      },
      {
        sentence: "I wish I ___ how to drive — then I could take the family on holiday.",
        options: ["know", "knew", "have known", "will know"],
        answer: 1,
        explanation: "wish 后的从句用虚拟：对现在的愿望把动词退一步用过去式 knew（事实是'现在不会开车'）。口诀：'wish 往后退一步：现在的事用过去式，过去的事用过去完成'。对比：I wish I had known 才是'早知道就好了'（后悔过去）。"
      },
      {
        sentence: "If you ___ harder last term, you would have passed the exam.",
        options: ["studied", "had studied", "have studied", "study"],
        answer: 1,
        explanation: "last term 锚定'与过去事实相反'：从句用过去完成 had studied，主句用 would have passed（已给出）。口诀：'过去虚拟 had 开路，would have 来收尾'。对比：studied 是第二条件句的从句形式，与主句 would have done 不配套。"
      },
      {
        sentence: "The doctor suggested that my father ___ more exercise every week.",
        options: ["takes", "took", "take", "would take"],
        answer: 2,
        explanation: "suggest / demand / insist / order 等词后的 that 从句用虚拟语气：(should) + 动词原形，should 可省略，所以是 take（不是 takes / took）。口诀：'建议命令和要求，should 省略原形留'。"
      },
      {
        sentence: "If I ___ your phone number, I would have called you last night.",
        options: ["have", "had", "had had", "would have"],
        answer: 2,
        explanation: "与过去事实相反（昨晚没打），从句用过去完成：had 的过去完成形式是 had had，看着别扭但结构正确。口诀：'had 的过去完成，had had 莫惊慌'。对比：had 是第二条件句从句形式，与主句 would have called 配错了档。"
      },
      {
        sentence: "It's already ten o'clock. It's high time we ___ home.",
        options: ["go", "went", "will go", "must go"],
        answer: 1,
        explanation: "固定句型 It's (high) time + 过去式，表示'早该做某事了'（用过去式标记虚拟，不是指过去），we went home = 我们早该回家了。口诀：'到了时候做某事，动词穿上过去式'。同类表达：It's time for us to go home（不定式版，不用虚拟）。"
      }
    ]
  }
];
