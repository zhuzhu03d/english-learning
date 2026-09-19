-- 015_reading_schema.sql — reading 模块上线（P1 切片）
-- 5 张表，字段从 services/reading.service.js 反推。

-- 阅读文章
CREATE TABLE IF NOT EXISTS reading_passages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  level VARCHAR(10) NOT NULL DEFAULT 'A2',  -- CEFR A1-C2
  category VARCHAR(50) DEFAULT NULL,
  word_count INT DEFAULT 0,
  reading_time_estimate INT DEFAULT 5,  -- 预计阅读时间（分钟）
  difficulty_score DECIMAL(3,1) DEFAULT 3.0,
  topic_tags VARCHAR(255) DEFAULT NULL,
  view_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_level (level),
  INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 阅读理解题
CREATE TABLE IF NOT EXISTS reading_questions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  passage_id INT UNSIGNED NOT NULL,
  question_type VARCHAR(30) NOT NULL DEFAULT 'multiple_choice',
  question_text TEXT NOT NULL,
  options JSON,
  correct_answer VARCHAR(500) NOT NULL,
  explanation TEXT,
  order_index INT NOT NULL DEFAULT 0,
  points INT NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  INDEX idx_passage_active (passage_id, is_active),
  FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 用户答题记录
CREATE TABLE IF NOT EXISTS reading_answers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  passage_id INT UNSIGNED NOT NULL,
  question_id INT UNSIGNED NOT NULL,
  user_answer VARCHAR(500),
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  points_earned INT DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_passage (user_id, passage_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 用户完成记录（每篇文章完成一次）
CREATE TABLE IF NOT EXISTS reading_completions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  passage_id INT UNSIGNED NOT NULL,
  score INT DEFAULT NULL,
  accuracy DECIMAL(5,2) DEFAULT NULL,
  total_questions INT DEFAULT NULL,
  correct_answers INT DEFAULT NULL,
  time_spent INT DEFAULT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_passage (user_id, passage_id),
  INDEX idx_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 文章高亮词汇
CREATE TABLE IF NOT EXISTS reading_vocabulary (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  passage_id INT UNSIGNED NOT NULL,
  word VARCHAR(100) NOT NULL,
  definition TEXT,
  translation VARCHAR(200),
  position_start INT DEFAULT NULL,
  position_end INT DEFAULT NULL,
  INDEX idx_passage (passage_id),
  FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
