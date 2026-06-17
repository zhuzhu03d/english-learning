CREATE DATABASE IF NOT EXISTS english_learning
  DEFAULT CHARSET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE english_learning;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username        VARCHAR(20)  NOT NULL UNIQUE,
  password_hash   VARCHAR(128) NOT NULL,
  legacy_hash     VARCHAR(64)  DEFAULT NULL,
  legacy_salt     VARCHAR(32)  DEFAULT NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  last_login_at   DATETIME     DEFAULT NULL,
  login_attempts  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until    DATETIME     DEFAULT NULL,
  INDEX idx_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 用户配置
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id           INT UNSIGNED PRIMARY KEY,
  xp                INT          NOT NULL DEFAULT 0,
  level             SMALLINT     NOT NULL DEFAULT 1,
  streak            INT          NOT NULL DEFAULT 0,
  last_study_date   DATE         DEFAULT NULL,
  daily_xp_earned   INT          NOT NULL DEFAULT 0,
  daily_goal        INT          NOT NULL DEFAULT 20,
  daily_word_goal   INT          NOT NULL DEFAULT 10,
  daily_date        DATE         DEFAULT NULL,
  dark_mode         TINYINT(1)   NOT NULL DEFAULT 0,
  animation_enabled TINYINT(1)   NOT NULL DEFAULT 1,
  speech_rate       DECIMAL(4,2) NOT NULL DEFAULT 1.00,
  speech_accent     VARCHAR(5)   NOT NULL DEFAULT 'en-US',
  challenge_best    SMALLINT     NOT NULL DEFAULT -1,
  challenge_last_date DATE       DEFAULT NULL,
  test_level        VARCHAR(10)  DEFAULT NULL,
  glm_api_key_enc   TEXT         DEFAULT NULL,
  data_version      SMALLINT     NOT NULL DEFAULT 2,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 学习天数
CREATE TABLE IF NOT EXISTS study_days (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  study_date DATE         NOT NULL,
  UNIQUE KEY uk_user_date (user_id, study_date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 已学单词
CREATE TABLE IF NOT EXISTS learned_words (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  word       VARCHAR(100) NOT NULL,
  level      VARCHAR(20)  DEFAULT NULL,
  learned_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_word (user_id, word),
  INDEX idx_user_id (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 练习记录
CREATE TABLE IF NOT EXISTS question_records (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  type        VARCHAR(20)  DEFAULT NULL,
  word        VARCHAR(200) DEFAULT NULL,
  question    TEXT         DEFAULT NULL,
  topic       VARCHAR(50)  DEFAULT NULL,
  level       VARCHAR(20)  DEFAULT NULL,
  correct     TINYINT(1)   NOT NULL DEFAULT 0,
  xp          SMALLINT     DEFAULT NULL,
  score       SMALLINT     DEFAULT NULL,
  total       SMALLINT     DEFAULT NULL,
  similarity  DECIMAL(5,2) DEFAULT NULL,
  word_count  SMALLINT     DEFAULT NULL,
  perfect     TINYINT(1)   DEFAULT 0,
  user_answer TEXT         DEFAULT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_type (user_id, type),
  INDEX idx_user_created (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 游戏记录
CREATE TABLE IF NOT EXISTS games_played (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id   INT UNSIGNED NOT NULL,
  game_type VARCHAR(20)  NOT NULL,
  played    TINYINT(1)   NOT NULL DEFAULT 1,
  UNIQUE KEY uk_user_game (user_id, game_type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 成就
CREATE TABLE IF NOT EXISTS achievements_unlocked (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id        INT UNSIGNED NOT NULL,
  achievement_id VARCHAR(50)  NOT NULL,
  unlocked_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_achievement (user_id, achievement_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 单词统计
CREATE TABLE IF NOT EXISTS vocab_stats (
  id      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  level   VARCHAR(20)  NOT NULL,
  count   INT          NOT NULL DEFAULT 0,
  UNIQUE KEY uk_user_level (user_id, level),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 语法统计
CREATE TABLE IF NOT EXISTS grammar_stats (
  id      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  topic   VARCHAR(50)  NOT NULL,
  correct INT          NOT NULL DEFAULT 0,
  total   INT          NOT NULL DEFAULT 0,
  UNIQUE KEY uk_user_topic (user_id, topic),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 分类统计
CREATE TABLE IF NOT EXISTS category_stats (
  id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id  INT UNSIGNED NOT NULL,
  category VARCHAR(20)  NOT NULL,
  count    INT          NOT NULL DEFAULT 0,
  UNIQUE KEY uk_user_category (user_id, category),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 测试成绩
CREATE TABLE IF NOT EXISTS test_scores (
  id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id  INT UNSIGNED NOT NULL,
  section  VARCHAR(50)  NOT NULL,
  score    INT          NOT NULL DEFAULT 0,
  taken_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
