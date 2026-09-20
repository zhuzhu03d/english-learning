-- 018_listening_schema.sql — listening 模块上线（P1 切片）
-- 表结构由 server/routes/listening.js 的 SQL 与服务 B 代契约反推：
-- 双内容家族（dialogue 听力对话 / script 听力短文+听写），讲者台词直接存文本列而非音频 URL
-- （浏览器 TTS 播放，无音频资产）。列名对齐路由既有 SQL：
--   listening_completions / script_completions: status/best_score/score/accuracy/last_practiced/attempts
--     （/stats 与 /history 直接引用，见 routes/listening.js）
--   script_paragraphs: script_id/paragraph_order/english_text（/dictation 取正确文本）
--   dictation_results: 路由 INSERT 的 10 列原样
-- listening_questions 为第 7 张表：/submit 判题需要题目与正确答案的存储，
-- 计划文档按路由 SQL 反推只列了 6 表，漏了题目存储；与 reading_questions 同款先例。

CREATE TABLE IF NOT EXISTS listening_dialogues (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  level VARCHAR(10) NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'daily life',
  difficulty TINYINT UNSIGNED NOT NULL DEFAULT 1,
  duration INT UNSIGNED NOT NULL DEFAULT 180,
  dialogue_lines TEXT NOT NULL,
  translation TEXT DEFAULT NULL,
  key_phrases TEXT DEFAULT NULL,
  play_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_dialogues_level (level),
  INDEX idx_dialogues_category (category),
  INDEX idx_dialogues_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS listening_scripts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  level VARCHAR(10) NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'daily life',
  difficulty TINYINT UNSIGNED NOT NULL DEFAULT 1,
  duration INT UNSIGNED NOT NULL DEFAULT 180,
  play_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_scripts_level (level),
  INDEX idx_scripts_category (category),
  INDEX idx_scripts_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS script_paragraphs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  script_id INT UNSIGNED NOT NULL,
  paragraph_order SMALLINT UNSIGNED NOT NULL,
  speaker VARCHAR(50) NOT NULL DEFAULT 'Narrator',
  english_text TEXT NOT NULL,
  cn_text TEXT DEFAULT NULL,
  UNIQUE KEY uk_script_order (script_id, paragraph_order),
  FOREIGN KEY (script_id) REFERENCES listening_scripts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- item_type 双态无法加单一外键（同 017 related_* 先例），由 service 层保证引用完整
CREATE TABLE IF NOT EXISTS listening_questions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  item_type ENUM('dialogue', 'script') NOT NULL,
  item_id INT UNSIGNED NOT NULL,
  question_text VARCHAR(500) NOT NULL,
  options TEXT NOT NULL,
  correct_index TINYINT UNSIGNED NOT NULL DEFAULT 0,
  order_index SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  INDEX idx_questions_item (item_type, item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS listening_completions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  dialogue_id INT UNSIGNED NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'completed',
  score TINYINT UNSIGNED NOT NULL DEFAULT 0,
  accuracy TINYINT UNSIGNED NOT NULL DEFAULT 0,
  attempts INT UNSIGNED NOT NULL DEFAULT 1,
  best_score TINYINT UNSIGNED NOT NULL DEFAULT 0,
  time_spent INT UNSIGNED NOT NULL DEFAULT 0,
  last_practiced DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_dialogue (user_id, dialogue_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (dialogue_id) REFERENCES listening_dialogues(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS script_completions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  script_id INT UNSIGNED NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'completed',
  score TINYINT UNSIGNED NOT NULL DEFAULT 0,
  accuracy TINYINT UNSIGNED NOT NULL DEFAULT 0,
  attempts INT UNSIGNED NOT NULL DEFAULT 1,
  best_score TINYINT UNSIGNED NOT NULL DEFAULT 0,
  time_spent INT UNSIGNED NOT NULL DEFAULT 0,
  last_practiced DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_script (user_id, script_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (script_id) REFERENCES listening_scripts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS dictation_results (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  script_id INT UNSIGNED NOT NULL,
  paragraph_index SMALLINT UNSIGNED NOT NULL,
  user_text TEXT NOT NULL,
  correct_text TEXT NOT NULL,
  accuracy TINYINT UNSIGNED NOT NULL DEFAULT 0,
  correct_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  total_words SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  time_spent INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_dictation_user_script (user_id, script_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (script_id) REFERENCES listening_scripts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
