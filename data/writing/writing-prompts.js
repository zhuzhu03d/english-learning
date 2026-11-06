var writingPrompts = [
  // ============================================================
  // A1 Level - Beginner (5 prompts)
  // ============================================================

  {
    id: "write-001",
    title: "My Best Friend",
    level: "A1",
    type: "descriptive",
    category: "people",
    prompt: "Write a short paragraph about your best friend. Describe what they look like and what you like to do together.",
    promptCn: "写一段关于你最好的朋友的话。描述他们的外貌以及你们喜欢一起做什么。",
    wordCount: { min: 50, max: 100 },
    tips: [
      "Use simple adjectives to describe appearance (tall, short, funny, kind)",
      "Use 'like to' or 'love to' for hobbies and activities",
      "Include the friend's name, age, and one or two things you do together"
    ],
    sampleAnswer: "My best friend is Lily. She is ten years old. She has long black hair and big brown eyes. She is very friendly and funny. We like to play soccer together after school. On weekends, we go to the park and ride our bikes. Lily is my best friend because she always helps me.",
    vocabulary: [
      { word: "friendly", meaning: "友好的" },
      { word: "together", meaning: "一起" },
      { word: "appearance", meaning: "外貌" },
      { word: "hobby", meaning: "爱好" },
      { word: "kind", meaning: "和善的" },
      { word: "smile", meaning: "微笑" },
      { word: "always", meaning: "总是" },
      { word: "helpful", meaning: "乐于助人的" }
    ],
    scoringCriteria: {
      grammar: "Uses basic sentence structures correctly with subject-verb agreement",
      vocabulary: "Uses appropriate descriptive adjectives for people",
      coherence: "Ideas are connected with simple linking words like 'and', 'because'",
      taskCompletion: "Addresses appearance description and shared activities"
    }
  },

  {
    id: "write-002",
    title: "My Favorite Animal",
    level: "A1",
    type: "descriptive",
    category: "animals",
    prompt: "Write about your favorite animal. Describe what it looks like, where it lives, and why you like it.",
    promptCn: "写一写你最喜欢的动物。描述它的外貌、生活地点以及你喜欢它的原因。",
    wordCount: { min: 50, max: 100 },
    tips: [
      "Start by naming your favorite animal clearly",
      "Describe its color, size, and special features",
      "Explain why this animal is special to you"
    ],
    sampleAnswer: "My favorite animal is a panda. Pandas are black and white. They are very cute and fat. They live in China, in the mountains. Pandas eat bamboo every day. I like pandas because they look like teddy bears. They are also very lazy and funny. I want to see a real panda one day.",
    vocabulary: [
      { word: "favorite", meaning: "最喜欢的" },
      { word: "feature", meaning: "特征" },
      { word: "bamboo", meaning: "竹子" },
      { word: "cute", meaning: "可爱的" },
      { word: "mountain", meaning: "山" },
      { word: "lazy", meaning: "懒洋洋的" },
      { word: "teddy bear", meaning: "泰迪熊" },
      { word: "in danger", meaning: "处于危险中" }
    ],
    scoringCriteria: {
      grammar: "Uses present tense correctly for describing facts",
      vocabulary: "Uses animal-related vocabulary appropriately",
      coherence: "Follows a clear order: name -> appearance -> reason",
      taskCompletion: "Covers appearance, habitat, and personal preference"
    }
  },

  {
    id: "write-003",
    title: "A Sunny Day",
    level: "A1",
    type: "narrative",
    category: "weather/daily life",
    prompt: "Write about a sunny day. What did you do? Who were you with? How did you feel?",
    promptCn: "写一个晴朗的日子。你做了什么？你和谁在一起？你的感觉如何？",
    wordCount: { min: 50, max: 100 },
    tips: [
      "Use past tense verbs for actions that happened (went, played, ate)",
      "Describe the weather at the beginning of your writing",
      "Include feelings words like happy, excited, or tired"
    ],
    sampleAnswer: "Last Sunday was a sunny day. The sky was blue and the sun was bright. I went to the beach with my family. We swam in the sea and built a big sandcastle. My mom made sandwiches for lunch. In the afternoon, we played volleyball. I felt very happy and tired. It was a great day!",
    vocabulary: [
      { word: "sunny", meaning: "晴朗的" },
      { word: "beach", meaning: "海滩" },
      { word: "sandcastle", meaning: "沙堡" },
      { word: "bright", meaning: "明亮的" },
      { word: "swim", meaning: "游泳" },
      { word: "volleyball", meaning: "排球" },
      { word: "sandwich", meaning: "三明治" },
      { word: "excited", meaning: "兴奋的" }
    ],
    scoringCriteria: {
      grammar: "Uses simple past tense for narrating events",
      vocabulary: "Includes weather and activity vocabulary",
      coherence: "Events are told in chronological order",
      taskCompletion: "Describes activities, companions, and feelings"
    }
  },

  {
    id: "write-004",
    title: "My Room",
    level: "A1",
    type: "descriptive",
    category: "house/home",
    prompt: "Describe your bedroom. What furniture is in it? What color is it? What is your favorite thing in the room?",
    promptCn: "描述你的卧室。里面有什么家具？是什么颜色的？房间里你最喜欢的东西是什么？",
    wordCount: { min: 50, max: 100 },
    tips: [
      "Use 'There is/are' to list items in your room",
      "Use prepositions of place: in, on, under, next to",
      "Describe colors and sizes of objects"
    ],
    sampleAnswer: "This is my room. It is not very big but it is nice. There is a bed near the window. The bed is white and blue. There is a desk next to the bed. On the desk, there is a computer and some books. Under the bed, there is a box with my toys. My favorite thing is my bookshelf because I love reading books.",
    vocabulary: [
      { word: "furniture", meaning: "家具" },
      { word: "bookshelf", meaning: "书架" },
      { word: "window", meaning: "窗户" },
      { word: "next to", meaning: "在...旁边" },
      { word: "desk", meaning: "书桌" },
      { word: "toy", meaning: "玩具" },
      { word: "tidy", meaning: "整洁的" },
      { word: "comfortable", meaning: "舒适的" }
    ],
    scoringCriteria: {
      grammar: "Correctly uses 'there is/are' and prepositions of place",
      vocabulary: "Uses room and furniture vocabulary accurately",
      coherence: "Organizes description spatially (from one area to another)",
      taskCompletion: "Describes furniture, colors, and a favorite item"
    }
  },

  {
    id: "write-005",
    title: "What I Eat for Breakfast",
    level: "A1",
    type: "descriptive",
    category: "food",
    prompt: "Write about what you usually eat for breakfast. Do you eat the same thing every day? What is your favorite breakfast food?",
    promptCn: "写一写你早餐通常吃什么。你每天都吃一样的东西吗？你最喜欢的早餐食物是什么？",
    wordCount: { min: 50, max: 100 },
    tips: [
      "Use 'usually', 'always', or 'sometimes' for frequency",
      "List food items using 'and' or commas",
      "Say whether you like or dislike certain foods"
    ],
    sampleAnswer: "I usually eat breakfast at seven o'clock. I always drink a glass of milk. Sometimes I eat bread with butter and jam. On weekends, my mom makes eggs and pancakes. My favorite breakfast food is pancakes because they are sweet and delicious. I never skip breakfast because it gives me energy for school.",
    vocabulary: [
      { word: "usually", meaning: "通常" },
      { word: "pancake", meaning: "煎饼" },
      { word: "delicious", meaning: "美味的" },
      { word: "energy", meaning: "能量" },
      { word: "butter", meaning: "黄油" },
      { word: "jam", meaning: "果酱" },
      { word: "skip", meaning: "跳过，不吃" },
      { word: "sometimes", meaning: "有时候" }
    ],
    scoringCriteria: {
      grammar: "Uses present simple tense and frequency adverbs correctly",
      vocabulary: "Uses food and mealtime vocabulary appropriately",
      coherence: "Connects ideas about routine and preferences smoothly",
      taskCompletion: "Describes typical breakfast foods and favorites"
    }
  },

  // ============================================================
  // A2 Level - Elementary (5 prompts)
  // ============================================================

  {
    id: "write-006",
    title: "A Letter to a Pen Pal",
    level: "A2",
    type: "letter",
    category: "communication",
    prompt: "Write a letter to a new pen pal in another country. Introduce yourself, talk about your family, your hobbies, and ask them questions about their life.",
    promptCn: "给另一个国家的新笔友写一封信。介绍你自己，谈谈你的家人和爱好，并询问他们关于生活的几个问题。",
    wordCount: { min: 100, max: 150 },
    tips: [
      "Start with a greeting like 'Dear [Name],' and end with 'Best wishes,'",
      "Write in paragraphs: introduction, family/hobbies, questions",
      "Ask 2-3 questions to encourage a reply"
    ],
    sampleAnswer: "Dear Maria,\n\nHello! My name is Tom and I am twelve years old. I live in Beijing, China. I have a small family: my parents and my younger sister.\n\nI have many hobbies. I like playing basketball and reading comic books. I also enjoy watching movies on weekends.\n\nWhat about you? Where do you live? Do you have any brothers or sisters? What is your favorite sport?\n\nI hope to hear from you soon!\n\nBest wishes,\nTom",
    vocabulary: [
      { word: "pen pal", meaning: "笔友" },
      { word: "introduce", meaning: "介绍" },
      { word: "enjoy", meaning: "享受，喜欢" },
      { word: "hear from", meaning: "收到...的来信" },
      { word: "comic", meaning: "漫画" },
      { word: "weekend", meaning: "周末" },
      { word: "younger sister", meaning: "妹妹" },
      { word: "reply", meaning: "回复" }
    ],
    scoringCriteria: {
      grammar: "Uses present simple tense consistently; correct letter format",
      vocabulary: "Uses a range of personal information and hobby vocabulary",
      coherence: "Letter follows logical structure with clear paragraphs",
      taskCompletion: "Includes self-introduction, family, hobbies, and questions"
    }
  },

  {
    id: "write-007",
    title: "My Favorite Holiday",
    level: "A2",
    type: "narrative",
    category: "travel/culture",
    prompt: "Write about your favorite holiday or festival. When is it? How do people celebrate it? What do you usually do with your family?",
    promptCn: "写一写你最喜欢的节日或假期。它是什么时候？人们如何庆祝？你通常和家人一起做什么？",
    wordCount: { min: 100, max: 150 },
    tips: [
      "Name the holiday and say when it happens",
      "Describe traditional activities and food",
      "Share a personal memory or tradition from your family"
    ],
    sampleAnswer: "My favorite holiday is Spring Festival. It is usually in January or February. It is the most important festival in China.\n\nBefore the festival, families clean their houses and buy new clothes. On New Year's Eve, we have a big dinner with dumplings and fish. Children get red envelopes with money inside.\n\nIn my family, we watch the Spring Festival Gala on TV together. I love this holiday because everyone is happy and we can visit our grandparents.",
    vocabulary: [
      { word: "festival", meaning: "节日" },
      { word: "celebrate", meaning: "庆祝" },
      { word: "tradition", meaning: "传统" },
      { word: "red envelope", meaning: "红包" },
      { word: "dumpling", meaning: "饺子" },
      { word: "gala", meaning: "晚会" },
      { word: "eve", meaning: "前夜" },
      { word: "reunion", meaning: "团聚" }
    ],
    scoringCriteria: {
      grammar: "Uses present simple for general customs; past tense for memories",
      vocabulary: "Includes festival and celebration vocabulary",
      coherence: "Organizes information around time and activities",
      taskCompletion: "Covers timing, celebrations, and personal experience"
    }
  },

  {
    id: "write-008",
    title: "How to Make a Sandwich",
    level: "A2",
    type: "procedural",
    category: "food/instructions",
    prompt: "Write instructions explaining how to make your favorite sandwich. List the ingredients first, then write step-by-step directions.",
    promptCn: "写说明解释如何制作你最喜欢的三明治。先列出食材，然后写出分步说明。",
    wordCount: { min: 80, max: 130 },
    tips: [
      "Use sequencing words: First, Next, Then, Finally",
      "List all ingredients needed before starting the steps",
      "Use imperative verbs (put, spread, add, cut)"
    ],
    sampleAnswer: "How to Make a Chicken Sandwich\n\nIngredients: two slices of bread, chicken breast, lettuce, tomato, mayonnaise, salt, pepper.\n\nFirst, wash the lettuce and tomato. Cut the tomato into thin slices. Cook the chicken breast and cut it into small pieces.\nNext, take two slices of bread. Spread mayonnaise on both sides. Put the lettuce on one slice.\nThen, add the chicken, tomato, salt, and pepper. Put the other slice of bread on top.\nFinally, cut the sandwich in half and enjoy!",
    vocabulary: [
      { word: "ingredient", meaning: "食材" },
      { word: "slice", meaning: "切片" },
      { word: "spread", meaning: "涂抹" },
      { word: "step-by-step", meaning: "一步一步地" },
      { word: "lettuce", meaning: "生菜" },
      { word: "mayonnaise", meaning: "蛋黄酱" },
      { word: "chicken breast", meaning: "鸡胸肉" },
      { word: "imperative", meaning: "祈使的（动词原形开头）" }
    ],
    scoringCriteria: {
      grammar: "Uses imperative mood correctly for instructions",
      vocabulary: "Uses cooking and food preparation terminology",
      coherence: "Steps follow a logical sequence with transition words",
      taskCompletion: "Lists ingredients and provides clear step-by-step directions"
    }
  },

  {
    id: "write-009",
    title: "My School",
    level: "A2",
    type: "descriptive",
    category: "education",
    prompt: "Write a description of your school. Describe the building, your classroom, your teachers, and your favorite subject. Explain why you like or dislike your school.",
    promptCn: "描述你的学校。描写建筑物、教室、老师和你最喜欢的科目。解释你喜欢或不喜欢这所学校的原因。",
    wordCount: { min: 100, max: 150 },
    tips: [
      "Describe the physical building and location",
      "Talk about your daily schedule and subjects",
      "Give opinions with reasons using 'because'"
    ],
    sampleAnswer: "My school is called Sunshine Middle School. It is a large building with three floors. There is a big playground behind the school and a library on the second floor.\n\nMy classroom is on the third floor. It has thirty desks and a big blackboard. My English teacher, Mrs. Wang, is very kind and patient.\n\nMy favorite subject is English because it is interesting and useful. I also like P.E. because we can play sports outside. I like my school because I have many good friends here.",
    vocabulary: [
      { word: "building", meaning: "建筑物" },
      { word: "playground", meaning: "操场" },
      { word: "patient", meaning: "有耐心的" },
      { word: "subject", meaning: "科目" },
      { word: "blackboard", meaning: "黑板" },
      { word: "library", meaning: "图书馆" },
      { word: "useful", meaning: "有用的" },
      { word: "campus", meaning: "校园" }
    ],
    scoringCriteria: {
      grammar: "Uses descriptive language and opinion expressions correctly",
      vocabulary: "Employs school and education-related vocabulary",
      coherence: "Moves logically from physical description to personal experience",
      taskCompletion: "Describes building, classroom, teachers, subjects, and opinions"
    }
  },

  {
    id: "write-010",
    title: "A Funny Story",
    level: "A2",
    type: "narrative",
    category: "entertainment",
    prompt: "Write a short funny story about something that happened to you or someone you know. Make sure the story has a beginning, middle, and an ending with a surprise or joke.",
    promptCn: "写一个关于发生在你自己或你认识的人身上的有趣短篇故事。确保故事有开头、中间和一个带有惊喜或笑话的结尾。",
    wordCount: { min: 100, max: 150 },
    tips: [
      "Set the scene: when and where the story happened",
      "Build up to the funny moment with details",
      "End with a punchline or surprising twist"
    ],
    sampleAnswer: "Last Saturday, something funny happened to my dad. He decided to cook dinner for the whole family, which was unusual because he never cooks!\n\nHe wanted to make spaghetti. But he put salt in the coffee and sugar in the pasta water by mistake. When he tasted the spaghetti, his face turned red. We all started laughing.\n\nThen my mom came into the kitchen. She looked at the mess and said, 'Next time, let me cook!' Even my dad laughed. It was the funniest dinner ever, but we ordered pizza in the end.",
    vocabulary: [
      { word: "unusual", meaning: "不寻常的" },
      { word: "by mistake", meaning: "错误地" },
      { word: "punchline", meaning: "妙语，笑点" },
      { word: "mess", meaning: "混乱，一团糟" },
      { word: "spaghetti", meaning: "意大利面" },
      { word: "burst out laughing", meaning: "突然大笑" },
      { word: "in the end", meaning: "最后" },
      { word: "order", meaning: "点（餐）；订购" }
    ],
    scoringCriteria: {
      grammar: "Uses past tense narrative effectively throughout",
      vocabulary: "Uses storytelling vocabulary and expressive language",
      coherence: "Story has clear structure: setup, development, punchline",
      taskCompletion: "Tells a complete story with humor and a satisfying ending"
    }
  },

  // ============================================================
  // B1 Level - Intermediate (5 prompts)
  // ============================================================

  {
    id: "write-011",
    title: "The Advantages of Reading",
    level: "B1",
    type: "opinion",
    category: "education",
    prompt: "Write an essay discussing the advantages of reading books. Give at least three reasons why reading is beneficial. Support each reason with examples.",
    promptCn: "写一篇讨论读书好处的文章。给出至少三个阅读有益的理由。用例子支持每个理由。",
    wordCount: { min: 150, max: 250 },
    tips: [
      "Write a clear introduction stating your main idea",
      "Use one paragraph per reason with topic sentences",
      "Use linking words: Firstly, Moreover, Furthermore, In conclusion"
    ],
    sampleAnswer: "Reading is one of the most valuable habits a person can develop. In my opinion, there are several important advantages to reading regularly.\n\nFirstly, reading improves our knowledge and vocabulary. When we read books, we encounter new words and ideas that we might not learn in daily conversation. For example, reading history books teaches us about different cultures and time periods.\n\nSecondly, reading reduces stress and improves mental health. Studies show that reading for just thirty minutes can lower stress levels significantly. Many people find that reading before bed helps them sleep better.\n\nFurthermore, reading develops critical thinking skills. Unlike watching videos, reading requires us to imagine scenes and analyze characters' motivations. This mental exercise strengthens our ability to think deeply.\n\nIn conclusion, reading benefits us intellectually, emotionally, and mentally. Everyone should try to read more books in their daily life.",
    vocabulary: [
      { word: "valuable", meaning: "有价值的" },
      { word: "beneficial", meaning: "有益的" },
      { word: "critical thinking", meaning: "批判性思维" },
      { word: "intellectually", meaning: "智力上" },
      { word: "encounter", meaning: "遇到" },
      { word: "stress", meaning: "压力" },
      { word: "motivation", meaning: "动机" },
      { word: "strengthen", meaning: "加强" }
    ],
    scoringCriteria: {
      grammar: "Uses complex sentence structures and varied verb tenses appropriately",
      vocabulary: "Employs academic and abstract vocabulary precisely",
      coherence: "Essay structure is clear with effective transitions between points",
      taskCompletion: "Presents at least three well-supported advantages"
    }
  },

  {
    id: "write-012",
    title: "If I Could Travel Anywhere",
    level: "B1",
    type: "imaginative",
    category: "travel",
    prompt: "Imagine you could travel anywhere in the world. Where would you go? Why would you choose this place? Describe what you would see, do, and experience there.",
    promptCn: "想象你可以去世界上任何地方旅行。你会去哪里？为什么选择这个地方？描述你在那里会看到、做和体验的事情。",
    wordCount: { min: 150, max: 250 },
    tips: [
      "Use conditional structures: 'If I could..., I would...'",
      "Be specific about the destination and attractions",
      "Include sensory details: sights, sounds, tastes, smells"
    ],
    sampleAnswer: "If I could travel anywhere in the world, I would choose to visit Japan. This country has fascinated me since I watched my first anime as a child.\n\nFirst, I would fly to Tokyo. I cannot wait to see the contrast between ancient temples and modern skyscrapers. I would visit Senso-ji Temple in the morning and then explore the busy streets of Shibuya in the afternoon. I would definitely try authentic sushi at Tsukiji Fish Market.\n\nNext, I would take a bullet train to Kyoto. This city is famous for its beautiful gardens and traditional architecture. I would walk through the Bamboo Grove and visit the golden Kinkaku-ji Temple. In spring, the cherry blossoms would make everything even more magical.\n\nI would also climb Mount Fuji if the weather permitted. Standing at the top of Japan's highest mountain would be an unforgettable experience. I imagine the view would be breathtaking.\n\nTraveling to Japan would not only satisfy my curiosity but also teach me about a rich and unique culture. I hope to make this dream come true someday.",
    vocabulary: [
      { word: "fascinate", meaning: "使着迷" },
      { word: "authentic", meaning: "正宗的" },
      { word: "architecture", meaning: "建筑" },
      { word: "unforgettable", meaning: "难忘的" },
      { word: "temple", meaning: "寺庙" },
      { word: "cherry blossom", meaning: "樱花" },
      { word: "breathtaking", meaning: "令人惊叹的" },
      { word: "curiosity", meaning: "好奇心" }
    ],
    scoringCriteria: {
      grammar: "Effectively uses second conditional (would/could) for hypothetical situations",
      vocabulary: "Uses travel and descriptive vocabulary with variety",
      coherence: "Organizes the imaginary journey logically with smooth transitions",
      taskCompletion: "Describes destination, reasons, activities, and experiences vividly"
    }
  },

  {
    id: "write-013",
    title: "A Person I Admire",
    level: "B1",
    type: "descriptive",
    category: "people/society",
    prompt: "Write about a person you admire. This can be someone famous, a family member, or a friend. Explain who they are, what they have done, and why you admire them.",
    promptCn: "写一个你钦佩的人。这可以是一个名人、家庭成员或朋友。解释他们是谁、他们做了什么以及你为什么钦佩他们。",
    wordCount: { min: 150, max: 250 },
    tips: [
      "Introduce the person with background information",
      "Focus on specific qualities or achievements that inspire you",
      "Explain how this person has influenced your own life"
    ],
    sampleAnswer: "The person I admire most is my grandmother. Although she is now seventy-five years old, she remains one of the most energetic and wise people I have ever known.\n\nMy grandmother grew up in a small village during difficult times. Despite having limited access to education, she taught herself to read and write. Later, she worked hard to support her four children after my grandfather passed away early. Her determination and resilience in the face of hardship inspire me every day.\n\nWhat I admire most about her is her kindness. She always has time to listen to others and help those in need. Whenever I face challenges, she encourages me with her warm smile and practical advice. She often says, 'Every problem has a solution if you stay calm.'\n\nMy grandmother has taught me that true strength comes from within. Her life shows me that age is just a number and that we can keep learning and growing no matter how old we are. I hope to become as wise and compassionate as she is.",
    vocabulary: [
      { word: "admire", meaning: "钦佩" },
      { word: "resilience", meaning: "韧性" },
      { word: "determination", meaning: "决心" },
      { word: "compassionate", meaning: "有同情心的" },
      { word: "hardship", meaning: "艰难困苦" },
      { word: "generosity", meaning: "慷慨" },
      { word: "wisdom", meaning: "智慧" },
      { word: "encourage", meaning: "鼓励" }
    ],
    scoringCriteria: {
      grammar: "Uses relative clauses and a mix of tenses effectively",
      vocabulary: "Employs character-describing and emotional vocabulary",
      coherence: "Flows naturally from introduction to qualities to personal impact",
      taskCompletion: "Presents the person's background, achievements, and reasons for admiration"
    }
  },

  {
    id: "write-014",
    title: "My Opinion on Social Media",
    level: "B1",
    type: "argumentative",
    category: "technology",
    prompt: "Write an essay giving your opinion on social media. Discuss both the advantages and disadvantages. Do you think social media does more harm than good? Explain your position.",
    promptCn: "写一篇文章表达你对社交媒体的看法。讨论其优缺点。你认为社交媒体弊大于利吗？解释你的立场。",
    wordCount: { min: 150, max: 250 },
    tips: [
      "Present a balanced view by discussing both pros and cons",
      "Use phrases like 'On the one hand...' and 'On the other hand...'",
      "State your opinion clearly and support it with reasoning"
    ],
    sampleAnswer: "Social media has become an essential part of modern life. Platforms like WeChat, Instagram, and TikTok connect billions of people worldwide. However, the impact of social media is a complex issue with both positive and negative aspects.\n\nOn the one hand, social media offers significant advantages. It allows us to stay in touch with friends and family regardless of distance. We can share important moments instantly and receive support during difficult times. Additionally, social media provides access to educational content, news, and diverse perspectives that enrich our understanding of the world.\n\nOn the other hand, there are serious concerns. Excessive use of social media can lead to addiction, reducing productivity and affecting mental health. Many young people feel pressured to present a perfect image online, which causes anxiety and low self-esteem. Furthermore, misinformation spreads quickly on these platforms, sometimes causing real-world harm.\n\nIn my opinion, social media itself is neither good nor bad; it depends on how we use it. If we set healthy limits and think critically about what we consume, social media can be a powerful tool for connection and learning. However, we must remain aware of its potential dangers and prioritize real-life interactions over virtual ones.",
    vocabulary: [
      { word: "essential", meaning: "必不可少的" },
      { word: "excessive", meaning: "过度的" },
      { word: "misinformation", meaning: "虚假信息" },
      { word: "perspective", meaning: "观点，视角" },
      { word: "addiction", meaning: "成瘾" },
      { word: "self-esteem", meaning: "自尊" },
      { word: "productivity", meaning: "效率，生产力" },
      { word: "virtual", meaning: "虚拟的" }
    ],
    scoringCriteria: {
      grammar: "Uses contrasting conjunctions and hedging language appropriately",
      vocabulary: "Employs technology and argumentation vocabulary accurately",
      coherence: "Balanced structure presenting both sides before stating opinion",
      taskCompletion: "Discusses advantages, disadvantages, and states a reasoned position"
    }
  },

  {
    id: "write-015",
    title: "How to Stay Healthy",
    level: "B1",
    type: "explanatory",
    category: "health",
    prompt: "Write an explanatory essay about how to maintain good health. Cover aspects such as diet, exercise, sleep, and mental well-being. Give practical advice that people can follow.",
    promptCn: "写一篇关于如何保持健康的说明文。涵盖饮食、运动、睡眠和心理健康等方面。给出人们可以遵循的实用建议。",
    wordCount: { min: 150, max: 250 },
    tips: [
      "Cover multiple dimensions of health: physical and mental",
      "Give specific, actionable advice rather than vague suggestions",
      "Use a structured approach with clear headings or topic sentences"
    ],
    sampleAnswer: "Maintaining good health is one of the most important goals in life. Good health allows us to work efficiently, enjoy our relationships, and pursue our dreams. Here are several key areas to focus on for a healthier lifestyle.\n\nDiet plays a fundamental role in our overall health. We should aim to eat a balanced diet that includes plenty of fruits, vegetables, whole grains, and lean proteins. It is important to limit processed foods, sugar, and excessive salt intake. Drinking at least eight glasses of water daily keeps our bodies hydrated and functioning properly.\n\nRegular exercise is equally essential. Health experts recommend at least 150 minutes of moderate exercise per week. This can include activities like jogging, swimming, cycling, or even brisk walking. Exercise not only strengthens our muscles and heart but also releases endorphins that improve our mood.\n\nSleep is another critical factor. Most adults need between seven and nine hours of quality sleep each night. Poor sleep can weaken our immune system, affect concentration, and increase the risk of various diseases. Establishing a regular sleep schedule and avoiding screens before bedtime can significantly improve sleep quality.\n\nFinally, we must not neglect mental health. Practices such as meditation, journaling, and spending time in nature can reduce stress and anxiety. Maintaining strong social connections also contributes greatly to emotional well-being.\n\nBy paying attention to diet, exercise, sleep, and mental health, anyone can build habits that lead to a longer, happier, and more fulfilling life.",
    vocabulary: [
      { word: "maintain", meaning: "保持" },
      { word: "moderate", meaning: "适度的" },
      { word: "endorphin", meaning: "内啡肽" },
      { word: "fulfilling", meaning: "令人满足的" },
      { word: "balanced diet", meaning: "均衡饮食" },
      { word: "processed food", meaning: "加工食品" },
      { word: "immune system", meaning: "免疫系统" },
      { word: "meditation", meaning: "冥想" }
    ],
    scoringCriteria: {
      grammar: "Uses modal verbs (should, can, must) for advice appropriately",
      vocabulary: "Employs health and wellness terminology accurately",
      coherence: "Well-organized with clear sections covering all required aspects",
      taskCompletion: "Addresses diet, exercise, sleep, and mental health with practical advice"
    }
  },

  // ============================================================
  // B2 Level - Upper Intermediate (5 prompts)
  // ============================================================

  {
    id: "write-016",
    title: "Climate Change Solutions",
    level: "B2",
    type: "argumentative",
    category: "environment",
    prompt: "Write a persuasive essay arguing for effective solutions to climate change. Analyze the problem, propose concrete solutions at individual and governmental levels, and address potential counterarguments.",
    promptCn: "写一篇有说服力的文章，论证应对气候变化的有效解决方案。分析问题，提出个人和政府层面的具体解决方案，并回应潜在的反驳意见。",
    wordCount: { min: 200, max: 350 },
    tips: [
      "Open with a strong hook establishing the urgency of climate change",
      "Propose solutions at both individual and systemic levels",
      "Acknowledge counterarguments and refute them convincingly",
      "Use formal academic tone and sophisticated vocabulary"
    ],
    sampleAnswer: "Climate change represents arguably the greatest challenge facing humanity in the twenty-first century. With global temperatures rising, extreme weather events increasing, and ecosystems collapsing, the need for immediate and comprehensive action has never been more urgent. While the scale of the problem may seem overwhelming, a combination of individual responsibility and bold governmental policy can mitigate its worst effects.\n\nAt the individual level, citizens can make meaningful contributions through conscious lifestyle choices. Reducing meat consumption, particularly beef, significantly lowers one's carbon footprint given the intensive resources required for livestock farming. Transitioning to public transportation, cycling, or electric vehicles reduces emissions from the transportation sector, which accounts for nearly a quarter of global greenhouse gas emissions. Furthermore, minimizing single-use plastics, conserving energy at home, and supporting sustainable businesses collectively create substantial impact when adopted by millions of people.\n\nHowever, individual action alone is insufficient without systemic change. Governments must implement robust policies including carbon pricing, which puts a financial cost on emissions and incentivizes clean energy investment. Subsidies for renewable energy sources such as solar and wind power should replace fossil fuel subsidies. International cooperation through agreements like the Paris Accord must be strengthened with binding enforcement mechanisms rather than voluntary commitments.\n\nCritics argue that aggressive environmental regulations harm economic growth and cost jobs. This perspective, while understandable, fails to account for the green economy's enormous job creation potential. The renewable energy sector already employs millions worldwide, and investment in sustainable infrastructure generates more jobs per dollar than fossil fuel industries. Moreover, the economic cost of inaction far exceeds the cost of prevention; climate-related damages could reduce global GDP by up to 18% by 2050 according to some estimates.\n\nIn conclusion, addressing climate change requires a multifaceted approach combining personal responsibility with transformative policy. The window for effective action is narrowing rapidly, but solutions exist. What remains is the collective will to implement them before irreversible damage becomes inevitable.",
    vocabulary: [
      { word: "mitigate", meaning: "减缓，减轻" },
      { word: "systemic", meaning: "系统的" },
      { word: "incentivize", meaning: "激励" },
      { word: "inevitable", meaning: "不可避免的" },
      { word: "carbon footprint", meaning: "碳足迹" },
      { word: "renewable", meaning: "可再生的" },
      { word: "emission", meaning: "排放（物）" },
      { word: "sustainable", meaning: "可持续的" }
    ],
    scoringCriteria: {
      grammar: "Demonstrates sophisticated sentence structures including inversion, passive voice, and subordinate clauses",
      vocabulary: "Uses precise academic and scientific terminology appropriately",
      coherence: "Argument flows logically with effective use of counterargument and rebuttal",
      taskCompletion: "Analyzes problem, proposes multi-level solutions, and addresses opposing views"
    }
  },

  {
    id: "write-017",
    title: "The Impact of Technology on Education",
    level: "B2",
    type: "analytical",
    category: "technology/education",
    prompt: "Write an analytical essay examining how digital technology has transformed education. Consider both positive developments and potential drawbacks. Evaluate whether technology ultimately enhances or undermines the learning process.",
    promptCn: "写一篇分析性文章，探讨数字技术如何改变了教育。考虑积极的发展和潜在的弊端。评估技术最终是促进还是削弱了学习过程。",
    wordCount: { min: 200, max: 350 },
    tips: [
      "Analyze multiple dimensions: accessibility, engagement, quality, equity",
      "Support arguments with specific examples and evidence",
      "Avoid taking an absolute position; acknowledge nuance",
      "Conclude with a balanced evaluation rather than a simplistic verdict"
    ],
    sampleAnswer: "The integration of digital technology into education over the past two decades has fundamentally altered how students learn, teachers instruct, and institutions operate. From interactive whiteboards to artificial intelligence tutoring systems, technology has permeated every aspect of the educational landscape. Yet the question of whether this transformation represents genuine progress or merely superficial modernization warrants careful examination.\n\nThe democratization of knowledge stands as perhaps technology's most significant contribution to education. Online platforms like Coursera, Khan Academy, and edX have made high-quality educational content accessible to learners worldwide, regardless of geographic location or socioeconomic status. Students in remote villages can now access lectures from professors at Harvard or MIT. Digital libraries provide instant access to millions of books and research papers that would otherwise require physical proximity to major academic institutions.\n\nFurthermore, technology enables personalized learning experiences that traditional classrooms struggle to provide. Adaptive learning algorithms can identify individual student weaknesses and tailor exercises accordingly. Multimedia presentations accommodate diverse learning styles, engaging visual, auditory, and kinesthetic learners simultaneously. During the COVID-19 pandemic, video conferencing tools allowed education to continue when physical schools closed, demonstrating technology's role as an essential educational infrastructure.\n\nNevertheless, legitimate concerns persist. The digital divide means that technology-enhanced education often exacerbates existing inequalities. Students without reliable internet access or modern devices fall further behind their privileged peers. Additionally, the constant presence of screens raises questions about attention spans, deep reading abilities, and the development of critical thinking skills that sustained concentration cultivates. Some educators worry that over-reliance on technology produces students who can navigate interfaces but cannot engage with complex texts or sustain intellectual inquiry independently.\n\nPerhaps most troubling is the reduction of human interaction in the learning process. Education is not merely information transfer; it is a relational endeavor where mentorship, discussion, and collaborative discovery shape intellectual and character development. No algorithm can replicate the inspiration of a passionate teacher or the dynamic of a spirited classroom debate.\n\nUltimately, technology is neither a panacea nor a plague for education. Its value depends entirely on implementation quality and pedagogical intention. When used thoughtfully as a tool that enhances rather than replaces human teaching, technology expands educational possibilities dramatically. When deployed carelessly as a substitute for skilled instruction, it risks producing superficial engagement masked as learning. The future of education lies not in choosing between technology and tradition, but in integrating both wisely to serve the fundamental purpose of education: developing thoughtful, capable, and curious human beings.",
    vocabulary: [
      { word: "democratization", meaning: "民主化，普及化" },
      { word: "socioeconomic", meaning: "社会经济的" },
      { word: "pedagogical", meaning: "教学法的" },
      { word: "panacea", meaning: "万灵药" },
      { word: "permeate", meaning: "渗透，弥漫" },
      { word: "exacerbate", meaning: "加剧，恶化" },
      { word: "superficial", meaning: "肤浅的，表面的" },
      { word: "attention span", meaning: "注意力持续时间" }
    ],
    scoringCriteria: {
      grammar: "Employs complex syntax including nominalization, participle clauses, and advanced cohesive devices",
      vocabulary: "Demonstrates sophisticated analytical and evaluative vocabulary",
      coherence: "Maintains nuanced position throughout with balanced treatment of competing viewpoints",
      taskCompletion: "Provides comprehensive analysis covering accessibility, personalization, equity, and human factors"
    }
  },

  {
    id: "write-018",
    title: "Cultural Diversity",
    level: "B2",
    type: "analytical",
    category: "culture/society",
    prompt: "Write an essay analyzing the importance of cultural diversity in modern society. Discuss how globalization affects cultural identity, the benefits of multiculturalism, and the challenges it presents. Offer your perspective on preserving cultural heritage in an interconnected world.",
    promptCn: "写一篇文章分析文化多样性在现代社会中的重要性。讨论全球化如何影响文化认同、多元文化的益处及其带来的挑战。对在相互关联的世界中保护文化遗产提出你的看法。",
    wordCount: { min: 200, max: 350 },
    tips: [
      "Define cultural diversity and its relevance to contemporary society",
      "Explore the tension between globalization and cultural preservation",
      "Discuss both enrichment and conflict aspects of multiculturalism",
      "Propose ways to celebrate diversity while respecting distinct identities"
    ],
    sampleAnswer: "Cultural diversity constitutes one of humanity's most precious assets, representing millennia of accumulated wisdom, artistic expression, and social innovation across countless communities. In an era of unprecedented global interconnection, understanding the dynamics of cultural diversity has become essential for navigating our shared future.\n\nThe benefits of cultural diversity manifest across numerous domains. Economically, diverse teams consistently outperform homogeneous groups, bringing varied perspectives that drive innovation and creative problem-solving. Cities with significant immigrant populations tend to exhibit greater entrepreneurial dynamism and cultural vibrancy. Intellectually, exposure to different ways of thinking challenges assumptions, broadens cognitive flexibility, and fosters the kind of adaptability that complex global problems demand.\n\nArtistically and culturally, diversity enriches human experience immeasurably. World cuisine, literature, music, and visual arts draw strength from cross-cultural exchange. Japanese anime influences American filmmaking; Latin rhythms shape global pop music; African storytelling traditions inform contemporary literature. This creative cross-pollination generates cultural forms that no single tradition could produce alone.\n\nHowever, cultural diversity also presents genuine challenges that deserve honest acknowledgment. Rapid demographic changes can generate social friction, particularly when communities feel their traditional identities threatened. Language loss represents a quiet crisis: linguists estimate that one language dies approximately every two weeks, each carrying irreplaceable knowledge systems and worldviews. Tensions between universal human rights and culturally specific practices require delicate navigation that respects both principles.\n\nGlobalization accelerates both cultural exchange and homogenization. While digital connectivity enables unprecedented appreciation of distant cultures, it also promotes a standardized consumer culture that can erode local traditions. Young people in remote villages often aspire to lifestyles depicted in global media rather than those of their ancestors, raising profound questions about cultural continuity and authenticity.\n\nPreserving cultural heritage in an interconnected world requires active effort rather than passive hope. Educational systems should incorporate multicultural curricula that teach appreciation without appropriation. Policies protecting indigenous languages and traditional knowledge deserve stronger implementation. Individuals can support local artists, learn about neighboring communities, and approach cultural differences with curiosity rather than judgment.\n\nIn conclusion, cultural diversity is not merely a fact to be observed but a resource to be cultivated. The societies that thrive in coming decades will be those that harness diversity's creative potential while managing its inherent tensions. Our differences, properly understood and respected, are not obstacles to unity but its very foundation.",
    vocabulary: [
      { word: "manifest", meaning: "表明，显现" },
      { word: "homogeneous", meaning: "同质的" },
      { word: "homogenization", meaning: "同质化" },
      { word: "appropriation", meaning: "挪用，占用" },
      { word: "vibrancy", meaning: "活力" },
      { word: "irreplaceable", meaning: "不可替代的" },
      { word: "indigenous", meaning: "本土的，原住的" },
      { word: "heritage", meaning: "遗产，传统" }
    ],
    scoringCriteria: {
      grammar: "Shows mastery of advanced grammatical structures including abstract noun phrases and complex subordination",
      vocabulary: "Uses precise sociological and anthropological terminology",
      coherence: "Essay demonstrates sophisticated organization with thematic progression",
      taskCompletion: "Comprehensively addresses definition, benefits, challenges, globalization effects, and preservation strategies"
    }
  },

  {
    id: "write-019",
    title: "Letter to the Editor",
    level: "B2",
    type: "formal letter",
    category: "society",
    prompt: "Write a formal letter to the editor of a newspaper responding to a recent article about a public issue of your choice (e.g., public transportation, urban development, youth employment). State your position clearly, support it with evidence, and suggest specific actions.",
    promptCn: "给一家报纸的编辑写一封正式信件，回应最近一篇关于你所选择的公共议题的文章（如公共交通、城市发展、青年就业）。清楚地陈述你的立场，用证据支持它，并提出具体行动建议。",
    wordCount: { min: 180, max: 280 },
    tips: [
      "Use formal letter format with proper salutation and closing",
      "Reference the original article you are responding to",
      "Present a clear thesis and structured argument",
      "Maintain objective, respectful tone even when disagreeing"
    ],
    sampleAnswer: "Dear Editor,\n\nI am writing in response to your article published on March 15th regarding the proposed cuts to the city's public transportation budget ('City Council Considers 20% Transit Reduction'). As a daily commuter and concerned citizen, I feel compelled to express my strong opposition to this measure and offer alternative perspectives that your article did not adequately represent.\n\nThe article presented the budget cuts as a necessary fiscal decision without sufficiently examining their broader implications. While I acknowledge the city's financial pressures, reducing public transit funding is fundamentally shortsighted. According to the Metropolitan Transportation Authority's own data, over 40% of city residents rely on public transportation as their primary means of commuting. For low-income workers, students, and elderly residents, these services are not optional conveniences but essential lifelines.\n\nFurthermore, the economic argument against transit investment ignores well-established research showing that every dollar invested in public transportation generates approximately four dollars in economic returns through increased business access, reduced traffic congestion, and lower infrastructure maintenance costs. Cities that have expanded rather than contracted their transit systems, such as Copenhagen and Singapore, have experienced measurable improvements in both economic productivity and quality of life indicators.\n\nRather than implementing across-the-board cuts, I propose that the City Council consider alternative revenue measures. A modest congestion pricing scheme for downtown areas, similar to models successfully implemented in London and Stockholm, could generate substantial funds while simultaneously reducing traffic and emissions. Additionally, reevaluating corporate tax incentives that currently cost the city millions in annual revenue deserves serious consideration.\n\nPublic transportation is not merely a budget line item; it is a statement about what kind of city we want to be. An accessible, efficient transit system reflects a commitment to equity, sustainability, and shared prosperity. I urge the Council to reconsider this proposal and explore solutions that serve all constituents rather than sacrificing essential services for short-term savings.\n\nThank you for providing a forum for public discourse on this important matter.\n\nYours sincerely,\n\nChen Wei\nConcerned Resident",
    vocabulary: [
      { word: "shortsighted", meaning: "目光短浅的" },
      { word: "constituent", meaning: "选民，成分" },
      { word: "discourse", meaning: "论述，话语" },
      { word: "congestion", meaning: "拥堵" },
      { word: "commuter", meaning: "通勤者" },
      { word: "fiscal", meaning: "财政的" },
      { word: "lifeline", meaning: "生命线，命脉" },
      { word: "implement", meaning: "实施，执行" }
    ],
    scoringCriteria: {
      grammar: "Demonstrates formal register with appropriate passive constructions and hedging language",
      vocabulary: "Employs formal, persuasive, and civic vocabulary precisely",
      coherence: "Letter follows conventional structure with clear argumentative progression",
      taskCompletion: "Responds to article context, states position with evidence, and offers constructive alternatives"
    }
  },

  {
    id: "write-020",
    title: "A Life-Changing Experience",
    level: "B2",
    type: "reflective",
    category: "personal",
    prompt: "Write a reflective personal narrative about an experience that significantly changed your perspective, values, or direction in life. Describe the experience in detail, reflect on its immediate impact, and explain how it continues to influence who you are today.",
    promptCn: "写一篇反思性的个人叙事，讲述一个显著改变了你的视角、价值观或人生方向的经历。详细描述这次经历，反思它的直接影响，并解释它如何持续影响今天的你。",
    wordCount: { min: 200, max: 350 },
    tips: [
      "Choose a genuinely meaningful experience with lasting significance",
      "Balance vivid narration of events with deep reflection on meaning",
      "Show personal growth rather than simply telling about it",
      "Connect the past experience to your present self and future aspirations"
    ],
    sampleAnswer: "Some moments in life arrive quietly, their significance apparent only in retrospect. For me, such a moment occurred during a volunteer trip to a rural mountain village three years ago, an experience that fundamentally reshaped my understanding of privilege, community, and purpose.\n\nI had signed up for the program somewhat casually, motivated more by the desire for an interesting summer activity than any deep commitment to service. Our team of fifteen university students was assigned to help renovate a primary school in a village six hours from the nearest city. I expected a week of light manual labor and feel-good photos for social media.\n\nThe reality confronted my assumptions immediately. The village, home to approximately two hundred residents, had no reliable electricity. Children walked over an hour each way to attend school in a building with broken windows and insufficient heating. Yet what struck me most was not the material poverty but the extraordinary warmth and dignity of the community. The village elder, a man in his seventies who had never traveled beyond the county boundary, welcomed us with a feast that must have represented months of careful preparation. The children, despite having almost no toys or electronic entertainment, displayed a joyfulness and curiosity that shamed my own habitual dissatisfaction.\n\nOne afternoon, while helping repair the school's roof, I spoke with a twelve-year-old girl named Mei. She told me about her dream of becoming a doctor so she could return to treat villagers who currently had no access to medical care. When I asked if this seemed difficult, she smiled and said that difficulty was just another kind of path. That sentence has stayed with me ever since.\n\nThe immediate impact of this experience was disorienting. Returning to my comfortable urban life, I found myself unable to resume my previous patterns of complaint and consumption. The air-conditioned apartment felt excessive; the endless scrolling through social feeds felt empty. More profoundly, I began questioning the trajectory I had been following unquestioningly, a path toward a prestigious but personally unexamined career chosen largely to satisfy external expectations.\n\nThree years later, that village experience continues to shape my decisions. I changed my major from finance to public policy, a shift that disappointed my parents initially but has brought me a sense of alignment I had never known. I continue volunteering, now with greater humility and less self-congratulation. Most importantly, I carry Mei's wisdom about difficulty as a form of path, a perspective that has helped me navigate my own challenges with greater resilience and purpose.\n\nThat week in the mountains did not transform me into a saint or a hero. I remain flawed, occasionally selfish, and far from fully living up to the ideals that experience revealed. But it gave me something invaluable: a clearer sense of what matters and a deeper commitment to building a life oriented toward meaning rather than mere success. Some gifts cannot be unwrapped only once.",
    vocabulary: [
      { word: "retrospect", meaning: "回顾" },
      { word: "privilege", meaning: "特权" },
      { word: "disorienting", meaning: "令人迷失方向的" },
      { word: "alignment", meaning: "一致，协调" },
      { word: "renovate", meaning: "翻新，修缮" },
      { word: "dignity", meaning: "尊严" },
      { word: "trajectory", meaning: "轨迹，发展路径" },
      { word: "humility", meaning: "谦逊" }
    ],
    scoringCriteria: {
      grammar: "Skillfully blends narrative past tense with reflective present and contemplative structures",
      vocabulary: "Employs introspective, evocative, and philosophical vocabulary with precision",
      coherence: "Seamlessly integrates storytelling with analysis and maintains reflective voice throughout",
      taskCompletion: "Vividly describes experience, analyzes its impact, and connects meaningfully to ongoing personal growth"
    }
  },

  // ============================================================
  // 扩充批次（write-021 ~ write-040）：A2x4 / B1x6 / B2x6 / C1x4
  // 新增题型覆盖：书信邮件 / 图表描述 / 记叙 / 应用文（通知、邀请函、求职信）
  // 规范：目标词汇 8-12 个带释义；范文词数落在声明区间内
  // ============================================================

  {
    id: "write-021",
    title: "An Email to Your Teacher",
    level: "A2",
    type: "email",
    category: "school",
    prompt: "You are ill and cannot go to school tomorrow. Write an email to your teacher. In your email: tell your teacher why you can't come, ask about tomorrow's homework, and say when you will return to school.",
    promptCn: "你生病了，明天不能去上学。给你的老师写一封电子邮件。邮件中要：说明你不能到校的原因，询问明天的作业，并说明你什么时候能返校。",
    wordCount: { min: 80, max: 120 },
    tips: [
      "Use a greeting like 'Dear Mr. Wang,' and end with 'Best wishes,' and your name",
      "State the reason first: say clearly that you are ill and cannot come",
      "Ask one polite question about homework with 'Could you please...?'",
      "Keep the tone polite and the sentences short and clear"
    ],
    sampleAnswer: "Dear Mr. Wang,\n\nI am sorry to tell you that I cannot come to school tomorrow. Last night I started to feel sick, and this morning I have a fever and a headache. My mother will take me to see a doctor this afternoon.\n\nCould you please tell me what homework we will have tomorrow? I will ask my classmate Li Ming to bring the handouts home for me. I hope I can come back to school in two days.\n\nThank you very much.\n\nBest wishes,\nLin Hua",
    vocabulary: [
      { word: "feel sick", meaning: "感觉不舒服" },
      { word: "fever", meaning: "发烧" },
      { word: "headache", meaning: "头痛" },
      { word: "handout", meaning: "讲义" },
      { word: "classmate", meaning: "同学" },
      { word: "return", meaning: "返回" },
      { word: "polite", meaning: "有礼貌的" },
      { word: "Could you please", meaning: "请您……好吗（礼貌请求）" }
    ],
    scoringCriteria: {
      grammar: "Uses simple past and present tenses correctly; polite question forms",
      vocabulary: "Uses illness-related words (fever, headache) accurately",
      coherence: "Follows email format: greeting, reason, request, closing",
      taskCompletion: "Covers reason, homework question, and expected return date"
    }
  },

  {
    id: "write-022",
    title: "A Trip to Remember",
    level: "A2",
    type: "narrative",
    category: "travel",
    prompt: "Write about a trip you took that you still remember well. Where did you go? What did you see and do? Why do you remember it?",
    promptCn: "写一次你至今记忆深刻的旅行。你去了哪里？看到了什么、做了什么？为什么难忘？",
    wordCount: { min: 100, max: 150 },
    tips: [
      "Use past tense verbs throughout (went, visited, caught, laughed)",
      "Describe the place with your senses: what you saw, heard and ate",
      "Choose one or two special moments instead of listing everything",
      "End with a sentence saying why the trip is unforgettable"
    ],
    sampleAnswer: "Last summer, my family and I visited my grandparents in the countryside. It was very different from our life in the city.\n\nEvery morning, I got up early and helped my grandmother feed the chickens. The rooster was very loud! In the afternoon, my grandfather took me fishing by the river. We sat quietly for a long time, but we only caught two small fish. We laughed a lot.\n\nOne evening, we had a barbecue in the yard. The sky was full of stars — I had never seen so many stars before. The trip was short, but I will never forget those happy days in the countryside.",
    vocabulary: [
      { word: "countryside", meaning: "乡村" },
      { word: "feed the chickens", meaning: "喂鸡" },
      { word: "rooster", meaning: "公鸡" },
      { word: "fishing", meaning: "钓鱼" },
      { word: "barbecue", meaning: "烧烤" },
      { word: "yard", meaning: "院子" },
      { word: "unforgettable", meaning: "难忘的" },
      { word: "in the end", meaning: "最后" }
    ],
    scoringCriteria: {
      grammar: "Uses past tense consistently for narration",
      vocabulary: "Uses country-life and activity words naturally",
      coherence: "Events are told in time order (morning, afternoon, evening)",
      taskCompletion: "Describes place, activities, and the reason it is memorable"
    }
  },

  {
    id: "write-023",
    title: "My Hometown",
    level: "A2",
    type: "descriptive",
    category: "places",
    prompt: "Describe your hometown. Where is it? What interesting places or special food does it have? What are the people like? Why do you love it?",
    promptCn: "描述你的家乡。它在哪里？有什么好玩的地方或特别的美食？那里的人怎么样？你为什么爱它？",
    wordCount: { min: 100, max: 150 },
    tips: [
      "Start with the location and size of your hometown",
      "Use 'There is / There are' to introduce places and things",
      "Include one special food and explain why you like it",
      "Finish with your feelings using 'because'"
    ],
    sampleAnswer: "My hometown is a small town in the south of China. It is not big, but it is very beautiful and peaceful.\n\nThere is a long river behind my house. In summer, children swim in the river and play on the banks. In the center of the town, there is an old market street. People sell fresh vegetables, fruit and delicious snacks there. My favorite food is the rice noodles — they are hot and tasty.\n\nThe people in my town are friendly. When you walk on the street, everyone says hello to you. I love my hometown because it is quiet, green and full of warm memories.",
    vocabulary: [
      { word: "hometown", meaning: "家乡" },
      { word: "peaceful", meaning: "宁静的" },
      { word: "bank", meaning: "河岸" },
      { word: "market", meaning: "市场" },
      { word: "snack", meaning: "小吃" },
      { word: "rice noodles", meaning: "米粉" },
      { word: "tasty", meaning: "好吃的" },
      { word: "memory", meaning: "回忆" }
    ],
    scoringCriteria: {
      grammar: "Uses 'there is/are' and simple present correctly",
      vocabulary: "Uses place, food and people-describing words",
      coherence: "Moves from location to places, food, people, then feelings",
      taskCompletion: "Covers location, attractions, food, people, and reasons for love"
    }
  },

  {
    id: "write-024",
    title: "A Lost and Found Notice",
    level: "A2",
    type: "notice",
    category: "school",
    prompt: "You lost something important at school yesterday. Write a 'lost' notice. Say what you lost, where and when you lost it, what it looks like and what is inside, and how people can contact you.",
    promptCn: "你昨天在学校丢了一件重要的东西。写一则寻物启事。要写清丢了什么、在何时何地丢的、物品的样子和里面的东西，以及别人如何联系你。",
    wordCount: { min: 60, max: 100 },
    tips: [
      "Start with a big title: LOST",
      "Describe the item: its color, shape and the things inside",
      "Say where and when you lost it as exactly as you can",
      "Give clear contact information and say 'Thank you' at the end"
    ],
    sampleAnswer: "LOST\n\nYesterday afternoon, I lost my blue pencil case on the playground, probably near the basketball court. There are two pens, a ruler and a photo of my family in it. The photo is very important to me.\n\nIf you find it, please bring it to Class 2, Grade 7, or call me at 138-0000-0000. Thank you very much!\n\nLin Hai",
    vocabulary: [
      { word: "notice", meaning: "启事，通知" },
      { word: "pencil case", meaning: "铅笔盒" },
      { word: "playground", meaning: "操场" },
      { word: "basketball court", meaning: "篮球场" },
      { word: "ruler", meaning: "尺子" },
      { word: "contact", meaning: "联系" },
      { word: "probably", meaning: "可能，大概" },
      { word: "if you find it", meaning: "如果你找到了它" }
    ],
    scoringCriteria: {
      grammar: "Uses past tense for the loss and present tense for the description",
      vocabulary: "Uses object-describing and location words precisely",
      coherence: "Notice format: title, item, time/place, contact",
      taskCompletion: "Includes item, place, time, contents, and contact details"
    }
  },

  {
    id: "write-025",
    title: "After-Class Activities (Bar Chart)",
    level: "B1",
    type: "chart description",
    category: "education",
    prompt: "The bar chart shows how the students in Class 3 spend their time after class: Playing mobile games 35%, Doing sports 25%, Reading books 15%, Other hobbies 15%, Watching TV 10%. Write a report describing the chart, comparing the percentages, and giving your opinion on the findings.",
    promptCn: "柱状图展示了三班学生课后的时间安排：玩手机游戏 35%、做运动 25%、读书 15%、其他爱好 15%、看电视 10%。写一篇图表报告：描述图表数据、比较各占比，并就这一结果谈谈你的看法。",
    wordCount: { min: 120, max: 180 },
    tips: [
      "Open with one sentence saying what the chart shows",
      "Describe the biggest and smallest percentages first, then the rest",
      "Use chart language: account for, take up, the largest share, come second",
      "End with a short paragraph giving your opinion and a suggestion"
    ],
    sampleAnswer: "The bar chart shows how the students in Class 3 spend their time after class. Overall, mobile games take the largest share of students' free time, while watching TV is the least popular activity.\n\nAccording to the chart, 35% of the students play mobile games after class, which is the biggest percentage. Doing sports comes second, accounting for 25%. Reading books and other hobbies, such as drawing and music, each take up 15%. Only 10% of the students watch TV in their free time, the smallest group on the chart.\n\nIn my opinion, the chart sends us a clear message: too many students depend on mobile phones for fun. We should spend more time on sports and reading, because they are better for both our health and our study.",
    vocabulary: [
      { word: "bar chart", meaning: "柱状图" },
      { word: "percentage", meaning: "百分比" },
      { word: "account for", meaning: "占（比例）" },
      { word: "take up", meaning: "占据（时间/比例）" },
      { word: "the largest share", meaning: "最大份额" },
      { word: "come second", meaning: "位居第二" },
      { word: "overall", meaning: "总体来看" },
      { word: "finding", meaning: "调查结果" }
    ],
    scoringCriteria: {
      grammar: "Uses percentages and comparatives accurately in chart language",
      vocabulary: "Employs standard data-description phrases (account for, take up)",
      coherence: "Report structure: overview, details, personal comment",
      taskCompletion: "Covers all five categories with comparison and an opinion"
    }
  },

  {
    id: "write-026",
    title: "Should Students Have Less Homework?",
    level: "B1",
    type: "argumentative",
    category: "education",
    prompt: "Some people think students have too much homework and schools should reduce it, while others believe homework is necessary for learning. Write an essay giving your opinion with at least two reasons and one counterargument.",
    promptCn: "有人认为学生作业太多，学校应该减少；也有人认为作业对学习是必要的。写一篇文章表达你的观点，至少给出两条理由，并回应一个反方观点。",
    wordCount: { min: 150, max: 200 },
    tips: [
      "State your position clearly in the introduction",
      "Support each reason with a concrete example from school life",
      "Use linkers: To begin with, In addition, However, In conclusion",
      "Address one counterargument before you conclude — this makes your essay stronger"
    ],
    sampleAnswer: "These days, many students complain that they have too much homework. Some people believe homework should be reduced, while others think it is necessary. In my opinion, students should have less homework, but it should not disappear completely.\n\nTo begin with, too much homework harms students' health. Many of my classmates go to bed after eleven o'clock because of homework, so they often feel sleepy in class the next day. In addition, homework is not always useful. Copying new words twenty times does not help us remember them better; it only wastes our time.\n\nHowever, we cannot say all homework is bad. A small amount of well-designed homework still helps us review what we have learned in class and develop good study habits.\n\nIn conclusion, schools should cut down the quantity of homework and improve its quality. In this way, homework can truly help us learn instead of making us tired.",
    vocabulary: [
      { word: "complain", meaning: "抱怨" },
      { word: "reduce", meaning: "减少" },
      { word: "harm", meaning: "伤害" },
      { word: "sleepy", meaning: "困倦的" },
      { word: "quantity", meaning: "数量" },
      { word: "quality", meaning: "质量" },
      { word: "well-designed", meaning: "设计合理的" },
      { word: "counterargument", meaning: "反方观点" }
    ],
    scoringCriteria: {
      grammar: "Uses linkers and complex sentences (because, instead of) correctly",
      vocabulary: "Uses argumentation vocabulary (reduce, quantity, quality)",
      coherence: "Clear structure: opinion, two reasons, counterargument, conclusion",
      taskCompletion: "Presents position, two supported reasons, and addresses the other side"
    }
  },

  {
    id: "write-027",
    title: "An Email to a Hotel",
    level: "B1",
    type: "email",
    category: "travel",
    prompt: "Your family is planning a holiday in Qingdao. Write an email to a hotel to ask about: a family room for four people, whether breakfast is included, and the distance to the beach. Ask for a reply before Friday.",
    promptCn: "你们全家计划去青岛度假。给一家酒店写邮件咨询：四人的家庭房、是否含早餐、离海滩多远。并请在周五前回复。",
    wordCount: { min: 120, max: 170 },
    tips: [
      "Use 'Dear Sir or Madam' when you don't know the name",
      "Say the purpose of your email in the first sentence",
      "Organize your questions with First, Second, Finally",
      "End politely with 'I look forward to hearing from you' and 'Yours faithfully'"
    ],
    sampleAnswer: "Dear Sir or Madam,\n\nI am writing to ask about the rooms in your hotel, because my family is planning to visit Qingdao from July 15th to July 18th.\n\nFirst, could you tell me if you have a family room for four people? We would prefer a room with a sea view. Second, is breakfast included in the price? My parents do not eat much in the morning, so we may not need it. Finally, how far is your hotel from the beach? My little sister loves swimming.\n\nI would be grateful if you could reply before this Friday so that we can make the final decision.\n\nThank you for your time. I look forward to hearing from you.\n\nYours faithfully,\nZhang Wei",
    vocabulary: [
      { word: "family room", meaning: "家庭房" },
      { word: "be included", meaning: "被包含" },
      { word: "sea view", meaning: "海景" },
      { word: "grateful", meaning: "感激的" },
      { word: "make a decision", meaning: "做决定" },
      { word: "Yours faithfully", meaning: "敬上（不知姓名时的信件结尾）" },
      { word: "enquiry", meaning: "询问，咨询" },
      { word: "prefer", meaning: "更喜欢，偏好" }
    ],
    scoringCriteria: {
      grammar: "Uses polite question forms (Could you tell me if...) and conditionals",
      vocabulary: "Uses hotel-booking terms naturally",
      coherence: "Purpose first, then ordered questions, then polite closing",
      taskCompletion: "Asks all three required questions and sets a reply deadline"
    }
  },

  {
    id: "write-028",
    title: "The Day I Learned to Never Give Up",
    level: "B1",
    type: "narrative",
    category: "personal",
    prompt: "Write a true story about a time when you failed at first, kept trying, and finally succeeded. Describe the failure, what made you keep going, and the lesson you learned.",
    promptCn: "写一个真实的故事：你一开始失败了，但坚持努力，最终成功。描述那次失败、是什么让你坚持下去，以及你学到的道理。",
    wordCount: { min: 140, max: 200 },
    tips: [
      "Set the scene quickly: when, where, and what you failed at",
      "Include a turning point — a person or a sentence that changed you",
      "Show the process of improvement step by step, not just the result",
      "End by stating the lesson clearly in one strong sentence"
    ],
    sampleAnswer: "I used to think I was bad at running. In my first PE test last year, I failed the 800-meter race, and some classmates laughed at me. I felt so embarrassed that I decided never to run again.\n\nHowever, my PE teacher, Ms. Chen, stopped me one afternoon. 'Your problem is not your legs,' she said. 'It's your mind. If you practise a little every day, you will surprise yourself.' Her words lit a small fire in my heart.\n\nFrom that day on, I ran around the school track every morning. At first, I could hardly finish two laps. But week by week, my body became stronger and my breathing became easier.\n\nSix months later, I took the test again. When I crossed the finish line, I had tears in my eyes — I not only passed, but also finished in the top ten. That day I learned a lesson that no book could teach me: success belongs to those who keep going, one small step at a time.",
    vocabulary: [
      { word: "embarrassed", meaning: "尴尬的，难为情的" },
      { word: "turning point", meaning: "转折点" },
      { word: "track", meaning: "跑道" },
      { word: "lap", meaning: "一圈" },
      { word: "breathing", meaning: "呼吸" },
      { word: "finish line", meaning: "终点线" },
      { word: "belong to", meaning: "属于" },
      { word: "keep going", meaning: "坚持下去" }
    ],
    scoringCriteria: {
      grammar: "Uses narrative tenses with some direct speech correctly",
      vocabulary: "Uses emotion and progress words (embarrassed, stronger, easier)",
      coherence: "Story arc: failure, turning point, effort, success, lesson",
      taskCompletion: "Covers the failure, the motivation to continue, and the lesson learned"
    }
  },

  {
    id: "write-029",
    title: "Online Learning vs Classroom Learning",
    level: "B1",
    type: "opinion",
    category: "technology",
    prompt: "Some people say online learning is as effective as classroom learning. Do you agree? Write an essay discussing the strengths and weaknesses of both, and give your own view on how we should use them.",
    promptCn: "有人说在线学习和课堂学习一样有效。你同意吗？写一篇文章讨论两者各自的优缺点，并谈谈你认为我们应该如何使用它们。",
    wordCount: { min: 150, max: 200 },
    tips: [
      "Give one paragraph to the strengths of online learning",
      "Give one paragraph to what the classroom offers that a screen cannot",
      "Use 'On the one hand / On the other hand' or 'Admittedly / However'",
      "Your conclusion should offer a practical combination, not just 'both are good'"
    ],
    sampleAnswer: "After the pandemic, online courses have become part of our daily life. Some people say online learning is as effective as classroom learning, but I believe they serve different purposes, and neither can fully replace the other.\n\nOnline learning has clear advantages. Students can watch the videos again when they don't understand, and people in small towns can enjoy lessons from top teachers. It also saves a lot of time on the road.\n\nHowever, classroom learning offers things that a screen cannot give. In a real classroom, teachers notice our faces and adjust their lessons; we can discuss with classmates face to face. More importantly, it is easier to concentrate, because the classroom is a place only for study, while at home, phones and beds are always waiting for us.\n\nIn my view, the best way is to combine the two: use online courses to review and widen our knowledge, and use the classroom to discuss, ask questions and grow together with others.",
    vocabulary: [
      { word: "effective", meaning: "有效的" },
      { word: "advantage", meaning: "优势" },
      { word: "concentrate", meaning: "集中注意力" },
      { word: "adjust", meaning: "调整" },
      { word: "replace", meaning: "取代" },
      { word: "face to face", meaning: "面对面" },
      { word: "serve a purpose", meaning: "发挥作用" },
      { word: "combine", meaning: "结合" }
    ],
    scoringCriteria: {
      grammar: "Uses comparison structures and linking words accurately",
      vocabulary: "Uses discussion vocabulary (advantages, replace, combine)",
      coherence: "Balanced two-side structure leading to a practical conclusion",
      taskCompletion: "Discusses both sides and gives a clear personal position"
    }
  },

  {
    id: "write-030",
    title: "An Invitation Letter to a Foreign Friend",
    level: "B1",
    type: "letter",
    category: "culture",
    prompt: "Write a letter inviting your foreign friend to celebrate a traditional Chinese festival with your family. Explain when the festival is, what your family will do, and one special thing your friend will experience.",
    promptCn: "写一封信，邀请你的外国朋友来家里和你家人一起过一次中国传统节日。说明节日时间、你们家会做什么，以及朋友会体验到的一件特别的事。",
    wordCount: { min: 120, max: 180 },
    tips: [
      "Open with a friendly greeting and a sentence of recent news",
      "Explain the meaning of the festival in simple words, not just its name",
      "Describe one or two activities in detail instead of listing many",
      "Ask for a reply so you can make travel arrangements"
    ],
    sampleAnswer: "Dear Anna,\n\nHow is everything going in London? I'm writing to invite you to celebrate the Mid-Autumn Festival with my family this year. It falls on September 17th, and we would love you to join us.\n\nThe Mid-Autumn Festival is a traditional Chinese festival for family reunions. In the evening, we will sit in our yard, eat mooncakes and enjoy the full moon together. My grandmother will tell us the old story of Chang'e, and my mother is planning to teach you how to make mooncakes yourself. I'm sure you will love it, because the sweet taste is truly special.\n\nYou don't need to bring anything except your appetite! Please tell me as soon as possible whether you can come, so we can pick you up at the station.\n\nBest wishes,\nLiu Yang",
    vocabulary: [
      { word: "invite", meaning: "邀请" },
      { word: "reunion", meaning: "团聚" },
      { word: "mooncake", meaning: "月饼" },
      { word: "full moon", meaning: "满月，圆月" },
      { word: "traditional", meaning: "传统的" },
      { word: "appetite", meaning: "食欲，胃口" },
      { word: "pick up", meaning: "接（人）" },
      { word: "as soon as possible", meaning: "尽快" }
    ],
    scoringCriteria: {
      grammar: "Uses future forms (will, be planning to) and polite invitation language",
      vocabulary: "Uses festival and culture vocabulary naturally",
      coherence: "Letter structure: news, invitation, details, request for reply",
      taskCompletion: "States the date, family plans, and a special experience"
    }
  },

  {
    id: "write-031",
    title: "Reading Habits: Two Lines (Graph)",
    level: "B2",
    type: "chart description",
    category: "education",
    prompt: "The line graph shows the average weekly reading time of middle school students from 2019 to 2024: reading paper books fell from 5.5 hours to 2 hours, while reading e-books rose from 1 hour to 4.5 hours, overtaking paper books around 2022. Write a report describing the trends, comparing the two lines, and commenting on what the changes mean.",
    promptCn: "折线图展示了 2019 至 2024 年中学生每周平均阅读时长的变化：纸质书阅读从 5.5 小时降至 2 小时，电子书阅读从 1 小时升至 4.5 小时，约在 2022 年反超纸质书。写一篇报告：描述两条趋势线并进行比较，再评述这些变化意味着什么。",
    wordCount: { min: 150, max: 200 },
    tips: [
      "Start with an overview: the two lines moved in opposite directions",
      "Give the starting figures first, then describe the trends with verbs like fall, climb, overtake",
      "Use comparison language: nearly five times, narrow the gap, overtake",
      "End with one paragraph of interpretation — what does this mean for reading habits?"
    ],
    sampleAnswer: "The line graph compares the average time that middle school students spent on paper books and e-books each week between 2019 and 2024.\n\nOverall, the two lines moved in opposite directions. Reading time on paper kept falling, while time spent on e-books rose sharply, and the gap between them narrowed year by year.\n\nIn 2019, students read paper books for 5.5 hours a week on average, nearly five times the figure for e-books (1 hour). However, paper reading then decreased steadily, dropping to about 2 hours by 2024. Meanwhile, e-book reading climbed quickly, especially after 2021, and finally reached 4.5 hours in 2024, overtaking paper books in about 2022.\n\nThe graph clearly reflects the influence of smartphones and e-readers on young people's reading habits. In my view, the format of books matters less than the habit itself: what students really need is to spend more total time on serious reading, whatever the screen may be.",
    vocabulary: [
      { word: "line graph", meaning: "折线图" },
      { word: "trend", meaning: "趋势" },
      { word: "on average", meaning: "平均" },
      { word: "steadily", meaning: "稳定地，持续地" },
      { word: "overtake", meaning: "超过，反超" },
      { word: "narrow the gap", meaning: "缩小差距" },
      { word: "reflect", meaning: "反映" },
      { word: "interpretation", meaning: "解读，阐释" }
    ],
    scoringCriteria: {
      grammar: "Uses trend verbs (fall, climb, overtake) with accurate time expressions",
      vocabulary: "Employs data-description vocabulary (figure, on average, steadily)",
      coherence: "Overview, detailed trends, then interpretation",
      taskCompletion: "Describes both trends, the crossover point, and gives a comment"
    }
  },

  {
    id: "write-032",
    title: "Should Single-Use Plastic Bags Be Banned?",
    level: "B2",
    type: "argumentative",
    category: "environment",
    prompt: "Some cities have completely banned single-use plastic bags, while others only charge for them. Write a persuasive essay: analyze the problem with plastic bags, argue for or against a full ban, and respond to at least one counterargument.",
    promptCn: "一些城市已全面禁用一次性塑料袋，另一些城市只是对其收费。写一篇有说服力的文章：分析塑料袋带来的问题，论证是否应当全面禁止，并回应至少一个反方观点。",
    wordCount: { min: 180, max: 250 },
    tips: [
      "Open with the scale of the problem, then state your position clearly",
      "Weigh 'convenience' against long-term environmental cost with concrete facts",
      "Concede the counterargument (cost to poor families) before answering it with measures",
      "End with a sentence that reframes the question, not a flat summary"
    ],
    sampleAnswer: "Plastic pollution has become one of the most visible environmental problems of our time, and single-use plastic bags are a major source of it. In my opinion, a complete ban on such bags is not only reasonable but also necessary, though it must be introduced carefully.\n\nSupporters of plastic bags usually point to convenience. A plastic bag costs almost nothing, carries heavy things and takes seconds to use. Yet this convenience hides an enormous cost. A plastic bag is used for an average of twelve minutes but remains in the environment for hundreds of years. It blocks rivers, poisons sea animals and finally returns to our own bodies as microplastics in food and water.\n\nSome argue that a ban will hurt poor families and small shops. This concern deserves attention, which is exactly why a sudden ban is not enough. The government should offer cheap cloth bags in supermarkets, support businesses that develop biodegradable materials, and give people time to change their habits. Experience from cities that charge for plastic bags shows that usage can fall by more than half within a year without harming anyone.\n\nIn conclusion, the real question is not whether we can afford to ban single-use plastic bags, but whether we can afford not to. With proper supporting measures, the ban will protect the environment at a price far smaller than the cost of doing nothing.",
    vocabulary: [
      { word: "single-use", meaning: "一次性的" },
      { word: "ban", meaning: "禁止，禁令" },
      { word: "microplastic", meaning: "微塑料" },
      { word: "biodegradable", meaning: "可生物降解的" },
      { word: "counterargument", meaning: "反方观点" },
      { word: "concede", meaning: "承认（对方观点有理）" },
      { word: "usage", meaning: "使用（量）" },
      { word: "afford", meaning: "承担得起" }
    ],
    scoringCriteria: {
      grammar: "Uses concession clauses (though, which is exactly why) and passive voice",
      vocabulary: "Uses environmental and argumentation vocabulary precisely",
      coherence: "Problem, position, concession, counter-measures, reframed conclusion",
      taskCompletion: "Analyzes the problem, argues for a ban, and answers a counterargument"
    }
  },

  {
    id: "write-033",
    title: "A Job Application Letter",
    level: "B2",
    type: "formal letter",
    category: "career",
    prompt: "You saw an advertisement for a part-time English tutor at a training center. Write a formal application letter: state which job you are applying for, present your qualifications and relevant experience with one specific example, and request an interview.",
    promptCn: "你在广告上看到一家培训中心招聘兼职英语家教。写一封正式的求职信：说明应聘的岗位，用一件具体事例展示你的资历和相关经验，并请求面试机会。",
    wordCount: { min: 180, max: 250 },
    tips: [
      "Open with the exact position and where you saw the advertisement",
      "Structure the body as: academic background, then practical experience",
      "Give ONE concrete result or example — numbers make experience believable",
      "Close formally: mention the enclosed résumé and request an interview"
    ],
    sampleAnswer: "Dear Ms. Gao,\n\nI am writing to apply for the position of part-time English tutor at Bright Future Education, which was advertised on your company's website on May 20th. I believe that my academic background and practical experience make me a suitable candidate for this role.\n\nI am now a third-year English major at Ocean University, with a GPA of 3.7 out of 4.0. My coursework in second-language acquisition and children's psychology has given me a solid theoretical foundation for teaching. More importantly, I have one year of hands-on experience: since last September, I have volunteered as an English tutor for children of migrant workers every weekend, designing games and short plays that make grammar fun. Two of my students moved up from the bottom of their class to the top ten within a single term.\n\nEnclosed is my résumé, which provides further details of my qualifications. I would be grateful for the opportunity to discuss my application in person at your convenience. I am available for an interview any weekday afternoon.\n\nThank you for considering my application. I look forward to hearing from you.\n\nYours sincerely,\nWang Fang",
    vocabulary: [
      { word: "apply for", meaning: "申请" },
      { word: "candidate", meaning: "候选人" },
      { word: "qualification", meaning: "资历，资格" },
      { word: "hands-on experience", meaning: "实践经验" },
      { word: "volunteer", meaning: "自愿做；志愿者" },
      { word: "enclosed", meaning: "随信附上的" },
      { word: "at your convenience", meaning: "在您方便的时候" },
      { word: "available", meaning: "有空的" }
    ],
    scoringCriteria: {
      grammar: "Uses formal register, present perfect for ongoing experience",
      vocabulary: "Uses application-letter formulas (enclosed, candidate, at your convenience)",
      coherence: "Position, background, evidence, interview request",
      taskCompletion: "Names the job, proves suitability with one example, requests an interview"
    }
  },

  {
    id: "write-034",
    title: "A Mistake That Taught Me Honesty",
    level: "B2",
    type: "narrative",
    category: "personal",
    prompt: "Write a narrative about a mistake you made and what it taught you. Describe what happened, how you felt at the time, what you did to make it right, and how it changed you.",
    promptCn: "写一篇记叙文：你犯过的一个错误以及它教会你的东西。描述事情经过、你当时的感受、你如何弥补，以及它如何改变了你。",
    wordCount: { min: 180, max: 250 },
    tips: [
      "Choose a mistake with real consequences — small stakes make weak stories",
      "Describe your inner conflict in detail; feelings carry a narrative",
      "Use a vivid image or metaphor once (e.g. 'a thief wearing a medal')",
      "Let the lesson grow out of the story naturally, in the final paragraph"
    ],
    sampleAnswer: "Two years ago, I did something that I am still ashamed of today, and it taught me more about honesty than any lecture ever could.\n\nIt happened during the final math exam. I had not studied hard enough, and when the boy in front of me moved his paper slightly, I could see an answer. My heart beat fast. After a short, silent battle, I copied it. I got a high score, and my teacher praised me in front of the whole class. Instead of feeling proud, however, I felt like a thief wearing a medal.\n\nThe praise kept hurting me. Every time my parents mentioned the score at dinner, I looked down at my rice bowl. A week later, I walked into the teachers' office and told my math teacher the truth. To my surprise, she was not angry. She said that losing a few points was nothing, but losing myself would be everything. She allowed me to retake the test alone. This time I got 82 — fifteen points lower, yet I walked out of that room feeling ten kilos lighter.\n\nLooking back, that mistake was expensive but valuable. A false success, I learned, takes away your confidence, while an honest failure leaves your head high. Since then, whenever I am tempted to take a shortcut, I remember the weight of that medal — and choose the harder, cleaner road.",
    vocabulary: [
      { word: "ashamed", meaning: "羞愧的" },
      { word: "silent battle", meaning: "无声的挣扎" },
      { word: "praise", meaning: "表扬" },
      { word: "retake", meaning: "重考" },
      { word: "tempted", meaning: "受诱惑的" },
      { word: "shortcut", meaning: "捷径" },
      { word: "look back", meaning: "回顾" },
      { word: "consequence", meaning: "后果" }
    ],
    scoringCriteria: {
      grammar: "Uses past perfect for background and varied narrative tenses",
      vocabulary: "Uses feeling-centered vocabulary (ashamed, tempted, lighter)",
      coherence: "Clear arc: event, conflict, confession, reflection",
      taskCompletion: "Tells the mistake, the feelings, the repair, and the lasting change"
    }
  },

  {
    id: "write-035",
    title: "Volunteers Wanted (Notice)",
    level: "B2",
    type: "notice",
    category: "school",
    prompt: "The Student Union will hold an International Culture Festival and needs volunteers. Write a notice that includes: the event (what, when, where), the duties of volunteers, the requirements, and how to apply. End with the organizer's name.",
    promptCn: "学生会将举办国际文化节，需要招募志愿者。写一则通知，内容包括：活动（做什么、何时、何地）、志愿者职责、报名要求以及报名方式。落款为组织方名称。",
    wordCount: { min: 100, max: 150 },
    tips: [
      "Use a clear title in capitals: VOLUNTEERS WANTED",
      "Give the event's name, date, time and place in the first paragraph",
      "List duties and requirements in short, parallel sentences",
      "State the deadline and contact method before signing 'The Student Union'"
    ],
    sampleAnswer: "VOLUNTEERS WANTED\n\nThe Student Union is looking for 20 volunteers for the International Culture Festival, which will be held in the school hall on Saturday, June 14th, from 9:00 a.m. to 4:00 p.m.\n\nVolunteers will help welcome foreign guests, guide visitors around the campus, and translate short conversations at the exhibition booths. Applicants should be polite, patient and able to communicate in simple English. Previous experience is not required, as training will be provided on June 12th.\n\nThis is a great chance to practice your English and make friends from other countries. A volunteer certificate will be awarded to everyone who completes the work.\n\nIf you are interested, please sign up at the Student Union office or email union@school.edu.cn before June 8th.\n\nThe Student Union",
    vocabulary: [
      { word: "volunteer", meaning: "志愿者" },
      { word: "be held", meaning: "举办，举行" },
      { word: "booth", meaning: "展位，摊位" },
      { word: "applicant", meaning: "申请人" },
      { word: "certificate", meaning: "证书" },
      { word: "sign up", meaning: "报名" },
      { word: "deadline", meaning: "截止日期" },
      { word: "requirement", meaning: "要求" }
    ],
    scoringCriteria: {
      grammar: "Uses passive voice (will be held, be provided) and future forms",
      vocabulary: "Uses notice-writing terms (applicants, sign up, certificate)",
      coherence: "Notice structure: title, event, duties, requirements, application",
      taskCompletion: "Covers event details, duties, requirements, and how to apply"
    }
  },

  {
    id: "write-036",
    title: "Money or Passion: How to Choose a Career?",
    level: "B2",
    type: "opinion",
    category: "society",
    prompt: "When choosing a career, should young people follow a well-paid job or follow their passion? Write an essay presenting both sides fairly, using at least one example, and clearly stating your own position.",
    promptCn: "择业时，年轻人应该选高薪的工作，还是追随内心的热爱？写一篇文章：公允地呈现双方观点，至少使用一个事例，并明确表达你自己的立场。",
    wordCount: { min: 180, max: 250 },
    tips: [
      "Give the money side its strongest form before you answer it",
      "Support the passion side with psychology or a real-life example",
      "Avoid extreme positions: a qualified stance (passion, plus skill) is more persuasive",
      "End with a memorable formulation, e.g. 'Passion without competence becomes a hobby'"
    ],
    sampleAnswer: "When young people choose a career, they often face a classic dilemma: follow the money or follow the heart. Some insist that a well-paid job is the foundation of a good life, while others believe passion is the only fuel that can carry us through a forty-year career. I side with the second group, but with one condition.\n\nIt is true that money matters. Housing, medical care and supporting parents are real pressures, and no passion can pay a hospital bill. A career with no income also wins little respect in a competitive society. Ignoring these facts would be naive.\n\nHowever, money alone rarely keeps people motivated for long. Psychologists have found that after our basic needs are met, extra income adds little to daily happiness, while a sense of purpose keeps growing. A friend of mine gave up a banking job to teach music in a small town. She earns less than half of her old salary, yet she says she now wakes up looking forward to Monday — something the bank never gave her.\n\nTherefore, my answer is a both-and: choose a field you genuinely care about, but learn enough skills to make it pay. Passion without competence becomes a hobby; competence without passion becomes a cage. The luckiest people are those whose passion and paycheck point in the same direction — and that direction is found by searching, not by waiting.",
    vocabulary: [
      { word: "dilemma", meaning: "两难困境" },
      { word: "well-paid", meaning: "高薪的" },
      { word: "motivated", meaning: "有动力的" },
      { word: "sense of purpose", meaning: "目标感" },
      { word: "competence", meaning: "能力，胜任力" },
      { word: "naive", meaning: "天真的" },
      { word: "paycheck", meaning: "工资，薪水" },
      { word: "both-and", meaning: "两者兼顾的（立场）" }
    ],
    scoringCriteria: {
      grammar: "Uses concession structures and parallel sentences effectively",
      vocabulary: "Uses abstract career vocabulary (dilemma, competence, purpose)",
      coherence: "Both sides presented fairly, then a synthesized position",
      taskCompletion: "Presents both views, one example, and a clear personal stance"
    }
  },

  {
    id: "write-037",
    title: "Should AI Writing Tools Be Allowed in Schools?",
    level: "C1",
    type: "argumentative",
    category: "technology/education",
    prompt: "Schools are divided over AI writing tools: some treat AI-assisted essays as cheating, others embrace the technology. Write an argumentative essay taking a clear position, addressing the strongest objection to your view, and proposing concrete policy.",
    promptCn: "学校对 AI 写作工具看法不一：有人把 AI 参与的作文视为作弊，也有人拥抱这项技术。写一篇议论文：立场鲜明，回应对你观点最有力的反驳，并提出具体可行的政策建议。",
    wordCount: { min: 200, max: 250 },
    tips: [
      "Frame your position as a principle (who stays in charge of thinking), not just pro or con",
      "Steel-man the objection: state the strongest case against you honestly",
      "Argue feasibility, not just desirability — detection is unreliable, so policy must not depend on it",
      "Make your policy proposal concrete: disclosure rules, redesigned assessment",
      "Close by reframing the question rather than repeating your points"
    ],
    sampleAnswer: "The arrival of AI writing assistants has split classrooms into two camps. Some teachers treat every AI-assisted essay as cheating; others welcome it uncritically. My position lies between the two: AI writing tools should be allowed in schools, but only under transparent rules that keep the student, not the machine, in charge of thinking.\n\nThe case for prohibition rests on a genuine fear — that outsourcing essays will atrophy the very skills education exists to build. Writing is not merely producing text; it is thinking made visible. A student who never struggles through an argument never learns to construct one. This fear is legitimate, and policy must address it.\n\nYet prohibition is neither practical nor wise. The tools are already everywhere, and detection software is notoriously unreliable, routinely accusing honest students while missing careful cheats. Worse, banning the technology teaches nothing about using it responsibly — a skill they will need in every profession.\n\nThe reasonable path, then, is disclosure plus design. Students should declare how they used AI, whether for brainstorming, feedback or editing, just as scientists cite sources. Teachers should redesign assessment: more in-class writing, more oral defense of written arguments, more drafts collected over time. Where the process is visible, the temptation to cheat largely disappears.\n\nTechnology has never asked our permission to arrive. Education's task is not to pretend otherwise, but to teach judgment — and judgment is learned only by practicing with the tools, not by pretending they do not exist.",
    vocabulary: [
      { word: "uncritical", meaning: "不加批判的" },
      { word: "prohibition", meaning: "禁止" },
      { word: "atrophy", meaning: "萎缩，退化" },
      { word: "legitimate", meaning: "合理的，正当的" },
      { word: "notoriously", meaning: "出了名地（贬义）" },
      { word: "disclosure", meaning: "披露，公开" },
      { word: "assessment", meaning: "测评，评估方式" },
      { word: "judgment", meaning: "判断力" }
    ],
    scoringCriteria: {
      grammar: "Controls complex syntax: concession, nominalization, parallelism",
      vocabulary: "Employs precise argumentative and policy vocabulary",
      coherence: "Thesis, strongest objection, feasibility argument, policy, reframing close",
      taskCompletion: "Takes a position, answers the strongest objection, proposes concrete policy"
    }
  },

  {
    id: "write-038",
    title: "Energy Mix Then and Now (Two Pie Charts)",
    level: "C1",
    type: "chart description",
    category: "environment/economy",
    prompt: "The two pie charts show a nation's energy consumption structure in 2014 and 2024: Coal 70% in 2014, falling to 45% in 2024; natural gas 15% to 20%; renewables 5% to 25%; oil 10% to 10%. Write a report describing and comparing the data, and comment on what the changes suggest about the country's energy policy.",
    promptCn: "两幅饼图展示某国 2014 与 2024 年的能源消费结构：煤炭 70% 降至 45%；天然气 15% 升至 20%；可再生能源 5% 升至 25%；石油维持 10%。写一篇报告：描述并比较数据，评述这些变化反映该国怎样的能源政策。",
    wordCount: { min: 180, max: 250 },
    tips: [
      "Open with one overview sentence capturing the main transformation",
      "Describe 2014 as the baseline before presenting the 2024 picture",
      "Highlight the most striking change (renewables fivefold) and the unchanged one (oil)",
      "In the final paragraph, infer policy implications — use cautious language like 'suggests' and 'appears'"
    ],
    sampleAnswer: "The two pie charts compare the structure of the nation's energy consumption in 2014 and 2024, revealing a decade of profound transformation away from coal.\n\nIn 2014, coal dominated the energy mix, accounting for a full 70%, while natural gas and oil contributed 15% and 10% respectively. Renewables — solar, wind and hydro power combined — made up a mere 5%, a share almost invisible on the chart.\n\nTen years later, the picture has changed dramatically. Coal's share has fallen to 45%, still the largest source but no longer overwhelming. The most striking growth belongs to renewables, which have expanded fivefold to 25%, overtaking both oil and gas. Natural gas has risen modestly to 20%, functioning, in effect, as a bridge fuel, whereas oil has remained flat at 10%.\n\nTaken together, the charts suggest a story of deliberate policy rather than market accident: the coal-to-clean transition clearly accelerated after major subsidy schemes were introduced. Nevertheless, challenges remain. Nearly half of the energy supply still depends on the dirtiest fuel, and the growth of renewables must continue at this pace — or faster — if the 2030 carbon target is to be met. The direction, however, is unmistakable.",
    vocabulary: [
      { word: "energy mix", meaning: "能源结构" },
      { word: "consumption", meaning: "消费（量）" },
      { word: "respectively", meaning: "分别地" },
      { word: "fivefold", meaning: "五倍的" },
      { word: "bridge fuel", meaning: "过渡燃料" },
      { word: "subsidy", meaning: "补贴" },
      { word: "transition", meaning: "转型，过渡" },
      { word: "unmistakable", meaning: "明确无误的" }
    ],
    scoringCriteria: {
      grammar: "Uses present perfect for changes up to now; precise quantifiers",
      vocabulary: "Employs advanced data language (fivefold, respectively, in effect)",
      coherence: "Baseline, change, outlier, policy interpretation",
      taskCompletion: "Describes all four energy sources, compares years, infers policy"
    }
  },

  {
    id: "write-039",
    title: "Email Proposing a Student Exchange Programme",
    level: "C1",
    type: "formal email",
    category: "career/education",
    prompt: "You work in your university's international office. Write a formal email to a partner university proposing a student exchange programme. Introduce the academic rationale, outline a concrete model (numbers, costs, duration), and suggest a next step.",
    promptCn: "你在大学国际处工作。给一所合作高校写一封正式邮件，提议建立学生交换项目。要说明学术层面的理由，给出具体方案（人数、费用、周期），并提出下一步行动建议。",
    wordCount: { min: 200, max: 250 },
    tips: [
      "State who you are and what you are proposing in the first two sentences",
      "Give the academic rationale before the logistics — value first, mechanics second",
      "Make the model concrete: student numbers, fee arrangements, pilot duration",
      "Suggest a low-commitment next step (a call, then a memorandum)",
      "Formal register throughout: no contractions, no slang"
    ],
    sampleAnswer: "Dear Professor Harrison,\n\nI am writing on behalf of the International Office of Ocean University to explore the possibility of establishing a student exchange programme between our two institutions, beginning in the autumn semester of 2027.\n\nWe have long admired your university's strength in marine environmental science, a field in which our own faculty has recently expanded considerably. We believe a reciprocal exchange would offer real academic value to both sides: your students would gain access to our coastal research stations and fieldwork on the South China Sea, while our students would benefit from your laboratory resources and seminar culture.\n\nConcretely, we propose an initial exchange of four undergraduate students per year, each side hosting and sending an equal number. Tuition would be waived by the host institution, with students covering their own travel and accommodation, a model widely adopted in our existing agreements with universities in Australia and Singapore. To evaluate the programme, we would suggest a pilot period of two academic years, reviewed jointly at its close.\n\nWe would welcome the opportunity to discuss this proposal in a video call at a time convenient for you. Should this outline seem promising, we can send a full memorandum of understanding for your consideration.\n\nThank you for your time, and we look forward to your reply.\n\nYours sincerely,\nDr. Chen Ming\nDirector, International Office\nOcean University",
    vocabulary: [
      { word: "on behalf of", meaning: "代表" },
      { word: "reciprocal", meaning: "互惠的，对等的" },
      { word: "faculty", meaning: "师资，院系" },
      { word: "tuition", meaning: "学费" },
      { word: "waive", meaning: "免除（费用）" },
      { word: "pilot period", meaning: "试行期" },
      { word: "memorandum of understanding", meaning: "谅解备忘录" },
      { word: "rationale", meaning: "基本理由，依据" }
    ],
    scoringCriteria: {
      grammar: "Uses formal structures (should this outline seem..., would) accurately",
      vocabulary: "Uses institutional and diplomatic vocabulary precisely",
      coherence: "Proposal, rationale, model, next step — classic business email arc",
      taskCompletion: "Gives rationale, concrete model, and a suggested next step"
    }
  },

  {
    id: "write-040",
    title: "The Value of Doing Things Slowly",
    level: "C1",
    type: "reflective",
    category: "personal/society",
    prompt: "'Fast is admired; slow is forgotten.' Write a reflective essay on the value of doing things slowly: examine what a culture of speed costs us, support your view with observation or personal experience, and define what true slowness is — and is not.",
    promptCn: "'快令人羡慕，慢被人遗忘。'以'慢的价值'为题写一篇反思性文章：剖析崇尚速度的文化让我们付出了什么，用观察或亲身经历支撑观点，并界定真正的'慢'是什么、不是什么。",
    wordCount: { min: 200, max: 250 },
    tips: [
      "Open with the cultural symptom (instant food, instant answers), not a definition",
      "Weigh what speed gives against what it quietly takes away",
      "One concrete personal example is worth three abstract claims",
      "Distinguish slowness from laziness — definition sharpens an essay",
      "Let the final sentence land on an image or aphorism, not a summary"
    ],
    sampleAnswer: "We live in an age that worships speed. Food arrives in thirty minutes, answers in three seconds, and careers are expected early. Slowness has become almost shameful — a word we use with an apology. Yet I have come to believe that what matters most is precisely what cannot be rushed.\n\nConsider what speed has given us, and what it has quietly taken away. We read headlines instead of books; we hear opinions instead of thoughts. A friendship maintained through daily messages can feel thinner than one sustained by a single long conversation. Speed multiplies our experiences but dilutes our attention — and attention, as any teacher knows, is the true currency of a meaningful life.\n\nMy own evidence is small but convincing. It took me three attempts to learn the guitar, because for two of them I wanted results by Friday. When I finally practised slowly — scales, badly, every evening — progress arrived, unglamorous and unstoppable. The lesson generalizes: languages, trust, craftsmanship, even calmness, all obey the same law. They grow like trees, not like notifications.\n\nTo be clear, slowness is not laziness. The slow worker I admire is not the procrastinator but the craftsman, whose patience is itself a form of ambition. Choosing to do things slowly is not falling behind the times; it is refusing to let the times decide what deserves our care. Some things must simply take the time they take — and we are fortunate when we may take that time with them.",
    vocabulary: [
      { word: "worship", meaning: "崇拜" },
      { word: "dilute", meaning: "稀释，削弱" },
      { word: "currency", meaning: "通货；（喻）筹码" },
      { word: "generalize", meaning: "推广，普遍化" },
      { word: "craftsmanship", meaning: "手艺，匠艺" },
      { word: "procrastinator", meaning: "拖延的人" },
      { word: "aphorism", meaning: "格言式的话" },
      { word: "sustain", meaning: "维持，支撑" }
    ],
    scoringCriteria: {
      grammar: "Blends varied structures: parallelism, dashes, apposition",
      vocabulary: "Deploys abstract and figurative vocabulary with precision",
      coherence: "Symptom, analysis, evidence, definition, closing image",
      taskCompletion: "Examines the cost of speed, gives experience, defines true slowness"
    }
  }
];
