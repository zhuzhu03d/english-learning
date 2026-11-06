-- 0024_social_completion.sql — 社交模块补全（泳道⑥ Wave 2）
-- 自 server/migrations/010_add_social.sql 翻译 + 补齐缺失表。
--
-- 背景（PROGRESS 在册破绽）：旧栈 /api/social 服务层引用 posts/likes/comments/
-- messages/follows 五张表，但 server/migrations 从未创建（010 只建了 user_follows
-- 与 user_profiles.profile_public），messages/groups 路由（server.js:143/144 注释
-- 未挂载）还引用 conversations/study_groups/group_members——同样无迁移。
-- 本迁移使 /api/social、/api/messages、/api/groups 全端点不再因缺表 500。
--
-- 列名以旧栈代码引用反推（server/services/social.service.js、
-- server/routes/{social,messages,groups}.js 的 SQL 所引用列），保持与服务层
-- SQL 列名一致，方言改写量最小。方言映射同 migrations/README.md：
--   INT UNSIGNED AUTO_INCREMENT → INTEGER PRIMARY KEY AUTOINCREMENT
--   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP → TEXT NOT NULL DEFAULT (datetime('now'))
--   TINYINT(1) → INTEGER；VARCHAR(n) → TEXT；表内 UNIQUE KEY/INDEX 拆独立语句

-- ===== 010_add_social.sql 翻译 =====

-- profile_public 列（010 的 ALTER TABLE；anonymous_leaderboard 已由 0021 补，勿重复）
ALTER TABLE user_profiles ADD COLUMN profile_public INTEGER NOT NULL DEFAULT 1;

-- 关注关系（010：表名即 user_follows；服务层 followUser 写的 `follows` 为幻影表
-- 且无路由调用，不建该表）
CREATE TABLE IF NOT EXISTS user_follows (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  follower_id  INTEGER NOT NULL,
  following_id INTEGER NOT NULL,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (follower_id, following_id),
  FOREIGN KEY (follower_id)  REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_follows_follower  ON user_follows (follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following ON user_follows (following_id);

-- ===== posts / likes / comments（列集 = social.service.js SQL 引用反推）=====

CREATE TABLE IF NOT EXISTS posts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  content    TEXT    NOT NULL,
  post_type  TEXT    NOT NULL DEFAULT 'text',
  image_url  TEXT    DEFAULT NULL,
  metadata   TEXT    DEFAULT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_posts_user_created ON posts (user_id, created_at);

CREATE TABLE IF NOT EXISTS likes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  post_id    INTEGER NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, post_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_likes_post ON likes (post_id);

CREATE TABLE IF NOT EXISTS comments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id    INTEGER NOT NULL,
  user_id    INTEGER NOT NULL,
  content    TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_comments_post_created ON comments (post_id, created_at);

-- ===== 私信（列集 = social.service.js + routes/messages.js SQL 引用反推）=====
-- messages.js 引用 conversations 表（user1_id/user2_id/last_message/is_deleted）
-- 与 messages.conversation_id/message_type/is_deleted/deleted_at；
-- 服务层 sendMessage 返回契约含 conversationId → 会话行由服务层 upsert 维护。
-- user1_id = MIN(双方id)、user2_id = MAX(双方id) 归一，配 UNIQUE 防重复会话。

CREATE TABLE IF NOT EXISTS conversations (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user1_id    INTEGER NOT NULL,
  user2_id    INTEGER NOT NULL,
  last_message TEXT   DEFAULT NULL,
  is_deleted  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user1_id, user2_id),
  FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_conversations_user1 ON conversations (user1_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user2 ON conversations (user2_id);

CREATE TABLE IF NOT EXISTS messages (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL,
  sender_id      INTEGER NOT NULL,
  receiver_id    INTEGER NOT NULL,
  content        TEXT    NOT NULL,
  message_type   TEXT    NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file')),
  is_read        INTEGER NOT NULL DEFAULT 0,
  read_at        TEXT    DEFAULT NULL,
  is_deleted     INTEGER NOT NULL DEFAULT 0,
  deleted_at     TEXT    DEFAULT NULL,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id)   REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_messages_conv_created ON messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_read ON messages (receiver_id, is_read);

-- ===== 群组（列集 = routes/groups.js SQL + 服务契约反推）=====

CREATE TABLE IF NOT EXISTS study_groups (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  description TEXT    DEFAULT NULL,
  category    TEXT    NOT NULL DEFAULT 'general',
  max_members INTEGER NOT NULL DEFAULT 50,
  is_public   INTEGER NOT NULL DEFAULT 1,
  avatar_url  TEXT    DEFAULT NULL,
  owner_id    INTEGER NOT NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_groups_category ON study_groups (category);
CREATE INDEX IF NOT EXISTS idx_groups_owner ON study_groups (owner_id);

-- role: owner/admin/member；status: active/pending（私密群 join 待审核）
CREATE TABLE IF NOT EXISTS group_members (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id  INTEGER NOT NULL,
  user_id   INTEGER NOT NULL,
  role      TEXT    NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  status    TEXT    NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending')),
  joined_at TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (group_id, user_id),
  FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)  REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_group_members_user ON group_members (user_id);
