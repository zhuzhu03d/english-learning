-- =====================================================================
-- 0018_listening_schema.sql
-- 自 server/migrations/018_listening_schema.sql 翻译（MySQL → SQLite/D1 方言，
-- 映射表见 migrations/README.md；Wave1-泳道③ listening+writing）。
-- 双内容家族（dialogue 听力对话 / script 听力短文+听写），讲者台词直接存文本列
-- 而非音频 URL（浏览器 TTS 播放，无音频资产）。
--
-- 方言要点：
--   AUTO_INCREMENT          → INTEGER PRIMARY KEY AUTOINCREMENT
--   VARCHAR(n)/TEXT/DATETIME→ TEXT（DATETIME 语义为 UTC 'YYYY-MM-DD HH:MM:SS' 字符串）
--   TINYINT/SMALLINT/INT    → INTEGER
--   ENUM('a','b')           → TEXT + CHECK IN（SQLite 无 ENUM）
--   ENGINE/CHARSET/COLLATE  → 删除
--   UNIQUE KEY / INDEX 声明 → 表内 UNIQUE 约束 + 独立 CREATE INDEX
--   CURRENT_TIMESTAMP 默认值语义不变（SQLite 同产 UTC 'YYYY-MM-DD HH:MM:SS'）
-- =====================================================================

CREATE TABLE IF NOT EXISTS listening_dialogues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  level TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'daily life',
  difficulty INTEGER NOT NULL DEFAULT 1,
  duration INTEGER NOT NULL DEFAULT 180,
  dialogue_lines TEXT NOT NULL,
  translation TEXT DEFAULT NULL,
  key_phrases TEXT DEFAULT NULL,
  play_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_dialogues_level ON listening_dialogues (level);
CREATE INDEX IF NOT EXISTS idx_dialogues_category ON listening_dialogues (category);
CREATE INDEX IF NOT EXISTS idx_dialogues_created ON listening_dialogues (created_at);

CREATE TABLE IF NOT EXISTS listening_scripts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  level TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'daily life',
  difficulty INTEGER NOT NULL DEFAULT 1,
  duration INTEGER NOT NULL DEFAULT 180,
  play_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_scripts_level ON listening_scripts (level);
CREATE INDEX IF NOT EXISTS idx_scripts_category ON listening_scripts (category);
CREATE INDEX IF NOT EXISTS idx_scripts_created ON listening_scripts (created_at);

CREATE TABLE IF NOT EXISTS script_paragraphs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  script_id INTEGER NOT NULL,
  paragraph_order INTEGER NOT NULL,
  speaker TEXT NOT NULL DEFAULT 'Narrator',
  english_text TEXT NOT NULL,
  cn_text TEXT DEFAULT NULL,
  CONSTRAINT uk_script_order UNIQUE (script_id, paragraph_order),
  FOREIGN KEY (script_id) REFERENCES listening_scripts(id) ON DELETE CASCADE
);

-- item_type 双态无法加单一外键（同 017 related_* 先例），由 service 层保证引用完整
CREATE TABLE IF NOT EXISTS listening_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_type TEXT NOT NULL CHECK (item_type IN ('dialogue', 'script')),
  item_id INTEGER NOT NULL,
  question_text TEXT NOT NULL,
  options TEXT NOT NULL,
  correct_index INTEGER NOT NULL DEFAULT 0,
  order_index INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_questions_item ON listening_questions (item_type, item_id);

CREATE TABLE IF NOT EXISTS listening_completions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  dialogue_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  score INTEGER NOT NULL DEFAULT 0,
  accuracy INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 1,
  best_score INTEGER NOT NULL DEFAULT 0,
  time_spent INTEGER NOT NULL DEFAULT 0,
  last_practiced TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_user_dialogue UNIQUE (user_id, dialogue_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (dialogue_id) REFERENCES listening_dialogues(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS script_completions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  script_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  score INTEGER NOT NULL DEFAULT 0,
  accuracy INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 1,
  best_score INTEGER NOT NULL DEFAULT 0,
  time_spent INTEGER NOT NULL DEFAULT 0,
  last_practiced TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_user_script UNIQUE (user_id, script_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (script_id) REFERENCES listening_scripts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dictation_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  script_id INTEGER NOT NULL,
  paragraph_index INTEGER NOT NULL,
  user_text TEXT NOT NULL,
  correct_text TEXT NOT NULL,
  accuracy INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  total_words INTEGER NOT NULL DEFAULT 0,
  time_spent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (script_id) REFERENCES listening_scripts(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_dictation_user_script ON dictation_results (user_id, script_id);
