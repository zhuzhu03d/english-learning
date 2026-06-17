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
      { word: "hobby", meaning: "爱好" }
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
      { word: "cute", meaning: "可爱的" }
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
      { word: "bright", meaning: "明亮的" }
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
    promptCn:描述你的卧室。里面有什么家具？是什么颜色的？房间里你最喜欢的东西是什么？",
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
      { word: "next to", meaning: "在...旁边" }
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
      { word: "energy", meaning: "能量" }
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
      { word: "hear from", meaning: "收到...的来信" }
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
      { word: "red envelope", meaning: "红包" }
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
      { word: "step-by-step", meaning: "一步一步地" }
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
      { word: "subject", meaning: "科目" }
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
      { word: "mess", meaning: "混乱，一团糟" }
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
      { word: "intellectually", meaning: "智力上" }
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
      { word: "unforgettable", meaning: "难忘的" }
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
      { word: "compassionate", meaning: "有同情心的" }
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
      { word: "perspective", meaning: "观点，视角" }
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
      { word: "fulfilling", meaning: "令人满足的" }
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
      { word: "inevitable", meaning: "不可避免的" }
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
      { word: "democratization", meaning: "民主化" },
      { word: "socioeconomic", meaning: "社会经济的" },
      { word: "pedagogical", meaning: "教学法的" },
      { word: "panacea", meaning: "万灵药" }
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
      { word: "appropriation", meaning: "挪用，占用" }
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
      { word: "congestion", meaning: "拥堵" }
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
      { word: "alignment", meaning: "一致，协调" }
    ],
    scoringCriteria: {
      grammar: "Skillfully blends narrative past tense with reflective present and contemplative structures",
      vocabulary: "Employs introspective, evocative, and philosophical vocabulary with precision",
      coherence: "Seamlessly integrates storytelling with analysis and maintains reflective voice throughout",
      taskCompletion: "Vividly describes experience, analyzes its impact, and connects meaningfully to ongoing personal growth"
    }
  }
];
