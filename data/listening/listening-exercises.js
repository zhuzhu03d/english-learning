var listeningExercises = [
  // ============================================================
  // DIALOGUES (对话练习)
  // ============================================================

  // --- A1 Level Dialogues ---

  {
    id: "listen-001",
    title: "At the Restaurant",
    level: "A1",
    type: "dialogue",
    category: "daily life",
    script: [
      { speaker: "Waiter", text: "Good evening! Welcome to Sunshine Restaurant." },
      { speaker: "Customer", text: "Thank you. A table for two, please." },
      { speaker: "Waiter", text: "Certainly. Right this way. Here is the menu." },
      { speaker: "Customer", text: "Thank you. What do you recommend?" },
      { speaker: "Waiter", text: "Our grilled chicken is very popular. The fish is also fresh today." },
      { speaker: "Customer", text: "I'd like the grilled chicken, please. And a glass of orange juice." },
      { speaker: "Waiter", text: "And for you, sir?" },
      { speaker: "Customer2", text: "I'll have the fish with rice and some water, please." },
      { speaker: "Waiter", text: "Would you like any dessert?" },
      { speaker: "Customer", text: "Yes, we'll have two slices of chocolate cake." },
      { speaker: "Waiter", text: "Excellent choice. I'll be back soon with your order." }
    ],
    translation: "服务员：晚上好！欢迎来到阳光餐厅。\n顾客：谢谢。请给我们一张两人桌。\n服务员：当然。这边请。这是菜单。\n顾客：谢谢。你有什么推荐吗？\n服务员：我们的烤鸡很受欢迎。今天的鱼也很新鲜。\n顾客：我想要烤鸡，再来一杯橙汁。\n服务员：先生您呢？\n顾客2：我要鱼配米饭，再来点水。\n服务员：需要甜点吗？\n顾客：是的，我们要两块巧克力蛋糕。\n服务员：很好的选择。我很快就会把你们点的菜端上来。",
    questions: [
      {
        question: "How many people are dining?",
        options: ["One", "Two", "Three", "Four"],
        answer: 1
      },
      {
        question: "What does the first customer order?",
        options: ["Fish and rice", "Grilled chicken and juice", "Beef and soda", "Salad and tea"],
        answer: 1
      },
      {
        question: "What dessert do they order?",
        options: ["Ice cream", "Apple pie", "Chocolate cake", "Fruit salad"],
        answer: 2
      },
      {
        question: "What is the name of the restaurant?",
        options: ["Star Restaurant", "Sunshine Restaurant", "Golden Restaurant", "Ocean Restaurant"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "table for two", meaning: "两人桌" },
      { phrase: "I'd like to order", meaning: "我想点菜" },
      { phrase: "What do you recommend?", meaning: "你有什么推荐？" },
      { phrase: "Right this way", meaning: "这边请" },
      { phrase: "Would you like...?", meaning: "您想要……吗？" }
    ]
  },

  {
    id: "listen-002",
    title: "Asking for Directions",
    level: "A1",
    type: "dialogue",
    category: "daily life",
    script: [
      { speaker: "Tourist", text: "Excuse me, can you help me? I'm looking for the train station." },
      { speaker: "Local", text: "Sure! Where are you right now?" },
      { speaker: "Tourist", text: "I'm near the city library." },
      { speaker: "Local", text: "Oh, that's easy. Go straight ahead for about five minutes." },
      { speaker: "Tourist", text: "Go straight ahead..." },
      { speaker: "Local", text: "Yes. Then turn left at the traffic lights." },
      { speaker: "Tourist", text: "Turn left at the traffic lights." },
      { speaker: "Local", text: "Right. Then walk about three more minutes. You will see a big building on your right. That's the train station." },
      { speaker: "Tourist", text: "Is it far from here?" },
      { speaker: "Local", text: "No, it's only about an eight-minute walk." },
      { speaker: "Tourist", text: "Thank you so much for your help!" },
      { speaker: "Local", text: "You're welcome. Have a nice trip!" }
    ],
    translation: "游客：打扰一下，你能帮帮我吗？我在找火车站。\n当地人：当然可以！你现在在哪里？\n游客：我在城市图书馆附近。\n当地人：哦，那很简单。一直往前走大约五分钟。\n游客：一直往前走……\n当地人：对。然后在红绿灯处左转。\n游客：在红绿灯处左转。\n当地人：没错。然后再走大约三分钟。你会看到右边有一栋大建筑。那就是火车站。\n游客：离这里远吗？\n当地人：不远，步行大约八分钟就到了。\n游客：非常感谢你的帮助！\n当地人不客气。祝你旅途愉快！",
    questions: [
      {
        question: "Where does the tourist want to go?",
        options: ["Library", "Train station", "Airport", "Museum"],
        answer: 1
      },
      {
        question: "How long does it take to get there on foot?",
        options: ["Five minutes", "Eight minutes", "Ten minutes", "Fifteen minutes"],
        answer: 1
      },
      {
        question: "Which direction should the tourist turn at the traffic lights?",
        options: ["Turn right", "Turn left", "Go straight", "Turn around"],
        answer: 1
      },
      {
        question: "Where is the tourist currently near?",
        options: ["The park", "The hospital", "The city library", "The shopping mall"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "Excuse me", meaning: "打扰一下/请问" },
      { phrase: "Can you help me?", meaning: "你能帮我吗？" },
      { phrase: "Go straight ahead", meaning: "一直往前走" },
      { phrase: "Turn left/right", meaning: "左转/右转" },
      { phrase: "traffic lights", meaning: "红绿灯" }
    ]
  },

  {
    id: "listen-003",
    title: "Shopping for Clothes",
    level: "A1",
    type: "dialogue",
    category: "daily life",
    script: [
      { speaker: "Shop Assistant", text: "Hello! Can I help you find anything today?" },
      { speaker: "Customer", text: "Hi. Yes, I'm looking for a new shirt." },
      { speaker: "Shop Assistant", text: "What color would you like?" },
      { speaker: "Customer", text: "Blue or white, I think." },
      { speaker: "Shop Assistant", text: "And what size do you wear?" },
      { speaker: "Customer", text: "Medium, please." },
      { speaker: "Shop Assistant", text: "Here are some blue shirts in medium size. This one is very popular." },
      { speaker: "Customer", text: "May I try it on?" },
      { speaker: "Shop Assistant", text: "Of course. The fitting room is over there." },
      { speaker: "Customer", text: "It looks good, but it's a little big. Do you have a smaller size?" },
      { speaker: "Shop Assistant", text: "Let me check. Yes, we have small size too." },
      { speaker: "Customer", text: "This one fits perfectly! How much is it?" },
      { speaker: "Shop Assistant", text: "It's thirty-five dollars." },
      { speaker: "Customer", text: "Great. I'll take it!" }
    ],
    translation: "店员：你好！今天有什么我可以帮您的吗？\n顾客：嗨。是的，我想买一件新衬衫。\n店员：您想要什么颜色的？\n顾客：我想是蓝色或白色吧。\n店员：那您穿什么尺码的？\n顾客：中码，谢谢。\n店员：这是一些中码的蓝色衬衫。这件很受欢迎。\n顾客：我可以试穿一下吗？\n店员：当然可以。试衣间在那边。\n顾客：看起来不错，但是有点大。你们有小一号的吗？\n店员：让我看看。有的，我们也有小码。\n顾客：这件非常合身！多少钱？\n店员：三十五美元。\n顾客：太好了。我就要这件了！",
    questions: [
      {
        question: "What is the customer looking for?",
        options: ["Pants", "Shirt", "Jacket", "Dress"],
        answer: 1
      },
      {
        question: "What color shirts does the customer prefer?",
        options: ["Red or green", "Black or gray", "Blue or white", "Yellow or pink"],
        answer: 2
      },
      {
        question: "Why does the customer ask for a different size?",
        options: ["It's too small", "It's too expensive", "It's a little big", "It's not his style"],
        answer: 2
      },
      {
        question: "How much does the shirt cost?",
        options: ["Twenty-five dollars", "Thirty dollars", "Thirty-five dollars", "Forty dollars"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "Can I help you?", meaning: "有什么可以帮您的？" },
      { phrase: "I'm looking for...", meaning: "我在找……" },
      { phrase: "May I try it on?", meaning: "我可以试穿一下吗？" },
      { phrase: "fitting room", meaning: "试衣间" },
      { phrase: "fits perfectly", meaning: "非常合身" },
      { phrase: "I'll take it", meaning: "我就要这件了/我买了" }
    ]
  },

  // --- A2 Level Dialogues ---

  {
    id: "listen-004",
    title: "Job Interview",
    level: "A2",
    type: "dialogue",
    category: "work & career",
    script: [
      { speaker: "Interviewer", text: "Good morning. Thank you for coming in today. Please have a seat." },
      { speaker: "Candidate", text: "Good morning. Thank you for having me." },
      { speaker: "Interviewer", text: "Let me start by asking about your background. Tell me about yourself." },
      { speaker: "Candidate", text: "My name is Sarah Chen. I graduated from Beijing University last year with a degree in Marketing. I've been working as a marketing assistant at a tech company for the past year." },
      { speaker: "Interviewer", text: "That sounds interesting. Why do you want to leave your current job?" },
      { speaker: "Candidate", text: "I've learned a lot at my current company, but I'm looking for new challenges and opportunities to grow professionally. Your company has an excellent reputation in the industry." },
      { speaker: "Interviewer", text: "What do you consider to be your greatest strength?" },
      { speaker: "Candidate", text: "I think my greatest strength is my ability to communicate well with people from different backgrounds. I also work well under pressure." },
      { speaker: "Interviewer", text: "And what about weaknesses?" },
      { speaker: "Candidate", text: "Sometimes I can be a perfectionist, which means I spend extra time on details. But I'm learning to manage my time better." },
      { speaker: "Interviewer", text: "Where do you see yourself in five years?" },
      { speaker: "Candidate", text: "I hope to be leading a marketing team and contributing to the company's success in a meaningful way." },
      { speaker: "Interviewer", text: "Thank you, Sarah. We'll be in touch within the next week." },
      { speaker: "Candidate", text: "Thank you for your time. I look forward to hearing from you." }
    ],
    translation: "面试官：早上好。感谢你今天来参加面试。请坐。\n候选人：早上好。感谢给我这次机会。\n面试官：首先让我了解一下你的背景。请介绍一下你自己。\n候选人：我叫Sarah Chen。去年我从北京大学毕业，获得市场营销学位。过去一年里，我在一家科技公司担任营销助理。\n面试官：听起来很有趣。你为什么要离开现在的工作？\n候选人：在现在的公司我学到了很多东西，但我正在寻找新的挑战和职业发展的机会。贵公司在业内享有盛誉。\n面试官：你认为你最大的优点是什么？\n候选人：我认为我最大的优点是与不同背景的人良好沟通的能力。我也很擅长在压力下工作。\n面试官：那缺点呢？\n候选人：有时我会过于追求完美，这意味着我会在细节上花更多时间。但我正在学习更好地管理我的时间。\n面试官：你对自己五年后有什么规划？\n候选人：我希望能够领导一个营销团队，并以有意义的方式为公司的成功做出贡献。\n面试官：谢谢你，Sarah。我们会在一周内联系你。\n候选人：感谢你的时间。期待收到您的消息。",
    questions: [
      {
        question: "What is Sarah's educational background?",
        options: ["Computer Science degree", "Marketing degree", "Business Administration degree", "English Literature degree"],
        answer: 1
      },
      {
        question: "How long has Sarah been working at her current job?",
        options: ["Six months", "One year", "Two years", "Three years"],
        answer: 1
      },
      {
        question: "What does Sarah say is her greatest strength?",
        options: ["Technical skills", "Communication ability", "Leadership experience", "Language proficiency"],
        answer: 1
      },
      {
        question: "When will the interviewer contact Sarah?",
        options: ["Today", "Tomorrow", "Within the next week", "Within the next month"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "Please have a seat", meaning: "请坐" },
      { phrase: "Tell me about yourself", meaning: "介绍一下你自己" },
      { phrase: "greatest strength", meaning: "最大的优点" },
      { phrase: "work under pressure", meaning: "在压力下工作" },
      { phrase: "perfectionist", meaning: "完美主义者" },
      { phrase: "We'll be in touch", meaning: "我们会联系你" }
    ]
  },

  {
    id: "listen-005",
    title: "At the Doctor's Office",
    level: "A2",
    type: "dialogue",
    category: "health",
    script: [
      { speaker: "Doctor", text: "Good afternoon, Mr. Wang. What brings you here today?" },
      { speaker: "Patient", text: "Hello, Doctor. I haven't been feeling well for the past few days." },
      { speaker: "Doctor", text: "I'm sorry to hear that. Can you tell me what symptoms you have?" },
      { speaker: "Patient", text: "Well, I have a bad headache and a sore throat. I also feel very tired all the time." },
      { speaker: "Doctor", text: "Do you have a fever?" },
      { speaker: "Patient", text: "Yes, I took my temperature this morning. It was 38.5 degrees." },
      { speaker: "Doctor", text: "Have you been coughing?" },
      { speaker: "Patient", text: "Yes, especially at night. It keeps me awake." },
      { speaker: "Doctor", text: "Let me examine you. Please open your mouth and say 'ah'." },
      { speaker: "Patient", text: "Ah..." },
      { speaker: "Doctor", text: "Your throat looks red and swollen. It seems like you have the flu." },
      { speaker: "Patient", text: "Is it serious?" },
      { speaker: "Doctor", text: "It's not too serious, but you need to rest. I'll prescribe some medicine for you." },
      { speaker: "Patient", text: "What should I do at home?" },
      { speaker: "Doctor", text: "Drink plenty of water, get enough sleep, and take the medicine three times a day after meals. You should feel better in about a week." },
      { speaker: "Patient", text: "Thank you, Doctor." },
      { speaker: "Doctor", text: "If you don't feel better after three days, please come back to see me." }
    ],
    translation: "医生：下午好，王先生。今天怎么啦？\n病人：医生你好。这几天我一直感觉不舒服。\n医生：听到这个我很遗憾。能告诉我你有什么症状吗？\n病人：嗯，我头痛得很厉害，喉咙也痛。而且我一直感觉很累。\n医生：发烧了吗？\n病人：是的，我今天早上量了体温，38.5度。\n医生：咳嗽吗？\n病人：咳，尤其是晚上。这让我睡不着觉。\n医生：让我给你检查一下。请张开嘴说'啊'。\n病人：啊……\n医生：你的喉咙看起来又红又肿。看来你是得了流感。\n病人：严重吗？\n医生：不太严重，但你需要休息。我会给你开一些药。\n病人在家我应该怎么做？\n医生：多喝水，保证充足的睡眠，饭后每天服药三次。大约一周后你应该会感觉好些。\n病人：谢谢你，医生。\n医生：如果三天后还没有好转，请再来看我。",
    questions: [
      {
        question: "What symptoms does Mr. Wang have?",
        options: ["Stomachache and fever", "Headache and sore throat", "Back pain and cold", "Leg pain and dizziness"],
        answer: 1
      },
      {
        question: "What is Mr. Wang's temperature?",
        options: ["37 degrees", "38 degrees", "38.5 degrees", "39 degrees"],
        answer: 2
      },
      {
        question: "What diagnosis does the doctor give?",
        options: "['Common cold', 'Flu', 'Allergy', 'Food poisoning']",
        answer: 1
      },
      {
        question: "How often should Mr. Wang take the medicine?",
        options: ["Once a day", "Twice a day", "Three times a day", "Four times a day"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "What brings you here?", meaning: "今天怎么啦/哪里不舒服？" },
      { phrase: "symptoms", meaning: "症状" },
      { phrase: "sore throat", meaning: "喉咙痛" },
      { phrase: "take one's temperature", meaning: "量体温" },
      { phrase: "prescribe medicine", meaning: "开药" },
      { phrase: "plenty of water", meaning: "大量的水" }
    ]
  },

  {
    id: "listen-006",
    title: "Making Travel Plans",
    level: "A2",
    type: "dialogue",
    category: "travel",
    script: [
      { speaker: "Travel Agent", text: "Welcome to Dream Travel Agency! How can I help you plan your trip?" },
      { speaker: "Customer", text: "Hi. My wife and I want to go somewhere for our anniversary next month." },
      { speaker: "Travel Agent", text: "That sounds wonderful! Congratulations! How long will your trip be?" },
      { speaker: "Customer", text: "We have about seven days." },
      { speaker: "Travel Agent", text: "Do you have a destination in mind, or would you like some suggestions?" },
      { speaker: "Customer", text: "We're open to suggestions. We like nature and culture." },
      { speaker: "Travel Agent", text: "In that case, I highly recommend Kyoto, Japan. It's beautiful in spring, with amazing temples and gardens." },
      { speaker: "Customer", text: "That sounds perfect. What about flights and hotels?" },
      { speaker: "Travel Agent", text: "There are direct flights from Shanghai every day. For hotels, I can recommend a traditional ryokan near the famous Kiyomizu Temple." },
      { speaker: "Customer", text: "How much would the whole package cost?" },
      { speaker: "Travel Agent", text: "For two people including flights, hotel, and breakfast, it would be around fifteen thousand yuan per person." },
      { speaker: "Customer", text: "That's within our budget. Can we book it now?" },
      { speaker: "Travel Agent", text: "Absolutely! Let me prepare everything for you. I'll also include a detailed itinerary with recommendations for local restaurants and attractions." },
      { speaker: "Customer", text: "That's great. Thank you so much for your help!" }
    ],
    translation: "旅行社职员：欢迎来到梦想旅行社！我能如何帮您规划旅行呢？\n顾客：嗨。我和我妻子下个月想去某个地方庆祝我们的结婚纪念日。\n旅行社职员：听起来太棒了！恭喜你们！你们的行程有多长？\n顾客：我们大约有七天时间。\n旅行社职员：你们心里有目的地了吗，还是想要一些建议？\n顾客：我们愿意听取建议。我们喜欢自然和文化。\n旅行社职员：那样的话，我强烈推荐日本的京都。春天那里非常美丽，有令人惊叹的寺庙和花园。\n顾客：听起来太完美了。机票和酒店呢？\n旅行社职员：每天都有从上海出发的直飞航班。关于酒店，我可以推荐一家位于著名清水寺附近的传统日式旅馆。\n顾客：整个套餐多少钱？\n旅行社职员：两个人包括机票、酒店和早餐，每人大约一万五千元人民币。\n顾客：这在我们预算之内。我们现在可以预订吗？\n旅行社职员：当然可以！让我为您准备一切。我还会附上一份详细的行程单，包括当地餐厅和景点的推荐。\n顾客：太好了。非常感谢你的帮助！",
    questions: [
      {
        question: "What is the purpose of the couple's trip?",
        options: ["Business meeting", "Anniversary celebration", "Family reunion", "Conference attendance"],
        answer: 1
      },
      {
        question: "Where does the travel agent recommend they go?",
        options: ["Paris, France", "Kyoto, Japan", "Bangkok, Thailand", "Rome, Italy"],
        answer: 1
      },
      {
        question: "How long is their planned trip?",
        options: ["Five days", "Seven days", "Ten days", "Fourteen days"],
        answer: 1
      },
      {
        question: "How much does the package cost per person?",
        options: ["Ten thousand yuan", "Twelve thousand yuan", "Fifteen thousand yuan", "Twenty thousand yuan"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "plan your trip", meaning: "规划你的旅行" },
      { phrase: "anniversary", meaning: "周年纪念（日）" },
      { phrase: "be open to suggestions", meaning: "愿意接受建议" },
      { phrase: "direct flight", meaning: "直飞航班" },
      { phrase: "within our budget", meaning: "在我们预算范围内" },
      { phrase: "itinerary", meaning: "行程安排/路线" }
    ]
  },

  {
    id: "listen-007",
    title: "Discussing Weekend Plans",
    level: "A2",
    type: "dialogue",
    category: "social life",
    script: [
      { speaker: "Alice", text: "Hey Tom, do you have any plans for this weekend?" },
      { speaker: "Tom", text: "Not really. I was thinking about staying home and relaxing. Why do you ask?" },
      { speaker: "Alice", text: "A group of us are planning to go hiking in the mountains on Saturday. Would you like to join us?" },
      { speaker: "Tom", text: "Hiking? That sounds fun! Which mountain are you going to?" },
      { speaker: "Alice", text: "We're going to Green Mountain. It's about an hour's drive from the city. The view from the top is supposed to be amazing." },
      { speaker: "Tom", text: "How difficult is the trail?" },
      { speaker: "Alice", text: "It's moderate difficulty. About four hours round trip. We'll start early in the morning around seven o'clock." },
      { speaker: "Tom", text: "Who else is going?" },
      { speaker: "Alice", text: "Me, Mike, Lisa, David, and Jenny. So there will be six of us if you come." },
      { speaker: "Tom", text: "Count me in! What should I bring?" },
      { speaker: "Alice", text: "Bring comfortable shoes, some snacks, plenty of water, and maybe a light jacket since it might be cooler up there." },
      { speaker: "Tom", text: "Should we meet somewhere?" },
      { speaker: "Alice", text: "Yes, let's meet at the city bus station at six thirty in the morning. Mike is driving, so we can all go together in his car." },
      { speaker: "Tom", text: "Perfect. I'll be there. Thanks for inviting me!" },
      { speaker: "Alice", text: "No problem! It's going to be great." }
    ],
    translation: "Alice：嘿Tom，你这个周末有什么计划吗？\nTom：没什么特别的计划。我想待在家里放松一下。你为什么这么问？\nAlice：我们一群人计划周六去山里徒步旅行。你想加入我们吗？\nTom：徒步旅行？听起来很有趣！你们要去哪座山？\nAlice：我们要去青山。离城市大约一小时车程。据说山顶的景色美极了。\nTom：山路难走吗？\nAlice：中等难度。往返大约四小时。我们一大早七点左右出发。\nTom：还有谁去？\nAlice：我、Mike、Lisa、David和Jenny。如果你来的话就是六个人。\nTom：算我一个！我需要带什么？\nAlice：带舒适的鞋子、一些零食、充足的水，可能还要带件薄外套，因为山上可能会比较凉快。\nTom：我们要在哪里集合？\nAlice：是的，我们早上六点半在城市公交车站见面。Mike开车，所以我们可以一起坐他的车去。\nTom：完美。我会到那里的。谢谢邀请我！\nAlice：不客气！一定会很棒的。",
    questions: [
      {
        question: "What activity is Alice planning for Saturday?",
        options: ["Going to the beach", "Hiking in the mountains", "Visiting a museum", "Having a picnic"],
        answer: 1
      },
      {
        question: "How long does the hiking trip take?",
        options: ["Two hours", "Four hours", "Six hours", "Eight hours"],
        answer: 1
      },
      {
        question: "What time will they meet at the bus station?",
        options: ["6:00 AM", "6:30 AM", "7:00 AM", "7:30 AM"],
        answer: 1
      },
      {
        question: "How many people will go if Tom joins?",
        options: ["Five", "Six", "Seven", "Eight"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "stay home and relax", meaning: "待在家里放松" },
      { phrase: "join us", meaning: "加入我们" },
      { phrase: "round trip", meaning: "往返" },
      { phrase: "Count me in!", meaning: "算我一个！" },
      { phrase: "moderate difficulty", meaning: "中等难度" },
      { phrase: "plenty of water", meaning: "充足的水" }
    ]
  },

  // --- B1 Level Dialogues ---

  {
    id: "listen-008",
    title: "University Life",
    level: "B1",
    type: "dialogue",
    category: "education",
    script: [
      { speaker: "Professor", text: "So, let's discuss your research proposal. You want to study the impact of social media on student academic performance. That's a fascinating topic." },
      { speaker: "Student", text: "Thank you, Professor. I've noticed that many students spend a lot of time on social media, and I wonder if it affects their grades." },
      { speaker: "Professor", text: "That's a valid concern. What methodology are you planning to use?" },
      { speaker: "Student", text: "I'm thinking of conducting a survey among undergraduate students, combined with analyzing their GPA data over two semesters." },
      { speaker: "Professor", text: "Interesting approach. Have you considered other variables that might influence academic performance, such as part-time work or family background?" },
      { speaker: "Student", text: "Yes, I plan to control for those factors in my statistical analysis. I'll use regression analysis to isolate the effect of social media usage." },
      { speaker: "Professor", text: "Good. And what's your hypothesis?" },
      { speaker: "Student", text: "My hypothesis is that excessive social media use negatively correlates with academic performance, but moderate use might actually have positive effects through social support networks." },
      { speaker: "Professor", text: "That's a nuanced perspective. I like that you're not taking a simplistic view. What about the timeline for your research?" },
      { speaker: "Student", text: "I hope to complete data collection by the end of this semester and write up my findings during the summer break." },
      { speaker: "Professor", text: "Sounds feasible. Make sure to get ethical approval before distributing your survey. I look forward to reading your final paper." },
      { speaker: "Student", text: "Thank you for your guidance, Professor. I really appreciate it." }
    ],
    translation: "教授：那么，我们来讨论一下你的研究提案。你想研究社交媒体对学生学业表现的影响。这是一个非常有吸引力的课题。\n学生：谢谢教授。我注意到很多学生在社交媒体上花费大量时间，我想知道这是否会影响他们的成绩。\n教授：这是一个合理的担忧。你计划使用什么研究方法？\n学生：我打算在本科生中进行问卷调查，并结合分析他们两个学期的GPA数据。\n教授：有趣的方法。你是否考虑过其他可能影响学业表现的变量，比如兼职工作或家庭背景？\n学生：是的，我计划在我的统计分析中控制这些因素。我将使用回归分析来分离社交媒体使用的影响。\n教授：很好。你的假设是什么？\n学生：我的假设是过度使用社交媒体与学业表现呈负相关，但适度使用实际上可能通过社交支持网络产生积极影响。\n教授：这是一个细致入微的观点。我喜欢你没有采取简单化的看法。你的研究时间表是怎样的？\n学生：我希望在本学期末完成数据收集，并在暑假期间撰写研究结果。\n教授：听起来可行。确保在分发调查问卷之前获得伦理批准。我期待阅读你的最终论文。\n学生：感谢您的指导，教授。我真的很感激。",
    questions: [
      {
        question: "What is the student's research topic?",
        options: ["Online learning effectiveness", "Social media impact on grades", "University funding models", "Student mental health"],
        answer: 1
      },
      {
        question: "What methodology does the student plan to use?",
        options: ["Laboratory experiments", "Survey and GPA analysis", "Interviews only", "Literature review only"],
        answer: 1
      },
      {
        question: "What statistical method will the student use?",
        options: ["Correlation analysis", "Regression analysis", "Factor analysis", "Cluster analysis"],
        answer: 1
      },
      {
        question: "When does the student hope to finish data collection?",
        options: ["Mid-semester", "End of semester", "Summer break", "Next semester"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "research proposal", meaning: "研究提案" },
      { phrase: "academic performance", meaning: "学业表现" },
      { phrase: "methodology", meaning: "方法论/研究方法" },
      { phrase: "conduct a survey", meaning: "进行问卷调查" },
      { phrase: "control for factors", meaning: "控制变量因素" },
      { phrase: "ethical approval", meaning: "伦理批准" }
    ]
  },

  {
    id: "listen-009",
    title: "Environmental Discussion",
    level: "B1",
    type: "dialogue",
    category: "current events",
    script: [
      { speaker: "Host", text: "Welcome back to 'Green Talk.' Today we're discussing climate change with Dr. Emily Watson, an environmental scientist. Dr. Watson, thank you for joining us." },
      { speaker: "Dr. Watson", text: "It's a pleasure to be here. Climate change is a topic that needs more attention." },
      { speaker: "Host", text: "Let's start with the basics. In simple terms, what is causing global temperatures to rise?" },
      { speaker: "Dr. Watson", text: "The primary cause is the increase in greenhouse gases in our atmosphere, mainly carbon dioxide from burning fossil fuels like coal, oil, and gas." },
      { speaker: "Host", text: "Many people argue that climate change is a natural cycle. How do you respond to that?" },
      { speaker: "Dr. Watson", text: "While Earth has experienced natural climate variations throughout its history, the current rate of warming is unprecedented. Scientific evidence clearly shows human activities are the dominant driver." },
      { speaker: "Host", text: "What are the most serious consequences if we don't act?" },
      { speaker: "Dr. Watson", text: "We're talking about rising sea levels threatening coastal cities, more extreme weather events like hurricanes and droughts, disruption of agriculture, and loss of biodiversity." },
      { speaker: "Host", text: "That sounds alarming. Is there still hope?" },
      { speaker: "Dr. Watson", text: "Absolutely. Renewable energy technology has improved dramatically. Solar and wind power are becoming cheaper than fossil fuels in many places. Individual actions matter too - reducing waste, using public transport, and supporting sustainable products." },
      { speaker: "Host", text: "Any final message for our listeners?" },
      { speaker: "Dr. Watson", text: "Climate change is real, but so are the solutions. Every action counts. Start today, even with something small." }
    ],
    translation: "主持人：欢迎回到《绿色对话》节目。今天我们与环境科学家Emily Watson博士一起讨论气候变化。Watson博士，感谢您参加我们的节目。\nWatson博士：很高兴来到这里。气候变化是一个需要更多关注的话题。\n主持人：让我们从基本问题开始。简单来说，是什么导致全球气温上升？\nWatson博士：主要原因是大气中温室气体的增加，主要是燃烧煤炭、石油和天然气等化石燃料产生的二氧化碳。\n主持人：许多人认为气候变化是一个自然循环。您对此有何回应？\nWatson博士：虽然地球在其历史上经历过自然气候变异，但当前的变暖速度是前所未有的。科学证据清楚地表明人类活动是主导驱动因素。\n主持人：如果我们不采取行动，最严重的后果是什么？\nWatson博士：我们谈论的是海平面上升威胁沿海城市、更极端的天气事件如飓风和干旱、农业中断以及生物多样性的丧失。\n主持人：这听起来令人担忧。还有希望吗？\nWatson博士：绝对有。可再生能源技术已经大幅改善。在许多地方，太阳能和风能正变得比化石燃料更便宜。个人行动也很重要——减少浪费、使用公共交通和支持可持续产品。\n主持人：对我们的听众有什么最后的寄语吗？\nWatson博士：气候变化是真实的，解决方案也是真实的。每一个行动都很重要。就从今天开始，哪怕从小事做起。",
    questions: [
      {
        question: "According to Dr. Watson, what is the primary cause of climate change?",
        options: ["Natural cycles", "Greenhouse gases from fossil fuels", "Solar radiation changes", "Volcanic activity"],
        answer: 1
      },
      {
        question: "What does Dr. Watson say about natural climate cycles?",
        options: ["They are the main cause", "They exist but can't explain current warming", "They don't exist", "Scientists disagree about them"],
        answer: 1
      },
      {
        question: "Which consequence of climate change is NOT mentioned?",
        options: ["Rising sea levels", "Extreme weather", "Economic growth slowdown", "Loss of biodiversity"],
        answer: 2
      },
      {
        question: "What solution does Dr. Watson emphasize?",
        options: ["Moving to another planet", "Renewable energy and individual action", "Building more factories", "Waiting for natural recovery"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "greenhouse gases", meaning: "温室气体" },
      { phrase: "fossil fuels", meaning: "化石燃料" },
      { phrase: "unprecedented", meaning: "史无前例的" },
      { phrase: "dominant driver", meaning: "主导驱动因素" },
      { phrase: "renewable energy", meaning: "可再生能源" },
      { phrase: "biodiversity", meaning: "生物多样性" }
    ]
  },

  {
    id: "listen-010",
    title: "Technology Debate",
    level: "B1",
    type: "dialogue",
    category: "technology",
    script: [
      { speaker: "Moderator", text: "Today's debate topic is: 'Should artificial intelligence be regulated?' Representing the pro-regulation side is James Chen. Against regulation is Sarah Miller. James, please begin." },
      { speaker: "James", text: "Thank you. AI is advancing faster than our ability to understand its implications. Without proper regulation, we risk job displacement on a massive scale, privacy violations, and even autonomous weapons making life-and-death decisions without human oversight." },
      { speaker: "Sarah", text: "With respect, I believe regulation would stifle innovation. The same fears were raised about the internet, yet it transformed society for the better. Over-regulation could mean we lose the race to countries with fewer restrictions." },
      { speaker: "James", text: "But the internet didn't have the potential to make decisions that affect people's lives directly. AI systems already show bias in hiring, lending, and criminal justice. Who is accountable when an AI makes a wrong decision?" },
      { speaker: "Sarah", text: "Accountability frameworks can be developed without heavy-handed government intervention. Industry self-regulation, combined with transparency standards, would be more effective and adaptable." },
      { speaker: "Moderator", text: "Let me interject. Both of you make valid points. James, what specific regulations do you propose?" },
      { speaker: "James", text: "First, mandatory transparency reports for high-risk AI systems. Second, independent audits before deployment. Third, clear liability laws establishing who is responsible when things go wrong." },
      { speaker: "Sarah", text: "Those sound reasonable, but who defines 'high-risk'? Bureaucrats often lack technical expertise. I worry about regulations written by people who don't understand the technology." },
      { speaker: "Moderator", text: "This is exactly the kind of debate we need. Perhaps the answer lies somewhere between these positions - smart regulation that protects society while enabling innovation." }
    ],
    translation: "主持人：今天的辩论题目是："人工智能应该受到监管吗？"代表支持监管一方的是James Chen。反对监管的是Sarah Miller。James，请开始发言。\nJames：谢谢。人工智能的发展速度超过了我们理解其影响的能力。如果没有适当的监管，我们将面临大规模的工作岗位流失、隐私侵犯的风险，甚至自主武器在没有人类监督的情况下做出生死决定。\nSarah：恕我直言，我认为监管会扼杀创新。互联网也曾引发同样的担忧，但它却使社会变得更好。过度监管可能导致我们在与限制较少的国家竞争中落后。\nJames：但互联网没有直接影响人们生活的潜力。AI系统在招聘、贷款和刑事司法方面已经表现出偏见。当AI做出错误决定时，谁该负责？\nSarah：可以在不进行政府强力干预的情况下制定问责框架。行业自律结合透明度标准会更有效且更具适应性。\n主持人：让我插一句。你们双方都提出了有道理的观点。James，你具体建议哪些监管措施？\nJames：第一，高风险AI系统的强制性透明度报告。第二，部署前的独立审计。第三，明确的责任法律，规定出问题时谁负责。\nSarah：这些听起来合理，但谁来定义"高风险"？官僚往往缺乏技术专业知识。我担心由不懂技术的人制定的法规。\n主持人：这正是我们需要的那种辩论。也许答案介于这两种立场之间——既能保护社会又能促进创新的明智监管。",
    questions: [
      {
        question: "What is James's main argument for regulating AI?",
        options: ["AI is too expensive", "Risk of job loss, privacy issues, and lack of accountability", "AI companies make too much profit", "AI is not useful enough"],
        answer: 1
      },
      {
        question: "What is Sarah's main concern about regulation?",
        options: ["It costs too much money", "It would slow down innovation and competitiveness", "It's impossible to implement", "It violates free speech"],
        answer: 1
      },
      {
        question: "Which specific regulation does James NOT mention?",
        options: ["Transparency reports", "Independent audits", "Liability laws", "Taxation on AI companies"],
        answer: 3
      },
      {
        question: "What is the moderator's conclusion?",
        options: ["Regulation is unnecessary", "Full regulation is needed immediately", "A balanced approach between both sides", "The debate should continue later"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "stifle innovation", meaning: "扼杀创新" },
      { phrase: "job displacement", meaning: "工作岗位流失/被替代" },
      { phrase: "human oversight", meaning: "人类监督" },
      { phrase: "accountability", meaning: "问责制/责任追究" },
      { phrase: "intervention", meaning: "干预" },
      { phrase: "bureaucrat", meaning: "官僚" }
    ]
  },

  // ============================================================
  // DICTATION EXERCISES (听写练习)
  // ============================================================

  // --- A1 Level Dictation ---

  {
    id: "listen-011",
    title: "Daily Routine",
    level: "A1",
    type: "dictation",
    category: "daily life",
    script: [
      { speaker: "Narrator", text: "My name is Tom. I wake up at seven o'clock every morning. First, I brush my teeth and wash my face. Then I eat breakfast with my family. I usually have toast, eggs, and a cup of coffee." },
      { speaker: "Narrator", text: "After breakfast, I go to work by bus. It takes about thirty minutes to get to my office. I start working at nine o'clock. I have lunch at twelve o'clock with my colleagues." },
      { speaker: "Narrator", text: "I finish work at five thirty in the evening. When I get home, I cook dinner and watch TV for a while. Before going to bed, I read a book for twenty minutes. I usually go to sleep at eleven o'clock." }
    ],
    translation: "我叫Tom。我每天早上七点起床。首先，我刷牙洗脸。然后和家人一起吃早餐。我通常吃吐司、鸡蛋和一杯咖啡。\n早饭后，我乘公交车上班。到达办公室大约需要三十分钟。我九点开始工作。十二点和同事们一起吃午餐。\n我晚上五点半下班。回到家后，我做晚饭，看一会儿电视。睡觉前，我看二十分钟书。我通常十一点睡觉。",
    questions: [
      {
        question: "What time does Tom wake up?",
        options: ["6:00 AM", "7:00 AM", "8:00 AM", "7:30 AM"],
        answer: 1
      },
      {
        question: "How does Tom go to work?",
        options: ["By car", "By bus", "By subway", "On foot"],
        answer: 1
      },
      {
        question: "What does Tom do before going to bed?",
        options: ["Watches TV", "Reads a book", "Cooks dinner", "Exercises"],
        answer: 1
      },
      {
        question: "When does Tom usually go to sleep?",
        options: ["10:00 PM", "11:00 PM", "12:00 AM", "10:30 PM"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "wake up", meaning: "醒来/起床" },
      { phrase: "brush teeth", meaning: "刷牙" },
      { phrase: "have breakfast", meaning: "吃早餐" },
      { phrase: "go to work", meaning: "去上班" },
      { phrase: "go to sleep", meaning: "去睡觉" }
    ]
  },

  {
    id: "listen-012",
    title: "Weather Report",
    level: "A1",
    type: "dictation",
    category: "daily life",
    script: [
      { speaker: "Reporter", text: "Good morning! Here is today's weather report. It is a beautiful sunny day in most parts of the country. The temperature in Beijing is twenty-two degrees Celsius. It is warm and pleasant." },
      { speaker: "Reporter", text: "In Shanghai, it is partly cloudy with a temperature of twenty-five degrees. There might be some rain in the afternoon, so remember to bring an umbrella if you go out." },
      { speaker: "Reporter", text: "Guangzhou is hot and humid today at thirty degrees. If you are in Guangzhou, drink lots of water and stay in cool places. The weather in Chengdu is mild with some fog in the morning." },
      { speaker: "Reporter", text: "Tomorrow, the weather will change. Northern cities will become cooler, and southern cities may have thunderstorms. Thank you for listening. Have a wonderful day!" }
    ],
    translation: "早上好！以下是今天的天气预报。全国大部分地区都是晴朗的好天气。北京的温度是22摄氏度。天气温暖宜人。\n上海多云间晴，温度25度。下午可能会有雨，所以出门记得带伞。\n广州今天炎热潮湿，30度。如果你在广州，多喝水并待在凉爽的地方。成都的天气温和，早晨有些雾。\n明天天气会发生变化。北方城市将变得更凉爽，南方城市可能有雷阵雨。感谢收听。祝你有美好的一天！",
    questions: [
      {
        question: "What is the temperature in Beijing?",
        options: ["20 degrees", "22 degrees", "24 degrees", "26 degrees"],
        answer: 1
      },
      {
        question: "What should people in Shanghai bring?",
        options: ["A jacket", "An umbrella", "Sunglasses", "A hat"],
        answer: 1
      },
      {
        question: "How is the weather in Guangzhou described?",
        options: ["Cold and dry", "Hot and humid", "Cool and windy", "Warm and sunny"],
        answer: 1
      },
      {
        question: "What kind of weather is expected tomorrow in southern cities?",
        options: ["Snow", "Thunderstorms", "Clear skies", "Heavy fog"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "weather report", meaning: "天气预报" },
      { phrase: "partly cloudy", meaning: "多云间晴" },
      { phrase: "hot and humid", meaning: "炎热潮湿" },
      { phrase: "thunderstorm", meaning: "雷阵雨" },
      { phrase: "mild", meaning: "温和的" }
    ]
  },

  // --- A2 Level Dictation ---

  {
    id: "listen-013",
    title: "News Announcement",
    level: "A2",
    type: "dictation",
    category: "current events",
    script: [
      { speaker: "Anchor", text: "Breaking news this morning. The city government has announced a new public transportation project that will begin construction next month. The project includes extending the subway line from downtown to the airport." },
      { speaker: "Anchor", text: "According to Mayor Johnson, the new subway extension will reduce travel time to the airport from ninety minutes to just thirty-five minutes. The total cost of the project is estimated at two billion dollars, funded by both government and private investors." },
      { speaker: "Anchor", text: "Construction is expected to take approximately three years. During this period, some roads near the construction sites will be closed. The city advises commuters to plan alternative routes." },
      { speaker: "Anchor", text: "Environmental groups have expressed support for the project, noting that it will significantly reduce carbon emissions by encouraging more people to use public transport instead of driving their own cars. More details will be released at a press conference scheduled for tomorrow afternoon." }
    ],
    translation: "今早突发新闻。市政府宣布了一项新的公共交通项目，将于下个月开工。该项目包括将地铁线从市中心延伸至机场。\n据Johnson市长称，新的地铁延伸段将使前往机场的出行时间从90分钟缩短至仅35分钟。项目总成本估计为20亿美元，由政府和私人投资者共同出资。\n建设预计耗时约三年。在此期间，施工现场附近的一些道路将被封闭。市政府建议通勤者规划替代路线。\n环保团体对该项目表示支持，指出它将通过鼓励更多人使用公共交通而不是开私家车来显著减少碳排放。更多细节将在明天下午的新闻发布会上公布。",
    questions: [
      {
        question: "What is the main news story about?",
        options: ["New airport opening", "Subway extension project", "Road construction", "Environmental policy"],
        answer: 1
      },
      {
        question: "How long will the new subway reduce travel time to the airport?",
        options: ["From 90 to 35 minutes", "From 60 to 30 minutes", "From 120 to 45 minutes", "From 75 to 25 minutes"],
        answer: 0
      },
      {
        question: "How long will the construction take?",
        options: ["Two years", "Three years", "Four years", "Five years"],
        answer: 1
      },
      {
        question: "Why do environmental groups support the project?",
        options: ["It creates jobs", "It reduces carbon emissions", "It lowers ticket prices", "It improves road safety"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "breaking news", meaning: "突发新闻" },
      { phrase: "public transportation", meaning: "公共交通" },
      { phrase: "construction", meaning: "建设/施工" },
      { phrase: "commuters", meaning: "通勤者" },
      { phrase: "carbon emissions", meaning: "碳排放" },
      { phrase: "press conference", meaning: "新闻发布会" }
    ]
  },

  {
    id: "listen-014",
    title: "Personal Introduction",
    level: "A2",
    type: "dictation",
    category: "personal",
    script: [
      { speaker: "Speaker", text: "Hello everyone! My name is Li Wei, and I am twenty-six years old. I was born and raised in Hangzhou, a beautiful city famous for West Lake. I currently live in Shanghai where I work as a software engineer at a technology company." },
      { speaker: "Speaker", text: "I graduated from Zhejiang University with a degree in Computer Science. During my university years, I developed a strong interest in artificial intelligence and machine learning. That interest led me to my current career path." },
      { speaker: "Speaker", text: "In my free time, I enjoy playing basketball with my friends on weekends. I also love reading science fiction novels and learning new languages. Currently, I am studying Japanese, which is quite challenging but very rewarding." },
      { speaker: "Speaker", text: "My goal for the future is to start my own technology company focused on educational software. I believe that technology can make learning more accessible and enjoyable for students everywhere. Thank you for listening to my introduction!" }
    ],
    translation: "大家好！我叫李伟，今年26岁。我出生并成长于杭州——一座以西湖闻名的美丽城市。我现在住在上海，在一家科技公司担任软件工程师。\n我毕业于浙江大学，获得计算机科学学位。大学期间，我对人工智能和机器学习产生了浓厚兴趣。这一兴趣引导了我目前的职业道路。\n业余时间，我喜欢周末和朋友打篮球。我也热爱阅读科幻小说和学习新语言。目前我正在学习日语，虽然很有挑战性但也非常充实。\n我未来的目标是创办自己的教育软件技术公司。我相信科技可以让各地的学生更容易地享受学习的乐趣。感谢聆听我的介绍！",
    questions: [
      {
        question: "Where was Li Wei born and raised?",
        options: ["Shanghai", "Beijing", "Hangzhou", "Guangzhou"],
        answer: 2
      },
      {
        question: "What is Li Wei's profession?",
        options: ["Teacher", "Software engineer", "Doctor", "Journalist"],
        answer: 1
      },
      {
        question: "What language is Li Wei currently learning?",
        options: ["French", "German", "Japanese", "Korean"],
        answer: 2
      },
      {
        question: "What is Li Wei's future goal?",
        options: ["Become a professor", "Start an education tech company", "Move abroad", "Write a book"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "born and raised", meaning: "出生并成长于" },
      { phrase: "software engineer", meaning: "软件工程师" },
      { phrase: "artificial intelligence", meaning: "人工智能" },
      { phrase: "machine learning", meaning: "机器学习" },
      { phrase: "career path", meaning: "职业道路" },
      { phrase: "accessible", meaning: "可获得的/易接近的" }
    ]
  },

  {
    id: "listen-015",
    title: "Restaurant Review",
    level: "A2",
    type: "dictation",
    category: "food & dining",
    script: [
      { speaker: "Reviewer", text: "Last weekend, I visited a newly opened Italian restaurant called 'Bella Vista' in the city center. I had heard many good things about it, so I was excited to try it out. The restaurant has a cozy atmosphere with warm lighting and wooden furniture." },
      { speaker: "Reviewer", text: "For starters, I ordered the classic Caesar salad, which was fresh and delicious. The croutons were perfectly crispy, and the dressing had just the right amount of flavor. My friend tried the mushroom soup, which she said was creamy and rich." },
      { speaker: "Reviewer", text: "For the main course, I had the seafood pasta with shrimp and clams. The pasta was cooked al dente, and the sauce was amazing. My friend ordered the grilled salmon, which was tender and well-seasoned. We both agreed that the food quality was excellent." },
      { speaker: "Reviewer", text: "The service was friendly and attentive. Our waiter made helpful recommendations and checked on us regularly. The prices were reasonable for the quality. Overall, I would definitely recommend Bella Vista to anyone looking for authentic Italian cuisine. I give it four out of five stars." }
    ],
    translation: "上周末，我去了一家位于市中心的新开意大利餐厅，名叫"Bella Vista"。我听说过很多关于它的好评，所以很兴奋地去尝试了一下。这家餐厅氛围温馨，灯光温暖，家具是木质的。\n作为前菜，我点了经典的凯撒沙拉，新鲜美味。面包丁烤得恰到好处，调味汁的味道也刚刚好。我的朋友尝了蘑菇汤，她说汤浓郁醇厚。\n主菜我点了海鲜意面，里面有虾和蛤蜊。意面煮得恰到好处（有嚼劲），酱汁也非常棒。我的朋友点了烤三文鱼，鲜嫩可口，调味得当。我们都一致认为食物质量非常好。\n服务友好周到。我们的服务员给出了有用的建议，并且经常过来查看我们的情况。以这样的品质来说价格合理。总的来说，我绝对会向任何寻找正宗意大利美食的人推荐Bella Vista。我给它五星中的四星。",
    questions: [
      {
        question: "What is the name of the restaurant?",
        options: ["La Piazza", "Bella Vista", "Trattoria Roma", "Cucina Italiana"],
        answer: 1
      },
      {
        question: "What did the reviewer order for the main course?",
        options: ["Grilled salmon", "Seafood pasta", "Beef steak", "Chicken parmesan"],
        answer: 1
      },
      {
        question: "How would the reviewer describe the restaurant's atmosphere?",
        options: ["Noisy and crowded", "Cozy with warm lighting", "Modern and minimalist", "Formal and elegant"],
        answer: 1
      },
      {
        question: "How many stars did the reviewer give the restaurant?",
        options: ["Three out of five", "Four out of five", "Five out of five", "Three and a half out of five"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "cozy atmosphere", meaning: "温馨的氛围" },
      { phrase: "starters", meaning: "前菜/开胃菜" },
      { phrase: "main course", meaning: "主菜" },
      { phrase: "al dente", meaning: "(意面)有嚼劲/恰到好处" },
      { phrase: "well-seasoned", meaning: "调味得当" },
      { phrase: "authentic cuisine", meaning: "正宗料理" }
    ]
  },

  // --- B1 Level Dictation ---

  {
    id: "listen-016",
    title: "TED-style Mini Lecture: The Power of Curiosity",
    level: "B1",
    type: "dictation",
    category: "education",
    script: [
      { speaker: "Speaker", text: "Imagine a world where every child kept asking 'why' throughout their entire lives. This simple question has driven humanity's greatest discoveries. From Newton's apple to Einstein's relativity, curiosity has been the engine of progress." },
      { speaker: "Speaker", text: "Research shows that curious people learn faster, adapt better to change, and live more fulfilling lives. A study conducted at Harvard University found that individuals with high levels of curiosity performed significantly better in problem-solving tasks compared to those with lower curiosity scores." },
      { speaker: "Speaker", text: "However, our education system often unintentionally suppresses curiosity. We teach students to memorize answers rather than ask questions. Standardized tests reward conformity over creativity. By the time students reach university, many have lost their natural sense of wonder." },
      { speaker: "Speaker", text: "So how can we reignite curiosity? First, embrace uncertainty. Don't be afraid to say 'I don't know.' Second, diversify your experiences. Read books outside your field, talk to people from different backgrounds, and visit places you've never been. Third, practice asking better questions. Instead of asking 'what,' ask 'why' and 'how.'" },
      { speaker: "Speaker", text: "Remember: every expert was once a beginner who refused to stop asking questions. Your curiosity is not a weakness; it is your superpower. Nurture it, and it will transform your life in ways you cannot yet imagine." }
    ],
    translation: "想象这样一个世界：每个孩子一生都在问"为什么"。这个简单的问题推动了人类最伟大的发现。从牛顿的苹果到爱因斯坦的相对论，好奇心一直是进步的动力。\n研究表明，好奇的人学得更快、更适应变化、生活也更充实。哈佛大学的一项研究发现，在解决问题任务中，高好奇心个体的表现明显优于低好奇心个体。\n然而，我们的教育体系常常无意中压制了好奇心。我们教学生记忆答案而不是提出问题。标准化测试奖励从众而非创造力。当学生进入大学时，许多人已经失去了天然的惊奇感。\n那么我们如何重新点燃好奇心呢？首先，拥抱不确定性。不要害怕说"我不知道"。其次，丰富你的经历。阅读专业以外的书籍，与不同背景的人交流，去从未去过的地方。第三，练习提出更好的问题。不要问"什么"，而要问"为什么"和"怎样"。\n记住：每个专家曾经都是一个拒绝停止提问的初学者。你的好奇心不是弱点；它是你的超能力。培养它，它将以你无法想象的方式改变你的生活。",
    questions: [
      {
        question: "What does the speaker compare curiosity to?",
        options: ["A weakness", "A superpower", "A habit", "A skill"],
        answer: 1
      },
      {
        question: "According to Harvard research, what do curious people do better?",
        options: ["Memorization", "Problem-solving", "Following rules", "Taking tests"],
        answer: 1
      },
      {
        question: "What problem does the speaker identify in education?",
        options: ["Too many subjects", "Suppression of creativity and curiosity", "Lack of technology", "High tuition fees"],
        answer: 1
      },
      {
        question: "Which is NOT suggested as a way to reignite curiosity?",
        options: ["Embrace uncertainty", "Diversify experiences", "Ask better questions", "Memorize more facts"],
        answer: 3
      }
    ],
    keyPhrases: [
      { phrase: "drive discoveries", meaning: "推动发现" },
      { phrase: "engine of progress", meaning: "进步的动力" },
      { phrase: "suppress curiosity", meaning: "压制好奇心" },
      { phrase: "standardized tests", meaning: "标准化考试" },
      { phrase: "reignite curiosity", meaning: "重新点燃好奇心" },
      { phrase: "embrace uncertainty", meaning: "拥抱不确定性" }
    ]
  },

  {
    id: "listen-017",
    title: "Job Presentation: Introducing Our Company",
    level: "B1",
    type: "dictation",
    category: "work & career",
    script: [
      { speaker: "Presenter", text: "Good morning, everyone. Thank you for joining us today. I am Jennifer Liu, the Marketing Director at GreenTech Solutions. Today, I would like to introduce our company and share our vision for the future." },
      { speaker: "Presenter", text: "GreenTech Solutions was founded in 2015 with a simple mission: to make sustainable technology accessible to everyone. We started as a small team of five engineers working out of a garage. Today, we employ over two thousand people across twelve countries." },
      { speaker: "Presenter", text: "Our flagship product is the EcoSmart Home System, which helps households reduce their energy consumption by up to forty percent. The system uses artificial intelligence to optimize heating, cooling, and electricity usage based on user habits and weather patterns." },
      { speaker: "Presenter", text: "Over the past three years, our revenue has grown by one hundred fifty percent, and we have helped our customers save over fifty million dollars in energy costs. More importantly, we have reduced carbon emissions equivalent to planting two million trees." },
      { speaker: "Presenter", text: "Looking ahead, we plan to expand into the electric vehicle charging market next year. We are also investing heavily in research and development for next-generation solar panels. Our goal is to become the world's leading provider of clean energy solutions by 2030. Thank you for your attention, and I welcome any questions." }
    ],
    translation: "大家早上好。感谢大家今天的光临。我是Jennifer Liu，GreenTech Solutions的市场总监。今天，我想向大家介绍我们的公司并分享我们对未来的愿景。\nGreenTech Solutions成立于2015年，使命很简单：让每个人都能获得可持续的技术。我们最初是由五位工程师组成的小团队，在一个车库里工作。如今，我们在12个国家拥有超过2000名员工。\n我们的旗舰产品是EcoSmart智能家居系统，可以帮助家庭减少高达40%的能源消耗。该系统利用人工智能根据用户习惯和天气模式优化供暖、制冷和电力使用。\n在过去三年中，我们的收入增长了150%，帮助客户节省了超过5000万美元的能源成本。更重要的是，我们减少了相当于种植200万棵树的碳排放量。\n展望未来，我们计划明年进军电动汽车充电市场。我们还在大力投资下一代太阳能电池板的研发。我们的目标是到2030年成为全球领先的清洁能源解决方案提供商。感谢大家的关注，欢迎提问。",
    questions: [
      {
        question: "When was GreenTech Solutions founded?",
        options: ["2010", "2013", "2015", "2018"],
        answer: 2
      },
      {
        question: "How much can the EcoSmart system reduce energy consumption?",
        options: ["Up to 30%", "Up to 40%", "Up to 50%", "Up to 60%"],
        answer: 1
      },
      {
        question: "How much has the company's revenue grown in three years?",
        options: ["100%", "125%", "150%", "175%"],
        answer: 2
      },
      {
        question: "What market does the company plan to enter next year?",
        options: ["Smartphone manufacturing", "Electric vehicle charging", "Electric car production", "Battery recycling"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "flagship product", meaning: "旗舰产品" },
      { phrase: "sustainable technology", meaning: "可持续技术" },
      { phrase: "energy consumption", meaning: "能源消耗" },
      { phrase: "optimize", meaning: "优化" },
      { phrase: "carbon emissions", meaning: "碳排放" },
      { phrase: "clean energy solutions", meaning: "清洁能源解决方案" }
    ]
  },

  {
    id: "listen-018",
    title: "Cultural Comparison: East vs. West",
    level: "B1",
    type: "dictation",
    category: "culture",
    script: [
      { speaker: "Speaker", text: "Having lived in both China and the United States for extended periods, I have observed fascinating differences in daily communication styles. These differences are neither good nor bad; they simply reflect different cultural values and social norms." },
      { speaker: "Speaker", text: "In Western cultures, particularly in America, directness is often valued in communication. People tend to express their opinions openly and appreciate straightforward feedback. Saying 'no' directly is generally acceptable and not considered rude. In contrast, many Eastern cultures, including Chinese culture, place greater importance on harmony and saving face." },
      { speaker: "Speaker", text: "This difference manifests in various ways. For example, when receiving a compliment, an American might simply say 'thank you' and accept it gracefully. A Chinese person, however, might deflect the compliment with modesty, saying something like 'no, no, I still have much to learn.'" },
      { speaker: "Speaker", text: "Another notable difference is in the concept of personal space. Americans typically maintain more physical distance during conversations, while people from Latin American and Middle Eastern cultures often stand closer. Neither approach is inherently correct; understanding these differences helps avoid misunderstandings." },
      { speaker: "Speaker", text: "In our increasingly globalized world, cultural intelligence is becoming as important as traditional intelligence. The most successful individuals and organizations are those that can navigate cultural differences with empathy and openness. Rather than judging one culture as superior to another, we should celebrate diversity as a source of collective strength and innovation." }
    ],
    translation: "在中国和美国长期生活过之后，我观察到了日常沟通方式中迷人的差异。这些差异无所谓好坏；它们只是反映了不同的文化价值观和社会规范。\n在西方文化中，尤其是美国文化中，直接性在沟通中通常受到重视。人们倾向于公开表达自己的意见，并欣赏直截了当的反馈。直接说"不"通常是可以接受的，并不被认为是不礼貌的。相比之下，包括中国文化在内的许多东方文化更重视和谐和保全面子。\n这种差异表现在各个方面。例如，在接受赞美时，美国人可能只是说声"谢谢"并优雅地接受。然而，中国人可能会用谦虚的方式回避赞美，比如说"不不，我还有很多要学的"。\n另一个显著的差异在于个人空间的概念。美国人在交谈时通常会保持更多的身体距离，而来自拉丁美洲和中东文化的人往往会站得更近。两种方式本质上都没有对错；理解这些差异有助于避免误解。\n在我们日益全球化的世界中，文化智力正变得与传统智力一样重要。最成功的个人和组织是那些能够以同理心和开放态度应对文化差异的人。与其判断一种文化优于另一种，我们应该庆祝多样性，将其视为集体力量和创新的源泉。",
    questions: [
      {
        question: "How does the speaker describe cultural differences?",
        options: ["One is better than the other", "Neither good nor bad, just different", "Eastern cultures are superior", "Western cultures are more advanced"],
        answer: 1
      },
      {
        question: "How do Americans typically respond to compliments?",
        options: ["Deflect with modesty", "Say 'thank you' and accept", "Ignore them", "Return a compliment immediately"],
        answer: 1
      },
      {
        question: "What concept shows notable cultural variation according to the speaker?",
        options: ["Food preferences", "Personal space", "Music taste", "Fashion style"],
        answer: 1
      },
      {
        question: "What does the speaker suggest we should do regarding cultural differences?",
        options: ["Choose one culture to follow", "Judge which is superior", "Celebrate diversity", "Avoid discussing differences"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "cultural values", meaning: "文化价值观" },
      { phrase: "social norms", meaning: "社会规范" },
      { phrase: "directness", meaning: "直接性/坦率" },
      { phrase: "saving face", meaning: "保全面子" },
      { phrase: "manifest", meaning: "表现/显现" },
      { phrase: "cultural intelligence", meaning: "文化智力/跨文化理解能力" }
    ]
  }
];
