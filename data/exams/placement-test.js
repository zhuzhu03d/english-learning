var placementTest = {
  title: "English Proficiency Placement Test",
  description: "A comprehensive placement test covering grammar, vocabulary, reading, and practical English across A1-C2 levels. This test contains 50 questions of varying difficulty to accurately assess your current English level.",
  totalQuestions: 50,
  timeLimit: 60, // minutes
  passingScore: { A1: "0-10", A2: "11-20", B1: "21-30", B2: "31-40", C1: "41-47", C2: "48-50" },
  questions: [
    // ============================================================
    // A1 Level Questions (Questions 1-10)
    // ============================================================

    {
      id: "PT-001",
      question: "______ is your name?",
      options: ["What", "Which", "How", "Who"],
      correctAnswer: 0,
      explanation: "'What' is used to ask for names or things. 'Which' is used when choosing from options. 'How' asks about manner/degree. 'Who' asks about people.",
      difficulty: "A1",
      category: "grammar - question words"
    },
    {
      id: "PT-002",
      question: "I ______ to school every day.",
      options: ["go", "goes", "going", "went"],
      correctAnswer: 0,
      explanation: "With 'I' (first person singular), use the base form of the verb in present simple tense. 'Goes' is for third person singular (he/she/it).",
      difficulty: "A1",
      category: "grammar - present simple"
    },
    {
      id: "PT-003",
      question: "There ______ three books on the table.",
      options: ["is", "am", "are", "be"],
      correctAnswer: 2,
      explanation: "'There is/are' agrees with the noun that follows. Since 'books' is plural, we use 'are.'",
      difficulty: "A1",
      category: "grammar - there is/are"
    },
    {
      id: "PT-004",
      question: "She ______ breakfast at seven o'clock.",
      options: ["eat", "eats", "eating", "ate"],
      correctAnswer: 1,
      explanation: "With third person singular (she) in present simple, add '-s' or '-es' to the verb.",
      difficulty: "A1",
      category: "grammar - present simple (3rd person)"
    },
    {
      id: "PT-005",
      question: "Choose the correct opposite of 'big':",
      options: ["large", "small", "tall", "short"],
      correctAnswer: 1,
      explanation: "'Small' is the opposite of 'big.' 'Large' is a synonym. 'Tall' and 'short' describe height, not general size.",
      difficulty: "A1",
      category: "vocabulary - antonyms"
    },
    {
      id: "PT-006",
      question: "My mother ______ in a hospital. She is a nurse.",
      options: ["work", "works", "working", "worked"],
      correctAnswer: 1,
      explanation: "Third person singular requires '-s' in present simple. The context indicates a habitual/repeated action.",
      difficulty: "A1",
      category: "grammar - present simple"
    },
    {
      id: "PT-007",
      question: "______ you like coffee?",
      options: ["Do", "Does", "Are", "Is"],
      correctAnswer: 0,
      explanation: "Use 'Do' for questions with I/you/we/they. 'Does' is for he/she/it. 'Are/Is' are for 'to be' verbs.",
      difficulty: "A1",
      category: "grammar - yes/no questions"
    },
    {
      id: "PT-008",
      question: "They ______ football every Sunday.",
      options: ["plays", "play", "playing", "played"],
      correctAnswer: 1,
      explanation: "With plural subject 'they,' use the base form of the verb in present simple tense.",
      difficulty: "A1",
      category: "grammar - present simple (plural)"
    },
    {
      id: "PT-009",
      question: "The cat is ______ the box.",
      options: ["in", "on", "under", "at"],
      correctAnswer: 0,
      explanation: "When something is inside a container, we use 'in.' 'On' means on top of a surface. 'Under' means below. 'At' indicates location at a point.",
      difficulty: "A1",
      category: "grammar - prepositions of place"
    },
    {
      id: "PT-010",
      question: "I have ______ apples. One is red and two are green.",
      options: ["three", "two", "one", "four"],
      correctAnswer: 0,
      explanation: "One red + two green = three apples total. Basic math comprehension with number vocabulary.",
      difficulty: "A1",
      category: "vocabulary - numbers"
    },

    // ============================================================
    // A2 Level Questions (Questions 11-20)
    // ============================================================

    {
      id: "PT-011",
      question: "She ______ to Paris twice in her life.",
      options: ["has been", "have been", "was", "is"],
      correctAnswer: 0,
      explanation: "Present perfect ('has/have + past participle') connects past actions to the present. With 'she,' use 'has been.'",
      difficulty: "A2",
      category: "grammar - present perfect"
    },
    {
      id: "PT-012",
      question: "If it ______ tomorrow, we will cancel the picnic.",
      options: ["rains", "will rain", "rain", "rained"],
      correctAnswer: 0,
      explanation: "In first conditional sentences (real possibility), use present simple in the if-clause and will + verb in the main clause.",
      difficulty: "A2",
      category: "grammar - conditionals (first)"
    },
    {
      id: "PT-013",
      question: "He is the ______ student in our class. He always gets full marks.",
      options: ["intelligent", "more intelligent", "most intelligent", "intelligenter"],
      correctAnswer: 2,
      explanation: "When comparing three or more items (or using superlative meaning 'the most'), use 'the + adjective + -est' for short adjectives.",
      difficulty: "A2",
      category: "grammar - superlatives"
    },
    {
      id: "PT-014",
      question: "Choose the word that means 'very hungry':",
      options: ["thirsty", "starving", "tired", "angry"],
      correctAnswer: 1,
      explanation: "'Starving' literally means dying of hunger but is commonly used informally to mean very hungry. 'Thirsty' = needing water. 'Tired' = needing rest. 'Angry' = feeling mad.",
      difficulty: "A2",
      category: "vocabulary - synonyms"
    },
    {
      id: "PT-015",
      question: "By this time next year, I ______ my degree.",
      options: ["will finish", "will have finished", "finish", "am finishing"],
      correctAnswer: 1,
      explanation: "Future perfect ('will have + past participle') describes an action that will be completed before a specific future time.",
      difficulty: "A2",
      category: "grammar - future perfect"
    },
    {
      id: "PT-016",
      question: "The book ______ I borrowed from the library was fascinating.",
      options: ["which", "who", "whom", "whose"],
      correctAnswer: 0,
      explanation: "'Which' is used for things/animals in relative clauses. 'Who' is for people. 'Whom' is the object form of who. 'Whose' shows possession.",
      difficulty: "A2",
      category: "grammar - relative pronouns"
    },
    {
      id: "PT-017",
      question: "You ______ wear a seatbelt when driving. It is the law.",
      options: ["must", "can't", "might not", "needn't"],
      correctAnswer: 0,
      explanation: "'Must' expresses obligation/necessity. 'Can't' = prohibition. 'Might not' = possibility of not happening. 'Needn't' = no obligation.",
      difficulty: "A2",
      category: "grammar - modal verbs"
    },
    {
      id: "PT-018",
      question: "She suggested that he ______ a doctor.",
      options: ["see", "sees", "saw", "seeing"],
      correctAnswer: 0,
      explanation: "After verbs like suggest, recommend, insist, demand, etc., use the subjunctive form (base verb) regardless of the subject.",
      difficulty: "A2",
      category: "grammar - subjunctive mood"
    },
    {
      id: "PT-019",
      question: "Neither my friends nor my brother ______ coming to the party.",
      options: ["is", "are", "am", "be"],
      correctAnswer: 0,
      explanation: "With 'neither...nor,' the verb agrees with the nearest subject. 'Brother' is singular, so use 'is.'",
      difficulty: "A2",
      category: "grammar - subject-verb agreement"
    },
    {
      id: "PT-020",
      question: "The company has decided to ______ ten percent of its workforce.",
      options: ["lay off", "lay out", "lay down", "lay up"],
      correctAnswer: 0,
      explanation: "'Lay off' means to dismiss employees. 'Lay out' = arrange/display. 'Lay down' = establish rules. 'Lay up' = save/store (sports).",
      difficulty: "A2",
      category: "vocabulary - phrasal verbs"
    },

    // ============================================================
    // B1 Level Questions (Questions 21-30)
    // ============================================================

    {
      id: "PT-021",
      question: "Had I known about the traffic, I ______ earlier.",
      options: ["would have left", "would leave", "will leave", "had left"],
      correctAnswer: 0,
      explanation: "Third conditional expresses imaginary situations in the past: If + past perfect, would have + past participle. 'Had I known' = inverted 'If I had known.'",
      difficulty: "B1",
      category: "grammar - conditionals (third)"
    },
    {
      id: "PT-022",
      question: "Not only ______ fluent in five languages, but she also plays three musical instruments.",
      options: ["is she", "she is", "does she", "she does"],
      correctAnswer: 0,
      explanation: "'Not only' at the beginning of a sentence triggers inversion (auxiliary verb before subject).",
      difficulty: "B1",
      category: "grammar - inversion"
    },
    {
      id: "PT-023",
      question: "The scientist's theory, ______ challenged conventional wisdom, eventually gained widespread acceptance.",
      options: ["which initially", "that initially", "who initially", "what initially"],
      correctAnswer: 0,
      explanation: "Non-restrictive relative clause referring back to 'theory' (a thing) uses 'which' with a comma.",
      difficulty: "B1",
      category: "grammar - non-defining relative clauses"
    },
    {
      id: "PT-024",
      question: "Choose the word closest in meaning to 'ubiquitous':",
      options: ["rare", "found everywhere", "ancient", "complicated"],
      correctAnswer: 1,
      explanation: "'Ubiquitous' means appearing everywhere / being very common. Smartphones have become ubiquitous in modern life.",
      difficulty: "B1",
      category: "vocabulary - advanced adjectives"
    },
    {
      id: "PT-025",
      question: "The government implemented new measures ______ the spread of misinformation online.",
      options: ["to curb", "curbing", "curb", "curbed"],
      correctAnswer: 0,
      explanation: "Infinitive of purpose ('to + verb') shows why an action was taken. 'To curb' = to restrain/control/reduce.",
      difficulty: "B1",
      category: "grammar - infinitive of purpose"
    },
    {
      id: "PT-026",
      question: "I wish I ______ harder during university. Now I regret not studying more.",
      options: ["had studied", "studied", "have studied", "study"],
      correctAnswer: 0,
      explanation: "'Wish + past perfect' expresses regret about something that did NOT happen in the past.",
      difficulty: "B1",
      category: "grammar - wish clauses"
    },
    {
      id: "PT-027",
      question: "Despite ______ extensive research, the team could not find a solution.",
      options: ["having conducted", "conducting", "conducted", "conduct"],
      correctAnswer: 0,
      explanation: "'Despite' is followed by a noun or gerund (-ing). 'Having conducted' (perfect gerund) shows research was completed before the main clause event.",
      difficulty: "B1",
      category: "grammar - gerunds after prepositions"
    },
    {
      id: "PT-028",
      question: "The CEO's announcement came as a complete ______ to the employees.",
      options: ["surprise", "surprising", "surprised", "surprisingly"],
      correctAnswer: 0,
      explanation: "'Come as a surprise' is a fixed expression requiring a noun after 'as a.' Other forms do not fit grammatically here.",
      difficulty: "B1",
      category: "grammar - word forms"
    },
    {
      id: "PT-029",
      question: "The museum houses artifacts ______ date back over two thousand years.",
      options: ["that", "which", "what", "whom"],
      correctAnswer: 0,
      explanation: "Restrictive relative clause without comma uses 'that' or 'which' for things. Both work, but 'that' is more common in restrictive clauses.",
      difficulty: "B1",
      category: "grammar - defining relative clauses"
    },
    {
      id: "PT-030",
      question: "The economic forecast is far more optimistic than ______ expected.",
      options: ["was", "were", "it was", "they were"],
      correctAnswer: 0,
      explanation: "In comparative structures with 'than,' the verb often refers back to a previously mentioned situation using singular 'was' for abstract concepts like forecasts.",
      difficulty: "B1",
      category: "grammar - comparatives"
    },

    // ============================================================
    // B2 Level Questions (Questions 31-40)
    // ============================================================

    {
      id: "PT-031",
      question: "Were it not for the generous donation, the community center ______ its doors permanently.",
      options: ["would have closed", "would close", "will close", "had closed"],
      correctAnswer: 0,
      explanation: "Inverted second conditional (Were it not for = If it were not for) describing a hypothetical past outcome. 'Would have closed' matches the counterfactual past scenario.",
      difficulty: "B2",
      category: "grammar - advanced conditionals"
    },
    {
      id: "PT-032",
      question: "The researcher's methodology, while innovative, ______ criticism from several peer reviewers regarding sample size limitations.",
      options: ["drew", "has drawn", "was drawing", "had drawn"],
      correctAnswer: 1,
      explanation: "Present perfect ('has drawn') connects the past criticism to the present relevance. The research's ongoing status makes present perfect appropriate.",
      difficulty: "B2",
      category: "grammar - present perfect vs. past tenses"
    },
    {
      id: "PT-033",
      question: "No sooner ______ the results than the media began speculating about their implications.",
      options: ["had the company released", "the company had released", "did the company release", "released the company"],
      correctAnswer: 0,
      explanation: "'No sooner...than' requires inversion with auxiliary verb + subject + past participle (past perfect).",
      difficulty: "B2",
      category: "grammar - inversion with 'no sooner'"
    },
    {
      id: "PT-034",
      question: "Choose the word meaning 'to make less severe':",
      options: ["exacerbate", "mitigate", "aggravate", "intensify"],
      correctAnswer: 1,
      explanation: "'Mitigate' means to reduce severity/damage. The other three options all mean to make worse/more severe.",
      difficulty: "B2",
      category: "vocabulary - academic/formal"
    },
    {
      id: "PT-035",
      question: "The committee deliberated extensively before arriving at a decision, ______ the complexity of the issues involved.",
      options: ["given", "giving", "gave", "being given"],
      correctAnswer: 0,
      explanation: "'Given' functions as a preposition meaning 'considering/taking into account.' It introduces a reason/cause.",
      difficulty: "B2",
      category: "grammar - participial phrases"
    },
    {
      id: "PT-036",
      question: "It is imperative that all participants ______ the confidentiality agreement prior to the study's commencement.",
      options: ["sign", "signs", "signed", "signing"],
      correctAnswer: 0,
      explanation: "After 'imperative,' 'essential,' 'important,' 'necessary,' etc., the subjunctive mood (base verb) is required regardless of subject.",
      difficulty: "B2",
      category: "grammar - subjunctive after adjectives"
    },
    {
      id: "PT-037",
      question: "The architect designed the building such that natural light ______ every office throughout the day.",
      options: ["illuminates", "illuminated", "would illuminate", "illuminate"],
      correctAnswer: 0,
      explanation: "'Such that' introduces a result clause. Present simple describes the ongoing effect of the design choice.",
      difficulty: "B2",
      category: "grammar - result clauses"
    },
    {
      id: "PT-038",
      question: "The negotiations broke down, ______ neither party willing to compromise on the key issue of territorial rights.",
      options: ["with", "for", "in", "of"],
      correctAnswer: 0,
      explanation: "'With + noun + participle/adjective' is an absolute phrase structure providing additional context/reason.",
      difficulty: "B2",
      category: "grammar - absolute phrases"
    },
    {
      id: "PT-039",
      question: "The hypothesis, though initially met with skepticism, ______ considerable empirical support over subsequent decades.",
      options: ["has accumulated", "accumulated", "was accumulating", "accumulates"],
      correctAnswer: 0,
      explanation: "Present perfect emphasizes the accumulation process continuing to now from the initial skepticism period.",
      difficulty: "B2",
      category: "grammar - tense selection for emphasis"
    },
    {
      id: "PT-040",
      question: "Rarely ______ such a consensus among experts on a matter of significant scientific controversy.",
      options: ["does one see", "one sees", "has one seen", "saw one"],
      correctAnswer: 0,
      explanation: "Negative adverb ('rarely') at the beginning of a sentence triggers inversion: auxiliary + subject + main verb.",
      difficulty: "B2",
      category: "grammar - negative inversion"
    },

    // ============================================================
    // C1 Level Questions (Questions 41-47)
    // ============================================================

    {
      id: "PT-041",
      question: "But for the intervention of the central bank, the currency crisis ______ far more severe consequences for emerging markets globally.",
      options: ["would have entailed", "would entail", "entailed", "had entailed"],
      correctAnswer: 0,
      explanation: "'But for' (= without/if not for) creates a counterfactual condition. Third conditional structure needed: would have + past participle.",
      difficulty: "C1",
      category: "grammar - advanced conditional variations"
    },
    {
      id: "PT-042",
      question: "The philosopher's treatise challenges the prevailing notion that rationality and emotion are ______ constructs; rather, they argue, these faculties are deeply intertwined in human cognition.",
      options: ["mutually exclusive", "mutually inclusive", "distinctly similar", "partially overlapping"],
      correctAnswer: 0,
      explanation: "'Mutually exclusive' means cannot both be true/exist at the same time. The sentence argues AGAINST this separation.",
      difficulty: "C1",
      category: "vocabulary - philosophical/academic"
    },
    {
      id: "PT-043",
      question: "_________ the unprecedented nature of the data breach, the company's response was widely criticized as inadequate and disingenuous.",
      options: ["Notwithstanding", "Regarding", "Owing to", "In light of"],
      correctAnswer: 0,
      explanation: "'Notwithstanding' (= despite/in spite of) contrasts the severity of the breach with the inadequate response. The other options suggest causation, which contradicts the critical tone.",
      difficulty: "C1",
      category: "vocabulary - formal connectors"
    },
    {
      id: "PT-044",
      question: "The anthropologist's ethnography reveals how cultural practices that appear irrational to outsiders often serve crucial social cohesion functions within the community _______.",
      options: ["in question", "at issue", "under discussion", "in dispute"],
      correctAnswer: 0,
      explanation: "'In question' is a formal phrase meaning 'being discussed/referred to.' It elegantly refers back to the community mentioned earlier.",
      difficulty: "C1",
      category: "vocabulary - idiomatic expressions"
    },
    {
      id: "PT-045",
      question: "Had the regulatory framework been more robust, the financial institution's collapse, ______ inevitable in hindsight, might have been preventable.",
      options: ["while", "although", "whereas", "despite"],
      correctAnswer: 0,
      explanation: "'While' introduces a concessive contrast within a single sentence. The collapse was inevitable AND might have been preventable - a nuanced relationship best expressed by 'while.'",
      difficulty: "C1",
      category: "grammar - concessive conjunctions"
    },
    {
      id: "PT-046",
      question: "The novelist's prose style is characterized by ______ syntax and densely layered imagery that rewards careful rereading.",
      options: ["labyrinthine", "linear", "simplistic", "transparent"],
      correctAnswer: 0,
      explanation: "'Labyrinthine' means complex/intricate like a maze, matching 'densely layered imagery' and 'rewards careful rereading.' Linear/simplistic/transparent contradict the description.",
      difficulty: "C1",
      category: "vocabulary - literary analysis"
    },
    {
      id: "PT-047",
      question: "The epidemiological model suggests that without immediate intervention, the infection rate ______ exponentially within the next six weeks, overwhelming healthcare infrastructure beyond recovery.",
      options: ["could compound", "compounds", "will compound", "would have compounded"],
      correctAnswer: 0,
      explanation: "'Could + verb' expresses theoretical possibility under specified conditions (without intervention). It conveys potential rather than certainty.",
      difficulty: "C1",
      category: "grammar - modals expressing possibility"
    },

    // ============================================================
    // C2 Level Questions (Questions 48-50)
    // ============================================================

    {
      id: "PT-048",
      question: "The critic's review, replete with ______ references to obscure cinematic traditions, alienated general audiences while earning grudging respect from film scholars.",
      options: ["esoteric", "accessible", "ubiquitous", "pedestrian"],
      correctAnswer: 0,
      explanation: "'Esoteric' means understood by only a small group with specialized knowledge. This matches 'obscure cinematic traditions' and explains why it 'alienated general audiences.'",
      difficulty: "C2",
      category: "vocabulary - sophisticated adjectives"
    },
    {
      id: "PT-049",
      question: "_________ the ostensibly democratic nature of the organization's governance structure, decision-making power remains concentrated among a handful of founding members whose authority goes effectively unchallenged.",
      options: ["For all", "In spite of", "Notwithstanding", "Albeit"],
      correctAnswer: 0,
      explanation: "'For all' (+ noun phrase) = despite having/even though it has. It introduces a contrast between appearance (democratic) and reality (concentrated power). More formal than 'in spite of.'",
      difficulty: "C2",
      category: "grammar - advanced concessive structures"
    },
    {
      id: "PT-050",
      question: "The philosopher's magnum opus represents a paradigmatic shift in metaphysical inquiry, ______ long-held assumptions about the mind-body problem and proposing instead a framework predicated on embodied cognition and enactive perception.",
      options: ["subverting", "subverted", "having subverted", "to subvert"],
      correctAnswer: 0,
      explanation: "Participial phrase in parallel with 'proposing' (both describing what the opus does). Present participle shows simultaneous/ongoing action of the work itself.",
      difficulty: "C2",
      category: "grammar - advanced parallel structure"
    }
  ]
};
