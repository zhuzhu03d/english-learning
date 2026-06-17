var businessScenarios = [
  // ============================================================
  // A1 Level - Beginner Business Scenarios (4 dialogues)
  // ============================================================

  {
    id: "biz-001",
    title: "Introducing Yourself at Work",
    description: "A new employee introduces themselves to colleagues on their first day.",
    level: "A1",
    category: "workplace basics",
    characters: [
      { name: "New Employee", role: "New team member" },
      { name: "Colleague", role: "Existing staff member" }
    ],
    dialogue: [
      { speaker: "Colleague", text: "Hi there! You must be the new person. I am Lisa from the marketing department." },
      { speaker: "New Employee", text: "Hello, Lisa. Nice to meet you. My name is David Chen. I started today as a sales assistant." },
      { speaker: "Colleague", text: "Welcome to the company, David! How is your first day going so far?" },
      { speaker: "New Employee", text: "It is great! Everyone has been very friendly. I am still learning where everything is." },
      { speaker: "Colleague", text: "Do not worry. It takes a little time. If you need any help, just ask me or anyone on the team." },
      { speaker: "New Employee", text: "That is very kind of you, Lisa. Thank you!" },
      { speaker: "Colleague", text: "No problem at all. By the way, we usually have lunch together at twelve thirty in the cafeteria. You are welcome to join us." },
      { speaker: "New Employee", text: "I would love that. Thank you for the invitation!" }
    ],
    vocabulary: [
      { word: "marketing department", meaning: "市场部" },
      { word: "sales assistant", meaning: "销售助理" },
      { word: "friendly", meaning: "友好的" },
      { word: "cafeteria", meaning: "食堂/餐厅" },
      { word: "invitation", meaning: "邀请" },
      { word: "welcome", meaning: "欢迎" }
    ],
    culturalNotes: "In most English-speaking workplaces, introducing yourself with a firm handshake (in person), a smile, and brief mention of your role is standard practice. First impressions matter greatly in professional settings. Being open and approachable helps build rapport quickly with new colleagues."
  },

  {
    id: "biz-002",
    title: "Answering a Phone Call",
    description: "An office worker handles an incoming business phone call.",
    level: "A1",
    category: "communication",
    characters: [
      { name: "Receptionist", role: "Office receptionist" },
      { name: "Caller", role: "Client calling the company" }
    ],
    dialogue: [
      { speaker: "Receptionist", text: "Good morning. Thank you for calling Bright Solutions. This is Amy speaking. How may I help you?" },
      { speaker: "Caller", text: "Hello. I would like to speak to Mr. Thompson in the sales department, please." },
      { speaker: "Receptionist", text: "Certainly. May I ask who is calling, please?" },
      { speaker: "Caller", text: "This is Jennifer Wang from Global Trade Company." },
      { speaker: "Receptionist", text: "Thank you, Ms. Wang. One moment please, I will connect you to Mr. Thompson's line." },
      { speaker: "Caller", text: "Thank you." },
      { speaker: "Receptionist", text: "(After a moment) I am sorry, but Mr. Thompson is currently in a meeting. Would you like to leave a message, or would you prefer I have him call you back later?" },
      { speaker: "Caller", text: "Could you please ask him to call me back? My number is 555-0192." },
      { speaker: "Receptionist", text: "Of course. Let me confirm: Jennifer Wang from Global Trade Company, number 555-0192. Is that correct?" },
      { speaker: "Caller", text: "Yes, that is correct. Thank you very much." },
      { speaker: "Receptionist", text: "You are welcome. I will make sure he gets the message. Have a wonderful day!" }
    ],
    vocabulary: [
      { word: "receptionist", meaning: "前台接待员" },
      { word: "connect", meaning: "接通（电话）" },
      { word: "line", meaning: "线路/分机" },
      { word: "leave a message", meaning: "留言" },
      { word: "call back", meaning: "回电" },
      { word: "confirm", meaning: "确认" }
    ],
    culturalNotes: "Professional phone etiquette includes answering within three rings, speaking clearly, using the caller's name, and always confirming details before ending the call. In many companies, it is standard to state your name and department when answering. Taking accurate messages is a critical skill."
  },

  {
    id: "biz-003",
    title: "Scheduling a Meeting",
    description: "Two colleagues schedule a meeting time via email.",
    level: "A1",
    category: "meetings",
    characters: [
      { name: "Manager", role: "Team manager" },
      { name: "Team Member", role: "Project team member" }
    ],
    dialogue: [
      { speaker: "Manager", text: "Hi Sarah. Do you have a few minutes? I would like to schedule a meeting to discuss the new project plan." },
      { speaker: "Team Member", text: "Sure, Mr. Park. When were you thinking of having this meeting?" },
      { speaker: "Manager", text: "Would Tuesday morning work for you? Maybe around ten o'clock?" },
      { speaker: "Team Member", text: "Tuesday at ten... Let me check my calendar. Yes, that time is free for me." },
      { speaker: "Manager", text: "Perfect. The meeting will be in Conference Room B on the third floor. It should take about one hour." },
      { speaker: "Team Member", text: "Should I prepare anything before the meeting?" },
      { speaker: "Manager", text: "Yes, please bring the project report you prepared last week. Also, think about any questions or ideas you want to share." },
      { speaker: "Team Member", text: "Understood. I will bring the report and prepare my notes. Who else will attend the meeting?" },
      { speaker: "Manager", text: "Just you, me, and Tom from the design team. I will send a calendar invitation to everyone today." },
      { speaker: "Team Member", text: "Great. I look forward to discussing the project with you then." }
    ],
    vocabulary: [
      { word: "schedule", meaning: "安排/日程" },
      { word: "calendar", meaning: "日历" },
      { word: "conference room", meaning: "会议室" },
      { word: "attend", meaning: "参加" },
      { word: "calendar invitation", meaning: "日历邀请" },
      { word: "prepare", meaning: "准备" }
    ],
    culturalNotes: "Meeting culture varies globally. In some cultures (Germany, Switzerland), meetings start precisely on time and follow strict agendas. In others (Latin America, Middle East), meetings may start late and involve more social conversation first. Always arrive on time unless you know the local norm suggests otherwise."
  },

  {
    id: "biz-004",
    title: "Asking for Help with a Task",
    description: "An employee asks a colleague for assistance with work.",
    level: "A1",
    category: "teamwork",
    characters: [
      { name: "Junior Staff", role: "New employee needing help" },
      { name: "Senior Colleague", role: "Experienced coworker" }
    ],
    dialogue: [
      { speaker: "Junior Staff", text: "Excuse me, Mark. Do you have a moment? I need some help with the spreadsheet." },
      { speaker: "Senior Colleague", text: "Hi, James. Sure, what seems to be the problem?" },
      { speaker: "Junior Staff", text: "I am trying to create a formula to calculate the total sales for each region, but it is not working correctly. The numbers do not add up right." },
      { speaker: "Senior Colleague", text: "Let me take a look. Can you show me what you have done so far?" },
      { speaker: "Junior Staff", text: "Here is my screen. I used the SUM function for column C, but the result looks wrong." },
      { speaker: "Senior Colleague", text: "I see the issue. Your range includes the header row, which contains text instead of numbers. Change the range from C1:C20 to C2:C20, and it should work perfectly." },
      { speaker: "Junior Staff", text: "Oh! That makes sense now. Let me try that." },
      { speaker: "Senior Colleague", text: "There you go. The total is correct now. Remember, when using functions like SUM or AVERAGE, make sure your data range only includes numbers." },
      { speaker: "Junior Staff", text: "Thank you so much, Mark. You saved me a lot of time!" },
      { speaker: "Senior Colleague", text: "Anytime, James. Do not hesitate to ask if you get stuck again. We are all here to help each other." }
    ],
    vocabulary: [
      { word: "spreadsheet", meaning: "电子表格" },
      { word: "formula", meaning: "公式" },
      { word: "calculate", meaning: "计算" },
      { word: "function", meaning: "函数" },
      { word: "range", meaning: "范围" },
      { word: "header row", meaning: "标题行" },
      { word: "hesitate", meaning: "犹豫" }
    ],
    culturalNotes: "Asking for help is viewed positively in most collaborative workplace cultures as a sign of engagement and desire to learn. However, in some competitive environments, asking too many questions without attempting to solve problems independently can be perceived negatively. A good rule: try to solve it yourself first for 15 minutes, then ask."
  },

  // ============================================================
  // A2 Level - Elementary Business Scenarios (5 dialogues)
  // ============================================================

  {
    id: "biz-005",
    title: "Job Interview Introduction",
    description: "A candidate introduces themselves during a job interview.",
    level: "A2",
    category: "interviews",
    characters: [
      { name: "Interviewer", role: "Hiring manager" },
      { name: "Candidate", role: "Job applicant" }
    ],
    dialogue: [
      { speaker: "Interviewer", text: "Good afternoon. Thank you for coming in today. Please have a seat. Shall we begin?" },
      { speaker: "Candidate", text: "Thank you. I appreciate the opportunity." },
      { speaker: "Interviewer", text: "Let us start with the basics. Could you tell me a little about yourself?" },
      { speaker: "Candidate", text: "Certainly. My name is Liu Mei, and I graduated from Beijing University of Technology last year with a degree in Business Administration. During university, I completed two internships - one at a marketing agency and another at an e-commerce company." },
      { speaker: "Interviewer", text: "That sounds like solid experience. What did you learn from those internships?" },
      { speaker: "Candidate", text: "At the marketing agency, I learned how to create social media content plans and analyze campaign performance data. At the e-commerce company, I worked on customer service and learned how to handle client complaints professionally." },
      { speaker: "Interviewer", text: "Interesting. Why are you interested in joining our company specifically?" },
      { speaker: "Candidate", text: "I have been following your company's growth for the past two years. I admire your innovative products and your commitment to sustainability. I believe my skills in digital marketing would be a good fit for your expanding online presence." },
      { speaker: "Interviewer", text: "We certainly value innovation here. What would you say is your greatest strength?" },
      { speaker: "Candidate", text: "I believe my greatest strength is adaptability. I learn new tools and processes quickly, and I enjoy working in fast-paced environments where things change frequently." }
    ],
    vocabulary: [
      { word: "internship", meaning: "实习" },
      { word: "Business Administration", meaning: "工商管理" },
      { word: "campaign", meaning: "活动/战役" },
      { word: "sustainability", meaning: "可持续性" },
      { word: "innovative", meaning: "创新的" },
      { word: "adaptability", meaning: "适应能力" },
      { word: "fast-paced", meaning: "快节奏的" }
    ],
    culturalNotes: "The 'tell me about yourself' question is almost universal in job interviews. The best answers follow the 'present-past-future' structure: who you are now, relevant background/experience, and why you are here. Keep it under 2 minutes, focus on professional achievements, and connect your background to the specific role."
  },

  {
    id: "biz-006",
    title: "Writing a Business Email",
    description: "An employee drafts and discusses a formal email to a client.",
    level: "A2",
    category: "email communication",
    characters: [
      { name: "Employee", role: "Account manager writing email" },
      { name: "Supervisor", role: "Manager reviewing the email" }
    ],
    dialogue: [
      { speaker: "Employee", text: "Ms. Johnson, could you review this email draft I wrote to our client, Apex Corporation? I want to make sure the tone is appropriate." },
      { speaker: "Supervisor", text: "Of course. Let me read through it. (Reading) Hmm, overall it is well-written, but let me suggest a few improvements." },
      { speaker: "Employee", text: "Please go ahead. I am still learning how to write professional emails." },
      { speaker: "Supervisor", text: "First, the opening could be more formal. Instead of 'Hey Mr. Tanaka,' use 'Dear Mr. Tanaka,' since this is a new client relationship. Second, in the second paragraph, avoid using exclamation marks. They can seem too casual for business correspondence." },
      { speaker: "Employee", text: "I see. What about the part where I explain the delay in delivery?" },
      { speaker: "Supervisor", text: "Be direct but polite. Use phrases like 'We sincerely apologize for the inconvenience caused by the slight delay' rather than making excuses. Clients appreciate honesty combined with professionalism. Also, offer a concrete solution - mention the new delivery date clearly." },
      { speaker: "Employee", text: "Should I attach the updated invoice as well?" },
      { speaker: "Supervisor", text: "Yes, definitely. And end with a clear call to action such as 'Please confirm receipt of this email and let us know if you have any questions.' Sign off with 'Best regards' followed by your full name, title, and contact information." },
      { speaker: "Employee", text: "Thank you for the detailed feedback. I will revise it accordingly." },
      { speaker: "Supervisor", text: "You are doing well. Professional writing takes practice. Send me the revised version when you finish, and I will give it one final check." }
    ],
    vocabulary: [
      { word: "draft", meaning: "草稿" },
      { word: "tone", meaning: "语气" },
      { word: "appropriate", meaning: "恰当的" },
      { word: "correspondence", meaning: "通信/函件" },
      { word: "concrete solution", meaning: "具体的解决方案" },
      { word: "call to action", meaning: "行动号召" },
      { word: "sign off", meaning: "结尾署名" },
      { word: "revise", meaning: "修改" }
    ],
    culturalNotes: "Email etiquette differs by culture. US business emails tend to be concise and informal ('Hi [Name]' is common). UK emails are more formal ('Dear Mr./Ms. [Surname]'). German/Japanese business emails are highly structured and formal. Always match the formality level of the recipient's previous communications when replying."
  },

  {
    id: "biz-007",
    title: "Presenting Sales Figures",
    description: "A sales representative presents monthly results to the team.",
    level: "A2",
    category: "presentations",
    characters: [
      { name: "Presenter", role: "Sales representative" },
      { name: "Audience", role: "Team members listening" }
    ],
    dialogue: [
      { speaker: "Presenter", text: "Good morning, everyone. Thank you for joining today's sales review meeting. I would like to present our performance figures for the month of March." },
      { speaker: "Audience", text: "Go ahead. We are ready." },
      { speaker: "Presenter", text: "Let us start with the positive news. Our total revenue for March reached $245,000, which represents a twelve percent increase compared to February. This exceeded our target of $220,000." },
      { speaker: "Audience", text: "That is impressive growth. Which product line drove the increase?" },
      { speaker: "Presenter", text: "Excellent question. The software solutions division was our top performer, contributing forty-five percent of total revenue. Our new cloud-based product alone generated $78,000 in its first full month." },
      { speaker: "Audience", text: "What about the hardware side? I heard we faced some supply chain issues." },
      { speaker: "Presenter", text: "You are correct. Hardware sales declined by eight percent due to component shortages. However, we managed to partially offset this by increasing our service and maintenance contracts by fifteen percent." },
      { speaker: "Audience", text: "What are your projections for April?" },
      { speaker: "Presenter", text: "Based on current pipeline opportunities, I forecast total revenue of approximately $265,000 for April, representing another eight percent growth. We also have three major proposals pending decision next week." },
      { speaker: "Audience", text: "Well done on the presentation. The data is clear and actionable." }
    ],
    vocabulary: [
      { word: "revenue", meaning: "收入" },
      { word: "target", meaning: "目标" },
      { word: "product line", meaning: "产品线" },
      { word: "division", meaning: "部门" },
      { word: "supply chain", meaning: "供应链" },
      { word: "offset", meaning: "抵消" },
      { word: "projections", meaning: "预测" },
      { word: "pipeline", meaning: "销售管道/潜在客户群" }
    ],
    culturalNotes: "Data-driven presentations are standard in modern business. Key principles: lead with key findings (not bury them), use visual aids (charts/graphs) effectively, anticipate questions, and keep slides minimal. In Western cultures, presenters often encourage Q&A throughout; in Asian cultures, questions are typically reserved until the end out of respect."
  },

  {
    id: "biz-008",
    title: "Negotiating a Deal",
    description: "Two business people negotiate pricing and terms for a contract.",
    level: "A2",
    category: "negotiation",
    characters: [
      { name: "Buyer", role: "Procurement manager" },
      { name: "Seller", role: "Sales director" }
    ],
    dialogue: [
      { speaker: "Buyer", text: "Thank you for sending over the proposal. We have reviewed it carefully, but we have concerns about the pricing." },
      { speaker: "Seller", text: "I understand. What specific aspects of the pricing would you like to discuss?" },
      { speaker: "Buyer", text: "Your quoted price of $150 per unit is above our budget. We were expecting something closer to $120 per unit based on market rates." },
      { speaker: "Seller", text: "I appreciate your transparency. Our price reflects the premium quality of materials and the extended three-year warranty we include. Most competitors only offer one-year coverage." },
      { speaker: "Buyer", text: "The quality is not in question. However, we are planning to order five thousand units annually. Does volume not qualify us for better pricing?" },
      { speaker: "Seller", text: "It absolutely does. For orders exceeding three thousand units, we offer a tiered discount structure. At five thousand units, I can reduce the unit price to $135." },
      { speaker: "Buyer", text: "$135 is closer, but still higher than our target. If we commit to a two-year contract instead of one year, can you meet us at $125?" },
      { speaker: "Seller", text: "A two-year commitment is valuable to us. Let me run the numbers internally... I can authorize $128 per unit with a two-year agreement. This represents a fourteen percent discount from our original quote." },
      { speaker: "Buyer", text: "$128 with a two-year term and the same warranty terms. I think we can work with that. When can you send the revised proposal?" },
      { speaker: "Seller", text: "I will have it to you by tomorrow morning. Shall we aim to sign the contract by Friday?" },
      { speaker: "Buyer", text: "Friday works for us. Thank you for being flexible." }
    ],
    vocabulary: [
      { word: "procurement", meaning: "采购" },
      { word: "quote", meaning: "报价" },
      { word: "premium quality", meaning: "优质" },
      { word: "warranty", meaning: "保修" },
      { word: "volume", meaning: "数量/批量" },
      { word: "tiered discount", meaning: "阶梯折扣" },
      { word: "authorize", meaning: "授权/批准" },
      { word: "flexible", meaning: "灵活的" }
    ],
    culturalNotes: "Negotiation styles vary significantly across cultures. Americans tend toward competitive, win-lose negotiation focusing on contracts. Japanese negotiators emphasize relationship-building and consensus, often requiring multiple meetings before decisions. Middle Eastern negotiations involve extensive social bonding before business discussion. Understanding counterparty culture dramatically improves negotiation outcomes."
  },

  {
    id: "biz-009",
    title: "Giving Feedback to a Team Member",
    description: "A supervisor provides constructive feedback to an employee.",
    level: "A2",
    category: "management",
    characters: [
      { name: "Manager", role: "Team leader" },
      { name: "Employee", role: "Staff member receiving feedback" }
    ],
    dialogue: [
      { speaker: "Manager", text: "Alex, thank you for meeting with me. I wanted to have a quick chat about your recent work on the Alpha Project." },
      { speaker: "Employee", text: "Of course. Is everything okay?" },
      { speaker: "Manager", text: "Overall, you have done some excellent work. Your technical analysis in phase one was outstanding, and the client was very impressed with your data visualization skills." },
      { speaker: "Employee", text: "Thank you. I put a lot of effort into that part." },
      { speaker: "Manager", text: "And it showed. However, I noticed that during the past two weeks, several deadline submissions came in later than expected. For example, the weekly status report due last Thursday arrived on Monday morning." },
      { speaker: "Employee", text: "You are right. I apologize for that. I had some personal matters that affected my schedule." },
      { speaker: "Manager", text: "I completely understand that life happens. My concern is not about one instance but about maintaining consistent communication. If you foresee any delays, please let me know in advance so we can adjust timelines together." },
      { speaker: "Employee", text: "That is fair feedback. I will make sure to communicate proactively going forward. Is there anything else I should improve?" },
      { speaker: "Manager", text: "One more suggestion: consider using the project management tool more actively to update your task status daily. This way, the whole team stays informed without needing to chase updates." },
      { speaker: "Employee", text: "Great idea. I will start doing that from today. Thanks for the constructive feedback, and I really appreciate that you started with the positives." },
      { speaker: "Manager", text: "Always happy to help you grow. You have great potential, Alex. Let us check in again in two weeks to see how things are progressing." }
    ],
    vocabulary: [
      { word: "constructive feedback", meaning: "建设性反馈" },
      { word: "outstanding", meaning: "出色的" },
      { word: "visualization", meaning: "可视化" },
      { word: "deadline", meaning: "截止日期" },
      { word: "proactively", meaning: "主动地" },
      { word: "chase updates", meaning: "催促更新" },
      { word: "potential", meaning: "潜力" }
    ],
    culturalNotes: "The 'sandwich method' (positive-feedback-positive) is widely taught but increasingly debated - some argue it dilutes the message. More effective approaches include: be specific (cite examples), focus on behavior not personality, be timely (feedback soon after the event), and make it a two-way conversation. Cultural context matters: direct feedback is valued in Dutch/German cultures; indirect approaches are preferred in many Asian cultures."
  },

  // ============================================================
  // B1 Level - Intermediate Business Scenarios (5 dialogues)
  // ============================================================

  {
    id: "biz-010",
    title: "Leading a Team Meeting",
    description: "A project manager leads a productive team meeting.",
    level: "B1",
    category: "meetings",
    characters: [
      { name: "PM", role: "Project Manager leading meeting" },
      { name: "Dev Lead", role: "Development team lead" },
      { name: "Designer", role: "UI/UX designer" },
      { name: "QA", role: "Quality assurance specialist" }
    ],
    dialogue: [
      { speaker: "PM", text: "Good morning, everyone. Let us get started. Today's agenda covers three items: sprint progress review, blocker discussion, and planning for the upcoming release. First, Rachel, could you give us a development update?" },
      { speaker: "Dev Lead", text: "Sure. We completed six out of eight planned stories this sprint. The user authentication module is fully implemented and passed all unit tests. However, we encountered an unexpected issue with the payment gateway integration." },
      { speaker: "PM", text: "Could you elaborate on the payment integration issue? Is this a critical blocker?" },
      { speaker: "Dev Lead", text: "Unfortunately, yes. The third-party API documentation does not match the actual implementation. Their sandbox environment returns different error codes than documented. We have raised a ticket with their support team, but they have not responded yet." },
      { speaker: "QA", text: "From a testing perspective, this blocks our end-to-end test scenarios for the checkout flow. Without resolution, we cannot sign off on the release candidate." },
      { speaker: "Designer", text: "Does this affect the frontend work I have been doing on the checkout UI?" },
      { speaker: "Dev Lead", text: "Not directly. You can continue building the interface components. But we should coordinate on the error handling states - what the user sees when a payment fails." },
      { speaker: "PM", text: "Good point. Let us address this systematically. Rachel, escalate the API issue to their account manager directly - copy me on that email. Mike from QA, document all the edge cases we need to test once the API is fixed. Sophia, prepare mock error screens for the designer handoff." },
      { speaker: "Dev Lead", text: "Will do. I will reach out to their technical support as well through the developer community forum." },
      { speaker: "PM", text: "Excellent. Moving to item two - timeline implications. If the API issue is resolved by Wednesday, we can still hit our Friday release date. Otherwise, we need to evaluate whether to ship without the payment feature or postpone the entire release." },
      { speaker: "QA", text: "My recommendation would be to ship other features on schedule and deliver payments as a hotfix patch. This minimizes risk to the stable features while keeping our commitment to the client." },
      { speaker: "PM", text: "That is a sound strategy. Let us tentatively adopt that approach but revisit on Wednesday. Any other concerns before we wrap up?" },
      { speaker: "All", text: "No, that covers everything." },
      { speaker: "PM", text: "Great. Meeting adjourned. Action items have been distributed via email. See you all at standup tomorrow." }
    ],
    vocabulary: [
      { word: "sprint", meaning: "冲刺（敏捷开发术语）" },
      { word: "blocker", meaning: "阻碍因素/障碍" },
      { word: "elaborate", meaning: "详细说明" },
      { word: "sandbox environment", meaning: "沙箱环境" },
      { word: "end-to-end testing", meaning: "端到端测试" },
      { word: "release candidate", meaning: "发布候选版本" },
      { word: "escalate", meaning: "升级/上报" },
      { word: "edge cases", meaning: "边缘情况" },
      { word: "hotfix", meaning: "热修复" },
      { word: "adjourned", meaning: "休会/结束" }
    ],
    culturalNotes: "Effective meetings follow clear structures: agenda distributed in advance, time-boxed discussions, assigned action items with owners and deadlines, and follow-up summaries. Stand-up meetings (daily 15-minute syncs) originated from Agile/Scrum methodology and have spread globally. Research shows meetings without clear agendas waste significant organizational time."
  },

  {
    id: "biz-011",
    title: "Handling an Angry Customer",
    description: "A customer service representative manages a complaint from an upset client.",
    level: "B1",
    category: "customer service",
    characters: [
      { name: "CSR", role: "Customer service representative" },
      { name: "Customer", role: "Dissatisfied client" }
    ],
    dialogue: [
      { speaker: "Customer", text: "I have been on hold for twenty minutes! This is absolutely unacceptable. I need to speak to a manager immediately!" },
      { speaker: "CSR", text: "I sincerely apologize for the long wait time, Ms. Patterson. I understand your frustration, and I am here to help you resolve this issue personally. My name is Daniel, and I will be handling your case from start to finish." },
      { speaker: "Customer", text: "Your company charged my credit card twice for the same order - $847 dollars twice! I have been trying to get this resolved for three days!" },
      { speaker: "CSR", text: "I completely understand how alarming that must be, and I am sorry this has taken so long to address. May I have your order number so I can pull up your account immediately?" },
      { speaker: "Customer", text: "Order number ORD-78234. Date was March fifteenth." },
      { speaker: "CSR", text: "Thank you. I can see the transaction history now. You are absolutely correct - there is a duplicate charge of $847.00 processed on March fifteenth at 2:34 PM. This appears to be a system error on our end." },
      { speaker: "Customer", text: "When will I get my money back? I need these funds available." },
      { speaker: "CSR", text: "I am initiating a refund for the duplicate charge right now. The refund will appear on your statement within three to five business days. Additionally, because of the inconvenience and delay you experienced, I would like to issue a fifty-dollar store credit to your account as a gesture of goodwill." },
      { speaker: "Customer", text: "Well... that is more reasonable than what I was told yesterday. The previous agent said it would take ten days." },
      { CSR: "speaker", text: "I have escalated this to priority processing, which accelerates the refund timeline. I am also noting your account so that if the refund does not appear by Thursday, you can call this direct line and reference case number CS-99421." },
      { speaker: "Customer", text: "Fine. I suppose that is acceptable. Please make sure this actually gets done this time." },
      { speaker: "CSR", text: "Absolutely. I will personally monitor this case and send you a confirmation email within the hour with all the details. Is there anything else I can assist you with today, Ms. Patterson?" },
      { speaker: "Customer", text: "No, that will be all. Thank you for finally taking this seriously." },
      { speaker: "CSR", text: "Thank you for your patience, and again, I apologize for the experience. Have a pleasant rest of your day." }
    ],
    vocabulary: [
      { word: "unacceptable", meaning: "不可接受的" },
      { word: "frustration", meaning: "沮丧/挫败感" },
      { word: "duplicate charge", meaning: "重复扣款" },
      { word: "transaction history", meaning: "交易记录" },
      { word: "initiate", meaning: "启动" },
      { word: "gesture of goodwill", meaning: "善意表示" },
      { word: "priority processing", meaning: "优先处理" },
      { word: "monitor", meaning: "监控/跟进" }
    ],
    culturalNotes: "The LEARN model is effective for complaint handling: Listen actively, Empathize genuinely, Apologize sincerely, Resolve the problem, Notify of actions taken. Never argue with angry customers or blame others. De-escalation techniques include lowering your voice, using calm language, acknowledging emotions, and offering concrete solutions. Customer lifetime value far exceeds the cost of resolving complaints well."
  },

  {
    id: "biz-012",
    title: "Pitching a Business Idea",
    description: "An entrepreneur presents a startup idea to potential investors.",
    level: "B1",
    category: "presentations",
    characters: [
      { name: "Founder", role: "Startup founder pitching" },
      { name: "Investor", role: "Venture capital investor" }
    ],
    dialogue: [
      { speaker: "Founder", text: "Thank you for taking the time to meet with me today. I am excited to present EcoPack, a sustainable packaging solution that I believe addresses a multi-billion dollar market opportunity." },
      { speaker: "Investor", text: "I have reviewed your executive summary. The packaging space is indeed crowded. What makes EcoPack different?" },
      { speaker: "Founder", text: "Great question. Existing biodegradable packaging either costs three times more than plastic or degrades too slowly to be truly eco-friendly. Our proprietary material, made from agricultural waste like rice husks and sugarcane bagasse, costs only fifteen percent more than conventional plastic while decomposing completely within ninety days." },
      { speaker: "Investor", text: "The cost advantage is compelling. But manufacturing at scale is where most material startups fail. What is your production strategy?" },
      { speaker: "Founder", text: "Rather than building our own factories, we license our formulation to existing packaging manufacturers. They already have the equipment and distribution channels. We charge a royalty per ton produced plus an annual licensing fee. This asset-light model allows rapid scaling with minimal capital expenditure." },
      { speaker: "Investor", text: "Smart approach. Tell me about traction. Who are your pilot customers?" },
      { speaker: "Founder", text: "We have signed letters of intent with three regional food chains covering four hundred stores combined. Two are running ninety-day pilots starting next month. Early feedback from our lab samples has been overwhelmingly positive - they report comparable durability to plastic at a price point their operations can absorb." },
      { speaker: "Investor", text: "Impressive. What is your ask for this round?" },
      { speaker: "Founder", text: "We are raising two million dollars at a pre-money valuation of eight million. The funds will go primarily toward R&D for food-contact certification, expanding our patent portfolio, and hiring a VP of Business Development to accelerate licensing deals." },
      { speaker: "Investor", text: "The fundamentals are strong. I would like to introduce you to a partner firm that specializes in clean-tech investments. Would you be open to a joint session next week?" },
      { speaker: "Founder", text: "That would be fantastic. I appreciate the introduction and your thoughtful feedback." }
    ],
    vocabulary: [
      { word: "pitch", meaning: "路演/推介" },
      { word: "proprietary", meaning: "专有的/专利的" },
      { word: "biodegradable", meaning: "可生物降解的" },
      { word: "decompose", meaning: "分解" },
      { word: "asset-light model", meaning: "轻资产模式" },
      { word: "capital expenditure", meaning: "资本支出" },
      { word: "traction", meaning: "吸引力/进展" },
      { word: "letters of intent", meaning: "意向书" },
      { word: "pre-money valuation", meaning: "投前估值" },
      { word: "patent portfolio", meaning: "专利组合" }
    ],
    culturalNotes: "Startup pitch decks typically follow a 10-12 slide structure: Problem, Solution, Market Size, Product, Traction, Business Model, Competition, Team, Financials, and Ask. Investors invest in teams as much as ideas. Practice your pitch repeatedly; the average successful pitch takes 50+ hours of preparation. Know your numbers cold - investors will probe deeply."
  },

  {
    id: "biz-013",
    title: "Discussing Remote Work Policies",
    description: "HR and management discuss implementing flexible work arrangements.",
    level: "B1",
    category: "human resources",
    characters: [
      { name: "HR Director", role: "Head of Human Resources" },
      { name: "Operations Head", role: "Chief Operations Officer" },
      { name: "IT Manager", role: "Technology infrastructure lead" }
    ],
    dialogue: [
      { speaker: "HR Director", text: "Thank you both for joining. As you know, our recent employee survey indicated that seventy-two percent of staff would prefer a hybrid work model. Today I want to discuss feasibility and implementation." },
      { speaker: "Operations Head", text: "I have reviewed the survey data. While I understand the demand, my concern is operational continuity. How do we ensure collaboration and productivity when teams are physically dispersed?" },
      { speaker: "HR Director", text: "Valid concern. Research from Stanford University shows remote workers are actually thirteen percent more productive on average. The key is establishing clear frameworks rather than default skepticism." },
      { speaker: "IT Manager", text: "From a technology standpoint, we are well-positioned. Our cloud infrastructure supports secure remote access. We already use collaboration tools like Slack and Zoom extensively. The main gap is in equipment - about forty percent of employees lack adequate home office setups." },
      { speaker: "Operations Head", text: "Equipment costs are manageable. My bigger worry is culture erosion. Spontaneous innovation happens in hallways and around coffee machines. How do we replicate that digitally?" },
      { speaker: "HR Director", text: "Several leading companies have solved this through intentional design. Google mandates three 'collaboration days' per week in-office. Spotify uses a 'work from anywhere' model but requires quarterly in-person team retreats. We could adopt a similar hybrid approach." },
      { speaker: "IT Manager", text: "I recommend a phased rollout. Start with a pilot program involving two departments for three months. Measure productivity metrics, employee satisfaction scores, and collaboration quality before company-wide implementation." },
      { speaker: "Operations Head", text: "A pilot sounds reasonable. Which departments would you propose?" },
      { speaker: "HR Director", text: "Engineering and Marketing - both have demonstrated strong independent work capabilities in our assessment. Plus, they represent different work styles, giving us diverse data points." },
      { speaker: "IT Manager", text: "I can have the infrastructure ready within two weeks. We would need to procure laptops and monitors for about thirty employees in the pilot group." },
      { speaker: "HR Director", text: "Excellent. Let us draft a policy framework incorporating: core collaboration hours, home office stipend, communication protocols, and performance measurement criteria. I will circulate a draft by Friday for your input." }
    ],
    vocabulary: [
      { word: "hybrid work model", meaning: "混合办公模式" },
      { word: "feasibility", meaning: "可行性" },
      { word: "operational continuity", meaning: "运营连续性" },
      { word: "dispersed", meaning: "分散的" },
      { word: "infrastructure", meaning: "基础设施" },
      { word: "culture erosion", meaning: "文化侵蚀" },
      { word: "phased rollout", meaning: "分阶段推出" },
      { word: "stipend", meaning: "津贴/补贴" },
      { word: "protocols", meaning: "协议/规范" }
    ],
    culturalNotes: "Remote work accelerated dramatically post-2020. Companies like GitLab, Buffer, and Zapier operate as fully distributed organizations with no headquarters. Key success factors include: async-first communication, documented decision-making, regular virtual social events, clear outcome-based metrics (not hours logged), and investment in employee home office equipment."
  },

  {
    id: "biz-014",
    title: "Resolving a Workplace Conflict",
    description: "A mediator helps two colleagues resolve a disagreement.",
    level: "B1",
    category: "conflict resolution",
    characters: [
      { name: "Mediator", role: "HR mediator" },
      { name: "Person A", role: "Employee involved in conflict" },
      { name: "Person B", role: "Other employee in conflict" }
    ],
    dialogue: [
      { speaker: "Mediator", text: "Thank you both for agreeing to this mediation session. My goal today is to facilitate a constructive conversation that leads to a mutually acceptable resolution. Before we begin, let us agree on ground rules: one person speaks at a time, no interruptions, and we focus on issues not personalities." },
      { speaker: "Person A", text: "I agree to those terms." },
      { speaker: "Person B", text: "Same here." },
      { speaker: "Mediator", text: "Excellent. Person A, would you like to describe the situation from your perspective?" },
      { speaker: "Person A", text: "Over the past month, I feel that my contributions to the quarterly report have been consistently overlooked. During team meetings, Person B presents ideas that I originally proposed without giving me credit. This happened three times that I can document." },
      { speaker: "Mediator", text: "Thank you for being specific. Person B, how do you respond to this observation?" },
      { speaker: "Person B", text: "I am surprised to hear this. Honestly, I did not realize I was doing that. Sometimes during presentations, ideas come up organically in discussion, and I may not have been careful about attribution. It was never intentional." },
      { speaker: "Mediator", text: "This is a common dynamic. Intent versus impact - the impact was real regardless of intent. Person A, how did this make you feel?" },
      { speaker: "Person A", text: "Undervalued and invisible. I put significant effort into my research, and when someone else gets recognition for it, it affects my motivation and sense of belonging on the team." },
      { speaker: "Mediator", text: "That is completely understandable. Person B, hearing that, what would you like to say?" },
      { speaker: "Person B", text: "I apologize sincerely. Your work is valuable, and I should have been more mindful about crediting you. Going forward, I will explicitly acknowledge contributions in every presentation. I can also add a slide attributing research sources to specific team members." },
      { speaker: "Person A", text: "I appreciate that apology. I also recognize that I could have raised this concern earlier instead of letting resentment build. Perhaps we could establish a practice of sharing presentation drafts before meetings so everyone can review attribution?" },
      { speaker: "Mediator", text: "That is an excellent proactive suggestion. Both of you have demonstrated maturity in this conversation. Shall we summarize the agreements reached today?" }
    ],
    vocabulary: [
      { word: "mediation", meaning: "调解" },
      { word: "facilitate", meaning: "促进/引导" },
      { word: "mutually acceptable", meaning: "双方可接受的" },
      { word: "overlooked", meaning: "被忽视" },
      { word: "attribution", meaning: "归属/归因" },
      { word: "intent versus impact", meaning: "意图与影响" },
      { word: "resentment", meaning: "怨恨" },
      { word: "proactive", meaning: "主动的" },
      { word: "maturity", meaning: "成熟度" }
    ],
    culturalNotes: "Workplace conflict costs organizations billions annually in lost productivity, turnover, and legal expenses. Effective mediation focuses on interests (underlying needs) not positions (stated demands). The Harvard Negotiation Project's principled negotiation framework separates people from the problem, focuses on interests, generates options for mutual gain, and uses objective criteria."
  },

  // ============================================================
  // B2 Level - Upper Intermediate Business Scenarios (4 dialogues)
  // ============================================================

  {
    id: "biz-015",
    title: "Crisis Management Discussion",
    description: "Executive leadership handles a PR crisis involving a product recall.",
    level: "B2",
    category: "crisis management",
    characters: [
      { name: "CEO", role: "Chief Executive Officer" },
      { name: "PR Director", role: "Public Relations head" },
      { name: "Legal Counsel", role: "Company attorney" },
      { name: "COO", role: "Chief Operations Officer" }
    ],
    dialogue: [
      { speaker: "CEO", text: "Let us cut straight to the situation. Consumer Reports published an article this morning alleging safety concerns with our SmartHome Hub Model X. Within two hours, the story has been picked up by major networks and is trending on social media. What is our current assessment?" },
      { speaker: "PR Director", text: "The article claims that under specific conditions involving overheating power supplies, the device poses a fire risk. They cite three incidents reported to them by consumers. Our social media mentions have spiked four hundred percent, predominantly negative sentiment. Several retail partners have already called asking for guidance." },
      { speaker: "Legal Counsel", text: "From a liability standpoint, we need to move carefully. Premature admission of fault before completing our internal investigation could expose us to class-action litigation. However, silence or deflection would be equally damaging from a reputational perspective." },
      { speaker: "COO", text: "Operationally, I have already initiated a full quality audit of the affected production batch - approximately forty thousand units manufactured between January and March. Preliminary findings indicate a supplier change in the power supply component that may correlate with the reported incidents." },
      { speaker: "CEO", text: "This changes the calculus significantly. If we can trace this to a specific component and batch, our response becomes targeted rather than blanket. Legal, what is our exposure if we initiate a voluntary recall versus waiting?" },
      { speaker: "Legal Counsel", text: "A voluntary recall demonstrates corporate responsibility and typically reduces regulatory penalties and litigation risk. The CPSC favors companies that self-report. Estimated recall cost including logistics, refunds, and replacement units is between eight and twelve million dollars. Litigation exposure if we delay and additional incidents occur could exceed fifty million, not counting brand damage." },
      { speaker: "PR Director", text: "From a communications standpoint, I recommend a transparent, multi-channel approach. CEO statement on our website within four hours, press release announcing the voluntary recall with clear instructions for consumers, dedicated hotline for customer inquiries, and ongoing social media monitoring with rapid response protocol." },
      { speaker: "CEO", text: "Agreed on all counts. COO, coordinate with logistics on the recall execution. Legal, prepare the regulatory filings. PR, draft my statement - I want it to convey accountability, urgency, and our unwavering commitment to customer safety. We announce the recall at 2 PM today." },
      { speaker: "All", text: "Understood. We are on it." }
    ],
    vocabulary: [
      { word: "alleging", meaning: "指控/声称" },
      { word: "spiked", meaning: "激增" },
      { word: "sentiment", meaning: "情绪/情感倾向" },
      { word: "liability", meaning: "责任/负债" },
      { word: "premature", meaning: "过早的" },
      { word: "class-action litigation", meaning: "集体诉讼" },
      { word: "voluntary recall", meaning: "自愿召回" },
      { word: "calculus", meaning: "考量/权衡" },
      { word: "regulatory penalties", meaning: "监管处罚" },
      { word: "accountability", meaning: "问责制/责任担当" }
    ],
    culturalNotes: "Crisis communication follows established principles: speed (respond within hours, not days), transparency (share what you know, admit what you don't), empathy (acknowledge impact on stakeholders), and action (show concrete steps). The Tylenol recall of 1982 remains the gold standard of crisis management - Johnson & Johnson recalled 31 million bottles at $125M cost, rebuilding trust that persists decades later."
  },

  {
    id: "biz-016",
    title: "International Business Negotiation",
    description: "Two companies from different countries negotiate a strategic partnership.",
    level: "B2",
    category: "international business",
    characters: [
      { name: "VP West", role: "Vice President from American company" },
      { name: "Director East", role: "Managing Director from Japanese company" }
    ],
    dialogue: [
      { speaker: "VP West", text: "Director Tanaka, thank you for hosting us in Tokyo. After our preliminary discussions last quarter in San Francisco, I believe there is substantial synergy between our organizations. I would like to explore a deeper strategic partnership beyond our current distributor arrangement." },
      { speaker: "Director East", text: "Mr. Reynolds, we also value the relationship we have built over the past three years. Your products have performed well in our market. However, in Japanese business culture, partnerships are built on long-term trust and mutual understanding, not merely transactional benefits. We would need to deepen our personal relationship before considering structural changes." },
      { speaker: "VP West", text: "I completely respect that philosophy. Perhaps we could propose a phased approach: first, a joint venture focused on the Southeast Asian market where both companies seek expansion. This allows us to build operational trust while sharing risks and rewards. If the JV performs well over eighteen to twenty-four months, we can discuss broader integration." },
      { speaker: "Director East", text: "A joint venture is an interesting proposition. The Southeast Asian market aligns with our geographic strategy. May I ask about governance structure? In our experience, unclear decision-making authority is the primary cause of partnership failures." },
      { speaker: "VP West", text: "An excellent and important question. I propose a fifty-fifty equity split with a rotating chairmanship - our company leads in even years, yours in odd years. Day-to-day operations would be managed by a local CEO appointed jointly, reporting to a board with equal representation from both parents." },
      { speaker: "Director East", text: "The rotating chairmanship demonstrates flexibility and respect for both parties. Regarding intellectual property - our proprietary manufacturing processes represent decades of accumulated know-how. How would IP be handled within the JV?" },
      { speaker: "VP West", text: "Each parent retains ownership of its pre-existing IP, licensing necessary rights to the JV on a royalty-free basis for the JV's designated territory. Any IP developed jointly by the JV would be co-owned by both parent companies with cross-licensing rights globally." },
      { speaker: "Director East", text: "This framework is substantially more sophisticated than typical partnership proposals we receive. I am favorably impressed. I would like to consult with our board and return with a formal response within three weeks. In the meantime, perhaps we might enjoy dinner together to continue our conversation in a less formal setting?" },
      { speaker: "VP West", text: "I would be honored. Building relationships outside the conference room is exactly the kind of investment I believe will make this partnership succeed." }
    ],
    vocabulary: [
      { word: "synergy", meaning: "协同效应" },
      { word: "distributor arrangement", meaning: "分销安排" },
      { word: "transactional", meaning: "交易性的" },
      { word: "joint venture", meaning: "合资企业" },
      { word: "governance structure", meaning: "治理结构" },
      { word: "equity split", meaning: "股权分配" },
      { word: "rotating chairmanship", meaning: "轮值主席制度" },
      { word: "intellectual property", meaning: "知识产权" },
      { word: "know-how", meaning: "技术诀窍/专有技术" },
      { word: "cross-licensing", meaning: "交叉授权" }
    ],
    culturalNotes: "International negotiation requires deep cultural intelligence. High-context cultures (Japan, China, Arab countries) prioritize relationships, hierarchy, and implicit communication. Low-context cultures (USA, Germany, Scandinavia) prefer explicit contracts, efficiency, and directness. Time orientation differs too: Westerners view time linearly ('time is money'); many Eastern cultures view time flexibly. Successful international negotiators adapt their style to the counterpart's cultural frame."
  },

  {
    id: "biz-017",
    title: "Performance Review Discussion",
    description: "A manager conducts an annual performance review with an employee.",
    level: "B2",
    category: "human resources",
    characters: [
      { name: "Reviewer", role: "Department manager conducting review" },
      { name: "Reviewee", role: "Employee being reviewed" }
    ],
    dialogue: [
      { speaker: "Reviewer", text: "Thank you for making time for your annual performance review, Marcus. I have prepared a comprehensive assessment covering your achievements, areas for development, and goals for the coming year. I would like this to be a two-way conversation, so please share your thoughts freely throughout." },
      { speaker: "Reviewee", text: "Thank you, Patricia. I have also prepared a self-assessment reflecting on my performance this year. I am looking forward to hearing your perspective." },
      { speaker: "Reviewer", text: "Let us start with achievements. You led the migration of our legacy customer database to the cloud platform, completing the project two weeks ahead of schedule and fifteen percent under budget. Client query performance improved by forty percent post-migration. This was exceptional work." },
      { speaker: "Reviewee", text: "I appreciate that recognition. The project challenged me technically, especially the data integrity validation layer. I also learned a lot about stakeholder management coordinating between engineering, operations, and the vendor team." },
      { speaker: "Reviewer", text: "Speaking of stakeholder management, that brings me to a development area. While your technical output is stellar, several peers noted that project status updates were sometimes infrequent, causing anxiety among dependent teams. Communication cadence is something I would like you to focus on." },
      { speaker: "Reviewee", text: "That is fair feedback. I tend to focus deeply on the work itself and underestimate the importance of keeping stakeholders informed. I have actually been reading about engineering management practices and recognize this as a gap I need to address consciously." },
      { speaker: "Reviewer", text: "I am glad you are self-aware about this. To support your development, I would like to enroll you in our emerging leaders program next quarter, which includes modules on communication, influence, and strategic thinking. I also see you transitioning toward a tech lead role within eighteen months." },
      { speaker: "Reviewee", text: "That aligns perfectly with my career aspirations. I have been mentoring two junior developers informally, and I find that aspect of the role deeply fulfilling. What specific competencies should I demonstrate to be considered for tech lead?" },
      { speaker: "Reviewer", text: "Beyond technical excellence, which you already possess, I would look for: ability to architect solutions at a system level, mentorship that elevates the entire team's capability, and the judgment to make trade-off decisions under uncertainty. Let us set concrete milestones for each area." },
      { speaker: "Reviewee", text: "This review has been incredibly valuable. I feel clarity about where I excel, where I need to grow, and what the path forward looks like. Thank you for investing time in my development, Patricia." },
      { speaker: "Reviewer", text: "The pleasure is mine. Your growth contributes directly to our team's success. Let us schedule a follow-up in ninety days to check progress on the action items we discussed today." }
    ],
    vocabulary: [
      { word: "comprehensive assessment", meaning: "全面评估" },
      { word: "self-assessment", meaning: "自我评估" },
      { word: "migration", meaning: "迁移" },
      { word: "legacy system", meaning: "遗留系统" },
      { word: "data integrity", meaning: "数据完整性" },
      { word: "stakeholder", meaning: "利益相关者" },
      { word: "cadence", meaning: "节奏/频率" },
      { word: "stellar", meaning: "出色的/卓越的" },
      { word: "emerging leaders program", meaning: "新兴领导者项目" },
      { word: "competencies", meaning: "能力/胜任力" },
      { word: "trade-off decisions", meaning: "权衡决策" }
    ],
    culturalNotes: "Effective performance reviews are continuous conversations, not annual events. Best practices include: regular 1-on-1s throughout the year (eliminating surprises), specific behavioral examples (not vague labels), balanced discussion of strengths AND growth areas, collaborative goal-setting, and clear development plans. Research shows employees who receive frequent feedback are 3x more engaged."
  },

  {
    id: "biz-018",
    title: "Strategic Planning Session",
    description: "Executive team discusses the company's three-year strategic direction.",
    level: "B2",
    category: "strategy",
    characters: [
      { name: "CEO", role: "Chief Executive Officer" },
      { name: "CFO", role: "Chief Financial Officer" },
      { name: "CTO", role: "Chief Technology Officer" },
      { name: "CMO", role: "Chief Marketing Officer" }
    ],
    dialogue: [
      { speaker: "CEO", text: "Welcome to our annual strategic planning offsite. Our agenda today is to define the strategic priorities for the next three years that will position us for sustainable growth in an increasingly competitive landscape. CFO, please set the financial context." },
      { speaker: "CFO", text: "Certainly. Revenue grew twenty-three percent year-over-year to $340 million, driven primarily by enterprise segment expansion. Operating margins improved from fourteen to seventeen percent through operational efficiencies. However, our R&D investment ratio has declined from twelve to nine percent of revenue, which concerns me given the pace of technological disruption in our industry." },
      { speaker: "CTO", text: "That decline in R&D intensity is exactly what worries me. Two well-funded competitors launched AI-powered alternatives to our core product suite last quarter. Their offerings are not yet mature, but their trajectory is clear. I recommend we allocate an additional forty million dollars to our AI/ML initiative and accelerate our platform modernization roadmap by twelve months." },
      { speaker: "CMO", text: "From a market perspective, I see both threat and opportunity. Our brand equity remains strong - NPS score of sixty-two places us in the top quartile. However, buyer behavior is shifting decisively toward product-led growth models. Our traditional enterprise sales cycle of six months is becoming a disadvantage against competitors offering frictionless self-service onboarding." },
      { speaker: "CEO", text: "These insights converge on a clear strategic imperative: we must transform from a sales-led enterprise company to a product-led organization while defending our installed base. Let us define the pillars of this transformation." },
      { speaker: "CFO", text: "Financially, this means rebalancing our P&L. I propose reducing field sales headcount by fifteen percent through natural attrition, reallocating those funds to product engineering and developer relations. The ROI calculation suggests breakeven within twenty-four months, with significant margin improvement thereafter." },
      { speaker: "CTO", text: "On the technology pillar, I propose three workstreams: first, API-first architecture enabling ecosystem integrations; second, embedded AI capabilities within our core workflows; third, a developer platform with comprehensive documentation, SDKs, and a community marketplace." },
      { speaker: "CMO", text: "Marketing's role shifts accordingly. From demand generation for sales teams to product adoption and community building. Content strategy pivots toward technical depth - white papers, reference architectures, and developer tutorials. Brand messaging evolves from 'enterprise reliability' to 'innovation platform.'" },
      { speaker: "CEO", text: "These pillars form a coherent transformation narrative. Let us assign owners, define measurable OKRs for each pillar, and establish quarterly checkpoints. The board presentation is in six weeks. Everyone, this is the most consequential strategic shift in our company's history. Execution discipline will determine our success." }
    ],
    vocabulary: [
      { word: "strategic priorities", meaning: "战略优先事项" },
      { word: "sustainable growth", meaning: "可持续增长" },
      { word: "operating margins", meaning: "营业利润率" },
      { word: "R&D investment ratio", meaning: "研发投入比" },
      { word: "disruption", meaning: "颠覆/破坏性创新" },
      { word: "trajectory", meaning: "轨迹/趋势" },
      { word: "brand equity", meaning: "品牌资产" },
      { word: "NPS (Net Promoter Score)", meaning: "净推荐值" },
      { word: "product-led growth", meaning: "产品驱动增长" },
      { word: "imperative", meaning: "当务之急/必要之事" },
      { word: "P&L (Profit and Loss)", meaning: "损益表" },
      { word: "natural attrition", meaning: "自然流失" },
      { word: "API-first architecture", meaning: "API优先架构" },
      { word: "ecosystem integrations", meaning: "生态系统集成" },
      { word: "OKRs (Objectives and Key Results)", meaning: "目标与关键结果" },
      { word: "execution discipline", meaning: "执行纪律" }
    ],
    culturalNotes: "Strategic planning frameworks vary: OKRs (popularized by Intel/Google) focus on ambitious goals with measurable results; Balanced Scorecard (Kaplan/Norton) balances financial, customer, process, and learning perspectives; Blue Ocean Strategy (Chan Kim) advocates creating uncontested market space. The most effective strategies combine analytical rigor with creative vision and organizational alignment. Studies show 67% of well-formulated strategies fail due to poor execution, not flawed thinking."
  }
];
