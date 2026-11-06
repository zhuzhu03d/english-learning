-- 0028_ai_usage：平台托管 AI key 的每用户每日用量（防刷限额）
-- 场景：站长配置 PLATFORM_GLM_TOKEN（glm-4-flash 免费）后，无自有 key 的
-- 登录用户可按日限额使用 AI（默认 20 次/日）；有自有 key 的走 BYO 不占额度。

CREATE TABLE IF NOT EXISTS ai_usage (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  date    TEXT    NOT NULL,
  used    INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
