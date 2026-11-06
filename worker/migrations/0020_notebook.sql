-- 0020_notebook.sql — 错题本（自 server/migrations/007_add_notebook.sql 翻译
-- SQLite 方言；泳道④ Wave 1。沿用旧栈目标序号 020，007 号段已被 worker 的
-- 0001/0002 状态表占用）。
-- 方言映射：AUTO_INCREMENT → INTEGER PRIMARY KEY AUTOINCREMENT；VARCHAR → TEXT；
--   TINYINT(1) → INTEGER；DATETIME → TEXT；CURRENT_TIMESTAMP → datetime('now')；
--   ENGINE/CHARSET 删；表内 INDEX 拆独立 CREATE INDEX。

CREATE TABLE IF NOT EXISTS wrong_answer_notes (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER NOT NULL,
  type            TEXT    DEFAULT NULL,
  word            TEXT    DEFAULT NULL,
  question        TEXT    DEFAULT NULL,
  topic           TEXT    DEFAULT NULL,
  level           TEXT    DEFAULT NULL,
  user_answer     TEXT    DEFAULT NULL,
  correct_answer  TEXT    DEFAULT NULL,
  review_count    INTEGER NOT NULL DEFAULT 0,
  mastered        INTEGER NOT NULL DEFAULT 0,
  first_wrong_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  last_review_at  TEXT    DEFAULT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_mastered ON wrong_answer_notes(user_id, mastered);
CREATE INDEX IF NOT EXISTS idx_user_type     ON wrong_answer_notes(user_id, type);
