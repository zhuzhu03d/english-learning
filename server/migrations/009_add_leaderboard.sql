ALTER TABLE user_profiles ADD COLUMN anonymous_leaderboard TINYINT(1) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS leaderboard_snapshots (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  period_type ENUM('weekly', 'monthly', 'all_time') NOT NULL,
  period_start DATE NOT NULL,
  xp_earned INT NOT NULL DEFAULT 0,
  questions_done INT NOT NULL DEFAULT 0,
  accuracy DECIMAL(5,2) DEFAULT NULL,
  rank_position INT DEFAULT NULL,
  UNIQUE KEY uk_user_period (user_id, period_type, period_start),
  INDEX idx_period_xp (period_type, period_start, xp_earned DESC),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
