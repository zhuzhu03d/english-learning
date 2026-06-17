var academicScenarios = [
  // ============================================================
  // A1 Level - Beginner Academic Scenarios (3 dialogues)
  // ============================================================

  {
    id: "acad-001",
    title: "First Day of Class",
    description: "A new student introduces themselves on the first day of an English class.",
    level: "A1",
    category: "classroom",
    characters: [
      { name: "Teacher", role: "English instructor" },
      { name: "New Student", role: "Student in a new class" }
    ],
    dialogue: [
      { speaker: "Teacher", text: "Good morning, everyone! Welcome to English Class 101. Let us go around the room and introduce ourselves. Please tell us your name, where you are from, and one thing you like to do." },
      { speaker: "New Student", text: "Hello. My name is Kenji. I am from Japan. I like playing soccer and watching movies in English." },
      { speaker: "Teacher", text: "Nice to meet you, Kenji! Welcome to our class. What movies do you like to watch?" },
      { speaker: "New Student", text: "I like action movies and animated films. My favorite is Finding Nemo because the English is not too difficult to understand." },
      { speaker: "Teacher", text: "That is a great choice for learning English! The language in that movie is clear and natural. Do you have any questions about the class before we begin?" },
      { speaker: "New Student", text: "Yes. How much homework will we have each week?" },
      { speaker: "Teacher", text: "Good question. You will have about two hours of homework per week. This includes vocabulary exercises, short writing tasks, and listening practice. Do not worry - we start easy and build up gradually." },
      { speaker: "New Student", text: "Thank you. I am excited to learn!" }
    ],
    vocabulary: [
      { word: "introduce oneself", meaning: "自我介绍" },
      { word: "animated film", meaning: "动画电影" },
      { word: "homework", meaning: "家庭作业" },
      { word: "vocabulary exercises", meaning: "词汇练习" },
      { word: "gradually", meaning: "逐渐地" }
    ],
    culturalNotes: "Classroom introduction rituals vary by culture. In Western classrooms, students are often expected to speak up and participate actively. In some Asian educational traditions, students may be more reserved initially. Building classroom community through introductions helps create a safe learning environment where students feel comfortable making mistakes."
  },

  {
    id: "acad-002",
    title: "Asking the Teacher a Question",
    description: "A student asks their teacher for clarification during a lesson.",
    level: "A1",
    category: "classroom",
    characters: [
      { name: "Student", role: "Learner with a question" },
      { name: "Teacher", role: "Class instructor" }
    ],
    dialogue: [
      { speaker: "Student", text: "Excuse me, teacher. May I ask a question?" },
      { speaker: "Teacher", text: "Of course! Questions are always welcome. What would you like to know?" },
      { speaker: "Student", text: "I do not understand the difference between 'make' and 'do.' When should I use each one?" },
      { speaker: "Teacher", text: "That is an excellent question! Many students find this confusing. Here is a simple rule: we usually use 'make' when we create or produce something, like 'make a cake' or 'make a decision.' We use 'do' for general activities and tasks, like 'do homework' or 'do exercise.'" },
      { speaker: "Student", text: "So 'make breakfast' but 'do the dishes'? Is that right?" },
      { speaker: "Teacher", text: "Exactly! You understood perfectly. 'Make breakfast' because you are creating food. 'Do the dishes' because it is a task or chore. Would you like more examples?" },
      { speaker: "Student", text: "Yes, please. A few more examples would help me remember better." },
      { speaker: "Teacher", text: "Sure! With 'make': make a friend, make a mistake, make a plan, make money. With 'do': do your best, do business, do a favor, do research. Try to remember them in groups." },
      { speaker: "Student", text: "Thank you so much! That really helps clarify things for me." }
    ],
    vocabulary: [
      { word: "clarification", meaning: "澄清/说明" },
      { word: "confusing", meaning: "令人困惑的" },
      { word: "create", meaning: "创造" },
      { word: "produce", meaning: "生产" },
      { word: "general activities", meaning: "一般活动" },
      { word: "chore", meaning: "杂务/家务" }
    ],
    culturalNotes: "Asking questions in class is encouraged in most Western educational settings as it demonstrates engagement. However, in some cultures, asking questions might be seen as challenging the teacher's authority. The key is learning culturally appropriate ways to seek clarification - starting with polite phrases like 'Excuse me,' 'May I ask,' or 'I was wondering.'"
  },

  {
    id: "acad-003",
    title: "Borrowing a Book from the Library",
    description: "A student borrows books from the university library.",
    level: "A1",
    category: "library",
    characters: [
      { name: "Student", role: "University student" },
      { name: "Librarian", role: "Library staff member" }
    ],
    dialogue: [
      { speaker: "Student", text: "Hello. I would like to borrow some books for my research project." },
      { speaker: "Librarian", text: "Hello! I would be happy to help you. Do you have your student ID card with you?" },
      { speaker: "Student", text: "Yes, here it is. I am looking for books about climate change for my environmental science class." },
      { speaker: "Librarian", text: "Great topic. Let me search our catalog system. (Types) We have several relevant titles. 'An Inconvenient Truth' by Al Gore is available on the third floor, section GE197. We also have 'The Sixth Extinction' by Elizabeth Kolbert, which won the Pulitzer Prize." },
      { speaker: "Student", text: "Both of those sound useful. Can I borrow both of them? How long can I keep them?" },
      { speaker: "Librarian", text: "Yes, you may borrow up to ten books at a time. The loan period is three weeks for regular books. If you need more time, you can renew them online as long as no one else has requested them." },
      { speaker: "Student", text: "What happens if I return a book late?" },
      { speaker: "Librarian", text: "There is a small late fee of twenty cents per day per book. But if you set up email reminders through our online system, you will get notifications before the due date." },
      { speaker: "Student", text: "That is very helpful. Where do I go to check out the books?" },
      { speaker: "Librarian", text: "Please take the books to the circulation desk on the first floor near the entrance. Show your student ID, and they will scan everything for you. Good luck with your research!" }
    ],
    vocabulary: [
      { word: "borrow", meaning: "借入" },
      { word: "catalog", meaning: "目录" },
      { word: "relevant", meaning: "相关的" },
      { word: "loan period", meaning: "借阅期" },
      { word: "renew", meaning: "续借" },
      { word: "due date", meaning: "到期日" },
      { word: "circulation desk", meaning: "借还台" },
      { word: "scan", meaning: "扫描" }
    ],
    culturalNotes: "Academic libraries offer far more than book lending: study spaces, databases, inter-library loans, research consultations, and workshops. Understanding how to use library resources effectively is a crucial academic skill. Most university libraries now provide digital access to millions of journals, e-books, and research databases. Librarians are trained research professionals who can save students hours of searching."
  },

  // ============================================================
  // A2 Level - Elementary Academic Scenarios (3 dialogues)
  // ============================================================

  {
    id: "acad-004",
    title: "Study Group Discussion",
    description: "Students form a study group to prepare for an upcoming exam.",
    level: "A2",
    category: "study group",
    characters: [
      { name: "Anna", role: "Organized student leading discussion" },
      { name: "Ben", role: "Student good at math" },
      { name: "Chen", role: "Student who needs help with reading" }
    ],
    dialogue: [
      { speaker: "Anna", text: "Thanks everyone for coming to the study session today. Our history exam is next Friday, so we have about a week to prepare. I thought we could divide the chapters among us and then teach each other." },
      { speaker: "Ben", text: "That sounds efficient. Which chapter should I take?" },
      { speaker: "Anna", text: "Ben, since you are good at analyzing data, why don't you cover Chapter Five about the Industrial Revolution? It has lots of statistics and economic information." },
      { speaker: "Ben", text: "Sure. I can make a summary sheet with the key dates, inventions, and social changes. Should I bring copies for everyone?" },
      { speaker: "Chen", text: "That would be very helpful. I struggle with remembering all the dates and names. Anna, which chapter should I prepare?" },
      { speaker: "Anna", text: "Chen, how about Chapter Seven on World War Two? There are many important events, but if you create a timeline, it will be easier to remember. I will take Chapter Six on the World Wars' causes." },
      { speaker: "Chen", text: "Okay. I will make a timeline with pictures and brief descriptions. Maybe we can quiz each other at the end of our next meeting?" },
      { speaker: "Anna", text: "Perfect idea! Active recall is one of the best study methods. Let us meet again on Wednesday afternoon at 3 PM in the library study room. Does that work for everyone?" },
      { speaker: "Ben", text: "Wednesday at 3 works for me. I will also bring some practice questions I found online." },
      { speaker: "Chen", text: "Same here. See you all on Wednesday. Thanks for organizing this, Anna!" }
    ],
    vocabulary: [
      { word: "study session", meaning: "学习会话/学习时段" },
      { word: "Industrial Revolution", meaning: "工业革命" },
      { word: "statistics", meaning: "统计数据" },
      { word: "summary sheet", meaning: "总结表" },
      { word: "timeline", meaning: "时间线" },
      { word: "active recall", meaning: "主动回忆" },
      { word: "practice questions", meaning: "练习题" }
    ],
    culturalNotes: "Study groups are proven effective for learning through the 'Feynman Technique' - teaching others forces deeper understanding than passive review. Effective study groups stay focused, prepare beforehand, take turns explaining concepts, and use active learning methods (quizzing, problem-solving) rather than just reading together. Research shows collaborative learning improves retention by up to 50%."
  },

  {
    id: "acad-005",
    title: "Office Hours Visit",
    description: "A student visits a professor during office hours for academic guidance.",
    level: "A2",
    category: "office hours",
    characters: [
      { name: "Professor", role: "University professor" },
      { name: "Student", role: "Undergraduate seeking advice" }
    ],
    dialogue: [
      { speaker: "Professor", text: "Come in! You must be Sarah. I saw your email about wanting to discuss your essay. Please have a seat." },
      { speaker: "Student", text: "Thank you, Professor Williams. Yes, I am struggling with my argumentative essay for your composition class. I have my outline and introduction draft here." },
      { speaker: "Professor", text: "Let me take a look. (Reads) Your thesis statement is interesting: 'Social media has more negative effects than positive effects on teenagers.' However, it is quite broad. Can you narrow it down to something more specific?" },
      { speaker: "Student", text: "I see what you mean. Maybe I could focus on just one aspect, like mental health or academic performance?" },
      { speaker: "Professor", text: "Exactly! Focusing on mental health would allow you to dive deeper into specific studies and evidence. For example, you could examine the correlation between social media usage and anxiety rates among adolescents aged thirteen to eighteen." },
      { speaker: "Student", text: "That is much more manageable. What kind of sources should I look for?" },
      { speaker: "Professor", text: "I recommend starting with peer-reviewed journal articles from psychology databases like PsycINFO. Also, recent reports from organizations like the American Psychological Association. Avoid relying only on news articles or blog posts - they lack academic rigor." },
      { speaker: "Student", text: "How many sources do you recommend for a five-page essay?" },
      { speaker: "Professor", text: "For this assignment, five to seven credible sources should suffice. Remember to use a mix of supporting and counter-arguments to show balanced critical thinking. My office hours are every Tuesday and Thursday from 2 to 4 PM if you need further help." },
      { speaker: "Student", text: "This has been incredibly helpful. Thank you for your time, Professor!" }
    ],
    vocabulary: [
      { word: "office hours", meaning: "办公时间/答疑时间" },
      { word: "argumentative essay", meaning: "议论文" },
      { word: "thesis statement", meaning: "论点陈述" },
      { word: "narrow down", meaning: "缩小范围" },
      { word: "correlation", meaning: "相关性" },
      { word: "adolescents", meaning: "青少年" },
      { word: "peer-reviewed", meaning: "同行评审的" },
      { word: "credible sources", meaning: "可靠来源" },
      { word: "counter-arguments", meaning: "反驳论点" }
    ],
    culturalNotes: "Office hours are underutilized by many students but represent one of the most valuable academic resources. Professors hold office hours specifically to help students - attending shows initiative and engagement. Come prepared with specific questions, bring your work, and respect time limits. Building relationships with professors can lead to research opportunities, recommendation letters, and mentorship."
  },

  {
    id: "acad-006",
    title: "Presenting a Project",
    description: "A student gives a short presentation to the class.",
    level: "A2",
    category: "presentation",
    characters: [
      { name: "Presenter", role: "Student giving presentation" },
      { name: "Classmates", role: "Other students listening" },
      { name: "Teacher", role: "Instructor evaluating presentation" }
    ],
    dialogue: [
      { speaker: "Presenter", text: "Good morning, everyone. Today I would like to present my research on renewable energy sources. My presentation will cover three main types: solar power, wind energy, and hydroelectric power." },
      { speaker: "Classmates", text: "(Listening attentively)" },
      { speaker: "Presenter", text: "Let us start with solar power. Solar panels convert sunlight directly into electricity. The advantages are that sunlight is free and unlimited. However, solar panels are expensive to install, and they do not work at night." },
      { speaker: "Presenter", text: "Next, wind energy uses large turbines to generate electricity from wind. Wind farms can be built on land or offshore. They produce clean energy, but some people think wind turbines are noisy and ugly." },
      { speaker: "Presenter", text: "Finally, hydroelectric power uses flowing water to turn turbines. Dams are the most common example. Hydropower is reliable and produces no pollution, but building dams can harm local ecosystems and communities." },
      { speaker: "Presenter", text: "In conclusion, each renewable energy source has advantages and disadvantages. The best solution is probably to combine multiple sources depending on location and needs. Thank you for listening. Are there any questions?" },
      { speaker: "Teacher", text: "Excellent presentation, Marcus. Your structure was clear, and you covered all three types well. One suggestion: next time, try to include some visual aids like charts or photos to make your presentation more engaging. Class, any questions for Marcus?" },
      { speaker: "Classmate", text: "Yes. Which renewable energy source do you think is the best for the future?" },
      { speaker: "Presenter", text: "Good question. Personally, I believe solar energy has the most potential because technology is improving rapidly and costs are decreasing every year. Within ten years, solar might be the cheapest form of electricity worldwide." }
    ],
    vocabulary: [
      { word: "renewable energy", meaning: "可再生能源" },
      { word: "solar panels", meaning: "太阳能电池板" },
      { word: "turbines", meaning: "涡轮机" },
      { word: "offshore", meaning: "离岸的" },
      { word: "hydroelectric", meaning: "水力发电的" },
      { word: "ecosystems", meaning: "生态系统" },
      { word: "visual aids", meaning: "视觉辅助工具" },
      { word: "engaging", meaning: "引人入胜的" }
    ],
    culturalNotes: "Presentation skills are essential across all academic disciplines and careers. Key elements: clear structure (introduction-body-conclusion), appropriate pacing, eye contact with audience, confident voice projection, effective visual aids, and handling Q&A gracefully. Practice presenting in front of a mirror or recording yourself to improve. Nervousness is normal - even experienced speakers feel it."
  },

  // ============================================================
  // B1 Level - Intermediate Academic Scenarios (4 dialogues)
  // ============================================================

  {
    id: "acad-007",
    title: "Academic Writing Consultation",
    description: "A student meets with a writing center tutor to improve an essay.",
    level: "B1",
    category: "academic writing",
    characters: [
      { name: "Student", role: "Writer seeking feedback" },
      { name: "Tutor", role: "Writing center consultant" }
    ],
    dialogue: [
      { speaker: "Tutor", text: "Hi, welcome to the Writing Center. I am Rachel, your tutor today. What would you like to work on during our session?" },
      { speaker: "Student", text: "Hi Rachel. I am working on a compare-and-contrast essay for my literature class comparing two novels. I have a complete draft, but I feel my transitions between paragraphs are weak, and I am not sure if my thesis is strong enough." },
      { speaker: "Tutor", text: "Those are two very important areas to focus on. Let us start with your thesis statement. Could you read it aloud for me?" },
      { speaker: "Student", text: "'Although both 1984 and Brave New World depict dystopian societies, Orwell focuses on political control through fear while Huxley explores control through pleasure and distraction.'" },
      { speaker: "Tutor", text: "That is actually a sophisticated and well-crafted thesis. It identifies both texts, makes a comparative claim, and hints at the analytical framework you will use. The specificity around 'fear versus pleasure/distraction' gives you excellent direction for body paragraphs." },
      { speaker: "Student", text: "Thank you! I was worried it was too long. Now, about the transitions..." },
      { speaker: "Tutor", text: "Let me look at your draft... I notice you tend to use basic transition words like 'however' and 'also' repeatedly. Consider using more varied transitional phrases that reflect the logical relationship between ideas. For instance, when moving from Orwell to Huxley, you could write: 'While Orwell envisions a society controlled through external coercion, Huxley presents an equally troubling vision of control achieved through internal desire.'" },
      { speaker: "Student", text: "Wow, that flows so much better. Are there other transition techniques I should learn?" },
      { speaker: "Tutor", text: "Absolutely. Try these categories: for contrast ('in contrast,' 'conversely,' 'on the other hand'), for addition ('furthermore,' 'moreover,' 'additionally'), for causation ('consequently,' 'as a result,' 'thereby'), and for concession ('admittedly,' 'granted that,' 'while it is true that'). Also, try repeating a key term from the previous sentence to create thematic continuity." },
      { speaker: "Student", text: "This is exactly the kind of detailed feedback I needed. I will revise using these techniques. One last question - is my conclusion too repetitive?" },
      { speaker: "Tutor", text: "Your conclusion restates the thesis well, but consider adding a 'so what?' element - why does this comparison matter beyond these two books? Perhaps connect to broader themes about modern society or human nature. That elevates an essay from competent to compelling." }
    ],
    vocabulary: [
      { word: "compare-and-contrast", meaning: "比较与对比" },
      { word: "transitions", meaning: "过渡（词）" },
      { word: "dystopian", meaning: "反乌托邦的" },
      { word: "coercion", meaning: "强迫/胁迫" },
      { word: "sophisticated", meaning: "复杂的/老练的" },
      { word: "logical relationship", meaning: "逻辑关系" },
      { word: "thematic continuity", meaning: "主题连贯性" },
      { word: "compelling", meaning: "令人信服的/引人注目的" }
    ],
    culturalNotes: "Academic writing follows conventions that differ significantly from casual writing: formal tone, objective voice (avoiding 'I think'), precise vocabulary, complex sentence structures, proper citation format (APA, MLA, Chicago), and evidence-based arguments. University writing centers provide free one-on-one tutoring - one of the most underutilized campus resources."
  },

  {
    id: "acad-008",
    title: "Laboratory Safety Orientation",
    description: "New students receive safety training before entering a science lab.",
    level: "B1",
    category: "science lab",
    characters: [
      { name: "Lab Instructor", role: "Chemistry laboratory supervisor" },
      { name: "Student A", role: "First-year science student" },
      { name: "Student B", role: "First-year science student" }
    ],
    dialogue: [
      { speaker: "Lab Instructor", text: "Welcome to the Chemistry Laboratory. Before any of you can begin experiments, we must complete mandatory safety training. Laboratory safety is not optional - it protects you, your classmates, and the entire facility." },
      { speaker: "Student A", text: "What are the most important rules we need to know?" },
      { speaker: "Lab Instructor", text: "Excellent question. Rule number one: safety goggles must be worn at ALL times when anyone in the lab is conducting an experiment. Not just when YOU are working - whenever chemicals are being handled anywhere in the room." },
      { speaker: "Student B", text: "What about clothing? Is there a dress code for the lab?" },
      { speaker: "Lab Instructor", text: "Yes. No open-toed shoes, no loose sleeves or jewelry that could catch on equipment, and long hair must be tied back. We provide lab coats that must be worn buttoned up. Shorts and skirts below the knee are required." },
      { speaker: "Student A", text: "What should we do if an accident happens, like a chemical spill or someone gets hurt?" },
      { speaker: "Lab Instructor", text: "Critical question. For small spills, use the spill kits located under each bench - they contain absorbent materials and neutralizing agents. For large spills or any injury, immediately alert me or press the emergency stop button by the door. Never try to handle a major incident alone. The eyewash station and safety shower are located in the corner - memorize their locations." },
      { speaker: "Student B", text: "Are we allowed to eat or drink in the lab?" },
      { speaker: "Lab Instructor", text: "Absolutely not. No food, drinks, gum, or cosmetics in the laboratory area. Chemical vapors can contaminate food, and crumbs attract pests that compromise experimental integrity. Store all personal items in your locker outside." },
      { speaker: "Student A", text: "What about waste disposal? Can we pour chemicals down the drain?" },
      { speaker: "Lab Instructor", text: "Never dispose of chemicals in sinks or trash bins unless explicitly instructed. Each experiment has designated waste containers - organic solvents go in the red container, aqueous waste in blue, solid waste in yellow, and broken glass in the special sharps container. When in doubt, ASK before disposing." },
      { speaker: "Lab Instructor", text: "Now, please sign this safety acknowledgment form confirming you have received this training. Any questions before we proceed to our first experiment?" }
    ],
    vocabulary: [
      { word: "mandatory", meaning: "强制的/必须的" },
      { word: "safety goggles", meaning: "护目镜" },
      { word: "dress code", meaning: "着装要求" },
      { word: "emergency stop button", meaning: "紧急停止按钮" },
      { word: "eyewash station", meaning: "洗眼站" },
      { word: "contaminate", meaning: "污染" },
      { word: "experimental integrity", meaning: "实验完整性" },
      { word: "disposal", meaning: "处置" },
      { word: "organic solvents", meaning: "有机溶剂" },
      { word: "aqueous", meaning: "水性的" },
      { word: "acknowledgment form", meaning: "确认表格" }
    ],
    culturalNotes: "Laboratory safety culture varies globally but follows international standards (OSHA in US, COSHH in UK). Safety training is legally required before lab access. Key principles: know the hazards, wear proper PPE, know emergency procedures, never work alone, report all incidents (even minor ones), and respect chemical hygiene plans. Most lab accidents result from complacency, not ignorance."
  },

  {
    id: "acad-009",
    title: "Discussing Research Methodology",
    description: "A graduate student discusses research methods with their advisor.",
    level: "B1",
    category: "research",
    characters: [
      { name: "Graduate Student", role: "Master's degree candidate" },
      { name: "Advisor", role: "Faculty research supervisor" }
    ],
    dialogue: [
      { speaker: "Graduate Student", text: "Professor Chen, thank you for meeting with me. I wanted to discuss the methodology section of my thesis proposal. I am planning to use mixed methods - combining quantitative surveys with qualitative interviews." },
      { speaker: "Advisor", text: "That is a sound methodological approach for your research question. Mixed methods can provide richer insights than either approach alone. Tell me more about your survey design." },
      { speaker: "Graduate Student", text: "I plan to distribute an online questionnaire to approximately three hundred undergraduate students measuring their digital literacy levels, daily screen time, and self-reported academic performance. I will use a five-point Likert scale for most items." },
      { speaker: "Advisor", text: "Sample size seems adequate for statistical power. Have you considered how you will ensure sample representativeness? Surveying only volunteers could introduce selection bias." },
      { speaker: "Graduate Student", text: "You raise a valid concern. I was thinking of using stratified random sampling across different faculties - ensuring proportional representation from engineering, humanities, sciences, and social sciences." },
      { speaker: "Advisor", text: "Stratified sampling is a good choice here. Now, regarding the qualitative component - how many interviews are you planning, and how will you select participants?" },
      { speaker: "Graduate Student", text: "I aim to conduct fifteen to twenty semi-structured interviews with students who showed extreme scores on either end of the digital literacy spectrum. I want to understand the lived experiences behind the numbers." },
      { speaker: "Advisor", text: "Purposive sampling for extreme cases is methodologically justified here. For analysis, are you planning to use thematic analysis or grounded theory?" },
      { speaker: "Graduate Student", text: "Thematic analysis following Braun and Clarke's six-phase approach. I will also integrate the quantitative and qualitative findings using a convergent design - analyzing both datasets separately and then merging results in the interpretation phase." },
      { speaker: "Advisor", text: "Your methodological reasoning is solid. One suggestion: consider discussing positionality and reflexivity in your proposal - how your own background as a digital native might influence data collection and interpretation." },
      { speaker: "Graduate Student", text: "That is an insightful point I had not fully considered. I will add a reflexivity section addressing potential researcher bias. Thank you for pushing my thinking further." }
    ],
    vocabulary: [
      { word: "methodology", meaning: "方法论" },
      { word: "mixed methods", meaning: "混合方法" },
      { word: "quantitative", meaning: "定量的" },
      { word: "qualitative", meaning: "定性的" },
      { word: "Likert scale", meaning: "李克特量表" },
      { word: "representativeness", meaning: "代表性" },
      { word: "selection bias", meaning: "选择偏差" },
      { word: "stratified random sampling", meaning: "分层随机抽样" },
      { word: "semi-structured interviews", meaning: "半结构化访谈" },
      { word: "purposive sampling", meaning: "目的性抽样" },
      { word: "thematic analysis", meaning: "主题分析" },
      { word: "convergent design", meaning: "收敛设计" },
      { word: "positionality", meaning: "立场性" },
      { word: "reflexivity", meaning: "反思性" }
    ],
    culturalNotes: "Research methodology is the backbone of credible academic work. Quantitative methods emphasize measurement, statistics, and generalizability. Qualitative methods explore meaning, context, and depth. Mixed methods combine both paradigms. Key considerations: validity (are you measuring what you intend?), reliability (would results be consistent if repeated?), ethics (IRB approval), and transparency (can others replicate your study?)."
  },

  {
    id: "acad-010",
    title: "Group Project Conflict Resolution",
    description: "Team members address issues with a group project member who is not contributing.",
    level: "B1",
    category: "teamwork",
    characters: [
      { name: "Team Leader", role: "Student coordinating the project" },
      { name: "Concerned Member", role: "Diligent team member" },
      { name: "Struggling Member", role: "Team member falling behind" }
    ],
    dialogue: [
      { speaker: "Team Leader", text: "Thanks everyone for making time for this quick check-in. Our presentation is in ten days, and I wanted to assess where we stand with each person's assigned sections." },
      { speaker: "Concerned Member", text: "I have completed my section on market analysis and sent it to the shared folder yesterday. I am happy with how it turned out." },
      { speaker: "Team Leader", text: "Great work, Lisa. Mark, how is your progress on the financial projections section?" },
      { speaker: "Struggling Member", text: "(Looks uncomfortable) Honestly... I have not made as much progress as I should have. I have been dealing with some personal issues lately, and I fell behind on the research." },
      { speaker: "Concerned Member", text: "Mark, we are counting on your section. The financial data connects directly to my market analysis. Without it, we cannot finalize the integrated model." },
      { speaker: "Team Leader", text: "Let us pause for a moment. Mark, I appreciate your honesty about falling behind. That takes courage. Can you share what is happening so we can figure out how to support you?" },
      { speaker: "Struggling Member", text: "My mother has been unwell, and I have been spending evenings at the hospital. I did not want to burden the team with my personal problems, so I kept quiet. But you are right - I am letting everyone down." },
      { speaker: "Concerned Member", text: "Mark, I am sorry to hear about your mother. I had no idea. Of course family comes first. We are not angry - we were just worried about the project timeline." },
      { speaker: "Team Leader", text: "Here is what I propose: Mark, can you commit to completing a simplified version of your section by this Friday? Lisa and I can help fill in any gaps. Meanwhile, let us redistribute some of the less critical parts of your workload to give you breathing room." },
      { speaker: "Struggling Member", text: "I can definitely deliver a solid draft by Friday. Having the deadline extended by a few days and reducing scope makes this achievable. Thank you both for understanding." },
      { speaker: "Team Leader", text: "And going forward, please communicate early if you are struggling. We are a team - we succeed together and support each other through challenges. Shall we schedule a brief call on Thursday evening to check progress?" }
    ],
    vocabulary: [
      { word: "assess", meaning: "评估" },
      { word: "financial projections", meaning: "财务预测" },
      { word: "integrated model", meaning: "综合模型" },
      { word: "redistribute", meaning: "重新分配" },
      { word: "breathing room", meaning: "喘息空间/缓冲时间" },
      { word: "achievable", meaning: "可实现的" },
      { word: "communicate early", meaning: "提前沟通" },
      { word: "check-in", meaning: "检查进度/签到" }
    ],
    culturalNotes: "Group projects are ubiquitous in academia and mirror real-world teamwork dynamics. Common challenges include free-riding (social loafing), scheduling conflicts, unequal contribution, and communication breakdowns. Effective strategies: establish clear roles and deadlines upfront, use collaboration tools (Google Docs, Trello), address issues promptly and privately, focus on behaviors not personalities, and document contributions for fair grading."
  },

  // ============================================================
  // B2 Level - Upper Intermediate Academic Scenarios (3 dialogues)
  // ============================================================

  {
    id: "acad-011",
    title: "Defending a Thesis Proposal",
    description: "A PhD candidate presents and defends their thesis proposal to a committee.",
    level: "B2",
    category: "graduate research",
    characters: [
      { name: "Candidate", role: "PhD student defending proposal" },
      { name: "Committee Chair", role: "Lead professor on committee" },
      { name: "Committee Member 1", role: "External examiner" },
      { name: "Committee Member 2", role: "Methodology specialist" }
    ],
    dialogue: [
      { speaker: "Candidate", text: "Thank you, committee members, for your time today. My proposed dissertation examines the relationship between algorithmic curation practices on social media platforms and the formation of echo chambers in political discourse among users aged eighteen to thirty." },
      { speaker: "Committee Chair", text: "An timely and significant topic. Please walk us through your research questions and theoretical framework." },
      { speaker: "Candidate", text: "My primary research question asks: To what extent do recommendation algorithms contribute to ideological polarization compared to user-driven selective exposure? I draw on Sunstein's theory of echo chambers, Pariser's filter bubble concept, and recent computational social science literature on algorithmic mediation." },
      { speaker: "Committee Member 1", text: "The theoretical grounding is solid. However, I am concerned about causal identification. How do you propose to isolate algorithmic effects from confounding variables like pre-existing political beliefs and demographic factors?" },
      { speaker: "Candidate", text: "That is precisely the methodological challenge I address through a multi-method design. Phase one employs a randomized controlled experiment where participants interact with a simulated feed platform where we manipulate algorithmic curation parameters. Phase two uses large-scale observational data from a platform API partnership, analyzed with difference-in-differences estimation around algorithm updates." },
      { speaker: "Committee Member 2", text: "The RCT approach strengthens causal claims significantly. Regarding the observational phase, how will you address the fundamental problem of algorithmic opacity? Platform algorithms are proprietary black boxes." },
      { speaker: "Candidate", text: "An astute observation. I employ audit methodology - creating bot accounts with systematically varied characteristics and behavioral patterns, then comparing the content served to each account. While we cannot observe the algorithm directly, differential content delivery reveals its behavior. I acknowledge this limitation explicitly in the proposal." },
      { speaker: "Committee Chair", text: "What are the potential ethical implications of this research, particularly regarding informed consent and platform terms of service?" },
      { speaker: "Candidate", text: "Ethics are central to my design. The RCT phase has received IRB approval with full informed consent procedures. For the observational phase, I rely on publicly accessible API data aggregated at the population level, with no individual user identification. I have also consulted with the university's data ethics board regarding the audit methodology." },
      { speaker: "Committee Member 1", text: "Your proposal demonstrates methodological rigor and ethical awareness. I move to approve the proposal contingent on minor revisions to the literature review section to include more recent 2024 publications on generative AI's impact on content moderation." },
      { speaker: "Committee Chair", text: "Any objections? None? Then the proposal is conditionally approved. Congratulations, and we look forward to your defense in approximately eighteen months." }
    ],
    vocabulary: [
      { word: "dissertation", meaning: "学位论文" },
      { word: "algorithmic curation", meaning: "算法策展" },
      { word: "echo chambers", meaning: "回声室效应" },
      { word: "ideological polarization", meaning: "意识形态极化" },
      { word: "selective exposure", meaning: "选择性接触" },
      { word: "causal identification", meaning: "因果识别" },
      { word: "confounding variables", meaning: "混淆变量" },
      { word: "randomized controlled experiment", meaning: "随机对照实验" },
      { word: "difference-in-differences", meaning: "双重差分法" },
      { word: "algorithmic opacity", meaning: "算法不透明性" },
      { word: "proprietary", meaning: "专有的" },
      { word: "audit methodology", meaning: "审计方法" },
      { word: "IRB approval", meaning: "机构审查委员会批准" },
      { word: "informed consent", meaning: "知情同意" },
      { word: "conditionally approved", meaning: "有条件通过" }
    ],
    culturalNotes: "Thesis/dissertation defenses follow formal academic protocols varying by institution and country. In the US, defenses are public events with questioning from committee members. In some European systems, the opponent (external examiner) leads a more adversarial examination. Success depends on deep knowledge of the field, ability to defend methodological choices, acknowledging limitations honestly, and demonstrating original contribution to knowledge."
  },

  {
    id: "acad-012",
    title: "Academic Conference Networking",
    description: "Researchers network and discuss their work at an academic conference.",
    level: "B2",
    category: "professional development",
    characters: [
      { name: "Researcher A", role: "Graduate student presenting poster" },
      { name: "Researcher B", role: "Senior researcher from another university" },
      { name: "Researcher C", role: "Journal editor attending conference" }
    ],
    dialogue: [
      { speaker: "Researcher A", text: "Excuse me, Dr. Martinez? I attended your keynote speech this morning on computational linguistics applications in education. It was fascinating - particularly your point about transformer models changing how we assess second language acquisition." },
      { speaker: "Researcher B", text: "Thank you! I am always pleased when the keynote resonates with attendees. And you are...?" },
      { speaker: "Researcher A", text: "I am Yuki Tanaka, a doctoral candidate at the University of Melbourne. Actually, my poster presentation, which is right over there, builds on some of the ideas you mentioned - specifically using attention mechanisms to analyze learner errors in writing." },
      { speaker: "Researcher B", text: "How intriguing! Attention-based error analysis - that is a novel application. Walk me through your methodology briefly?" },
      { speaker: "Researcher A", text: "Certainly. I fine-tuned BERT on a corpus of 50,000 learner essays annotated with error types. The model learns to attend to syntactically problematic regions, and the attention weights reveal patterns in error distribution that traditional rule-based approaches miss. Early results suggest the model achieves eighty-two percent accuracy in error localization." },
      { speaker: "Researcher C", text: "(Joining conversation) Sorry to interrupt - I could not help overhearing. I am Dr. Sarah Kim, associate editor at the Journal of Educational Technology Research. This attention-based error analysis sounds like it could make a strong manuscript for our upcoming special issue on AI in language education." },
      { speaker: "Researcher A", text: "Dr. Kim, it is an honor to meet you. I have read several papers in JETR and admire the journal's rigorous peer review process. I would be very interested in potentially submitting once I complete the full study." },
      { speaker: "Researcher C", text: "We would welcome a submission. Given the novelty of your approach, I suggest targeting our special issue deadline in September. Dr. Martinez, would you be willing to provide informal feedback on Ms. Tanaka's work? Sometimes a brief conversation at a conference can shape a paper's direction profoundly." },
      { speaker: "Researcher B", text: "Absolutely. Yuki, let us exchange contact information. I would also like to invite you to present at our departmental seminar series at Stanford next semester - we host visiting researchers regularly, and your work aligns closely with our lab's interests." },
      { speaker: "Researcher A", text: "I am deeply honored by both invitations. This conference has exceeded my expectations. Networking like this is invaluable for early-career researchers." }
    ],
    vocabulary: [
      { word: "keynote speech", meaning: "主题演讲" },
      { word: "computational linguistics", meaning: "计算语言学" },
      { word: "transformer models", meaning: "Transformer模型" },
      { word: "second language acquisition", meaning: "第二语言习得" },
      { word: "poster presentation", meaning: "海报展示" },
      { word: "attention mechanisms", meaning: "注意力机制" },
      { word: "fine-tuned", meaning: "微调的" },
      { word: "corpus", meaning: "语料库" },
      { word: "syntactically", meaning: "句法上" },
      { word: "localization", meaning: "定位" },
      { word: "novelty", meaning: "新颖性" },
      { word: "manuscript", meaning: "手稿/论文" },
      { word: "peer review process", meaning: "同行评审过程" },
      { word: "early-career researcher", meaning: "早期职业研究者" }
    ],
    culturalNotes: "Academic conferences serve multiple purposes: disseminating research, receiving feedback, networking, and staying current with the field. Effective conference networking: prepare an elevator pitch about your research, ask thoughtful questions after presentations, exchange contact information professionally, follow up within a week via email, and maintain relationships beyond single interactions. Conferences vary in size from intimate specialized meetings (50-100 people) to massive annual gatherings (10,000+)."
  },

  {
    id: "acad-013",
    title: "Applying for Graduate School",
    description: "An undergraduate discusses grad school applications with an advisor.",
    level: "B2",
    category: "higher education",
    characters: [
      { name: "Applicant", role: "Senior undergraduate applying to grad school" },
      { name: "Advisor", role: "Career and academic counselor" }
    ],
    dialogue: [
      { speaker: "Applicant", text: "Dr. Patterson, thank you for seeing me. I am planning to apply to PhD programs in computer science for next fall, and I would value your guidance on strengthening my application." },
      { speaker: "Advisor", text: "Of course, James. PhD applications are competitive, especially at top-tier programs. Let us review each component systematically. First, your academic record - your GPA is 3.85, which is strong. How about your GRE scores?" },
      { speaker: "Applicant", text: "I took the GRE last month. Quantitative: 168 (94th percentile), Verbal: 162 (89th percentile), Analytical Writing: 5.0 (93rd percentile). I am particularly proud of the quantitative score given my focus on machine learning." },
      { speaker: "Advisor", text: "Excellent scores across all sections. Those will strengthen any application. Now, the most critical component for PhD admissions: research experience. Tell me about your research background." },
      { speaker: "Applicant", text: "I have worked in Professor Nakamura's AI lab for two years. We published one paper at NeurIPS last year on few-shot learning for medical image classification, and I am first author on a second paper currently under review at ICML on transfer learning in low-resource settings." },
      { speaker: "Advisor", text: "Two papers with you as first author on one - that is exceptional for an undergraduate. Top programs will view this very favorably. What about letters of recommendation?" },
      { speaker: "Applicant", text: "Professor Nakamura has agreed to write a strong letter. I am also requesting one from my algorithms professor, Dr. Weber, with whom I took two advanced courses and completed an independent study project. I am considering asking a third recommender from my summer research internship at Google Research." },
      { speaker: "Advisor", text: "Three strong letters from research supervisors is ideal. The Google Research connection adds valuable industry perspective. For your statement of purpose, what narrative arc are you considering?" },
      { speaker: "Applicant", text: "I want to frame my journey from initially studying computer science for software engineering to discovering my passion for research during Professor Nakamura's machine learning course. I plan to articulate my specific research interests in robust and interpretable AI, and explain why each program I am applying to is a good fit for those interests." },
      { speaker: "Advisor", text: "That narrative structure works well - it shows evolution of interest, self-awareness, and program-specific tailoring. Make sure each SOP is customized; admissions committees can spot generic essays immediately. How many programs are you targeting?" },
      { speaker: "Applicant", text: "Eight to ten programs ranging from reach schools like MIT and Stanford to match schools like UIUC and UW, plus a couple of safety options. I am also applying for NSF GRFP funding as a backup." },
      { speaker: "Advisor", text: "A well-balanced list with funding diversification. One final piece of advice: reach out to prospective faculty at your target programs now - a brief, thoughtful email expressing genuine interest in their work can sometimes influence admissions decisions positively. You have a strong profile, James. I am optimistic about your chances." }
    ],
    vocabulary: [
      { word: "competitive", meaning: "有竞争力的" },
      { word: "top-tier", meaning: "顶尖的" },
      { word: "percentile", meaning: "百分位" },
      { word: "few-shot learning", meaning: "少样本学习" },
      { word: "under review", meaning: "在审稿中" },
      { word: "transfer learning", meaning: "迁移学习" },
      { word: "low-resource settings", meaning: "低资源环境" },
      { word: "letters of recommendation", meaning: "推荐信" },
      { word: "independent study", meaning: "独立研究" },
      { word: "statement of purpose", meaning: "目的陈述" },
      { word: "narrative arc", meaning: "叙事弧线" },
      { word: "interpretable AI", meaning: "可解释人工智能" },
      { word: "tailoring", meaning: "量身定制" },
      { word: "reach/match/safety schools", meaning: "冲刺/匹配/保底学校" },
      { word: "prospective faculty", meaning: "潜在导师" }
    ],
    culturalNotes: "Graduate school admissions (especially PhD) prioritize research potential above all else: publications, research experience, letters from research supervisors, and a compelling research statement. Grades and test scores are threshold requirements - you need to be 'good enough' but excellence in research carries more weight. Application timelines typically run 12-18 months before intended enrollment. Funding (fellowships, assistantships) should be pursued simultaneously with applications."
  }
];
