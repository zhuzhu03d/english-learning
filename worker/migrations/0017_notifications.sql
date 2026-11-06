-- 0017_notifications.sql — notifications 模块上线（自 server/migrations/017_notifications.sql
-- 翻译 SQLite 方言；泳道④ Wave 1）。
-- 方言映射：INT UNSIGNED AUTO_INCREMENT → INTEGER PRIMARY KEY AUTOINCREMENT；
--   VARCHAR/TEXT → TEXT；TINYINT(1) → INTEGER；DATETIME → TEXT；
--   CURRENT_TIMESTAMP → datetime('now')；ENGINE/CHARSET 删；
--   表内 INDEX 声明拆为独立 CREATE INDEX（SQLite 不支持表内 INDEX 子句）。
-- 列集与 server/migrations/017 一致：metadata 供 messages/achievements 路由的
-- create() 对象形态写入 JSON 附件（list 端点逐行 JSON.parse 它）。
-- related_post_id / related_achievement_id 为可空关联列，不加外键（同旧栈）。

CREATE TABLE IF NOT EXISTS notifications (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id                 INTEGER NOT NULL,
  type                    TEXT    NOT NULL DEFAULT 'system',
  title                   TEXT    NOT NULL,
  message                 TEXT    NOT NULL,
  metadata                TEXT    DEFAULT NULL,
  related_user_id         INTEGER DEFAULT NULL,
  related_post_id         INTEGER DEFAULT NULL,
  related_achievement_id  INTEGER DEFAULT NULL,
  action_url              TEXT    DEFAULT NULL,
  is_read                 INTEGER NOT NULL DEFAULT 0,
  read_at                 TEXT    DEFAULT NULL,
  created_at              TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_read    ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_user_created ON notifications(user_id, created_at);
