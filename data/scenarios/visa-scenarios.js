var visaScenarios = [
  // ============================================================
  // Part 1 - Visa Interview at the Consulate (4 dialogues)
  // ============================================================

  {
    id: "visa-001",
    title: "First Tourist Visa Interview",
    description: "A first-time applicant answers basic questions during a tourist visa interview at the consulate.",
    level: "A2",
    category: "visa-interview",
    characters: [
      { name: "Officer", role: "Consular officer at the consulate" },
      { name: "Applicant", role: "Tourist applying for a visitor visa" }
    ],
    dialogue: [
      { speaker: "Officer", text: "Good morning. Please hand me your passport. What is the purpose of your trip?" },
      { speaker: "Applicant", text: "Good morning. I want to visit the United States for tourism. I plan to see New York and Los Angeles." },
      { speaker: "Officer", text: "How long do you plan to stay?" },
      { speaker: "Applicant", text: "About two weeks. I will return home on the twenty-eighth of next month." },
      { speaker: "Officer", text: "Is this your first time applying for a visa?" },
      { speaker: "Applicant", text: "Yes, it is. I have never applied before." },
      { speaker: "Officer", text: "Who will pay for your trip?" },
      { speaker: "Applicant", text: "I will pay for it myself. I have worked as an accountant for six years, and I have saved enough money." },
      { speaker: "Officer", text: "Where will you stay?" },
      { speaker: "Applicant", text: "I have booked hotels in both cities. Here is my reservation." },
      { speaker: "Officer", text: "All right. Your application looks fine. Your passport will be ready in about a week." },
      { speaker: "Applicant", text: "Thank you very much. Have a nice day." }
    ],
    vocabulary: [
      { word: "consulate", meaning: "领事馆" },
      { word: "purpose of the trip", meaning: "旅行目的" },
      { word: "tourism", meaning: "旅游；观光" },
      { word: "apply for a visa", meaning: "申请签证" },
      { word: "reservation", meaning: "预订" },
      { word: "accountant", meaning: "会计师" },
      { word: "application", meaning: "申请；申请表" }
    ],
    culturalNotes: "Visa interviews at U.S. consulates usually last only one to three minutes, and the officer often decides within the first few answers. Keep your answers short, direct, and honest - do not tell your life story. Business casual dress is a safe choice; a suit is not required, but beach clothes or slippers make a bad impression."
  },

  {
    id: "visa-002",
    title: "Proving Ties to Your Home Country",
    description: "A young professional convinces a consular officer that she will return home after a short holiday abroad.",
    level: "B1",
    category: "visa-interview",
    characters: [
      { name: "Officer", role: "Consular officer at the consulate" },
      { name: "Applicant", role: "Young professional applying for a tourist visa" }
    ],
    dialogue: [
      { speaker: "Officer", text: "Good afternoon. Why do you want to travel to the United States?" },
      { speaker: "Applicant", text: "I would like to spend my annual holiday there. I have always wanted to visit the national parks in the west." },
      { speaker: "Officer", text: "I see. What do you do for a living?" },
      { speaker: "Applicant", text: "I am a software engineer at a telecommunications company. I have been with the company for five years." },
      { speaker: "Officer", text: "And what is your monthly income?" },
      { speaker: "Applicant", text: "About two thousand five hundred dollars a month after tax. Here is my employment certificate and my salary record." },
      { speaker: "Officer", text: "Do you own any property here?" },
      { speaker: "Applicant", text: "Yes, I own an apartment, and my parents live in this city. I am their only child." },
      { speaker: "Officer", text: "So tell me, why should I believe you will come back?" },
      { speaker: "Applicant", text: "That is a fair question. I have a stable job waiting for me, an apartment under my name, and parents who need my care. I have also already booked my return flight for the end of August." },
      { speaker: "Officer", text: "That is a reasonable answer. Are you traveling alone?" },
      { speaker: "Applicant", text: "Yes, just me. My holiday is only twelve days, and then I have to get back to work." }
    ],
    vocabulary: [
      { word: "ties", meaning: "（对国内的）约束力；联系" },
      { word: "for a living", meaning: "以……为生；职业" },
      { word: "income", meaning: "收入" },
      { word: "employment certificate", meaning: "在职证明" },
      { word: "property", meaning: "房产；财产" },
      { word: "only child", meaning: "独生子女" },
      { word: "fair question", meaning: "问得好；合理的问题" },
      { word: "stable", meaning: "稳定的" }
    ],
    culturalNotes: "'Ties to your home country' is the key idea behind every visitor visa interview. Officers look for stable employment, close family, property, or ongoing studies that pull you back home. Long rehearsed speeches can sound suspicious; calm, specific answers with numbers and dates sound believable. If your application is refused, you may reapply, but bring new evidence rather than repeating the same answers."
  },

  {
    id: "visa-003",
    title: "Student Visa Interview",
    description: "A graduate student answers questions about her university, funding, and future plans in a student visa interview.",
    level: "B2",
    category: "visa-interview",
    characters: [
      { name: "Officer", role: "Consular officer at the consulate" },
      { name: "Student", role: "Graduate student applying for a student visa" }
    ],
    dialogue: [
      { speaker: "Officer", text: "Next, please. Passport and admission documents. So, why are you going to the United States?" },
      { speaker: "Student", text: "I am going to pursue a Master's degree in Computer Science at the University of Washington." },
      { speaker: "Officer", text: "Why did you choose this particular university?" },
      { speaker: "Student", text: "Its machine learning program is one of the strongest in the country, and Professor Miller's research lab matches my undergraduate work very closely. I was also offered a partial scholarship." },
      { speaker: "Officer", text: "How long is the program?" },
      { speaker: "Student", text: "Two years. I am expected to finish by June of the year after next." },
      { speaker: "Officer", text: "Who is funding your studies?" },
      { speaker: "Student", text: "My parents are my sponsors. They run a family business that has made an annual profit of around two hundred thousand dollars for the past three years. Here are the bank statements and tax records." },
      { speaker: "Officer", text: "That is a large investment. What is your plan after graduation?" },
      { speaker: "Student", text: "I plan to return and join the technology industry here. My specialty is in high demand locally, and several companies have told me that an overseas degree would give me a strong advantage." },
      { speaker: "Officer", text: "Have you ever been refused a visa before?" },
      { speaker: "Student", text: "No, this is my first application. Everything is in order, and I am happy to provide any additional documents you need." }
    ],
    vocabulary: [
      { word: "pursue a degree", meaning: "攻读学位" },
      { word: "sponsor", meaning: "担保人；出资人" },
      { word: "scholarship", meaning: "奖学金" },
      { word: "bank statement", meaning: "银行流水；对账单" },
      { word: "tax record", meaning: "纳税记录" },
      { word: "in high demand", meaning: "需求量大" },
      { word: "advantage", meaning: "优势" },
      { word: "additional documents", meaning: "补充材料" }
    ],
    culturalNotes: "For student visas (F-1 in the U.S.), the two biggest issues are funding and intent. Be ready to explain exactly where the money comes from and why you chose that specific school. 'Immigrant intent' is the most common reason for refusal - the officer must believe you intend to return home after your studies. Vague answers like 'I like the country' weaken your case, while concrete academic and career reasons strengthen it."
  },

  {
    id: "visa-004",
    title: "Discussing Your Itinerary and Travel History",
    description: "An experienced traveler explains her itinerary and clean travel history at a visa interview.",
    level: "B1",
    category: "visa-interview",
    characters: [
      { name: "Officer", role: "Consular officer at the consulate" },
      { name: "Applicant", role: "Traveler with previous visits, applying again" }
    ],
    dialogue: [
      { speaker: "Officer", text: "Good morning. What is the purpose of your visit this time?" },
      { speaker: "Applicant", text: "Tourism again. My daughter is studying in Boston, and I want to attend her graduation ceremony next month." },
      { speaker: "Officer", text: "Congratulations. Have you traveled to the United States before?" },
      { speaker: "Applicant", text: "Yes, twice. I visited in 2022 and 2023, and I returned home before my authorized stay ended both times." },
      { speaker: "Officer", text: "Did you ever overstay a visa in any country?" },
      { speaker: "Applicant", text: "No, never. Here are my old passports with the entry and exit stamps." },
      { speaker: "Officer", text: "Thank you. Walk me through your itinerary." },
      { speaker: "Applicant", text: "I fly into Boston on the fifth. The ceremony is on the ninth. Then I travel to New York for four days, and I fly home on the sixteenth." },
      { speaker: "Officer", text: "Where will you stay in Boston?" },
      { speaker: "Applicant", text: "At a hotel near the university. My daughter booked it for me, and I have the confirmation printed out." },
      { speaker: "Officer", text: "Very well. Everything checks out. We will issue the visa. Enjoy the ceremony." },
      { speaker: "Applicant", text: "Thank you so much. This means a lot to our family." }
    ],
    vocabulary: [
      { word: "graduation ceremony", meaning: "毕业典礼" },
      { word: "overstay", meaning: "逾期停留" },
      { word: "authorized stay", meaning: "获准停留期" },
      { word: "entry and exit stamps", meaning: "出入境印章" },
      { word: "walk me through", meaning: "给我逐步讲一遍" },
      { word: "itinerary", meaning: "行程安排" },
      { word: "check out", meaning: "核对无误" }
    ],
    culturalNotes: "A clean travel history is powerful evidence: old passports with entry and exit stamps show that you respect visa rules. Keep every detail consistent with your application form, especially dates. If you were ever refused a visa, admit it honestly - refusals are recorded, and lying about one is far more damaging than the refusal itself."
  },

  // ============================================================
  // Part 2 - Visa Supporting Documents (2 dialogues)
  // ============================================================

  {
    id: "visa-005",
    title: "Presenting Supporting Documents",
    description: "An applicant presents an invitation letter, bank statements, and employment records to back up her answers.",
    level: "B2",
    category: "visa-documents",
    characters: [
      { name: "Officer", role: "Consular officer reviewing documents" },
      { name: "Applicant", role: "Applicant answering questions about her documents" }
    ],
    dialogue: [
      { speaker: "Officer", text: "You mentioned that your uncle invited you. Do you have an invitation letter?" },
      { speaker: "Applicant", text: "Yes, here it is. It includes his address, his phone number, and a copy of his residence permit." },
      { speaker: "Officer", text: "He is paying for the whole trip, is that right? Why would he do that?" },
      { speaker: "Applicant", text: "He is my mother's brother, and we are very close. He has invited our family several times, and this year is his sixtieth birthday." },
      { speaker: "Officer", text: "I see. These bank statements show a large deposit three weeks ago. Where did that money come from?" },
      { speaker: "Applicant", text: "That is from selling my parents' old car, and they also transferred some of their savings to me. The funds are all family money, not borrowed." },
      { speaker: "Officer", text: "Can you prove the source?" },
      { speaker: "Applicant", text: "Certainly. I have the car sale contract and the bank transfer records, all stamped by the bank." },
      { speaker: "Officer", text: "And what does your employment letter say?" },
      { speaker: "Applicant", text: "It confirms my position as a project manager, my salary, and that my leave has been approved for exactly fifteen days." },
      { speaker: "Officer", text: "Everything is consistent. One more piece of advice: if you carry more than ten thousand dollars in cash when you enter the country, it must be declared." },
      { speaker: "Applicant", text: "Understood. Thank you for the reminder." }
    ],
    vocabulary: [
      { word: "invitation letter", meaning: "邀请函" },
      { word: "residence permit", meaning: "居留许可" },
      { word: "deposit", meaning: "存款；存入" },
      { word: "transfer", meaning: "转账" },
      { word: "source", meaning: "来源" },
      { word: "employment letter", meaning: "在职证明信" },
      { word: "consistent", meaning: "前后一致的" },
      { word: "proof", meaning: "证明；证据" }
    ],
    culturalNotes: "Officers rarely read every document, but one inconsistent number can sink an application. A sudden large deposit is a classic red flag for borrowed funds, so always bring proof of the source: sale contracts, transfer slips, or tax records. Organize your papers in a folder in the order you expect to discuss them, and only hand over a document when it is requested."
  },

  {
    id: "visa-006",
    title: "Document Check at the Consulate",
    description: "An applicant completes the document pre-check and fingerprinting steps at the consulate before the interview.",
    level: "A2",
    category: "visa-documents",
    characters: [
      { name: "Clerk", role: "Document check staff at the consulate" },
      { name: "Applicant", role: "Visa applicant at the consulate" }
    ],
    dialogue: [
      { speaker: "Clerk", text: "Good morning. Passport, please. What time is your appointment?" },
      { speaker: "Applicant", text: "Good morning. Nine thirty. Here is my passport and my appointment confirmation." },
      { speaker: "Clerk", text: "Thank you. Do you have your application confirmation page with the barcode?" },
      { speaker: "Applicant", text: "Yes, here it is. I printed two copies, just in case." },
      { speaker: "Clerk", text: "Good. And your photo? It must be two inches, taken within the last six months." },
      { speaker: "Applicant", text: "I have it here. I took it at a photo studio last week." },
      { speaker: "Clerk", text: "Perfect. Now please put your fingers on the scanner. All ten fingerprints, one hand at a time." },
      { speaker: "Applicant", text: "Like this?" },
      { speaker: "Clerk", text: "Yes, press firmly... done. Please take a seat in the waiting area. Your window number will be called on the screen." },
      { speaker: "Applicant", text: "Thank you. How long is the wait usually?" },
      { speaker: "Clerk", text: "About twenty minutes. Please listen carefully for your number." }
    ],
    vocabulary: [
      { word: "appointment", meaning: "预约" },
      { word: "confirmation page", meaning: "确认页" },
      { word: "barcode", meaning: "条形码" },
      { word: "photo studio", meaning: "照相馆" },
      { word: "scanner", meaning: "扫描仪" },
      { word: "fingerprints", meaning: "指纹" },
      { word: "waiting area", meaning: "等候区" }
    ],
    culturalNotes: "Before the interview window, most U.S. consulates run a document pre-check and a ten-fingerprint scan. Phones, smart watches, bags, and electronics are usually banned inside, and storage may not be provided, so check the consulate website and travel light. Arriving fifteen minutes early is enough - lining up hours before the appointment does not improve your chances."
  },

  // ============================================================
  // Part 3 - Airport Check-in Before Boarding (3 dialogues)
  // ============================================================

  {
    id: "visa-007",
    title: "Passport and Visa Check at Check-in",
    description: "A check-in agent verifies a passenger's passport, visa, return ticket, and destination address.",
    level: "A2",
    category: "airport",
    characters: [
      { name: "Agent", role: "Airline check-in agent" },
      { name: "Passenger", role: "Traveler flying to the United States" }
    ],
    dialogue: [
      { speaker: "Agent", text: "Good afternoon. May I see your passport and visa, please?" },
      { speaker: "Passenger", text: "Sure, here you are. The visa is on page four." },
      { speaker: "Agent", text: "Thank you... everything looks valid. Is this a round trip?" },
      { speaker: "Passenger", text: "Yes. I fly back on the twenty-third." },
      { speaker: "Agent", text: "What is the address where you will be staying?" },
      { speaker: "Passenger", text: "The Grand Central Hotel, 45 Park Avenue, New York. I have the booking on my phone." },
      { speaker: "Agent", text: "That is fine. Do you have your return ticket with you?" },
      { speaker: "Passenger", text: "Yes, it is the same booking, out and back." },
      { speaker: "Agent", text: "Any bags to check?" },
      { speaker: "Passenger", text: "One suitcase. I packed it myself this morning." },
      { speaker: "Agent", text: "Great. Here are your boarding passes - one for the flight to Chicago and one for the connecting flight to New York. Enjoy your trip." }
    ],
    vocabulary: [
      { word: "valid", meaning: "有效的" },
      { word: "round trip", meaning: "往返行程" },
      { word: "address", meaning: "地址" },
      { word: "booking", meaning: "预订" },
      { word: "return ticket", meaning: "返程机票" },
      { word: "connecting flight", meaning: "转机航班" },
      { word: "boarding pass", meaning: "登机牌" }
    ],
    culturalNotes: "For flights to the United States, airlines must verify your visa and collect a local address before you board - a hotel booking, or the school address for students, is enough. Airlines can be fined for boarding passengers who are refused entry, so staff sometimes ask extra questions. This is routine, not suspicion."
  },

  {
    id: "visa-008",
    title: "Checking In for an International Flight",
    description: "A first-time traveler checks in for an international flight using simple English.",
    level: "A1",
    category: "airport",
    characters: [
      { name: "Agent", role: "Check-in agent" },
      { name: "Traveler", role: "First-time international traveler" }
    ],
    dialogue: [
      { speaker: "Agent", text: "Hello. Passport, please." },
      { speaker: "Traveler", text: "Here you are." },
      { speaker: "Agent", text: "Thank you. I see your visa. Where are you flying today?" },
      { speaker: "Traveler", text: "To London." },
      { speaker: "Agent", text: "Is this your bag?" },
      { speaker: "Traveler", text: "Yes, it is my bag. I packed it myself." },
      { speaker: "Agent", text: "Are there any liquids or sharp things inside?" },
      { speaker: "Traveler", text: "No, only clothes and books." },
      { speaker: "Agent", text: "Good. Put the bag here, please... twenty kilos. That is fine. Here is your boarding pass. Seat 21A." },
      { speaker: "Traveler", text: "Thank you. Where is my gate?" },
      { speaker: "Agent", text: "Gate 8. Go left after security. Boarding starts at ten o'clock." },
      { speaker: "Traveler", text: "Thank you very much. Have a good day." }
    ],
    vocabulary: [
      { word: "visa", meaning: "签证" },
      { word: "pack", meaning: "打包；收拾" },
      { word: "liquid", meaning: "液体" },
      { word: "sharp things", meaning: "尖锐物品" },
      { word: "kilo", meaning: "千克" },
      { word: "security", meaning: "安检" }
    ],
    culturalNotes: "Airline staff ask every passenger a few simple security questions, such as whether they packed their own bags. Short, honest answers like 'Yes, I packed it myself' are all you need. If your English is limited, do not worry - check-in staff are used to slow, simple English and will point and gesture to help you."
  },

  {
    id: "visa-009",
    title: "Security Questions Before Boarding",
    description: "A check-in agent asks mandatory security questions about a passenger's luggage before issuing the boarding pass.",
    level: "B1",
    category: "airport",
    characters: [
      { name: "Agent", role: "Check-in agent asking security questions" },
      { name: "Passenger", role: "Traveler checking in two suitcases" }
    ],
    dialogue: [
      { speaker: "Agent", text: "Before I print your boarding pass, I need to ask you a few security questions. Did you pack your bags yourself?" },
      { speaker: "Passenger", text: "Yes, both of them, last night." },
      { speaker: "Agent", text: "Have the bags been with you the whole time since you packed them?" },
      { speaker: "Passenger", text: "Yes. They stayed in my apartment, and I kept an eye on them in the taxi." },
      { speaker: "Agent", text: "Has anyone asked you to carry anything for them?" },
      { speaker: "Passenger", text: "No, nobody. A colleague offered me a package to bring to his friend, but I said no." },
      { speaker: "Agent", text: "That was exactly the right decision. Never accept packages from anyone, even people you know. Are there any sharp items, lighters, or power banks in the checked luggage?" },
      { speaker: "Passenger", text: "No sharp items. There is a power bank, but I kept it in my carry-on, not in the checked bag." },
      { speaker: "Agent", text: "Perfect - power banks must travel in the cabin, never in checked luggage. Any flammable items, like matches or aerosols?" },
      { speaker: "Passenger", text: "No, none at all." },
      { speaker: "Agent", text: "Great, thank you. Your bags will be screened behind the scenes. If the screeners cannot identify something, the bag may be opened for inspection." },
      { speaker: "Passenger", text: "Understood. I have nothing to hide. Thanks for explaining." }
    ],
    vocabulary: [
      { word: "security questions", meaning: "安保问题" },
      { word: "keep an eye on", meaning: "留意；照看" },
      { word: "package", meaning: "包裹" },
      { word: "sharp items", meaning: "尖锐物品" },
      { word: "power bank", meaning: "充电宝" },
      { word: "cabin", meaning: "机舱" },
      { word: "flammable", meaning: "易燃的" },
      { word: "screen", meaning: "安检扫描" }
    ],
    culturalNotes: "These questions are not small talk. They come from aviation security rules created after real incidents where innocent passengers unknowingly carried dangerous items. Lying to them is a crime, even by accident. If someone gave you a gift to carry, say so - officers would much rather inspect a declared gift than catch a hidden one."
  },

  // ============================================================
  // Part 4 - Immigration on Arrival (2 dialogues)
  // ============================================================

  {
    id: "visa-010",
    title: "Immigration Inspection After Landing",
    description: "A tourist answers an immigration officer's questions at passport control after landing.",
    level: "B1",
    category: "immigration",
    characters: [
      { name: "Officer", role: "Immigration officer at the airport" },
      { name: "Traveler", role: "Tourist entering the country" }
    ],
    dialogue: [
      { speaker: "Officer", text: "Passport, please. Welcome. What brings you here?" },
      { speaker: "Traveler", text: "Thank you. I am here on vacation for two weeks." },
      { speaker: "Officer", text: "Tourism. Where will you be staying?" },
      { speaker: "Traveler", text: "At the Harbor View Hotel on King Street. I have the address written on this card." },
      { speaker: "Officer", text: "How much money are you carrying?" },
      { speaker: "Traveler", text: "About eight hundred dollars in cash and two credit cards. I know that anything over ten thousand must be declared." },
      { speaker: "Officer", text: "That is correct. Do you have a return ticket?" },
      { speaker: "Traveler", text: "Yes, I fly back on the seventeenth. Here is the printed itinerary if you need it." },
      { speaker: "Officer", text: "Is this your first visit?" },
      { speaker: "Traveler", text: "Yes, it is." },
      { speaker: "Officer", text: "All right. You are granted entry for thirty days. Here is your passport. Enjoy your stay." },
      { speaker: "Traveler", text: "Thank you very much. I have been looking forward to this trip." }
    ],
    vocabulary: [
      { word: "What brings you here?", meaning: "你来这里做什么？" },
      { word: "on vacation", meaning: "度假" },
      { word: "cash", meaning: "现金" },
      { word: "credit card", meaning: "信用卡" },
      { word: "return ticket", meaning: "返程机票" },
      { word: "granted entry", meaning: "获准入境" },
      { word: "first visit", meaning: "首次到访" }
    ],
    culturalNotes: "At passport control, keep each answer as short as the question - extra details invite extra questions. Avoid sensitive words like 'work' or 'any job' even as a joke: saying you will work on a tourist visa can lead to refusal or a multi-year ban. Take off your hat and sunglasses, look at the officer rather than your phone, and never take photos in the immigration hall - it is prohibited in most countries."
  },

  {
    id: "visa-011",
    title: "Arriving as an International Student",
    description: "An international student goes through immigration and answers simple questions about her school.",
    level: "A2",
    category: "immigration",
    characters: [
      { name: "Officer", role: "Immigration officer at the airport" },
      { name: "Student", role: "International student arriving for school" }
    ],
    dialogue: [
      { speaker: "Officer", text: "Passport and documents, please. What is the purpose of your visit?" },
      { speaker: "Student", text: "I am a student. I will study at Green Valley College." },
      { speaker: "Officer", text: "What will you study?" },
      { speaker: "Student", text: "Business English. It is a one-year program." },
      { speaker: "Officer", text: "Where will you live?" },
      { speaker: "Student", text: "In the student dormitory on campus. I have the address here." },
      { speaker: "Officer", text: "Do you have enough money for your first year?" },
      { speaker: "Student", text: "Yes. My parents have paid the tuition, and I have a bank card for living costs." },
      { speaker: "Officer", text: "When does your program finish?" },
      { speaker: "Student", text: "Next June. Then I will go home." },
      { speaker: "Officer", text: "Good. Welcome, and good luck with your studies." },
      { speaker: "Student", text: "Thank you very much." }
    ],
    vocabulary: [
      { word: "dormitory", meaning: "宿舍" },
      { word: "on campus", meaning: "在校园里" },
      { word: "tuition", meaning: "学费" },
      { word: "living costs", meaning: "生活费用" },
      { word: "program", meaning: "课程；项目" },
      { word: "finish", meaning: "完成；结束" },
      { word: "good luck", meaning: "祝好运" }
    ],
    culturalNotes: "Students should keep their admission letter, I-20 (or the equivalent form), and proof of tuition payment in their hand luggage - never in a checked bag - because border officers can ask to see them. Anyone may be sent for extra questioning in a private room, known as secondary inspection. It is routine, not an accusation: stay calm, answer truthfully, and ask for an interpreter if you need one."
  },

  // ============================================================
  // Part 5 - Customs Declaration (1 dialogue)
  // ============================================================

  {
    id: "visa-012",
    title: "Declaring Items at Customs",
    description: "A traveler declares a gift, wine, and snacks to a customs officer and learns about duty-free allowances.",
    level: "B1",
    category: "customs",
    characters: [
      { name: "Officer", role: "Customs officer" },
      { name: "Traveler", role: "Traveler with items to declare" }
    ],
    dialogue: [
      { speaker: "Officer", text: "Do you have anything to declare today?" },
      { speaker: "Traveler", text: "Yes, I do. I bought a watch as a gift, worth about three hundred dollars." },
      { speaker: "Officer", text: "Any alcohol or tobacco?" },
      { speaker: "Traveler", text: "Two bottles of wine. That should be within the allowance, I believe." },
      { speaker: "Officer", text: "That is fine - one liter per traveler is duty-free. Now, any food items? Meat, fruit, seeds, dairy?" },
      { speaker: "Traveler", text: "I have some dried mango and tea in my suitcase. Does that count?" },
      { speaker: "Officer", text: "Tea is allowed if it is commercially packaged. The dried fruit must be inspected, because some fruits are prohibited to protect local agriculture. Please open the bag." },
      { speaker: "Traveler", text: "Of course. Here it is - still sealed." },
      { speaker: "Officer", text: "Sealed and commercially packed, so this one is fine. Next time, mark all food on your customs form even if you are not sure. Declaring is always free; hiding things is not." },
      { speaker: "Traveler", text: "I will remember that. What about the watch? Do I need to pay duty on it?" },
      { speaker: "Officer", text: "Your personal allowance is eight hundred dollars, so the watch is covered. No duty this time." },
      { speaker: "Traveler", text: "Great. Thank you for being so helpful." }
    ],
    vocabulary: [
      { word: "declare", meaning: "申报" },
      { word: "allowance", meaning: "（免税）额度" },
      { word: "duty", meaning: "关税" },
      { word: "tobacco", meaning: "烟草" },
      { word: "dairy", meaning: "乳制品" },
      { word: "prohibited", meaning: "禁止的" },
      { word: "sealed", meaning: "密封的" },
      { word: "customs form", meaning: "海关申报单" }
    ],
    culturalNotes: "Honesty at customs always pays: declaring an item usually costs nothing or a small fee, while hiding it can bring a fine of several hundred dollars. Agricultural rules are strict in places like the United States, Australia, and New Zealand - a single forgotten apple in a backpack can be fined. When in doubt, answer 'yes' on the declaration form and let the officer decide."
  }
];
