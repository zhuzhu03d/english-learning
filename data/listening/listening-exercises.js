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
        options: ["Common cold", "Flu", "Allergy", "Food poisoning"],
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
    translation: "主持人：今天的辩论题目是：“人工智能应该受到监管吗？”代表支持监管一方的是James Chen。反对监管的是Sarah Miller。James，请开始发言。\nJames：谢谢。人工智能的发展速度超过了我们理解其影响的能力。如果没有适当的监管，我们将面临大规模的工作岗位流失、隐私侵犯的风险，甚至自主武器在没有人类监督的情况下做出生死决定。\nSarah：恕我直言，我认为监管会扼杀创新。互联网也曾引发同样的担忧，但它却使社会变得更好。过度监管可能导致我们在与限制较少的国家竞争中落后。\nJames：但互联网没有直接影响人们生活的潜力。AI系统在招聘、贷款和刑事司法方面已经表现出偏见。当AI做出错误决定时，谁该负责？\nSarah：可以在不进行政府强力干预的情况下制定问责框架。行业自律结合透明度标准会更有效且更具适应性。\n主持人：让我插一句。你们双方都提出了有道理的观点。James，你具体建议哪些监管措施？\nJames：第一，高风险AI系统的强制性透明度报告。第二，部署前的独立审计。第三，明确的责任法律，规定出问题时谁负责。\nSarah：这些听起来合理，但谁来定义“高风险”？官僚往往缺乏技术专业知识。我担心由不懂技术的人制定的法规。\n主持人：这正是我们需要的那种辩论。也许答案介于这两种立场之间——既能保护社会又能促进创新的明智监管。",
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

  // --- 2026-11 扩充批次：A2/B1/B2 对话（listen-019 起，场景不与上方 10 篇重复）---

  {
    id: "listen-019",
    title: "Hotel Check-in",
    level: "A2",
    type: "dialogue",
    category: "travel",
    script: [
      { speaker: "Receptionist", text: "Good evening! Welcome to the Garden Hotel. How can I help you?" },
      { speaker: "Guest", text: "Hi. I have a reservation under the name Chen. C-H-E-N." },
      { speaker: "Receptionist", text: "Let me check... Yes, here it is. A single room for three nights, is that right?" },
      { speaker: "Guest", text: "That's right. Does the room have Wi-Fi?" },
      { speaker: "Receptionist", text: "Of course. The Wi-Fi is free in all rooms. The password is on the card next to the phone." },
      { speaker: "Guest", text: "Great. What time is breakfast?" },
      { speaker: "Receptionist", text: "Breakfast is from seven to ten in the dining room on the first floor." },
      { speaker: "Guest", text: "Sounds good. And how do I get to the city center from here?" },
      { speaker: "Receptionist", text: "The subway station is just across the street. It takes about fifteen minutes." },
      { speaker: "Guest", text: "Perfect. By the way, is it possible to check out late? My flight leaves at eight in the evening." },
      { speaker: "Receptionist", text: "No problem, sir. You can check out at one o'clock instead of eleven. Just tell us the night before." },
      { speaker: "Guest", text: "Wonderful. Thank you very much." },
      { speaker: "Receptionist", text: "You're welcome. Here's your key card, room 508. Enjoy your stay!" }
    ],
    translation: "前台接待：晚上好！欢迎来到花园酒店。有什么可以帮您？\n客人：你好。我有一个预订，名字是 Chen，C-H-E-N。\n前台接待：让我查一下……找到了。一间单人房，住三晚，对吗？\n客人：没错。房间有无线网络吗？\n前台接待：当然。所有房间都有免费 Wi-Fi。密码在电话旁边的卡片上。\n客人：太好了。早餐几点开始？\n前台接待：早餐时间是七点到十点，在一楼的餐厅。\n客人：听起来不错。从这里怎么去市中心？\n前台接待：地铁站就在街对面。大约十五分钟。\n客人：完美。顺便问一下，可以延迟退房吗？我的航班是晚上八点的。\n前台接待：没问题，先生。您可以下午一点退房，不用上午十一点。只要提前一晚告诉我们就行。\n客人：太好了。非常感谢。\n前台接待：不客气。这是您的房卡，508 房。祝您入住愉快！",
    questions: [
      {
        question: "How many nights is the guest staying?",
        options: ["Two nights", "Three nights", "Four nights", "Five nights"],
        answer: 1
      },
      {
        question: "Where is breakfast served?",
        options: ["In the guest's room", "In the dining room on the first floor", "In a cafe across the street", "On the hotel roof"],
        answer: 1
      },
      {
        question: "What special request does the guest make?",
        options: ["A room with a city view", "Late check-out on the last day", "An extra bed for a friend", "Free airport pick-up"],
        answer: 1
      },
      {
        question: "How long does it take to get to the city center by subway?",
        options: ["About five minutes", "About ten minutes", "About fifteen minutes", "About twenty minutes"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "have a reservation", meaning: "有预订" },
      { phrase: "single room", meaning: "单人间" },
      { phrase: "check out", meaning: "退房" },
      { phrase: "key card", meaning: "房卡" },
      { phrase: "Enjoy your stay", meaning: "祝您入住愉快" }
    ]
  },

  {
    id: "listen-020",
    title: "Airport Check-in",
    level: "A2",
    type: "dialogue",
    category: "travel",
    script: [
      { speaker: "Agent", text: "Good morning. May I see your passport and ticket, please?" },
      { speaker: "Passenger", text: "Here you are. I'm flying to London on flight BA 208." },
      { speaker: "Agent", text: "Thank you. Are you checking in any bags today?" },
      { speaker: "Passenger", text: "Yes, this big suitcase. And I'm taking this small bag onto the plane." },
      { speaker: "Agent", text: "Could you put the suitcase on the scale, please? ... Hmm, it's twenty-six kilos. I'm afraid that's over the limit." },
      { speaker: "Passenger", text: "Oh no, really? What's the limit?" },
      { speaker: "Agent", text: "Twenty-three kilos. You would need to pay an extra fee of forty dollars, or you could take some things out." },
      { speaker: "Passenger", text: "Hmm, let me see... I have some books in here. Actually, I can carry them in my small bag. There, that should be lighter now." },
      { speaker: "Agent", text: "Let's check again... twenty-two kilos. Perfect, no extra charge." },
      { speaker: "Passenger", text: "Great! Could I get a window seat, please?" },
      { speaker: "Agent", text: "Let me see... yes, seat 32A by the window. Boarding starts at ten thirty at gate 14." },
      { speaker: "Passenger", text: "Gate 14 at ten thirty. Got it. Is the flight on time?" },
      { speaker: "Agent", text: "Yes, no delays so far. Have a nice flight!" },
      { speaker: "Passenger", text: "Thanks a lot. Bye!" }
    ],
    translation: "值机员：早上好。请出示您的护照和机票。\n乘客：给您。我坐 BA208 航班去伦敦。\n值机员：谢谢。您今天有行李要托运吗？\n乘客：有，这个大行李箱。这个小包我随身带上飞机。\n值机员：请把行李箱放到秤上……嗯，26 公斤，恐怕超重了。\n乘客：哦不，真的吗？限额是多少？\n值机员：23 公斤。您需要付 40 美元的超重费，或者取出一些东西。\n乘客：嗯，让我看看……这里面有几本书。其实我可以把它们放进小包里。好了，现在应该轻了。\n值机员：再称一次……22 公斤。正好，不用加收费用。\n乘客：太好了！可以给我一个靠窗的座位吗？\n值机员：我看一下……可以，32A 靠窗。10 点 30 分在 14 号登机口开始登机。\n乘客：14 号登机口，10 点 30 分。记住了。航班准点吗？\n值机员：准点，目前没有延误。祝您旅途愉快！\n乘客：多谢。再见！",
    questions: [
      {
        question: "Where is the passenger flying to?",
        options: ["New York", "London", "Paris", "Sydney"],
        answer: 1
      },
      {
        question: "Why does the passenger pay no extra fee in the end?",
        options: ["The agent made a mistake", "He moved some books into his small bag", "The airline offers a holiday discount", "The suitcase was never overweight"],
        answer: 1
      },
      {
        question: "Which seat does the passenger get?",
        options: ["Seat 32A by the window", "Seat 14A by the window", "Seat 32C by the aisle", "Seat 30B in the middle"],
        answer: 0
      },
      {
        question: "What time does boarding start?",
        options: ["At ten thirty, at gate 14", "At ten thirty, at gate 4", "At eleven thirty, at gate 14", "At nine thirty, at gate 40"],
        answer: 0
      }
    ],
    keyPhrases: [
      { phrase: "check in bags", meaning: "托运行李" },
      { phrase: "over the limit", meaning: "超过限额（超重）" },
      { phrase: "extra fee", meaning: "额外费用" },
      { phrase: "window seat", meaning: "靠窗座位" },
      { phrase: "boarding", meaning: "登机" },
      { phrase: "gate", meaning: "登机口" }
    ]
  },

  {
    id: "listen-021",
    title: "Renting an Apartment",
    level: "A2",
    type: "dialogue",
    category: "daily life",
    script: [
      { speaker: "Agent", text: "Hi, you must be Linda. I'm Peter, the apartment agent. Shall we look around?" },
      { speaker: "Linda", text: "Hi, Peter. Yes, please. Is this a one-bedroom apartment?" },
      { speaker: "Agent", text: "Yes. There's one bedroom, a living room, a kitchen, and a bathroom." },
      { speaker: "Linda", text: "It's quite bright. I like the big windows. Does the rent include electricity and water?" },
      { speaker: "Agent", text: "Water is included, but you pay for electricity and the internet yourself." },
      { speaker: "Linda", text: "OK. How much is the rent each month?" },
      { speaker: "Agent", text: "It's eight hundred dollars a month. The deposit is one month's rent." },
      { speaker: "Linda", text: "I see. Is the neighborhood safe? I usually come home late from work." },
      { speaker: "Agent", text: "Very safe. There's a police station two blocks away, and the street has lights everywhere." },
      { speaker: "Linda", text: "Good to know. How far is the nearest supermarket?" },
      { speaker: "Agent", text: "Just five minutes on foot. There's also a bus stop right outside the building." },
      { speaker: "Linda", text: "Sounds great. When can I move in?" },
      { speaker: "Agent", text: "The apartment is empty now, so you can move in this weekend if you sign the contract." },
      { speaker: "Linda", text: "Let me think about it tonight, and I'll call you tomorrow." }
    ],
    translation: "中介：你好，你一定是 Linda 吧。我是 Peter，公寓中介。我们到处看看？\nLinda：你好，Peter。好的。这是一居室吗？\n中介：是的。有一间卧室、一间客厅、一个厨房和一个卫生间。\nLinda：挺明亮的，我喜欢这些大窗户。租金包含电费和水费吗？\n中介：水费包含在内，但电费和网络要你自己付。\nLinda：好的。每月租金多少？\n中介：每月 800 美元。押金是一个月的租金。\nLinda：明白了。这个社区安全吗？我下班通常回家很晚。\n中介：非常安全。两个街区外有个警察局，街上到处都有路灯。\nLinda：很好。最近的超市有多远？\n中介：走路只要五分钟。楼下就有一个公交站。\nLinda：听起来很棒。我什么时候可以搬进来？\n中介：公寓现在是空的，如果你签合同的话，这个周末就能搬进来。\nLinda：我今晚考虑一下，明天给你打电话。",
    questions: [
      {
        question: "Which costs are included in the rent?",
        options: ["Electricity and the internet", "Water and electricity", "Water only", "All bills are included"],
        answer: 2
      },
      {
        question: "How much is the deposit?",
        options: ["Half a month's rent", "One month's rent", "Two months' rent", "Three months' rent"],
        answer: 1
      },
      {
        question: "Why does Linda ask about safety in the neighborhood?",
        options: ["She has young children", "She usually comes home late from work", "There was a break-in last month", "Her office is in a dangerous area"],
        answer: 1
      },
      {
        question: "When can Linda move in?",
        options: ["Next month", "This weekend if she signs the contract", "Today, without signing anything", "In two weeks, after cleaning"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "one-bedroom apartment", meaning: "一居室公寓" },
      { phrase: "rent", meaning: "租金" },
      { phrase: "be included", meaning: "包含在内" },
      { phrase: "deposit", meaning: "押金" },
      { phrase: "move in", meaning: "搬入/入住" },
      { phrase: "sign the contract", meaning: "签订合同" }
    ]
  },

  {
    id: "listen-022",
    title: "Online Shopping Customer Service",
    level: "B1",
    type: "dialogue",
    category: "daily life",
    script: [
      { speaker: "Agent", text: "Thank you for calling ShopFast customer service. This is Emma speaking. How may I help you?" },
      { speaker: "Customer", text: "Hi Emma. I ordered a brown leather jacket online last week, but I got the wrong size." },
      { speaker: "Agent", text: "I'm sorry about that. Could you give me your order number, please?" },
      { speaker: "Customer", text: "Sure, it's S-F-4-4-8-2-9." },
      { speaker: "Agent", text: "Thank you... I can see the order here. You ordered a medium, but we sent a large. Is that correct?" },
      { speaker: "Customer", text: "Yes, exactly. The tag says L. Medium is my usual size, so this one is way too big." },
      { speaker: "Agent", text: "Understood. Would you like a refund or an exchange for the correct size?" },
      { speaker: "Customer", text: "An exchange, please. I really like the style, and brown is my favorite color." },
      { speaker: "Agent", text: "Good news: the medium is still in stock, so we can ship it today." },
      { speaker: "Customer", text: "Oh, that's great. What should I do with the large one?" },
      { speaker: "Agent", text: "Just put it back in the same box and use the return label inside. The courier will pick it up tomorrow between nine and twelve." },
      { speaker: "Customer", text: "OK. Do I need to pay for the return shipping?" },
      { speaker: "Agent", text: "Not at all. The mistake was ours, so the exchange is completely free. You'll get a confirmation email within the hour." },
      { speaker: "Customer", text: "Perfect. Thanks for sorting this out so quickly, Emma." },
      { speaker: "Agent", text: "My pleasure. Is there anything else I can help you with?" },
      { speaker: "Customer", text: "No, that's everything. Have a nice day!" }
    ],
    translation: "客服：感谢致电 ShopFast 客服中心。我是 Emma。有什么可以帮您？\n顾客：你好 Emma。我上周在网上订了一件棕色皮夹克，但收到的尺码不对。\n客服：非常抱歉。能告诉我您的订单号吗？\n顾客：好的，是 S-F-4-4-8-2-9。\n客服：谢谢……我看到了您的订单。您订的是 M 码，但我们发成了 L 码，对吗？\n顾客：对，就是这样。标签上写着 L。我平时穿 M 码，这件太大了。\n客服：明白了。您想要退款还是换成正确的尺码？\n顾客：换货吧。我真的很喜欢这个款式，棕色也是我最喜欢的颜色。\n客服：好消息：M 码还有现货，我们今天就能发货。\n顾客：太好了。那件 L 码的我要怎么处理？\n客服：把它放回原来的盒子里，用里面的退货标签就行。快递员明天 9 点到 12 点之间上门取件。\n顾客：好的。退货运费需要我出吗？\n客服：完全不用。错误在我们这边，所以换货完全免费。一小时内您会收到确认邮件。\n顾客：太好了。谢谢你这么快就解决了问题，Emma。\n客服：很乐意为您服务。还有其他需要帮忙的吗？\n顾客：没有了，就这些。祝您一天愉快！",
    questions: [
      {
        question: "What problem does the customer have?",
        options: ["The jacket never arrived", "The jacket came in the wrong size", "The jacket came in the wrong color", "The jacket arrived damaged"],
        answer: 1
      },
      {
        question: "What does the customer choose to do?",
        options: ["Get a full refund", "Exchange it for the correct size", "Keep the large jacket at a discount", "Order a different jacket"],
        answer: 1
      },
      {
        question: "Why is the exchange completely free?",
        options: ["The customer is a VIP member", "It is a holiday promotion", "The mistake was made by the company", "The customer bought shipping insurance"],
        answer: 2
      },
      {
        question: "When will the courier pick up the large jacket?",
        options: ["Today between nine and twelve", "Tomorrow between nine and twelve", "Tomorrow after twelve", "Within an hour"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "order number", meaning: "订单号" },
      { phrase: "refund", meaning: "退款" },
      { phrase: "exchange", meaning: "换货" },
      { phrase: "in stock", meaning: "有现货" },
      { phrase: "return label", meaning: "退货标签" },
      { phrase: "sort out", meaning: "解决/处理好" }
    ]
  },

  {
    id: "listen-023",
    title: "Group Project Discussion",
    level: "B1",
    type: "dialogue",
    category: "education",
    script: [
      { speaker: "Mia", text: "OK guys, we only have two weeks until the presentation. Are we all clear on the topic?" },
      { speaker: "Jack", text: "The Silk Road trade routes, right? I've already found a map we can use." },
      { speaker: "Priya", text: "Nice. I was thinking we could start with why the Silk Road mattered. You know, goods, ideas, and even diseases traveled along it." },
      { speaker: "Mia", text: "Good point. Diseases are an angle most groups won't think of. Jack, your map could go right after that." },
      { speaker: "Jack", text: "Works for me. What about the conclusion? I'm bad at wrapping things up." },
      { speaker: "Priya", text: "I can write the conclusion. But someone needs to design the slides. Mine always look boring." },
      { speaker: "Mia", text: "I'll handle the slides. I took a design course last year, so it won't take long." },
      { speaker: "Jack", text: "Great. So who's presenting which part? Professor Lee said everyone must speak." },
      { speaker: "Priya", text: "Let's split it evenly. Ten minutes total, so about three minutes each, and Mia can do the intro since she's confident." },
      { speaker: "Mia", text: "Fine by me. Shall we meet again on Thursday to rehearse?" },
      { speaker: "Jack", text: "Thursday is a bit tight for me. I have a part-time job until six. Could we do Friday lunchtime instead?" },
      { speaker: "Priya", text: "Friday works. The library has group study rooms. I'll book one in advance." },
      { speaker: "Mia", text: "Perfect. Let's each finish our section by Wednesday night and share the draft in the group chat." },
      { speaker: "Jack", text: "Deal. If anyone gets stuck, just post in the chat. Don't wait for the meeting." }
    ],
    translation: "Mia：好了各位，距离展示只剩两周了。大家都清楚主题了吗？\nJack：丝绸之路贸易路线，对吧？我已经找到一张可以用的地图了。\nPriya：不错。我在想我们可以从丝绸之路为什么重要讲起。你知道的，商品、思想，甚至疾病都沿着它传播。\nMia：有道理。疾病是大多数小组想不到的角度。Jack，你的地图可以紧接在那之后。\nJack：我没问题。结论呢？我不擅长收尾。\nPriya：结论我来写。但得有人设计幻灯片，我做的总是很无聊。\nMia：幻灯片交给我。我去年上过设计课，不会花太长时间。\nJack：太好了。那谁讲哪个部分？Lee 教授要求每个人都必须发言。\nPriya：我们平均分配吧。总共十分钟，每人大约三分钟。Mia 很自信，开场就交给她。\nMia：我没意见。我们周四再见面排练一次？\nJack：周四我有点忙，我兼职到六点。改到周五午饭时间行吗？\nPriya：周五可以。图书馆有小组研讨室，我提前订一间。\nMia：完美。我们各自在周三晚上之前完成自己的部分，把草稿发到群聊里。\nJack：成交。谁卡住了就在群里说，别等到开会。",
    questions: [
      {
        question: "What is the group's presentation topic?",
        options: ["The Great Wall", "The Silk Road", "Ocean pollution", "Chinese tea culture"],
        answer: 1
      },
      {
        question: "Which task does Mia take on?",
        options: ["Writing the conclusion", "Designing the slides", "Finding the map", "Booking the study room"],
        answer: 1
      },
      {
        question: "Why does Jack prefer Friday to Thursday?",
        options: ["He has a doctor's appointment", "He works part-time until six", "He has another presentation that day", "He needs to pick up his sister"],
        answer: 1
      },
      {
        question: "What does Professor Lee require?",
        options: ["At least ten slides", "Everyone in the group must speak", "A video must be included", "A written report after the talk"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "be clear on", meaning: "清楚/明确" },
      { phrase: "wrap up", meaning: "收尾/总结" },
      { phrase: "rehearse", meaning: "排练" },
      { phrase: "split it evenly", meaning: "平均分配" },
      { phrase: "in advance", meaning: "提前" },
      { phrase: "part-time job", meaning: "兼职工作" }
    ]
  },

  {
    id: "listen-024",
    title: "Weekly Team Meeting",
    level: "B1",
    type: "dialogue",
    category: "work & career",
    script: [
      { speaker: "Rachel", text: "Morning, everyone. Let's keep it to twenty minutes today. Tom, can you start with the app update?" },
      { speaker: "Tom", text: "Sure. The design is done and most of the coding is finished. But we found a bug in the payment page on Monday." },
      { speaker: "Rachel", text: "How serious is it?" },
      { speaker: "Tom", text: "Pretty serious. Some users were charged twice. We've stopped the release until it's fixed." },
      { speaker: "Elena", text: "Sorry to jump in, but that explains the emails we got yesterday. Two customers complained about double charges." },
      { speaker: "Rachel", text: "Thanks, Elena. Tom, when do you expect the fix?" },
      { speaker: "Tom", text: "By Friday, if no new problems appear. I'd rather delay than ship something broken." },
      { speaker: "Rachel", text: "Agreed. Quality first. Elena, what's the status of the user survey?" },
      { speaker: "Elena", text: "We collected over three hundred responses. Most users love the new interface, but many say the app starts too slowly." },
      { speaker: "Rachel", text: "That matches what I saw in the reviews. Can we make it faster?" },
      { speaker: "Elena", text: "The tech team thinks cutting the startup ads could help. But that's a business decision. The ads bring in money." },
      { speaker: "Rachel", text: "Good point. Let me discuss it with the sales team and decide next week. Anything else?" },
      { speaker: "Tom", text: "One thing. Could we hire a tester? Finding bugs after release costs us more than testing before." },
      { speaker: "Rachel", text: "I'll raise it in the budget meeting. OK, summary: Tom fixes the payment bug by Friday, Elena shares the survey report today, and I'll get back to you about the ads. Thanks, everyone." }
    ],
    translation: "Rachel：各位早上好。今天控制在二十分钟以内。Tom，先从应用更新说起吧？\nTom：好的。设计已完成，代码也基本写完。但周一我们在支付页面发现了一个 bug。\nRachel：严重吗？\nTom：相当严重。一些用户被重复扣款了。在修好之前我们暂停了发布。\nElena：抱歉插一句，这正好解释了我们昨天收到的邮件。两位客户投诉被扣了两次钱。\nRachel：谢谢，Elena。Tom，预计什么时候能修复？\nTom：周五之前，前提是没有出现新问题。我宁愿推迟发布，也不愿上线有缺陷的东西。\nRachel：同意。质量第一。Elena，用户调查进展如何？\nElena：我们收到了三百多份回复。大多数用户喜欢新界面，但很多人说应用启动太慢。\nRachel：这和我在评论里看到的一致。能把它变快吗？\nElena：技术团队认为取消启动广告可能有帮助。但那是商业决策，广告是赚钱的。\nRachel：说得有道理。我和销售团队讨论一下，下周决定。还有别的事吗？\nTom：有一件事。我们能招一名测试人员吗？发布后修 bug 的成本比发布前测试高得多。\nRachel：我会在预算会议上提出来。好，总结一下：Tom 周五前修复支付 bug，Elena 今天分享调查报告，广告的事我有消息后通知大家。谢谢各位。",
    questions: [
      {
        question: "Why has the app release been stopped?",
        options: ["The design is not finished", "A bug charged some users twice", "The app starts too slowly", "The survey results were bad"],
        answer: 1
      },
      {
        question: "What do most survey respondents say?",
        options: ["They dislike the new interface", "They want more features", "They love the interface but find the app slow to start", "They find the app too expensive"],
        answer: 2
      },
      {
        question: "Why might the startup ads stay?",
        options: ["Users asked to keep them", "They bring in money, so removing them is a business decision", "The tech team has no time to remove them", "They are required by law"],
        answer: 1
      },
      {
        question: "What is Rachel's own action item?",
        options: ["Fix the payment bug by Friday", "Share the survey report today", "Discuss the ads with the sales team", "Hire a new tester"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "release", meaning: "发布/上线" },
      { phrase: "bug", meaning: "程序错误/漏洞" },
      { phrase: "be charged twice", meaning: "被重复扣款" },
      { phrase: "jump in", meaning: "插话/插嘴" },
      { phrase: "survey", meaning: "调查" },
      { phrase: "action item", meaning: "待办事项" }
    ]
  },

  {
    id: "listen-025",
    title: "Joining a Gym",
    level: "B1",
    type: "dialogue",
    category: "health",
    script: [
      { speaker: "Trainer", text: "Hi there! You must be David. Welcome to FitZone. Did you manage to find the place okay?" },
      { speaker: "David", text: "Yeah, no problem. It's my first time in a gym, though, so I'm a bit nervous." },
      { speaker: "Trainer", text: "Don't worry, everyone starts somewhere. Did you fill in the health questionnaire online?" },
      { speaker: "David", text: "Yes, I did. I mentioned that I had a knee injury two years ago." },
      { speaker: "Trainer", text: "I saw that, thanks. We'll avoid heavy leg exercises at the beginning and see how your knee feels. Now, what's your main goal?" },
      { speaker: "David", text: "Honestly? I sit at a desk all day. I want to lose some weight and just feel less tired." },
      { speaker: "Trainer", text: "Very common, and very achievable. I'd suggest two strength sessions and one cardio class a week to start." },
      { speaker: "David", text: "Sounds reasonable. How much does a membership cost?" },
      { speaker: "Trainer", text: "The standard plan is fifty dollars a month, and it includes all group classes. There's also a twelve-month plan at forty dollars a month." },
      { speaker: "David", text: "Hmm, what if I take the standard plan first and upgrade later?" },
      { speaker: "Trainer", text: "Totally fine. Lots of members do that. The difference is just the locker room and the pool. Those are for twelve-month members only." },
      { speaker: "David", text: "I don't swim much anyway, so the standard plan is fine for now." },
      { speaker: "Trainer", text: "Great choice. Shall we start with a light warm-up today, and I'll show you five basic machines?" },
      { speaker: "David", text: "Let's do it. Thanks, Ben!" }
    ],
    translation: "教练：你好！你一定是 David。欢迎来到 FitZone。找这里还顺利吗？\nDavid：挺顺利的。不过这是我第一次进健身房，有点紧张。\n教练：别担心，每个人都是从新手开始的。你在网上填健康问卷了吗？\nDavid：填了。我提到两年前膝盖受过伤。\n教练：我看到了，谢谢。一开始我们会避免大强度的腿部训练，看看你膝盖的反应。那么，你的主要目标是什么？\nDavid：说实话？我整天坐在办公桌前。我想减掉一些体重，感觉不那么疲惫。\n教练：这很常见，也完全可以实现。我建议一开始每周两次力量训练加一节有氧课。\nDavid：听起来合理。会员费多少钱？\n教练：标准套餐是每月 50 美元，包含所有团课。还有一种 12 个月的套餐，每月 40 美元。\nDavid：嗯，如果我先办标准套餐，以后再升级呢？\n教练：完全可以。很多会员都这样。区别只是更衣柜和泳池，那两个只有 12 个月套餐会员能用。\nDavid：反正我也不怎么游泳，那就先办标准套餐。\n教练：好选择。我们今天先做点轻松的热身，然后我带你认识五台基础器械，怎么样？\nDavid：走吧。谢谢你，Ben！",
    questions: [
      {
        question: "Why does the trainer avoid heavy leg exercises at first?",
        options: ["David is a complete beginner", "David had a knee injury two years ago", "The leg machines are being repaired", "David only wants cardio classes"],
        answer: 1
      },
      {
        question: "What is David's main goal?",
        options: ["To become a professional athlete", "To prepare for a marathon", "To lose weight and feel less tired", "To build a lot of muscle quickly"],
        answer: 2
      },
      {
        question: "What can twelve-month members use that standard members cannot?",
        options: ["Group classes", "The locker room and the pool", "The basic machines", "The health questionnaire"],
        answer: 1
      },
      {
        question: "Which plan does David choose in the end?",
        options: ["The twelve-month plan", "The standard monthly plan", "A pay-per-visit pass", "A family plan"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "health questionnaire", meaning: "健康问卷" },
      { phrase: "injury", meaning: "受伤" },
      { phrase: "strength session", meaning: "力量训练" },
      { phrase: "membership", meaning: "会员资格/会籍" },
      { phrase: "upgrade", meaning: "升级" },
      { phrase: "warm-up", meaning: "热身" }
    ]
  },

  {
    id: "listen-026",
    title: "Help at the Library Research Desk",
    level: "B2",
    type: "dialogue",
    category: "education",
    script: [
      { speaker: "Librarian", text: "Good afternoon. You look like you've been staring at that screen for hours. Anything I can do to help?" },
      { speaker: "Nadia", text: "Oh, hi. Yes, please. I'm writing my master's thesis on urban beekeeping, and I've hit a wall." },
      { speaker: "Librarian", text: "Alright, urban beekeeping. What exactly are you looking for?" },
      { speaker: "Nadia", text: "I need studies from the last five years on pollination in cities, but our database only gives me papers from before 2020." },
      { speaker: "Librarian", text: "Ah, you're probably searching the general archive. For recent work, you want GreenSci. We subscribed to it last spring. Let me show you." },
      { speaker: "Nadia", text: "I didn't even know we had that. Is it available off campus?" },
      { speaker: "Librarian", text: "Yes, with your student login. Click 'Remote Access' on the library homepage and sign in with your university ID." },
      { speaker: "Nadia", text: "Brilliant. Another thing: half of my references are missing page numbers, and my supervisor keeps marking me down for it." },
      { speaker: "Librarian", text: "That's a common issue with online-first journals. Some papers don't get final page numbers until they are printed. Use the DOI instead. It's a permanent link, and our style guide accepts it." },
      { speaker: "Nadia", text: "That would save me hours. Can I book a one-to-one session with a research specialist? I still have about forty sources to sort through." },
      { speaker: "Librarian", text: "Of course. There's a slot on Thursday at two, or Friday morning. Which suits you?" },
      { speaker: "Nadia", text: "Thursday at two, please. Oh, and one last thing. Is there a limit on how many books I can borrow?" },
      { speaker: "Librarian", text: "Postgrads can borrow up to twelve books for four weeks. If someone else requests a book you have, you'll get an email asking you to return it earlier." },
      { speaker: "Nadia", text: "Understood. Thank you so much. You've been incredibly helpful." }
    ],
    translation: "图书管理员：下午好。看你已经盯着屏幕好几个小时了。有什么我能帮忙的吗？\nNadia：哦，你好。有的，请帮帮我。我在写关于城市养蜂的硕士论文，现在遇到瓶颈了。\n图书管理员：好，城市养蜂。你具体想找什么？\nNadia：我需要近五年关于城市授粉的研究，但数据库只给我 2020 年以前的论文。\n图书管理员：啊，你可能用的是综合档案库。找新文献要用 GreenSci，我们去年春天订了。我给你演示一下。\nNadia：我都不知道我们有这个库。校外能用吗？\n图书管理员：可以，用你的学生账号。在图书馆主页点 'Remote Access'，然后用学校 ID 登录。\nNadia：太好了。还有一件事：我一半的参考文献都缺页码，导师一直因此扣我的分。\n图书管理员：这是在线优先期刊的常见问题。有些论文正式印刷前没有最终页码。改用 DOI 吧，它是永久链接，我们的格式规范也认可。\nNadia：这能省我几个小时。我可以预约一次和研究专家的一对一咨询吗？我还有大约四十篇文献要整理。\n图书管理员：当然可以。周四下午两点有个时段，或者周五上午。哪个合适？\nNadia：周四下午两点，谢谢。哦，最后一个问题。借书有数量限制吗？\n图书管理员：研究生最多可以借 12 本，借期四周。如果别人预约了你手上的书，你会收到邮件要求提前归还。\nNadia：明白了。非常感谢，你帮了大忙。",
    questions: [
      {
        question: "What is Nadia's main problem when she arrives?",
        options: ["She cannot log in to her account", "Her searches only return papers from before 2020", "The library has lost her borrowed books", "Her thesis topic was rejected"],
        answer: 1
      },
      {
        question: "What does the librarian suggest for missing page numbers?",
        options: ["Leave the references out", "Ask the supervisor for an exception", "Use the DOI as a permanent link", "Cite only printed journals"],
        answer: 2
      },
      {
        question: "What can we infer about Nadia's supervisor?",
        options: ["He is careless about small details", "He is strict about citation accuracy", "He dislikes her thesis topic", "He never reads her drafts"],
        answer: 1
      },
      {
        question: "How many books can postgraduate students borrow, and for how long?",
        options: ["Eight books for two weeks", "Ten books for three weeks", "Twelve books for four weeks", "Twenty books for six weeks"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "hit a wall", meaning: "遇到瓶颈" },
      { phrase: "subscribe to", meaning: "订阅" },
      { phrase: "remote access", meaning: "远程访问" },
      { phrase: "reference", meaning: "参考文献" },
      { phrase: "style guide", meaning: "格式规范/写作规范" },
      { phrase: "one-to-one session", meaning: "一对一辅导" }
    ]
  },

  {
    id: "listen-027",
    title: "Opening a Bank Account",
    level: "B2",
    type: "dialogue",
    category: "daily life",
    script: [
      { speaker: "Clerk", text: "Good morning. How can I help you today?" },
      { speaker: "Customer", text: "Hello. I've just moved here for work, and I'd like to open a current account." },
      { speaker: "Clerk", text: "Certainly. Do you have your passport and proof of address with you? A recent utility bill or a rental contract will do." },
      { speaker: "Customer", text: "I have my passport here, and this letter from my employer. Does that count as proof of address?" },
      { speaker: "Clerk", text: "Let me see... A signed employment letter with your home address on it is acceptable, yes. That saves you a trip home." },
      { speaker: "Customer", text: "Perfect. I should mention, I'll be paid in euros, but my family back home uses dollars. Will transferring money abroad be complicated?" },
      { speaker: "Clerk", text: "Not with our international plan. A transfer to an overseas account costs eight dollars each, or you can pay twelve dollars a month for unlimited transfers." },
      { speaker: "Customer", text: "If I send money home twice a month, the plan is cheaper, right?" },
      { speaker: "Clerk", text: "Exactly. Sixteen dollars in fees versus twelve, and the plan also includes a better exchange rate. Most of our expat customers take it." },
      { speaker: "Customer", text: "Then I'll go with the plan. How long does a transfer usually take?" },
      { speaker: "Clerk", text: "One to two working days. If a transfer is urgent, we offer a same-day service, but it costs more." },
      { speaker: "Customer", text: "Good to know. One more question. Is there a minimum balance I need to keep?" },
      { speaker: "Clerk", text: "There's no minimum for the first year. After that, it's one hundred dollars, or the account fee is five dollars a month." },
      { speaker: "Customer", text: "That all sounds fair. When can I start using the account?" },
      { speaker: "Clerk", text: "The account opens today. Just sign here and here, and your debit card will arrive within a week." }
    ],
    translation: "柜员：早上好。今天有什么可以帮您？\n顾客：你好。我刚搬到这边工作，想开一个活期账户。\n柜员：没问题。您带护照和地址证明了吗？最近的水电账单或租房合同都可以。\n顾客：我带了护照，还有这封雇主出的信。这能当地址证明吗？\n柜员：我看一下……写有您家庭地址的签字雇佣信是可以的。这省得您再跑一趟了。\n顾客：太好了。我得说明一下，我的工资是欧元发的，但我家里人用美元。往国外转账会麻烦吗？\n柜员：用我们的国际汇款套餐就不麻烦。向海外账户转账每笔 8 美元，或者每月 12 美元可以不限次数转账。\n顾客：如果我每月往家里汇两次，套餐更划算，对吧？\n柜员：没错。手续费 16 美元对 12 美元，而且套餐还包含更优惠的汇率。我们大多数外籍客户都选它。\n顾客：那我就选套餐。转账一般多久到账？\n柜员：一到两个工作日。如果是紧急转账，我们有当日到账服务，但费用更高。\n顾客：了解了。再问一个问题。账户有最低余额要求吗？\n柜员：第一年没有最低余额要求。之后是 100 美元，否则账户管理费是每月 5 美元。\n顾客：听起来都挺合理。我什么时候可以开始用这个账户？\n柜员：账户今天就能开通。在这里和这里签字就行，借记卡一周内寄到。",
    questions: [
      {
        question: "What documents does the customer provide?",
        options: ["A passport and a utility bill", "A passport and a letter from his employer", "A rental contract and a photo", "Only his work ID card"],
        answer: 1
      },
      {
        question: "Why does the customer choose the international plan?",
        options: ["He sends money home twice a month, so it works out cheaper", "It has no monthly fee at all", "It comes with a free credit card", "His company pays for the plan"],
        answer: 0
      },
      {
        question: "How long does a standard international transfer take?",
        options: ["The same day", "One to two working days", "Three to five working days", "About a week"],
        answer: 1
      },
      {
        question: "What happens to the minimum balance requirement after the first year?",
        options: ["It disappears completely", "It becomes one hundred dollars, or the fee is five dollars a month", "It doubles to two hundred dollars", "It applies only to students"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "current account", meaning: "活期账户" },
      { phrase: "proof of address", meaning: "地址证明" },
      { phrase: "utility bill", meaning: "水电煤账单" },
      { phrase: "transfer", meaning: "转账/汇款" },
      { phrase: "exchange rate", meaning: "汇率" },
      { phrase: "minimum balance", meaning: "最低余额" }
    ]
  },

  {
    id: "listen-028",
    title: "Buying a Used Car",
    level: "B2",
    type: "dialogue",
    category: "daily life",
    script: [
      { speaker: "Dealer", text: "Morning! You're here about the blue hatchback, I guess? It's one of our most popular cars." },
      { speaker: "Grace", text: "That's right. The listing said it's a 2019 model with forty thousand kilometers?" },
      { speaker: "Dealer", text: "Exactly. One owner, full service history, and I can show you the records right now." },
      { speaker: "Grace", text: "Please do. I've been told to always check the service book... Everything looks complete. Has it ever been in an accident?" },
      { speaker: "Dealer", text: "There was a minor scratch on the rear door two years ago. It's in the report, and it was properly repaired. Nothing structural." },
      { speaker: "Grace", text: "Honest answer, I appreciate that. Can I take it for a test drive?" },
      { speaker: "Dealer", text: "Of course. Grab a seat. Your license is on file from your booking, so we're good to go." },
      { speaker: "Grace", text: "The drive feels smooth, but I noticed a strange smell inside, a bit like petrol." },
      { speaker: "Dealer", text: "Good nose. That's a worn fuel seal. It's a cheap fix, and we'll replace it before you buy if you decide to go ahead." },
      { speaker: "Grace", text: "And the tires?" },
      { speaker: "Dealer", text: "Two are new. The other two will need replacing within a year, so I can knock three hundred off the price to cover them." },
      { speaker: "Grace", text: "Make it four hundred and include new floor mats, and I'll sign today." },
      { speaker: "Dealer", text: "You drive a hard bargain, but... alright, four hundred and the mats. Deal?" },
      { speaker: "Grace", text: "Deal. Can we do the paperwork this afternoon? I'd like to drive it home before the weekend." }
    ],
    translation: "车商：早上好！您是来看那辆蓝色两厢车的吧？它是我们这里最受欢迎的车之一。\nGrace：对。广告上说是 2019 款，跑了四万公里？\n车商：没错。一手车，保养记录齐全，我现在就可以把记录给您看。\nGrace：请给我看看。别人告诉我一定要查保养手册……看起来都很完整。它出过事故吗？\n车商：两年前后车门有过一道小刮痕。报告里有记录，而且修得很到位。不是结构性损伤。\nGrace：回答得很坦率，我很欣赏。我可以试驾一下吗？\n车商：当然。请坐。预约时您的驾照已经登记过，我们可以出发了。\nGrace：开起来很平顺，但我注意到车里有一股奇怪的气味，有点像汽油味。\n车商：鼻子真灵。那是油封老化了。修起来很便宜，如果您决定买，我们交车前会换掉它。\nGrace：那轮胎呢？\n车商：两条是新的。另外两条一年内需要更换，所以我可以在价格上减 300 来覆盖这笔费用。\nGrace：减 400，再送新的脚垫，我今天就可以签字。\n车商：您可真会砍价，不过……好吧，减 400 再送脚垫。成交？\nGrace：成交。我们今天下午可以办手续吗？我想在周末前把它开回家。",
    questions: [
      {
        question: "What does Grace check first before the test drive?",
        options: ["The price list", "The service records", "The insurance papers", "The sound system"],
        answer: 1
      },
      {
        question: "What does the dealer admit about the car?",
        options: ["It had a serious engine failure", "It was once stolen", "It had a minor scratch that was properly repaired", "It has no service history"],
        answer: 2
      },
      {
        question: "What causes the strange smell inside the car?",
        options: ["Old cigarettes", "A worn fuel seal", "Spoiled food under a seat", "A broken air conditioner"],
        answer: 1
      },
      {
        question: "How does the negotiation end?",
        options: ["Grace pays the full asking price", "The dealer refuses any discount", "Grace decides not to buy the car", "Grace gets four hundred off plus new floor mats"],
        answer: 3
      }
    ],
    keyPhrases: [
      { phrase: "used car", meaning: "二手车" },
      { phrase: "service history", meaning: "保养记录" },
      { phrase: "test drive", meaning: "试驾" },
      { phrase: "structural", meaning: "结构性的" },
      { phrase: "knock off", meaning: "减掉（价格）" },
      { phrase: "drive a hard bargain", meaning: "狠狠砍价/很会谈价" }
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
    translation: "上周末，我去了一家位于市中心的新开意大利餐厅，名叫“Bella Vista”。我听说过很多关于它的好评，所以很兴奋地去尝试了一下。这家餐厅氛围温馨，灯光温暖，家具是木质的。\n作为前菜，我点了经典的凯撒沙拉，新鲜美味。面包丁烤得恰到好处，调味汁的味道也刚刚好。我的朋友尝了蘑菇汤，她说汤浓郁醇厚。\n主菜我点了海鲜意面，里面有虾和蛤蜊。意面煮得恰到好处（有嚼劲），酱汁也非常棒。我的朋友点了烤三文鱼，鲜嫩可口，调味得当。我们都一致认为食物质量非常好。\n服务友好周到。我们的服务员给出了有用的建议，并且经常过来查看我们的情况。以这样的品质来说价格合理。总的来说，我绝对会向任何寻找正宗意大利美食的人推荐Bella Vista。我给它五星中的四星。",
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
    translation: "想象这样一个世界：每个孩子一生都在问“为什么”。这个简单的问题推动了人类最伟大的发现。从牛顿的苹果到爱因斯坦的相对论，好奇心一直是进步的动力。\n研究表明，好奇的人学得更快、更适应变化、生活也更充实。哈佛大学的一项研究发现，在解决问题任务中，高好奇心个体的表现明显优于低好奇心个体。\n然而，我们的教育体系常常无意中压制了好奇心。我们教学生记忆答案而不是提出问题。标准化测试奖励从众而非创造力。当学生进入大学时，许多人已经失去了天然的惊奇感。\n那么我们如何重新点燃好奇心呢？首先，拥抱不确定性。不要害怕说“我不知道”。其次，丰富你的经历。阅读专业以外的书籍，与不同背景的人交流，去从未去过的地方。第三，练习提出更好的问题。不要问“什么”，而要问“为什么”和“怎样”。\n记住：每个专家曾经都是一个拒绝停止提问的初学者。你的好奇心不是弱点；它是你的超能力。培养它，它将以你无法想象的方式改变你的生活。",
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
    translation: "在中国和美国长期生活过之后，我观察到了日常沟通方式中迷人的差异。这些差异无所谓好坏；它们只是反映了不同的文化价值观和社会规范。\n在西方文化中，尤其是美国文化中，直接性在沟通中通常受到重视。人们倾向于公开表达自己的意见，并欣赏直截了当的反馈。直接说“不”通常是可以接受的，并不被认为是不礼貌的。相比之下，包括中国文化在内的许多东方文化更重视和谐和保全面子。\n这种差异表现在各个方面。例如，在接受赞美时，美国人可能只是说声“谢谢”并优雅地接受。然而，中国人可能会用谦虚的方式回避赞美，比如说“不不，我还有很多要学的”。\n另一个显著的差异在于个人空间的概念。美国人在交谈时通常会保持更多的身体距离，而来自拉丁美洲和中东文化的人往往会站得更近。两种方式本质上都没有对错；理解这些差异有助于避免误解。\n在我们日益全球化的世界中，文化智力正变得与传统智力一样重要。最成功的个人和组织是那些能够以同理心和开放态度应对文化差异的人。与其判断一种文化优于另一种，我们应该庆祝多样性，将其视为集体力量和创新的源泉。",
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
  },

  // --- 2026-11 扩充批次：A2/B1/B2 听写（listen-029 起；每段 25-45 词，语法完整、常用词为主）---

  {
    id: "listen-029",
    title: "Cooking Dinner for Friends",
    level: "A2",
    type: "dictation",
    category: "food & dining",
    script: [
      { speaker: "Narrator", text: "Last Saturday, I invited two friends over for dinner. I wanted to cook something special, so I chose a simple chicken and rice dish from a cooking video I watched the day before." },
      { speaker: "Narrator", text: "First, I cut the chicken into small pieces and fried it with onions and garlic. Then I added rice, vegetables, and some soy sauce. The kitchen smelled wonderful, and I felt quite proud of myself." },
      { speaker: "Narrator", text: "When my friends arrived, the food was almost ready. We ate together, talked about our week, and laughed a lot. They asked for the recipe, and I promised to send it to them." }
    ],
    translation: "上周六，我邀请了两位朋友来家里吃晚饭。我想做点特别的，所以选了一道简单的鸡肉盖饭，做法来自我前一天看的一个烹饪视频。\n首先，我把鸡肉切成小块，和洋葱、大蒜一起炒。然后加入米饭、蔬菜和一些酱油。厨房里香气扑鼻，我为自己感到挺自豪。\n朋友们到的时候，饭菜差不多做好了。我们一起吃饭，聊了聊这一周的事，笑了很多。他们要菜谱，我答应发给他们。",
    questions: [
      {
        question: "What did the speaker cook?",
        options: ["Fish and chips", "Chicken and rice", "Beef noodles", "Vegetable soup"],
        answer: 1
      },
      {
        question: "Where did the speaker get the recipe?",
        options: ["From a cookbook", "From a friend", "From a cooking video", "From a restaurant menu"],
        answer: 2
      },
      {
        question: "How did the speaker feel while cooking?",
        options: ["Nervous", "Proud", "Angry", "Bored"],
        answer: 1
      },
      {
        question: "What did the friends do at the end?",
        options: ["They paid for the meal", "They asked for the recipe", "They washed the dishes", "They invited the speaker out"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "invite somebody over", meaning: "邀请某人来家里" },
      { phrase: "cut into pieces", meaning: "切成小块" },
      { phrase: "soy sauce", meaning: "酱油" },
      { phrase: "smell wonderful", meaning: "闻起来很香" },
      { phrase: "recipe", meaning: "菜谱/食谱" }
    ]
  },

  {
    id: "listen-030",
    title: "My Hobby: Photography",
    level: "A2",
    type: "dictation",
    category: "personal",
    script: [
      { speaker: "Speaker", text: "I started taking photos three years ago when my uncle gave me his old camera. At first, I only took pictures of my cat, but soon I was photographing everything in my neighborhood." },
      { speaker: "Speaker", text: "Every weekend, I walk around the city with my camera. I love taking pictures of old buildings, street markets, and people laughing. My favorite photo shows an old man feeding birds at sunrise." },
      { speaker: "Speaker", text: "Last month, two of my photos were shown in a small exhibition at my school. My classmates were surprised, and my teacher asked me to teach a photo club next term. I can't wait." }
    ],
    translation: "我三年前开始摄影，当时叔叔把他那台旧相机送给了我。一开始，我只拍我的猫，但很快我就开始拍社区里的一切。\n每个周末，我都带着相机在城里走走拍拍。我喜欢拍老建筑、街边市场，还有大笑的人们。我最喜欢的一张照片，是一位老人在日出时喂鸟。\n上个月，我的两张照片在学校的一个小型展览上展出了。同学们都很惊讶，老师请我下学期教一个摄影社团。我已经等不及了。",
    questions: [
      {
        question: "Who gave the speaker the first camera?",
        options: ["Her father", "Her uncle", "Her teacher", "Her grandfather"],
        answer: 1
      },
      {
        question: "What does the speaker like to photograph most?",
        options: ["Sports games", "Wild animals in forests", "Old buildings, markets, and people", "Famous mountains"],
        answer: 2
      },
      {
        question: "What happened last month?",
        options: ["The speaker sold a photo to a magazine", "The speaker bought a new camera", "Two photos were shown in a school exhibition", "The speaker visited an art museum"],
        answer: 2
      },
      {
        question: "What will the speaker do next term?",
        options: ["Study abroad", "Join a basketball club", "Teach a photo club", "Stop taking photos"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "take pictures of", meaning: "拍……的照片" },
      { phrase: "neighborhood", meaning: "社区/街坊" },
      { phrase: "street market", meaning: "街边市场" },
      { phrase: "at sunrise", meaning: "在日出时" },
      { phrase: "exhibition", meaning: "展览" }
    ]
  },

  {
    id: "listen-031",
    title: "Learning to Save Money",
    level: "A2",
    type: "dictation",
    category: "daily life",
    script: [
      { speaker: "Speaker", text: "Last month, I looked at my bank app and realized I had almost no money left. I decided it was time to change my spending habits and start saving." },
      { speaker: "Speaker", text: "First, I stopped buying coffee every morning and made it at home instead. I also started cooking dinner instead of ordering food online. Each week, I wrote down everything I spent." },
      { speaker: "Speaker", text: "After two months, I saved three hundred dollars. It wasn't easy, but seeing the number grow made me happy. Next, I plan to open a savings account and put money in it every month." }
    ],
    translation: "上个月，我看了一眼银行应用，发现自己几乎没剩什么钱了。我决定是时候改变消费习惯，开始存钱了。\n首先，我不再每天早上买咖啡，而是自己在家里做。我也开始自己做晚饭，不再网上点外卖。每周我都把花的每一笔钱记下来。\n两个月后，我存下了三百美元。这并不容易，但看着数字增长让我很开心。下一步，我打算开一个储蓄账户，每个月往里面存钱。",
    questions: [
      {
        question: "What problem did the speaker notice last month?",
        options: ["He lost his wallet", "He had almost no money left", "His bank app stopped working", "His rent increased a lot"],
        answer: 1
      },
      {
        question: "Which is NOT one of the speaker's changes?",
        options: ["Making coffee at home", "Cooking dinner himself", "Writing down his spending", "Taking a second job"],
        answer: 3
      },
      {
        question: "How much money did the speaker save after two months?",
        options: ["One hundred dollars", "Two hundred dollars", "Three hundred dollars", "Five hundred dollars"],
        answer: 2
      },
      {
        question: "What does the speaker plan to do next?",
        options: ["Buy a new phone", "Open a savings account", "Stop saving money", "Ask his parents for help"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "spending habits", meaning: "消费习惯" },
      { phrase: "instead of", meaning: "而不是/代替" },
      { phrase: "write down", meaning: "写下/记下" },
      { phrase: "savings account", meaning: "储蓄账户" },
      { phrase: "save money", meaning: "存钱/省钱" }
    ]
  },

  {
    id: "listen-032",
    title: "Podcast: Tips for Speaking English",
    level: "B1",
    type: "dictation",
    category: "education",
    script: [
      { speaker: "Host", text: "Welcome to today's episode. Many listeners write to us with the same question: why do I understand English, but can't speak it? Today we share three practical tips that really work." },
      { speaker: "Host", text: "Tip one: stop translating every word in your head. Instead, try to think in simple English sentences during the day. It feels strange at first, but your brain gets faster with practice." },
      { speaker: "Host", text: "Tip two: record yourself speaking for two minutes every day. Choose a topic you enjoy, like food or football. When you listen to the recording, you will notice mistakes you never heard before." },
      { speaker: "Host", text: "Tip three: find a speaking partner and set a fixed time to talk. Our listeners who practice with a partner improve twice as fast as those who study alone. Good luck, and keep going!" }
    ],
    translation: "欢迎收听本期节目。很多听众给我们来信，问的都是同一个问题：为什么我听得懂英语，却说不出来？今天我们分享三个真正有效的实用技巧。\n技巧一：别在脑子里逐词翻译。试着在白天用简单的英语句子来思考。一开始会觉得很别扭，但练得多了，你的大脑会越来越快。\n技巧二：每天录两分钟自己说英语。选一个你喜欢的话题，比如美食或足球。回听录音时，你会发现自己以前从没注意到的错误。\n技巧三：找一个口语搭档，固定时间一起练。和我们那些有搭档练习的听众相比——他们进步的速度是独自学习者的两倍。祝你好运，坚持下去！",
    questions: [
      {
        question: "What problem do many listeners mention?",
        options: ["They can't read English news", "They understand English but can't speak it", "They forget grammar rules", "They have no time to study"],
        answer: 1
      },
      {
        question: "What does tip one suggest?",
        options: ["Translate every word carefully", "Think in simple English sentences", "Memorize long word lists", "Avoid difficult topics"],
        answer: 1
      },
      {
        question: "Why should learners record themselves?",
        options: ["To share videos online", "To hear their own mistakes", "To practice listening to music", "To prepare for exams"],
        answer: 1
      },
      {
        question: "According to the podcast, learners who practice with a partner improve...",
        options: ["slowly but steadily", "twice as fast as those who study alone", "only in writing", "only before tests"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "practical tips", meaning: "实用技巧" },
      { phrase: "translate in your head", meaning: "在脑子里翻译" },
      { phrase: "record yourself", meaning: "给自己录音" },
      { phrase: "speaking partner", meaning: "口语搭档" },
      { phrase: "keep going", meaning: "坚持下去" }
    ]
  },

  {
    id: "listen-033",
    title: "A Career Change Story",
    level: "B1",
    type: "dictation",
    category: "work & career",
    script: [
      { speaker: "Narrator", text: "Five years ago, Emma worked as an accountant in a big company. Her salary was good, but she sat in front of numbers all day and went home feeling empty every evening." },
      { speaker: "Narrator", text: "One weekend, she helped her neighbor's daughter with math homework. The girl's eyes lit up when she finally understood, and Emma felt something she had never felt in her office." },
      { speaker: "Narrator", text: "That night, Emma searched for teaching courses online. For two years, she studied in the evenings and on weekends while keeping her day job. It was tiring, but she never thought about giving up." },
      { speaker: "Narrator", text: "Today, Emma teaches math at a middle school. She earns less than before, but she says the smile on a student's face is worth more than any paycheck. Her only regret is not starting sooner." }
    ],
    translation: "五年前，Emma 在一家大公司做会计。薪水不错，但她整天面对着数字，每天晚上回家都觉得心里空落落的。\n一个周末，她帮邻居的女儿辅导数学作业。当那个女孩终于弄懂时，眼睛一下子亮了起来，Emma 体会到了一种她在办公室里从未有过的感觉。\n那天晚上，Emma 在网上搜索教学课程。两年时间里，她一边保住白天的工作，一边在晚上和周末学习。虽然很累，但她从没想过放弃。\n如今，Emma 在一所中学教数学。她挣得比以前少了，但她说，学生脸上的笑容比任何工资单都珍贵。她唯一的遗憾是没有早点开始。",
    questions: [
      {
        question: "What was Emma's first job?",
        options: ["Teacher", "Accountant", "Nurse", "Shop assistant"],
        answer: 1
      },
      {
        question: "What made Emma consider teaching?",
        options: ["A TV program about schools", "Helping her neighbor's daughter with math", "A pay cut at her company", "Her friend's advice"],
        answer: 1
      },
      {
        question: "How did Emma prepare for her new career?",
        options: ["She quit her job immediately", "She studied evenings and weekends for two years", "She moved to another city", "She borrowed money for university"],
        answer: 1
      },
      {
        question: "What is Emma's only regret?",
        options: ["Choosing math instead of English", "Earning less money than before", "Not starting her change sooner", "Working too many hours now"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "accountant", meaning: "会计" },
      { phrase: "eyes lit up", meaning: "眼睛亮了起来" },
      { phrase: "day job", meaning: "白天的主业工作" },
      { phrase: "give up", meaning: "放弃" },
      { phrase: "paycheck", meaning: "工资/薪水" },
      { phrase: "regret", meaning: "遗憾/后悔" }
    ]
  },

  {
    id: "listen-034",
    title: "Community News: Riverside Clean-up Day",
    level: "B1",
    type: "dictation",
    category: "current events",
    script: [
      { speaker: "Reporter", text: "Here is some good news from our community. Last Saturday, more than two hundred volunteers joined the Riverside Clean-up Day, the largest environmental event in our town this year." },
      { speaker: "Reporter", text: "Volunteers of all ages collected rubbish along the river, planted three hundred young trees, and painted a long wall near the playground. Local restaurants offered free lunches to everyone who took part." },
      { speaker: "Reporter", text: "The event was organized by a student club from Greenfield High School. Their leader, seventeen-year-old Amy Zhao, said the idea started as a small school project and grew on social media." },
      { speaker: "Reporter", text: "The city government has promised to hold the clean-up twice a year from now on. Anyone who wants to join the next event can sign up on the community website or at the town hall." }
    ],
    translation: "本社区传来一则好消息。上周六，两百多名志愿者参加了河畔清洁日——这是我市今年规模最大的环保活动。\n不同年龄段的志愿者沿河捡拾垃圾，种下了三百棵小树苗，还粉刷了游乐场附近的一面长墙。本地餐馆为所有参与者提供了免费午餐。\n此次活动由 Greenfield 高中的一个学生社团组织。社团负责人、17 岁的 Amy Zhao 说，这个想法最初只是一个小小的学校项目，后来在社交媒体上传开了。\n市政府承诺今后每年举办两次清洁活动。想参加下次活动的市民，可以在社区网站或市政厅报名。",
    questions: [
      {
        question: "How many volunteers joined the Clean-up Day?",
        options: ["About fifty", "About one hundred", "More than two hundred", "More than a thousand"],
        answer: 2
      },
      {
        question: "Which activity is NOT mentioned?",
        options: ["Collecting rubbish", "Planting young trees", "Painting a wall", "Building a new bridge"],
        answer: 3
      },
      {
        question: "Who organized the event?",
        options: ["The city government", "A student club from Greenfield High School", "Local restaurant owners", "A national charity"],
        answer: 1
      },
      {
        question: "How often will the clean-up be held from now on?",
        options: ["Once a year", "Twice a year", "Every month", "Every weekend"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "volunteer", meaning: "志愿者" },
      { phrase: "clean-up", meaning: "清洁活动" },
      { phrase: "take part", meaning: "参加" },
      { phrase: "organize", meaning: "组织" },
      { phrase: "sign up", meaning: "报名" }
    ]
  },

  {
    id: "listen-035",
    title: "Mini Lecture: The Science of Sleep",
    level: "B2",
    type: "dictation",
    category: "education",
    script: [
      { speaker: "Professor", text: "Most adults know they should sleep seven to nine hours a night, yet one in three people regularly sleeps less. What many consider a harmless habit is, in fact, a slow tax on the brain." },
      { speaker: "Professor", text: "During deep sleep, the brain does not simply rest. It clears out waste proteins, strengthens the memories you formed during the day, and resets the emotional systems that keep your mood stable." },
      { speaker: "Professor", text: "Research suggests that a single week of sleeping only six hours reduces attention to levels similar to a person who has stayed awake all night, even though the short sleeper feels only slightly tired." },
      { speaker: "Professor", text: "The good news is that sleep responds to routine. Going to bed at the same time, keeping the bedroom dark and cool, and avoiding screens before bed can restore healthy sleep within a few weeks." }
    ],
    translation: "大多数成年人都知道每晚应睡七到九小时，但仍有三分之一的人长期睡眠不足。许多人认为这无害，实际上这是对大脑的一种慢性消耗。\n在深度睡眠中，大脑并不只是休息。它会清除废弃蛋白、巩固你白天形成的记忆，并重置那些让情绪保持稳定的情感系统。\n研究表明，仅一周每晚只睡六小时，注意力就会下降到与彻夜未眠的人相当的水平——尽管睡眠不足者自己只觉得有点累。\n好消息是，睡眠对规律作息反应良好。固定就寝时间、保持卧室黑暗凉爽、睡前远离屏幕，几周内就能恢复健康的睡眠。",
    questions: [
      {
        question: "According to the passage, how many hours of sleep should most adults get?",
        options: ["Five to six", "Six to seven", "Seven to nine", "Nine to eleven"],
        answer: 2
      },
      {
        question: "Which of the following happens during deep sleep?",
        options: ["The brain stops all activity", "The brain clears waste and strengthens memories", "The body forgets the day's events", "Muscles grow weaker"],
        answer: 1
      },
      {
        question: "What does research show about sleeping six hours for a week?",
        options: ["Attention drops to near all-night-wakefulness levels", "Memory becomes perfect", "People feel extremely tired", "The brain needs less rest"],
        answer: 0
      },
      {
        question: "Which habit is suggested to improve sleep?",
        options: ["Exercising right before bed", "Drinking coffee in the evening", "Keeping a regular bedtime and avoiding screens", "Watching TV until falling asleep"],
        answer: 2
      }
    ],
    keyPhrases: [
      { phrase: "regularly", meaning: "经常性地/定期地" },
      { phrase: "harmless", meaning: "无害的" },
      { phrase: "deep sleep", meaning: "深度睡眠" },
      { phrase: "strengthen memories", meaning: "巩固记忆" },
      { phrase: "routine", meaning: "惯例/规律作息" }
    ]
  },

  {
    id: "listen-036",
    title: "Lecture: Smart Cities, Technology with a Purpose",
    level: "B2",
    type: "dictation",
    category: "technology",
    script: [
      { speaker: "Professor", text: "Around the world, cities are experimenting with 'smart' technology: sensors that measure traffic, streetlights that dim when nobody is near, and apps that report a broken water pipe in seconds." },
      { speaker: "Professor", text: "Supporters point to real results. In cities that use smart traffic lights, average travel time has fallen by up to twenty percent, and energy use has dropped because lighting adapts to real needs." },
      { speaker: "Professor", text: "Critics, however, warn that the same sensors collect enormous amounts of personal data. Without clear rules about who owns that information and how it is used, smart cities could become convenient places to watch." },
      { speaker: "Professor", text: "The lesson from early projects is clear: technology should follow a question, not the other way round. A city that asks 'what problem are we solving?' before buying sensors will waste far less money." }
    ],
    translation: "世界各地的城市都在试验“智能”技术：测量车流的传感器、无人靠近时会自动调暗的路灯，以及几秒钟内就能上报水管爆裂的应用程序。\n支持者拿出了实实在在的成果。在使用智能红绿灯的城市，平均出行时间下降了最多 20%；由于照明按实际需求调节，能源消耗也降低了。\n然而，批评者警告说，同样的传感器会收集大量个人数据。如果对数据的归属和使用缺乏明确规则，智能城市可能变成方便监控的地方。\n早期项目的教训很清楚：技术应该服务于问题，而不是反过来。一座城市在购买传感器之前先问“我们要解决什么问题”，就能少浪费很多钱。",
    questions: [
      {
        question: "Which example of smart city technology is NOT mentioned?",
        options: ["Sensors measuring traffic", "Streetlights that dim automatically", "Apps reporting broken pipes", "Robots cleaning the streets"],
        answer: 3
      },
      {
        question: "What results do supporters point to?",
        options: ["Lower taxes and rents", "Shorter travel time and lower energy use", "Fewer cars on the roads at all", "More jobs for engineers"],
        answer: 1
      },
      {
        question: "What is the critics' main concern?",
        options: ["Smart technology costs too much", "The technology breaks too often", "Sensors collect large amounts of personal data", "Cities will become too crowded"],
        answer: 2
      },
      {
        question: "What lesson does the passage draw from early projects?",
        options: ["Buy the newest sensors first", "Cities should ask what problem they are solving before buying technology", "Governments should ban smart cities", "Data collection should be unlimited"],
        answer: 1
      }
    ],
    keyPhrases: [
      { phrase: "experiment with", meaning: "试验/尝试" },
      { phrase: "sensor", meaning: "传感器" },
      { phrase: "adapt to", meaning: "适应/根据……调节" },
      { phrase: "personal data", meaning: "个人数据" },
      { phrase: "the other way round", meaning: "反过来/相反" }
    ]
  }
];
