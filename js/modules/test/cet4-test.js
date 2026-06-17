/**
 * CET4Test - 大学英语四级(CET-4)模拟考试模块
 *
 * 功能概述：
 * - 完整模拟四级考试结构（写作→听力→阅读→翻译）
 * - 严格按正式考试时间分配（写作30分钟+听力25分钟+阅读40分钟+翻译30分钟）
 * - 真实题型还原（选词填空、长篇阅读、仔细阅读、听力对话/短文）
 * - 答题卡导航系统
 * - 交卷评分功能
 * - 成绩报告（总分710分制+各部分得分）
 * - 内置2套完整模拟题数据
 *
 * @module CET4Test
 * @author English Learning Platform
 * @version 1.0.0
 */
var CET4Test = (function() {
    'use strict';

    /* ======================== 常量定义 ======================== */
    // CET-4 考试结构配置
    var EXAM_STRUCTURE = [
        { key: 'writing', name: '写作', time: 30, scorePercent: 15, order: 1 },
        { key: 'listening', name: '听力', time: 25, scorePercent: 35, order: 2 },
        { key: 'reading', name: '阅读', time: 40, scorePercent: 35, order: 3 },
        { key: 'translation', name: '翻译', time: 30, scorePercent: 15, order: 4 }
    ];

    // 总分710分
    var TOTAL_SCORE = 710;

    // 各部分时间分配(秒)
    var SECTION_TIMES = {
        writing: 30 * 60,       // 写作 30分钟
        listening: 25 * 60,     // 听力 25分钟
        reading: 40 * 60,       // 阅读 40分钟
        translation: 30 * 60    // 翻译 30分钟
    };

    /* ======================== 内部状态 ======================== */
    var _state = {
        // 考试状态
        isExamActive: false,
        isSubmitted: false,

        // 当前考试信息
        currentPaperIndex: 0,     // 当前试卷索引 (0或1)
        currentSection: 0,        // 当前段落索引
        currentQuestionId: null,  // 当前题目ID

        // 题目数据
        paperData: null,          // 当前试卷完整数据
        allQuestions: [],         // 扁平化的所有题目列表
        userAnswers: {},          // 用户答案 { questionId: answer }

        // 计时
        examStartTime: null,
        sectionStartTime: null,
        sectionElapsed: {},       // 各段已用时间
        totalElapsed: 0,
        timerInterval: null,

        // 答题卡状态
        answerSheet: {},          // { questionId: { answered, marked, visited } }

        // 结果
        result: null,

        // 配置
        config: {
            autoSubmit: true,           // 时间到自动交卷
            showAnswerAfterSubmit: true,// 交卷后显示答案
            warnBefore5min: true        // 剩余5分钟警告
        }
    };

    /* ======================== 内置模拟题库 ======================== */

    /**
     * 模拟卷一 (Paper 1)
     */
    var PAPER_1 = {
        id: 'cet4_paper_1',
        title: 'CET-4 模拟试卷 (一)',
        sections: {

            // ====== 写作部分 ======
            writing: {
                title: 'Part I Writing (30 minutes)',
                instructions: 'Directions: For this part, you are allowed 30 minutes to write an essay on the topic below. You should write at least 120 words but no more than 180 words.',
                topic: 'The Importance of Learning English',
                prompt: 'Nowadays, English has become one of the most important languages in the world. Please write an essay about the importance of learning English and how to learn it effectively.',
                referenceAnswer: 'In the modern era, English plays an increasingly significant role in our daily life and career development. There are several reasons why learning English is of great importance.\n\nFirstly, English serves as a global language that connects people from different countries. Whether in business, science, or tourism, English is the primary medium of communication. Secondly, most academic resources and cutting-edge research are published in English, making it essential for students and researchers.\n\nTo learn English effectively, we should practice consistently. Reading English articles, listening to English programs, and speaking with others in English can all help improve our proficiency. Additionally, building a solid vocabulary foundation and mastering grammar rules are equally important.\n\nIn conclusion, learning English opens doors to countless opportunities. With dedication and proper methods, anyone can master this valuable skill.',
                wordCount: 150,
                scoringCriteria: ['内容完整性', '语言准确性', '篇章连贯性', '词汇丰富度']
            },

            // ====== 听力部分 ======
            listening: {
                title: 'Part II Listening Comprehension (25 minutes)',
                instructions: 'Directions: This section contains three parts: Section A (conversations), Section B (passages), and Section C (lectures). Choose the best answer for each question.',
                sections: {
                    // Section A: 对话理解
                    conversations: [
                        {
                            id: 'L1_A_1',
                            transcript: 'M: Excuse me, could you tell me where the library is?\nW: Sure. Go straight ahead and turn left at the second crossing. It\'s a large white building on your right.\nQ: Where is the library?',
                            options: ['At the second crossing on the left', 'A large white building on the right', 'Behind the school gate', 'Next to the cafeteria'],
                            answer: 1,
                            score: 7.1
                        },
                        {
                            id: 'L1_A_2',
                            transcript: 'W: How was your math exam yesterday, Tom?\nM: Not as good as I expected. I should have reviewed the formulas more carefully.\nQ: What does Tom think about his exam?',
                            options: ['It was excellent', 'It was better than expected', 'It was not satisfactory', 'It was too easy'],
                            answer: 2,
                            score: 7.1
                        },
                        {
                            id: 'L1_A_3',
                            transcript: 'M: I heard you got a part-time job at the coffee shop.\nW: Yes, I work there every Saturday afternoon. It helps me earn some pocket money.\nQ: When does the woman work?',
                            options: ['Every morning', 'Every weekday', 'Saturday afternoons', 'Sunday evenings'],
                            answer: 2,
                            score: 7.1
                        },
                        {
                            id: 'L1_A_4',
                            transcript: 'W: The concert starts at 7:30 PM. We\'d better leave now if we want to get good seats.\nM: Don\'t worry. It only takes twenty minutes to get there by subway.\nQ: What time is it probably now?',
                            options: ['6:30 PM', '7:00 PM', '7:10 PM', '7:30 PM'],
                            answer: 2,
                            score: 7.1
                        },
                        {
                            id: 'L1_A_5',
                            transcript: 'M: Would you like to join our hiking club? We go to the mountains every Sunday.\nW: That sounds interesting, but I have to check my schedule first.\nQ: What does the woman mean?',
                            options: ['She will definitely join', 'She needs to think about it', 'She hates hiking', 'She goes hiking every Sunday'],
                            answer: 1,
                            score: 7.1
                        },
                        {
                            id: 'L1_A_6',
                            transcript: 'W: I can\'t find my keys anywhere. I remember putting them on the table.\nM: Have you checked your bag? You might have put them there by mistake.\nQ: What does the man suggest?',
                            options: ['Check the table', 'Look in her bag', 'Ask someone else', 'Buy new keys'],
                            answer: 1,
                            score: 7.1
                        },
                        {
                            id: 'L1_A_7',
                            transcript: 'M: The weather forecast says it will rain this afternoon.\nW: Really? I was planning to play tennis with my friends. Maybe we should reschedule.\nQ: What will the woman probably do?',
                            options: ['Play tennis in the rain', 'Cancel or reschedule the plan', 'Watch TV instead', 'Go swimming'],
                            answer: 1,
                            score: 7.1
                        }
                    ],
                    // Section B: 短文理解
                    passages: [
                        {
                            id: 'L1_B_1',
                            transcript: 'Good morning, everyone. Today I\'d like to talk about time management. Many students struggle with balancing their studies, social life, and personal activities. The key to effective time management is prioritization. First, identify what tasks are most important and urgent. Second, break large projects into smaller, manageable steps. Third, eliminate distractions when studying. Research shows that students who plan their days in advance perform significantly better academically. Remember, time is your most valuable resource – use it wisely.',
                            questions: [
                                {
                                    id: 'L1_B_1_Q1',
                                    q: 'What is the main topic of this passage?',
                                    options: ['Social activities', 'Time management', 'Academic research', 'Personal health'],
                                    answer: 1,
                                    score: 14.2
                                },
                                {
                                    id: 'L1_B_1_Q2',
                                    q: 'According to the speaker, what is the first step in time management?',
                                    options: ['Eliminate distractions', 'Break down projects', 'Identify important tasks', 'Plan social activities'],
                                    answer: 2,
                                    score: 14.2
                                }
                            ]
                        },
                        {
                            id: 'L1_B_2',
                            transcript: 'Welcome to the city museum tour. Our first exhibit showcases ancient Chinese pottery dating back over 3,000 years. These artifacts were discovered in Shaanxi Province and represent some of the finest craftsmanship of their era. Notice the intricate blue patterns on this vase – they were created using a technique called underglaze blue painting. Moving along, you\'ll see bronze vessels used in ceremonial rituals. Each piece tells a story about the beliefs and daily life of people from ancient civilizations.',
                            questions: [
                                {
                                    id: 'L1_B_2_Q1',
                                    q: 'How old are the pottery pieces shown?',
                                    options: ['About 1,000 years', 'About 2,000 years', 'Over 3,000 years', 'About 5,000 years'],
                                    answer: 2,
                                    score: 14.2
                                },
                                {
                                    id: 'L1_B_2_Q2',
                                    q: 'What technique is mentioned for creating blue patterns?',
                                    options: ['Overglaze painting', 'Underglaze blue painting', 'Oil painting', 'Watercolor'],
                                    answer: 1,
                                    score: 14.2
                                }
                            ]
                        }
                    ],
                    // Section C: 讲座/长对话
                    lectures: [
                        {
                            id: 'L1_C_1',
                            transcript: 'Today we\'ll discuss environmental protection. Climate change is affecting ecosystems worldwide. Rising sea levels threaten coastal cities, while extreme weather events become more frequent. Individual actions matter – reducing plastic use, conserving energy, and choosing sustainable transportation all contribute to positive change. Governments must also implement policies to reduce carbon emissions. The Paris Agreement represents a global commitment to addressing this challenge, but more action is needed at every level of society.',
                            questions: [
                                {
                                    id: 'L1_C_1_Q1',
                                    q: 'What threat do rising sea levels pose?',
                                    options: ['Mountain regions', 'Coastal cities', 'Desert areas', 'Forest ecosystems'],
                                    answer: 1,
                                    score: 14.2
                                },
                                {
                                    id: 'L1_C_1_Q2',
                                    q: 'What individual action is NOT mentioned?',
                                    options: ['Reducing plastic use', 'Conserving energy', 'Sustainable transportation', 'Planting more trees'],
                                    answer: 3,
                                    score: 14.2
                                }
                            ]
                        }
                    ]
                }
            },

            // ====== 阅读部分 ======
            reading: {
                title: 'Part III Reading Comprehension (40 minutes)',
                instructions: 'This section includes three types: Banked Cloze (Section A), Long Reading (Section B), and Careful Reading (Section C).',
                sections: {
                    // Section A: 选词填空
                    bankedCloze: {
                        id: 'R1_A',
                        passage: 'The Internet has dramatically changed the way people communicate and access information. In the past, getting news meant waiting for the morning newspaper or watching the evening broadcast. Today, information is available __A__ at our fingertips. Social media platforms allow us to share our thoughts and experiences with friends around the world __B__. However, this convenience comes with challenges. The spread of __C__ information has become a serious problem. Many people struggle to distinguish between reliable sources and fake news. Educators emphasize the importance of critical thinking skills in the digital age. Students need to learn how to evaluate online content __D__ before accepting it as fact. Furthermore, excessive screen time can affect physical and mental health. Experts recommend taking regular breaks and maintaining a __E__ between online and offline activities. Despite these concerns, the Internet remains an incredibly powerful tool for learning and connection when used __F__.',
                        wordBank: ['immediately', 'false', 'responsibly', 'misleading', 'carefully', 'balance', 'instantly', 'globally', 'wisely', 'inaccurate'],
                        blanks: [
                            { index: 0, position: '__A__', answer: 'instantly' },   // A
                            { index: 8, position: '__B__', answer: 'globally' },      // B
                            { index: 16, position: '__C__', answer: 'misleading' },  // C
                            { index: 28, position: '__D__', answer: 'carefully' },   // D
                            { index: 36, position: '__E__', answer: 'balance' },     // E
                            { index: 44, position: '__F__', answer: 'wisely' }       // F
                        ],
                        eachScore: 5.0  // 每空约5分(共10空，该部分约49.5分)
                    },

                    // Section B: 长篇阅读(匹配)
                    longReading: {
                        id: 'R1_B',
                        paragraphs: [
                            { id: 'P1', text: '[A] Artificial intelligence (AI) is transforming education in ways previously unimaginable.' },
                            { id: 'P2', text: '[B] Personalized learning systems powered by AI can adapt to each student\'s pace and style.' },
                            { id: 'P3', text: '[C] Teachers benefit from AI tools that automate grading and provide detailed analytics.' },
                            { id: 'P4', text: '[D] However, concerns exist about data privacy and the potential reduction of human interaction.' },
                            { id: 'P5', text: '[E] AI tutoring systems provide immediate feedback, helping students correct mistakes quickly.' },
                            { id: 'P6', text: '[F] Language learning apps using AI speech recognition help improve pronunciation.' },
                            { id: 'P7', text: '[G] Critics argue that AI cannot replace the emotional support teachers provide.' },
                            { id: 'P8', text: '[H] Research shows that blended learning approaches combining AI and traditional methods work best.' },
                            { id: 'P9', text: '[I] The cost of implementing AI in schools remains a barrier for many institutions.' },
                            { id: 'P10', text: '[J] Future developments may include AI systems that understand student emotions.' }
                        ],
                        questions: [
                            { id: 'R1_B_Q1', q: 'AI systems adjust teaching based on individual student needs.', answer: 'B', score: 7.1 },
                            { id: 'R1_B_Q2', q: 'Some worry that technology may reduce face-to-face communication.', answer: 'D', score: 7.1 },
                            { id: 'R1_B_Q3', q: 'AI-powered apps help language learners with pronunciation practice.', answer: 'F', score: 7.1 },
                            { id: 'R1_B_Q4', q: 'Financial constraints limit AI adoption in many educational settings.', answer: 'I', score: 7.1 },
                            { id: 'R1_B_Q5', q: 'Studies favor combining technological and conventional teaching methods.', answer: 'H', score: 7.1 },
                            { id: 'R1_B_Q6', q: 'Teachers receive assistance with assessment through automated systems.', answer: 'C', score: 7.1 },
                            { id: 'R1_B_Q7', q: 'The emotional aspect of teaching cannot be fully replicated by machines.', answer: 'G', score: 7.1 },
                            { id: 'R1_B_Q8', q: 'Students get instant corrections through intelligent tutoring programs.', answer: 'E', score: 7.1 },
                            { id: 'R1_B_Q9', q: 'AI technology is bringing revolutionary changes to the field of education.', answer: 'A', score: 7.1 },
                            { id: 'R1_B_Q10', q: 'Future AI may be able to recognize and respond to student feelings.', answer: 'J', score: 7.1 }
                        ]
                    },

                    // Section C: 仔细阅读
                    carefulReading: {
                        passages: [
                            {
                                id: 'R1_C_P1',
                                passage: 'The concept of "digital detox" has gained popularity in recent years as people become increasingly aware of the negative effects of constant connectivity. A digital detox refers to a period during which a person refrains from using electronic devices such as smartphones, computers, and tablets. Proponents argue that taking regular breaks from technology can reduce stress, improve sleep quality, and enhance face-to-face relationships.\n\nResearch conducted at the University of Pennsylvania found that limiting social media use to just 30 minutes per day significantly reduced feelings of loneliness and depression among participants. Another study from the University of East Anglia showed that employees who checked email less frequently reported lower stress levels and greater job satisfaction.\n\nHowever, critics point out that complete disconnection is unrealistic in today\'s interconnected world. Instead, they suggest developing healthier digital habits, such as setting specific times for checking devices and using apps that track and limit screen time. The goal, according to experts, is not to abandon technology entirely but to use it mindfully and purposefully.',
                                questions: [
                                    { id: 'R1_C_P1_Q1', q: 'What is a "digital detox" according to the passage?', options: ['Using devices more efficiently', 'Avoiding electronic devices temporarily', 'Buying new digital products', 'Repairing broken electronics'], answer: 1, score: 14.2 },
                                    { id: 'R1_C_P1_Q2', q: 'What did the University of Pennsylvania study find?', options: ['Social media causes permanent damage', 'Limiting social media reduces loneliness', 'Digital detox is harmful to relationships', 'Email checking improves job satisfaction'], answer: 1, score: 14.2 },
                                    { id: 'R1_C_P1_Q3', q: 'What do critics suggest instead of complete disconnection?', options: ['Abandoning all technology', 'Developing healthier digital habits', 'Checking devices more frequently', 'Using only desktop computers'], answer: 1, score: 14.2 },
                                    { id: 'R1_C_P1_Q4', q: 'What is the experts\' ultimate goal regarding technology use?', options: ['Complete abandonment', 'Mindful and purposeful usage', 'Maximum screen time', 'Device replacement'], answer: 1, score: 14.2 }
                                ]
                            },
                            {
                                id: 'R1_C_P2',
                                passage: 'Urban farming is emerging as a sustainable solution to food security challenges in densely populated cities. By converting rooftops, vacant lots, and even indoor spaces into productive gardens, urban farmers are bringing fresh produce closer to consumers while reducing the carbon footprint associated with long-distance transportation.\n\nOne notable example is Singapore, which produces approximately 10% of its vegetables through urban farming despite limited land availability. The city-state employs advanced technologies including vertical farming systems, hydroponics, and LED grow lights to maximize yield in minimal space. Similar initiatives have been implemented in Tokyo, New York, and London.\n\nBeyond providing fresh food, urban farms offer additional benefits. They help reduce the urban heat island effect by increasing green coverage, absorb rainwater to prevent flooding, and create community gathering spaces. Some urban farms also serve educational purposes, teaching children about nutrition and agriculture.\n\nNevertheless, urban farming faces challenges including high initial investment costs, limited scalability, and regulatory hurdles. Water quality and soil contamination in urban environments also require careful management. Despite these obstacles, advocates believe that urban farming will play an increasingly important role in creating resilient and sustainable cities.',
                                questions: [
                                    { id: 'R1_C_P2_Q1', q: 'What is the main advantage of urban farming mentioned first?', options: ['Lower food prices', 'Fresh produce near consumers', 'Better taste of vegetables', 'More job opportunities'], answer: 1, score: 14.2 },
                                    { id: 'R1_C_P2_Q2', q: 'How much of its vegetables does Singapore produce through urban farming?', options: ['About 5%', 'About 10%', 'About 20%', 'About 50%'], answer: 1, score: 14.2 },
                                    { id: 'R1_C_P2_Q3', q: 'Which benefit of urban farming is NOT directly related to food production?', options: ['Reducing urban heat island effect', 'Absorbing rainwater', 'Creating community spaces', 'Increasing crop yield'], answer: 3, score: 14.2 },
                                    { id: 'R1_C_P2_Q4', q: 'What challenge does urban farming face according to the last paragraph?', options: ['Low consumer demand', 'High initial costs and regulations', 'Too much available space', 'Lack of interest from children'], answer: 1, score: 14.2 }
                                ]
                            }
                        ]
                    }
                }
            },

            // ====== 翻译部分 ======
            translation: {
                title: 'Part IV Translation (30 minutes)',
                instructions: 'Directions: Translate the following Chinese paragraph into English. Your translation should be written neatly on the Answer Sheet.',
                sourceText: '剪纸(paper cutting)是中国最流行的民间传统装饰艺术之一。剪纸有着悠久的历史，可以追溯到公元六世纪。剪纸的原料是纸，工具是剪刀或刻刀。人们通常在春节和婚庆期间把红色的剪纸贴在窗户和门上，象征好运和幸福。如今，剪纸不仅在中国广受欢迎，在世界各地也受到许多人的喜爱。2009年，中国剪纸被联合国教科文组织列入人类非物质文化遗产代表作名录。',
                referenceAnswer: 'Paper cutting is one of the most popular folk decorative arts in China. Paper cutting has a long history, which can be traced back to the sixth century AD. The material for paper cutting is paper, and the tools are scissors or engraving knives. People usually paste red paper cuttings on windows and doors during the Spring Festival and wedding celebrations, symbolizing good luck and happiness. Nowadays, paper cutting is not only widely popular in China but also loved by many people around the world. In 2009, Chinese paper cutting was inscribed on the Representative List of the Intangible Cultural Heritage of Humanity by UNESCO.',
                keyPoints: ['民间传统装饰艺术', '追溯到', '象征', '非物质文化遗产']
            }
        }
    };

    /**
     * 模拟卷二 (Paper 2)
     */
    var PAPER_2 = {
        id: 'cet4_paper_2',
        title: 'CET-4 模拟试卷 (二)',
        sections: {

            writing: {
                title: 'Part I Writing (30 minutes)',
                instructions: 'Directions: For this part, you are allowed 30 minutes to write an essay on the topic below.',
                topic: 'Online Learning: Advantages and Disadvantages',
                prompt: 'With the rapid development of internet technology, online learning has become increasingly popular. Discuss both the advantages and disadvantages of online learning, and give your own opinion.',
                referenceAnswer: 'Online learning has revolutionized the way we acquire knowledge, offering both remarkable benefits and notable drawbacks.\n\nOn the positive side, online learning provides unparalleled flexibility. Students can access courses anytime and anywhere, making education accessible to those with busy schedules or living in remote areas. Additionally, online resources often cost less than traditional education, and learners can review materials repeatedly until they master the content.\n\nHowever, online learning also presents challenges. The lack of face-to-face interaction can lead to feelings of isolation and reduced motivation. Without the structure of a physical classroom, some students struggle with self-discipline and time management. Technical issues and the absence of immediate feedback from instructors further complicate the learning experience.\n\nIn my opinion, online learning works best when combined with traditional methods. A hybrid approach that leverages the strengths of both formats can provide a comprehensive and effective educational experience.',
                wordCount: 160,
                scoringCriteria: ['论点清晰度', '论证充分性', '语言表达', '结构完整性']
            },

            listening: {
                title: 'Part II Listening Comprehension (25 minutes)',
                instructions: 'Choose the best answer for each question based on what you hear.',
                sections: {
                    conversations: [
                        {
                            id: 'L2_A_1',
                            transcript: 'W: Have you finished reading the book I lent you?\nM: Not yet. I\'ve been quite busy with my final exams lately. I promise I\'ll return it next week.\nQ: Why hasn\'t the man finished the book?',
                            options: ["He didn't like it", 'He lost it', 'He is busy with exams', 'He forgot about it'],
                            answer: 2,
                            score: 7.1
                        },
                        {
                            id: 'L2_A_2',
                            transcript: 'M: The train leaves at 9:00 AM. It takes about two hours to get there.\nW: So we need to leave home by 7:00 AM at the latest to account for traffic.\nQ: When will they probably arrive at their destination?',
                            options: ['9:00 AM', '10:00 AM', '11:00 AM', '7:00 AM'],
                            answer: 2,
                            score: 7.1
                        },
                        {
                            id: 'L2_A_3',
                            transcript: 'W: I\'m thinking about learning a new instrument. What do you suggest?\nM: If you want something easy to start with, try the ukulele. It\'s fun and portable!\nQ: What does the man recommend?',
                            options: ['Learning piano', 'Trying the ukulele', 'Playing guitar', 'Taking violin lessons'],
                            answer: 1,
                            score: 7.1
                        },
                        {
                            id: 'L2_A_4',
                            transcript: 'M: This restaurant is famous for its hot pot. Have you tried it before?\nW: Yes, I love it! But I prefer mild flavor rather than spicy.\nQ: What does the woman say about the food?',
                            options: ['She has never tried it', 'She prefers spicy food', 'She likes mild flavor', 'She dislikes hot pot'],
                            answer: 2,
                            score: 7.1
                        },
                        {
                            id: 'L2_A_5',
                            transcript: 'W: My computer keeps crashing. I think I need a new one.\nM: Before buying a new one, let me take a look. It might just need some cleaning or a software update.\nQ: What will the man probably do?',
                            options: ['Buy a new computer', 'Clean the software', 'Check the woman\'s computer', 'Update his own computer'],
                            answer: 2,
                            score: 7.1
                        },
                        {
                            id: 'L2_A_6',
                            transcript: 'M: The scholarship application deadline is next Friday.\nW: Oh no! I haven\'t even started preparing my documents yet.\nQ: What does the woman imply?',
                            options: ['She already applied', 'She has plenty of time', 'She hasn\'t started preparation', 'She missed the deadline'],
                            answer: 2,
                            score: 7.1
                        },
                        {
                            id: 'L2_A_7',
                            transcript: 'W: I heard you joined the volunteer group for the environment project.\nM: Yes, we plant trees and clean up parks every weekend. It feels great to contribute to our community.\nQ: What does the man do as a volunteer?',
                            options: ['Teaching children', 'Planting trees and cleaning parks', 'Raising money', 'Organizing events'],
                            answer: 1,
                            score: 7.1
                        }
                    ],
                    passages: [
                        {
                            id: 'L2_B_1',
                            transcript: 'Good afternoon, everyone. Today I would like to introduce you to the concept of mindfulness. Mindfulness means paying full attention to the present moment without judgment. It originated from Buddhist meditation practices but has been adapted for secular use in modern psychology. Research shows that regular mindfulness practice can reduce stress, improve focus, and enhance emotional well-being. To practice mindfulness, start with simple breathing exercises. Sit comfortably, close your eyes, and focus on your breath going in and out. When your mind wanders, gently bring it back to your breathing. Even five minutes a day can make a significant difference in your mental health.',
                            questions: [
                                { id: 'L2_B_1_Q1', q: 'What is mindfulness according to the speaker?', options: ['Planning for the future', 'Judging your thoughts', 'Paying attention to the present moment', 'Analyzing past experiences'], answer: 2, score: 14.2 },
                                { id: 'L2_B_1_Q2', q: 'How does the speaker suggest starting mindfulness practice?', options: ['By reading books', 'Through breathing exercises', 'By joining a group', 'With medication'], answer: 1, score: 14.2 }
                            ]
                        },
                        {
                            id: 'L2_B_2',
                            transcript: 'Welcome to the National Art Gallery. Our current exhibition features impressionist paintings from the late 19th century. Impressionism began in France, characterized by visible brushstrokes, ordinary subject matter, and emphasis on light. As you enter the main hall, you\'ll see Monet\'s famous "Water Lilies" series. Notice how he captures the changing effects of light on water. Next, we have works by Renoir depicting lively social scenes. His use of vibrant colors brings the paintings to life. Don\'t miss Degas\' ballet dancer series in the east wing – his unique perspectives revolutionized figure painting.',
                            questions: [
                                { id: 'L2_B_2_Q1', q: 'Where did Impressionism begin?', options: ['England', 'Italy', 'France', 'Germany'], answer: 2, score: 14.2 },
                                { id: 'L2_B_2_Q2', q: 'What is special about Monet\'s "Water Lilies"?', options: ['Dark colors', 'Effects of light on water', 'Historical subjects', 'Abstract shapes'], answer: 1, score: 14.2 }
                            ]
                        }
                    ],
                    lectures: [
                        {
                            id: 'L2_C_1',
                            transcript: 'Let us discuss the importance of cross-cultural communication in today\'s globalized business environment. Effective cross-cultural communication requires understanding differences in values, communication styles, and business etiquette across cultures. For example, in some cultures, direct communication is valued, while in others, indirectness maintains harmony. Non-verbal cues also vary significantly – eye contact, gestures, and personal space carry different meanings worldwide. Companies investing in cultural training for their employees see improved international partnerships and fewer misunderstandings. Language barriers remain a challenge, but cultural intelligence often matters more than fluency alone.',
                            questions: [
                                { id: 'L2_C_1_Q1', q: 'What varies across cultures according to the passage?', options: ['Only language', 'Communication styles and non-verbal cues', 'Business profits only', 'Technology use'], answer: 1, score: 14.2 },
                                { id: 'L2_C_1_Q2', q: 'What do companies gain from cultural training?', options: ['Higher salaries', 'Fewer misunderstandings', 'More competitors', 'Less travel'], answer: 1, score: 14.2 }
                            ]
                        }
                    ]
                }
            },

            reading: {
                title: 'Part III Reading Comprehension (40 minutes)',
                sections: {
                    bankedCloze: {
                        id: 'R2_A',
                        passage: 'Climate change is one of the most pressing issues facing humanity today. Global temperatures have risen by approximately 1.1 degrees Celsius since pre-industrial times, primarily due to greenhouse gas emissions from burning fossil fuels. The __A__ include more frequent heatwaves, rising sea levels, and changing rainfall patterns. Scientists warn that without significant action, temperatures could rise by over 2 degrees by the end of this century. Many countries have committed to achieving net-zero emissions, but progress remains __B__. Renewable energy sources like solar and wind power offer a promising __C__ to fossil fuels. Electric vehicles are becoming increasingly __D__, with sales growing rapidly worldwide. Individual actions also matter – reducing energy consumption, choosing sustainable products, and supporting environmentally responsible companies all contribute to the __E__. Education plays a crucial role in raising awareness and driving behavioral change. Young people, in particular, are leading the __F__ for climate action through activism and innovation.',
                        wordBank: ['affordable', 'solution', 'consequences', 'slow', 'movement', 'cause', 'effects', 'alternative', 'struggle', 'effort'],
                        blanks: [
                            { index: 12, position: '__A__', answer: 'consequences' },
                            { index: 38, position: '__B__', answer: 'slow' },
                            { index: 58, position: '__C__', answer: 'alternative' },
                            { index: 78, position: '__D__', answer: 'affordable' },
                            { index: 98, position: '__E__', answer: 'effort' },
                            { index: 118, position: '__F__', answer: 'movement' }
                        ],
                        eachScore: 5.0
                    },
                    longReading: {
                        id: 'R2_B',
                        paragraphs: [
                            { id: 'P1', text: '[A] Remote work has fundamentally changed the modern workplace landscape.' },
                            { id: 'P2', text: '[B] Employees report higher job satisfaction when given flexible work arrangements.' },
                            { id: 'P3', text: '[C] Companies save significantly on office rent and utility costs with remote teams.' },
                            { id: 'P4', text: '[D] Communication challenges arise when team members work across different time zones.' },
                            { id: 'P5', text: '[E] Technology tools like video conferencing enable effective remote collaboration.' },
                            { id: 'P6', text: '[F] Some workers experience isolation and difficulty separating work from personal life.' },
                            { id: 'P7', text: '[G] Hybrid models combining office and remote work are becoming the preferred option.' },
                            { id: 'P8', text: '[H] Productivity studies show mixed results depending on the nature of the work.' },
                            { id: 'P9', text: '[I] Environmental benefits include reduced commuting emissions and lower office energy use.' },
                            { id: 'P10', text: '[J] Future trends suggest increased adoption of virtual reality in remote work settings.' }
                        ],
                        questions: [
                            { id: 'R2_B_Q1', q: 'Flexible arrangements lead to happier employees.', answer: 'B', score: 7.1 },
                            { id: 'R2_B_Q2', q: 'Working from different locations creates communication difficulties.', answer: 'D', score: 7.1 },
                            { id: 'R2_B_Q3', q: 'Digital tools facilitate teamwork across distances.', answer: 'E', score: 7.1 },
                            { id: 'R2_B_Q4', q: 'Some remote workers feel lonely and struggle with boundaries.', answer: 'F', score: 7.1 },
                            { id: 'R2_B_Q5', q: 'A mix of office and remote work is gaining popularity.', answer: 'G', score: 7.1 },
                            { id: 'R2_B_Q6', q: 'Companies reduce expenses through remote work policies.', answer: 'C', score: 7.1 },
                            { id: 'R2_B_Q7', q: 'Research findings on productivity vary by work type.', answer: 'H', score: 7.1 },
                            { id: 'R2_B_Q8', q: 'Remote work contributes positively to environmental sustainability.', answer: 'I', score: 7.1 },
                            { id: 'R2_B_Q9', q: 'The workplace has undergone major transformation due to remote work.', answer: 'A', score: 7.1 },
                            { id: 'R2_B_Q10', q: 'Virtual reality may shape the future of remote collaboration.', answer: 'J', score: 7.1 }
                        ]
                    },
                    carefulReading: {
                        passages: [
                            {
                                id: 'R2_C_P1',
                                passage: 'The sharing economy has reshaped how people consume goods and services. Platforms like Airbnb and Uber have created new marketplaces where individuals can share assets they own – whether it\'s a spare room, a car, or even kitchen equipment. This model offers economic benefits to both providers, who can monetize underutilized resources, and consumers, who often pay less than traditional alternatives.\n\nHowever, the sharing economy faces significant criticism. Traditional industries argue that these platforms operate unfair competition by avoiding regulations that apply to established businesses. Labor concerns have also emerged, with many gig workers lacking benefits such as health insurance, paid leave, and retirement plans. In some cities, short-term rentals have contributed to housing shortages and rising rents for local residents.\n\nGovernments worldwide are grappling with how to regulate this new economic model. Some have imposed restrictions on short-term rentals, while others require platform companies to provide worker protections. The challenge lies in fostering innovation while ensuring fair competition and protecting workers\' rights.',
                                questions: [
                                    { id: 'R2_C_P1_Q1', q: 'What is a benefit of the sharing economy for providers?', options: ['Free services', 'Monetizing unused resources', 'Regulatory exemptions', 'Health insurance'], answer: 1, score: 14.2 },
                                    { id: 'R2_C_P1_Q2', q: 'What complaint do traditional industries have?', options: ['Low quality service', 'Unfair competition', 'High prices', 'Poor customer service'], answer: 1, score: 14.2 },
                                    { id: 'R2_C_P1_Q3', q: 'What labor issue is mentioned in the passage?', options: ['High wages', 'Excessive working hours', 'Lack of worker benefits', 'Too many regulations'], answer: 2, score: 14.2 },
                                    { id: 'R2_C_P1_Q4', q: 'What challenge do governments face?', options: ['Encouraging innovation vs protecting rights', 'Choosing the right platform', 'Training gig workers', 'Building housing'], answer: 0, score: 14.2 }
                                ]
                            },
                            {
                                id: 'R2_C_P2',
                                passage: 'Sleep is fundamental to human health, yet millions of people worldwide suffer from sleep disorders. Insomnia, the most common sleep disorder, affects approximately 30% of adults at some point in their lives. Chronic sleep deprivation has been linked to numerous health problems including obesity, diabetes, cardiovascular disease, and weakened immune function.\n\nThe causes of insomnia are multifaceted. Stress and anxiety are leading factors, as racing thoughts make it difficult to fall asleep. Lifestyle choices also play a role – excessive caffeine consumption, irregular sleep schedules, and excessive screen time before bed all disrupt natural sleep patterns. Certain medical conditions and medications can also interfere with sleep quality.\n\nTreatment approaches range from cognitive behavioral therapy specifically designed for insomnia (CBT-I) to pharmacological interventions. Sleep hygiene practices – maintaining a consistent sleep schedule, creating a comfortable sleep environment, and avoiding stimulants before bedtime – form the foundation of good sleep habits. Experts recommend adults aim for seven to nine hours of quality sleep per night for optimal health.',
                                questions: [
                                    { id: 'R2_C_P2_Q1', q: 'What percentage of adults experience insomnia?', options: ['About 10%', 'About 20%', 'About 30%', 'About 50%'], answer: 2, score: 14.2 },
                                    { id: 'R2_C_P2_Q2', q: 'Which is NOT mentioned as a cause of insomnia?', options: ['Stress and anxiety', 'Caffeine consumption', 'Regular exercise', 'Screen time before bed'], answer: 2, score: 14.2 },
                                    { id: 'R2_C_P2_Q3', q: 'What is CBT-I mentioned in the passage?', options: ['A type of medication', 'A therapy for insomnia', 'A sleep tracking device', 'A diet plan'], answer: 1, score: 14.2 },
                                    { id: 'R2_C_P2_Q4', q: 'How many hours of sleep do experts recommend for adults?', options: ['5-6 hours', '6-7 hours', '7-9 hours', '9-10 hours'], answer: 2, score: 14.2 }
                                ]
                            }
                        ]
                    }
                }
            },

            translation: {
                title: 'Part IV Translation (30 minutes)',
                instructions: 'Translate the following Chinese paragraph into English.',
                sourceText: '中秋节(Mid-Autumn Festival)是中国最重要的传统节日之一，通常在农历八月十五庆祝。这一天家人团聚，共赏明月，品尝月饼(mooncake)。月饼是圆形的，象征着团圆和圆满。关于中秋节的起源有许多传说，最著名的是嫦娥奔月的故事。如今，中秋节不仅是家庭团聚的时刻，也是人们表达对亲友思念之情的日子。赏月和吃月饼是这个节日的两大传统习俗。',
                referenceAnswer: 'The Mid-Autumn Festival is one of the most important traditional festivals in China, usually celebrated on the 15th day of the eighth lunar month. On this day, family members gather together to admire the bright moon and enjoy mooncakes. Mooncakes are round in shape, symbolizing reunion and completeness. There are many legends about the origin of the Mid-Autumn Festival, the most famous being the story of Chang\'e flying to the moon. Nowadays, the Mid-Autumn Festival is not only a time for family reunion but also an occasion for people to express their longing for relatives and friends. Moon admiration and eating mooncakes are the two major traditional customs of this festival.',
                keyPoints: ['农历', '团圆', '传说', '嫦娥奔月']
            }
        }
    };

    var ALL_PAPERS = [PAPER_1, PAPER_2];

    /* ======================== 工具函数 ======================== */

    function _loadState() {
        try {
            var saved = localStorage.getItem('cet4Test_state');
            if (saved) {
                var data = JSON.parse(saved);
                // 可恢复未完成的考试等
            }
        } catch (e) {}
    }

    function _saveState() {
        try {
            localStorage.setItem('cet4Test_state', JSON.stringify({}));
        } catch (e) {}
    }

    function _formatTime(seconds) {
        var h = Math.floor(seconds / 3600);
        var m = Math.floor((seconds % 3600) / 60);
        var s = seconds % 60;
        if (h > 0) return h + ':' + ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
        return ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
    }

    /* ======================== 考试流程控制 ======================== */

    /**
     * 开始模拟考试
     * @param {number} paperIndex - 试卷索引 (0或1)
     */
    function startExam(paperIndex) {
        paperIndex = paperIndex || 0;
        _state.isExamActive = true;
        _state.isSubmitted = false;
        _state.currentPaperIndex = paperIndex;
        _state.currentSection = 0;
        _state.paperData = ALL_PAPERS[paperIndex];
        _state.userAnswers = {};
        _state.answerSheet = {};
        _state.sectionElapsed = {};
        _state.examStartTime = Date.now();
        _state.sectionStartTime = Date.now();
        _state.result = null;

        // 构建扁平化题目列表用于答题卡
        _buildQuestionList();

        // 启动计时器
        _startTimer();

        render('cet4-test-container');
    }

    /**
     * 构建所有题目列表
     */
    function _buildQuestionList() {
        _state.allQuestions = [];
        var paper = _state.paperData;
        if (!paper) return;

        var sec = paper.sections;

        // 写作题
        _state.allQuestions.push({
            id: 'writing_0', section: 'writing', sectionName: '写作',
            type: 'subjective', number: 1
        });

        // 听力题
        var listenSec = sec.listening.sections;
        if (listenSec.conversations) {
            for (var c = 0; c < listenSec.conversations.length; c++) {
                _state.allQuestions.push({
                    id: listenSec.conversations[c].id, section: 'listening', sectionName: '听力-对话',
                    type: 'objective', number: _state.allQuestions.length + 1
                });
            }
        }
        if (listenSec.passages) {
            for (var p = 0; p < listenSec.passages.length; p++) {
                var psg = listenSec.passages[p];
                for (var pq = 0; psg.questions && pq < psg.questions.length; pq++) {
                    _state.allQuestions.push({
                        id: psg.questions[pq].id, section: 'listening', sectionName: '听力-短文',
                        type: 'objective', number: _state.allQuestions.length + 1
                    });
                }
            }
        }
        if (listenSec.lectures) {
            for (var l = 0; l < listenSec.lectures.length; l++) {
                var lec = listenSec.lectures[l];
                for (var lq = 0; lec.questions && lq < lec.questions.length; lq++) {
                    _state.allQuestions.push({
                        id: lec.questions[lq].id, section: 'listening', sectionName: '听力-讲座',
                        type: 'objective', number: _state.allQuestions.length + 1
                    });
                }
            }
        }

        // 阅读题 - 选词填空
        var readSec = sec.reading.sections;
        if (readSec.bankedCloze && readSec.bankedCloze.blanks) {
            for (var b = 0; b < readSec.bankedCloze.blanks.length; b++) {
                _state.allQuestions.push({
                    id: readSec.bankedCloze.id + '_blank_' + b, section: 'reading', sectionName: '阅读-选词填空',
                    type: 'objective', number: _state.allQuestions.length + 1
                });
            }
        }

        // 阅读题 - 长篇阅读
        if (readSec.longReading && readSec.longReading.questions) {
            for (var lr = 0; lr < readSec.longReading.questions.length; lr++) {
                _state.allQuestions.push({
                    id: readSec.longReading.questions[lr].id, section: 'reading', sectionName: '阅读-长篇匹配',
                    type: 'objective', number: _state.allQuestions.length + 1
                });
            }
        }

        // 阅读题 - 仔细阅读
        if (readSec.carefulReading && readSec.carefulReading.passages) {
            for (var crp = 0; crp < readSec.carefulReading.passages.length; crp++) {
                var crPassage = readSec.carefulReading.passages[crp];
                for (var crq = 0; crPassage.questions && crq < crPassage.questions.length; crq++) {
                    _state.allQuestions.push({
                        id: crPassage.questions[crq].id, section: 'reading', sectionName: '阅读-仔细阅读',
                        type: 'objective', number: _state.allQuestions.length + 1
                    });
                }
            }
        }

        // 翻译题
        _state.allQuestions.push({
            id: 'translation_0', section: 'translation', sectionName: '翻译',
            type: 'subjective', number: _state.allQuestions.length + 1
        });

        // 初始化答题卡状态
        for (var qi = 0; qi < _state.allQuestions.length; qi++) {
            _state.answerSheet[_state.allQuestions[qi].id] = {
                answered: false, marked: false, visited: false
            };
        }
    }

    /**
     * 启动总计时器
     */
    function _startTimer() {
        if (_state.timerInterval) clearInterval(_state.timerInterval);
        _state.timerInterval = setInterval(function() {
            _state.totalElapsed++;
            _updateTimerDisplay();

            // 剩余5分钟警告
            var totalTime = SECTION_TIMES.writing + SECTION_TIMES.listening +
                           SECTION_TIMES.reading + SECTION_TIMES.translation;
            var remaining = totalTime - _state.totalElapsed;
            if (_state.config.warnBefore5min && remaining === 300) {
                _showWarning('注意：距离考试结束还有5分钟！');
            }

            // 自动交卷
            if (_state.totalElapsed >= totalTime && _state.config.autoSubmit) {
                submitExam();
            }
        }, 1000);
    }

    /**
     * 更新计时显示
     */
    function _updateTimerDisplay() {
        var el = document.getElementById('cet4-timer');
        if (el) el.textContent = _formatTime(_state.totalElapsed);
    }

    /**
     * 显示警告
     * @param {string} msg
     */
    function _showWarning(msg) {
        alert(msg);
    }

    /**
     * 选择答案
     * @param {string} questionId
     * @param {*} answer
     */
    function selectAnswer(questionId, answer) {
        if (!_state.isExamActive || _state.isSubmitted) return;
        _state.userAnswers[questionId] = answer;
        if (_state.answerSheet[questionId]) {
            _state.answerSheet[questionId].answered = true;
        }
    }

    /**
     * 标记不确定
     * @param {string} questionId
     */
    function toggleMark(questionId) {
        if (!_state.answerSheet[questionId]) return;
        _state.answerSheet[questionId].marked = !_state.answerSheet[questionId].marked;
    }

    /**
     * 切换段落
     * @param {number} sectionIdx
     */
    function goToSection(sectionIdx) {
        // 记录当前段用时
        if (_state.sectionStartTime) {
            var secKey = EXAM_STRUCTURE[_state.currentSection].key;
            _state.sectionElapsed[secKey] = (_state.sectionElapsed[secKey] || 0) +
                Math.round((Date.now() - _state.sectionStartTime) / 1000);
        }

        _state.currentSection = sectionIdx;
        _state.sectionStartTime = Date.now();
        render('cet4-test-container');
    }

    /**
     * 提交试卷
     */
    function submitExam() {
        if (_state.timerInterval) {
            clearInterval(_state.timerInterval);
            _state.timerInterval = null;
        }

        _state.isExamActive = false;
        _state.isSubmitted = true;

        // 计算成绩
        _state.result = _calculateScore();

        render('cet4-test-container');
    }

    /**
     * 计算考试成绩
     * @returns {Object}
     */
    function _calculateScore() {
        var paper = _state.paperData;
        var scores = { writing: 0, listening: 0, reading: 0, translation: 0 };
        var details = { writing: {}, listening: {}, reading: {}, translation: {} };
        var totalRaw = 0;
        var totalPossible = 0;

        // 听力评分
        var ls = paper.sections.listening.sections;
        var listenCorrect = 0;
        var listenTotal = 0;
        var listenMaxScore = 0;

        if (ls.conversations) {
            for (var c = 0; c < ls.conversations.length; c++) {
                var conv = ls.conversations[c];
                listenTotal++;
                listenMaxScore += conv.score || 7.1;
                if (_state.userAnswers[conv.id] === conv.answer) {
                    listenCorrect++;
                    scores.listening += conv.score || 7.1;
                }
            }
        }
        if (ls.passages) {
            for (var p = 0; p < ls.passages.length; p++) {
                var psg = ls.passages[p];
                if (psg.questions) {
                    for (var pq = 0; pq < psg.questions.length; pq++) {
                        var pqq = psg.questions[pq];
                        listenTotal++;
                        listenMaxScore += pqq.score || 14.2;
                        if (_state.userAnswers[pqq.id] === pqq.answer) {
                            listenCorrect++;
                            scores.listening += pqq.score || 14.2;
                        }
                    }
                }
            }
        }
        if (ls.lectures) {
            for (var l = 0; l < ls.lectures.length; l++) {
                var lec = ls.lectures[l];
                if (lec.questions) {
                    for (var lq = 0; lq < lec.questions.length; lq++) {
                        var lqq = lec.questions[lq];
                        listenTotal++;
                        listenMaxScore += lqq.score || 14.2;
                        if (_state.userAnswers[lqq.id] === lqq.answer) {
                            listenCorrect++;
                            scores.listening += lqq.score || 14.2;
                        }
                    }
                }
            }
        }
        details.listening = { correct: listenCorrect, total: listenTotal, rawScore: scores.listening };

        // 阅读评分
        var rs = paper.sections.reading.sections;
        var readCorrect = 0;
        var readTotal = 0;

        // 选词填空
        if (rs.bankedCloze && rs.bankedCloze.blanks) {
            for (var b = 0; b < rs.bankedCloze.blanks.length; b++) {
                var blank = rs.bankedCloze.blanks[b];
                readTotal++;
                if (_state.userAnswers[rs.bankedCloze.id + '_blank_' + b] === blank.answer) {
                    readCorrect++;
                    scores.reading += rs.bankedCloze.eachScore || 5;
                }
            }
        }
        // 长篇阅读
        if (rs.longReading && rs.longReading.questions) {
            for (var lr = 0; lr < rs.longReading.questions.length; lr++) {
                var lrq = rs.longReading.questions[lr];
                readTotal++;
                if (_state.userAnswers[lrq.id] === lrq.answer) {
                    readCorrect++;
                    scores.reading += lrq.score || 7.1;
                }
            }
        }
        // 仔细阅读
        if (rs.carefulReading && rs.carefulReading.passages) {
            for (var crp = 0; crp < rs.carefulReading.passages.length; crp++) {
                var crPassage = rs.carefulReading.passages[crp];
                if (crPassage.questions) {
                    for (var crq = 0; crq < crPassage.questions.length; crq++) {
                        var crqq = crPassage.questions[crq];
                        readTotal++;
                        if (_state.userAnswers[crqq.id] === crqq.answer) {
                            readCorrect++;
                            scores.reading += crqq.score || 14.2;
                        }
                    }
                }
            }
        }
        details.reading = { correct: readCorrect, total: readTotal, rawScore: scores.reading };

        // 写作和翻译（主观题，此处给基础分，实际需人工评阅）
        var writingAns = _state.userAnswers['writing_0'] || '';
        var transAns = _state.userAnswers['translation_0'] || '';

        // 根据作答长度简单估算主观题分数
        scores.writing = writingAns.length > 50 ? Math.min(106.5, writingAns.length * 0.6) : (writingAns.length > 0 ? 42 : 0);
        scores.translation = transAns.length > 30 ? Math.min(106.5, transAns.length * 0.8) : (transAns.length > 0 ? 42 : 0);

        details.writing = { wordCount: writingAns.length, estimatedScore: scores.writing };
        details.translation = { charCount: transAns.length, estimatedScore: scores.translation };

        // 总分（按710分制换算）
        var totalScore = Math.round(scores.writing + scores.listening + scores.reading + scores.translation);

        return {
            paperTitle: paper.title,
            totalScore: totalScore,
            maxScore: TOTAL_SCORE,
            sectionScores: {
                writing: { score: Math.round(scores.writing), max: 106.5, percent: 15 },
                listening: { score: Math.round(scores.listening), max: 248.5, percent: 35 },
                reading: { score: Math.round(scores.reading), max: 248.5, percent: 35 },
                translation: { score: Math.round(scores.translation), max: 106.5, percent: 15 }
            },
            details: details,
            totalTime: _state.totalElapsed,
            passStatus: totalScore >= 425 ? 'pass' : (totalScore >= 400 ? 'borderline' : 'fail'),
            grade: _getGrade(totalScore)
        };
    }

    /**
     * 获取等级评定
     * @param {number} score
     * @returns {string}
     */
    function _getGrade(score) {
        if (score >= 600) return '优秀 (Excellent)';
        if (score >= 550) return '良好 (Good)';
        if (score >= 500) return '中等 (Average)';
        if (score >= 425) return '及格 (Pass)';
        if (score >= 400) return '接近及格 (Borderline)';
        return '不及格 (Fail)';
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
        if (_state.isExamActive) {
            html = _renderExamView();
        } else if (_state.isSubmitted && _state.result) {
            html = _renderResultView();
        } else {
            html = _renderHomeView(containerId);
        }
        container.innerHTML = html;
    }

    /**
     * 渲染首页
     * @returns {string}
     */
    function _renderHomeView(containerId) {
        var html = '<div class="cet4-container">';
        html += '<div class="cet4-header"><h2>CET-4 四级模拟考试</h2></div>';

        html += '<div class="cet4-intro">';
        html += '<p>完全按照<strong>全国大学英语四级考试(CET-4)</strong>大纲要求设计。</p>';
        html += '<p><strong>考试时间:</strong> 约125分钟 | <strong>总分:</strong> 710分 | <strong>及格线:</strong> 425分</p>';
        html += '</div>';

        // 试卷选择
        html += '<div class="paper-selection">';
        html += '<h3>选择试卷</h3>';
        for (var i = 0; i < ALL_PAPERS.length; i++) {
            html += '<div class="paper-card" onclick="CET4Test.startExam(' + i + ')">';
            html += '<h4>' + ALL_PAPERS[i].title + '</h4>';
            <p>包含完整的写作、听力、阅读、翻译四个部分</p>';
            html += '<button class="cet4-btn cet4-btn-primary">开始考试</button>';
            html += '</div>';
        }
        html += '</div>';

        // 考试结构说明
        html += '<div class="exam-structure-info">';
        html += '<h3>考试结构</h3>';
        html += '<table class="structure-table"><thead><tr><th>部分</th><th>题型</th><th>时间</th><th>分值比例</th></tr></thead><tbody>';
        for (var s = 0; s < EXAM_STRUCTURE.length; s++) {
            var sec = EXAM_STRUCTURE[s];
            var typeNames = { writing: '短文写作(1篇)', listening: '听力(对话/短文/讲座)', reading: '阅读(选词/长篇/仔细)', translation: '汉译英段落' };
            html += '<tr><td>' + sec.name + '</td><td>' + (typeNames[sec.key] || '') + '</td>';
            html += '<td>' + sec.time + '分钟</td><td>' + sec.scorePercent + '%</td></tr>';
        }
        html += '</tbody></table>';
        html += '</div>';

        html += '</div>';
        return html;
    }

    /**
     * 渲染考试进行中界面
     * @returns {string}
     */
    function _renderExamView() {
        var secInfo = EXAM_STRUCTURE[_state.currentSection];
        var secKey = secInfo.key;
        var paper = _state.paperData.sections[secKey];
        var totalTime = SECTION_TIMES.writing + SECTION_TIMES.listening + SECTION_TIMES.reading + SECTION_TIMES.translation;
        var remaining = totalTime - _state.totalElapsed;

        var html = '<div class="cet4-container cet4-exam-mode">';

        // 顶部栏：计时器 + 导航
        html += '<div class="cet4-topbar">';
        html += '<div class="cet4-timer" id="cet4-timer">' + _formatTime(_state.totalElapsed) + ' / ' + _formatTime(totalTime) + '</div>';
        html += '<div class="cet4-section-nav">';
        for (var sn = 0; sn < EXAM_STRUCTURE.length; sn++) {
            var navCls = sn === _state.currentSection ? 'active' : '';
            html += '<button class="sec-nav-btn ' + navCls + '" onclick="CET4Test.goToSection(' + sn + ')">';
            html += EXAM_STRUCTURE[sn].name + '</button>';
        }
        html += '</div>';
        html += '<button class="cet4-btn cet4-btn-submit" onclick="CET4Test.submitExam()">交卷</button>';
        html += '</div>';

        // 主内容区：左侧题目 + 右侧答题卡
        html += '<div class="cet4-exam-body">';

        // 左侧：题目区域
        html += '<div class="cet4-question-area">';
        html += '<div class="section-title-bar">' + (paper.title || secInfo.name) + '</div>';
        if (paper.instructions) {
            html += '<div class="section-instructions">' + paper.instructions + '</div>';
        }

        // 根据不同段落类型渲染不同内容
        if (secKey === 'writing') {
            html += _renderWritingSection(paper);
        } else if (secKey === 'listening') {
            html += _renderListeningSection(paper);
        } else if (secKey === 'reading') {
            html += _renderReadingSection(paper);
        } else if (secKey === 'translation') {
            html += _renderTranslationSection(paper);
        }

        html += '</div>'; // end question-area

        // 右侧：答题卡
        html += '<div class="cet4-answer-sheet-area">';
        html += _renderAnswerSheet();
        html += '</div>';

        html += '</div>'; // end exam-body
        html += '</div>'; // end container
        return html;
    }

    /**
     * 渲染写作部分
     * @param {Object} paper
     * @returns {string}
     */
    function _renderWritingSection(paper) {
        var ans = _state.userAnswers['writing_0'] || '';
        var html = '<div class="writing-section">';
        html += '<div class="writing-topic"><strong>题目：</strong>' + (paper.topic || '') + '</div>';
        if (paper.prompt) {
            html += '<div class="writing-prompt">' + paper.prompt + '</div>';
        }
        html += '<textarea id="cet4-writing-answer" class="writing-textarea" ';
        html += 'placeholder="请在此处输入你的作文（建议120-180词）..." ';
        html += 'oninput="CET4Test.selectAnswer(\'writing_0\', this.value)">' + ans + '</textarea>';
        html += '<div class="word-count">字数: <span id="wc-display">' + ans.length + '</span>/180</div>';
        html += '</div>';
        return html;
    }

    /**
     * 渲染听力部分
     * @param {Object} paper
     * @returns {string}
     */
    function _renderListeningSection(paper) {
        var html = '<div class="listening-section">';
        var secs = paper.sections;

        // 对话
        if (secs.conversations) {
            html += '<div class="listen-subsection"><h4>Section A: Conversations</h4>';
            for (var c = 0; c < secs.conversations.length; c++) {
                var conv = secs.conversations[c];
                var selected = _state.userAnswers[conv.id];
                html += '<div class="listen-q-item" id="q-' + conv.id + '">';
                html += '<div class="transcript-box" onclick="this.classList.toggle(\'expanded\')">';
                html += '<span class="transcript-toggle">&#128266; 点击查看原文</span>';
                html += '<div class="transcript-text" style="display:none">' + conv.transcript.replace(/\n/g, '<br>') + '</div>';
                html += '</div>';
                html += '<p class="q-text">Q' + (c + 1) + '. ' + _extractQuestion(conv.transcript) + '</p>';
                html += '<div class="options-grid">';
                for (var oi = 0; oi < conv.options.length; oi++) {
                    var cls = selected === oi ? 'selected' : '';
                    html += '<label class="opt-label ' + cls + '" onclick="CET4Test.selectAnswer(\'' + conv.id + '\',' + oi + ')">';
                    html += String.fromCharCode(65 + oi) + '. ' + conv.options[oi] + '</label>';
                }
                html += '</div>';
                html += '</div>';
            }
            html += '</div>';
        }

        // 短文
        if (secs.passages) {
            html += '<div class="listen-subsection"><h4>Section B: Passages</h4>';
            var pNum = 0;
            for (var p = 0; p < secs.passages.length; p++) {
                var psg = secs.passages[p];
                html += '<div class="passage-block">';
                html += '<div class="transcript-box" onclick="this.querySelector(\'.transcript-text\').style.display=' +
                         'this.querySelector(\'.transcript-text\').style.display===\'none\'?\'block\':\'none\'">';
                html += '<span class="transcript-toggle">&#128266; Passage ' + (p + 1) + ' 原文</span>';
                html += '<div class="transcript-text" style="display:none">' + psg.transcript.replace(/\n/g, '<br>') + '</div>';
                html += '</div>';
                if (psg.questions) {
                    for (var pq = 0; pq < psg.questions.length; pq++) {
                        pNum++;
                        var pqq = psg.questions[pq];
                        var psel = _state.userAnswers[pqq.id];
                        html += '<div class="listen-q-item"><p class="q-text">Q' + pNum + '. ' + pqq.q + '</p>';
                        html += '<div class="options-grid">';
                        for (var poi = 0; poi < pqq.options.length; poi++) {
                            var pcl = psel === poi ? 'selected' : '';
                            html += '<label class="opt-label ' + pcl + '" onclick="CET4Test.selectAnswer(\'' + pqq.id + '\',' + poi + ')">';
                            html += String.fromCharCode(65 + poi) + '. ' + pqq.options[poi] + '</label>';
                        }
                        html += '</div></div>';
                    }
                }
                html += '</div>';
            }
            html += '</div>';
        }

        // 讲座
        if (secs.lectures) {
            html += '<div class="listen-subsection"><h4>Section C: Lectures</h4>';
            var lNum = secs.conversations ? secs.conversations.length : 0;
            if (secs.passages) {
                for (var lp = 0; lp < secs.passages.length; lp++) {
                    if (secs.passages[lp].questions) lNum += secs.passages[lp].questions.length;
                }
            }
            for (var l = 0; l < secs.lectures.length; l++) {
                var lec = secs.lectures[l];
                html += '<div class="passage-block">';
                html += '<div class="transcript-box" onclick="this.querySelector(\'.transcript-text\').style.display=' +
                         'this.querySelector(\'.transcript-text\').style.display===\'none\'?\'block\':\'none\'">';
                html += '<span class="transcript-toggle">&#128266; Lecture 原文</span>';
                html += '<div class="transcript-text" style="display:none">' + lec.transcript.replace(/\n/g, '<br>') + '</div>';
                html += '</div>';
                if (lec.questions) {
                    for (var lq = 0; lq < lec.questions.length; lq++) {
                        lNum++;
                        var lqq = lec.questions[lq];
                        var lsel = _state.userAnswers[lqq.id];
                        html += '<div class="listen-q-item"><p class="q-text">Q' + lNum + '. ' + lqq.q + '</p>';
                        html += '<div class="options-grid">';
                        for (var loi = 0; loi < lqq.options.length; loi++) {
                            var lcl = lsel === loi ? 'selected' : '';
                            html += '<label class="opt-label ' + lcl + '" onclick="CET4Test.selectAnswer(\'' + lqq.id + '\',' + loi + ')">';
                            html += String.fromCharCode(65 + loi) + '. ' + lqq.options[loi] + '</label>';
                        }
                        html += '</div></div>';
                    }
                }
                html += '</div>';
            }
            html += '</div>';
        }

        html += '</div>';
        return html;
    }

    /**
     * 从原文提取问题
     * @param {string} transcript
     * @returns {string}
     */
    function _extractQuestion(transcript) {
        var lines = transcript.split('\n');
        for (var i = lines.length - 1; i >= 0; i--) {
            if (lines[i].indexOf('Q:') === 0 || lines[i].indexOf('q:') === 0) {
                return lines[i].substring(2).trim();
            }
        }
        return '请根据对话内容选择最佳答案';
    }

    /**
     * 渲染阅读部分
     * @param {Object} paper
     * @returns {string}
     */
    function _renderReadingSection(paper) {
        var html = '<div class="reading-section">';
        var secs = paper.sections;

        // 选词填空
        if (secs.bankedCloze) {
            var bc = secs.bankedCloze;
            html += '<div class="read-subsection"><h4>Section A: Banked Cloze (选词填空)</h4>';
            html += '<div class="banked-passage">' + bc.passage.replace(/__[A-Z]__/g, '<span class="blank-slot">$&</span>') + '</div>';
            html += '<div class="word-bank"><strong>Word Bank:</strong> ' + bc.wordBank.join(' | ') + '</div>';
            html += '<div class="blanks-answers">';
            for (var bi = 0; bi < bc.blanks.length; bi++) {
                var blk = bc.blanks[bi];
                var bid = bc.id + '_blank_' + bi;
                var bval = _state.userAnswers[bid] || '';
                html += '<div class="blank-answer-row">';
                html += '<span>' + blk.position + '.</span>';
                html += '<select onchange="CET4Test.selectAnswer(\'' + bid + '\',this.value)">';
                html += '<option value="">-- 选择 --</option>';
                for (var wi = 0; wi < bc.wordBank.length; wi++) {
                    var wsel = bval === bc.wordBank[wi] ? ' selected' : '';
                    html += '<option value="' + bc.wordBank[wi] + '"' + wsel + '>' + bc.wordBank[wi] + '</option>';
                }
                html += '</select>';
                html += '</div>';
            }
            html += '</div></div>';
        }

        // 长篇阅读
        if (secs.longReading) {
            var lr = secs.longReading;
            html += '<div class="read-subsection"><h4>Section B: Long Reading (长篇阅读匹配)</h4>';
            html += '<div class="long-read-paragraphs">';
            for (var pi = 0; pi < lr.paragraphs.length; pi++) {
                html += '<p class="lr-para">' + lr.paragraphs[pi].text + '</p>';
            }
            html += '</div>';
            html += '<div class="long-read-questions">';
            for (var lri = 0; lri < lr.questions.length; lri++) {
                var lrq = lr.questions[lri];
                var lrsel = _state.userAnswers[lrq.id] || '';
                html += '<div class="lr-q-row">';
                html += '<span>' + (lri + 1) + '. ' + lrq.q + '</span>';
                html += '<select onchange="CET4Test.selectAnswer(\'' + lrq.id + '\',this.value)">';
                html += '<option value="">-- 选择段落 --</option>';
                for (var li = 0; li < lr.paragraphs.length; li++) {
                    var lrc = lrsel === lr.paragraphs[li].id ? ' selected' : '';
                    html += '<option value="' + lr.paragraphs[li].id + '"' + lrc + '>' + lr.paragraphs[li].id + '</option>';
                }
                html += '</select>';
                html += '</div>';
            }
            html += '</div></div>';
        }

        // 仔细阅读
        if (secs.carefulReading) {
            var cr = secs.carefulReading;
            html += '<div class="read-subsection"><h4>Section C: Careful Reading (仔细阅读)</h4>';
            if (cr.passages) {
                for (var ci = 0; ci < cr.passages.length; ci++) {
                    var cp = cr.passages[ci];
                    html += '<div class="careful-passage">';
                    html += '<div class="cp-text">' + cp.passage.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>') + '</div>';
                    if (cp.questions) {
                        for (var cq = 0; cq < cp.questions.length; cq++) {
                            var cqq = cp.questions[cq];
                            var cqsel = _state.userAnswers[cqq.id];
                            html += '<div class="cr-q-item"><p class="q-text">' + (cq + 1) + '. ' + cqq.q + '</p>';
                            html += '<div class="options-grid">';
                            for (var coi = 0; coi < cqq.options.length; coi++) {
                                var ccl = cqsel === coi ? ' selected' : '';
                                html += '<label class="opt-label ' + ccl + '" onclick="CET4Test.selectAnswer(\'' + cqq.id + '\',' + coi + ')">';
                                html += String.fromCharCode(65 + coi) + '. ' + cqq.options[coi] + '</label>';
                            }
                            html += '</div></div>';
                        }
                    }
                    html += '</div>';
                }
            }
            html += '</div>';
        }

        html += '</div>';
        return html;
    }

    /**
     * 渲染翻译部分
     * @param {Object} paper
     * @returns {string}
     */
    function _renderTranslationSection(paper) {
        var ans = _state.userAnswers['translation_0'] || '';
        var html = '<div class="translation-section">';
        if (paper.instructions) {
            html += '<div class="trans-instructions">' + paper.instructions + '</div>';
        }
        html += '<div class="source-text"><strong>原文：</strong><br>' + (paper.sourceText || '').replace(/\n/g, '<br>') + '</div>';
        html += '<textarea id="cet4-trans-answer" class="trans-textarea" ';
        html += 'placeholder="请将以上中文翻译为英文..." ';
        html += 'oninput="CET4Test.selectAnswer(\'translation_0\', this.value)">' + ans + '</textarea>';
        html += '<div class="char-count">字符数: <span id="tc-display">' + ans.length + '</span></div>';
        html += '</div>';
        return html;
    }

    /**
     * 渲染答题卡
     * @returns {string}
     */
    function _renderAnswerSheet() {
        var html = '<div class="answer-sheet-panel">';
        html += '<h4>答题卡</h4>';

        // 按段分组显示
        for (var si = 0; si < EXAM_STRUCTURE.length; si++) {
            var secName = EXAM_STRUCTURE[si].name;
            html += '<div class="as-section-group">';
            html += '<span class="as-group-name">' + secName + '</span>';
            html += '<div class="as-grid">';

            for (var qi = 0; qi < _state.allQuestions.length; qi++) {
                var qItem = _state.allQuestions[qi];
                if (qItem.section !== EXAM_STRUCTURE[si].key) continue;

                var status = _state.answerSheet[qItem.id] || {};
                var statusCls = 'as-cell';
                if (status.answered) statusCls += ' answered';
                if (status.marked) statusCls += ' marked';

                html += '<div class="' + statusCls + '" title="第' + qItem.number + '题 ' + qItem.sectionName +
                       '" onclick="CET4Test.jumpToQuestion(\'' + qItem.id + '\')">' + qItem.number + '</div>';
            }
            html += '</div></div>';
        }

        // 图例
        html += '<div class="as-legend">';
        html += '<span class="legend-item"><span class="as-cell"></span> 未答</span>';
        html += '<span class="legend-item"><span class="cell answered"></span> 已答</span>';
        html += '<span class="legend-item"><span class="cell marked"></span> 标记</span>';
        html += '</div>';

        html += '</div>';
        return html;
    }

    /**
     * 跳转到指定题目
     * @param {string} questionId
     */
    function jumpToQuestion(questionId) {
        // 找到题目所在段落并切换
        for (var qi = 0; qi < _state.allQuestions.length; qi++) {
            if (_state.allQuestions[qi].id === questionId) {
                var targetSection = -1;
                for (var si = 0; si < EXAM_STRUCTURE.length; si++) {
                    if (EXAM_STRUCTURE[si].key === _state.allQuestions[qi].section) {
                        targetSection = si;
                        break;
                    }
                }
                if (targetSection >= 0) {
                    goToSection(targetSection);
                }
                break;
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

        var html = '<div class="cet4-container">';
        html += '<div class="cet4-result-header"><h2>考试成绩单</h2></div>';

        // 总分展示
        var passClass = r.passStatus === 'pass' ? 'pass' : (r.passStatus === 'borderline' ? 'borderline' : 'fail');
        html += '<div class="score-display ' + passClass + '">';
        html += '<div class="total-score">' + r.totalScore + '</div>';
        <div class="max-score">/ ' + r.maxScore + '</div>';
        <div class="grade-text">' + r.grade + '</div>';
        <div class="pass-status">' + (r.passStatus === 'pass' ? '恭喜通过!' :
             (r.passStatus === 'borderline' ? '接近及格，继续努力!' : '未达到及格线，加油!')) + '</div>';
        html += '</div>';

        // 各部分得分
        html += '<div class="section-scores-detail">';
        html += '<h3>各部分得分</h3>';
        var ss = r.sectionScores;
        var keys = ['writing', 'listening', 'reading', 'translation'];
        var names = ['写作', '听力', '阅读', '翻译'];
        for (var i = 0; i < keys.length; i++) {
            var sk = ss[keys[i]];
            var pct = Math.round(sk.score / sk.max * 100);
            html += '<div class="ssd-row">';
            html += '<span class="ssd-name">' + names[i] + '</span>';
            html += '<div class="ssd-bar-track"><div class="ssd-bar-fill" style="width:' + pct + '%"></div></div>';
            html += '<span class="ssd-score">' + sk.score + '/' + sk.max + '</span>';
            html += '</div>';
        }
        html += '</div>';

        // 详细信息
        html += '<div class="result-details">';
        html += '<p>用时: ' + _formatTime(r.totalTime) + '</p>';
        if (r.details) {
            if (r.details.listening) {
                html += '<p>听力正确率: ' + r.details.listening.correct + '/' + r.details.listening.total +
                       ' (' + Math.round(r.details.listening.correct / Math.max(1, r.details.listening.total) * 100) + '%)</p>';
            }
            if (r.details.reading) {
                html += '<p>阅读正确率: ' + r.details.reading.correct + '/' + r.details.reading.total +
                       ' (' + Math.round(r.details.reading.correct / Math.max(1, r.details.reading.total) * 100) + '%)</p>';
            }
        }
        html += '</div>';

        // 操作按钮
        html += '<div class="result-actions">';
        html += '<button class="cet4-btn cet4-btn-primary" onclick="CET4Test.reviewAnswers()">查看答案解析</button>';
        html += '<button class="cet4-btn cet4-btn-secondary" onclick="CET4Test.retryExam()">再考一次</button>';
        html += '<button class="cet4-btn cet4-btn-secondary" onclick="CET4Test.goHome()">返回首页</button>';
        html += '</div>';

        html += '</div>';
        return html;
    }

    /**
     * 查看答案解析
     */
    function reviewAnswers() {
        // 简化实现：弹出详细答案对比
        var r = _state.result;
        var paper = _state.paperData;
        var msg = '=== 答案解析 ===\n\n';
        msg += '【听力部分】\n';
        var ls = paper.sections.listening.sections;
        if (ls.conversations) {
            for (var c = 0; c < ls.conversations.length; c++) {
                var conv = ls.conversations[c];
                var ua = _state.userAnswers[conv.id];
                var opts = ['A', 'B', 'C', 'D'];
                msg += 'Q' + (c + 1) + ': 你的答案=' + (ua !== undefined ? opts[ua] : '未答') +
                      ', 正确答案=' + opts[conv.answer] + (ua === conv.answer ? ' ✓' : ' ✗') + '\n';
            }
        }
        alert(msg);
    }

    /**
     * 重考
     */
    function retryExam() {
        _state.isSubmitted = false;
        _state.result = null;
        render('cet4-test-container');
    }

    /**
     * 返回首页
     */
    function goHome() {
        _state.isSubmitted = false;
        _state.isExamActive = false;
        _state.result = null;
        render('cet4-test-container');
    }

    /* ======================== 公开API方法 ======================== */

    function init(options) {
        options = options || {};
        _loadState();
        if (options.containerId) {
            render(options.containerId);
        }
        console.log('CET-4模拟考试模块已初始化');
    }

    function getState() {
        return {
            isExamActive: _state.isExamActive,
            isSubmitted: _state.isSubmitted,
            currentSection: _state.currentSection,
            hasResult: _state.result !== null,
            totalQuestions: _state.allQuestions.length
        };
    }

    function getResult() {
        return _state.result;
    }

    function reset() {
        _state.isExamActive = false;
        _state.isSubmitted = false;
        _state.result = null;
        _state.userAnswers = {};
        _state.answerSheet = {};
        if (_state.timerInterval) clearInterval(_state.timerInterval);
        localStorage.removeItem('cet4Test_state');
        console.log('CET-4测试数据已重置');
    }

    /* ======================== 公开接口 ======================== */
    return {
        init: init,
        startExam: startExam,
        selectAnswer: selectAnswer,
        toggleMark: toggleMark,
        goToSection: goToSection,
        jumpToQuestion: jumpToQuestion,
        submitExam: submitExam,
        render: render,
        reviewAnswers: reviewAnswers,
        retryExam: retryExam,
        goHome: goHome,
        getState: getState,
        getResult: getResult,
        reset: reset
    };
})();
