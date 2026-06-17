CREATE TABLE IF NOT EXISTS wrong_answer_notes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  type VARCHAR(20) DEFAULT NULL,
  word VARCHAR(200) DEFAULT NULL,
  question TEXT DEFAULT NULL,
  topic VARCHAR(50) DEFAULT NULL,
  level VARCHAR(20) DEFAULT NULL,
  user_answer TEXT DEFAULT NULL,
  correct_answer TEXT DEFAULT NULL,
  review_count INT NOT NULL DEFAULT 0,
  mastered TINYINT(1) NOT NULL DEFAULT 0,
  first_wrong_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_review_at DATETIME DEFAULT NULL,
  INDEX idx_user_mastered (user_id, mastered),
  INDEX idx_user_type (user_id, type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
