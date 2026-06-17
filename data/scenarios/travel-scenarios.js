var travelScenarios = [
  // ============================================================
  // A1 Level - Beginner Travel Scenarios (4 dialogues)
  // ============================================================

  {
    id: "travel-001",
    title: "At the Airport Check-in",
    description: "A traveler checks in for an international flight at the airport counter.",
    level: "A1",
    category: "airport",
    characters: [
      { name: "Agent", role: "Airport check-in agent" },
      { name: "Passenger", role: "Traveler going on vacation" }
    ],
    dialogue: [
      { speaker: "Agent", text: "Good morning! May I have your passport and ticket, please?" },
      { speaker: "Passenger", text: "Sure. Here you go. I'm flying to London today." },
      { speaker: "Agent", text: "Thank you. Do you have any luggage to check in?" },
      { speaker: "Passenger", text: "Yes, I have one large suitcase and one carry-on bag." },
      { speaker: "Agent", text: "Please put your suitcase on the scale. The weight is fine. Here is your boarding pass. Your seat is 24A by the window." },
      { speaker: "Passenger", text: "Wonderful! I love window seats. What time does boarding start?" },
      { speaker: "Agent", text: "Boarding begins at 10:30 AM. Gate number is B12. Have a pleasant flight!" },
      { speaker: "Passenger", text: "Thank you very much!" }
    ],
    vocabulary: [
      { word: "check-in", meaning: "办理登机手续" },
      { word: "passport", meaning: "护照" },
      { word: "luggage", meaning: "行李" },
      { word: "suitcase", meaning: "手提箱" },
      { word: "carry-on bag", meaning: "随身携带的包" },
      { word: "boarding pass", meaning: "登机牌" },
      { word: "gate", meaning: "登机口" }
    ],
    culturalNotes: "In international airports, English is the most commonly used language. Always arrive at least 2-3 hours early for international flights. Window seats are popular among tourists who want to view landscapes during takeoff and landing."
  },

  {
    id: "travel-002",
    title: "Hotel Check-in",
    description: "A guest arrives at a hotel and checks into their room.",
    level: "A1",
    category: "hotel",
    characters: [
      { name: "Receptionist", role: "Hotel front desk staff" },
      { name: "Guest", role: "Tourist arriving at hotel" }
    ],
    dialogue: [
      { speaker: "Receptionist", text: "Welcome to Grand Hotel! Do you have a reservation?" },
      { speaker: "Guest", text: "Yes, I do. It is under the name of Zhang Wei." },
      { speaker: "Receptionist", text: "Let me check... Yes, Mr. Zhang. You have a deluxe double room for three nights. May I see your ID, please?" },
      { speaker: "Guest", text: "Of course. Here is my passport." },
      { speaker: "Receptionist", text: "Thank you. Could you please fill out this registration form? And here is your key card. Your room is on the fifth floor, room 512." },
      { speaker: "Guest", text: "What time is breakfast served?" },
      { speaker: "Receptionist", text: "Breakfast is served from 6:30 to 10:00 AM in the restaurant on the first floor. The elevator is just around the corner to your left." },
      { speaker: "Guest", text: "Perfect. Thank you for your help." },
      { speaker: "Receptionist", text: "You are welcome. Enjoy your stay with us!" }
    ],
    vocabulary: [
      { word: "reservation", meaning: "预订" },
      { word: "deluxe", meaning: "豪华的" },
      { word: "registration form", meaning: "登记表" },
      { word: "key card", meaning: "房卡" },
      { word: "elevator", meaning: "电梯" },
      { word: "check-in", meaning: "入住" }
    ],
    culturalNotes: "In many Western countries, tipping hotel staff such as bellhops and housekeeping is customary, usually $2-5 per service. In some countries like Japan, tipping is not expected and can even be considered rude."
  },

  {
    id: "travel-003",
    title: "Ordering Food at a Restaurant",
    description: "A tourist orders dinner at a local restaurant while traveling abroad.",
    level: "A1",
    category: "restaurant",
    characters: [
      { name: "Waiter", role: "Restaurant server" },
      { name: "Customer", role: "Tourist dining out" }
    ],
    dialogue: [
      { speaker: "Waiter", text: "Good evening! Here is the menu. Would you like something to drink while you decide?" },
      { speaker: "Customer", text: "Yes, please. I would like a glass of sparkling water." },
      { speaker: "Waiter", text: "Certainly. Are you ready to order?" },
      { speaker: "Customer", text: "I think so. What do you recommend for a main course?" },
      { speaker: "Waiter", text: "Our grilled salmon is very popular today. It comes with seasonal vegetables and mashed potatoes." },
      { speaker: "Customer", text: "That sounds delicious. I will have the salmon, please." },
      { speaker: "Waiter", text: "Excellent choice. Would you like any dessert after your meal?" },
      { speaker: "Customer", text: "Yes, I would like to try the chocolate lava cake." },
      { speaker: "Waiter", text: "Perfect. I will bring your order shortly." }
    ],
    vocabulary: [
      { word: "sparkling water", meaning: "气泡水" },
      { word: "main course", meaning: "主菜" },
      { word: "grilled", meaning: "烤的/炙烤的" },
      { word: "seasonal vegetables", meaning: "时令蔬菜" },
      { word: "mashed potatoes", meaning: "土豆泥" },
      { word: "dessert", meaning: "甜点" },
      { word: "lava cake", meaning: "熔岩蛋糕" }
    ],
    culturalNotes: "Tipping customs vary widely by country. In the US, 15-20% tip is expected. In the UK, 10-15% is common. In many European countries like France and Italy, service charge may be included ('service compris'). In Australia and New Zealand, tipping is optional but appreciated for excellent service."
  },

  {
    id: "travel-004",
    title: "Asking for Directions",
    description: "A lost tourist asks a local person for directions to a famous landmark.",
    level: "A1",
    category: "directions",
    characters: [
      { name: "Tourist", role: "Lost traveler" },
      { name: "Local", role: "Helpful local resident" }
    ],
    dialogue: [
      { speaker: "Tourist", text: "Excuse me, sorry to bother you. Can you help me find my way?" },
      { speaker: "Local", text: "Of course! Where would you like to go?" },
      { speaker: "Tourist", text: "I am looking for the City Museum. Is it far from here?" },
      { speaker: "Local", text: "No, it is not far. About a ten-minute walk from here." },
      { speaker: "Tourist", text: "That is great. How do I get there?" },
      { speaker: "Local", text: "Go straight down this street until you reach the traffic lights. Then turn right and walk about two blocks. You will see a big white building on your left. That is the museum." },
      { speaker: "Tourist", text: "So, straight ahead, then turn right at the lights, walk two blocks, and it is on my left?" },
      { speaker: "Local", text: "Exactly! You cannot miss it. There is a large sign in front of the building." },
      { speaker: "Tourist", text: "Thank you so much for your help!" },
      { speaker: "Local", text: "You are welcome. Have a nice visit!" }
    ],
    vocabulary: [
      { word: "bother", meaning: "打扰" },
      { word: "landmark", meaning: "地标" },
      { word: "traffic lights", meaning: "红绿灯" },
      { word: "block", meaning: "街区" },
      { word: "straight ahead", meaning: "一直往前走" },
      { word: "miss", meaning: "错过" }
    ],
    culturalNotes: "When asking for directions in English-speaking countries, it is polite to start with 'Excuse me' and end with 'Thank you.' Using hand gestures to point or indicate directions is common and helpful. Many people will also offer to show you the way using their phone's map app."
  },

  // ============================================================
  // A2 Level - Elementary Travel Scenarios (5 dialogues)
  // ============================================================

  {
    id: "travel-005",
    title: "Going Through Customs",
    description: "A traveler goes through immigration and customs control upon arrival.",
    level: "A2",
    category: "airport",
    characters: [
      { name: "Officer", role: "Immigration officer" },
      { name: "Traveler", role: "International visitor" }
    ],
    dialogue: [
      { speaker: "Officer", text: "Good afternoon. May I see your passport and landing card, please?" },
      { speaker: "Traveler", text: "Certainly. Here they are." },
      { speaker: "Officer", text: "Thank you. What is the purpose of your visit?" },
      { speaker: "Traveler", text: "I am here for tourism. I plan to stay for two weeks." },
      { speaker: "Officer", text: "Where will you be staying during your visit?" },
      { speaker: "Traveler", text: "I have booked a hotel near the city center. Here is the address." },
      { speaker: "Officer", text: "Do you have anything to declare? Any food, plants, or large amounts of cash?" },
      { speaker: "Traveler", text: "No, I do not. Just personal belongings and clothes for my trip." },
      { speaker: "Officer", text: "All right. Please proceed to baggage claim. Welcome to our country, and enjoy your stay!" },
      { speaker: "Traveler", text: "Thank you very much!" }
    ],
    vocabulary: [
      { word: "customs", meaning: "海关" },
      { word: "immigration", meaning: "移民局/入境检查" },
      { word: "landing card", meaning: "入境卡" },
      { word: "declare", meaning: "申报" },
      { word: "belongings", meaning: "物品/财物" },
      { word: "baggage claim", meaning: "行李提取处" },
      { word: "proceed", meaning: "继续前进/前往" }
    ],
    culturalNotes: "Immigration procedures vary by country. Some countries now use automated e-gates for citizens of certain nationalities. Always be honest when answering questions, as giving false information can result in serious consequences including being denied entry or banned from future visits."
  },

  {
    id: "travel-006",
    title: "Taking a Taxi",
    description: "A traveler takes a taxi from the airport to their hotel.",
    level: "A2",
    category: "transportation",
    characters: [
      { name: "Driver", role: "Taxi driver" },
      { name: "Passenger", role: "Traveler needing transport" }
    ],
    dialogue: [
      { speaker: "Passenger", text: "Excuse me, is this taxi free?" },
      { speaker: "Driver", text: "Yes, it is. Where would you like to go?" },
      { speaker: "Passenger", text: "Can you take me to the Grand Hotel on Main Street, please?" },
      { speaker: "Driver", text: "Sure thing. Please hop in. Put your luggage in the back seat or the trunk." },
      { speaker: "Passenger", text: "How long does it take to get there?" },
      { speaker: "Driver", text: "It depends on traffic, but normally about twenty-five minutes. Is this your first time visiting our city?" },
      { speaker: "Passenger", text: "Yes, it is. I am quite excited to explore!" },
      { speaker: "Driver", text: "That is wonderful! There are many great places to visit here. The weather is lovely today too." },
      { speaker: "Passenger", text: "Could you recommend some good restaurants nearby the hotel?" },
      { speaker: "Driver", text: "Absolutely. There is an excellent Italian place called Bella Notte just two blocks from your hotel. Very reasonable prices too." },
      { speaker: "Passenger", text: "That sounds perfect. Thank you for the recommendation!" }
    ],
    vocabulary: [
      { word: "hop in", meaning: "上车（口语）" },
      { word: "trunk", meaning: "(汽车)后备箱" },
      { word: "depends on traffic", meaning: "取决于交通状况" },
      { word: "explore", meaning: "探索" },
      { word: "recommendation", meaning: "推荐" },
      { word: "reasonable prices", meaning: "价格合理" }
    ],
    culturalNotes: "Taxi etiquette varies globally. In cities like London, black cabs are legendary for drivers' knowledge ('The Knowledge'). In many places, ride-sharing apps like Uber have become more popular than traditional taxis. Always confirm the estimated fare before starting the journey if possible."
  },

  {
    id: "travel-007",
    title: "Booking a Tour",
    description: "A traveler books a guided sightseeing tour at a travel agency.",
    level: "A2",
    category: "tourism",
    characters: [
      { name: "Agent", role: "Travel agency staff" },
      { name: "Tourist", role: "Traveler wanting to book a tour" }
    ],
    dialogue: [
      { speaker: "Agent", text: "Hello! Welcome to City Tours. How can I help you today?" },
      { speaker: "Tourist", text: "Hi. I am interested in booking a city tour for tomorrow. What options do you have available?" },
      { speaker: "Agent", text: "We have several tours. Our most popular one is the Full-Day City Highlights tour. It covers twelve major attractions including the museum, the cathedral, and the old town." },
      { speaker: "Tourist", text: "That sounds interesting. How long is the tour?" },
      { speaker: "Agent", text: "It starts at 9:00 AM and finishes around 5:00 PM. We stop for lunch at a traditional local restaurant. The price includes transportation, guide services, and entrance fees to all sites." },
      { speaker: "Tourist", text: "How much does it cost per person?" },
      { speaker: "Agent", text: "It is eighty-five dollars per adult. Children under twelve pay half price." },
      { speaker: "Tourist", text: "Great. I would like to book two adult tickets, please. Do I need to pay now?" },
      { speaker: "Agent", text: "You can pay now or when you join the tour tomorrow morning. We accept both cash and credit cards." },
      { speaker: "Tourist", text: "Perfect. I will pay tomorrow. Where should we meet?" },
      { speaker: "Agent", text: "Please meet us at Central Station, Platform 3, at 8:45 AM. Look for our blue flag with 'City Tours' written on it." }
    ],
    vocabulary: [
      { word: "guided tour", meaning: "导游带领的游览" },
      { word: "sightseeing", meaning: "观光" },
      { word: "attractions", meaning: "景点" },
      { word: "cathedral", meaning: "大教堂" },
      { word: "old town", meaning: "老城区" },
      { word: "entrance fees", meaning: "门票费" },
      { word: "platform", meaning: "站台" }
    ],
    culturalNotes: "Booking tours in advance online often saves money compared to walking up to agencies. Many cities offer free walking tours where tips are expected but not required. Group sizes vary - smaller groups generally offer more personalized experiences but cost more per person."
  },

  {
    id: "travel-008",
    title: "At the Train Station",
    description: "A traveler buys train tickets and finds the correct platform.",
    level: "A2",
    category: "transportation",
    characters: [
      { name: "Clerk", role: "Ticket office clerk" },
      { name: "Traveler", role: "Person buying train tickets" }
    ],
    dialogue: [
      { speaker: "Traveler", text: "Hello. I would like to buy two tickets to Oxford, please." },
      { speaker: "Clerk", text: "Certainly. For today or another day?" },
      { speaker: "Traveler", text: "For this coming Saturday, please. Are there trains in the morning?" },
      { speaker: "Clerk", text: "Yes, there is a train departing at 9:15 AM and another at 11:30 AM. Which would you prefer?" },
      { speaker: "Traveler", text: "The 9:15 AM one sounds good. Is that a direct train?" },
      { speaker: "Clerk", text: "Yes, it is direct. No changes needed. The journey takes approximately one hour. Would you like standard class or first class?" },
      { speaker: "Traveler", text: "Standard class is fine. How much is it?" },
      { speaker: "Clerk", text: "Twenty-four pounds fifty per person. So forty-nine pounds total for two passengers." },
      { speaker: "Traveler", text: "Okay, I will take them. Can I pay by card?" },
      { speaker: "Clerk", text: "Of course. Here are your tickets. Your platform is number five. Please arrive at the station at least twenty minutes before departure." },
      { speaker: "Traveler", text: "Thank you for your help!" }
    ],
    vocabulary: [
      { word: "departing", meaning: "出发" },
      { word: "direct train", meaning: "直达列车" },
      { word: "standard class", meaning: "标准舱/二等座" },
      { word: "first class", meaning: "一等座" },
      { word: "approximately", meaning: "大约" },
      { word: "platform", meaning: "站台" },
      { word: "departure", meaning: "出发" }
    ],
    culturalNotes: "Train travel is highly developed in Europe and parts of Asia. In the UK, booking in advance ('Advance' tickets) can save up to 60% compared to buying on the day. Rail passes like Eurail offer unlimited travel across multiple countries and are popular among long-term travelers."
  },

  {
    id: "travel-009",
    title: "Currency Exchange",
    description: "A traveler exchanges currency at a bank or exchange bureau.",
    level: "A2",
    category: "finance",
    characters: [
      { name: "Teller", role: "Bank/exchange teller" },
      { name: "Customer", role: "Traveler exchanging money" }
    ],
    dialogue: [
      { speaker: "Customer", text: "Excuse me. I would like to exchange some US dollars for euros, please." },
      { speaker: "Teller", text: "Of course. How much would you like to exchange today?" },
      { speaker: "Customer", text: "I need to exchange five hundred dollars. What is the current exchange rate?" },
      { speaker: "Teller", text: "Today's rate is 0.92 euros to one dollar. So five hundred dollars gives you four hundred sixty euros. There is also a small service fee of three dollars." },
      { speaker: "Customer", text: "Is that the best rate you can offer? I saw a different rate online earlier." },
      { speaker: "Teller", text: "Let me check... Yes, for exchanges over four hundred dollars, we can offer a better rate of 0.94. That would give you four hundred seventy euros." },
      { speaker: "Customer", text: "That is much better. I will go with that rate, please." },
      { speaker: "Teller", text: "Excellent choice. May I see your passport or ID for the transaction record? And how would you like your cash - in large notes or smaller bills?" },
      { speaker: "Customer", text: "Here is my passport. A mix of fifties and twenties would be good, please." },
      { speaker: "Teller", text: "Here is your receipt and your euros. Please count the money before leaving the counter." },
      { speaker: "Customer", text: "Thank you. Everything looks correct." }
    ],
    vocabulary: [
      { word: "exchange rate", meaning: "汇率" },
      { word: "service fee", meaning: "手续费" },
      { word: "transaction", meaning: "交易" },
      { word: "notes/bills", meaning: "纸币" },
      { word: "receipt", meaning: "收据" },
      { word: "counter", meaning: "柜台" }
    ],
    culturalNotes: "Exchange rates at airports are typically less favorable than banks or dedicated exchange offices in city centers. Avoid exchanging large sums at airports unless necessary. Using ATMs locally often provides competitive rates, but watch out for foreign transaction fees from your home bank."
  },

  // ============================================================
  // B1 Level - Intermediate Travel Scenarios (5 dialogues)
  // ============================================================

  {
    id: "travel-010",
    title: "Dealing with Lost Luggage",
    description: "A traveler reports missing luggage at the airport lost-and-found desk.",
    level: "B1",
    category: "airport",
    characters: [
      { name: "Staff", role: "Baggage service representative" },
      { name: "Passenger", role: "Traveler whose luggage is missing" }
    ],
    dialogue: [
      { speaker: "Staff", text: "Good afternoon. How may I assist you with your baggage issue today?" },
      { speaker: "Passenger", text: "I have a serious problem. My suitcase did not appear on the baggage carousel. I arrived on flight BA487 from London." },
      { speaker: "Staff", text: "I am sorry to hear that. Let me look up your flight information. Could you provide your baggage claim tag number, please?" },
      { speaker: "Passenger", text: "Yes, it is BA12345678. The suitcase is a dark blue Samsonite with a red ribbon tied to the handle." },
      { speaker: "Staff", text: "Thank you. I can see your bag was checked in at Heathrow but there is no scan record showing it arrived here. This sometimes happens when luggage is loaded onto the wrong flight." },
      { speaker: "Passenger", text: "Oh no. All my clothes and important documents are inside. What should I do now?" },
      { speaker: "Staff", text: "Do not worry. I will file a Property Irregularity Report (PIR) for you immediately. Please fill out this form with details about your luggage contents and your contact information at your hotel." },
      { speaker: "Passenger", text: "Will I be compensated for essential purchases while I wait?" },
      { speaker: "Staff", text: "Yes, absolutely. The airline provides interim expenses coverage for toiletries and basic clothing. Usually up to one hundred dollars per day for the first three days. Keep all your receipts." },
      { speaker: "Passenger", text: "That is reassuring. How long does it usually take to recover lost luggage?" },
      { speaker: "Staff", text: "Most cases are resolved within 24 to 48 hours. If your bag is not found within seven days, you can file a full compensation claim. We will contact you as soon as we have any updates via email or phone." },
      { speaker: "Passenger", text: "Thank you for your professional assistance. I appreciate it." }
    ],
    vocabulary: [
      { word: "baggage carousel", meaning: "行李传送带" },
      { word: "claim tag", meaning: "行李标签" },
      { word: "scan record", meaning: "扫描记录" },
      { word: "Property Irregularity Report", meaning: "行李异常报告" },
      { word: "compensated", meaning: "获得赔偿" },
      { word: "interim expenses", meaning: "临时费用" },
      { word: "toiletries", meaning: "洗漱用品" },
      { word: "receipts", meaning: "收据" }
    ],
    culturalNotes: "According to the Montreal Convention (which covers international flights between signatory countries), airlines are liable for damaged or lost luggage up to approximately 1,300 SDR (Special Drawing Rights). Always keep valuables and medications in your carry-on bag. Taking photos of your luggage before checking it in helps with identification claims."
  },

  {
    id: "travel-011",
    title: "Making a Room Complaint",
    description: "A hotel guest calls the front desk to complain about problems with their room.",
    level: "B1",
    category: "hotel",
    characters: [
      { name: "Guest", role: "Dissatisfied hotel guest" },
      { name: "Manager", role: "Hotel duty manager" }
    ],
    dialogue: [
      { speaker: "Guest", text: "Hello, this is room 512. I am calling because I have several issues with my room that need immediate attention." },
      { speaker: "Manager", text: "Good evening, Mr. Zhang. I apologize for the inconvenience. Could you please describe what problems you are experiencing?" },
      { speaker: "Guest", text: "First of all, the air conditioning is not working properly. Despite setting it to the lowest temperature, the room remains uncomfortably warm. Second, there appears to be a plumbing issue - the bathroom faucet is leaking onto the floor." },
      { speaker: "Manager", text: "I sincerely apologize for these issues. Let me immediately send maintenance staff to your room to address both problems. They should arrive within ten minutes." },
      { speaker: "Guest", text: "Additionally, the walls are quite thin, and I can hear everything happening in the adjacent rooms. It has been difficult to sleep." },
      { speaker: "Manager", text: "I understand completely. That must be frustrating. Let me check if we have any quieter rooms available on a higher floor away from the elevator. I can arrange a room change for you tonight if you would like." },
      { speaker: "Guestenger", text: "Yes, I would appreciate that. Also, given all these inconveniences, is there any possibility of a partial refund or complimentary upgrade?" },
      { speaker: "Manager", text: "As a gesture of goodwill, I would like to offer you a complimentary dinner for two at our hotel restaurant tonight, and I will also waive the minibar charges for your entire stay. Does that sound fair?" },
      { speaker: "Guest", text: "That is very generous of you. Thank you for resolving this matter professionally." },
      { speaker: "Manager", text: "It is the least we can do. Maintenance will be at your door shortly, and I will personally ensure your new room is prepared perfectly. Once again, my deepest apologies." }
    ],
    vocabulary: [
      { word: "inconvenience", meaning: "不便" },
      { word: "plumbing issue", meaning: "管道问题" },
      { word: "faucet", meaning: "水龙头" },
      { word: "leaking", meaning: "漏水" },
      { word: "adjacent", meaning: "相邻的" },
      { word: "complimentary", meaning: "免费的/赠送的" },
      { word: "waive", meaning: "免除（费用）" },
      { word: "minibar", meaning: "小酒吧/客房冰箱" },
      { word: "goodwill", meaning: "善意" }
    ],
    culturalNotes: "When making complaints in English, it is effective to use a structured approach: state the problem calmly, explain the impact, suggest a solution, and express appreciation when the issue is addressed. Being polite but firm usually yields better results than becoming angry or aggressive. Documenting issues with photos strengthens your position."
  },

  {
    id: "travel-012",
    title: "Renting a Car Abroad",
    description: "A traveler rents a car at an international rental agency.",
    level: "B1",
    category: "transportation",
    characters: [
      { name: "Rental Agent", role: "Car rental company employee" },
      { name: "Customer", role: "Traveler renting a vehicle" }
    ],
    dialogue: [
      { speaker: "Customer", text: "Hi there. I would like to rent a car for one week starting tomorrow. What vehicles do you have available?" },
      { speaker: "Rental Agent", text: "Welcome! For a one-week rental, we have several options. We currently have economy sedans, SUVs, and a few convertibles. What type of vehicle were you considering?" },
      { speaker: "Customer", text: "I am planning to drive through the countryside, so I think an SUV would be more comfortable. What is the daily rate?" },
      { speaker: "Rental Agent", text: "Our mid-size SUV is fifty-five dollars per day. With insurance included, it comes to sixty-eight dollars per day. Since you are renting for seven days, I can offer you a weekly discount bringing it down to four hundred twenty dollars total." },
      { speaker: "Customer", text: "That seems reasonable. What does the insurance cover exactly?" },
      { speaker: "Rental Agent", text: "The standard package includes collision damage waiver with a deductible of five hundred dollars, theft protection, and third-party liability coverage up to one million dollars. For complete peace of mind, I recommend upgrading to zero-deductible coverage for an additional twelve dollars per day." },
      { speaker: "Customer", text: "I will take the zero-deductible option. One more question - what is the fuel policy?" },
      { speaker: "Rental Agent", text: "We operate on a full-to-full policy. You receive the car with a full tank and should return it full as well. If you return it less than full, we charge six dollars per gallon plus a fifteen-dollar refueling service fee." },
      { speaker: "Customer", text: "Understood. I will make sure to fill it up before returning. What documents do I need to present?" },
      { speaker: "Rental Agent", text: "Your valid driver's license, passport, and a major credit card in the driver's name for the security deposit. The deposit hold is two hundred dollars and will be released when you return the vehicle undamaged." },
      { speaker: "Customer", text: "Perfect. Let me fill out the rental agreement then." }
    ],
    vocabulary: [
      { word: "economy sedan", meaning: "经济型轿车" },
      { word: "convertible", meaning: "敞篷车" },
      { word: "countryside", meaning: "乡村/郊外" },
      { word: "collision damage waiver", meaning: "碰撞损害豁免险" },
      { word: "deductible", meaning: "免赔额/自付额" },
      { word: "liability coverage", meaning: "责任保险" },
      { word: "fuel policy", meaning: "燃油政策" },
      { word: "security deposit", meaning: "押金/保证金" }
    ],
    culturalNotes: "Driving laws differ significantly between countries. Some drive on the left (UK, Japan, Australia), others on the right. Speed limits, parking rules, and road signs vary. An International Driving Permit (IDP) is recommended alongside your domestic license. Always inspect the car thoroughly before driving off and document any existing damage with photos."
  },

  {
    id: "travel-013",
    title: "Visiting a Doctor While Traveling",
    description: "A traveler falls ill abroad and visits a local clinic.",
    level: "B1",
    category: "health",
    characters: [
      { name: "Patient", role: "Unwell traveler" },
      { name: "Doctor", role: "Clinic physician" }
    ],
    dialogue: [
      { speaker: "Doctor", text: "Good morning. I understand you are not feeling well. What seems to be the problem today?" },
      { speaker: "Patient", text: "Good morning, Doctor. I have been feeling unwell since yesterday. I have a high fever, severe body aches, and I have been vomiting occasionally since last night." },
      { speaker: "Doctor", text: "I am sorry to hear that. How long have you been experiencing these symptoms exactly? And have you traveled anywhere recently besides your current location?" },
      { speaker: "Patient", text: "The fever started about thirty-six hours ago. I flew in from Singapore two days ago. Before that, I was in Thailand for a week." },
      { speaker: "Doctor", text: "I see. Given your recent travel history and symptoms, I would like to run some tests. Let me check your temperature and blood pressure first. Have you taken any medication so far?" },
      { speaker: "Patient", text: "I took some paracetamol last night, but it only reduced the fever temporarily. It came back within a few hours, stronger than before." },
      { speaker: "Doctor", text: "Your temperature is 39.2 degrees Celsius, which is quite high. I am going to order a blood test and possibly a rapid test for common tropical infections. In the meantime, I will prescribe something to reduce the fever and nausea." },
      { speaker: "Patient", text: "Should I be worried? Is it serious?" },
      { speaker: "Doctor", text: "It is too early to make a definitive diagnosis, but most travel-related illnesses are treatable. The important thing is that you came in promptly. Do you have travel insurance that covers medical treatment abroad?" },
      { speaker: "Patient", text: "Yes, I purchased comprehensive travel insurance before my trip. I have the policy details and emergency contact numbers on my phone." },
      { speaker: "Doctor", text: "Excellent. That will make the process much smoother. Please go to the lab next door for the blood test. Come back here in about an hour, and we will discuss the results together." },
      { speaker: "Patient", text: "Thank you, Doctor. I really appreciate your thoroughness." }
    ],
    vocabulary: [
      { word: "vomiting", meaning: "呕吐" },
      { word: "symptoms", meaning: "症状" },
      { word: "blood pressure", meaning: "血压" },
      { word: "paracetamol", meaning: "扑热息痛/对乙酰氨基酚" },
      { word: "temporarily", meaning: "暂时地" },
      { word: "definitive diagnosis", meaning: "明确诊断" },
      { word: "promptly", meaning: "迅速地/及时地" },
      { word: "comprehensive", meaning: "全面的" },
      { word: "thoroughness", meaning: "彻底性/周密" }
    ],
    culturalNotes: "Medical costs abroad can be extremely expensive without insurance - especially in the United States. Comprehensive travel insurance covering medical emergencies, evacuation, and repatriation is strongly recommended for international travelers. Many countries have reciprocal healthcare agreements; carrying your European Health Insurance Card (EHIC) if eligible provides free or discounted care in EU countries."
  },

  {
    id: "travel-014",
    title: "Negotiating at a Market",
    description: "A traveler bargains for souvenirs at a local market.",
    level: "B1",
    category: "shopping",
    characters: [
      { name: "Vendor", role: "Market stall seller" },
      { name: "Buyer", role: "Tourist shopping for gifts" }
    ],
    dialogue: [
      { speaker: "Buyer", text: "Excuse me. These handmade scarves are beautiful. How much is this blue one?" },
      { speaker: "Vendor", text: "Ah, excellent taste! That is one of our finest pieces. Made from pure silk by local artisans. For you, special price: forty-five dollars." },
      { speaker: "Buyer", text: "Forty-five dollars seems quite high. I was thinking more along the lines of twenty-five." },
      { speaker: "Vendor", text: "Twenty-five? My friend, that is below my cost! These scarves take three days each to weave by hand. The quality is exceptional. I can do thirty-eight, and that is already a huge favor to you." },
      { speaker: "Buyer", text: "I understand the craftsmanship is excellent, and I truly admire it. But I am planning to buy three scarves as gifts for my family back home. If I purchase three, could you do thirty each? That would be ninety total." },
      { speaker: "Vendor", text: "Three scarves... You drive a hard bargain! But I like you. You respect our work. Okay, thirty-three each. Ninety-nine for three. And I will gift you a small woven bracelet as well." },
      { speaker: "Buyer", text: "How about thirty-two each? Ninety-six total. And I will pay in cash right now." },
      { speaker: "Vendor", text: "(Laughs) You are a tough negotiator! Alright, alright. Thirty-two each it is. Cash is always preferred. You have made a fair deal today, my friend. Which colors would you like for the other two?" },
      { speaker: "Buyer", text: "I will take the green one and the burgundy one as well. Thank you for your patience." },
      { speaker: "Vendor", text: "It was a pleasure doing business with you. Safe travels, and come back to see us again!" }
    ],
    vocabulary: [
      { word: "souvenirs", meaning: "纪念品" },
      { word: "handmade", meaning: "手工制作的" },
      { word: "artisan", meaning: "工匠" },
      { word: "craftsmanship", meaning: "工艺/手艺" },
      { word: "weave", meaning: "编织" },
      { word: "negotiate/bargain", meaning: "讨价还价" },
      { word: "favor", meaning: "恩惠/优惠" },
      { word: "fair deal", meaning: "公平的交易" }
    ],
    culturalNotes: "Negotiation norms vary dramatically worldwide. In many Middle Eastern, North African, and Asian markets, bargaining is expected and part of the social experience. Starting prices can be 200-300% of the final agreed price. In Western retail stores, fixed pricing is standard and attempting to bargain may be considered rude. Always research local customs before negotiating."
  },

  // ============================================================
  // B2 Level - Upper Intermediate Travel Scenarios (4 dialogues)
  // ============================================================

  {
    id: "travel-015",
    title: "Handling a Visa Interview",
    description: "An applicant attends a visa interview at a consulate.",
    level: "B2",
    category: "official",
    characters: [
      { name: "Consular Officer", role: "Visa interviewing official" },
      { name: "Applicant", role: "Visa applicant" }
    ],
    dialogue: [
      { speaker: "Consular Officer", text: "Good morning. Please have a seat. I will be conducting your visa interview today. May I begin by seeing your passport and application form?" },
      { speaker: "Applicant", text: "Good morning. Certainly. Here are my passport, completed DS-160 form, and all supporting documents organized in this folder." },
      { speaker: "Consular Officer", text: "Thank you for being well-prepared. I see you are applying for a ten-year multiple-entry tourist visa. What is the purpose of your visit to the United States?" },
      { speaker: "Applicant", text: "My primary purpose is tourism. I plan to visit several national parks including Yellowstone and the Grand Canyon. I also intend to attend my cousin's wedding in California, which is scheduled for August fifteenth." },
      { speaker: "Consular Officer", text: "How long do you intend to stay in the country?" },
      { speaker: "Applicant", text: "I have planned a six-week itinerary departing July twentieth and returning on August thirty-first. I have attached my detailed travel schedule and return flight confirmation to my application." },
      { speaker: "Consular Officer", text: "Could you tell me about your employment situation and ties to your home country?" },
      { speaker: "Applicant", text: "I have been working as a senior software engineer at a technology company in Shanghai for the past six years. I own an apartment in the city center and support my elderly parents financially. I have a letter from my employer confirming my approved leave of absence and my expected return date to work on September second." },
      { speaker: "Consular Officer", text: "Your documentation is comprehensive. I notice you have traveled internationally before - to Japan, South Korea, and European countries. Did you overstay on any previous visits?" },
      { speaker: "Applicant", text: "No, never. I have always respected the terms of every visa I have been granted. I have copies of my previous entry and exit stamps in my old passports, which I can show you if needed." },
      { speaker: "Consular Officer", text: "That will not be necessary. Based on this interview, I am approving your visa application. Please pay the visa issuance fee at window number three, and your passport with the visa stamp will be ready for collection within five business days." },
      { speaker: "Applicant", text: "Thank you so much, Officer. I truly appreciate your time and consideration." }
    ],
    vocabulary: [
      { word: "consulate", meaning: "领事馆" },
      { word: "multiple-entry", meaning: "多次入境" },
      { word: "itinerary", meaning: "行程安排" },
      { word: "ties to home country", meaning: "与祖国的联系" },
      { word: "leave of absence", meaning: "休假/准假" },
      { word: "overstay", meaning: "逾期滞留" },
      { word: "issuance fee", meaning: "签证费" },
      { word: "stamp", meaning: "印章/签注" }
    ],
    culturalNotes: "Visa interview success depends heavily on demonstrating strong ties to your home country (property, family, stable employment) to prove you will return. Dress formally, answer confidently and concisely, maintain eye contact, and never lie - consular officers verify information extensively. Rejection rates vary significantly by nationality and visa type."
  },

  {
    id: "travel-016",
    title: "Emergency: Lost Passport",
    description: "A traveler reports a stolen passport to the local embassy.",
    level: "B2",
    category: "emergency",
    characters: [
      { name: "Consular Staff", role: "Embassy consular assistant" },
      { name: "Traveler", role: "Person who lost their passport" }
    ],
    dialogue: [
      { speaker: "Consular Staff", text: "Please calm down, sir. I understand this is a stressful situation, but we will help you through it step by step. Can you tell me exactly what happened?" },
      { speaker: "Traveler", text: "I am sorry, I am quite panicked. I was riding the metro from the museum district to my hotel around 8 PM last night. The train was extremely crowded. When I got off at my station, I realized my shoulder bag had been unzipped and my passport, wallet, and phone were gone." },
      { speaker: "Consular Staff", text: "I am very sorry to hear that. This sounds like a case of pickpocketing, unfortunately common in crowded tourist areas. First, have you reported this to the local police?" },
      { speaker: "Traveler", text: "Yes, I went to the nearest police station immediately. They took my statement and gave me a copy of the police report. Here it is." },
      { speaker: "Consular Staff", text: "Excellent. That police report is essential for our process. Now, to issue an emergency replacement passport, I will need several things from you. Do you have any form of identification remaining?" },
      { speaker: "Traveler", text: "Fortunately, I kept a photocopy of my passport separate from the original. I also have my driver's license, which was in my pocket, not my bag." },
      { speaker: "Consular Staff", text: "That is very fortunate indeed. I will also need two passport-sized photographs, which we can take here at the embassy photo booth. Additionally, please fill out Form DS-64 (Statement Regarding Lost or Stolen Passport) and the new passport application form." },
      { speaker: "Traveler", text: "How long will the replacement process take? I have a return flight booked in four days." },
      { speaker: "Consular Staff", text: "For urgent cases like yours, we can expedite the processing. Normally it takes seven to ten business days, but with your police report and complete documentation, we can potentially issue an emergency passport within 24 to 48 hours. There is an expedite fee of one hundred eighty dollars." },
      { speaker: "Traveler", text: "I am willing to pay whatever is necessary. I also need to cancel my credit cards. Can I use the embassy phone to call my bank?" },
      { speaker: "Consular Staff", text: "Absolutely. We have a dedicated phone line for exactly these situations. After you complete the forms, one of our staff members will accompany you to make the necessary calls. We can also help you contact your family if you wish." },
      { speaker: "Traveler", text: "You have been incredibly helpful. I cannot thank you enough." },
      { speaker: "Consular Staff", text: "This is precisely what we are here for. Now, let us get started on those forms. Follow me to the consular section, please." }
    ],
    vocabulary: [
      { word: "embassy", meaning: "大使馆" },
      { word: "pickpocketing", meaning: "扒窃" },
      { word: "police report", meaning: "警方报告" },
      { word: "photocopy", meaning: "复印件" },
      { word: "emergency replacement", meaning: "紧急补发" },
      { word: "expedite", meaning: "加急处理" },
      { word: "dedicated phone line", meaning: "专用电话线" },
      { word: "consular section", meaning: "领事部" }
    ],
    culturalNotes: "Always keep digital and physical copies of your passport, visas, insurance policies, and important phone numbers separate from the originals. Many countries now offer mobile passport apps or registration services for citizens traveling abroad. Registering your trip with your embassy before departure can significantly speed up assistance during emergencies."
  },

  {
    id: "travel-017",
    title: "Discussing Cultural Differences with a Local",
    description: "A traveler has a deep conversation with a local about cultural practices.",
    level: "B2",
    category: "cultural exchange",
    characters: [
      { name: "Sarah", role: "American traveler" },
      { name: "Yuki", role: "Japanese local host" }
    ],
    dialogue: [
      { speaker: "Sarah", text: "Yuki, I have been meaning to ask you something. I noticed that people here rarely say 'no' directly. Even when someone cannot accommodate a request, they find indirect ways to decline. Is that a cultural thing?" },
      { speaker: "Yuki", text: "That is a very observant question, Sarah. Yes, in Japanese culture, direct refusal is often considered harsh or impolite. We value harmony in relationships, so we tend to express disagreement indirectly to avoid causing embarrassment or loss of face for others." },
      { speaker: "Sarah", text: "That is fascinating. In America, we tend to value directness and honesty, even if it might feel blunt to people from other cultures. We see saying 'no' clearly as respectful because it does not waste anyone's time." },
      { speaker: "Yuki", text: "I understand that perspective. Both approaches have merit. Direct communication is efficient, while indirect communication preserves social harmony. The challenge arises when people from different backgrounds misunderstand each other's intentions." },
      { speaker: "Sarah", text: "Exactly. I remember feeling confused when my homestay family kept saying 'we will think about it' to suggestions I made. Eventually I realized that was a polite way of declining." },
      { speaker: "Yuki", text: "Yes, phrases like 'that is difficult' or 'let me consider it' often mean no in our context. Similarly, I initially found American-style feedback in meetings quite shocking. Being told directly that 'this idea will not work' felt confrontational to me." },
      { speaker: "Sarah", text: "I can imagine that. I think the key is developing what researchers call 'cultural intelligence' - the ability to adapt your communication style depending on who you are interacting with." },
      { speaker: "Yuki", text: "Well said. Travel has taught me that neither approach is superior. The most effective communicators are those who can navigate between different styles with empathy and flexibility." },
      { speaker: "Sarah", text: "This conversation has been incredibly enlightening. Thank you for sharing your insights so openly, Yuki." },
      { speaker: "Yuki", text: "The pleasure is mine. Cross-cultural dialogue is one of the greatest rewards of travel, don't you think?" }
    ],
    vocabulary: [
      { word: "accommodate", meaning: "满足/容纳" },
      { word: "indirect", meaning: "间接的" },
      { word: "harmony", meaning: "和谐" },
      { word: "blunt", meaning: "直率的/生硬的" },
      { word: "confrontational", meaning: "对抗性的" },
      { word: "cultural intelligence", meaning: "文化智力" },
      { word: "empathy", meaning: "同理心" },
      { word: "flexibility", meaning: "灵活性" }
    ],
    culturalNotes: "High-context cultures (Japan, China, Arab countries) rely heavily on implicit communication, non-verbal cues, and shared understanding. Low-context cultures (USA, Germany, Scandinavia) prefer explicit, direct verbal communication. Neither is inherently better - awareness and adaptation are key. Edward T. Hall's research on proxemics (personal space) and context is foundational reading for cross-cultural communicators."
  },

  {
    id: "travel-018",
    title: "Planning a Complex Multi-Country Trip",
    description: "Two friends plan an ambitious backpacking trip across Europe.",
    level: "B2",
    category: "trip planning",
    characters: [
      { name: "Mike", role: "Experienced traveler" },
      { name: "Emma", role: "First-time backpacker" }
    ],
    dialogue: [
      { speaker: "Emma", text: "Mike, I have been researching our Europe trip, and honestly, I am overwhelmed. There is so much to consider - visas, rail passes, budgets, accommodation types..." },
      { speaker: "Mike", text: "Take a breath, Emma. It does seem daunting at first, but once we break it down systematically, it becomes manageable. Let us start with the basics. How many countries are we targeting?" },
      { speaker: "Emma", text: "I was hoping we could hit at least eight countries in six weeks. France, Italy, Spain, Germany, Netherlands, Belgium, Switzerland, and maybe Greece." },
      { speaker: "Mike", text: "That is ambitious but doable. However, I would recommend cutting it down to six countries maximum. Otherwise, you will spend half your time on trains and checking in and out of hotels. Quality over quantity, especially for your first Euro-trip." },
      { speaker: "Emma", text: "You are probably right. Which ones would you drop?" },
      { speaker: "Mike", text: "I would suggest saving Switzerland and Greece for a separate trip. Switzerland is expensive and deserves its own focused itinerary. Greece requires island-hopping logistics that do not mesh well with our mainland route. Let us focus on a solid Western Europe loop." },
      { speaker: "Emma", text: "That makes sense. What about transportation? Should we buy a Eurail pass or book individual point-to-point tickets?" },
      { speaker: "Mike", text: "Given our route, a Eurail Global Pass for fifteen days within two months would be ideal. It gives us flexibility to hop on and off trains without advance reservations for most routes. Cost-wise, it works out cheaper than buying individual tickets for this distance." },
      { speaker: "Emma", text: "And accommodation? Hostels, Airbnbs, or a mix?" },
      { speaker: "Mike", text: "I recommend a strategic mix. Book private rooms in hostels for social atmosphere and budget-friendliness in major cities. Use Airbnb for stays of three nights or more in places where we want to live more like locals. Always read reviews thoroughly and book at least two weeks in advance during peak season." },
      { speaker: "Emma", text: "What about budget? How much should I realistically set aside?" },
      { speaker: "Mike", text: "For six weeks including flights, rail pass, accommodation, food, activities, and contingencies, I would budget between four thousand and五千五百 dollars. Build in a buffer of at least five hundred for unexpected expenses. And definitely get comprehensive travel insurance." },
      { speaker: "Emma", text: "This is incredibly helpful. I feel much more confident about the planning process now. Shall we create a shared spreadsheet to track everything?" },
      { speaker: "Mike", text: "Absolutely. Planning is half the fun. Let us get started!" }
    ],
    vocabulary: [
      { word: "backpacking", meaning: "背包旅行" },
      { word: "daunting", meaning: "令人畏惧的" },
      { word: "systematically", meaning: "系统地" },
      { word: "itinerary", meaning: "行程" },
      { word: "logistics", meaning: "后勤/物流安排" },
      { word: "point-to-point tickets", meaning: "点对点车票" },
      { word: "flexibility", meaning: "灵活性" },
      { word: "contingencies", meaning: "意外开支/应急费用" },
      { word: "buffer", meaning: "缓冲/备用金" }
    ],
    culturalNotes: "The 'Eurotrip' is a rite of passage for many young travelers. Schengen Area allows border-free travel across 27 European countries on a single visa. Best times to visit: May-June and September-October (avoiding peak crowds and weather extremes). Budget roughly: hostels $20-50/night, meals $15-40/day, museums $10-25 each. Rail passes must be activated within 11 months of purchase."
  }
];
