CREATE TABLE IF NOT EXISTS daily_xp_records (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  date DATE NOT NULL,
  xp_earned INT NOT NULL DEFAULT 0,
  questions INT NOT NULL DEFAULT 0,
  correct INT NOT NULL DEFAULT 0,
  words_learned INT NOT NULL DEFAULT 0,
  UNIQUE KEY uk_user_date (user_id, date),
  INDEX idx_user_date (user_id, date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
