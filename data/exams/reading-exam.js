var readingExam = {
  title: "Reading Comprehension Examination",
  description: "A reading comprehension test with multiple passages covering topics in science, culture, technology, and society. Each passage is followed by questions testing main idea, detail, inference, vocabulary in context, and author's purpose.",
  totalQuestions: 30,
  timeLimit: 50,
  passages: [
    // ============================================================
    // Passage 1: Technology & Society (Questions 1-8)
    // ============================================================
    {
      id: "RP-001",
      title: "The Digital Divide: More Than Just Access",
      level: "B1",
      category: "technology/society",
      text: `When people discuss the digital divide, they typically focus on whether individuals have access to the internet and digital devices. While this first-level divide remains significant - with approximately 2.9 billion people still lacking internet access globally according to recent UN data - researchers are increasingly concerned about a more insidious second-level divide: the gap in digital literacy and usage skills.

Digital literacy encompasses far more than knowing how to operate a smartphone or send an email. It includes the ability to critically evaluate online information, protect one's privacy and security, create digital content, and leverage technology for professional advancement. Studies consistently show that even when access is equalized, individuals from lower socioeconomic backgrounds tend to use technology primarily for entertainment and passive consumption, while their higher-income counterparts utilize it for education, career development, and civic engagement.

This skills divide has profound implications for social mobility. As more essential services - from job applications to healthcare appointments to government benefits - migrate exclusively to digital platforms, those lacking advanced digital skills face compounding disadvantages. A person who cannot navigate complex online forms or distinguish credible information from misinformation may find themselves excluded from opportunities that their digitally fluent peers take for granted.

Educational institutions have begun responding by integrating comprehensive digital citizenship curricula that go beyond basic computer skills. These programs teach students how to verify sources, recognize manipulation tactics, understand algorithmic bias, and use technology as a tool for empowerment rather than mere distraction. However, such programs remain unevenly distributed, often reaching those who need them least.

The solution requires a multi-pronged approach: continued infrastructure investment in underserved communities, public education campaigns about digital safety and productivity, policy interventions ensuring that essential services maintain non-digital alternatives, and corporate responsibility initiatives that consider digital accessibility in product design. The goal should not merely be universal connectivity but universal digital capability - ensuring that every individual can participate fully in our increasingly digitized society as an empowered citizen rather than a passive consumer.`,
      questions: [
        {
          id: "RQ-001",
          question: "What is the main purpose of this passage?",
          options: [
            "To argue that internet access should be free for everyone",
            "To explain the concept of the second-level digital divide and its consequences",
            "To compare digital literacy levels between different countries",
            "To describe the history of internet development worldwide"
          ],
          correctAnswer: 1,
          explanation: "The passage introduces the second-level digital divide (skills/usage gap), explains what it means, discusses its implications, and proposes solutions. This matches option B.",
          difficulty: "B1",
          type: "main idea"
        },
        {
          id: "RQ-002",
          question: "According to the passage, approximately how many people lack internet access?",
          options: ["1.9 billion", "2.9 billion", "3.9 billion", "4.9 billion"],
          correctAnswer: 1,
          explanation: "The passage states 'approximately 2.9 billion people still lacking internet access globally.'",
          difficulty: "A2",
          type: "detail"
        },
        {
          id: "RQ-003",
          question: "The word 'insidious' (paragraph 2) most closely means:",
          options: ["harmful in a subtle/gradual way", "obvious and immediate", "beneficial and helpful", "technological and modern"],
          correctAnswer: 0,
          explanation: "'Insidious' describes something harmful that develops gradually and may not be immediately apparent - fitting the description of a hidden problem that grows worse over time.",
          difficulty: "B2",
          type: "vocabulary in context"
        },
        {
          id: "RQ-004",
          question: "What difference does the passage identify between lower-income and higher-income digital users?",
          options: [
            "Lower-income users prefer mobile devices over computers",
            "Higher-income users focus more on entertainment than work",
            "Lower-income users tend toward passive consumption; higher-income users toward productive uses",
            "Higher-income users spend less time online overall"
          ],
          correctAnswer: 2,
          explanation: "Paragraph 2 states that lower socioeconomic groups use tech 'primarily for entertainment and passive consumption' while higher-income groups use it 'for education, career development, and civic engagement.'",
          difficulty: "B1",
          type: "detail/comparison"
        },
        {
          id: "RQ-005",
          question: "It can be inferred from the passage that the author believes:",
          options: [
            "Internet access is no longer a serious global issue",
            "Having internet access automatically solves inequality problems",
            "Digital skills are becoming as important as having internet access",
            "All schools already teach comprehensive digital literacy programs"
          ],
          correctAnswer: 2,
          explanation: "The entire passage argues that skills matter as much as (or more than) access. The conclusion explicitly calls for 'universal digital capability,' not just connectivity.",
          difficulty: "B1",
          type: "inference"
        },
        {
          id: "RQ-006",
          question: "Which of the following is NOT mentioned as part of digital literacy?",
          options: [
            "Protecting privacy and security online",
            "Creating original digital content",
            "Learning to program computer software",
            "Critically evaluating online information"
          ],
          correctAnswer: 2,
          explanation: "Paragraph 2 lists: evaluating information, protecting privacy/security, creating content, and leveraging tech professionally. Programming/coding is not mentioned.",
          difficulty: "B1",
          type: "detail (negative)"
        },
        {
          id: "RQ-007",
          question: "The phrase 'compounding disadvantages' (paragraph 3) suggests that:",
          options: [
            "Digital problems become easier to solve over time",
            "Difficulties build upon each other, making the situation progressively worse",
            "Technology always makes life more complicated for poor people",
            "Economic problems are unrelated to digital skills"
          ],
          correctAnswer: 1,
          explanation: "'Compound' = to make worse by adding to something. 'Compounding disadvantages' means each disadvantage adds to others, creating a cycle of increasing difficulty.",
          difficulty: "B2",
          type: "vocabulary/inference"
        },
        {
          id: "RQ-008",
          question: "According to the final paragraph, which approach does the author NOT recommend?",
          options: [
            "Building better internet infrastructure in underserved areas",
            "Requiring all citizens to purchase expensive devices",
            "Keeping non-digital alternatives for essential services",
            "Teaching digital safety through public education campaigns"
          ],
          correctAnswer: 1,
          explanation: "The passage recommends: infrastructure investment, public education, non-digital alternatives, and corporate accessibility design. It does NOT suggest requiring expensive purchases - which would contradict the equity goals.",
          difficulty: "B1",
          type: "inference/detail (negative)"
        }
      ]
    },

    // ============================================================
    // Passage 2: Environmental Science (Questions 9-16)
    // ============================================================
    {
      id: "RP-002",
      title: "Rewilding: Nature's Remarkable Capacity for Recovery",
      level: "B2",
      category: "environment/science",
      text: `In 1995, the Dutch government made an extraordinary decision: they reintroduced wolves to the Oostvaardersplassen nature reserve, a 6,000-hectare area of reclaimed land near Amsterdam. Critics predicted disaster - wolves would attack livestock, threaten visitors, and disrupt the carefully managed ecosystem. Twenty-eight years later, the results have defied expectations in ways that are reshaping conservation thinking worldwide.

The wolves did not merely survive; they thrived. More importantly, their presence triggered a cascade of ecological transformations that scientists had not fully anticipated. Deer populations, previously overabundant due to the absence of natural predators, declined to sustainable levels. This reduction in grazing pressure allowed native vegetation - including oak saplings and wildflowers that had been suppressed for decades - to regenerate explosively. The recovering plant communities, in turn, supported increased populations of insects, birds, and small mammals, creating a biodiversity hotspot in one of Europe's most densely populated regions.

Perhaps most remarkably, the landscape itself began to change physically. Without constant grazing pressure keeping vegetation short, the terrain developed structural complexity: taller grasses created hiding cover for wildlife, fallen branches accumulated creating microhabitats for invertebrates, and the very soil structure improved as deep-rooted plants returned. Scientists measured increases in carbon sequestration, water retention, and soil stability - ecosystem services worth millions of euros annually.

The Oostvaardersplassen experiment has become a foundational case study in rewilding ecology, influencing conservation projects from Yellowstone National Park (where wolf reintroduction similarly transformed the ecosystem) to the Scottish Highlands and beyond. It challenges the traditional conservation paradigm of intensive human management, suggesting instead that ecosystems possess remarkable self-regulatory capacity when given space and freedom.

However, rewilding is not without legitimate concerns. Local farmers initially protested vigorously about wolf predation on livestock, though compensation programs and adaptive fencing eventually reduced conflicts to manageable levels. Some ecologists worry that rewilding projects often overlook the role of indigenous and local communities who have managed landscapes for generations using practices that may differ from 'hands-off' approaches. There are also valid questions about scale: can rewilding meaningfully address biodiversity loss driven by global forces like climate change and industrial agriculture?

Despite these caveats, the fundamental insight remains powerful: nature is more resilient and dynamic than we often assume. Given opportunity - sometimes quite minimal intervention - ecosystems can recover functions we thought were permanently lost. This realization does not mean humans should abandon stewardship; rather, it suggests that effective conservation might involve stepping back strategically to let natural processes do some of the heavy lifting.`,
      questions: [
        {
          id: "RQ-009",
          question: "What was the primary initial concern about reintroducing wolves?",
          options: [
            "Wolves would be unable to survive in the Dutch climate",
            "Wolves would attack animals and potentially endanger people",
            "There were not enough deer for wolves to hunt",
            "Wolves would compete with other predators for territory"
          ],
          correctAnswer: 1,
          explanation: "Paragraph 1 mentions critics predicted wolves would 'attack livestock, threaten visitors, and disrupt the...ecosystem.' Option B captures the main fears.",
          difficulty: "B1",
          type: "detail"
        },
        {
          id: "RQ-010",
          question: "The word 'cascade' (paragraph 2) is best defined as:",
          options: [
            "a small waterfall",
            "a series of connected events where each triggers the next",
            "a rapid decline in population numbers",
            "a careful scientific measurement process"
          ],
          correctAnswer: 1,
          explanation: "In ecology, a 'trophic cascade' refers to a chain reaction where changes at one trophic level cause effects at other levels. The context shows wolves -> fewer deer -> more plants -> more insects/birds - a chain of effects.",
          difficulty: "B2",
          type: "vocabulary in context"
        },
        {
          id: "RQ-011",
          question: "Which of the following outcomes of wolf reintroduction is NOT mentioned in the passage?",
          options: [
            "Increased carbon storage in the soil",
            "Greater variety of plant and animal species",
            "Improvement in water quality entering the reserve",
            "Reduction of deer populations to sustainable levels"
          ],
          correctAnswer: 2,
          explanation: "The passage mentions carbon sequestration (A), biodiversity increase (B), and deer reduction (D). Water quality improvement is NOT mentioned - only water retention (different concept).",
          difficulty: "B2",
          type: "detail (negative)"
        },
        {
          id: "RQ-012",
          question: "It can be inferred that the author's attitude toward rewilding is primarily:",
          options: [
            "Skeptical and critical",
            "Cautiously optimistic with acknowledged limitations",
            "Enthusiastic without any reservations",
            "Neutral and purely descriptive"
          ],
          correctAnswer: 1,
          explanation: "The author presents strong positive evidence but also dedicates paragraphs to 'legitimate concerns' and 'caveats.' This balanced perspective indicates cautious optimism.",
          difficulty: "B2",
          type: "inference (author's tone)"
        },
        {
          id: "RQ-013",
          question: "According to the passage, the Oostvaardersplassen project has influenced conservation efforts in:",
          options: [
            "Only European countries",
            "Only national parks and reserves",
            "Multiple locations across different continents",
            "Only areas with similar climate conditions"
          ],
          correctAnswer: 2,
          explanation: "Paragraph 4 mentions influence on 'Yellowstone National Park (USA), the Scottish Highlands, and beyond' - showing international/geographic diversity.",
          difficulty: "B1",
          type: "inference"
        },
        {
          id: "RQ-014",
          question: "The phrase 'hands-off approaches' (paragraph 6) refers to:",
          options: [
            "Methods involving direct physical contact with animals",
            "Conservation strategies with minimal human intervention",
            "Techniques requiring extensive government funding",
            "Approaches that exclude local community participation"
          ],
          correctAnswer: 1,
          explanation: "'Hands-off' is contrasted with 'intensive human management' earlier in the same paragraph. It means letting nature manage itself with minimal interference.",
          difficulty: "B2",
          type: "vocabulary in context"
        },
        {
          id: "RQ-015",
          question: "How did the conflict between wolves and local farmers get resolved?",
          options: [
            "Farmers moved away from the area entirely",
            "The government removed all wolves from the reserve",
            "Compensation programs and fencing reduced conflicts significantly",
            "Farmers learned to coexist with wolves naturally over time"
          ],
          correctAnswer: 2,
          explanation: "Paragraph 6 states: 'compensation programs and adaptive fencing eventually reduced conflicts to manageable levels.'",
          difficulty: "B1",
          type: "detail"
        },
        {
          id: "RQ-016",
          question: "The author concludes that effective conservation might involve:",
          options: [
            "More intensive scientific monitoring of all species",
            "Strategic reduction of human management to allow natural recovery",
            "Complete abandonment of all conservation efforts",
            "Increased funding for traditional habitat restoration"
          ],
          correctAnswer: 1,
          explanation: "The final paragraph suggests 'stepping back strategically to let natural processes do some of the heavy lifting' - i.e., reducing management intensity strategically.",
          difficulty: "B2",
          type: "inference/conclusion"
        }
      ]
    },

    // ============================================================
    // Passage 3: Cultural/Social Topic (Questions 17-23)
    // ============================================================
    {
      id: "RP-003",
      title: "The Changing Face of Work: Remote Revolution or Temporary Anomaly?",
      level: "B2",
      category: "workplace/culture",
      text: `When COVID-19 forced offices to close in early 2020, few predicted that the resulting remote work experiment would fundamentally reshape our understanding of where, when, and how work happens. Three years later, with vaccination rates high and pandemic restrictions largely lifted in most countries, a surprising pattern has emerged: remote work has not receded to pre-pandemic norms as many executives expected. Instead, it has evolved into a permanent feature of the employment landscape, albeit one characterized by significant variation across industries, roles, and geographies.

The data tells a nuanced story. According to Stanford University's Work-from-Home Research Project, as of late 2023, approximately 35% of full-time employees in the United States work from home either full-time or in hybrid arrangements - compared to roughly 6% before the pandemic. However, this aggregate figure masks dramatic sectoral differences: technology companies report remote work rates exceeding 60%, while healthcare, manufacturing, and hospitality sectors remain overwhelmingly location-dependent. Even within knowledge-work industries, there is a growing recognition that not all jobs - nor all workers - adapt equally well to distributed work models.

Proponents of remote work cite compelling evidence of benefits: studies show average productivity gains of 5-15% for knowledge workers (attributed to fewer interruptions, customized work environments, and elimination of commuting stress), improved work-life balance scores, expanded geographic access to talent pools, and reduced carbon emissions from eliminated commutes. Employees, particularly those with caregiving responsibilities or disabilities, frequently report higher job satisfaction and reduced burnout in flexible arrangements.

Yet the counter-narrative carries weight too. Managers express concern about team cohesion deteriorating without physical proximity; junior employees worry about missing informal learning opportunities and mentorship that traditionally occur through osmosis in shared spaces; organizations grapple with complex questions about pay equity between remote and office-based staff doing equivalent work; and urban centers confront economic disruption as downtown office districts struggle with reduced foot traffic affecting restaurants, retail, and transit systems.

Perhaps the most interesting development is the emergence of hybrid models attempting to capture benefits of both worlds. Companies like Google, Microsoft, and Spotify have implemented various forms of structured hybrid schedules - typically two to three office days per week coordinated at the team level - designed to preserve collaborative culture while retaining flexibility. Early research on these models suggests moderate success: employees appreciate the predictability and social connection of scheduled office time while valuing focused deep-work days at home, though implementation challenges around coordination, fairness, and culture maintenance persist.

The long-term implications extend beyond individual workplace policies. If remote work stabilizes at current elevated levels, it could accelerate demographic shifts away from major metropolitan areas, reshape commercial real estate markets, transform transportation infrastructure needs, and force reconsideration of tax jurisdictions based on physical presence. Cities that adapt proactively - investing in livability amenities, mixed-use neighborhoods, and robust digital infrastructure - may thrive in this new era; those clinging to outdated centralized-office models risk economic decline.

One thing seems certain: the conversation about work has changed permanently. The default assumption that productive work requires physical collocation has been irrevocably challenged. Whether this represents liberation from unnecessary constraints or erosion of valuable professional community likely depends less on objective metrics than on individual values, personality types, and the specific cultures of organizations and professions in which we operate.`,
      questions: [
        {
          id: "RQ-017",
          question: "What is the main argument of this passage?",
          options: [
            "Remote work should be mandatory for all companies",
            "Remote work has become a lasting change with both benefits and challenges that vary by context",
            "Office work will completely disappear within the next decade",
            "Productivity is always higher when working from home"
          ],
          correctAnswer: 1,
          explanation: "The passage presents evidence for both sides (benefits AND drawbacks), notes variation across sectors, discusses hybrid models, and concludes that the impact depends on individual/contextual factors.",
          difficulty: "B2",
          type: "main idea"
        },
        {
          id: "RQ-018",
          question: "Before the pandemic, approximately what percentage of US full-time employees worked remotely?",
          options: ["About 6%", "About 15%", "About 25%", "About 35%"],
          correctAnswer: 0,
          explanation: "Paragraph 2 states: 'roughly 6% before the pandemic.' Current rate is ~35% for comparison.",
          difficulty: "A2",
          type: "detail"
        },
        {
          id: "RQ-019",
          question: "The word 'albeit' (paragraph 2) most nearly means:",
          options: ["although", "because", "therefore", "however"],
          correctAnswer: 0,
          explanation: "'Albeit' = although/even though. Used here to introduce a qualification: it IS permanent BUT with variations. Formal/conjunctive adverb.",
          difficulty: "C1",
          type: "vocabulary in context"
        },
        {
          id: "RQ-020",
          question: "Which benefit of remote work is NOT mentioned in the passage?",
          options: [
            "Higher productivity for knowledge workers",
            "Reduced carbon emissions from commuting",
            "Lower costs for office rent and utilities",
            "Improved work-life balance"
          ],
          correctAnswer: 2,
          explanation: "The passage lists: productivity gains (5-15%), work-life balance, talent pool expansion, and reduced emissions. Cost savings for employers is NOT mentioned.",
          difficulty: "B1",
          type: "detail (negative)"
        },
        {
          id: "RQ-021",
          question: "The phrase 'through osmosis' (paragraph 4) suggests that informal learning in offices happens:",
          options: [
            "Through formal training programs",
            "Gradually and unconsciously through environmental exposure",
            "Only during scheduled meetings",
            "Through written documentation and manuals"
          ],
          correctAnswer: 1,
          explanation: "'Osmosis' literally means gradual absorption; figuratively, it means picking up knowledge informally just by being present in an environment.",
          difficulty: "B2",
          type: "vocabulary/inference"
        },
        {
          id: "RQ-022",
          question: "According to the passage, hybrid work models typically involve:",
          options: [
            "Working from home seven days a week",
            "Working in the office two to three days per week on a coordinated schedule",
            "Rotating between different cities each month",
            "Working only during nighttime hours"
          ],
          correctAnswer: 1,
          explanation: "Paragraph 5 describes hybrid models as 'typically two to three office days per week coordinated at the team level.'",
          difficulty: "B1",
          type: "detail"
        },
        {
          id: "RQ-023",
          question: "The author's overall tone toward the future of remote work can best be described as:",
          options: [
            "Strongly optimistic that it will replace all office work",
            "Deeply pessimistic about its social and economic effects",
            "Balanced acknowledgment of transformation with uncertainty about outcomes",
            "Completely neutral without offering any opinion"
          ],
          correctAnswer: 2,
          explanation: "The concluding paragraph acknowledges 'irrevocably changed' assumptions while noting that assessment 'depends less on objective metrics than on individual values' - a nuanced, balanced position.",
          difficulty: "B2",
          type: "inference (author's tone)"
        }
      ]
    }
  ]
};
