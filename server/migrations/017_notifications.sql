-- 017_notifications.sql — notifications 模块上线（P1 切片）
-- 表结构由 server/routes/notifications.js 与 server/services/notification.service.js
-- 实际读写的列反推；metadata 列供 messages/achievements 路由的 create() 对象形态
-- 写入 JSON 附件（list 端点会逐行 JSON.parse 它）。
-- related_post_id / related_achievement_id 为可空关联列，不加外键：
-- posts 表尚未建，achievements 目录表 013 已建但当前无调用方传该字段。

CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  type VARCHAR(50) NOT NULL DEFAULT 'system',
  title VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  metadata TEXT DEFAULT NULL,
  related_user_id INT UNSIGNED DEFAULT NULL,
  related_post_id INT UNSIGNED DEFAULT NULL,
  related_achievement_id INT UNSIGNED DEFAULT NULL,
  action_url VARCHAR(255) DEFAULT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_read (user_id, is_read),
  INDEX idx_user_created (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
