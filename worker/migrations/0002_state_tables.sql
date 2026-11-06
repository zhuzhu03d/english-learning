-- 0002_state_tables：用户学习状态表（自 server/migrations/001 的 state 段 + 006 改写）
-- SQLite 方言；UNIQUE 约束保留（INSERT OR IGNORE 语义依赖它）

-- 学习天数（001）
CREATE TABLE IF NOT EXISTS study_days (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  study_date TEXT    NOT NULL,
  UNIQUE (user_id, study_date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 已学单词（001）
CREATE TABLE IF NOT EXISTS learned_words (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  word       TEXT    NOT NULL,
  level      TEXT    DEFAULT NULL,
  learned_at TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, word),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 练习记录（001）
CREATE TABLE IF NOT EXISTS question_records (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL,
  type        TEXT    DEFAULT NULL,
  word        TEXT    DEFAULT NULL,
  question    TEXT    DEFAULT NULL,
  topic       TEXT    DEFAULT NULL,
  level       TEXT    DEFAULT NULL,
  correct     INTEGER NOT NULL DEFAULT 0,
  xp          INTEGER DEFAULT NULL,
  score       INTEGER DEFAULT NULL,
  total       INTEGER DEFAULT NULL,
  similarity  REAL    DEFAULT NULL,
  word_count  INTEGER DEFAULT NULL,
  perfect     INTEGER DEFAULT 0,
  user_answer TEXT    DEFAULT NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_qr_user_created ON question_records(user_id, created_at);

-- 游戏记录（001）
CREATE TABLE IF NOT EXISTS games_played (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id   INTEGER NOT NULL,
  game_type TEXT    NOT NULL,
  played    INTEGER NOT NULL DEFAULT 1,
  UNIQUE (user_id, game_type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 成就（001）
CREATE TABLE IF NOT EXISTS achievements_unlocked (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL,
  achievement_id TEXT    NOT NULL,
  unlocked_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, achievement_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 单词统计（001）
CREATE TABLE IF NOT EXISTS vocab_stats (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  level   TEXT    NOT NULL,
  count   INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, level),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 语法统计（001）
CREATE TABLE IF NOT EXISTS grammar_stats (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  topic   TEXT    NOT NULL,
  correct INTEGER NOT NULL DEFAULT 0,
  total   INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, topic),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 分类统计（001）
CREATE TABLE IF NOT EXISTS category_stats (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id  INTEGER NOT NULL,
  category TEXT    NOT NULL,
  count    INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, category),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 测试成绩（001）
CREATE TABLE IF NOT EXISTS test_scores (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id  INTEGER NOT NULL,
  section  TEXT    NOT NULL,
  score    INTEGER NOT NULL DEFAULT 0,
  taken_at TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 每日 XP 统计（006）
CREATE TABLE IF NOT EXISTS daily_xp_records (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL,
  date          TEXT    NOT NULL,
  xp_earned     INTEGER NOT NULL DEFAULT 0,
  questions     INTEGER NOT NULL DEFAULT 0,
  correct       INTEGER NOT NULL DEFAULT 0,
  words_learned INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
