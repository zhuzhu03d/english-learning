-- =====================================================================
-- 0012_vocabulary_schema.sql
-- 自 server/migrations/012_vocabulary_schema.sql 翻译（MySQL → SQLite/D1 方言，
-- 映射表见 migrations/README.md；Wave1-泳道①）。
--
-- Canonical table names are derived from the ACTUAL SQL references in
-- routes/vocabulary.js, services/srs.service.js and services/search.service.js
-- (these three agree on: vocabulary / user_vocabulary_list / user_profiles /
-- learning_activities / srs_schedule).
--
-- 方言要点：
--   AUTO_INCREMENT        → INTEGER PRIMARY KEY AUTOINCREMENT
--   VARCHAR(n)/DATETIME   → TEXT（DATETIME 语义为 UTC 'YYYY-MM-DD HH:MM:SS' 字符串）
--   DECIMAL(p,s)/TINYINT  → REAL / INTEGER
--   ENGINE/CHARSET        → 删除
--   ON UPDATE CURRENT_TIMESTAMP → 删除（SQLite 无此子句；updated_at 由语句显式赋值）
--   UNIQUE KEY / KEY      → 表内 UNIQUE 约束 + 独立 CREATE INDEX
--   注：user_profiles 在 worker 已由 0001_auth_core 建全量列，此处 IF NOT EXISTS
--   保持与旧栈迁移一一对应（实际为 no-op）。
-- =====================================================================

-- ---------------------------------------------------------------------
-- vocabulary: the master word dictionary (CEFR levels A1-C2)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vocabulary (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word TEXT NOT NULL,
  phonetic TEXT NULL,
  part_of_speech TEXT NULL,
  definition TEXT NULL,
  translation TEXT NULL,
  example_sentence TEXT NULL,
  example_translation TEXT NULL,
  level TEXT NULL,
  category TEXT NULL,
  difficulty INTEGER NULL DEFAULT 1,
  frequency INTEGER NULL DEFAULT 0,
  created_at TEXT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_vocabulary_word UNIQUE (word)
);
CREATE INDEX IF NOT EXISTS idx_vocabulary_level ON vocabulary (level);
CREATE INDEX IF NOT EXISTS idx_vocabulary_category ON vocabulary (category);
CREATE INDEX IF NOT EXISTS idx_vocabulary_frequency ON vocabulary (frequency);

-- ---------------------------------------------------------------------
-- user_vocabulary_list: a user's personal word list with embedded SRS state.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_vocabulary_list (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  word_id INTEGER NOT NULL,
  mastery_level INTEGER NULL DEFAULT 1,
  ease_factor REAL NULL DEFAULT 2.50,
  "interval" INTEGER NULL DEFAULT 1,
  repetition_count INTEGER NULL DEFAULT 0,
  next_review TEXT NULL,
  review_count INTEGER NULL DEFAULT 0,
  last_reviewed_at TEXT NULL,
  streak INTEGER NULL DEFAULT 0,
  last_streak_correct INTEGER NULL DEFAULT 0,
  is_favorite INTEGER NULL DEFAULT 0,
  added_at TEXT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_user_word UNIQUE (user_id, word_id)
);
CREATE INDEX IF NOT EXISTS idx_uvl_user ON user_vocabulary_list (user_id);
CREATE INDEX IF NOT EXISTS idx_uvl_user_next_review ON user_vocabulary_list (user_id, next_review);
CREATE INDEX IF NOT EXISTS idx_uvl_user_favorite ON user_vocabulary_list (user_id, is_favorite);

-- ---------------------------------------------------------------------
-- learning_activities: generic learning event log (XP/review tracking).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learning_activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  activity_type TEXT NOT NULL,
  item_type TEXT NULL,
  item_id INTEGER NULL,
  metadata TEXT NULL,
  created_at TEXT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_la_user ON learning_activities (user_id);
CREATE INDEX IF NOT EXISTS idx_la_user_created ON learning_activities (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_la_type ON learning_activities (activity_type);

-- ---------------------------------------------------------------------
-- user_profiles: aggregate XP counters per user.
-- （worker 中 0001 已建全量列版本；本段为旧栈迁移的忠实翻译，no-op）
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INTEGER PRIMARY KEY,
  xp INTEGER NULL DEFAULT 0,
  daily_xp_earned INTEGER NULL DEFAULT 0,
  daily_xp_date TEXT NULL,
  updated_at TEXT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- srs_schedule: dedicated SRS scheduling table (SM-2).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS srs_schedule (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  word_id INTEGER NOT NULL,
  "interval" INTEGER NULL DEFAULT 0,
  repetition INTEGER NULL DEFAULT 0,
  easiness_factor REAL NULL DEFAULT 2.50,
  next_review_date TEXT NULL,
  last_reviewed_at TEXT NULL,
  total_reviews INTEGER NULL DEFAULT 0,
  correct_reviews INTEGER NULL DEFAULT 0,
  last_quality INTEGER NULL,
  created_at TEXT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_srs_user_word UNIQUE (user_id, word_id)
);
CREATE INDEX IF NOT EXISTS idx_srs_user_next ON srs_schedule (user_id, next_review_date);
