-- 0022_study_plans：学习计划（自 server/migrations/008_add_study_plans.sql 改写
-- SQLite 方言；Wave2-泳道⑤）
-- 差异说明：
--   * INT UNSIGNED AUTO_INCREMENT → INTEGER PRIMARY KEY AUTOINCREMENT
--   * ENUM('active','completed','abandoned') → TEXT + CHECK
--   * VARCHAR(n)/DATE/DATETIME → TEXT（长度/格式校验在应用层；datetime('now') 为 UTC）
--   * TINYINT(1) → INTEGER（0/1，应用层显式写 1/0）
--   * updated_at 的 ON UPDATE CURRENT_TIMESTAMP 在 SQLite 不存在，联动更新的
--     UPDATE 语句（routes/plans.js 的进度/放弃两处）显式 SET updated_at = datetime('now')

CREATE TABLE IF NOT EXISTS study_plans (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER     NOT NULL,
  name          TEXT        NOT NULL,
  plan_type     TEXT        NOT NULL,
  target_metric TEXT        NOT NULL,
  target_value  INTEGER     NOT NULL,
  current_value INTEGER     NOT NULL DEFAULT 0,
  start_date    TEXT        NOT NULL,
  end_date      TEXT        NOT NULL,
  status        TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'abandoned')),
  created_at    TEXT        NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT        NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_user_status ON study_plans (user_id, status);

CREATE TABLE IF NOT EXISTS plan_daily_progress (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_id   INTEGER     NOT NULL,
  user_id   INTEGER     NOT NULL,
  date      TEXT        NOT NULL,
  completed INTEGER     NOT NULL DEFAULT 0,
  progress  INTEGER     NOT NULL DEFAULT 0,
  CONSTRAINT uk_plan_date UNIQUE (plan_id, date),
  FOREIGN KEY (plan_id) REFERENCES study_plans(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_user_date ON plan_daily_progress (user_id, date);
