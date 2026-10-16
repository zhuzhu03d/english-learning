var dailyScenarios = [
  // ============================================================
  // A1 Level - Beginner Daily Life Scenarios (4 dialogues)
  // ============================================================

  {
    id: "daily-001",
    title: "At the Supermarket",
    description: "A person shops for groceries at a supermarket.",
    level: "A1",
    category: "shopping",
    characters: [
      { name: "Shopper", role: "Person buying groceries" },
      { name: "Cashier", role: "Supermarket cashier" }
    ],
    dialogue: [
      { speaker: "Cashier", text: "Hello! Did you find everything you were looking for today?" },
      { speaker: "Shopper", text: "Yes, thank you. I found everything I needed." },
      { speaker: "Cashier", text: "Great. That will be twenty-three dollars and fifty cents. Would you like a bag?" },
      { speaker: "Shopper", text: "Yes, please. Can I pay by credit card?" },
      { speaker: "Cashier", text: "Of course. Please insert your card here and enter your PIN." },
      { speaker: "Shopper", text: "(Pays) Is that correct?" },
      { speaker: "Cashier", text: "Yes, the payment went through. Here is your receipt. Have a nice day!" },
      { speaker: "Shopper", text: "Thank you. You too!" }
    ],
    vocabulary: [
      { word: "groceries", meaning: "杂货/食品" },
      { word: "cashier", meaning: "收银员" },
      { word: "receipt", meaning: "收据" },
      { word: "credit card", meaning: "信用卡" },
      { word: "PIN", meaning: "密码" },
      { word: "insert", meaning: "插入" }
    ],
    culturalNotes: "Self-checkout kiosks are increasingly common in supermarkets worldwide. In some countries (like Germany), cash is still preferred for small purchases. Many places now charge for plastic bags to encourage environmental sustainability. 'Paper or plastic?' is a common question in US grocery stores."
  },

  {
    id: "daily-002",
    title: "At the Post Office",
    description: "Someone mails a package at the post office.",
    level: "A1",
    category: "services",
    characters: [
      { name: "Customer", role: "Person sending mail" },
      { name: "Clerk", role: "Post office worker" }
    ],
    dialogue: [
      { speaker: "Customer", text: "Hello. I would like to send this package to my friend in Canada." },
      { speaker: "Clerk", text: "Sure thing. Let me weigh it for you. It is about one kilogram." },
      { speaker: "Customer", text: "How much does it cost to send it by regular mail?" },
      { speaker: "Clerk", text: "Regular airmail to Canada costs twelve dollars. It takes about ten to fourteen days. If you want it faster, express shipping takes five days but costs twenty-eight dollars." },
      { speaker: "Customer", text: "I think regular mail is fine. There is no rush." },
      { speaker: "Clerk", text: "Okay. Please fill out this customs form with the contents and value of the package. Then sign here, please." },
      { speaker: "Customer", text: "(Fills form) Here you go. Is there anything else I need to do?" },
      { speaker: "Clerk", text: "No, that is all. Here is your tracking number. You can use it to check where your package is online. Thank you!" },
      { speaker: "Customer", text: "Thank you very much for your help!" }
    ],
    vocabulary: [
      { word: "package", meaning: "包裹" },
      { word: "weigh", meaning: "称重" },
      { word: "airmail", meaning: "航空邮件" },
      { word: "express shipping", meaning: "快递" },
      { word: "customs form", meaning: "报关单" },
      { word: "tracking number", meaning: "追踪号码" }
    ],
    culturalNotes: "International mailing requires customs declarations for items above certain values. Prohibited items vary by country (food, plants, liquids). Tracking numbers are essential for international shipments. Postal services differ globally - some countries have highly efficient systems (Japan, Singapore), others can be slower."
  },

  {
    id: "daily-003",
    title: "Making an Appointment",
    description: "A person calls to schedule a doctor's appointment.",
    level: "A1",
    category: "healthcare",
    characters: [
      { name: "Patient", role: "Person needing appointment" },
      { name: "Receptionist", role: "Clinic receptionist" }
    ],
    dialogue: [
      { speaker: "Receptionist", text: "Good morning. City Health Clinic. How may I help you?" },
      { speaker: "Patient", text: "Hi. I would like to make an appointment with Dr. Wang, please." },
      { speaker: "Receptionist", text: "Certainly. What is the reason for your visit today?" },
      { speaker: "Patient", text: "I have had a bad cough for about a week now. It is not getting better." },
      { speaker: "Receptionist", text: "I see. Dr. Wang has availability on Tuesday at 10 AM or Thursday at 2 PM. Which works better for you?" },
      { speaker: "Patient", text: "Tuesday at 10 AM would be perfect." },
      { speaker: "Receptionist", text: "Great. May I have your name and phone number please?" },
      { speaker: "Patient", text: "My name is Li Na. My number is 555-2345." },
      { speaker: "Receptionist", text: "Thank you, Ms. Li. Your appointment is confirmed for Tuesday, March nineteenth, at 10 AM with Dr. Wang. Please arrive fifteen minutes early for registration. Is there anything else?" },
      { speaker: "Patient", text: "No, that is all. Thank you!" }
    ],
    vocabulary: [
      { word: "appointment", meaning: "预约" },
      { word: "availability", meaning: "可预约时间" },
      { word: "confirmed", meaning: "已确认" },
      { word: "registration", meaning: "登记/挂号" },
      { word: "cough", meaning: "咳嗽" },
      { word: "early", meaning: "提前" }
    ],
    culturalNotes: "Healthcare appointment systems vary widely. In countries with national healthcare (UK's NHS), you register with a local GP first. In the US, appointments can be made directly with specialists but may require insurance pre-authorization. Waiting times range from same-day (urgent) to weeks/months (specialists) depending on the system."
  },

  {
    id: "daily-004",
    title: "Calling About a Bill",
    description: "A customer calls a utility company about their electricity bill.",
    level: "A1",
    category: "finance",
    characters: [
      { name: "Customer", role: "Person questioning a bill" },
      { name: "Agent", role: "Utility company representative" }
    ],
    dialogue: [
      { speaker: "Agent", text: "Thank you for calling PowerPlus Electric. My name is Tom. How can I assist you today?" },
      { speaker: "Customer", text: "Hi Tom. I received my electricity bill today, and the amount seems much higher than usual. I would like to understand why." },
      { speaker: "Agent", text: "I am happy to help you with that. Could you please provide your account number so I can pull up your billing details?" },
      { speaker: "Customer", text: "Yes, my account number is EL-789456." },
      { speaker: "Agent", text: "Thank you. I can see your bill for March is eighty-five dollars, compared to fifty-five dollars last month. The increase is mainly due to colder weather this month - customers typically use more heating during cold spells." },
      { speaker: "Customer", text: "I see. But thirty dollars more seems like a lot. Are you sure the meter reading is correct?" },
      { speaker: "Agent", text: "Let me check... Yes, the meter reading was taken on March first, and it shows accurate usage. However, if you would like, I can schedule a technician to verify your meter at no extra cost." },
      { speaker: "Customer", text: "That would be reassuring. When can someone come?" },
      { speaker: "Agent", text: "We have an available slot this Friday between 2 PM and 4 PM. Does that work for you?" },
      { speaker: "Customer", text: "Friday afternoon is fine. Thank you for your help." },
      { speaker: "Agent", text: "You are welcome. A confirmation message will be sent to your registered email. Have a good day!" }
    ],
    vocabulary: [
      { word: "utility company", meaning: "公用事业公司" },
      { word: "bill", meaning: "账单" },
      { word: "account number", meaning: "账号" },
      { word: "billing details", meaning: "账单详情" },
      { word: "meter reading", meaning: "电表读数" },
      { word: "technician", meaning: "技术员" },
      { word: "verify", meaning: "核实" }
    ],
    culturalNotes: "Utility bills (electricity, gas, water, internet) are monthly expenses in most households. Smart meters allow real-time usage tracking. Energy-saving tips include using LED bulbs, unplugging devices not in use, and adjusting thermostat settings. Many companies offer budget billing plans that average costs across months."
  },

  // ============================================================
  // A2 Level - Elementary Daily Life Scenarios (4 dialogues)
  // ============================================================

  {
    id: "daily-005",
    title: "Opening a Bank Account",
    description: "A person opens a new bank account at a branch.",
    level: "A2",
    category: "finance",
    characters: [
      { name: "Customer", role: "Person opening account" },
      { name: "Bank Teller", role: "Bank employee" }
    ],
    dialogue: [
      { speaker: "Customer", text: "Good morning. I would like to open a new bank account. I recently moved to this city for work." },
      { speaker: "Bank Teller", text: "Welcome! We would be happy to help you. What type of account are you interested in? We offer checking accounts, savings accounts, and combined packages." },
      { speaker: "Customer", text: "I think I need both a checking account for daily expenses and a savings account for putting money aside." },
      { speaker: "Bank Teller", text: "Excellent choice. Our Premium Package includes both accounts with no monthly fees as long as you maintain a minimum balance of five hundred dollars. It also comes with a free debit card and mobile banking access." },
      { speaker: "Customer", text: "That sounds good. What documents do I need to provide?" },
      { speaker: "Bank Teller", text: "I will need two forms of identification - your passport and either a driver's license or national ID card. Also, proof of address such as a utility bill or rental agreement from the last three months." },
      { speaker: "Customer", text: "I have all those documents with me. Do I need to make an initial deposit right away?" },
      { speaker: "Bank Teller", text: "Yes, the minimum initial deposit is one hundred dollars for the checking account. There is no minimum required for the savings account initially." },
      { speaker: "Customer", text: "Perfect. I would like to proceed then." },
      { speaker: "Bank Teller", text: "Great. Please fill out this application form while I prepare the account setup. It usually takes about fifteen minutes to process everything." }
    ],
    vocabulary: [
      { word: "checking account", meaning: "支票账户/活期账户" },
      { word: "savings account", meaning: "储蓄账户" },
      { word: "monthly fees", meaning: "月费" },
      { word: "minimum balance", meaning: "最低余额" },
      { word: "debit card", meaning: "借记卡" },
      { word: "mobile banking", meaning: "手机银行" },
      { word: "initial deposit", meaning: "初始存款" },
      { word: "proof of address", meaning: "地址证明" }
    ],
    culturalNotes: "Banking systems differ globally. In many Western countries, opening an account requires proof of identity AND address. Some countries (like Japan) require a residence card for foreigners. Online-only banks ('neobanks') have simplified the process significantly. Always compare fees, interest rates, and ATM network coverage before choosing."
  },

  {
    id: "daily-006",
    title: "Visiting the Dentist",
    description: "A patient has a dental check-up appointment.",
    level: "A2",
    category: "healthcare",
    characters: [
      { name: "Dentist", role: "Dental professional" },
      { name: "Patient", role: "Person having check-up" }
    ],
    dialogue: [
      { speaker: "Dentist", text: "Good afternoon, Mr. Chen. How have you been since your last visit six months ago?" },
      { speaker: "Patient", text: "Pretty well, Doctor. No major problems. Though I have noticed some sensitivity when I drink cold water lately." },
      { speaker: "Dentist", text: "I am glad you mentioned that. Let me take a look. Please open wide... I can see a small cavity forming on your upper left molar. It is not deep yet, so we can treat it with a simple filling before it becomes a bigger problem." },
      { speaker: "Patient", text: "Oh dear. I was hoping it was nothing serious. Will it hurt?" },
      { speaker: "Dentist", text: "We will use local anesthesia, so you should not feel any pain during the procedure. Afterward, you might experience mild sensitivity for a day or two, which is completely normal. Shall we schedule the filling for next week?" },
      { speaker: "Patient", text: "Yes, please. Do I need to do anything special before the appointment?" },
      { speaker: "Dentist", text: "Just eat a light meal beforehand since your mouth will be numb for a few hours after the anesthesia. Also, avoid caffeine on the day of the appointment as it can make you more anxious." },
      { speaker: "Patient", text: "Understood. How long does the procedure take?" },
      { speaker: "Dentist", text: "About thirty to forty-five minutes. And remember, brushing twice a day and flossing daily would help prevent cavities like this one. Let me show you the proper flossing technique before you leave today." }
    ],
    vocabulary: [
      { word: "sensitivity", meaning: "敏感（牙齿）" },
      { word: "cavity", meaning: "蛀牙/龋洞" },
      { word: "molar", meaning: "磨牙" },
      { word: "filling", meaning: "补牙" },
      { word: "anesthesia", meaning: "麻醉" },
      { word: "procedure", meaning: "程序/治疗过程" },
      { word: "numb", meaning: "麻木的" },
      { word: "flossing", meaning: "使用牙线" }
    ],
    culturalNotes: "Dental care practices vary significantly. In countries with public dental coverage (Scandinavian nations, UK NHS for some groups), preventive care is free or low-cost. In the US, dental insurance is often separate from health insurance. Regular check-ups every 6 months are universally recommended. Sugar consumption and oral hygiene habits are the biggest factors in dental health."
  },

  {
    id: "daily-007",
    title: "Returning an Item to a Store",
    description: "A customer returns a defective product to a retail store.",
    level: "A2",
    category: "shopping",
    characters: [
      { name: "Customer", role: "Person returning item" },
      { name: "Store Associate", role: "Retail employee" }
    ],
    dialogue: [
      { speaker: "Customer", text: "Excuse me. I bought this coffee maker here last week, but it stopped working after only two days. I would like to return it." },
      { speaker: "Store Associate", text: "I am sorry to hear that. Let me help you with the return. Do you have your receipt with you?" },
      { speaker: "Customer", text: "Yes, here it is. I also brought the original box and all the accessories." },
      { speaker: "Store Associate", text: "Thank you for being so organized. Let me scan the receipt... I can see this was purchased on March tenth for seventy-nine dollars. Since it has been less than fourteen days and you have the receipt, you are eligible for a full refund or exchange." },
      { speaker: "Customer", text: "I would prefer an exchange for the same model if possible. I really liked the design and features." },
      { speaker: "Store Associate", text: "Let me check our inventory system... Good news! We have the same model in stock. I can process an even exchange for you right now. Would you like me to test the new one before you leave to make sure it works properly?" },
      { speaker: "Customer", text: "That would be great. I do not want to go through this again." },
      { speaker: "Store Associate", text: "Absolutely. Let me plug it in and run a quick test cycle. (Testing) Perfect, it is working beautifully. Here is your new coffee maker along with a new receipt showing today's date. Your warranty starts fresh from today." },
      { speaker: "Customer", text: "Wonderful service. Thank you for making this so easy!" },
      { speaker: "Store Associate", text: "Our pleasure. We want you to be satisfied with every purchase. Enjoy your coffee maker!" }
    ],
    vocabulary: [
      { word: "defective", meaning: "有缺陷的" },
      { word: "return", meaning: "退货" },
      { word: "receipt", meaning: "收据" },
      { word: "accessories", meaning: "配件" },
      { word: "eligible", meaning: "有资格的" },
      { word: "refund", meaning: "退款" },
      { word: "exchange", meaning: "换货" },
      { word: "inventory", meaning: "库存" },
      { word: "warranty", meaning: "保修" }
    ],
    culturalNotes: "Return policies vary dramatically by retailer and country. In the EU, consumers have a legal 14-day right to return online purchases (no questions asked). In the US, policies are set by individual retailers - some offer 30-day returns, others are stricter. Always keep receipts and original packaging. Some stores charge restocking fees for opened electronics."
  },

  {
    id: "daily-008",
    title: "Talking to a Neighbor",
    description: "New neighbors introduce themselves and chat.",
    level: "A2",
    category: "social",
    characters: [
      { name: "New Neighbor", role: "Person who just moved in" },
      { name: "Existing Neighbor", role: "Long-time resident" }
    ],
    dialogue: [
      { speaker: "New Neighbor", text: "Hello there! I just moved into apartment 4B yesterday. I thought I should come over and introduce myself." },
      { speaker: "Existing Neighbor", text: "Oh, welcome to the building! I am Mrs. Thompson. I live in 4A, right next door. It is lovely to meet you." },
      { speaker: "New Neighbor", text: "Nice to meet you too, Mrs. Thompson. My name is David Kim. I moved here because of a new job downtown." },
      { speaker: "Existing Neighbor", text: "How exciting! This is a wonderful neighborhood. Very convenient location. The subway station is just a five-minute walk, and there is a great grocery store around the corner." },
      { speaker: "New Neighbor", text: "That is exactly why I chose this place. By the way, could you tell me what day the garbage is collected? I noticed the bins outside but I am not sure of the schedule." },
      { speaker: "Existing Neighbor", text: "Of course. General trash goes out on Mondays and Thursdays evenings. Recycling is picked up on Wednesdays. Just make sure to put the bins out after 6 PM the night before." },
      { speaker: "New Neighbor", text: "That is very helpful, thank you. One more question - is it quiet around here at night? I work from home sometimes and need a peaceful environment." },
      { speaker: "Existing Neighbor", text: "This building is generally very quiet. Most residents are working professionals or retirees. Occasionally you might hear some noise from the street, but nothing too bothersome. If you ever need anything or have questions about the area, please do not hesitate to knock on my door." },
      { speaker: "New Neighbor", text: "That is very kind of you, Mrs. Thompson. I really appreciate the warm welcome!" }
    ],
    vocabulary: [
      { word: "introduce oneself", meaning: "自我介绍" },
      { word: "convenient", meaning: "方便的" },
      { word: "garbage collection", meaning: "垃圾收集" },
      { word: "schedule", meaning: "时间表" },
      { word: "recycling", meaning: "回收" },
      { word: "peaceful", meaning: "宁静的" },
      { word: "bothersome", meaning: "令人烦恼的" },
      { word: "hesitate", meaning: "犹豫" }
    ],
    culturalNotes: "Neighborly norms vary culturally. In some cultures (US suburbs, Australian neighborhoods), neighbors often greet each other, share tools, and organize block parties. In large cities and some cultures, neighbor interactions are more reserved. Building good relationships with neighbors provides practical benefits (package collection, emergency contacts, local knowledge sharing)."
  },

  // ============================================================
  // B1 Level - Intermediate Daily Life Scenarios (5 dialogues)
  // ============================================================

  {
    id: "daily-009",
    title: "Dealing with a Home Repair Issue",
    description: "A homeowner calls a plumber to fix a leaking pipe.",
    level: "B1",
    category: "home maintenance",
    characters: [
      { name: "Homeowner", role: "Person needing repair" },
      { name: "Plumber", role: "Professional plumber" }
    ],
    dialogue: [
      { speaker: "Homeowner", text: "Thank you for coming so quickly. As I explained on the phone, there is water leaking from under the kitchen sink whenever we run the dishwasher." },
      { speaker: "Plumber", text: "No problem at all. Leaks can cause significant water damage if left untreated, so it is good you called promptly. Let me take a look underneath. (Inspects) Ah, I can see the issue. The connection between the drain hose and the main pipe has loosened over time, and the rubber gasket has deteriorated." },
      { speaker: "Homeowner", text: "Is it a serious problem? How long would the repair take?" },
      { speaker: "Plumber", text: "Fortunately, it is a straightforward fix. I need to replace the gasket and tighten the connection properly. The whole job should take about forty-five minutes. I have all the necessary parts in my van." },
      { speaker: "Homeowner", text: "That is a relief. What is the cost going to be?" },
      { speaker: "Plumber", text: "My standard call-out fee is sixty dollars, which covers the first thirty minutes. Parts and labor for this repair will be approximately another forty-five dollars. So total around one hundred five dollars plus tax." },
      { speaker: "Homeowner", text: "That seems reasonable. Do you offer any warranty on your work?" },
      { speaker: "Plumber", text: "Yes, absolutely. All my repairs come with a ninety-day warranty on parts and labor. If the same issue recurs within that period, I will come back at no additional charge. I will also give you a written invoice detailing everything done today." },
      { speaker: "Homeowner", text: "Perfect. Please go ahead with the repair. While you are working, could you also take a quick look at the bathroom faucet? It has been dripping slightly." },
      { speaker: "Plumber", text: "Certainly. I will check that once I finish here. Small drips can waste a surprising amount of water over time - up to three thousand gallons per year for a single faucet." },
      { speaker: "Homeowner", text: "I had no idea it was that much. Thank you for the information and your professional service." }
    ],
    vocabulary: [
      { word: "leaking", meaning: "漏水的" },
      { word: "dishwasher", meaning: "洗碗机" },
      { word: "deteriorated", meaning: "老化的/损坏的" },
      { word: "gasket", meaning: "垫圈" },
      { word: "call-out fee", meaning: "上门费" },
      { word: "warranty", meaning: "保修" },
      { word: "invoice", meaning: "发票" },
      { word: "faucet", meaning: "水龙头" },
      { word: "dripping", meaning: "滴水的" }
    ],
    culturalNotes: "Home maintenance is an essential life skill. Key principles: address small issues before they become big ones, get multiple quotes for major repairs, check licenses and reviews before hiring tradespeople, and always get written estimates. In many countries, landlords are responsible for structural repairs while tenants handle minor maintenance."
  },

  {
    id: "daily-010",
    title: "Enrolling a Child in School",
    description: "Parents visit a school to enroll their child.",
    level: "B1",
    category: "education",
    characters: [
      { name: "Parent", role: "Father/Mother enrolling child" },
      { name: "School Admin", role: "School admissions officer" }
    ],
    dialogue: [
      { speaker: "Parent", text: "Good morning. We recently relocated to this area, and I would like to enroll my daughter in school here. She is eight years old and would be in third grade." },
      { speaker: "School Admin", text: "Welcome to Lincoln Elementary! We would be delighted to have your daughter join us. Enrollment requires several documents. Do you have her previous school records and immunization records with you?" },
      { speaker: "Parent", text: "Yes, I brought copies of her transcripts from her previous school in Chicago, and her immunization records are up to date. I also have our proof of residency - our lease agreement." },
      { schoolAdmin: "speaker", text: "Excellent. Those are the key documents we need. Additionally, we will need you to complete an enrollment form with emergency contact information and any medical conditions or allergies we should know about." },
      { speaker: "Parent", text: "She has a mild peanut allergy, so we need to ensure the cafeteria is aware. Other than that, she is perfectly healthy." },
      { speaker: "School Admin", text: "Noted. We will add that to her file and inform the cafeteria staff and her teacher. Our school has a comprehensive allergy management protocol. Now, regarding placement - would you like to tour the campus and meet the third-grade teacher before making a final decision?" },
      { speaker: "Parent", text: "That would be wonderful. We want to make sure this is the right fit for our daughter. She is a bit shy, so a supportive environment is important to us." },
      { speaker: "School Admin", text: "I completely understand. Our third-grade teacher, Ms. Rodriguez, is known for creating a warm and inclusive classroom environment. She has been teaching here for twelve years and specializes in helping new students transition smoothly." },
      { speaker: "Parent", text: "That sounds ideal. When could she start classes if we decide to enroll today?" },
      { speaker: "School Admin", text: "Once all paperwork is processed, she could start as early as next Monday. We also have a buddy program where we pair new students with a classmate to help them navigate their first few weeks." },
      { speaker: "Parent", text: "That is incredibly thoughtful. We feel very confident about choosing this school already." }
    ],
    vocabulary: [
      { word: "enroll", meaning: "注册入学" },
      { word: "relocate", meaning: "搬迁" },
      { word: "transcripts", meaning: "成绩单" },
      { word: "immunization records", meaning: "免疫记录" },
      { word: "proof of residency", meaning: "居住证明" },
      { word: "lease agreement", meaning: "租赁协议" },
      { word: "allergy", meaning: "过敏" },
      { word: "placement", meaning: "安置/分班" },
      { word: "inclusive", meaning: "包容的" },
      { word: "transition", meaning: "过渡" },
      { word: "buddy program", meaning: "伙伴计划" }
    ],
    culturalNotes: "School enrollment processes vary enormously by country. Public vs. private systems, catchment areas (school districts based on address), entrance exams, waiting lists, and application deadlines all differ. International families should research options well in advance. Language support programs (ESL/EAL) are available in most schools for non-native speakers."
  },

  {
    id: "daily-011",
    title: "Reporting a Problem to the Landlord",
    description: "A tenant reports maintenance issues to their landlord.",
    level: "B1",
    category: "housing",
    characters: [
      { name: "Tenant", role: "Renter of apartment" },
      { name: "Landlord", role: "Property owner/manager" }
    ],
    dialogue: [
      { speaker: "Tenant", text: "Good evening, Mr. Harrison. I am calling about several issues in my apartment that need attention. I have tried to handle minor things myself, but these are beyond my ability to fix." },
      { speaker: "Landlord", text: "Good evening, Sarah. I appreciate you letting me know. What specific issues are you experiencing?" },
      { speaker: "Tenant", text: "There are three main problems. First, the heating system has been inconsistent - some rooms are freezing while others are overly warm. Second, the washing machine in the basement makes a loud grinding noise during the spin cycle. Third, there is a crack in the kitchen window that lets in a draft." },
      { speaker: "Landlord", text: "I see. These are all legitimate concerns that fall under my responsibility as the landlord. Let me address each one. For the heating issue, I will contact the HVAC technician tomorrow morning. He serviced the system last year, so he knows the building well." },
      { speaker: "Tenant", text: "How soon could he come? The temperature has been quite low at night, and it is affecting my sleep." },
      { speaker: "Landlord", text: "I will request an urgent visit - hopefully within forty-eight hours. In the meantime, I can lend you a portable space heater from my storage room. Regarding the washing machine, I have been considering replacing it anyway since it is over ten years old. I will look into getting a new one installed this week." },
      { speaker: "Tenant", text: "That would be fantastic. A new machine would be much more reliable. What about the window?" },
      { speaker: "Landlord", text: "The window needs professional glazing. I will schedule a glass company to assess and repair it. Until then, I can provide weather-stripping tape to seal the crack temporarily. Safety is my priority - a cracked window could be dangerous." },
      { speaker: "Tenant", text: "Thank you for taking all of this seriously and responding quickly. I really appreciate being a tenant in a well-maintained building." },
      { speaker: "Landlord", text: "Your comfort and safety are important to me. I will follow up with you by Wednesday with updates on all three repairs. Please feel free to text me if anything else comes up." }
    ],
    vocabulary: [
      { word: "maintenance", meaning: "维护" },
      { word: "inconsistent", meaning: "不一致的" },
      { word: "HVAC", meaning: "暖通空调系统" },
      { word: "legitimate concerns", meaning: "合理的关切" },
      { word: "portable space heater", meaning: "便携式取暖器" },
      { word: "glazing", meaning: "玻璃安装" },
      { word: "weather-stripping tape", meaning: "密封条胶带" },
      { word: "well-maintained", meaning: "维护良好的" }
    ],
    culturalNotes: "Tenant rights and landlord responsibilities vary significantly by jurisdiction. In many places, landlords must provide habitable housing (working heat, hot water, safe structure) and respond to repair requests within specified timeframes. Tenants should document issues in writing, keep records of communications, and know their local tenant protection laws."
  },

  {
    id: "daily-012",
    title: "Discussing Health Insurance",
    description: "A person discusses health insurance options with an advisor.",
    level: "B1",
    category: "finance/healthcare",
    characters: [
      { name: "Client", role: "Person seeking insurance advice" },
      { name: "Advisor", role: "Insurance broker" }
    ],
    dialogue: [
      { speaker: "Client", text: "Thank you for meeting with me. I am confused about health insurance options. My employer offers a plan, but the premiums seem high, and I am wondering if I should look elsewhere." },
      { speaker: "Advisor", text: "Happy to help clarify. Health insurance can indeed be complex. Let me start by understanding your situation. What does your employer's plan cover, and what is your monthly contribution?" },
      { speaker: "Client", text: "The plan covers hospitalization, specialist visits, and prescription drugs with a $500 annual deductible. My premium is $350 per month. But I am generally healthy and rarely visit doctors, so it feels expensive." },
      { speaker: "Advisor", text: "That is a common feeling among young, healthy individuals. However, insurance is fundamentally about protecting against catastrophic costs rather than covering routine expenses. A single unexpected illness or accident could generate bills in the tens of thousands without coverage." },
      { speaker: "Client", text: "That makes sense. So what alternatives should I consider?" },
      { speaker: "Advisor", text: "There are typically three paths. First, stick with your employer plan - it likely offers group rates cheaper than individual plans and may include dental and vision. Second, explore marketplace/exchange plans if you qualify for subsidies based on income. Third, consider a high-deductible health plan paired with a Health Savings Account (HSA)." },
      { speaker: "Client", text: "What is an HSA exactly?" },
      { speaker: "Advisor", text: "An HSA is a tax-advantaged savings account where you contribute pre-tax money to pay for qualified medical expenses. It rolls over year to year and can grow tax-free. Combined with a high-deductible plan (lower premiums, higher deductible), it can be cost-effective for healthy people who want to save for future medical needs." },
      { speaker: "Client", text: "That sounds interesting. How do I decide which option is best for me?" },
      { speaker: "Advisor", text: "Consider three factors: your expected healthcare usage based on age and health history, your financial capacity to pay deductibles, and whether you value lower monthly costs versus lower out-of-pocket maximums. I can run a comparison analysis for your specific situation if you would like." }
    ],
    vocabulary: [
      { word: "premium", meaning: "保费" },
      { word: "deductible", meaning: "免赔额" },
      { word: "hospitalization", meaning: "住院" },
      { word: "catastrophic costs", meaning: "灾难性费用" },
      { word: "group rates", meaning: "团体费率" },
      { word: "subsidies", meaning: "补贴" },
      { word: "tax-advantaged", meaning: "税收优惠的" },
      { word: "out-of-pocket maximum", meaning: "自付上限" }
    ],
    culturalNotes: "Healthcare financing models differ globally: tax-funded national systems (UK NHS, Canada), social insurance (Germany, France), mandatory private with regulation (Switzerland, Netherlands), and mixed systems (US with employer-based + government programs). Understanding your country's system is essential for financial planning. Preventive care is usually covered more generously than treatment."
  },

  {
    id: "daily-013",
    title: "Planning a Family Event",
    description: "Family members discuss organizing a birthday party.",
    level: "B1",
    category: "family/social",
    characters: [
      { name: "Mom", role: "Mother organizing event" },
      { name: "Dad", role: "Father helping plan" },
      { name: "Teen Daughter", role: "Birthday celebrant" }
    ],
    dialogue: [
      { speaker: "Mom", text: "So, Emma's fifteenth birthday is coming up in two weeks. I think we should start planning the celebration. What kind of party did you have in mind, sweetheart?" },
      { speaker: "Teen Daughter", text: "Honestly, I was thinking something different this year. Not a big fancy party with tons of people. Maybe just a smaller gathering with my closest friends - maybe eight to ten people?" },
      { speaker: "Dad", text: "That sounds nice and manageable. What kind of activities did you envision?" },
      { speaker: "Teen Daughter", text: "I was thinking we could do a movie night theme. Set up a projector in the backyard, lots of blankets and pillows, popcorn bar, and watch a couple of favorite films together. Keep it cozy and relaxed." },
      { speaker: "Mom", text: "I love that idea! It is creative and personal. We could decorate with string lights and lanterns. What about food beyond popcorn?" },
      { speaker: "Teen Daughter", text: "Maybe some pizza, sliders, and a dessert table with cupcakes and ice cream. Oh, and a hot chocolate station since it might be chilly outside in the evening." },
      { speaker: "Dad", text: "The backyard setup sounds great. I can rent a projector and screen from the equipment shop downtown. I will also set up a Bluetooth speaker system for background music. Weather-wise, should we have a backup indoor plan?" },
      { speaker: "Mom", text: "Good thinking. If it rains, we can move everything to the living room. The projector works indoors too. Emma, shall we create a shared digital invitation list so you can invite your friends?" },
      { speaker: "Teen Daughter", text: "Yes! I will make a cute digital invite tonight. Should I ask everyone to bring their favorite movie suggestion, and we can vote on which two to watch?" },
      { speaker: "Mom", text: "Perfect. I will handle the food shopping and decorations. Dad handles the tech setup. Emma manages the guest list. We make a great team!" },
      { speaker: "Dad", text: "Agreed. This is going to be a memorable birthday, Emma." }
    ],
    vocabulary: [
      { word: "envision", meaning: "设想" },
      { word: "manageable", meaning: "可控的/易于管理的" },
      { word: "projector", meaning: "投影仪" },
      { word: "sliders", meaning: "小汉堡" },
      { word: "dessert table", meaning: "甜点桌" },
      { word: "backup plan", meaning: "备用方案" },
      { word: "digital invitation", meaning: "电子邀请函" },
      { word: "memorable", meaning: "难忘的" }
    ],
    culturalNotes: "Birthday celebration traditions vary widely. Sweet sixteen parties are significant in American culture; quinceaneras mark fifteenth birthdays in Latin American cultures; many Asian cultures celebrate based on the lunar calendar. Modern trends favor experiences over material gifts, personalized themes, and sustainable practices (digital invitations, minimal waste)."
  },

  // ============================================================
  // B2 Level - Upper Intermediate Daily Life Scenarios (4 dialogues)
  // ============================================================

  {
    id: "daily-014",
    title: "Navigating Bureaucracy: Government Services",
    description: "A citizen deals with complex government paperwork.",
    level: "B2",
    category: "official matters",
    characters: [
      { name: "Citizen", role: "Person dealing with bureaucracy" },
      { name: "Official", role: "Government service officer" }
    ],
    dialogue: [
      { speaker: "Citizen", text: "Good morning. I need assistance with renewing my driver's license and simultaneously updating my address on record. I have recently moved and the online system kept giving me error messages." },
      { speaker: "Official", text: "Good morning. I can certainly help you with both matters today. The online system has been experiencing technical difficulties with address change processing for the past week, so you made the right decision coming in person. May I see your current license and proof of your new address?" },
      { speaker: "Citizen", text: "Of course. Here is my current license, a recent utility bill with my new address, and my lease agreement as secondary documentation." },
      { speaker: "Official", text: "Thank you. Everything appears to be in order. For the license renewal, I will need you to complete Form DL-44, undergo a vision screening at the station to your right, and have a new photograph taken. The renewal fee is thirty-eight dollars." },
      { speaker: "Citizen", text: "Do I need to retake the written test? It has been eight years since I originally obtained my license." },
      { speaker: "Official", text: "If your driving record is clean with no violations or suspensions within the past four years, the written test is waived for renewals. Let me check your record... Your record is clean, so no written test required. However, if it had expired for more than sixty days, you would have needed to retake both tests." },
      { speaker: "Citizen", text: "That is a relief. How long until I receive the new license?" },
      { speaker: "Official", text: "You will receive a temporary paper license today that is valid for sixty days. Your permanent license will be mailed to your new address within ten to fourteen business days. Make sure to update your forwarding address with the postal service if needed." },
      { speaker: "Citizen", text: "One more question - I also need to register to vote at my new address. Can I do that here as well?" },
      { speaker: "Official", text: "Absolutely. Voter registration can be processed concurrently with your license renewal. Just complete this voter registration form, and I will submit both applications together. Is there anything else I can assist you with today?" },
      { speaker: "Citizen", text: "No, that covers everything. Thank you for your efficiency and clear explanations. Government services can feel overwhelming, but you have made this straightforward." },
      { speaker: "Official", text: "It is my pleasure. We strive to make these processes as smooth as possible. Please visit window number seven for your vision test and photo. Have a wonderful day!" }
    ],
    vocabulary: [
      { word: "bureaucracy", meaning: "官僚主义/繁文缛节" },
      { word: "renewal", meaning: "续期" },
      { word: "vision screening", meaning: "视力筛查" },
      { word: "waived", meaning: "免除/豁免" },
      { word: "violations", meaning: "违规行为" },
      { word: "suspensions", meaning: "暂停/吊销" },
      { word: "concurrently", meaning: "同时地" },
      { word: "forwarding address", meaning: "转寄地址" },
      { word: "straightforward", meaning: "简单明了的" }
    ],
    culturalNotes: "Bureaucratic efficiency varies dramatically by country. Singapore, Estonia, and New Zealand consistently rank highest for ease of government services. Digital transformation (e-government) has streamlined many processes. Key tips: bring all documentation, arrive early, be patient and polite, ask clarifying questions, and keep copies of everything submitted."
  },

  {
    id: "daily-015",
    title: "Buying a Used Car",
    description: "A buyer inspects and negotiates the purchase of a used vehicle.",
    level: "B2",
    category: "major purchase",
    characters: [
      { name: "Buyer", role: "Person purchasing car" },
      { name: "Seller", role: "Current car owner selling" }
    ],
    dialogue: [
      { speaker: "Buyer", text: "Thanks for agreeing to meet. I have reviewed the listing you posted - a 2019 Toyota Camry with 45,000 miles, one previous owner, full service history. Before we discuss price, I would like to inspect the vehicle thoroughly." },
      { speaker: "Seller", text: "Of course. I encourage you to look at everything. The keys are in the ignition. Feel free to start it up, check under the hood, and take it for a test drive if you would like." },
      { speaker: "Buyer", text: "(After inspection) Overall, the car looks well-maintained. The tires have decent tread remaining, the interior is clean with no unusual odors, and the engine sounds smooth during idle. I did notice a small scratch on the rear bumper and the brake pads might need replacement soon based on the thickness I could see through the wheel spokes." },
      { speaker: "Seller", text: "You have a sharp eye. The scratch happened last year in a parking lot - purely cosmetic, never affected functionality. And yes, the mechanic did mention the brakes at the last service. I was planning to address both before selling, but honestly, I priced the car accordingly factoring in those minor items." },
      { speaker: "Buyer", text: "Your asking price is $16,500. Given the cosmetic damage and upcoming brake work (approximately $400-500), and considering comparable vehicles on the market, I believe a fair price would be $15,800." },
      { speaker: "Seller", text: "$15,800 is below what I was hoping for. This Camry has the premium trim package, and I just replaced the battery and alternator belt last month - that was a $350 investment. Could we meet at $16,200?" },
      { speaker: "Buyer", text: "I appreciate the recent maintenance. How about this: $16,000 even, and I will handle the brake replacement myself. At that price, I am prepared to make a decision today and can transfer funds immediately." },
      { speaker: "Seller", text: "(Pauses to consider) You know what, I like your straightforward approach. $16,000 it is. I would rather sell to someone who has done their homework than wait for another buyer. Shall we complete the bill of sale and title transfer?" },
      { speaker: "Buyer", text: "Absolutely. Do you have the vehicle title, service records, and a bill of sale template ready? I also want to run a vehicle history report using the VIN before we finalize." },
      { speaker: "Seller", text: "Everything is in this folder. The VIN is on the dashboard - feel free to run the report. I have nothing to hide. Clean title, no accidents, no flood damage." },
      { speaker: "Buyer", text: "Excellent. Once the report confirms, I will write you a cashier's check. This has been a pleasant and transparent transaction." }
    ],
    vocabulary: [
      { word: "service history", meaning: "维修记录" },
      { word: "tread", meaning: "胎纹" },
      { word: "cosmetic", meaning: "外观上的/表面的" },
      { word: "comparable", meaning: "可比的" },
      { word: "trim package", meaning: "配置包" },
      { word: "alternator belt", meaning: "发电机皮带" },
      { word: "bill of sale", meaning: "销售单据" },
      { word: "title transfer", meaning: "所有权转移" },
      { word: "VIN (Vehicle Identification Number)", meaning: "车辆识别代号" },
      { word: "cashier's check", meaning: "银行本票" }
    ],
    culturalNotes: "Used car buying due diligence is critical: check vehicle history (Carfax/AutoCheck), have a trusted mechanic inspect before purchase, test drive in various conditions (highway, parking, hills), negotiate based on objective data (market value, needed repairs), and never pay in cash for high-value transactions. Lemon laws protect buyers in many jurisdictions against undisclosed defects."
  },

  {
    id: "daily-016",
    title: "Having a Difficult Conversation with Family",
    description: "An adult child discusses elderly parents' living arrangements.",
    level: "B2",
    category: "family",
    characters: [
      { name: "Adult Child", role: "Grown son/daughter" },
      { name: "Elderly Parent", role: "Aging father/mother" }
    ],
    dialogue: [
      { speaker: "Adult Child", text: "Dad, Mom, I wanted to talk about something important. I have been noticing some changes lately, and I am concerned about your safety and wellbeing living alone in this big house." },
      { speaker: "Elderly Parent", text: "What kind of changes are you talking about? We are perfectly fine. We have lived here for thirty-five years." },
      { speaker: "Adult Child", text: "I know this house means a tremendous amount to you both. And I am not suggesting anything drastic today. But I have noticed that the garden has become overgrown, which you both used to love tending. Last month, Mom forgot to take her medication twice, which she told me about herself. And the stairs are becoming harder for both of you." },
      { speaker: "Elderly Parent", text: "(Sighs) We know things are getting harder. We just do not want to be a burden. And the thought of leaving this home... it feels like giving up." },
      { speaker: "Adult Child", text: "You could never be a burden. You raised me, supported me, and gave me everything. This is about me wanting to ensure you are safe, comfortable, and able to enjoy life rather than struggle with daily tasks. There are many options - we do not have to decide anything today." },
      { speaker: "Elderly Parent", text: "What kinds of options are you thinking about?" },
      { speaker: "Adult Child", text: "Well, one possibility is modifying this house - installing grab bars in the bathrooms, a stairlift, better lighting, and perhaps hiring someone to help with gardening and housekeeping a few times a week. Another option is a retirement community where you would have your own apartment but with onsite medical support, social activities, and no home maintenance worries." },
      { speaker: "Elderly Parent", text: "The modifications sound appealing because we could stay here. But how much would that cost?" },
      { speaker: "Adult Child", text: "I have researched this. Modifications would run between eight thousand and fifteen thousand dollars, and part-time help would be about twelve hundred monthly. A retirement community ranges from three thousand to six thousand monthly depending on the level of care. I am willing to contribute financially to whatever solution makes you happiest." },
      { speaker: "Elderly Parent", text: "This is a lot to process. Can we take some time to think about it? Maybe visit a few retirement communities just to see what they are like, without any commitment?" },
      { speaker: "Adult Child", text: "Of course. Take all the time you need. I will arrange some visits for next weekend if you are open to it. And remember - whatever you decide, I am here to support you. I love you both." }
    ],
    vocabulary: [
      { word: "wellbeing", meaning: "福祉/健康" },
      { word: "drastic", meaning: "剧烈的/极端的" },
      { word: "overgrown", meaning: "杂草丛生的" },
      { word: "burden", meaning: "负担" },
      { word: "grab bars", meaning: "扶手杆" },
      { word: "stairlift", meaning: "楼梯升降椅" },
      { word: "retirement community", meaning: "退休社区" },
      { word: "onsite", meaning: "现场的" },
      { word: "commitment", meaning: "承诺/约束" }
    ],
    culturalNotes: "Conversations about aging parents are among the most challenging family discussions. Key principles: approach with empathy not urgency, involve the parent in decisions (autonomy is crucial), present options not ultimatums, acknowledge emotional attachment to home/independence, and recognize this is a process not a single conversation. Cultural expectations around elder care vary greatly - multigenerational households are common in Asia/Latin America; independent/supported living is more typical in Western countries."
  },

  {
    id: "daily-017",
    title: "Dealing with Identity Theft",
    description: "A victim of identity theft takes steps to resolve the issue.",
    level: "B2",
    category: "security/legal",
    characters: [
      { name: "Victim", role: "Person whose identity was stolen" },
      { name: "Bank Representative", role: "Fraud department specialist" },
      { name: "Police Officer", role: "Law enforcement official" }
    ],
    dialogue: [
      { speaker: "Victim", text: "I need to report fraudulent activity on my accounts immediately. Someone opened two credit cards and took out a personal loan using my identity. I only discovered this when I was denied for a mortgage application yesterday." },
      { speaker: "Bank Rep", text: "I understand this is extremely distressing, and I am sorry you are going through this. Identity theft is a serious matter, and we take it very seriously. Let me access your fraud case file. First, I need to verify your identity with security questions. What is your mother's maiden name and the last four digits of your Social Security number?" },
      { speaker: "Victim", text: "(Provides verification info) I have also already placed a ninety-day fraud alert with the credit bureaus and filed a report with the Federal Trade Commission online." },
      { speaker: "Bank Rep", text: "Excellent proactive steps. Those actions protect you from further damage. Now, regarding the fraudulent accounts: I can see two unauthorized credit cards totaling $8,000 in charges and a $15,000 personal loan. I am initiating immediate closure of all fraudulent accounts and flagging them as identity theft-related." },
      { speaker: "Victim", text: "Will I be held responsible for these charges?" },
      { speaker: "Bank Rep", text: "Under federal law, you are not liable for fraudulent charges on credit cards if reported promptly. For the loan, we will need a police report number to complete the identity theft affidavit. Have you filed a police report yet?" },
      { speaker: "Victim", text: "I am actually heading to the police station right after this call. What documentation should I bring?" },
      { speaker: "Bank Rep", text: "Bring a government-issued photo ID, proof of address, copies of the fraudulent statements, your FTC identity theft report, and any evidence showing you did not make these transactions (like proof you were elsewhere). The police will give you a report number that you then provide to us." },
      { speaker: "Police Officer", text: "(At police station) I understand you are here to file an identity theft report. These cases unfortunately are increasingly common. Let me take your statement. Can you describe when you first suspected something was wrong?" },
      { speaker: "Victim", text: "Three weeks ago, I started receiving credit card statements for cards I never applied for. Initially I thought it was a mistake, but when I called the companies, they had my correct Social Security number and address. Then yesterday, the mortgage denial confirmed the extent of the problem." },
      { speaker: "Police Officer", text: "Based on your statement and documentation, I am filing this as a felony identity theft case. You will receive a case number within twenty-four hours. I recommend you also freeze your credit files with all three bureaus - Equifax, Experian, and TransUnion - which prevents anyone from opening new accounts in your name." },
      { speaker: "Victim", text: "Thank you. How long does the recovery process typically take?" },
      { speaker: "Police Officer", text: "It varies. Simple cases can be resolved in three to six months. Complex cases involving multiple types of fraud can take one to two years. The key is documenting everything meticulously and following up regularly with all involved parties." }
    ],
    vocabulary: [
      { word: "fraudulent activity", meaning: "欺诈活动" },
      { word: "identity theft", meaning: "身份盗窃" },
      { word: "mortgage application", meaning: "抵押贷款申请" },
      { word: "distressing", meaning: "令人苦恼的" },
      { word: "unauthorized", meaning: "未经授权的" },
      { word: "liable", meaning: "有责任的" },
      { word: "affidavit", meaning: "书面陈述/宣誓书" },
      { word: "felony", meaning: "重罪" },
      { word: "credit freeze", meaning: "信用冻结" },
      { word: "meticulously", meaning: "一丝不苟地" }
    ],
    culturalNotes: "Identity theft affects millions annually. Prevention measures include: strong unique passwords, two-factor authentication everywhere, monitoring credit reports regularly, shredding sensitive documents, avoiding public WiFi for banking, and being cautious about sharing personal information online. Recovery requires patience, thorough documentation, and persistence across multiple institutions (banks, credit bureaus, creditors, government agencies)."
  }
];
