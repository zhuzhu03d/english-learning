-- 020_uploads.sql — upload 模块上线（P1 切片）
-- 表结构由 server/routes/upload.js 既有 SQL 反推（017/019 同方法论）：
--   users.avatar_url：POST /avatar 既有 UPDATE users SET avatar_url（upload.js:84）与
--     DELETE /:id 的置空回写、以及 B 代 messages/groups/social 的 u.avatar_url 读取共同反推。
--     目标表裁决：加在 users 而非 user_profiles——upload 路由 SQL 与全部 B 代 service 均按
--     users.avatar_url 书写（notification.service.js:112 也确认 users（001）无该列才 500）；
--     user_profiles 的头像位是遗留 emoji 方案（005 的 avatar_emoji），语义不同不合并。
--     不加列不可行：avatar_url 不落库则头像无法跨会话持久（登录态无处取 url），
--     且旧头像文件清理依赖 SELECT avatar_url，"纯静态方案"支撑不了本路由既有逻辑。
--   file_uploads：POST /avatar / POST /audio 的 INSERT 与 DELETE /:id 的
--     SELECT + 软删除 UPDATE 三处读写列并集反推；metadata 供 audio 的 duration JSON 写入；
--     is_deleted/deleted_at 支撑软删除（DELETE /:id 不物理删记录行）。
--   file_path 存站点相对 URL（/uploads/avatars/<文件名>），路由层 path.join(__dirname,'..')
--   还原物理路径，与 avatar_url 同口径。

ALTER TABLE users ADD COLUMN avatar_url VARCHAR(255) DEFAULT NULL;

CREATE TABLE IF NOT EXISTS file_uploads (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL,
  file_type     VARCHAR(20)  NOT NULL DEFAULT 'general',
  original_name VARCHAR(255) DEFAULT NULL,
  stored_name   VARCHAR(255) NOT NULL,
  file_path     VARCHAR(255) NOT NULL,
  file_size     INT UNSIGNED NOT NULL DEFAULT 0,
  mime_type     VARCHAR(100) DEFAULT NULL,
  metadata      TEXT         DEFAULT NULL,
  is_deleted    TINYINT(1)   NOT NULL DEFAULT 0,
  deleted_at    DATETIME     DEFAULT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_file_uploads_user (user_id),
  INDEX idx_file_uploads_user_type (user_id, file_type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
