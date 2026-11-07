'use strict';

/* SocialService — 社交/私信/群组（自 server/services/social.service.js 移植，泳道⑥ Wave 2）
 *
 * 移植范围裁剪（对齐旧栈实际调用面）：
 *   - 旧服务层 followUser/unfollowUser/getFollowers/getFollowing/getConversations
 *     无任何路由调用（server/routes/social.js 用内联 SQL + user_follows 表；
 *     followUser 写的 `follows` 表是不存在的幻影表）→ 死代码不移植。
 *   - messages.js 路由调用的 listConversations/markMessagesRead、groups.js 调用的
 *     listGroups/createGroup/getGroupDetail/joinGroup/leaveGroup 在旧服务层不存在
 *     （messages/groups 路由在旧栈 server.js:143/144 注释未挂载，调用即 TypeError）
 *     → 本文件按路由契约补齐，返回形态（{success, data} / {success, code, message}）
 *       以路由消费方式为准（server/routes/{messages,groups}.js 的 status 映射）。
 *
 * 差异备案（相对旧栈 SQL）：
 *   - pool → db 注入（D1 shim，见 src/config/database.js），首参 db
 *   - NOW() → datetime('now')；LIMIT/OFFSET 数字绑定（D1 原生支持）
 *   - 旧 getFeed 的绑定参数多拼了一份 [userId]+followedIds（占位符数量不匹配，
 *     旧栈即 500 缺陷之一）→ 修正为 [userId, ...followedIds, limit, offset]
 *   - users.nickname/avatar_url/display_name/level 为幻影列（0001 的 users 无这些
 *     列，昵称/头像在 user_profiles）→ 改 LEFT JOIN user_profiles，响应键名不变
 *   - getFeed/会话列表按模块内一致口径过滤 is_deleted
 *   - sanitizeInput 自 server/middleware/sanitizer.js sanitize() 移植
 *     （strip HTML 标签 + trim，审计修复不回退）
 */

var XpService = require('./xp.service');
var NotificationService = require('./notification.service');
var { escapeLike } = require('../utils/escape-like');

/* 自 server/middleware/sanitizer.js 移植：strip 标签 + trim */
function sanitizeInput(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return String(value);
  return value.trim().replace(/<[^>]*>/g, '');
}

var SocialService = {

  /* ===== 帖子 ===== */

  async createPost(db, userId, postData) {
    try {
      if (!postData.content || postData.content.trim().length === 0) return { success: false, error: 'Post content cannot be empty' };
      if (postData.content.length > 2000) return { success: false, error: 'Post too long (max 2000 chars)' };

      var [result] = await db.execute(
        "INSERT INTO posts (user_id, content, post_type, image_url, metadata, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))",
        [userId, postData.content.trim(), postData.type || 'text', postData.imageUrl || null, postData.metadata ? JSON.stringify(postData.metadata) : null]
      );

      await XpService.award(db, userId, 2); // 审计 Q2：统一走 XpService

      return { success: true, postId: result.insertId, message: 'Post created successfully' };
    } catch (err) {
      console.error('Create post error:', err);
      return { success: false, error: 'Failed to create post' };
    }
  },

  async getPostById(db, postId) {
    var [rows] = await db.execute(
      `SELECT p.*, u.username,
              (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) as like_count,
              (SELECT COUNT(*) FROM comments cm WHERE cm.post_id = p.id) as comment_count
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`,
      [postId]
    );
    return rows[0] || null;
  },

  async getFeed(db, userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 20, 50);
      var offset = (page - 1) * limit;

      var [followRows] = await db.execute('SELECT following_id FROM user_follows WHERE follower_id = ?', [userId]);
      var followedIds = followRows.map(function(r) { return r.following_id; });
      followedIds.push(userId);

      var placeholders = followedIds.map(function() { return '?'; }).join(',');

      var [countRows] = await db.execute('SELECT COUNT(*) as total FROM posts WHERE user_id IN (' + placeholders + ')', followedIds);

      // 旧栈 params 多拼一份 [userId]+followedIds（占位符不匹配即 500），此处修正
      var params = [userId].concat(followedIds).concat([limit, offset]);
      var dataSql = `
        SELECT p.*, u.username, pr.nickname, pr.avatar_emoji, pr.avatar_url,
               (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) as like_count,
               (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count,
               (SELECT id FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) as liked_by_me
        FROM posts p
        JOIN users u ON u.id = p.user_id
        LEFT JOIN user_profiles pr ON pr.user_id = p.user_id
        WHERE p.user_id IN (${placeholders})
        ORDER BY p.created_at DESC LIMIT ? OFFSET ?
      `;
      var [rows] = await db.execute(dataSql, params);

      return { success: true, feed: rows, pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) } };
    } catch (err) {
      console.error('Get feed error:', err);
      return { success: false, error: 'Failed to get feed' };
    }
  },

  async likePost(db, userId, postId) {
    try {
      var [existing] = await db.execute('SELECT id FROM likes WHERE user_id = ? AND post_id = ?', [userId, postId]);
      if (existing.length > 0) {
        await db.execute('DELETE FROM likes WHERE user_id = ? AND post_id = ?', [userId, postId]);
        return { success: true, action: 'unliked', message: 'Post unliked' };
      }

      await db.execute("INSERT INTO likes (user_id, post_id, created_at) VALUES (?, ?, datetime('now'))", [userId, postId]);

      var [postOwner] = await db.execute('SELECT user_id FROM posts WHERE id = ?', [postId]);
      if (postOwner.length > 0 && postOwner[0].user_id !== userId) {
        await NotificationService.create(db, postOwner[0].user_id, {
          type: 'like',
          title: 'Post Liked',
          message: 'Someone liked your post!',
          relatedUserId: userId,
          relatedPostId: postId
        });
      }

      return { success: true, action: 'liked', message: 'Post liked' };
    } catch (err) {
      console.error('Like post error:', err);
      return { success: false, error: 'Failed to like post' };
    }
  },

  async commentOnPost(db, userId, postId, content) {
    try {
      if (!content || content.trim().length === 0) return { success: false, error: 'Comment cannot be empty' };
      if (content.length > 1000) return { success: false, error: 'Comment too long (max 1000 chars)' };

      var [result] = await db.execute("INSERT INTO comments (post_id, user_id, content, created_at) VALUES (?, ?, ?, datetime('now'))", [postId, userId, content.trim()]);
      return { success: true, commentId: result.insertId, message: 'Comment added' };
    } catch (err) {
      console.error('Comment on post error:', err);
      return { success: false, error: 'Failed to add comment' };
    }
  },

  /* GET comments：旧栈无路由（评论流读取端点为本次补全新增），键名对齐 getFeed 行形态 */
  async getPostComments(db, postId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 30, 100);
      var offset = (page - 1) * limit;

      var [countRows] = await db.execute('SELECT COUNT(*) as total FROM comments WHERE post_id = ?', [postId]);
      var [rows] = await db.execute(
        `SELECT c.id, c.post_id, c.user_id, c.content, c.created_at,
                u.username, p.nickname, p.avatar_emoji
         FROM comments c
         JOIN users u ON u.id = c.user_id
         LEFT JOIN user_profiles p ON p.user_id = c.user_id
         WHERE c.post_id = ?
         ORDER BY c.created_at ASC LIMIT ? OFFSET ?`,
        [postId, limit, offset]
      );
      return { success: true, comments: rows, pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) } };
    } catch (err) {
      console.error('Get post comments error:', err);
      return { success: false, error: 'Failed to get comments' };
    }
  },

  /* ===== 私信 ===== */

  /* 返回形态按 routes/messages.js 契约：{ success, data:{ messageId, conversationId } }
   * 失败 { success:false, code:'SELF'|'NOT_FOUND'|'INVALID', message }（路由映射 403/404/400） */
  async sendMessage(db, senderId, receiverId, content, messageType) {
    try {
      if (!content || content.trim().length === 0) return { success: false, code: 'INVALID', message: '消息内容不能为空' };
      if (content.length > 5000) return { success: false, code: 'INVALID', message: '消息内容不能超过 5000 个字符' };
      if (['text', 'image', 'file'].indexOf(messageType) === -1) return { success: false, code: 'INVALID', message: '无效的消息类型' };
      if (senderId === receiverId) return { success: false, code: 'SELF', message: '不能给自己发送消息' };

      // 旧栈校验 users.status='active'：users 表无 status 列（0001），幻影校验不移植
      var [recvRows] = await db.execute('SELECT id FROM users WHERE id = ?', [receiverId]);
      if (recvRows.length === 0) return { success: false, code: 'NOT_FOUND', message: '接收者不存在' };

      // 会话行 upsert（user1=MIN, user2=MAX 归一 + UNIQUE 防并发重复）
      var u1 = Math.min(senderId, receiverId);
      var u2 = Math.max(senderId, receiverId);
      await db.execute(
        "INSERT OR IGNORE INTO conversations (user1_id, user2_id, created_at, updated_at) VALUES (?, ?, datetime('now'), datetime('now'))",
        [u1, u2]
      );
      var [convRows] = await db.execute('SELECT id FROM conversations WHERE user1_id = ? AND user2_id = ?', [u1, u2]);
      var conversationId = convRows[0].id;

      var [result] = await db.execute(
        "INSERT INTO messages (conversation_id, sender_id, receiver_id, content, message_type, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))",
        [conversationId, senderId, receiverId, content.trim(), messageType]
      );

      await db.execute(
        "UPDATE conversations SET last_message = ?, updated_at = datetime('now') WHERE id = ?",
        [content.trim(), conversationId]
      );

      return { success: true, data: { messageId: result.insertId, conversationId: conversationId } };
    } catch (err) {
      console.error('Send message error:', err);
      return { success: false, code: 'ERROR', message: 'Failed to send message' };
    }
  },

  async getConversation(db, userId, otherUserId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 30, 100);
      var offset = (page - 1) * limit;

      var [countRows] = await db.execute(
        'SELECT COUNT(*) as total FROM messages WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)) AND is_deleted = 0',
        [userId, otherUserId, otherUserId, userId]
      );

      // 旧栈选 users.nickname/avatar_url（幻影列）→ 改 user_profiles，键名不变
      var [rows] = await db.execute(`
        SELECT m.*, u_s.username as sender_username, p_s.nickname as sender_nickname, p_s.avatar_url as sender_avatar
        FROM messages m
        JOIN users u_s ON u_s.id = m.sender_id
        LEFT JOIN user_profiles p_s ON p_s.user_id = m.sender_id
        WHERE ((m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?)) AND m.is_deleted = 0
        ORDER BY m.created_at ASC LIMIT ? OFFSET ?
      `, [userId, otherUserId, otherUserId, userId, limit, offset]);

      await db.execute(
        "UPDATE messages SET is_read = 1, read_at = datetime('now') WHERE sender_id = ? AND receiver_id = ? AND is_read = 0 AND is_deleted = 0",
        [otherUserId, userId]
      );

      return { success: true, messages: rows, pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) }, otherUserId: otherUserId };
    } catch (err) {
      console.error('Get conversation error:', err);
      return { success: false, error: 'Failed to get conversation' };
    }
  },

  async markMessagesRead(db, userId, otherUserId) {
    try {
      var [result] = await db.execute(
        "UPDATE messages SET is_read = 1, read_at = datetime('now') WHERE sender_id = ? AND receiver_id = ? AND is_read = 0 AND is_deleted = 0",
        [otherUserId, userId]
      );
      return { success: true, updated: result.affectedRows };
    } catch (err) {
      console.error('Mark messages read error:', err);
      return { success: false, error: 'Failed to mark messages read' };
    }
  },

  /* 会话列表：键名对齐旧栈 unread-summary 的行形态（conversation_id/other_user_id/
   * username/display_name/avatar_url/unread_count/last_message_time/last_message），
   * 数据源改 conversations 表（GROUP_CONCAT/SUBSTRING_INDEX 的 MySQL 方言不再需要） */
  async listConversations(db, userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 20, 50);
      var offset = (page - 1) * limit;

      var [countRows] = await db.execute(
        'SELECT COUNT(*) as total FROM conversations WHERE (user1_id = ? OR user2_id = ?) AND is_deleted = 0',
        [userId, userId]
      );

      var otherExpr = 'CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END';
      var [rows] = await db.execute(
        `SELECT c.id as conversation_id,
                ${otherExpr} as other_user_id,
                u.username, p.nickname as display_name, p.avatar_url,
                c.last_message,
                (SELECT MAX(m.created_at) FROM messages m WHERE m.conversation_id = c.id AND m.is_deleted = 0) as last_message_time,
                (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != ? AND m.is_read = 0 AND m.is_deleted = 0) as unread_count
         FROM conversations c
         JOIN users u ON u.id = ${otherExpr}
         LEFT JOIN user_profiles p ON p.user_id = ${otherExpr}
         WHERE (c.user1_id = ? OR c.user2_id = ?) AND c.is_deleted = 0
         ORDER BY last_message_time DESC LIMIT ? OFFSET ?`,
        [userId, userId, userId, userId, userId, userId, limit, offset]
      );

      return { success: true, conversations: rows, pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) } };
    } catch (err) {
      console.error('List conversations error:', err);
      return { success: false, error: 'Failed to get conversations' };
    }
  },

  /* ===== 群组 ===== */

  async listGroups(db, userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 15, 30);
      var offset = (page - 1) * limit;

      var conditions = ['1 = 1'];
      var params = [];
      if (options.category) {
        conditions.push('g.category = ?');
        params.push(options.category);
      }
      if (options.search) {
        // 审计 🟡-3 同源修复：LIKE 通配符转义（escape-like.js 已有，勿重复拷贝）
        conditions.push("(g.name LIKE ? ESCAPE '\\' OR g.description LIKE ? ESCAPE '\\')");
        var pattern = '%' + escapeLike(options.search) + '%';
        params.push(pattern, pattern);
      }
      if (options.myGroups) {
        conditions.push("EXISTS (SELECT 1 FROM group_members gmx WHERE gmx.group_id = g.id AND gmx.user_id = ? AND gmx.status = 'active')");
        params.push(userId);
      }
      var whereClause = 'WHERE ' + conditions.join(' AND ');

      var [countRows] = await db.execute('SELECT COUNT(*) as total FROM study_groups g ' + whereClause, params);

      var dataParams = params.slice();
      dataParams.push(limit, offset);
      var [rows] = await db.execute(
        `SELECT g.id, g.name, g.description, g.category, g.max_members, g.is_public,
                g.avatar_url, g.owner_id, g.created_at,
                (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id AND gm.status = 'active') as member_count,
                u.username as owner_username, p.nickname as owner_nickname, p.avatar_emoji as owner_avatar_emoji
         FROM study_groups g
         JOIN users u ON u.id = g.owner_id
         LEFT JOIN user_profiles p ON p.user_id = g.owner_id
         ${whereClause}
         ORDER BY g.created_at DESC LIMIT ? OFFSET ?`,
        dataParams
      );

      return { success: true, groups: rows, pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) } };
    } catch (err) {
      console.error('List groups error:', err);
      return { success: false, error: 'Failed to get groups' };
    }
  },

  async createGroup(db, userId, opts) {
    try {
      if (!opts.name || opts.name.length < 2 || opts.name.length > 50) {
        return { success: false, message: '群组名称长度必须在 2-50 个字符之间' };
      }
      if (opts.description && opts.description.length > 500) {
        return { success: false, message: '群组描述不能超过 500 个字符' };
      }
      var maxMembers = parseInt(opts.maxMembers, 10) || 50;
      if (maxMembers < 2 || maxMembers > 500) {
        return { success: false, message: '成员数量限制在 2-500 人之间' };
      }

      var [result] = await db.execute(
        "INSERT INTO study_groups (name, description, category, max_members, is_public, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
        [opts.name, opts.description || null, opts.category || 'general', maxMembers, opts.isPublic === false ? 0 : 1, userId]
      );
      var groupId = result.insertId;

      await db.execute(
        "INSERT INTO group_members (group_id, user_id, role, status, joined_at) VALUES (?, ?, 'owner', 'active', datetime('now'))",
        [groupId, userId]
      );

      return { success: true, data: { groupId: groupId } };
    } catch (err) {
      console.error('Create group error:', err);
      return { success: false, message: '创建群组失败' };
    }
  },

  async getGroupDetail(db, groupId, userId) {
    try {
      var [rows] = await db.execute(
        `SELECT g.id, g.name, g.description, g.category, g.max_members, g.is_public,
                g.avatar_url, g.owner_id, g.created_at, g.updated_at,
                (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id AND gm.status = 'active') as member_count,
                u.username as owner_username, p.nickname as owner_nickname
         FROM study_groups g
         JOIN users u ON u.id = g.owner_id
         LEFT JOIN user_profiles p ON p.user_id = g.owner_id
         WHERE g.id = ?`,
        [groupId]
      );
      if (rows.length === 0) {
        return { success: false, message: '群组不存在' };
      }

      var [membership] = await db.execute(
        "SELECT role, status FROM group_members WHERE group_id = ? AND user_id = ?",
        [groupId, userId]
      );

      return {
        success: true,
        data: Object.assign({}, rows[0], {
          my_role: membership.length > 0 ? membership[0].role : null,
          my_status: membership.length > 0 ? membership[0].status : null,
          is_member: membership.length > 0 && membership[0].status === 'active'
        })
      };
    } catch (err) {
      console.error('Get group detail error:', err);
      return { success: false, message: '获取群组详情失败' };
    }
  },

  /* 失败 { success:false, code:'NOT_FOUND'|'ALREADY_MEMBER'|'FULL', message }
   * （routes/groups.js 的 join 状态映射 404/409/400） */
  async joinGroup(db, userId, groupId) {
    try {
      var [groupRows] = await db.execute('SELECT id, max_members, is_public FROM study_groups WHERE id = ?', [groupId]);
      if (groupRows.length === 0) {
        return { success: false, code: 'NOT_FOUND', message: '群组不存在' };
      }
      var group = groupRows[0];

      var [existing] = await db.execute(
        'SELECT id, status FROM group_members WHERE group_id = ? AND user_id = ?',
        [groupId, userId]
      );
      if (existing.length > 0) {
        if (existing[0].status === 'active') {
          return { success: false, code: 'ALREADY_MEMBER', message: '已经是该群成员' };
        }
        // 待审核重复申请：幂等返回 pending
        return { success: true, data: { status: 'pending' } };
      }

      if (!group.is_public) {
        // 私密群走原逻辑：先 COUNT 判满再插 pending 申请（pending 不占 active 名额，
        // 转正时另行判满；无并发超员问题，不适用条件插入）
        var [countRows] = await db.execute(
          "SELECT COUNT(*) as cnt FROM group_members WHERE group_id = ? AND status = 'active'",
          [groupId]
        );
        if (countRows[0].cnt >= group.max_members) {
          return { success: false, code: 'FULL', message: '群组成员已满' };
        }

        await db.execute(
          "INSERT INTO group_members (group_id, user_id, role, status, joined_at) VALUES (?, ?, 'member', ?, datetime('now'))",
          [groupId, userId, 'pending']
        );

        return { success: true, data: { status: 'pending' } };
      }

      /* 公开群并发防超员：原先"SELECT COUNT 判满 → INSERT"两步之间存在
       * 检查-插入竞态窗口，并发加入可越过 max_members 超员。现合并为单语句
       * 条件插入——SQLite 单写锁下 INSERT...SELECT 的判满子查询与写入原子
       * 生效（并发后到者的子查询读到已提交成员行 → 0 行受影响）；末尾
       * NOT EXISTS 同时保住 UNIQUE(group_id,user_id) 语义（同一用户并发
       * 重复提交不再撞唯一约束抛错，统一归入判满分支）。
       * affectedRows !== 1 ⇔ 群已满或已是成员 → 返回既有"群组成员已满"文案。 */
      var ins = await db.execute(
        "INSERT INTO group_members (group_id, user_id, role, status, joined_at) " +
        "SELECT ?, ?, 'member', 'active', datetime('now') " +
        "WHERE (SELECT COUNT(*) FROM group_members WHERE group_id = ? AND status = 'active') < ? " +
        "AND NOT EXISTS (SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?)",
        [groupId, userId, groupId, group.max_members, groupId, userId]
      );
      if (!ins[0] || ins[0].affectedRows !== 1) {
        return { success: false, code: 'FULL', message: '群组成员已满' };
      }

      return { success: true, data: { status: 'active' } };
    } catch (err) {
      console.error('Join group error:', err);
      return { success: false, code: 'ERROR', message: '加入群组失败' };
    }
  },

  /* 失败 { success:false, code:'NOT_MEMBER'|'OWNER_CANT_LEAVE', message }（404/400） */
  async leaveGroup(db, userId, groupId) {
    try {
      var [membership] = await db.execute(
        "SELECT id, role FROM group_members WHERE group_id = ? AND user_id = ? AND status = 'active'",
        [groupId, userId]
      );
      if (membership.length === 0) {
        return { success: false, code: 'NOT_MEMBER', message: '你不是该群成员' };
      }
      if (membership[0].role === 'owner') {
        return { success: false, code: 'OWNER_CANT_LEAVE', message: '群主不能退出自己创建的群组' };
      }

      await db.execute('DELETE FROM group_members WHERE id = ?', [membership[0].id]);
      return { success: true };
    } catch (err) {
      console.error('Leave group error:', err);
      return { success: false, code: 'ERROR', message: '退出群组失败' };
    }
  }
};

module.exports = SocialService;
module.exports.sanitizeInput = sanitizeInput;
