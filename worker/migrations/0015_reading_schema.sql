-- 0015_reading_schema：reading 模块表（自 server/migrations/015_reading_schema.sql
-- 改写 SQLite 方言；Wave1-② 泳道）。
-- 方言映射同 0014；DECIMAL → REAL。

-- 阅读文章
CREATE TABLE IF NOT EXISTS reading_passages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'A2',  -- CEFR A1-C2
  category TEXT DEFAULT NULL,
  word_count INTEGER DEFAULT 0,
  reading_time_estimate INTEGER DEFAULT 5,  -- 预计阅读时间（分钟）
  difficulty_score REAL DEFAULT 3.0,
  topic_tags TEXT DEFAULT NULL,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_rpassages_level ON reading_passages(level);
CREATE INDEX IF NOT EXISTS idx_rpassages_category ON reading_passages(category);

-- 阅读理解题
CREATE TABLE IF NOT EXISTS reading_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  passage_id INTEGER NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'multiple_choice',
  question_text TEXT NOT NULL,
  options TEXT,                            -- 旧 JSON 列 → TEXT
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_rquestions_passage_active ON reading_questions(passage_id, is_active);

-- 用户答题记录
CREATE TABLE IF NOT EXISTS reading_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  passage_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  user_answer TEXT,
  is_correct INTEGER NOT NULL DEFAULT 0,
  points_earned INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ranswers_user_passage ON reading_answers(user_id, passage_id);

-- 用户完成记录（每篇文章一次，重复提交走 upsert 计尝试次数）
CREATE TABLE IF NOT EXISTS reading_completions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  passage_id INTEGER NOT NULL,
  score INTEGER DEFAULT NULL,
  accuracy REAL DEFAULT NULL,
  total_questions INTEGER DEFAULT NULL,
  correct_answers INTEGER DEFAULT NULL,
  time_spent INTEGER DEFAULT NULL,
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, passage_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_rcompletions_user ON reading_completions(user_id);

-- 文章高亮词汇
CREATE TABLE IF NOT EXISTS reading_vocabulary (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  passage_id INTEGER NOT NULL,
  word TEXT NOT NULL,
  definition TEXT,
  translation TEXT,
  position_start INTEGER DEFAULT NULL,
  position_end INTEGER DEFAULT NULL,
  FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_rvocab_passage ON reading_vocabulary(passage_id);
