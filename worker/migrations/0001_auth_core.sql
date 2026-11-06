-- 0001_auth_core：认证核心表（自 server/migrations/001+002+003+004+005+011 的
-- 用户相关部分改写 SQLite 方言；PLAN_20261106 §二.3 映射表）
-- 差异说明：
--   * DATETIME → TEXT，默认值 datetime('now')（UTC）
--   * users.updated_at 的 ON UPDATE CURRENT_TIMESTAMP 在 SQLite 不存在，
--     需要联动更新的语句须显式 SET updated_at = datetime('now')
--   * ENUM → TEXT + CHECK
--   * VARCHAR(n) → TEXT（长度校验在应用层，路由层已承担）

-- 用户表（001 + 011 的 role 列 + 003 的 email 列）
CREATE TABLE IF NOT EXISTS users (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  username        TEXT         NOT NULL UNIQUE,
  password_hash   TEXT         NOT NULL,
  legacy_hash     TEXT         DEFAULT NULL,
  legacy_salt     TEXT         DEFAULT NULL,
  role            TEXT         NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  email           TEXT         DEFAULT NULL UNIQUE,
  email_verified  INTEGER      NOT NULL DEFAULT 0,
  created_at      TEXT         NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT         NOT NULL DEFAULT (datetime('now')),
  last_login_at   TEXT         DEFAULT NULL,
  login_attempts  INTEGER      NOT NULL DEFAULT 0,
  locked_until    TEXT         DEFAULT NULL
);

-- 用户配置（001 + 005 的昵称/头像列）
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id           INTEGER PRIMARY KEY,
  xp                INTEGER      NOT NULL DEFAULT 0,
  level             INTEGER      NOT NULL DEFAULT 1,
  streak            INTEGER      NOT NULL DEFAULT 0,
  last_study_date   TEXT         DEFAULT NULL,
  daily_xp_earned   INTEGER      NOT NULL DEFAULT 0,
  daily_goal        INTEGER      NOT NULL DEFAULT 20,
  daily_word_goal   INTEGER      NOT NULL DEFAULT 10,
  daily_date        TEXT         DEFAULT NULL,
  dark_mode         INTEGER      NOT NULL DEFAULT 0,
  animation_enabled INTEGER      NOT NULL DEFAULT 1,
  speech_rate       REAL         NOT NULL DEFAULT 1.0,
  speech_accent     TEXT         NOT NULL DEFAULT 'en-US',
  challenge_best    INTEGER      NOT NULL DEFAULT -1,
  challenge_last_date TEXT       DEFAULT NULL,
  test_level        TEXT         DEFAULT NULL,
  glm_api_key_enc   TEXT         DEFAULT NULL,
  data_version      INTEGER      NOT NULL DEFAULT 2,
  nickname          TEXT         DEFAULT NULL,
  avatar_emoji      TEXT         DEFAULT NULL,
  avatar_url        TEXT         DEFAULT NULL,
  reminder_enabled  INTEGER      NOT NULL DEFAULT 0,
  reminder_time     TEXT         DEFAULT '09:00:00',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 会话表（004；审计 H3 令牌撤销依赖此表行存在性校验）
CREATE TABLE IF NOT EXISTS user_sessions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL,
  token_hash  TEXT    NOT NULL,
  device_info TEXT    DEFAULT NULL,
  ip_address  TEXT    DEFAULT NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  last_active TEXT    NOT NULL DEFAULT (datetime('now')),
  expires_at  TEXT    NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON user_sessions(token_hash);

-- 操作日志（002）
CREATE TABLE IF NOT EXISTS operation_logs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER DEFAULT NULL,
  action     TEXT    NOT NULL,
  detail     TEXT    DEFAULT NULL,
  ip_address TEXT    DEFAULT NULL,
  user_agent TEXT    DEFAULT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_logs_user_id ON operation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_logs_action ON operation_logs(action);
CREATE INDEX IF NOT EXISTS idx_logs_created ON operation_logs(created_at);

-- 管理操作审计（011）
CREATE TABLE IF NOT EXISTS admin_actions (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id       INTEGER NOT NULL,
  target_user_id INTEGER DEFAULT NULL,
  action         TEXT    NOT NULL,
  detail         TEXT    DEFAULT NULL,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (admin_id) REFERENCES users(id),
  FOREIGN KEY (target_user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_admin_actions_admin ON admin_actions(admin_id);

-- 邮箱验证/重置令牌（003；Block 12 邮件桩激活时使用，建表先行免改迁移序号）
CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  token_hash TEXT    NOT NULL,
  type       TEXT    NOT NULL CHECK (type IN ('verify_email', 'reset_password')),
  expires_at TEXT    NOT NULL,
  used_at    TEXT    DEFAULT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_evt_user_type ON email_verification_tokens(user_id, type);
