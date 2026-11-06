-- =====================================================================
-- 0019_writing_schema.sql
-- 自 server/migrations/019_writing_schema.sql 翻译（MySQL → SQLite/D1 方言，
-- 映射表见 migrations/README.md；Wave1-泳道③ listening+writing）。
-- 表模型：writing_topics + writing_essays 两表，评价列内嵌 writing_essays
-- （score/grammar_score/vocabulary_score/content_score/structure_score/
--   feedback_summary/detailed_feedback/status/evaluated_at），无独立评价表。
--
-- 方言要点：
--   AUTO_INCREMENT          → INTEGER PRIMARY KEY AUTOINCREMENT
--   VARCHAR/TEXT/DATETIME   → TEXT
--   TINYINT/SMALLINT/INT    → INTEGER
--   ENUM('a','b',...)       → TEXT + CHECK IN
--   ENGINE/CHARSET/COLLATE  → 删除
--   UNIQUE KEY / INDEX 声明 → 表内 UNIQUE 约束 + 独立 CREATE INDEX
-- =====================================================================

CREATE TABLE IF NOT EXISTS writing_topics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id TEXT NOT NULL,
  title TEXT NOT NULL,
  level TEXT NOT NULL,
  difficulty INTEGER NOT NULL DEFAULT 1,
  type TEXT NOT NULL DEFAULT 'essay' CHECK (type IN ('essay','email','story','summary','opinion')),
  category TEXT NOT NULL DEFAULT 'general',
  source TEXT NOT NULL DEFAULT '自制',
  tags TEXT DEFAULT NULL,
  prompt_text TEXT NOT NULL,
  prompt_cn TEXT DEFAULT NULL,
  word_limit_min INTEGER NOT NULL DEFAULT 50,
  word_limit_max INTEGER NOT NULL DEFAULT 200,
  tips TEXT DEFAULT NULL,
  sample_essay TEXT DEFAULT NULL,
  vocabulary TEXT DEFAULT NULL,
  scoring_criteria TEXT DEFAULT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_writing_topics_source_id UNIQUE (source_id)
);
CREATE INDEX IF NOT EXISTS idx_writing_topics_level ON writing_topics (level);
CREATE INDEX IF NOT EXISTS idx_writing_topics_type ON writing_topics (type);
CREATE INDEX IF NOT EXISTS idx_writing_topics_category ON writing_topics (category);

CREATE TABLE IF NOT EXISTS writing_essays (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  topic_id INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0,
  sentence_count INTEGER NOT NULL DEFAULT 0,
  paragraph_count INTEGER NOT NULL DEFAULT 0,
  time_spent INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'essay' CHECK (type IN ('essay','email','story','summary','opinion')),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','evaluated')),
  score INTEGER DEFAULT NULL,
  grammar_score INTEGER DEFAULT NULL,
  vocabulary_score INTEGER DEFAULT NULL,
  content_score INTEGER DEFAULT NULL,
  structure_score INTEGER DEFAULT NULL,
  feedback_summary TEXT DEFAULT NULL,
  detailed_feedback TEXT DEFAULT NULL,
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  evaluated_at TEXT DEFAULT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES writing_topics(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_writing_essays_user_date ON writing_essays (user_id, submitted_at);
CREATE INDEX IF NOT EXISTS idx_writing_essays_user_status ON writing_essays (user_id, status);
CREATE INDEX IF NOT EXISTS idx_writing_essays_topic ON writing_essays (topic_id);
