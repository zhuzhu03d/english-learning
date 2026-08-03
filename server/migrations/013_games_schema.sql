-- 013_games_schema.sql — games 模块上线（P1 切片）
-- 建 7 张表，从 routes/games.js 的 SQL 反推字段结构。
-- 参照 vocabulary 上线模式（012）。

-- 游戏类型字典
CREATE TABLE IF NOT EXISTS game_types (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  name_cn VARCHAR(100) DEFAULT NULL,
  description TEXT,
  icon VARCHAR(50) DEFAULT NULL,
  category VARCHAR(30) DEFAULT NULL,
  difficulty_range VARCHAR(30) DEFAULT NULL,
  points_multiplier DECIMAL(3,1) NOT NULL DEFAULT 1.0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  play_count INT UNSIGNED NOT NULL DEFAULT 0,
  avg_duration INT DEFAULT 300,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 一局游戏会话
CREATE TABLE IF NOT EXISTS game_sessions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  game_type_id INT UNSIGNED NOT NULL,
  difficulty VARCHAR(20) DEFAULT 'normal',
  question_count INT NOT NULL DEFAULT 0,
  mode VARCHAR(20) DEFAULT 'normal',
  status VARCHAR(20) NOT NULL DEFAULT 'in_progress',
  score INT NOT NULL DEFAULT 0,
  correct_answers INT NOT NULL DEFAULT 0,
  total_questions INT NOT NULL DEFAULT 0,
  accuracy DECIMAL(5,2) DEFAULT NULL,
  time_spent INT DEFAULT NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME DEFAULT NULL,
  INDEX idx_user_status (user_id, status),
  INDEX idx_game_type (game_type_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (game_type_id) REFERENCES game_types(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 每局的问题
CREATE TABLE IF NOT EXISTS game_session_questions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id INT UNSIGNED NOT NULL,
  question_order INT NOT NULL,
  question_data JSON,
  correct_answer VARCHAR(500) DEFAULT NULL,
  points INT NOT NULL DEFAULT 10,
  INDEX idx_session (session_id),
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 每局玩家答案
CREATE TABLE IF NOT EXISTS game_session_answers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id INT UNSIGNED NOT NULL,
  question_id INT UNSIGNED DEFAULT NULL,
  selected_answer VARCHAR(500) DEFAULT NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  answered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_session (session_id),
  INDEX idx_question (question_id),
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES game_session_questions(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 游戏历史记录（用于统计/排行榜）
CREATE TABLE IF NOT EXISTS game_history (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  game_type_id INT UNSIGNED NOT NULL,
  session_id INT UNSIGNED DEFAULT NULL,
  score INT NOT NULL DEFAULT 0,
  correct_answers INT NOT NULL DEFAULT 0,
  total_questions INT NOT NULL DEFAULT 0,
  accuracy DECIMAL(5,2) DEFAULT NULL,
  difficulty VARCHAR(20) DEFAULT 'normal',
  mode VARCHAR(20) DEFAULT 'normal',
  time_spent INT DEFAULT NULL,
  played_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_played (user_id, played_at),
  INDEX idx_user_type (user_id, game_type_id),
  INDEX idx_score (score),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (game_type_id) REFERENCES game_types(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 成就字典
CREATE TABLE IF NOT EXISTS achievements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50) DEFAULT NULL,
  category VARCHAR(30) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 用户成就解锁
CREATE TABLE IF NOT EXISTS user_achievements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  achievement_id INT UNSIGNED NOT NULL,
  unlocked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_achievement (user_id, achievement_id),
  INDEX idx_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
