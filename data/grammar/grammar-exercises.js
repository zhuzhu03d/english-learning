var grammarExercises = [
  // ==================== TENSES (时态) ====================

  // 1. Present Simple
  {
    id: "tense-001",
    topic: "Present Simple",
    level: "A1",
    explanation: {
      en: "We use the present simple to talk about habits, routines, and general truths. It is also used for facts and permanent situations.",
      cn: "我们用一般现在时来谈论习惯、日常活动和普遍真理。它也用于陈述事实和永久性情况。"
    },
    rules: [
      "Subject + base verb (+ s/es for he/she/it)",
      "Negative: Subject + do/does not + base verb",
      "Question: Do/Does + subject + base verb?"
    ],
    examples: [
      { en: "She plays tennis every Sunday.", cn: "她每个星期天打网球。" },
      { en: "I don't like spicy food.", cn: "我不喜欢辣的食物。" },
      { en: "Do you speak English?", cn: "你会说英语吗？" }
    ],
    questions: [
      {
        sentence: "She ___ to school every day.",
        options: ["go", "goes", "going", "gone"],
        answer: 1,
        explanation: "Third person singular (she) requires 'goes' with -es ending."
      },
      {
        sentence: "They ___ breakfast at 7 o'clock.",
        options: ["eats", "eating", "eat", "ate"],
        answer: 2,
        explanation: "With plural subject 'they', we use the base form 'eat'."
      },
      {
        sentence: "He ___ not ___ coffee in the morning.",
        options: ["do / drink", "does / drinks", "doesn't / drink", "don't / drinks"],
        answer: 2,
        explanation: "Third person negative uses 'doesn't' + base verb 'drink'."
      },
      {
        sentence: "___ your brother work in a hospital?",
        options: ["Do", "Does", "Is", "Are"],
        answer: 1,
        explanation: "Questions with third person singular use 'Does'."
      },
      {
        sentence: "The sun ___ in the east.",
        options: ["rise", "rises", "rising", "rose"],
        answer: 1,
        explanation: "General truth: third person singular uses 'rises'."
      }
    ]
  },

  // 2. Present Continuous
  {
    id: "tense-002",
    topic: "Present Continuous",
    level: "A1",
    explanation: {
      en: "We use the present continuous for actions happening now, temporary situations, and future arrangements. It shows that an action is in progress at the moment of speaking.",
      cn: "我们用现在进行时表示正在发生的动作、临时情况和未来的安排。它表明动作在说话时刻正在进行中。"
    },
    rules: [
      "Subject + am/is/are + verb-ing",
      "Negative: Subject + am/is/are + not + verb-ing",
      "Question: Am/Is/Are + subject + verb-ing?"
    ],
    examples: [
      { en: "I am reading a book right now.", cn: "我现在正在读一本书。" },
      { en: "They are not watching TV at the moment.", cn: "他们此刻不在看电视。" },
      { en: "Is she working on her project?", cn: "她正在做她的项目吗？" }
    ],
    questions: [
      {
        sentence: "Look! It ___ outside.",
        options: ["rains", "is raining", "rain", "raining"],
        answer: 1,
        explanation: "'Look!' indicates action happening now, so use present continuous."
      },
      {
        sentence: "We ___ dinner at the moment.",
        options: ["have", "has", "are having", "having"],
        answer: 2,
        explanation: "'At the moment' indicates current action: 'are having'."
      },
      {
        sentence: "He ___ football this week because his leg hurts.",
        options: ["doesn't play", "isn't playing", "not play", "won't play"],
        answer: 1,
        explanation: "Temporary situation uses present continuous negative."
      },
      {
        sentence: "What ___ you ___ right now?",
        options: ["do / do", "are / doing", "is / doing", "did / do"],
        answer: 1,
        explanation: "Question about current action uses 'are ... doing'."
      },
      {
        sentence: "My parents ___ to Paris next month.",
        options: ["travel", "travels", "are traveling", "traveling"],
        answer: 2,
        explanation: "Future arrangement uses present continuous with time expression."
      }
    ]
  },

  // 3. Past Simple
  {
    id: "tense-003",
    topic: "Past Simple",
    level: "A1",
    explanation: {
      en: "We use the past simple for completed actions in the past, sequences of past events, and past habits. The action started and finished at a specific time in the past.",
      cn: "我们用一般过去时表示过去完成的动作、过去发生的一系列事件和过去的习惯。这个动作在过去某个特定时间开始并结束。"
    },
    rules: [
      "Regular verbs: Subject + verb-ed (or irregular past forms)",
      "Negative: Subject + did not + base verb",
      "Question: Did + subject + base verb?"
    ],
    examples: [
      { en: "I visited London last year.", cn: "我去年参观了伦敦。" },
      { en: "She didn't go to the party yesterday.", cn: "她昨天没有去参加聚会。" },
      { en: "Did you finish your homework?", cn: "你完成作业了吗？" }
    ],
    questions: [
      {
        sentence: "I ___ to the cinema yesterday.",
        options: ["go", "went", "going", "gone"],
        answer: 1,
        explanation: "Past simple of 'go' is the irregular form 'went'."
      },
      {
        sentence: "She ___ her homework before dinner.",
        options: ["finish", "finishes", "finished", "finishing"],
        answer: 2,
        explanation: "Completed past action: regular verb 'finish' + '-ed'."
      },
      {
        sentence: "They ___ not ___ the exam last week.",
        options: ["didn't / pass", "don't / pass", "didn't / passed", "don't / passed"],
        answer: 0,
        explanation: "Past simple negative: 'didn't' + base verb 'pass'."
      },
      {
        sentence: "___ you ___ your keys?",
        options: ["Do / find", "Did / found", "Did / find", "Do / found"],
        answer: 2,
        explanation: "Past question: 'Did' + base verb 'find'."
      },
      {
        sentence: "We ___ a great time at the beach last summer.",
        options: ["have", "had", "has", "having"],
        answer: 1,
        explanation: "Irregular past tense: 'have' becomes 'had'."
      }
    ]
  },

  // 4. Past Continuous
  {
    id: "tense-004",
    topic: "Past Continuous",
    level: "A2",
    explanation: {
      en: "We use the past continuous for actions that were in progress at a specific time in the past, longer actions interrupted by shorter ones, and describing background scenes in stories.",
      cn: "我们用过去进行时表示过去某一特定时间正在进行的动作、被较短动作打断的较长动作，以及描述故事中的背景场景。"
    },
    rules: [
      "Subject + was/were + verb-ing",
      "Negative: Subject + was/were + not + verb-ing",
      "Often used with 'while' or 'when' to show two simultaneous or interrupting actions"
    ],
    examples: [
      { en: "I was cooking when she called me.", cn: "她给我打电话时我正在做饭。" },
      { en: "They were studying all afternoon yesterday.", cn: "他们昨天整个下午都在学习。" },
      { en: "It was raining heavily at 8 PM last night.", cn: "昨晚八点时雨下得很大。" }
    ],
    questions: [
      {
        sentence: "What ___ you ___ at 9 o'clock last night?",
        options: ["did / do", "were / doing", "was / doing", "are / doing"],
        answer: 1,
        explanation: "Past continuous question about specific past time: 'were doing'."
      },
      {
        sentence: "While I ___ TV, the phone rang.",
        options: ["watched", "was watching", "watch", "am watching"],
        answer: 1,
        explanation: "Longer action in progress when interrupted: 'was watching'."
      },
      {
        sentence: "She ___ not ___ when I arrived.",
        options: ["wasn't / sleeping", "didn't / sleep", "isn't / sleeping", "weren't / sleeping"],
        answer: 0,
        explanation: "Past continuous negative: 'wasn't sleeping'."
      },
      {
        sentence: "The children ___ in the garden when it started to rain.",
        options: ["play", "played", "were playing", "are playing"],
        answer: 2,
        explanation: "Action in progress interrupted by another: 'were playing'."
      },
      {
        sentence: "He ___ through the park when he saw the accident.",
        options: ["walks", "walked", "was walking", "walking"],
        answer: 2,
        explanation: "Background action in progress: 'was walking'."
      }
    ]
  },

  // 5. Present Perfect
  {
    id: "tense-005",
    topic: "Present Perfect",
    level: "A2",
    explanation: {
      en: "We use the present perfect for actions that happened at an unspecified time before now, life experiences, and actions that started in the past and continue to the present. We often use 'for', 'since', 'ever', 'never', 'already', 'yet'.",
      cn: "我们用现在完成时表示在说话之前不确定时间发生的动作、人生经历，以及从过去开始持续到现在的动作。我们经常使用for、since、ever、never、already、yet等词。"
    },
    rules: [
      "Subject + have/has + past participle (V3)",
      "Negative: Subject + have/has + not + past participle",
      "Use 'since' for a point in time; use 'for' for a duration"
    ],
    examples: [
      { en: "I have lived here since 2010.", cn: "我从2010年起就住在这里。" },
      { en: "Have you ever been to Japan?", cn: "你去过日本吗？" },
      { en: "She hasn't finished her report yet.", cn: "她还没有完成她的报告。" }
    ],
    questions: [
      {
        sentence: "I ___ never ___ sushi before.",
        options: ["have / ate", "had / eaten", "have / eaten", "has / eat"],
        answer: 2,
        explanation: "Present perfect: 'have' + past participle 'eaten'."
      },
      {
        sentence: "They ___ in this company for ten years.",
        options: ["work", "worked", "have worked", "are working"],
        answer: 2,
        explanation: "Action from past continuing to present: 'have worked' + 'for'."
      },
      {
        sentence: "She ___ already ___ her lunch.",
        options: ["has / had", "have / has", "had / have", "is / having"],
        answer: 0,
        explanation: "Third person present perfect: 'has had' + 'already'."
      },
      {
        sentence: "___ you ___ the movie yet?",
        options: ["Did / see", "Have / seen", "Do / see", "Are / seeing"],
        answer: 1,
        explanation: "Experience question with 'yet': 'Have seen'."
      },
      {
        sentence: "We ___ each other since childhood.",
        options: ["know", "knew", "have known", "knowing"],
        answer: 2,
        explanation: "From past to present with 'since': 'have known'."
      }
    ]
  },

  // 6. Present Perfect Continuous
  {
    id: "tense-006",
    topic: "Present Perfect Continuous",
    level: "B1",
    explanation: {
      en: "We use the present perfect continuous for actions that started in the past and continue up to now, or recently finished actions with visible results. It emphasizes the duration of the activity.",
      cn: "我们用现在完成进行时表示从过去开始一直持续到现在的动作，或者最近完成但仍有可见结果的动作。它强调活动的持续时间。"
    },
    rules: [
      "Subject + have/has + been + verb-ing",
      "Emphasizes how long an action has continued",
      "Often used with 'for', 'since', 'all day', 'lately'"
    ],
    examples: [
      { en: "I have been waiting for two hours.", cn: "我已经等了两个小时了。" },
      { en: "She has been working here since January.", cn: "她从一月份起就在这里工作。" },
      { en: "It has been raining all morning.", cn: "整个上午一直在下雨。" }
    ],
    questions: [
      {
        sentence: "I ___ ___ English for five years.",
        options: ["have studied", "am studying", "have been studying", "studied"],
        answer: 2,
        explanation: "Emphasizing duration: 'have been studying' + time period."
      },
      {
        sentence: "She looks tired because she ___ all night.",
        options: ["worked", "has worked", "has been working", "is working"],
        answer: 2,
        explanation: "Recent activity with visible result: 'has been working'."
      },
      {
        sentence: "How long ___ you ___ here?",
        options: ["have / been", "are / being", "do / be", "did / be"],
        answer: 0,
        explanation: "Duration question: 'have been' + -ing form implied."
      },
      {
        sentence: "They ___ on this project since March.",
        options: ["work", "have worked", "have been working", "working"],
        answer: 2,
        explanation: "Ongoing activity from past: 'have been working' + since."
      },
      {
        sentence: "He ___ too much lately.",
        options: ["eats", "has eaten", "has been eating", "ate"],
        answer: 2,
        explanation: "Recent repeated activity: 'has been eating' + lately."
      }
    ]
  },

  // 7. Past Perfect
  {
    id: "tense-007",
    topic: "Past Perfect",
    level: "B1",
    explanation: {
      en: "We use the past perfect for actions that were completed before another action in the past. It is 'the past of the past'. It helps establish the sequence of events clearly.",
      cn: "我们用过去完成时表示在过去另一个动作之前已经完成的动作。它是"过去的过去"。它有助于清晰地建立事件的时间顺序。"
    },
    rules: [
      "Subject + had + past participle (V3)",
      "Used when one past action happened before another past action",
      "Often used with 'by the time', 'before', 'after', 'when', 'until'"
    ],
    examples: [
      { en: "When I arrived, the train had already left.", cn: "我到达的时候，火车已经开走了。" },
      { en: "She had finished dinner before he came home.", cn: "他回家之前，她已经吃完晚饭了。" },
      { en: "By the time we got there, they had closed the shop.", cn: "我们到那里的时候，他们已经关门了。" }
    ],
    questions: [
      {
        sentence: "When I got home, my mother ___ already ___ dinner.",
        options: ["has / cooked", "had / cooked", "was / cooking", "cooked"],
        answer: 1,
        explanation: "Action completed before another past action: 'had cooked'."
      },
      {
        sentence: "She ___ the book before she saw the movie.",
        options: ["reads", "read", "had read", "has read"],
        answer: 2,
        explanation: "Earlier past action: 'had read' before another past event."
      },
      {
        sentence: "By the time he was 20, he ___ three languages.",
        options: ["learned", "had learned", "has learned", "learning"],
        answer: 1,
        explanation: "Completed before a past point: 'had learned'."
      },
      {
        sentence: "I realized I ___ my wallet at home.",
        options: ["leave", "left", "had left", "have left"],
        answer: 2,
        explanation: "Realization about earlier past action: 'had left'."
      },
      {
        sentence: "They ___ each other for years before they met in person.",
        options: ["know", "knew", "had known", "have known"],
        answer: 2,
        explanation: "State existing before past meeting: 'had known'."
      }
    ]
  },

  // 8. Future Simple
  {
    id: "tense-008",
    topic: "Future Simple",
    level: "A2",
    explanation: {
      en: "We use the future simple (will) for predictions, spontaneous decisions, promises, offers, and future facts. 'Be going to' is used for plans and intentions, and predictions based on evidence.",
      cn: "我们用一般将来时(will)来表达预测、即时的决定、承诺、提议和将来的事实。'Be going to'用于计划和意图，以及基于证据的预测。"
    },
    rules: [
      "Subject + will + base verb (for predictions, decisions, promises)",
      "Subject + be going to + base verb (for plans, intentions)",
      "Negative: won't (will not) / isn't/aren't going to"
    ],
    examples: [
      { en: "I think it will rain tomorrow.", cn: "我觉得明天会下雨。" },
      { en: "I'm going to study medicine at university.", cn: "我打算在大学学医。" },
      { en: "I'll help you with your bags.", cn: "我来帮你拿包。" }
    ],
    questions: [
      {
        sentence: "Don't worry, I ___ you with your homework.",
        options: ["help", "will help", "am helping", "helped"],
        answer: 1,
        explanation: "Promise/offer uses 'will help'."
      },
      {
        sentence: "Look at those clouds! It ___.",
        options: ["will rain", "is going to rain", "rains", "rained"],
        answer: 1,
        explanation: "Prediction based on evidence: 'is going to rain'."
      },
      {
        sentence: "She ___ travel to Japan next summer.",
        options: ["will", "is going to", "shall", "would"],
        answer: 1,
        explanation: "Plan/intention: 'is going to travel'."
      },
      {
        sentence: "I think robots ___ do most housework in the future.",
        options: ["are going to", "will", "shall", "would"],
        answer: 1,
        explanation: "Prediction about the distant future: 'will'."
      },
      {
        sentence: "___ you ___ to the party tonight?",
        options: ["Will / come", "Do / come", "Are / coming", "Did / come"],
        answer: 0,
        explanation: "Simple future question: 'Will you come'."
      }
    ]
  },

  // 9. Future Continuous
  {
    id: "tense-009",
    topic: "Future Continuous",
    level: "B1",
    explanation: {
      en: "We use the future continuous for actions that will be in progress at a specific time in the future, and for routine or expected future activities. It emphasizes that an action will be ongoing, not completed.",
      cn: "我们用将来进行时表示将来某一特定时间正在进行的动作，以及常规或预期的未来活动。它强调动作将是正在进行中的，而非已经完成。"
    },
    rules: [
      "Subject + will be + verb-ing",
      "Describes an action in progress at a specific future time",
      "Polite way to ask about someone's plans or inquire about future activities"
    ],
    examples: [
      { en: "This time tomorrow, I will be flying to Tokyo.", cn: "明天这个时候，我将在飞往东京的途中。" },
      { en: "She will be working at 3 PM tomorrow.", cn: "明天下午三点她将在工作。" },
      { en: "Will you be using the car this evening?", cn: "今晚你会用车吗？" }
    ],
    questions: [
      {
        sentence: "At 10 PM tonight, I ___ a movie.",
        options: ["watch", "will watch", "will be watching", "watching"],
        answer: 2,
        explanation: "Action in progress at specific future time: 'will be watching'."
      },
      {
        sentence: "Don't call me at 8 AM; I ___ in a meeting.",
        options: ["will be", "will have been", "am", "was"],
        answer: 0,
        explanation: "Future ongoing activity: 'will be' + -ing implied by context."
      },
      {
        sentence: "This time next year, we ___ in our new house.",
        options: ["live", "will live", "will be living", "living"],
        answer: 2,
        explanation: "State/action ongoing at future time: 'will be living'."
      },
      {
        sentence: "___ you ___ anything special this weekend?",
        options: ["Will / do", "Are / doing", "Will / be doing", "Do / do"],
        answer: 2,
        explanation: "Polite inquiry about future plans: 'Will be doing'."
      },
      {
        sentence: "In five years' time, she probably ___ still ___ here.",
        options: ["works / working", "will / work", "will be / working", "is / working"],
        answer: 2,
        explanation: "Continuing action at future point: 'will be working'."
      }
    ]
  },

  // 10. Future Perfect
  {
    id: "tense-010",
    topic: "Future Perfect",
    level: "B2",
    explanation: {
      en: "We use the future perfect for actions that will be completed before a certain point in the future. It connects the present to a deadline in the future, showing what will have been accomplished by then.",
      cn: "我们用将来完成时表示在未来某一点之前将会完成的动作。它连接现在与未来的截止时间，展示到那时将已完成什么。"
    },
    rules: [
      "Subject + will have + past participle (V3)",
      "Always used with a time expression indicating a future deadline",
      "Common markers: 'by', 'by the time', 'before', 'within'"
    ],
    examples: [
      { en: "By next year, I will have saved enough money.", cn: "到明年，我就存够钱了。" },
      { en: "She will have finished the project by Friday.", cn: "她将在周五前完成这个项目。" },
      { en: "Will you have graduated by 2027?", cn: "你在2027年前会毕业吗？" }
    ],
    questions: [
      {
        sentence: "By the time you arrive, we ___ dinner.",
        options: ["will have", "have", "will have had", "had"],
        answer: 2,
        explanation: "Completed before future point: 'will have had'."
      },
      {
        sentence: "She ___ this book by tomorrow evening.",
        options: ["will finish", "will have finished", "finishes", "finished"],
        answer: 1,
        explanation: "Completion before future deadline: 'will have finished'."
      },
      {
        sentence: "___ they ___ the construction by next month?",
        options: ["Will / complete", "Will / have completed", "Do / complete", "Did / complete"],
        answer: 1,
        explanation: "Future perfect question: 'Will have completed'."
      },
      {
        sentence: "In two hours, the movie ___.",
        options: ["ends", "will end", "will have ended", "ended"],
        answer: 2,
        explanation: "Action completed by future time: 'will have ended'."
      },
      {
        sentence: "By 2030, scientists ___ a cure for this disease.",
        options: ["find", "found", "will find", "will have found"],
        answer: 3,
        explanation: "Discovery completed by future date: 'will have found'."
      }
    ]
  },

  // ==================== MODALS (情态动词) ====================

  // 11. Can/Could
  {
    id: "modal-001",
    topic: "Can/Could",
    level: "A1",
    explanation: {
      en: "'Can' expresses ability, permission, possibility, and requests. 'Could' is the past form of 'can', but also used for polite requests, suggestions, and theoretical possibility.",
      cn: "'Can'表达能力、许可、可能性和请求。'Could'是can的过去式，但也用于礼貌请求、建议和理论上的可能性。"
    },
    rules: [
      "Can/Could + base verb (no 'to', no -s/-es)",
      "Can = ability/permission now; Could = ability in past OR polite request",
      "Negative: cannot/can't / could not/couldn't"
    ],
    examples: [
      { en: "I can swim very well.", cn: "我游泳游得很好。" },
      { en: "Could you please open the window?", cn: "你能帮我打开窗户吗？" },
      { en: "She couldn't come to the meeting yesterday.", cn: "她昨天没能来参加会议。" }
    ],
    questions: [
      {
        sentence: "___ you speak French?",
        options: ["Do", "Can", "Are", "Will"],
        answer: 1,
        explanation: "Asking about ability: 'Can you speak'."
      },
      {
        sentence: "When I was young, I ___ run very fast.",
        options: ["can", "could", "may", "might"],
        answer: 1,
        explanation: "Past ability: 'could run'."
      },
      {
        sentence: "I'm sorry, I ___ not come to your party.",
        options: ["don't", "can't", "didn't", "won't"],
        answer: 1,
        explanation: "Inability: 'can't come'."
      },
      {
        sentence: "___ I borrow your pen, please?",
        options: ["Will", "Do", "Could", "Am"],
        answer: 2,
        explanation: "Polite request: 'Could I borrow'."
      },
      {
        sentence: "You ___ see the mountains from here on a clear day.",
        options: ["can", "must", "should", "need"],
        answer: 0,
        explanation: "Possibility/ability: 'can see'."
      }
    ]
  },

  // 12. May/Might
  {
    id: "modal-002",
    topic: "May/Might",
    level: "A2",
    explanation: {
      en: "'May' and 'Might' express possibility (with 'might' being less certain), permission (formal), and wishes. They are similar in meaning, but 'might' suggests a lower probability than 'may'.",
      cn: "'May'和'Might'表达可能性（might的可能性更小）、正式许可和愿望。它们意思相似，但'might'比'may'暗示的概率更低。"
    },
    rules: [
      "May/Might + base verb",
      "For possibility: May (50% chance) > Might (30% chance)",
      "May is more formal for giving permission"
    ],
    examples: [
      { en: "It may rain later today.", cn: "今天晚些时候可能会下雨。" },
      { en: "May I come in?", cn: "我可以进来吗？" },
      { en: "She might be at the library.", cn: "她可能在图书馆。" }
    ],
    questions: [
      {
        sentence: "Take an umbrella; it ___ rain later.",
        options: ["must", "may", "need", "can"],
        answer: 1,
        explanation: "Possibility: 'may rain'."
      },
      {
        sentence: "___ I ask a question?",
        options: ["Do", "Will", "May", "Should"],
        answer: 2,
        explanation: "Formal permission request: 'May I ask'."
      },
      {
        sentence: "Where is John? He ___ be in his office.",
        options: ["must", "may", "can", "need"],
        answer: 1,
        explanation: "Uncertainty/possibility: 'may be'."
      },
      {
        sentence: "We ___ go to the beach if the weather is nice.",
        options: ["may", "must", "should", "need to"],
        answer: 0,
        explanation: "Possible plan: 'may go'."
      },
      {
        sentence: "Don't wait for him; he ___ not come today.",
        options: ["may", "mustn't", "needn't", "couldn't"],
        answer: 0,
        explanation: "Negative possibility: 'may not come'."
      }
    ]
  },

  // 13. Must/Have to
  {
    id: "modal-003",
    topic: "Must/Have to",
    level: "A2",
    explanation: {
      en: "'Must' expresses strong obligation (personal feeling), necessity, and logical conclusion. 'Have to' expresses external obligation (rules, laws). In negative, 'mustn't' means prohibition, while 'don't have to' means no obligation.",
      cn: "'Must'表达强烈的义务（个人感觉）、必要性和逻辑结论。'Have to'表达外部义务（规则、法律）。否定形式中，'mustn't'表示禁止，而'don't have to'表示没有必要。"
    },
    rules: [
      "Must / Have to + base verb (obligation/necessity)",
      "Must = internal obligation; Have to = external obligation",
      "Mustn't = prohibition; Don't have to = no obligation (optional)"
    ],
    examples: [
      { en: "You must wear a seatbelt while driving.", cn: "开车时你必须系安全带。" },
      { en: "I have to submit the report by Friday.", cn: "我必须在周五前提交报告。" },
      { en: "You mustn't smoke in this building.", cn: "你禁止在这栋楼里吸烟。" }
    ],
    questions: [
      {
        sentence: "Students ___ wear uniforms at this school.",
        options: ["must", "can", "may", "could"],
        answer: 0,
        explanation: "School rule/obligation: 'must wear'."
      },
      {
        sentence: "I ___ go to the doctor tomorrow; I have an appointment.",
        options: ["must", "can", "may", "might"],
        answer: 0,
        explanation: "Personal necessity: 'must go'."
      },
      {
        sentence: "You ___ bring gifts; it's optional.",
        options: ["mustn't", "don't have to", "must", "haven't to"],
        answer: 1,
        explanation: "No obligation: 'don't have to'."
      },
      {
        sentence: "Look at those dark clouds! It ___ rain soon.",
        options: ["must", "has to", "can", "need"],
        answer: 0,
        explanation: "Logical deduction: 'must rain'."
      },
      {
        sentence: "Visitors ___ touch the exhibits in the museum.",
        options: ["don't have to", "mustn't", "needn't", "cannot"],
        answer: 1,
        explanation: "Prohibition: 'mustn't touch'."
      }
    ]
  },

  // 14. Should/Ought to
  {
    id: "modal-004",
    topic: "Should/Ought to",
    level: "A2",
    explanation: {
      en: "'Should' and 'ought to' express advice, recommendation, expectation, and mild obligation. They suggest what is the right or best thing to do. 'Should' is much more common than 'ought to' in modern English.",
      cn: "'Should'和'ought to'表达建议、推荐、期望和温和的义务。它们建议什么是正确或最好的做法。在现代英语中'should'比'ought to'常用得多。"
    },
    rules: [
      "Should + base verb; Ought to + base verb",
      "Give advice or say what is right/best",
      "Negative: shouldn't / ought not to"
    ],
    examples: [
      { en: "You should eat more vegetables.", cn: "你应该多吃蔬菜。" },
      { en: "She ought to apologize for her mistake.", cn: "她应该为她的错误道歉。" },
      { en: "We shouldn't waste water.", cn: "我们不应该浪费水。" }
    ],
    questions: [
      {
        sentence: "You ___ study harder if you want good grades.",
        options: ["must", "should", "can", "may"],
        answer: 1,
        explanation: "Advice/recommendation: 'should study'."
      },
      {
        sentence: "It's late. You ___ go to bed now.",
        options: ["ought to", "can", "might", "could"],
        answer: 0,
        explanation: "Advice: 'ought to go'."
      },
      {
        sentence: "You ___ be rude to elderly people.",
        options: ["shouldn't", "mustn't", "don't have to", "needn't"],
        answer: 0,
        explanation: "Negative advice: 'shouldn't be'."
      },
      {
        sentence: "The train ___ arrive in five minutes.",
        options: ["should", "must", "can", "will"],
        answer: 0,
        explanation: "Expectation: 'should arrive'."
      },
      {
        sentence: "What ___ I do in this situation?",
        options: ["do", "should", "can", "may"],
        answer: 1,
        explanation: "Asking for advice: 'should I do'."
      }
    ]
  },

  // 15. Would
  {
    id: "modal-005",
    topic: "Would",
    level: "B1",
    explanation: {
      en: "'Would' is used for polite requests, offers, invitations, preferences, hypothetical situations (conditionals), and past habits. It makes language sound softer and more courteous.",
      cn: "'Would'用于礼貌请求、提议、邀请、偏好、假设情况（条件句）和过去的习惯。它使语言听起来更加柔和和礼貌。"
    },
    rules: [
      "Would + base verb",
      "Would like = polite way to express desire/preference",
      "Would rather = preference between options"
    ],
    examples: [
      { en: "Would you like some coffee?", cn: "你想喝点咖啡吗？" },
      { en: "I would rather stay home tonight.", cn: "我今晚宁愿待在家里。" },
      { en: "When I was young, I would play outside every day.", cn: "我小时候每天都会在外面玩。" }
    ],
    questions: [
      {
        sentence: "___ you like to join us for dinner?",
        options: ["Do", "Will", "Would", "Can"],
        answer: 2,
        explanation: "Polite invitation: 'Would you like'."
      },
      {
        sentence: "If I were rich, I ___ travel around the world.",
        options: ["will", "would", "can", "may"],
        answer: 1,
        explanation: "Hypothetical (second conditional): 'would travel'."
      },
      {
        sentence: "I ___ rather tea than coffee, please.",
        options: ["would", "will", "should", "could"],
        answer: 0,
        explanation: "Preference: 'would rather'."
      },
      {
        sentence: "___ you mind opening the door?",
        options: ["Do", "Will", "Would", "Can"],
        answer: 2,
        explanation: "Very polite request: 'Would you mind'."
      },
      {
        sentence: "She said she ___ help me if she could.",
        options: ["will", "would", "can", "may"],
        answer: 1,
        explanation: "Reported conditional: 'would help'."
      }
    ]
  },

  // ==================== CONDITIONALS (条件句) ====================

  // 16. Zero Conditional
  {
    id: "cond-001",
    topic: "Zero Conditional",
    level: "A2",
    explanation: {
      en: "The zero conditional describes general truths, scientific facts, and things that are always true under certain conditions. Both clauses use the present simple. If/when can both be used interchangeably.",
      cn: "零条件句描述普遍真理、科学事实和在特定条件下总是成立的事情。两个分句都用一般现在时。If和when可以互换使用。"
    },
    rules: [
      "If/When + present simple, ... present simple",
      "Describes facts, truths, and habitual results",
      "'If' and 'when' can often be used interchangeably"
    ],
    examples: [
      { en: "If you heat ice, it melts.", cn: "如果你加热冰，它就会融化。" },
      { en: "When water reaches 100 degrees, it boils.", cn: "当水温达到100度时，它会沸腾。" },
      { en: "If I don't sleep well, I feel tired.", cn: "如果我睡不好，我就会感到累。" }
    ],
    questions: [
      {
        sentence: "If you mix red and blue, you ___ purple.",
        options: ["get", "got", "will get", "would get"],
        answer: 0,
        explanation: "General truth/fact: present simple 'get'."
      },
      {
        sentence: "Plants die if they ___ enough water.",
        options: ["don't get", "didn't get", "won't get", "wouldn't get"],
        answer: 0,
        explanation: "Scientific fact: present simple negative."
      },
      {
        sentence: "___ you press this button, the machine starts.",
        options: ["If", "When", "Both A and B", "Neither"],
        answer: 2,
        explanation: "Both 'if' and 'when' work for general truths."
      },
      {
        sentence: "If iron gets wet, it ___.",
        options: ["rust", "rusts", "rusted", "will rust"],
        answer: 1,
        explanation: "Scientific fact: third person singular 'rusts'."
      },
      {
        sentence: "People get sick if they ___ unhealthy food.",
        options: ["eat", "ate", "will eat", "would eat"],
        answer: 0,
        explanation: "General truth about health: present simple 'eat'."
      }
    ]
  },

  // 17. First Conditional
  {
    id: "cond-002",
    topic: "First Conditional",
    level: "A2",
    explanation: {
      en: "The first conditional talks about real possibilities in the future. It describes situations that are likely to happen if a condition is met. The if-clause uses present simple, and the main clause uses will + verb.",
      cn: "第一条件句谈论将来真实的可能性。它描述如果条件满足就很可能发生的情况。if从句用一般现在时，主句用will+动词。"
    },
    rules: [
      "If + present simple, ... will + base verb",
      "Describes real, likely future possibilities",
      "The order can be reversed: 'I will... if...'"
    ],
    examples: [
      { en: "If it rains tomorrow, I will stay at home.", cn: "如果明天下雨，我就待在家里。" },
      { en: "She will pass the exam if she studies hard.", cn: "如果她努力学习，她会通过考试。" },
      { en: "If you don't hurry, you'll miss the bus.", cn: "如果你不快点，你会错过公交车。" }
    ],
    questions: [
      {
        sentence: "If I ___ time, I will visit you.",
        options: ["have", "had", "will have", "would have"],
        answer: 0,
        explanation: "If-clause: present simple 'have'."
      },
      {
        sentence: "She ___ angry if you lie to her.",
        options: ["is", "will be", "would be", "was"],
        answer: 1,
        explanation: "Main clause: 'will be' for future result."
      },
      {
        sentence: "If it ___ sunny tomorrow, we'll go to the beach.",
        options: ["is", "will be", "was", "would be"],
        answer: 0,
        explanation: "If-clause always uses present simple for future conditions."
      },
      {
        sentence: "What ___ you do if you lose your job?",
        options: ["will", "would", "do", "did"],
        answer: 0,
        explanation: "Real future possibility: 'will you do'."
      },
      {
        sentence: "If you help me, I ___ you too.",
        options: ["help", "will help", "would help", "helped"],
        answer: 1,
        explanation: "Future promise/result: 'will help'."
      }
    ]
  },

  // 18. Second Conditional
  {
    id: "cond-003",
    topic: "Second Conditional",
    level: "B1",
    explanation: {
      en: "The second conditional describes imaginary, unlikely, or hypothetical situations in the present or future. It is also used to give advice. The if-clause uses past simple, and the main clause would + verb. Note: 'were' is used for all subjects in formal English.",
      cn: "第二条件句描述现在或将来的想象、不太可能或假设的情况。它也用于提建议。if从句用一般过去时，主句用would+动词。注意：正式英语中所有主语都用'were'。"
    },
    rules: [
      "If + past simple, ... would + base verb",
      "Describes unreal, imaginary, or hypothetical situations",
      "Formal: 'If I were...' (not 'was')"
    ],
    examples: [
      { en: "If I had a million dollars, I would buy a big house.", cn: "如果我有一百万美元，我会买一栋大房子。" },
      { en: "If I were you, I would accept the offer.", cn: "如果我是你，我会接受这个提议。" },
      { en: "What would you do if you won the lottery?", cn: "如果你中了彩票，你会做什么？" }
    ],
    questions: [
      {
        sentence: "If I ___ a bird, I would fly everywhere.",
        options: ["am", "was", "were", "be"],
        answer: 2,
        explanation: "Hypothetical: formal usage prefers 'were'."
      },
      {
        sentence: "If she ___ more time, she would learn piano.",
        options: ["has", "had", "would have", "have"],
        answer: 1,
        explanation: "If-clause: past simple 'had' for hypothetical."
      },
      {
        sentence: "What ___ you do if you saw a ghost?",
        options: ["will", "would", "do", "did"],
        answer: 1,
        explanation: "Imaginary situation: 'would you do'."
      },
      {
        sentence: "If I ___ how to cook, I would make dinner.",
        options: ["know", "knew", "known", "knowing"],
        answer: 1,
        explanation: "Hypothetical ability: past simple 'knew'."
      },
      {
        sentence: "They would travel more if they ___ more money.",
        options: ["have", "had", "would have", "having"],
        answer: 1,
        explanation: "Unreal condition: past simple 'had'."
      }
    ]
  },

  // 19. Third Conditional
  {
    id: "cond-004",
    topic: "Third Conditional",
    level: "B2",
    explanation: {
      en: "The third conditional talks about unreal situations in the past - things that didn't happen and their imaginary results. It expresses regret or criticism about past events. The if-clause uses past perfect, and the main clause uses would have + past participle.",
      cn: "第三条件句谈论过去不真实的情况——没有发生的事情及其想象的结果。它表达对过去事件的遗憾或批评。if从句用过去完成时，主句用would have+过去分词。"
    },
    rules: [
      "If + past perfect (had + V3), ... would have + V3",
      "Describes unreal past situations and their imagined results",
      "Expresses regret: 'If I had known...'"
    ],
    examples: [
      { en: "If I had studied harder, I would have passed the exam.", cn: "如果我更努力地学习，我就会通过考试了。" },
      { en: "She would have called if she had known about the meeting.", cn: "如果她知道会议的事，她会打电话的。" },
      { en: "If it hadn't rained, we would have gone to the park.", cn: "如果没下雨的话，我们就去公园了。" }
    ],
    questions: [
      {
        sentence: "If I ___ you were coming, I would have waited.",
        options: ["know", "knew", "had known", "known"],
        answer: 2,
        explanation: "Unreal past condition: 'had known'."
      },
      {
        sentence: "She ___ the job if she had prepared better.",
        options: ["gets", "got", "would get", "would have got"],
        answer: 3,
        explanation: "Unreal past result: 'would have got'."
      },
      {
        sentence: "If they ___ earlier, they wouldn't have missed the train.",
        options: ["leave", "left", "had left", "leaving"],
        answer: 2,
        explanation: "Unreal past condition: 'had left'."
      },
      {
        sentence: "I would have helped you if you ___ me.",
        options: ["ask", "asked", "had asked", "asking"],
        answer: 2,
        explanation: "Third conditional if-clause: 'had asked'."
      },
      {
        sentence: "If he hadn't been so tired, he ___ to the party.",
        options: ["goes", "went", "would go", "would have gone"],
        answer: 3,
        explanation: "Unreal past result: 'would have gone'."
      }
    ]
  },

  // ==================== PASSIVE VOICE (被动语态) ====================

  // 20. Basic Passive
  {
    id: "passive-001",
    topic: "Basic Passive Voice",
    level: "A2",
    explanation: {
      en: "The passive voice is used when the focus is on the action or the object, not who performed the action. The object of an active sentence becomes the subject of a passive sentence. Form: be + past participle.",
      cn: "被动语态用于焦点在于动作或对象，而不是谁执行动作时。主动句的宾语变成被动句的主语。形式：be+过去分词。"
    },
    rules: [
      "Object becomes subject + appropriate form of 'be' + past participle (+ by agent)",
      "Tense is shown by the form of 'be'",
      "Agent ('by...') is often omitted when obvious or unknown"
    ],
    examples: [
      { en: "The cake was baked by Mary.", cn: "蛋糕是玛丽烤的。" },
      { en: "English is spoken in many countries.", cn: "许多国家都说英语。" },
      { en: "The letter was written yesterday.", cn: "这封信是昨天写的。" }
    ],
    questions: [
      {
        sentence: "This car ___ in Japan.",
        options: ["makes", "made", "is made", "making"],
        answer: 2,
        explanation: "Present simple passive: 'is made'."
      },
      {
        sentence: "The window ___ by the kids.",
        options: ["broke", "broken", "was broken", "is breaking"],
        answer: 2,
        explanation: "Past simple passive: 'was broken'."
      },
      {
        sentence: "Football ___ all over the world.",
        options: ["plays", "played", "is played", "playing"],
        answer: 2,
        explanation: "General fact in passive: 'is played'."
      },
      {
        sentence: "These photos ___ last summer.",
        options: ["took", "taken", "were taken", "taking"],
        answer: 2,
        explanation: "Past simple passive: 'were taken'."
      },
      {
        sentence: "The homework ___ by every student.",
        options: ["must finish", "must be finished", "must finished", "must finishing"],
        answer: 1,
        explanation: "Modal passive: 'must be finished'."
      }
    ]
  },

  // 21. Advanced Passive
  {
    id: "passive-002",
    topic: "Advanced Passive Voice",
    level: "B1",
    explanation: {
      en: "Advanced passive includes passive forms with different tenses (present/past perfect, continuous), modals, infinitives, and gerunds. Double passives and causative structures are also part of advanced passive usage.",
      cn: "高级被动语态包括不同时态（现在/过去完成时、进行时）的被动形式、情态动词、不定式和动名词的被动语态。双重被动和使役结构也是高级被动用法的一部分。"
    },
    rules: [
      "Perfect passive: have/has/had + been + V3",
      "Continuous passive: be + being + V3",
      "Modal passive: modal + be + V3"
    ],
    examples: [
      { en: "The project has been completed successfully.", cn: "项目已成功完成。" },
      { en: "The house is being renovated at the moment.", cn: "房子目前正在翻新中。" },
      { en: "The report should be submitted by Friday.", cn: "报告应在周五前提交。" }
    ],
    questions: [
      {
        sentence: "The bridge ___ built yet.",
        options: ["hasn't been", "isn't", "wasn't", "won't be"],
        answer: 0,
        explanation: "Present perfect passive: 'hasn't been built'."
      },
      {
        sentence: "A new hospital ___ in our town right now.",
        options: ["builds", "built", "is being built", "being built"],
        answer: 2,
        explanation: "Present continuous passive: 'is being built'."
      },
      {
        sentence: "All tickets ___ sold out by noon.",
        options: ["had been", "have been", "were being", "are"],
        answer: 0,
        explanation: "Past perfect passive: 'had been sold'."
      },
      {
        sentence: "Your application ___ processed within 5 days.",
        options: ["will be", "is", "was", "been"],
        answer: 0,
        explanation: "Future passive: 'will be processed'."
      },
      {
        sentence: "The problem should ___ by professionals.",
        options: ["solve", "solved", "be solved", "solving"],
        answer: 2,
        explanation: "Modal passive: 'should be solved'."
      }
    ]
  },

  // ==================== RELATIVE CLAUSES (定语从句) ====================

  // 22. Who/Which/That
  {
    id: "relative-001",
    topic: "Who/Which/That",
    level: "A2",
    explanation: {
      en: "Relative clauses give extra information about a noun using relative pronouns. 'Who' is for people, 'which' is for things/animals, and 'that' can replace both in defining (restrictive) clauses. Defining clauses are essential to the meaning and have no commas.",
      cn: "定语从句使用关系代词给名词提供额外信息。'Who'用于人，'which'用于事物/动物，'that'可以在限定（限制性）从句中替代两者。限定从句对意义至关重要，不用逗号分隔。"
    },
    rules: [
      "Who = for people (subject/object)",
      "Which = for things and animals",
      "That = can replace who/which in defining clauses"
    ],
    examples: [
      { en: "The man who lives next door is a doctor.", cn: "住在隔壁的那个人是医生。" },
      { en: "The book which I bought is very interesting.", cn: "我买的那本书非常有趣。" },
      { en: "The car that parked here is mine.", cn: "停在这里的那辆车是我的。" }
    ],
    questions: [
      {
        sentence: "The woman ___ is speaking is my teacher.",
        options: ["who", "which", "what", "whose"],
        answer: 0,
        explanation: "For people as subject: 'who'."
      },
      {
        sentence: "This is the movie ___ I told you about.",
        options: ["who", "which", "whom", "whose"],
        answer: 1,
        explanation: "For thing as object: 'which'."
      },
      {
        sentence: "The dog ___ bit me ran away.",
        options: ["who", "which", "that", "Both B and C"],
        answer: 3,
        explanation: "For animal: both 'which' and 'that' work."
      },
      {
        sentence: "I know a girl ___ can speak five languages.",
        options: ["which", "who", "that", "Both B and C"],
        answer: 3,
        explanation: "For person: both 'who' and 'that' work."
      },
      {
        sentence: "Is this the phone ___ you lost?",
        options: ["who", "which", "whom", "whose"],
        answer: 1,
        explanation: "For thing as object: 'which'."
      }
    ]
  },

  // 23. Whose/Whom/Where
  {
    id: "relative-002",
    topic: "Whose/Whom/Where",
    level: "B1",
    explanation: {
      en: "'Whose' shows possession in relative clauses (for people and things). 'Whom' is the object form of 'who' (formal). 'Where' replaces 'in/at which' for places. These are used for more complex and precise relative constructions.",
      cn: "'Whose'在定语从句中表示所属关系（可用于人和物）。'Whom'是'who'的宾格（正式）。'Where'代替'in/at which'表示地点。这些用于更复杂和精确的定语从句结构。"
    },
    rules: [
      "Whose + noun = possession (the person's/thing's)",
      "Whom = object of relative clause (formal, often replaced by 'who')",
      "Where = in/at which (for places)"
    ],
    examples: [
      { en: "The man whose car was stolen called the police.", cn: "车被偷的那个人报了警。" },
      { en: "The woman whom I met yesterday is a lawyer.", cn: "我昨天遇到的那位女士是律师。" },
      { en: "This is the restaurant where we had our first date.", cn: "这就是我们要第一次约会的餐厅。" }
    ],
    questions: [
      {
        sentence: "The boy ___ mother is a teacher is very smart.",
        options: ["who", "which", "whose", "whom"],
        answer: 2,
        explanation: "Showing possession: 'whose mother'."
      },
      {
        sentence: "This is the hotel ___ we stayed last summer.",
        options: ["where", "which", "who", "that"],
        answer: 0,
        explanation: "For place: 'where' (= at which)."
      },
      {
        sentence: "The man ___ I spoke to is the manager.",
        options: ["who", "whom", "whose", "which"],
        answer: 1,
        explanation: "Object of preposition (formal): 'whom'."
      },
      {
        sentence: "I have a friend ___ father works at NASA.",
        options: ["who", "which", "whose", "whom"],
        answer: 2,
        explanation: "Possession: 'whose father'."
      },
      {
        sentence: "The city ___ I grew up is very beautiful.",
        options: ["where", "which", "who", "that"],
        answer: 0,
        explanation: "Place reference: 'where' (= in which)."
      }
    ]
  },

  // ==================== REPORTED SPEECH (间接引语) ====================

  // 24. Basic Reported Speech
  {
    id: "reported-001",
    topic: "Basic Reported Speech",
    level: "A2",
    explanation: {
      en: "Reported speech (indirect speech) tells us what someone said without using their exact words. When reporting statements, we usually shift the tense back one step (backshift): present becomes past, past becomes past perfect, etc. Pronouns and time expressions may also change.",
      cn: "间接引语告诉我们某人说了什么，而不使用他们的原话。转述陈述句时，我们通常将时态向后退一步（时态后退）：现在变过去，过去变过去完成等。代词和时间表达也可能改变。"
    },
    rules: [
      "Remove quotation marks and add 'that' (optional)",
      "Backshift tenses: present -> past, past -> past perfect",
      "Change pronouns and time/place words to fit the context"
    ],
    examples: [
      { en: "He said: 'I am tired.' -> He said (that) he was tired.", cn: "他说："我累了。" -> 他说他累了。" },
      { en: "She said: 'I will call you.' -> She said she would call me.", cn: "她说："我会给你打电话。" -> 她说她会给我打电话。" },
      { en: "They said: 'We went to Paris.' -> They said they had gone to Paris.", cn: "他们说："我们去了巴黎。" -> 他们说他们去了巴黎。" }
    ],
    questions: [
      {
        sentence: "She said, 'I like chocolate.' -> She said she ___ chocolate.",
        options: ["likes", "liked", "liking", "like"],
        answer: 1,
        explanation: "Backshift: present 'like' -> past 'liked'."
      },
      {
        sentence: "He told me, 'I am busy.' -> He told me he ___ busy.",
        options: ["is", "was", "been", "being"],
        answer: 1,
        explanation: "Backshift: 'am' -> 'was'."
      },
      {
        sentence: "They said, 'We can swim.' -> They said they ___ swim.",
        options: ["can", "could", "will", "would"],
        answer: 1,
        explanation: "Backshift modal: 'can' -> 'could'."
      },
      {
        sentence: "John said, 'I will help you.' -> John said he ___ help me.",
        options: ["will", "would", "can", "could"],
        answer: 1,
        explanation: "Backshift: 'will' -> 'would'."
      },
      {
        sentence: "She said, 'I saw that movie.' -> She said she ___ that movie.",
        options: ["sees", "saw", "had seen", "seeing"],
        answer: 2,
        explanation: "Backshift: past 'saw' -> past perfect 'had seen'."
      }
    ]
  },

  // 25. Advanced Reported Speech
  {
    id: "reported-002",
    topic: "Advanced Reported Speech",
    level: "B1",
    explanation: {
      en: "Advanced reported speech includes reporting questions (yes/no and wh- questions), commands/requests (using infinitive), and changes in demonstratives and time expressions. Questions become statements, and word order changes for wh-questions.",
      cn: "高级间接引语包括转述问题（是非问句和特殊疑问句）、命令/请求（使用不定式），以及指示词和时间表达的变化。问题变成陈述句，特殊疑问句的词序也会变化。"
    },
    rules: [
      "Yes/no Q: if/whether + statement word order",
      "Wh-Q: wh-word + statement word order",
      "Commands/requests: told/asked + object + to + infinitive"
    ],
    examples: [
      { en: "'Are you tired?' he asked. -> He asked if I was tired.", cn: ""你累了吗？"他问。-> 他问我是否累了。" },
      { en: "'Where do you live?' she asked. -> She asked where I lived.", cn: ""你住在哪里？"她问。-> 她问我住在哪里。" },
      { en: "'Open the door,' he told me. -> He told me to open the door.", cn: ""开门，"他告诉我。-> 他让我开门。" }
    ],
    questions: [
      {
        sentence: "'Do you like coffee?' he asked. -> He asked if I ___ coffee.",
        options: ["like", "liked", "liking", "likes"],
        answer: 1,
        explanation: "Reported yes/no question: backshift + statement order."
      },
      {
        sentence: "'Where is the station?' she asked. -> She asked where the station ___.",
        options: ["is", "was", "been", "being"],
        answer: 1,
        explanation: "Reported wh-question: backshift 'is' -> 'was'."
      },
      {
        sentence: "'Sit down,' the teacher said. -> The teacher told us ___ down.",
        options: ["sit", "to sit", "sitting", "sat"],
        answer: 1,
        explanation: "Reported command: 'told us to sit'."
      },
      {
        sentence: "'Don't forget,' he said. -> He reminded me not ___ .",
        options: ["forget", "to forget", "forgetting", "forgot"],
        answer: 1,
        explanation: "Reported negative command: 'reminded not to forget'."
      },
      {
        sentence: "'Can you help me?' she asked. -> She asked me ___ her.",
        options: ["to help", "help", "helping", "helped"],
        answer: 0,
        explanation: "Reported request: 'asked me to help'."
      }
    ]
  },

  // ==================== ARTICLES (冠词) ====================

  // 26. A/An/The Basics
  {
    id: "article-001",
    topic: "A/An/The Basics",
    level: "A1",
    explanation: {
      en: "Articles (a, an, the) are used before nouns. 'A/an' are indefinite articles for non-specific items (first mention). 'The' is the definite article for specific items (already mentioned or uniquely identified). No article is used with plural/uncountable nouns in general statements.",
      cn: "冠词(a, an, the)用在名词前面。'A/an'是不定冠词，用于非特指的事物（首次提及）。'The'是定冠词，用于特指的事物（已经提及或唯一确定的）。复数或不可数名词在一般陈述中不加冠词。"
    },
    rules: [
      "A + consonant sound; An + vowel sound",
      "The = specific/unique (we know which one)",
      "No article: general plurals, uncountables, proper nouns, meals, sports"
    ],
    examples: [
      { en: "I saw a cat in the garden. The cat was black.", cn: "我在花园里看到一只猫。那只猫是黑色的。" },
      { en: "She is an engineer.", cn: "她是一名工程师。" },
      { en: "I love music and play tennis.", cn: "我喜欢音乐，打网球。" }
    ],
    questions: [
      {
        sentence: "I have ___ apple and ___ banana.",
        options: ["a / a", "an / a", "an / an", "a / an"],
        answer: 1,
        explanation: "'An' before vowel sound (apple); 'a' before consonant (banana)."
      },
      {
        sentence: "___ sun rises in ___ east.",
        options: ["A / the", "The / the", "The / a", "/ / the"],
        answer: 1,
        explanation: "Unique objects: 'The sun', 'the east'."
      },
      {
        sentence: "She wants to be ___ doctor.",
        options: ["a", "an", "the", "/"],
        answer: 0,
        explanation: "Profession (first mention, consonant sound): 'a doctor'."
      },
      {
        sentence: "I like ___ dogs, but my sister likes ___ cats.",
        options: ["the / the", "/ / ", "a / a", "an / an"],
        answer: 1,
        explanation: "General plural nouns: no article needed."
      },
      {
        sentence: "Please open ___ window. It's hot in here.",
        options: ["a", "an", "the", "/"],
        answer: 2,
        explanation: "Specific window (both speaker/listener know which): 'the'."
      }
    ]
  },

  // 27. Advanced Articles
  {
    id: "article-002",
    topic: "Advanced Articles",
    level: "B1",
    explanation: {
      en: "Advanced article usage includes: fixed expressions (in the morning, go to bed), geographical names (the USA, but not China), superlatives (the best), ordinal numbers (the first), musical instruments (play the piano), and unique positions (the boss, the sun). Understanding these patterns takes practice.",
      cn: "高级冠词用法包括：固定搭配（in the morning, go to bed）、地理名称（the USA，但China不用）、最高级（the best）、序数词（the first）、乐器（play the piano）和独特职位（the boss, the sun）。理解这些模式需要练习。"
    },
    rules: [
      "Superlatives and ordinals always take 'the'",
      "Most country names: no article; plural/the-containing countries: 'the'",
      "Musical instruments: 'play the guitar/piano'; sports: no article"
    ],
    examples: [
      { en: "She is the tallest girl in her class.", cn: "她是班里最高的女孩。" },
      { en: "I play the guitar, but my brother plays football.", cn: "我弹吉他，但我哥哥踢足球。" },
      { en: "The Netherlands is famous for its tulips.", cn: "荷兰以其郁金香闻名。" }
    ],
    questions: [
      {
        sentence: "He is ___ best player on the team.",
        options: ["a", "an", "the", "/"],
        answer: 2,
        explanation: "Superlative: always 'the best'."
      },
      {
        sentence: "I visited ___ United States last year.",
        options: ["a", "an", "the", "/"],
        answer: 2,
        explanation: "Country name containing 'states': 'the United States'."
      },
      {
        sentence: "She lives on ___ fifth floor.",
        options: ["a", "an", "the", "/"],
        answer: 2,
        explanation: "Ordinal number: 'the fifth'."
      },
      {
        sentence: "I usually go to ___ bed at 11 PM.",
        options: ["a", "an", "the", "/"],
        answer: 3,
        explanation: "Fixed expression: 'go to bed' (no article)."
      },
      {
        sentence: "___ rich should help ___ poor.",
        options: ["A / the", "The / the", "The / a", "/ / the"],
        answer: 1,
        explanation: "Adjective as noun (groups of people): 'The rich', 'the poor'."
      }
    ]
  },

  // ==================== PREPOSITIONS (介词) ====================

  // 28. Time Prepositions
  {
    id: "prep-001",
    topic: "Time Prepositions",
    level: "A1",
    explanation: {
      en: "Time prepositions tell us WHEN something happens. 'At' is for exact times, 'on' is for days and dates, 'in' is for longer periods (months, years, seasons, centuries). Other important time prepositions include 'for' (duration), 'since' (starting point), 'by' (deadline), and 'during' (throughout a period).",
      cn: "时间介词告诉我们某事何时发生。'At'用于确切时间，'on'用于日期，'in'用于较长时间段（月、年、季节、世纪）。其他重要时间介词包括'for'（持续时间）、'since'（起始点）、'by'（截止时间）和'during'（贯穿某段时间）。"
    },
    rules: [
      "At + exact time (at 5 o'clock, at noon, at night)",
      "On + days/dates (on Monday, on July 4th, on my birthday)",
      "In + long periods (in 2024, in summer, in the morning)"
    ],
    examples: [
      { en: "I wake up at 7 AM every day.", cn: "我每天早上七点起床。" },
      { en: "Her birthday is on December 25th.", cn: "她的生日是12月25日。" },
      { en: "We usually go skiing in winter.", cn: "我们通常在冬天去滑雪。" }
    ],
    questions: [
      {
        sentence: "The meeting starts ___ 9:00 AM.",
        options: ["in", "on", "at", "by"],
        answer: 2,
        explanation: "Exact time: 'at 9:00 AM'."
      },
      {
        sentence: "I was born ___ 1995.",
        options: ["at", "on", "in", "for"],
        answer: 2,
        explanation: "Year: 'in 1995'."
      },
      {
        sentence: "We have classes ___ Mondays and Wednesdays.",
        options: ["in", "at", "on", "by"],
        answer: 2,
        explanation: "Days of the week: 'on Mondays'."
      },
      {
        sentence: "I have lived here ___ three years.",
        options: ["since", "for", "from", "during"],
        answer: 1,
        explanation: "Duration: 'for three years'."
      },
      {
        sentence: "Please finish your homework ___ Friday.",
        options: ["at", "on", "in", "by"],
        answer: 3,
        explanation: "Deadline: 'by Friday'."
      }
    ]
  },

  // 29. Place Prepositions
  {
    id: "prep-002",
    topic: "Place Prepositions",
    level: "A2",
    explanation: {
      en: "Place prepositions tell us WHERE something is. 'In' is for enclosed spaces (rooms, buildings, cities, countries). 'On' is for surfaces (tables, walls, floors). 'At' is for specific points/locations (bus stop, address). Others include 'under', 'above', 'between', 'next to', 'behind', 'in front of', 'near', etc.",
      cn: "地点介词告诉我们某物在哪里。'In'用于封闭空间（房间、建筑物、城市、国家）。'On'用于表面（桌子、墙、地板）。'At'用于具体地点/位置（公交车站、地址）。其他还有'under'、'above'、'between'、'next to'、'behind'、'in front of'、'near'等。"
    },
    rules: [
      "In = inside/enclosed (in the room, in London, in a box)",
      "On = surface contact (on the table, on the wall, on the floor)",
      "At = specific point/location (at the bus stop, at the door)"
    ],
    examples: [
      { en: "The keys are on the table.", cn: "钥匙在桌子上。" },
      { en: "She lives in New York City.", cn: "她住在纽约市。" },
      { en: "Let's meet at the cinema entrance.", cn: "我们在电影院门口见面吧。" }
    ],
    questions: [
      {
        sentence: "The cat is sitting ___ the chair.",
        options: ["in", "on", "at", "under"],
        answer: 1,
        explanation: "Surface contact: 'on the chair'."
      },
      {
        sentence: "I live ___ Beijing, China.",
        options: ["at", "on", "in", "to"],
        answer: 2,
        explanation: "City/Country: 'in Beijing'."
      },
      {
        sentence: "There is a picture ___ the wall.",
        options: ["in", "on", "at", "above"],
        answer: 1,
        explanation: "Surface: 'on the wall'."
      },
      {
        sentence: "I'll wait for you ___ the bus stop.",
        options: ["in", "on", "at", "by"],
        answer: 2,
        explanation: "Specific location/point: 'at the bus stop'."
      },
      {
        sentence: "The bank is ___ the post office and the library.",
        options: ["between", "among", "in", "on"],
        answer: 0,
        explanation: "Between two things: 'between ... and ...'."
      }
    ]
  }

];
