var pool = require('../config/database');

/**
 * SocialService - Follow/unfollow, followers, feed, messages
 */
var SocialService = {

  async followUser(followerId, followingId) {
    try {
      if (followerId === followingId) return { success: false, error: 'You cannot follow yourself' };

      var [targetRows] = await pool.query('SELECT id, status FROM users WHERE id = ?', [followingId]);
      if (targetRows.length === 0) return { success: false, error: 'User not found' };
      if (targetRows[0].status !== 'active') return { success: false, error: 'Cannot follow this user' };

      var [existing] = await pool.query('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?', [followerId, followingId]);
      if (existing.length > 0) return { success: false, error: 'Already following this user' };

      await pool.query('INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, NOW())', [followerId, followingId]);

      await pool.query(
        'INSERT INTO notifications (user_id, type, title, message, related_user_id, created_at) VALUES (?, \'follow\', \'New Follower\', ?, ?, NOW())',
        [followingId, 'Someone started following you!', followerId]
      );

      return { success: true, message: 'User followed successfully' };
    } catch (err) {
      console.error('Follow user error:', err);
      return { success: false, error: 'Failed to follow user' };
    }
  },

  async unfollowUser(followerId, followingId) {
    try {
      var [result] = await pool.query('DELETE FROM follows WHERE follower_id = ? AND following_id = ?', [followerId, followingId]);
      if (result.affectedRows === 0) return { success: false, error: 'Not following this user' };
      return { success: true, message: 'Unfollowed successfully' };
    } catch (err) {
      console.error('Unfollow user error:', err);
      return { success: false, error: 'Failed to unfollow' };
    }
  },

  async getFollowers(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 20, 100);
      var offset = (page - 1) * limit;

      var [countRows] = await pool.query('SELECT COUNT(*) as total FROM follows WHERE following_id = ?', [userId]);

      var dataSql = `
        SELECT f.follower_id, f.created_at as followed_at,
               u.username, u.nickname, u.avatar_url, u.avatar_emoji, up.xp, up.level
        FROM follows f
        JOIN users u ON u.id = f.follower_id
        LEFT JOIN user_profiles up ON up.user_id = f.follower_id
        WHERE f.following_id = ?
        ORDER BY f.created_at DESC LIMIT ? OFFSET ?
      `;
      var [rows] = await pool.query(dataSql, [userId, limit, offset]);

      return { success: true, followers: rows, pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) } };
    } catch (err) {
      console.error('Get followers error:', err);
      return { success: false, error: 'Failed to get followers' };
    }
  },

  async getFollowing(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 20, 100);
      var offset = (page - 1) * limit;

      var [countRows] = await pool.query('SELECT COUNT(*) as total FROM follows WHERE follower_id = ?', [userId]);

      var dataSql = `
        SELECT f.following_id, f.created_at as followed_at,
               u.username, u.nickname, u.avatar_url, u.avatar_emoji, up.xp, up.level
        FROM follows f
        JOIN users u ON u.id = f.following_id
        LEFT JOIN user_profiles up ON up.user_id = f.following_id
        WHERE f.follower_id = ?
        ORDER BY f.created_at DESC LIMIT ? OFFSET ?
      `;
      var [rows] = await pool.query(dataSql, [userId, limit, offset]);

      return { success: true, following: rows, pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) } };
    } catch (err) {
      console.error('Get following error:', err);
      return { success: false, error: 'Failed to get following' };
    }
  },

  async createPost(userId, postData) {
    try {
      if (!postData.content || postData.content.trim().length === 0) return { success: false, error: 'Post content cannot be empty' };
      if (postData.content.length > 2000) return { success: false, error: 'Post too long (max 2000 chars)' };

      var [result] = await pool.query(
        'INSERT INTO posts (user_id, content, post_type, image_url, metadata, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [userId, postData.content.trim(), postData.type || 'text', postData.imageUrl || null, postData.metadata ? JSON.stringify(postData.metadata) : null]
      );

      await pool.query('UPDATE user_profiles SET xp = COALESCE(xp, 0) + 2 WHERE user_id = ?', [userId]);

      return { success: true, postId: result.insertId, message: 'Post created successfully' };
    } catch (err) {
      console.error('Create post error:', err);
      return { success: false, error: 'Failed to create post' };
    }
  },

  async getFeed(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 20, 50);
      var offset = (page - 1) * limit;

      var [followRows] = await pool.query('SELECT following_id FROM follows WHERE follower_id = ?', [userId]);
      var followedIds = followRows.map(function(r) { return r.following_id; });
      followedIds.push(userId);

      var placeholders = followedIds.map(function() { return '?'; }).join(',');

      var [countRows] = await pool.query(`SELECT COUNT(*) as total FROM posts WHERE user_id IN (${placeholders})`, followedIds);

      var params = [userId].concat(followedIds).concat([userId]).concat(followedIds).concat([limit, offset]);
      var dataSql = `
        SELECT p.*, u.username, u.nickname, u.avatar_url, u.avatar_emoji,
               (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) as like_count,
               (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count,
               (SELECT id FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) as liked_by_me
        FROM posts p
        JOIN users u ON u.id = p.user_id
        WHERE p.user_id IN (${placeholders})
        ORDER BY p.created_at DESC LIMIT ? OFFSET ?
      `;
      var [rows] = await pool.query(dataSql, params);

      return { success: true, feed: rows, pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) } };
    } catch (err) {
      console.error('Get feed error:', err);
      return { success: false, error: 'Failed to get feed' };
    }
  },

  async sendMessage(senderId, receiverId, content) {
    try {
      if (!content || content.trim().length === 0) return { success: false, error: 'Message cannot be empty' };
      if (content.length > 5000) return { success: false, error: 'Message too long (max 5000 chars)' };
      if (senderId === receiverId) return { success: false, error: 'Cannot send message to yourself' };

      var [recvRows] = await pool.query("SELECT id FROM users WHERE id = ? AND status = 'active'", [receiverId]);
      if (recvRows.length === 0) return { success: false, error: 'Recipient not found' };

      var [result] = await pool.query('INSERT INTO messages (sender_id, receiver_id, content, created_at) VALUES (?, ?, ?, NOW())', [senderId, receiverId, content.trim()]);

      await pool.query(
        'INSERT INTO notifications (user_id, type, title, message, related_user_id, created_at) VALUES (?, \'message\', \'New Message\', ?, ?, NOW())',
        [receiverId, 'You have a new message', senderId]
      );

      return { success: true, messageId: result.insertId, message: 'Message sent successfully' };
    } catch (err) {
      console.error('Send message error:', err);
      return { success: false, error: 'Failed to send message' };
    }
  },

  async getConversation(userId, otherUserId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 30, 100);
      var offset = (page - 1) * limit;

      var [countRows] = await pool.query(
        'SELECT COUNT(*) as total FROM messages WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))',
        [userId, otherUserId, otherUserId, userId]
      );

      var [rows] = await pool.query(`
        SELECT m.*, u_s.username as sender_username, u_s.nickname as sender_nickname, u_s.avatar_url as sender_avatar
        FROM messages m
        JOIN users u_s ON u_s.id = m.sender_id
        WHERE ((m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?))
        ORDER BY m.created_at ASC LIMIT ? OFFSET ?
      `, [userId, otherUserId, otherUserId, userId, limit, offset]);

      await pool.query(
        'UPDATE messages SET is_read = 1, read_at = NOW() WHERE sender_id = ? AND receiver_id = ? AND is_read = 0',
        [otherUserId, userId]
      );

      return { success: true, messages: rows, pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) }, otherUserId: otherUserId };
    } catch (err) {
      console.error('Get conversation error:', err);
      return { success: false, error: 'Failed to get conversation' };
    }
  },

  async getConversations(userId) {
    try {
      var sql = `
        SELECT CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END as other_user_id,
               u.username, u.nickname, u.avatar_url,
               MAX(m.created_at) as last_message_at,
               SUBSTRING_INDEX(GROUP_CONCAT(m.content ORDER BY m.created_at DESC SEPARATOR '|||'), '|||', 1) as last_message,
               (SELECT COUNT(*) FROM messages WHERE ((sender_id = ? AND receiver_id = other_user_id) OR (sender_id = other_user_id AND receiver_id = ?)) AND is_read = 0 AND sender_id != ?) as unread_count
        FROM messages m
        JOIN users u ON u.id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END
        WHERE m.sender_id = ? OR m.receiver_id = ?
        GROUP BY other_user_id ORDER BY last_message_at DESC LIMIT 50
      `;
      var [rows] = await pool.query(sql, [userId, userId, userId, userId, userId, userId, userId]);
      return { success: true, conversations: rows };
    } catch (err) {
      console.error('Get conversations error:', err);
      return { success: false, error: 'Failed to get conversations' };
    }
  },

  async likePost(userId, postId) {
    try {
      var [existing] = await pool.query('SELECT id FROM likes WHERE user_id = ? AND post_id = ?', [userId, postId]);
      if (existing.length > 0) {
        await pool.query('DELETE FROM likes WHERE user_id = ? AND post_id = ?', [userId, postId]);
        return { success: true, action: 'unliked', message: 'Post unliked' };
      }

      await pool.query('INSERT INTO likes (user_id, post_id, created_at) VALUES (?, ?, NOW())', [userId, postId]);

      var [postOwner] = await pool.query('SELECT user_id FROM posts WHERE id = ?', [postId]);
      if (postOwner.length > 0 && postOwner[0].user_id !== userId) {
        await pool.query(
          'INSERT INTO notifications (user_id, type, title, message, related_user_id, related_post_id, created_at) VALUES (?, \'like\', \'Post Liked\', ?, ?, ?, NOW())',
          [postOwner[0].user_id, 'Someone liked your post!', userId, postId]
        );
      }

      return { success: true, action: 'liked', message: 'Post liked' };
    } catch (err) {
      console.error('Like post error:', err);
      return { success: false, error: 'Failed to like post' };
    }
  },

  async commentOnPost(userId, postId, content) {
    try {
      if (!content || content.trim().length === 0) return { success: false, error: 'Comment cannot be empty' };
      if (content.length > 1000) return { success: false, error: 'Comment too long (max 1000 chars)' };

      var [result] = await pool.query('INSERT INTO comments (post_id, user_id, content, created_at) VALUES (?, ?, ?, NOW())', [postId, userId, content.trim()]);
      return { success: true, commentId: result.insertId, message: 'Comment added' };
    } catch (err) {
      console.error('Comment on post error:', err);
      return { success: false, error: 'Failed to add comment' };
    }
  }
};

module.exports = SocialService;
