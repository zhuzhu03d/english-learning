-- =====================================================================
-- 012_vocabulary_schema.sql
-- B-generation vocabulary module schema.
--
-- Canonical table names are derived from the ACTUAL SQL references in
-- routes/vocabulary.js, services/srs.service.js and services/search.service.js
-- (these three agree on: vocabulary / user_vocabulary_list / user_profiles /
-- learning_activities / srs_schedule). The legacy services/vocabulary.service.js
-- draft (words / user_word_list) is the inconsistent outlier and has been
-- rewritten to match this canonical schema.
-- =====================================================================

-- ---------------------------------------------------------------------
-- vocabulary: the master word dictionary (CEFR levels A1-C2)
-- Columns referenced by: routes/vocabulary.js, services/search.service.js,
-- services/srs.service.js
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vocabulary (
  id INT AUTO_INCREMENT PRIMARY KEY,
  word VARCHAR(100) NOT NULL,
  phonetic VARCHAR(150) NULL,
  part_of_speech VARCHAR(50) NULL,
  definition TEXT NULL,
  translation VARCHAR(255) NULL,
  example_sentence TEXT NULL,
  example_translation VARCHAR(255) NULL,
  level VARCHAR(10) NULL,
  category VARCHAR(50) NULL,
  difficulty INT NULL DEFAULT 1,
  frequency INT NULL DEFAULT 0,
  created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_vocabulary_word (word),
  KEY idx_vocabulary_level (level),
  KEY idx_vocabulary_category (category),
  KEY idx_vocabulary_frequency (frequency)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- user_vocabulary_list: a user's personal word list with embedded SRS state.
-- Columns referenced by routes/vocabulary.js (/mastery, /favorite, /my-list/stats)
-- and services/srs.service.js.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_vocabulary_list (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  word_id INT NOT NULL,
  mastery_level INT NULL DEFAULT 1,
  ease_factor DECIMAL(3,2) NULL DEFAULT 2.50,
  `interval` INT NULL DEFAULT 1,
  repetition_count INT NULL DEFAULT 0,
  next_review DATETIME NULL,
  review_count INT NULL DEFAULT 0,
  last_reviewed_at DATETIME NULL,
  streak INT NULL DEFAULT 0,
  last_streak_correct TINYINT NULL DEFAULT 0,
  is_favorite TINYINT NULL DEFAULT 0,
  added_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_word (user_id, word_id),
  KEY idx_uvl_user (user_id),
  KEY idx_uvl_user_next_review (user_id, next_review),
  KEY idx_uvl_user_favorite (user_id, is_favorite)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- learning_activities: generic learning event log (XP/review tracking).
-- Referenced by routes/vocabulary.js (/mastery) and other B-gen modules.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learning_activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  activity_type VARCHAR(50) NOT NULL,
  item_type VARCHAR(50) NULL,
  item_id INT NULL,
  metadata TEXT NULL,
  created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_la_user (user_id),
  KEY idx_la_user_created (user_id, created_at),
  KEY idx_la_type (activity_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- user_profiles: aggregate XP counters per user.
-- Referenced by routes/vocabulary.js and services/srs.service.js.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INT PRIMARY KEY,
  xp INT NULL DEFAULT 0,
  daily_xp_earned INT NULL DEFAULT 0,
  daily_xp_date DATE NULL,
  updated_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- srs_schedule: dedicated SRS scheduling table (SM-2).
-- Referenced by services/srs.service.js (getDueWords / submitReview).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS srs_schedule (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  word_id INT NOT NULL,
  `interval` INT NULL DEFAULT 0,
  repetition INT NULL DEFAULT 0,
  easiness_factor DECIMAL(3,2) NULL DEFAULT 2.50,
  next_review_date DATETIME NULL,
  last_reviewed_at DATETIME NULL,
  total_reviews INT NULL DEFAULT 0,
  correct_reviews INT NULL DEFAULT 0,
  last_quality INT NULL,
  created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_srs_user_word (user_id, word_id),
  KEY idx_srs_user_next (user_id, next_review_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
