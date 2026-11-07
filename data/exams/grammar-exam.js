var grammarExam = {
  title: "Grammar Comprehensive Examination",
  description: "A thorough grammar test covering tenses, sentence structures, parts of speech, agreement, conditionals, modals, passive voice, reported speech, and advanced grammatical concepts across A1-B2 levels.",
  totalQuestions: 40,
  timeLimit: 45,
  questions: [
    // ============================================================
    // Tenses (Questions 1-8)
    // ============================================================

    {
      id: "GE-001",
      question: "Choose the correct form: 'She ______ television when the phone rang.'",
      options: ["watched", "was watching", "has watched", "watches"],
      correctAnswer: 1,
      explanation: "Past continuous ('was/were + verb-ing') describes an action in progress that was interrupted by another past action. The phone ringing interrupted the TV watching.",
      difficulty: "A2",
      category: "tenses - past continuous"
    },
    {
      id: "GE-002",
      question: "By the time we arrived at the station, the train ______.",
      options: ["left", "has left", "had left", "was leaving"],
      correctAnswer: 2,
      explanation: "Past perfect ('had + past participle') shows an action completed before another past action. The train left BEFORE we arrived.",
      difficulty: "B1",
      category: "tenses - past perfect"
    },
    {
      id: "GE-003",
      question: "'I ______ my homework yet. I will do it after dinner.' Choose the correct form.",
      options: ["didn't finish", "haven't finished", "don't finish", "am not finishing"],
      correctAnswer: 1,
      explanation: "Present perfect with 'yet' (in negative sentences) indicates an action that has NOT happened up to the present moment but may happen later.",
      difficulty: "A2",
      category: "tenses - present perfect (negative)"
    },
    {
      id: "GE-004",
      question: "This time next week, we ______ on a beach in Thailand.",
      options: ["will sit", "will be sitting", "sit", "are sitting"],
      correctAnswer: 1,
      explanation: "Future continuous ('will be + verb-ing') describes an action that will be in progress at a specific future time.",
      difficulty: "B1",
      category: "tenses - future continuous"
    },
    {
      id: "GE-005",
      question: "She ______ for this company since she graduated from university in 2019.",
      options: ["works", "is working", "has been working", "worked"],
      correctAnswer: 2,
      explanation: "Present perfect continuous ('has/have been + verb-ing') emphasizes the DURATION of an action from the past until now. 'Since' is the key marker here.",
      difficulty: "B1",
      category: "tenses - present perfect continuous"
    },
    {
      id: "GE-006",
      question: "I wish I ______ French when I was younger. It would be so useful now.",
      options: ["learned", "had learned", "have learned", "would learn"],
      correctAnswer: 1,
      explanation: "'Wish + past perfect' expresses regret about something that did NOT happen in the past. The learning did not occur.",
      difficulty: "B1",
      category: "tenses - wish clauses (past)"
    },
    {
      id: "GE-007",
      question: "The report says that global temperatures ______ steadily over the past fifty years.",
      options: ["rose", "have been rising", "rise", "are rising"],
      correctAnswer: 1,
      explanation: "Present perfect continuous with 'over the past [time period]' shows an ongoing trend that started in the past and continues to the present.",
      difficulty: "B1",
      category: "tenses - present perfect continuous (trends)"
    },
    {
      id: "GE-008",
      question: "He ______ his driving test three times before he finally passed last month.",
      options: ["took", "had taken", "has taken", "takes"],
      correctAnswer: 1,
      explanation: "Past perfect indicates the taking happened before another past event (passing). The sequence of multiple failed attempts before success requires past perfect.",
      difficulty: "B1",
      category: "tenses - past perfect (sequence)"
    },

    // ============================================================
    // Conditionals (Questions 9-13)
    // ============================================================

    {
      id: "GE-009",
      question: "If I ______ rich, I would travel around the world.",
      options: ["am", "were", "will be", "would be"],
      correctAnswer: 1,
      explanation: "Second conditional (unreal/hypothetical present): If + past simple, would + base verb. 'Were' is used for all subjects in formal second conditional.",
      difficulty: "A2",
      category: "conditionals - second conditional"
    },
    {
      id: "GE-010",
      question: "If you ______ harder, you would have passed the exam.",
      options: ["study", "studied", "had studied", "have studied"],
      correctAnswer: 2,
      explanation: "Third conditional (unreal past): If + past perfect, would have + past participle. The studying did NOT happen, and the result was failure.",
      difficulty: "B1",
      category: "conditionals - third conditional"
    },
    {
      id: "GE-011",
      question: "______ it rains tomorrow, the match will be postponed.",
      options: ["If", "Unless", "Whether", "In case"],
      correctAnswer: 0,
      explanation: "First conditional uses 'if' for real/possible conditions. 'Unless' = if not (also works here but changes meaning slightly). 'Whether' and 'in case' do not fit grammatically.",
      difficulty: "A2",
      category: "conditionals - first conditional"
    },
    {
      id: "GE-012",
      question: "Should you need any assistance, ______ hesitate to contact our support team.",
      options: ["do not", "you should not", "please do not", "never"],
      correctAnswer: 0,
      explanation: "Inverted first conditional ('Should + subject + verb' instead of 'If + subject + should + verb'). Formal structure commonly used in written English.",
      difficulty: "B2",
      category: "conditionals - inverted conditional"
    },
    {
      id: "GE-013",
      question: "I ______ you the money if I had any, but I am completely broke right now.",
      options: ["will lend", "would lend", "would have lent", "lent"],
      correctAnswer: 1,
      explanation: "Mixed conditional: unreal present condition (if I had any - contrary to present fact) with hypothetical result (I would lend).",
      difficulty: "B2",
      category: "conditionals - mixed conditional"
    },

    // ============================================================
    // Modal Verbs (Questions 14-18)
    // ============================================================

    {
      id: "GE-014",
      question: "You ______ smoke in this building. It is strictly prohibited.",
      options: ["mustn't", "don't have to", "needn't", "might not"],
      correctAnswer: 0,
      explanation: "'Mustn't' expresses prohibition (strongest negative obligation). 'Don't have to' = no obligation (optional). 'Needn't' = unnecessary. 'Might not' = possibility of not happening.",
      difficulty: "A2",
      category: "modals - prohibition"
    },
    {
      id: "GE-015",
      question: "She ______ be at home. Her car is still in the driveway.",
      options: ["must", "can't", "might", "could"],
      correctAnswer: 0,
      explanation: "'Must' for logical deduction/certainty about present situation based on evidence. The car being there strongly suggests she is home.",
      difficulty: "B1",
      category: "modals - deduction (certainty)"
    },
    {
      id: "GE-016",
      question: "You ______ brought an umbrella. The weather forecast said it would rain.",
      options: ["should have", "should", "ought", "must have"],
      correctAnswer: 0,
      explanation: "'Should have + past participle' expresses criticism or regret about something that was NOT done but should have been done.",
      difficulty: "B1",
      category: "modals - regret/criticism (past)"
    },
    {
      id: "GE-017",
      question: "Employees ______ wear safety equipment at all times while on the factory floor.",
      options: ["are required to", "require to", "required to", "requiring to"],
      correctAnswer: 0,
      explanation: "'Be required to' is the passive form of modal 'must/have to,' expressing strong obligation. Passive voice needed because employees receive the requirement.",
      difficulty: "B1",
      category: "modals - passive modals of obligation"
    },
    {
      id: "GE-018",
      question: "Given the ambiguity of the contract language, either interpretation ______ defensible.",
      options: ["could be", "must be", "should be", "would be"],
      correctAnswer: 0,
      explanation: "'Could be' expresses possibility without certainty. Ambiguity means multiple interpretations are possible, making 'could' appropriate.",
      difficulty: "B2",
      category: "modals - possibility (formal)"
    },

    // ============================================================
    // Passive Voice (Questions 19-22)
    // ============================================================

    {
      id: "GE-019",
      question: "Change to passive voice: 'They built this bridge in 1995.'",
      options: ["This bridge was built in 1995.", "This bridge is built in 1995.", "This bridge has been built in 1995.", "This bridge had been built in 1995."],
      correctAnswer: 0,
      explanation: "Simple past passive: subject (receiver) + was/were + past participle + (by agent) + time expression. 'Built' is the past participle of 'build.'",
      difficulty: "A2",
      category: "passive voice - simple past"
    },
    {
      id: "GE-020",
      question: "The decision ______ by the board of directors next Monday.",
      options: ["will be made", "is made", "was made", "has been made"],
      correctAnswer: 0,
      explanation: "Future simple passive: will + be + past participle. 'Next Monday' indicates future time. 'Make' -> 'made' as past participle.",
      difficulty: "B1",
      category: "passive voice - future simple"
    },
    {
      id: "GE-021",
      question: "The manuscript ______ extensively revised three times before it was accepted for publication.",
      options: ["had been", "has been", "was", "is"],
      correctAnswer: 0,
      explanation: "Past perfect passive: had + been + past participle. The revision happened BEFORE acceptance (another past action), requiring past perfect.",
      difficulty: "B2",
      category: "passive voice - past perfect"
    },
    {
      id: "GE-022",
      question: "It is generally believed that the artifact ______ during the Ming Dynasty, though some scholars propose an earlier date.",
      options: ["was created", "created", "has been created", "is creating"],
      correctAnswer: 0,
      explanation: "Passive voice with general belief construction ('It is believed that...'). Simple past passive because the creation is a completed historical fact.",
      difficulty: "B1",
      category: "passive voice - with reporting verbs"
    },

    // ============================================================
    // Reported Speech (Questions 23-26)
    // ============================================================

    {
      id: "GE-023",
      question: "Direct: 'I am tired,' she said. Reported: She said that she ______ tired.",
      options: ["was", "is", "had been", "has been"],
      correctAnswer: 0,
      explanation: "When reporting speech, present tense usually backshifts to past tense. 'I am' becomes 'she was' in reported speech.",
      difficulty: "A2",
      category: "reported speech - tense backshift"
    },
    {
      id: "GE-024",
      question: "Direct: 'Have you finished your homework?' the teacher asked. Reported: The teacher asked me if I ______ my homework.",
      options: ["had finished", "finished", "have finished", "finish"],
      correctAnswer: 0,
      explanation: "Yes/no questions in reported speech use 'if/whether' + statement word order. Present perfect 'have finished' backshifts to past perfect 'had finished.'",
      difficulty: "B1",
      category: "reported speech - questions"
    },
    {
      id: "GE-025",
      question: "Direct: 'Don't forget to lock the door,' Mom reminded me. Reported: Mom reminded me ______ to lock the door.",
      options: ["not to forget", "to not forget", "don't forget", "that I shouldn't forget"],
      correctAnswer: 0,
      explanation: "Imperative/negative commands in reported speech become 'to/not to + verb' (infinitive form). 'Don't' becomes 'not to.'",
      difficulty: "B1",
      category: "reported speech - imperatives"
    },
    {
      id: "GE-026",
      question: "Direct: 'Why didn't you call me?' he demanded. Reported: He demanded to know why I ______ him.",
      options: ["hadn't called", "didn't call", "haven't called", "wouldn't call"],
      correctAnswer: 0,
      explanation: "Wh- questions in reported speech keep the wh-word but change to statement order. Past simple 'didn't call' backshifts to past perfect 'hadn't called.'",
      difficulty: "B2",
      category: "reported speech - wh-questions"
    },

    // ============================================================
    // Subject-Verb Agreement & Sentence Structure (Questions 27-32)
    // ============================================================

    {
      id: "GE-027",
      question: "Neither the manager nor the employees ______ satisfied with the new policy.",
      options: ["are", "is", "am", "be"],
      correctAnswer: 0,
      explanation: "With 'neither...nor,' the verb agrees with the nearest subject. 'Employees' is plural, so use 'are.'",
      difficulty: "B1",
      category: "agreement - neither/nor"
    },
    {
      id: "GE-028",
      question: "Each of the candidates ______ an opportunity to present their vision.",
      options: ["has", "have", "is having", "are having"],
      correctAnswer: 0,
      explanation: "'Each' (like 'every,' 'either,' 'neither,' 'anyone') takes a singular verb even though it refers to individual members of a group.",
      difficulty: "B1",
      category: "agreement - indefinite pronouns"
    },
    {
      id: "GE-029",
      question: "The committee, after lengthy deliberation, ______ unable to reach a unanimous decision.",
      options: ["was", "were", "has been", "have been"],
      correctAnswer: 0,
      explanation: "Collective nouns like 'committee' can be singular or plural. When acting as a single unit (reaching ONE decision), singular verb is used.",
      difficulty: "B1",
      category: "agreement - collective nouns"
    },
    {
      id: "GE-030",
      question: "Not only ______ the project on schedule, but they also exceeded quality benchmarks.",
      options: ["did they complete", "they completed", "they did complete", "completed they"],
      correctAnswer: 0,
      explanation: "'Not only' at the beginning triggers inversion: auxiliary verb + subject + main verb. This is a formal/emphatic structure.",
      difficulty: "B2",
      category: "sentence structure - inversion"
    },
    {
      id: "GE-031",
      question: "Rarely ______ such a clear consensus among experts on a controversial scientific issue.",
      options: ["does one see", "one sees", "one is seeing", "sees one"],
      correctAnswer: 0,
      explanation: "Negative adverbs at the start of a clause trigger inversion: auxiliary + subject + main verb. 'Rarely' is negative in meaning.",
      difficulty: "B2",
      category: "sentence structure - negative inversion"
    },
    {
      id: "GE-032",
      question: "_________ were the consequences of the policy change more severe than anticipated.",
      options: ["Little did anyone anticipate", "Anyone anticipated little", "Few people did anticipate", "Did few people anticipate"],
      correctAnswer: 0,
      explanation: "'Little did...' is an emphatic inverted structure meaning 'almost nobody expected.' Emphasizes the surprise at the severity.",
      difficulty: "C1",
      category: "sentence structure - emphatic inversion"
    },

    // ============================================================
    // Relative Clauses & Advanced Grammar (Questions 33-40)
    // ============================================================

    {
      id: "GE-033",
      question: "The museum, ______ was designed by Frank Gehry, attracts millions of visitors annually.",
      options: ["which", "that", "who", "whom"],
      correctAnswer: 0,
      explanation: "Non-restrictive (non-defining) relative clause set off by commas uses 'which' (not 'that') for things/places. Commas indicate extra information.",
      difficulty: "B1",
      category: "relative clauses - non-defining"
    },
    {
      id: "GE-034",
      question: "This is the exact spot ______ the accident occurred.",
      options: ["where", "which", "that", "what"],
      correctAnswer: 0,
      explanation: "'Where' (= in/at which) is used for places/locations in relative clauses, especially when referring to positions or spots.",
      difficulty: "B1",
      category: "relative clauses - place"
    },
    {
      id: "GE-035",
      question: "It is essential that every participant ______ the guidelines before proceeding.",
      options: ["read", "reads", "reading", "reads"],
      correctAnswer: 0,
      explanation: "Subjunctive mood after 'essential,' 'important,' 'necessary,' etc.: base form of verb regardless of subject number.",
      difficulty: "B2",
      category: "advanced grammar - subjunctive"
    },
    {
      id: "GE-036",
      question: "The proposal suggests that the company ______ its investment in renewable energy technologies.",
      options: ["increase", "increases", "increased", "will increase"],
      correctAnswer: 0,
      explanation: "Subjunctive after 'suggest' (when it means proposing/recommending): base verb form regardless of subject.",
      difficulty: "B2",
      category: "advanced grammar - subjunctive after suggest"
    },
    {
      id: "GE-037",
      question: "Had the authorities acted sooner, the disaster ______.",
      options: ["might have been averted", "might be averted", "was averted", "could avert"],
      correctAnswer: 0,
      explanation: "Inverted third conditional: Had + subject + past participle (instead of If + subject + had + pp), would/might + have + pp.",
      difficulty: "B2",
      category: "advanced grammar - inverted conditional"
    },
    {
      id: "GE-038",
      question: "No sooner ______ the results than the media began speculating wildly.",
      options: ["had the team announced", "the team had announced", "did the team announce", "announced the team"],
      correctAnswer: 0,
      explanation: "'No sooner...than' requires inversion: had + subject + past participle. Similar to 'hardly/scarcely...when.'",
      difficulty: "B2",
      category: "advanced grammar - no sooner inversion"
    },
    {
      id: "GE-039",
      question: "The author argues that language and thought are ______ related; neither can be fully understood in isolation from the other.",
      options: ["inextricably", "extricably", "separately", "distinctly"],
      correctAnswer: 0,
      explanation: "'Inextricably' means unable to be separated/untangled. The context (neither understood in isolation) demands this meaning.",
      difficulty: "C1",
      category: "grammar/vocabulary - adverbs"
    },
    {
      id: "GE-040",
      question: "_________ the complexity of the issue, the committee reached a surprisingly swift resolution.",
      options: ["Given", "Despite", "Although", "Whereas"],
      correctAnswer: 0,
      explanation: "'Given' (preposition/participle) = considering/taking into account. Introduces a factor acknowledged before stating the main point. More concise than 'despite the fact that.'",
      difficulty: "C1",
      category: "advanced grammar - participial prepositions"
    }
  ]
};
