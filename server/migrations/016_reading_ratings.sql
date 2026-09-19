-- 016_reading_ratings.sql — reading 模块 bug 修复配套 schema（P1 切片）
-- 015 已被 schema_migrations 记录，不可修改重放；本文件补齐 rating 与重复提交所需的对象。

-- 1. 文章评分表（一人一篇文章一评，可改评；user_id + passage_id 唯一）
CREATE TABLE IF NOT EXISTS passage_ratings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  passage_id INT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  review_text TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_passage (user_id, passage_id),
  INDEX idx_passage (passage_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. reading_passages 冗余评分列（POST /passages/:id/rate 回写）
ALTER TABLE reading_passages
  ADD COLUMN avg_rating DECIMAL(3,2) DEFAULT NULL,
  ADD COLUMN total_ratings INT UNSIGNED NOT NULL DEFAULT 0;

-- 3. reading_completions 补尝试次数控列
--    （submitAnswers 的 ON DUPLICATE KEY UPDATE 维护它；history 端点返回它）
ALTER TABLE reading_completions
  ADD COLUMN attempt_count INT UNSIGNED NOT NULL DEFAULT 1;
