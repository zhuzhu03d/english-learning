-- 0016_reading_ratings：reading 评分与重复提交配套 schema
-- （自 server/migrations/016_reading_ratings.sql 改写 SQLite 方言；Wave1-② 泳道）

-- 1. 文章评分表（一人一篇文章一评，可改评；user_id + passage_id 唯一）
CREATE TABLE IF NOT EXISTS passage_ratings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  passage_id INTEGER NOT NULL,
  rating INTEGER NOT NULL,
  review_text TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, passage_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_pratings_passage ON passage_ratings(passage_id);

-- 2. reading_passages 冗余评分列（POST /passages/:id/rate 回写）
ALTER TABLE reading_passages ADD COLUMN avg_rating REAL DEFAULT NULL;
ALTER TABLE reading_passages ADD COLUMN total_ratings INTEGER NOT NULL DEFAULT 0;

-- 3. reading_completions 补尝试次数列
--    （submitAnswers 的 ON CONFLICT DO UPDATE 维护它；history 端点返回它）
ALTER TABLE reading_completions ADD COLUMN attempt_count INTEGER NOT NULL DEFAULT 1;
