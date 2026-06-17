var socialScenarios = [
  // ============================================================
  // A1 Level - Beginner Social Scenarios (3 dialogues)
  // ============================================================

  {
    id: "social-001",
    title: "Making a New Friend",
    description: "Two people meet at a community event and start a friendship.",
    level: "A1",
    category: "making friends",
    characters: [
      { name: "Person A", role: "Person at social event" },
      { name: "Person B", role: "New person to meet" }
    ],
    dialogue: [
      { speaker: "Person A", text: "Hi there! I noticed you are reading the same book as me - 'The Alchemist.' It is one of my favorites!" },
      { speaker: "Person B", text: "Oh, hello! Yes, I just started it yesterday. My friend recommended it to me. Have you read it before?" },
      { speaker: "Person A", text: "Yes, I have read it twice! I love the message about following your dreams. What do you think of it so far?" },
      { speaker: "Person B", text: "I am only on chapter three, but I already like the writing style. It is simple but meaningful." },
      { speaker: "Person A", text: "Exactly! Coelho writes in a way that is easy to understand but makes you think deeply. By the way, my name is Maria. What is your name?" },
      { speaker: "Person B", text: "I am Tom. Nice to meet you, Maria. Do you come to this book club often?" },
      { speaker: "Person A", text: "This is actually my first time here. My sister brought me along. How about you?" },
      { speaker: "Person B", text: "Same! My coworker invited me. It is nice to meet someone new. Maybe we can talk about the book together after we both finish reading it?" },
      { speaker: "Person A", text: "That would be great! Here is my phone number. Text me anytime." },
      { speaker: "Person B", text: "Thank you! I will definitely text you. It was lovely meeting you, Maria!" }
    ],
    vocabulary: [
      { word: "recommend", meaning: "推荐" },
      { word: "meaningful", meaning: "有意义的" },
      { word: "book club", meaning: "读书俱乐部" },
      { word: "invite", meaning: "邀请" },
      { word: "lovely", meaning: "可爱的/美好的" }
    ],
    culturalNotes: "Making friends as an adult requires more initiative than in childhood. Common friendship-forming contexts include shared interests (hobbies, classes, clubs), repeated exposure (workplace, regular events), and mutual friends. Key skills: showing genuine interest in others, being a good listener, following up after initial meetings, and being vulnerable enough to share about yourself."
  },

  {
    id: "social-002",
    title: "Inviting Someone to Hang Out",
    description: "A person invites a new acquaintance to spend time together.",
    level: "A1",
    category: "social invitations",
    characters: [
      { name: "Inviter", role: "Person making invitation" },
      { name: "Invitee", role: "Person receiving invitation" }
    ],
    dialogue: [
      { speaker: "Inviter", text: "Hey! Are you free this Saturday afternoon? I was thinking maybe we could go get some coffee and walk around the park." },
      { speaker: "Invitee", text: "Saturday afternoon? Let me think... Yes, I am free! That sounds fun." },
      { speaker: "Inviter", text: "Great! There is a really nice cafe near Central Park that has amazing pastries. Do you like coffee, or would you prefer something else?" },
      { speaker: "Invitee", text: "I love coffee! And I also love pastries. What time works for you?" },
      { speaker: "Inviter", text: "How about two o'clock? We can spend an hour or two just chatting and enjoying the weather if it is nice." },
      { speaker: "Invitee", text: "Two o'clock is perfect. Should I bring anything?" },
      { speaker: "Inviter", text: "No need to bring anything! Just yourself. Oh, and dress comfortably since we might walk around a bit." },
      { speaker: "Invitee", text: "Sounds good. I am looking forward to it! See you Saturday at two." },
      { speaker: "Inviter", text: "See you then! It is going to be nice." }
    ],
    vocabulary: [
      { word: "hang out", meaning: "闲逛/聚在一起" },
      { word: "pastries", meaning: "糕点" },
      { word: "comfortably", meaning: "舒适地" },
      { word: "looking forward to", meaning: "期待" }
    ],
    culturalNotes: "Social invitation norms vary culturally. In some cultures (US, Australia), casual invitations ('let's hang out sometime') are common and low-pressure. In others (Japan, Germany), plans are typically made further in advance with more specificity. Accepting or declining gracefully matters: 'I'd love to, but I already have plans' is better than a vague 'maybe' if you mean no."
  },

  {
    id: "social-003",
    title: "Small Talk at a Party",
    description: "Two guests make conversation at a house party.",
    level: "A1",
    category: "small talk",
    characters: [
      { name: "Guest A", role: "Party guest" },
      { name: "Guest B", role: "Another party guest" }
    ],
    dialogue: [
      { speaker: "Guest A", text: "The food here is delicious! Have you tried the chocolate cake yet?" },
      { speaker: "Guest B", text: "Not yet, but everyone keeps talking about it. I should go get a piece soon!" },
      { speaker: "Guest A", text: "You definitely should. So, how do you know the host? Are you a friend from work or college?" },
      { speaker: "Guest B", text: "We used to work together at a marketing agency about three years ago. Now I work at a tech startup. How about you?" },
      { speaker: "Guest A", text: "Sarah and I were college roommates. We have been friends for over ten years now. It is amazing how time flies!" },
      { speaker: "Guest B", text: "That is wonderful. Long friendships are special. The music tonight is pretty good too, don't you think?" },
      { speaker: "Guest A", text: "Yes! I love this band. They played at a festival I went to last summer. Do you like live music?" },
      { speaker: "Guest B", text: "I love it! I try to go to concerts whenever I can. Actually, there is a great jazz club downtown that I visit often. You should come sometime!" },
      { speaker: "Guest A", text: "That sounds amazing! I have never been to a real jazz club. Maybe we could go together sometime?" }
    ],
    vocabulary: [
      { word: "small talk", meaning: "闲聊/寒暄" },
      { word: "host", meaning: "主人/东道主" },
      { word: "roommate", meaning: "室友" },
      { word: "time flies", meaning: "时光飞逝" },
      { word: "festival", meaning: "音乐节/节日" },
      { word: "concerts", meaning: "音乐会" }
    ],
    culturalNotes: "Small talk serves important social functions: building rapport, establishing common ground, and signaling friendliness. Common topics: weather, food/drink at the event, the host/occasion, entertainment, light personal questions (work, hobbies). Topics to avoid initially: politics, religion, money, health problems, controversial issues. In many cultures, silence between strangers is uncomfortable; small talk fills that space."
  },

  // ============================================================
  // A2 Level - Elementary Social Scenarios (3 dialogues)
  // ============================================================

  {
    id: "social-004",
    title: "First Date Conversation",
    description: "Two people on their first date get to know each other.",
    level: "A2",
    category: "dating",
    characters: [
      { name: "Date A", role: "Person on first date" },
      { name: "Date B", role: "Other person on first date" }
    ],
    dialogue: [
      { speaker: "Date A", text: "I am really glad we finally met in person. Our messages were fun, but it is so much nicer talking face to face." },
      { speaker: "Date B", text: "I agree completely! I was a little nervous before coming here, but you put me at ease right away. This restaurant has such a cozy atmosphere." },
      { speaker: "Date A", text: "I chose it because I remembered you mentioned liking Italian food. Have you ever been to Italy?" },
      { speaker: "Date B", text: "Yes! I spent a semester studying abroad in Florence during university. It was one of the best experiences of my life. The food, the art, the people... everything was incredible." },
      { speaker: "Date A", text: "That sounds amazing! I have always wanted to travel through Europe. Which place was your favorite besides Florence?" },
      { speaker: "Date B", text: "Probably Cinque Terre - these five colorful villages on the Italian coast. We hiked between them, and the views were breathtaking. What about you? What is the most memorable trip you have taken?" },
      { speaker: "Date A", text: "Hmm, that is a tough question. I think my trip to Japan last year stands out. I went alone, which was scary at first, but I met so many interesting people and learned so much about myself." },
      { speaker: "Date B", text: "Traveling solo takes courage. I admire that. What did you enjoy most about Japan?" },
      { speaker: "Date A", text: "The combination of ancient tradition and cutting-edge modernity. One moment you are in a thousand-year-old temple, the next you are in a robot restaurant in Tokyo. It was mind-opening." },
      { speaker: "Date B", text: "I love how passionate you sound when you talk about travel. It is attractive when someone lights up talking about something they love." }
    ],
    vocabulary: [
      { word: "put someone at ease", meaning: "使某人放松" },
      { word: "cozy atmosphere", meaning: "温馨的氛围" },
      { word: "study abroad", meaning: "出国留学" },
      { word: "breathtaking", meaning: "令人惊叹的" },
      { word: "solo travel", meaning: "独自旅行" },
      { word: "courage", meaning: "勇气" },
      { word: "cutting-edge", meaning: "前沿的" },
      { word: "mind-opening", meaning: "开阔眼界的" }
    ],
    culturalNotes: "Dating norms vary enormously across cultures. In Western contexts, first dates typically involve getting to know each other through conversation over a meal, drink, or activity. Good first date practices: choose a comfortable public setting, ask open-ended questions, listen actively, be authentic, avoid controversial topics, and keep expectations reasonable. Red flags to watch for: rudeness to service staff, excessive phone use, talking only about oneself."
  },

  {
    id: "social-005",
    title: "Apologizing to a Friend",
    description: "A person apologizes to a friend after a misunderstanding.",
    level: "A2",
    category: "friendship",
    characters: [
      { name: "Friend A", role: "Person who made a mistake" },
      { name: "Friend B", role: "Friend who was hurt" }
    ],
    dialogue: [
      { speaker: "Friend A", text: "Hey, can we talk for a minute? I have been wanting to speak with you about what happened at Sarah's party last weekend." },
      { speaker: "Friend B", text: "Sure. I have been thinking about it too." },
      { speaker: "Friend A", text: "First, I want to sincerely apologize for what I said. When I made that comment about your presentation in front of everyone, it was thoughtless and embarrassing for you. I should never have done that." },
      { speaker: "Friend B", text: "Honestly, yes, it really hurt me. I had worked so hard on that presentation, and hearing you joke about it in front of all our friends made me feel small and humiliated." },
      { speaker: "Friend A", text: "I understand completely why you felt that way, and I feel terrible about it. There is no excuse for my behavior. I was trying to be funny, but I was actually being cruel without realizing it." },
      { speaker: "Friend B", text: "I appreciate you saying that. It means a lot that you came to me directly instead of pretending nothing happened." },
      { speaker: "Friend A", text: "Our friendship means too much to me to let something like this damage it. I want you to know that I have been reflecting on why I said it, and I am committed to being more mindful of my words going forward." },
      { speaker: "Friend B", text: "I accept your apology. I know you are not a mean person - you just made a mistake. We all do sometimes. Thank you for taking responsibility." },
      { speaker: "Friend A", text: "Thank you for your forgiveness. Is there anything specific I can do to make it up to you?" },
      { speaker: "Friend B", text: "Just keep being the good friend I know you are. Maybe next time we can grab dinner, just the two of us, and start fresh?" },
      { speaker: "Friend A", text: "I would love that. Dinner is on me!" }
    ],
    vocabulary: [
      { word: "sincerely apologize", meaning: "真诚道歉" },
      { word: "thoughtless", meaning: "轻率的/欠考虑的" },
      { word: "humiliated", meaning: "感到羞辱的" },
      { word: "cruel", meaning: "残忍的" },
      { word: "reflecting on", meaning: "反思" },
      { word: "mindful", meaning: "留意的/注意的" },
      { word: "take responsibility", meaning: "承担责任" },
      { word: "forgiveness", meaning: "原谅" },
      { word: "make it up to someone", meaning: "补偿某人" }
    ],
    culturalNotes: "Effective apologies follow research-backed patterns: express remorse clearly ('I am sorry'), acknowledge the specific harm caused ('I hurt you when...'), offer no excuses ('There is no justification'), describe how you will change ('In the future, I will...'), and make amends where possible. Avoid saying 'I am sorry IF you felt hurt' or 'I am sorry BUT...' which dilute sincerity. Repairing relationships after conflict strengthens bonds long-term."
  },

  {
    id: "social-006",
    title: "Declining an Invitation Politely",
    description: "A person politely declines a social invitation they cannot attend.",
    level: "A2",
    category: "social etiquette",
    characters: [
      { name: "Invited Person", role: "Person who cannot attend" },
      { name: "Host", role: "Person who sent invitation" }
    ],
    dialogue: [
      { speaker: "Host", text: "Hey! We are planning a barbecue at our place this Saturday around 5 PM. Lots of friends are coming, and we would love to have you join us! There will be burgers, games, and music." },
      { speaker: "Invited Person", text: "Oh, that sounds like so much fun! A barbecue with games and music - right up my alley. Thank you so much for inviting me!" },
      { speaker: "Host", text: "Great! So we can count you in? Let me know if you have any dietary restrictions for the food." },
      { speaker: "Invited Person", text: "I really wish I could make it, but unfortunately, I already have plans this Saturday. My cousin is visiting from out of town, and we have a family dinner scheduled that evening." },
      { speaker: "Host", text: "Oh, no problem at all! Family comes first. I hope you have a wonderful dinner with your cousin." },
      { speaker: "Invited Person", text: "Thank you for understanding. I am genuinely disappointed to miss it - your barbecues are always legendary! Is there any chance you are doing another one soon?" },
      { speaker: "Host", text: "Actually, yes! We are thinking of doing another one in about three weeks for the holiday weekend. Would you be free then?" },
      { speaker: "Invited Person", text: "Let me check... Yes, I should be free that weekend! Please count me in for that one. I would not miss it for the world." },
      { speaker: "Host", text: "Perfect! I will send you the details closer to the date. Enjoy your family dinner!" },
      { speaker: "Invited Person", text: "Thanks again for the invitation, and I really look forward to the next one!" }
    ],
    vocabulary: [
      { word: "barbecue", meaning: "烧烤" },
      { word: "up my alley", meaning: "正合我意" },
      { word: "dietary restrictions", meaning: "饮食限制" },
      { word: "count someone in", meaning: "把某人算在内" },
      { word: "genuinely", meaning: "真诚地" },
      { word: "legendary", meaning: "传奇的/极好的" },
      { word: "holiday weekend", meaning: "假日周末" }
    ],
    culturalNotes: "Socially graceful refusal is an essential skill. Effective patterns: express appreciation for the invitation first, give a clear (but not overly detailed) reason for declining, suggest an alternative time if genuine interest exists, and express enthusiasm about future opportunities. Vague responses ('maybe,' 'I will try') create uncertainty; clear communication respects the host's planning needs while maintaining the relationship."
  },

  // ============================================================
  // B1 Level - Intermediate Social Scenarios (3 dialogues)
  // ============================================================

  {
    id: "social-007",
    title: "Resolving a Disagreement Between Friends",
    description: "Two friends work through a disagreement about money.",
    level: "B1",
    category: "conflict resolution",
    characters: [
      { name: "Alex", role: "Friend who lent money" },
      { name: "Jordan", role: "Friend who borrowed money" }
    ],
    dialogue: [
      { speaker: "Alex", text: "Jordan, I need to talk to you about something that has been bothering me, and I want to address it before it affects our friendship." },
      { speaker: "Jordan", text: "Of course, Alex. You know you can always talk to me about anything. What is on your mind?" },
      { speaker: "Alex", text: "It is about the money I lent you two months ago for the concert tickets. You said you would pay me back within two weeks, but it has been eight weeks now, and I have not received anything." },
      { speaker: "Jordan", text: "(Looks down) You are right, and I owe you an apology. I completely forgot about it with everything that has been going on at work lately. That is no excuse, but it is the truth." },
      { speaker: "Alex", text: "It is not really about the money itself - it is fifty dollars, which is not a huge amount. It is about the principle. When I lend money to a friend, I expect them to honor their word. It makes me feel like my trust was taken advantage of." },
      { speaker: "Jordan", text: "I hear you, and you are one hundred percent right. Your trust is far more valuable than fifty dollars. I am embarrassed that I let this slide. I can transfer the money to you right now, today." },
      { speaker: "Alex", text: "I appreciate that. But more than the payment, I needed to have this conversation because I value our friendship and did not want resentment to build up silently." },
      { speaker: "Jordan", text: "Thank you for being direct with me instead of letting it fester. Many people would just stop talking to me or complain behind my back. The fact that you came to me openly shows how much you care about this friendship." },
      { speaker: "Alex", text: "Exactly. Going forward, if either of us lends money to the other, maybe we should set a written reminder or agree on a specific repayment date upfront. Would that work for you?" },
      { speaker: "Jordan", text: "Absolutely. And honestly, I should probably examine my own financial habits so I do not put myself - or my friends - in this position again. Thank you for holding me accountable, Alex. It is a mark of true friendship." }
    ],
    vocabulary: [
      { word: "bothering me", meaning: "困扰着我" },
      { word: "honor their word", meaning: "信守诺言" },
      { word: "taken advantage of", meaning: "被利用" },
      { word: "resentment", meaning: "怨恨" },
      { word: "fester", meaning: "恶化/积怨" },
      { word: "upfront", meaning: "预先/坦率地" },
      { word: "hold someone accountable", meaning: "让某人负责" },
      { word: "true friendship", meaning: "真正的友谊" }
    ],
    culturalNotes: "Money is one of the most sensitive topics among friends. Research shows that financial disagreements are a leading cause of friendship breakups alongside betrayal and growing apart. Best practices: discuss terms clearly before lending, set written agreements for larger amounts, address issues promptly rather than letting them accumulate, and recognize that different people have different money values and habits shaped by upbringing and culture."
  },

  {
    id: "social-008",
    title: "Comforting a Friend Going Through a Breakup",
    description: "A friend provides emotional support after a relationship ends.",
    level: "B1",
    category: "emotional support",
    characters: [
      { name: "Supportive Friend", role: "Friend offering comfort" },
      { name: "Heartbroken Friend", role: "Friend dealing with breakup" }
    ],
    dialogue: [
      { speaker: "Supportive Friend", text: "I brought your favorite ice cream, some comfort movies, and I ordered pizza. Tonight is all about you. How are you holding up?" },
      { speaker: "Heartbroken Friend", text: "(Tears in eyes) Honestly? Some moments I feel okay, and then suddenly it hits me all over again. Three years, gone just like that. I keep wondering what I did wrong." },
      { speaker: "Supportive Friend", text: "Come here. (Hugs) First, you need to hear this: a relationship ending does not mean you did something wrong. Sometimes two people simply grow in different directions, or their needs change. It does not diminish your worth or your capacity to love." },
      { speaker: "Heartbroken Friend", text: "But what if I am not enough? What if everyone eventually leaves me?" },
      { speaker: "Supportive Friend", text: "Those are fear thoughts talking, not truth thoughts. Look at me - I have been your friend for seven years through thick and thin. I am not going anywhere. And the fact that you loved deeply for three years shows you have an enormous capacity for connection. That is a strength, not a weakness." },
      { speaker: "Heartbroken Friend", text: "I guess I just feel so lost. My whole routine involved him/her. Waking up alone, eating alone, making decisions alone... it all feels overwhelming." },
      { speaker: "Supportive Friend", text: "That is completely normal. Grief after a breakup is real grief - your brain is literally rewiring after losing a major attachment. Be patient with yourself. And remember, you are not alone - I am here, your family is here, and you have a whole community that cares about you." },
      { speaker: "Heartbroken Friend", text: "You always know exactly what to say. I do not know what I would do without you." },
      { speaker: "Supportive Friend", text: "You would do the same for me, and you know it. Now, let us eat this pizza before it gets cold, watch something ridiculous that makes us laugh, and take this one day at a time. No pressure to 'move on' or 'get over it' on anyone's timeline but yours." }
    ],
    vocabulary: [
      { word: "comfort movies", meaning: "治愈系电影" },
      { word: "holding up", meaning: "撑得住/状态如何" },
      { word: "diminish", meaning: "贬低/减少" },
      { word: "through thick and thin", meaning: "风雨同舟" },
      { word: "overwhelming", meaning: "压倒性的/难以承受的" },
      { word: "grief", meaning: "悲伤/哀悼" },
      { word: "rewiring", meaning: "重新连接/重塑" },
      { word: "attachment", meaning: "依恋" },
      { word: "timeline", meaning: "时间线/节奏" }
    ],
    culturalNotes: "Providing emotional support is a skill that can be developed. Key principles: validate feelings ('it makes sense that you feel this way') rather than dismissing them ('you will get over it'); avoid toxic positivity ('everything happens for a reason'); offer presence over solutions unless asked; respect the griever's pace; and maintain consistent support beyond the immediate crisis period. Different cultures express and receive comfort differently - some prefer physical closeness, others verbal affirmation, others practical help."
  },

  {
    id: "social-009",
    title: "Discussing Sensitive Topics Respectfully",
    description: "Two friends with different political views have a respectful discussion.",
    level: "B1",
    category: "difficult conversations",
    characters: [
      { name: "Friend A", role: "Person with viewpoint A" },
      { name: "Friend B", role: "Person with viewpoint B" }
    ],
    dialogue: [
      { speaker: "Friend A", text: "I noticed you posted something about the new environmental policy on social media. I saw it had quite a few comments. Would you be open to discussing it? I find your perspective interesting even though I see things differently." },
      { speaker: "Friend B", text: "Of course! I actually appreciate that you asked before jumping into a debate. Most people just start arguing in the comments section. What is your take on the policy?" },
      { speaker: "Friend A", text: "Well, I have concerns about the economic impact on small businesses in manufacturing sectors. The compliance costs could be significant for companies already operating on thin margins. I worry about job losses in communities that depend on these industries." },
      { speaker: "Friend B", text: "Those are legitimate concerns, and I share your worry about workers. Where I differ is in the cost-benefit analysis. From my perspective, the long-term costs of inaction on climate change - extreme weather damage, healthcare impacts, agricultural disruption - far exceed the short-term transition costs for industry." },
      { speaker: "Friend A", text: "That is a fair point. The long-term framing does shift the calculus. I suppose my question is whether there is a way to achieve environmental goals while providing stronger support for affected workers and communities during the transition." },
      { speaker: "Friend B", text: "Now THAT is a productive question. And honestly, I think that is where the real policy debate should happen - not whether to act, but HOW to act equitably. Things like retraining programs, transition assistance, and regional investment could address both our concerns." },
      { speaker: "Friend A", text: "I had not considered it that way before. You have given me something to think about. Even if we still disagree on some specifics, I feel like I understand your position better now, and I respect that it comes from caring about future generations too." },
      { speaker: "Friend B", text: "And I understand your position better too - it comes from caring about people's livelihoods today. Maybe the divide is not as wide as political rhetoric suggests. Can we agree to keep having these kinds of conversations?" },
      { speaker: "Friend A", text: "Absolutely. This is exactly how friends should talk about hard topics - with curiosity instead of judgment." }
    ],
    vocabulary: [
      { word: "sensitive topic", meaning: "敏感话题" },
      { word: "compliance costs", meaning: "合规成本" },
      { word: "thin margins", meaning: "微薄的利润率" },
      { word: "cost-benefit analysis", meaning: "成本效益分析" },
      { word: "inaction", meaning: "不作为" },
      { word: "calculus", meaning: "考量/权衡" },
      { word: "equitably", meaning: "公平地" },
      { word: "retraining programs", meaning: "再培训项目" },
      { word: "political rhetoric", meaning: "政治修辞" },
      { word: "curiosity", meaning: "好奇心" },
      { word: "judgment", meaning: "评判" }
    ],
    culturalNotes: "Navigating political/religious differences in friendships requires emotional intelligence and communication skills. Research by Jonathan Haidt shows that moral foundations differ across political spectrums - understanding these differences reduces polarization. Key techniques: lead with curiosity ('help me understand'), find common ground, acknowledge valid concerns on both sides, focus on shared values, and agree to disagree respectfully on irreconcilable points. Avoid: ad hominem attacks, straw man arguments, and assuming bad faith."
  },

  // ============================================================
  // B2 Level - Upper Intermediate Social Scenarios (3 dialogues)
  // ============================================================

  {
    id: "social-010",
    title: "Setting Boundaries in a Friendship",
    description: "A person establishes healthy boundaries with an overly dependent friend.",
    level: "B2",
    category: "boundaries",
    characters: [
      { name: "Person Setting Boundary", role: "Friend needing space" },
      { name: "Dependent Friend", role: "Friend who relies heavily on the other" }
    ],
    dialogue: [
      { speaker: "Person Setting Boundary", text: "Emma, I value our friendship tremendously, and I need to have an honest conversation with you about something that has been weighing on me." },
      { speaker: "Dependent Friend", text: "Of course! You can tell me anything. Is everything okay?" },
      { speaker: "Person Setting Boundary", text: "I care about you deeply, which is precisely why I need to say this. Lately, I have felt that our friendship has become somewhat unbalanced. You tend to call or text me multiple times every day, often expecting immediate responses, and you frequently rely on me for emotional support with problems that might benefit from professional help." },
      { speaker: "Dependent Friend", text: "(Defensive tone) I... I did not realize it was a problem. I thought we were close friends, and close friends support each other. Am I being too much?" },
      { speaker: "Person Setting Boundary", text: "Please understand - this is not about you being 'too much' as a person. It is about the pattern of our interaction becoming unsustainable for me. I have my own work demands, family responsibilities, and need for personal space. When I cannot respond immediately, I feel guilty, and that guilt is affecting my wellbeing and ultimately our friendship quality." },
      { speaker: "Dependent Friend", text: "(Softer) I... I think I understand. I have been going through a difficult time, and I guess I leaned on you more than I realized. I did not consider how it might affect you." },
      { speaker: "Person Setting Boundary", text: "And I want to support you - but as a friend, not as a therapist or an emergency contact available twenty-four seven. Here is what I am proposing: I would like us to establish some boundaries. I can commit to one substantial catch-up call per week and occasional texts in between. For daily emotional processing, I would encourage you to consider speaking with a counselor, which I would happily help you find." },
      { speaker: "Dependent Friend", text: "That... actually sounds reasonable. I think I have been using our friendship to avoid dealing with some deeper issues. Maybe a therapist is exactly what I need. Does this mean you do not want to be friends anymore?" },
      { speaker: "Person Setting Boundary", text: "Quite the opposite. Setting boundaries is how I protect our friendship so it can remain healthy and sustainable long-term. I want us to be friends for years to come, not burn out because of unclear expectations. Does that make sense?" },
      { speaker: "Dependent Friend", text: "It does. Thank you for being honest with me instead of just pulling away. That took courage, and I respect you for it." }
    ],
    vocabulary: [
      { word: "weighing on me", meaning: "让我感到沉重" },
      { word: "unbalanced", meaning: "不平衡的" },
      { word: "unsustainable", meaning: "不可持续的" },
      { word: "defensive", meaning: "防御性的" },
      { word: "leaned on", meaning: "依赖" },
      { word: "therapist", meaning: "治疗师" },
      { word: "burn out", meaning: "耗尽/倦怠" },
      { word: "unclear expectations", meaning: "不明确的期望" },
      { word: "pull away", meaning: "疏远" }
    ],
    culturalNotes: "Healthy boundaries are essential for sustainable relationships of all types. Boundaries define where one person ends and another begins - they protect individual autonomy while enabling authentic connection. Common boundary types: time/availability, emotional labor, physical space, financial, and information sharing. Cultural factors influence boundary expression - some cultures prioritize group harmony over individual needs, making boundary-setting more challenging but equally necessary."
  },

  {
    id: "social-011",
    title: "Reconnecting with an Old Friend",
    description: "Two friends reconnect after losing touch for several years.",
    level: "B2",
    category: "reconnection",
    characters: [
      { name: "Friend 1", role: "Person reaching out" },
      { name: "Friend 2", role: "Old friend responding" }
    ],
    dialogue: [
      { speaker: "Friend 1", text: "I cannot believe it has been almost five years since we last saw each other! You look fantastic. How have you been?" },
      { speaker: "Friend 2", text: "Five years! It feels like yesterday and a lifetime ago simultaneously. I have been well - lots of changes, actually. After graduation, I moved to Seattle for a job at Amazon, got married three years ago, and we just welcomed our daughter six months ago." },
      { speaker: "Friend 1", text: "Wow, congratulations on all fronts! A wedding AND a baby - life has clearly been full for you. I remember you always talked about wanting to work in tech. Is it everything you hoped it would be?" },
      { speaker: "Friend 2", text: "In many ways, yes. The work is stimulating, and I have grown so much professionally. But parenthood has completely reshaped my priorities. Things that seemed urgent five years ago - climbing the corporate ladder, maximizing income - feel less important now compared to being present for my family." },
      { speaker: "Friend 1", text: "That is a profound shift. I have experienced something similar, though through a different path. After my father passed away two years ago, I re-evaluated everything. I left my consulting job, went back to school for social work, and now I work at a nonprofit supporting at-risk youth." },
      { speaker: "Friend 2", text: "That is incredible. I remember you were always the most empathetic person in our friend group. It makes perfect sense that you found your calling in helping others. I am sorry about your father, by the way." },
      { speaker: "Friend 1", text: "Thank you. It was devastating, but it also clarified what truly matters. Speaking of which - I have been thinking about you often over the years. I am sorry we lost touch. Life just... happened." },
      { speaker: "Friend 2", text: "Same here. No blame needed - that is just how adulthood works sometimes. But sitting here now, I realize how much I missed having you in my life. You always had a way of seeing things that challenged my thinking in the best way." },
      { speaker: "Friend 1", text: "The feeling is entirely mutual. What do you say we make a pact to not let another five years pass? Monthly video calls, even if brief? And maybe a proper reunion trip next summer?" },
      { speaker: "Friend 2", text: "Done. Consider it a pact. Some friendships withstand distance and time. I believe ours is one of them." }
    ],
    vocabulary: [
      { word: "reconnect", meaning: "重新联系" },
      { word: "simultaneously", meaning: "同时地" },
      { word: "stimulating", meaning: "刺激的/有启发性的" },
      { word: "reshape priorities", meaning: "重塑优先事项" },
      { word: "corporate ladder", meaning: "企业晋升阶梯" },
      { word: "calling", meaning: "天职/使命" },
      { word: "at-risk youth", meaning: "高风险青少年" },
      { word: "devastating", meaning: "毁灭性的" },
      { word: "clarified", meaning: "澄清了" },
      { word: "withstand", meaning: "经受住" }
    ],
    culturalNotes: "Reconnecting after years of separation is increasingly common in the age of social media. Research shows that dormant friendships (those with gaps of years) can be reactivated surprisingly quickly due to established trust and shared history. Keys to successful reconnection: acknowledge the gap without excessive guilt, share significant life updates authentically, express genuine interest in the other person's journey, and establish concrete plans for ongoing connection. Quality of interaction matters more than frequency."
  },

  {
    id: "social-012",
    title: "Navigating Cultural Differences in Friendship",
    description: "Friends from different cultural backgrounds discuss and learn from their differences.",
    level: "B2",
    category: "cultural exchange",
    characters: [
      { name: "Mei", role: "Chinese international student" },
      { name: "Rachel", role: "American-born friend" }
    ],
    dialogue: [
      { speaker: "Mei", text: "Rachel, can I ask you something that has been confusing me? Last week, when we were at dinner with your parents, you called your dad by his first name and debated politics at the table. In my culture, both of those would be shocking." },
      { speaker: "Rachel", text: "Oh, that is a fascinating observation! You are right - in many American families, especially those with European roots, calling parents by first names is seen as a sign of equality and closeness rather than disrespect. And lively debate at dinner is normal - it shows intellectual engagement and comfort." },
      { speaker: "Mei", text: "For me, it looked almost... confrontational? In Chinese culture, we show respect to elders through formal address and deference. Challenging a parent's opinion publicly would be deeply shameful for the family." },
      { speaker: "Rachel", text: "I can see how jarring that must have appeared. Neither approach is wrong - they reflect fundamentally different values around hierarchy, harmony, and individual expression. In my family, expressing disagreement openly is actually a form of honesty and intimacy." },
      { speaker: "Mei", text: "I am starting to understand. Another thing - when I visited your apartment, you offered me food once, and when I politely declined, you did not offer again. In China, hosts insist multiple times as a sign of hospitality, and guests are expected to refuse initially out of politeness." },
      { speaker: "Rachel", text: "That explains so much! I probably thought you genuinely were not hungry. In American culture, we tend to take people at their word - if someone says no, we respect it immediately rather than pressing. We view persistent offering as potentially pushy or disrespectful of autonomy." },
      { speaker: "Mei", text: "Pushy! Whereas I might have felt slighted if you did NOT offer again. These invisible cultural scripts run so deep. I wonder how many misunderstandings happen every day between people from different backgrounds who assume their norms are universal." },
      { speaker: "Rachel", text: "Constantly, I imagine. The beautiful thing is that friendships across cultures force us to examine our own assumptions. I have become much more aware of how American-centric my 'common sense' actually is through knowing you." },
      { speaker: "Mei", text: "And I have learned that directness is not rudeness - it can be efficiency and authenticity. Both our cultures have wisdom to offer. The key seems to be curiosity rather than judgment when encountering difference." },
      { speaker: "Rachel", text: "Well said. Maybe that is the definition of true cross-cultural friendship - not erasing differences, but using them as mirrors to better understand ourselves and each other." }
    ],
    vocabulary: [
      { word: "confrontational", meaning: "对抗性的" },
      { word: "deference", meaning: "尊重/顺从" },
      { word: "shameful", meaning: "可耻的" },
      { word: "hospitality", meaning: "好客" },
      { word: "jarring", meaning: "不和谐的/刺耳的" },
      { word: "autonomy", meaning: "自主权" },
      { word: "slighted", meaning: "被冷落的" },
      { word: "invisible cultural scripts", meaning: "隐形的文化脚本" },
      { word: "universal", meaning: "普遍的" },
      { word: "American-centric", meaning: "以美国为中心的" },
      { word: "authenticity", meaning: "真实性" },
      { word: "erasing differences", meaning: "消除差异" }
    ],
    culturalNotes: "Cross-cultural friendships are among the richest learning experiences available. Geert Hofstede's cultural dimensions theory identifies key axes of variation: power distance (acceptance of hierarchy), individualism vs. collectivism, uncertainty avoidance, and long-term vs. short-term orientation. Developing cultural intelligence (CQ) involves motivation, knowledge, strategy, and action. The goal is not assimilation but mutual enrichment through understanding."
  }
];
