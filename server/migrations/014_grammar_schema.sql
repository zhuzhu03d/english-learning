-- 014_grammar_schema.sql — grammar 模块上线（P1 切片）
-- 新建 5 张表（grammar_stats/question_records 已在 001 存在）。
-- 字段从 services/grammar.service.js 的 SQL 反推。

-- 语法主题（如"时态"、"从句"等分类）
CREATE TABLE IF NOT EXISTS grammar_topics (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  level VARCHAR(20) NOT NULL DEFAULT 'beginner',  -- beginner/intermediate/advanced
  category VARCHAR(50) DEFAULT NULL,
  icon VARCHAR(50) DEFAULT NULL,
  exercise_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_level (level),
  INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 语法规则说明（每个主题下的讲解条目）
CREATE TABLE IF NOT EXISTS grammar_rules (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  topic_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  content TEXT,
  example TEXT,
  order_index INT DEFAULT 0,
  INDEX idx_topic (topic_id),
  FOREIGN KEY (topic_id) REFERENCES grammar_topics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 语法练习题
CREATE TABLE IF NOT EXISTS grammar_exercises (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  topic_id INT UNSIGNED NOT NULL,
  question_type VARCHAR(30) NOT NULL DEFAULT 'multiple_choice',  -- multiple_choice/fill_blank/sentence_ordering
  question_text TEXT NOT NULL,
  options JSON,
  correct_answer VARCHAR(500) NOT NULL,
  explanation TEXT,
  difficulty VARCHAR(10) NOT NULL DEFAULT 'medium',  -- easy/medium/hard
  hint TEXT,
  time_limit INT DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  xp_reward INT NOT NULL DEFAULT 5,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_topic_active (topic_id, is_active),
  INDEX idx_difficulty (difficulty),
  FOREIGN KEY (topic_id) REFERENCES grammar_topics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 用户答题结果（单题）
CREATE TABLE IF NOT EXISTS grammar_results (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  exercise_id INT UNSIGNED NOT NULL,
  topic_id INT UNSIGNED NOT NULL,
  user_answer VARCHAR(500),
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  time_spent INT DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_topic (user_id, topic_id),
  INDEX idx_exercise (exercise_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES grammar_exercises(id) ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES grammar_topics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 用户语法进度（每主题聚合）
CREATE TABLE IF NOT EXISTS grammar_progress (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  topic_id INT UNSIGNED NOT NULL,
  exercises_completed INT NOT NULL DEFAULT 0,
  correct_count INT NOT NULL DEFAULT 0,
  accuracy DECIMAL(5,2) NOT NULL DEFAULT 0,
  last_practiced DATETIME DEFAULT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_topic (user_id, topic_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES grammar_topics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 测验会话（一次多题测验）
CREATE TABLE IF NOT EXISTS quiz_sessions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  session_id VARCHAR(64) NOT NULL,
  quiz_type VARCHAR(20) NOT NULL DEFAULT 'grammar',
  topic_id INT UNSIGNED DEFAULT NULL,
  total_questions INT NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'in_progress',
  score INT DEFAULT NULL,
  correct_count INT DEFAULT NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME DEFAULT NULL,
  UNIQUE KEY uk_session_id (session_id),
  INDEX idx_user_status (user_id, status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
