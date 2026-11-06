-- 0023_leaderboard：排行榜快照表（自 server/migrations/009_add_leaderboard.sql 改写
-- SQLite 方言；Wave2-泳道⑤）
-- 差异说明：
--   * 第 1 条 ALTER 的 anonymous_leaderboard 列已由 0021_leaderboard_deps.sql 先行补齐
--     （Wave1 集成补漏，为解锁 /api/games/leaderboard），本迁移不再重复——重复
--     ADD COLUMN 会直接报 duplicate column name
--   * ENUM('weekly','monthly','all_time') → TEXT + CHECK
--   * DECIMAL(5,2) → REAL；DATE/DATETIME → TEXT
--   * 备注：leaderboard_snapshots 在旧栈同样无写入方（快照生成任务从未实现），
--     仅建表保持 schema 对齐；运行时榜单走 daily_xp_records 聚合（routes/leaderboard.js）

CREATE TABLE IF NOT EXISTS leaderboard_snapshots (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL,
  period_type    TEXT    NOT NULL CHECK (period_type IN ('weekly', 'monthly', 'all_time')),
  period_start   TEXT    NOT NULL,
  xp_earned      INTEGER NOT NULL DEFAULT 0,
  questions_done INTEGER NOT NULL DEFAULT 0,
  accuracy       REAL    DEFAULT NULL,
  rank_position  INTEGER DEFAULT NULL,
  CONSTRAINT uk_user_period UNIQUE (user_id, period_type, period_start),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_period_xp ON leaderboard_snapshots (period_type, period_start, xp_earned DESC);
