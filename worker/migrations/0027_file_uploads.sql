-- 0027_file_uploads.sql — Wave2-⑧ upload 迁 R2（自 server/migrations/020_uploads.sql 改写 SQLite 方言）
-- 表结构由旧栈 routes/upload.js 的 INSERT / SELECT / 软删 UPDATE 三处读写列并集反推（020 同方法论）：
--   original_name 保留客户端原始文件名（仅审计溯源用，永不参与存储键拼接）；
--   metadata 供 audio 的 duration JSON 写入；
--   is_deleted/deleted_at 支撑软删除（DELETE /:id 删 R2 对象但不物理删记录行）。
-- file_path 语义变化（URL 契约有意为之）：旧栈存静态直出路径 /uploads/avatars/<文件名>，
--   新栈存 API 直出路径 /api/upload/file/<kind>/<文件名>（R2 key = <kind>/<文件名>），
--   前端存什么用什么（url 为服务端下发值），不建 /uploads/* 静态路由。
--
-- 旧栈 020 的 ALTER TABLE users ADD COLUMN avatar_url 在此跳过：worker 0001 已把
-- avatar_url 建在 user_profiles（本仓 auth/state 路由的头像读取均按 user_profiles 书写），
-- upload 路由随 worker 栈约定写 user_profiles.avatar_url，不改 users。

CREATE TABLE IF NOT EXISTS file_uploads (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER      NOT NULL,
  file_type     TEXT         NOT NULL DEFAULT 'general',
  original_name TEXT         DEFAULT NULL,
  stored_name   TEXT         NOT NULL,
  file_path     TEXT         NOT NULL,
  file_size     INTEGER      NOT NULL DEFAULT 0,
  mime_type     TEXT         DEFAULT NULL,
  metadata      TEXT         DEFAULT NULL,
  is_deleted    INTEGER      NOT NULL DEFAULT 0,
  deleted_at    TEXT         DEFAULT NULL,
  created_at    TEXT         NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_file_uploads_user ON file_uploads(user_id);
CREATE INDEX IF NOT EXISTS idx_file_uploads_user_type ON file_uploads(user_id, file_type);
