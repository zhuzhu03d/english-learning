-- =====================================================================
-- 0026_speaking_schema.sql — Wave2-泳道⑦ speaking（首次上线）
-- 旧栈 server/routes/speaking.js 从未挂载、server/migrations 从无 speaking
-- 表（PROGRESS 在册教训：routes 内联 SQL 是"想象 schema"，直接信会 500）。
-- 本迁移以 server/services/speaking.service.js 的 INSERT/SELECT 模型为准建表
-- （先例：Block 8 listening），并补齐路由契约必需的最小超集列
-- （prompt_id / transcript / status——路由 /evaluate、/history、/history/:id
--  的响应形态需要，旧 service 里缺失）。
--
-- 方言要点（映射表见 migrations/README.md）：
--   AUTO_INCREMENT          → INTEGER PRIMARY KEY AUTOINCREMENT
--   VARCHAR(n)/TEXT/DATETIME→ TEXT（DATETIME 语义为 UTC 'YYYY-MM-DD HH:MM:SS' 字符串）
--   TINYINT/INT             → INTEGER
--   ENUM(...)               → TEXT + CHECK IN（SQLite 无 ENUM）
--   ENGINE/CHARSET          → 删除
--   CURRENT_TIMESTAMP 默认值语义不变（SQLite 同产 UTC 'YYYY-MM-DD HH:MM:SS'）
--
-- 数据源决策（任务前置调查结论）：data/scenarios/*.js（daily/business/travel/
-- academic/social/visa 六类）为孤儿文件——无 module.exports、index.html 未引、
-- 前端 js/modules/speaking/* 零引用（情景对话库在 speaking-scenario.js 内置
-- _initScenarioBank，纯 localStorage 离线运行）。既不 seed 进 D1 也不复用静态
-- 文件；speaking_prompts 的场景矩阵由本迁移直接 seed（12 题 = 6 类 × 2 难度档），
-- 使 /api/speaking 自洽可用，不依赖任何未挂载的数据管道。
-- =====================================================================

CREATE TABLE IF NOT EXISTS speaking_prompts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT DEFAULT NULL,
  prompt_text TEXT NOT NULL,
  example_response TEXT DEFAULT NULL,
  sample_answer_start TEXT DEFAULT NULL,
  hints TEXT DEFAULT NULL,
  duration_target_sec INTEGER NOT NULL DEFAULT 60,
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  level TEXT NOT NULL DEFAULT 'B1' CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  prompt_type TEXT NOT NULL DEFAULT 'description' CHECK (prompt_type IN ('description', 'opinion', 'conversation', 'presentation')),
  topic_category TEXT NOT NULL DEFAULT 'daily' CHECK (topic_category IN ('daily', 'business', 'travel', 'academic', 'social', 'visa')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_sprompts_category ON speaking_prompts (topic_category);
CREATE INDEX IF NOT EXISTS idx_sprompts_level ON speaking_prompts (level);
CREATE INDEX IF NOT EXISTS idx_sprompts_type ON speaking_prompts (prompt_type);
CREATE INDEX IF NOT EXISTS idx_sprompts_active ON speaking_prompts (is_active);

-- 旧 service 模型列（speaking_recordings）：user_id/audio_url/duration_sec/
-- exercise_type/difficulty/language；路由契约超集：prompt_id（/history?promptId=
-- 过滤与 /history/:id 的 prompt 元数据 JOIN）、transcript（本地评估与
-- localReAnalysis 输入）、status（/evaluate 响应键与 /history/:id 重分析条件）。
CREATE TABLE IF NOT EXISTS speaking_recordings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  prompt_id INTEGER,
  audio_url TEXT NOT NULL,
  duration_sec INTEGER NOT NULL DEFAULT 0,
  transcript TEXT DEFAULT NULL,
  exercise_type TEXT NOT NULL DEFAULT 'free_speaking',
  difficulty TEXT NOT NULL DEFAULT 'intermediate',
  language TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'pending_evaluation' CHECK (status IN ('pending_evaluation', 'evaluated')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (prompt_id) REFERENCES speaking_prompts(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_srec_user ON speaking_recordings (user_id);
CREATE INDEX IF NOT EXISTS idx_srec_prompt ON speaking_recordings (prompt_id);
CREATE INDEX IF NOT EXISTS idx_srec_user_created ON speaking_recordings (user_id, created_at);

-- 旧 service submitForEvaluation 模型列原样；本地评估降级路径同写该表。
-- 一条录音只评一次（uk_recording_eval），stats 的 AVG 聚合因此无 JOIN 放大。
CREATE TABLE IF NOT EXISTS speaking_evaluations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recording_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  overall_score INTEGER NOT NULL DEFAULT 0,
  pronunciation_score INTEGER NOT NULL DEFAULT 0,
  fluency_score INTEGER NOT NULL DEFAULT 0,
  grammar_score INTEGER NOT NULL DEFAULT 0,
  vocabulary_score INTEGER NOT NULL DEFAULT 0,
  content_score INTEGER NOT NULL DEFAULT 0,
  feedback TEXT DEFAULT NULL,
  evaluated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_recording_eval UNIQUE (recording_id),
  FOREIGN KEY (recording_id) REFERENCES speaking_recordings(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_seval_user ON speaking_evaluations (user_id);

-- =====================================================================
-- 场景矩阵种子：6 类场景（daily/business/travel/academic/social/visa）
-- × 2 档（A1/easy/description + B1/medium/opinion）。hints 为 JSON 数组文本；
-- sample_answer_start 仅作服务端本地评估参照，列表/详情端点不下发。
-- 幂等：迁移由 wrangler d1 migrations 只应用一次，普通 INSERT 即可。
-- =====================================================================

INSERT INTO speaking_prompts (title, description, prompt_text, example_response, sample_answer_start, hints, duration_target_sec, difficulty, level, prompt_type, topic_category) VALUES
  ('My Morning Routine', 'Describe what you do every morning.', 'Describe your morning routine. What do you do from the moment you wake up until you leave home?', 'I wake up at seven o''clock. First, I brush my teeth and wash my face.', 'I wake up at seven o''clock. First, I brush my teeth and wash my face. Then I have breakfast and drink a cup of coffee before I get dressed and leave home.', '["Use present simple tense", "Mention at least three activities", "Use time expressions (first, then, after that)"]', 60, 'easy', 'A1', 'description', 'daily'),
  ('My Weekend', 'Talk about your typical weekend.', 'What do you usually do on weekends? Describe your typical weekend activities.', 'On weekends I usually relax at home.', 'On weekends I usually relax at home. On Saturday morning I go shopping, and in the afternoon I meet my friends. On Sunday I like to watch movies and prepare for the next week.', '["Use adverbs of frequency (usually, sometimes, always)", "Talk about both Saturday and Sunday", "Include one activity you do with other people"]', 60, 'easy', 'A1', 'description', 'daily'),
  ('A Job Interview Intro', 'Introduce yourself in a job interview.', 'Introduce yourself in a professional setting. Describe your background, skills, and why you are interested in this position.', 'Thank you for having me today. My name is...', 'Thank you for having me today. My name is Anna, and I have three years of experience in project management. I am skilled in planning and teamwork, and I am interested in this position because your company values innovation.', '["Greet the interviewers politely", "Mention your experience and one key skill", "Explain why you want this job"]', 90, 'medium', 'B1', 'opinion', 'business'),
  ('Remote Work Views', 'Share your opinion about remote work.', 'Do you think remote work is better than working in an office? Give your opinion with reasons and examples.', 'In my opinion, remote work has clear advantages.', 'In my opinion, remote work has clear advantages. First, it saves commuting time, so people can be more productive. Second, it gives employees flexibility. However, it can feel lonely, so a mix of both might be the best solution.', '["State your opinion clearly at the start", "Give at least two reasons", "Mention one disadvantage and a possible balance"]', 90, 'medium', 'B1', 'opinion', 'business'),
  ('Asking for Directions', 'Ask for and give directions while traveling.', 'You are a tourist in a new city. Ask for directions to the train station and describe how you would get there.', 'Excuse me, could you tell me how to get to the train station?', 'Excuse me, could you tell me how to get to the train station? Go straight ahead for two blocks, then turn left at the traffic lights. The station will be on your right, next to the pharmacy.', '["Start with a polite excuse me", "Use direction phrases (go straight, turn left)", "Confirm the directions by repeating them"]', 60, 'easy', 'A1', 'description', 'travel'),
  ('My Dream Trip', 'Describe a trip you would love to take.', 'Describe your dream trip. Where would you go, what would you do, and who would you travel with?', 'My dream trip is a visit to Japan.', 'My dream trip is a visit to Japan in spring. I would walk under the cherry blossoms, try local food, and visit old temples. I would travel with my best friend because sharing the experience makes it special.', '["Say where and when you would go", "Describe two or three activities", "Say who you would travel with and why"]', 90, 'medium', 'B1', 'opinion', 'travel'),
  ('My Favorite Subject', 'Talk about your favorite school subject.', 'What is your favorite subject at school or university? Explain why you like it and how you study it.', 'My favorite subject is English.', 'My favorite subject is English. I like it because I can use it to watch movies and talk to people around the world. I study it every day by reading short articles and learning five new words.', '["Name the subject and why you like it", "Describe how you study it", "Mention how it will help your future"]', 60, 'easy', 'A1', 'description', 'academic'),
  ('Online Learning Debate', 'Argue for or against online learning.', 'Is online learning as effective as traditional classroom learning? Present your view with supporting arguments.', 'I believe online learning can be just as effective.', 'I believe online learning can be just as effective as classroom learning. Students can replay recorded lessons and study at their own pace. However, classrooms offer direct interaction, so the best programs combine both approaches.', '["Take a clear position", "Support it with two arguments", "Acknowledge the other side briefly"]', 90, 'medium', 'B1', 'opinion', 'academic'),
  ('Meeting New Neighbors', 'Introduce yourself to a new neighbor.', 'You have just moved to a new neighborhood. Introduce yourself to your neighbor and suggest one way to help each other.', 'Hi, I am your new neighbor from apartment 3B.', 'Hi, I am your new neighbor from apartment 3B. I just moved in last weekend with my family. If you ever need help carrying shopping or receiving a package, I am happy to help.', '["Greet and give your name and apartment", "Share one or two personal details", "Offer help to be friendly"]', 60, 'easy', 'A1', 'description', 'social'),
  ('Planning a Surprise Party', 'Discuss plans for a surprise party.', 'Your friend is turning thirty next week. Describe how you would plan a surprise party and what everyone would do.', 'We are planning a surprise party for Tom.', 'We are planning a surprise party for Tom. First, we will book his favorite restaurant and invite all his close friends. Everyone will arrive before seven, and when Tom walks in, we will turn on the lights and sing happy birthday.', '["Say who the party is for", "Describe the preparation steps in order", "Include the moment of the surprise"]', 90, 'medium', 'B1', 'opinion', 'social'),
  ('Airport Check-in', 'Handle a check-in conversation at the airport.', 'You are checking in at the airport. Explain what you need to say to the agent: your destination, your luggage, and your seat preference.', 'Good morning. I would like to check in for flight BA205 to London.', 'Good morning. I would like to check in for flight BA205 to London. Here is my passport. I have one suitcase to check in, and I would prefer a window seat if possible.', '["State your flight and destination", "Mention your luggage", "Ask about a seat preference politely"]', 60, 'easy', 'A1', 'conversation', 'visa'),
  ('Visa Interview Goals', 'Explain the purpose of your travel in a visa interview.', 'You are at a visa interview. Explain the purpose of your visit, how long you will stay, and how you will support yourself financially.', 'I am applying for a student visa to study computer science in Canada.', 'I am applying for a student visa to study computer science in Canada. My program lasts two years, starting this September. My parents will cover my tuition, and I have saved enough money for living expenses.', '["State the visa type and purpose", "Give the length and start of your stay", "Explain your financial situation clearly"]', 90, 'medium', 'B1', 'conversation', 'visa');
