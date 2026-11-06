-- 0013_games_schema.sql — games 模块上线（P1 切片）
-- 自 server/migrations/013_games_schema.sql 翻译（MySQL → SQLite/D1 方言，
-- 映射表见 migrations/README.md；Wave1-泳道①）。
-- 建 7 张表，从 routes/games.js 的 SQL 反推字段结构。
-- 方言要点同 0012；JSON → TEXT（存 JSON.stringify 产物）。
-- INT UNSIGNED → INTEGER；FOREIGN KEY 保留（D1/SQLite 支持级联子句）。

-- 游戏类型字典
CREATE TABLE IF NOT EXISTS game_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_cn TEXT DEFAULT NULL,
  description TEXT,
  icon TEXT DEFAULT NULL,
  category TEXT DEFAULT NULL,
  difficulty_range TEXT DEFAULT NULL,
  points_multiplier REAL NOT NULL DEFAULT 1.0,
  is_active INTEGER NOT NULL DEFAULT 1,
  play_count INTEGER NOT NULL DEFAULT 0,
  avg_duration INTEGER DEFAULT 300,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_gt_category ON game_types (category);
CREATE INDEX IF NOT EXISTS idx_gt_active ON game_types (is_active);

-- 一局游戏会话
CREATE TABLE IF NOT EXISTS game_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  game_type_id INTEGER NOT NULL,
  difficulty TEXT DEFAULT 'normal',
  question_count INTEGER NOT NULL DEFAULT 0,
  mode TEXT DEFAULT 'normal',
  status TEXT NOT NULL DEFAULT 'in_progress',
  score INTEGER NOT NULL DEFAULT 0,
  correct_answers INTEGER NOT NULL DEFAULT 0,
  total_questions INTEGER NOT NULL DEFAULT 0,
  accuracy REAL DEFAULT NULL,
  time_spent INTEGER DEFAULT NULL,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT DEFAULT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (game_type_id) REFERENCES game_types(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_gs_user_status ON game_sessions (user_id, status);
CREATE INDEX IF NOT EXISTS idx_gs_game_type ON game_sessions (game_type_id);

-- 每局的问题
CREATE TABLE IF NOT EXISTS game_session_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  question_order INTEGER NOT NULL,
  question_data TEXT,
  correct_answer TEXT DEFAULT NULL,
  points INTEGER NOT NULL DEFAULT 10,
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_gsq_session ON game_session_questions (session_id);

-- 每局玩家答案
CREATE TABLE IF NOT EXISTS game_session_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  question_id INTEGER DEFAULT NULL,
  selected_answer TEXT DEFAULT NULL,
  is_correct INTEGER NOT NULL DEFAULT 0,
  answered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES game_session_questions(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_gsa_session ON game_session_answers (session_id);
CREATE INDEX IF NOT EXISTS idx_gsa_question ON game_session_answers (question_id);

-- 游戏历史记录（用于统计/排行榜）
CREATE TABLE IF NOT EXISTS game_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  game_type_id INTEGER NOT NULL,
  session_id INTEGER DEFAULT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  correct_answers INTEGER NOT NULL DEFAULT 0,
  total_questions INTEGER NOT NULL DEFAULT 0,
  accuracy REAL DEFAULT NULL,
  difficulty TEXT DEFAULT 'normal',
  mode TEXT DEFAULT 'normal',
  time_spent INTEGER DEFAULT NULL,
  played_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (game_type_id) REFERENCES game_types(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_gh_user_played ON game_history (user_id, played_at);
CREATE INDEX IF NOT EXISTS idx_gh_user_type ON game_history (user_id, game_type_id);
CREATE INDEX IF NOT EXISTS idx_gh_score ON game_history (score);

-- 成就字典
CREATE TABLE IF NOT EXISTS achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT DEFAULT NULL,
  category TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_code UNIQUE (code)
);

-- 用户成就解锁
CREATE TABLE IF NOT EXISTS user_achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  achievement_id INTEGER NOT NULL,
  unlocked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_user_achievement UNIQUE (user_id, achievement_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ua_user ON user_achievements (user_id);
