-- 0014_grammar_schema：grammar 模块表（自 server/migrations/014_grammar_schema.sql
-- 改写 SQLite 方言；Wave1-② 泳道）。
-- 新建 6 张表（grammar_stats/question_records 已在 0002 存在）。
-- 方言映射：
--   INT UNSIGNED AUTO_INCREMENT → INTEGER PRIMARY KEY AUTOINCREMENT
--   VARCHAR(n) → TEXT；TINYINT(1) → INTEGER；JSON → TEXT（应用层解析）
--   DATETIME DEFAULT CURRENT_TIMESTAMP → TEXT DEFAULT (datetime('now'))（UTC）
--   ON UPDATE CURRENT_TIMESTAMP → 删除（联动语句显式 SET updated_at）
--   ENGINE/CHARSET/COLLATE/INDEX 内联声明 → 删除，索引单独 CREATE INDEX
--   FOREIGN KEY 保留（D1 默认启用外键约束，与旧栈 InnoDB 行为对齐）

-- 语法主题（如"时态"、"从句"等分类）
CREATE TABLE IF NOT EXISTS grammar_topics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  level TEXT NOT NULL DEFAULT 'beginner',  -- beginner/intermediate/advanced
  category TEXT DEFAULT NULL,
  icon TEXT DEFAULT NULL,
  exercise_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_gtopics_level ON grammar_topics(level);
CREATE INDEX IF NOT EXISTS idx_gtopics_category ON grammar_topics(category);

-- 语法规则说明（每个主题下的讲解条目）
CREATE TABLE IF NOT EXISTS grammar_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  example TEXT,
  order_index INTEGER DEFAULT 0,
  FOREIGN KEY (topic_id) REFERENCES grammar_topics(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_grules_topic ON grammar_rules(topic_id);

-- 语法练习题
CREATE TABLE IF NOT EXISTS grammar_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_id INTEGER NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'multiple_choice',  -- multiple_choice/fill_blank/sentence_ordering
  question_text TEXT NOT NULL,
  options TEXT,                            -- 旧 JSON 列 → TEXT，应用层 JSON.parse
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  difficulty TEXT NOT NULL DEFAULT 'medium',  -- easy/medium/hard
  hint TEXT,
  time_limit INTEGER DEFAULT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  xp_reward INTEGER NOT NULL DEFAULT 5,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (topic_id) REFERENCES grammar_topics(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS index_grammar_exercises_on_topic_id_and_is_active ON grammar_exercises(topic_id, is_active);
CREATE INDEX IF NOT EXISTS index_grammar_exercises_on_difficulty ON grammar_exercises(difficulty);

-- 用户答题结果（单题）
CREATE TABLE IF NOT EXISTS grammar_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  exercise_id INTEGER NOT NULL,
  topic_id INTEGER NOT NULL,
  user_answer TEXT,
  is_correct INTEGER NOT NULL DEFAULT 0,
  time_spent INTEGER DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES grammar_exercises(id) ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES grammar_topics(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_gresults_user_topic ON grammar_results(user_id, topic_id);
CREATE INDEX IF NOT EXISTS idx_gresults_exercise ON grammar_results(exercise_id);

-- 用户语法进度（每主题聚合）
CREATE TABLE IF NOT EXISTS grammar_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  topic_id INTEGER NOT NULL,
  exercises_completed INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  accuracy REAL NOT NULL DEFAULT 0,
  last_practiced TEXT DEFAULT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, topic_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES grammar_topics(id) ON DELETE CASCADE
);

-- 测验会话（一次多题测验）
CREATE TABLE IF NOT EXISTS quiz_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  session_id TEXT NOT NULL,
  quiz_type TEXT NOT NULL DEFAULT 'grammar',
  topic_id INTEGER DEFAULT NULL,
  total_questions INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'in_progress',
  score INTEGER DEFAULT NULL,
  correct_count INTEGER DEFAULT NULL,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT DEFAULT NULL,
  UNIQUE (session_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_qsessions_user_status ON quiz_sessions(user_id, status);
