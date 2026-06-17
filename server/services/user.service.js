var pool = require('../config/database');
var bcrypt = require('bcryptjs');
var crypto = require('crypto');

var BCRYPT_ROUNDS = 12;

/**
 * UserService - User management, profiles, avatars, settings
 */
var UserService = {

  /**
   * Get user by ID with profile data
   * @param {number} userId
   * @returns {Object|null} Full user object
   */
  async getUserById(userId) {
    try {
      var sql = `
        SELECT u.id, u.username, u.email, u.nickname, u.avatar_url,
               u.role, u.status, u.bio, u.birth_date, u.native_language,
               u.target_level, u.last_login_at, u.login_count,
               u.email_verified, u.created_at, u.updated_at,
               up.xp, up.level as user_level, up.streak,
               up.daily_goal, up.daily_word_goal, up.dark_mode,
               up.animation_enabled, up.speech_rate, up.speech_accent,
               up.nickname as profile_nickname, up.avatar_emoji
        FROM users u
        LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE u.id = ? AND u.status != 'deleted'
      `;
      var [rows] = await pool.query(sql, [userId]);
      return rows.length > 0 ? rows[0] : null;
    } catch (err) {
      console.error('Get user by ID error:', err);
      return null;
    }
  },

  /**
   * Get public user profile (for other users to view)
   * @param {number} userId - Profile owner's ID
   * @param {number} viewerId - Current logged-in user (for follow status)
   * @returns {Object} Public profile data
   */
  async getPublicProfile(userId, viewerId) {
    var conn;
    try {
      conn = await pool.getConnection();

      var sql = `
        SELECT u.id, u.username, u.nickname, u.avatar_url, u.avatar_emoji,
               u.bio, u.native_language, u.target_level, u.role,
               u.created_at as member_since,
               up.xp, up.level, up.streak,
               (SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
               (SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
               (SELECT COUNT(*) FROM learned_words lw WHERE lw.user_id = u.id) as words_learned
        FROM users u
        LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE u.id = ? AND u.status = 'active'
      `;
      var [rows] = await conn.query(sql, [userId]);

      if (rows.length === 0) {
        return { success: false, error: 'User not found' };
      }

      var profile = rows[0];

      // Check if viewer is following this user
      if (viewerId && viewerId !== userId) {
        var followSql = `
          SELECT id FROM follows WHERE follower_id = ? AND following_id = ?
        `;
        var [followRows] = await conn.query(followSql, [viewerId, userId]);
        profile.isFollowing = followRows.length > 0;
      } else {
        profile.isFollowing = null;
      }

      // Check if profile is private
      var settingsSql = `SELECT profile_public FROM user_settings WHERE user_id = ?`;
      var [settingsRows] = await conn.query(settingsSql, [userId]);
      var isPrivate = settingsRows.length > 0 && settingsRows[0].profile_public === 0;

      if (isPrivate && viewerId !== userId) {
        // Return limited info for private profiles
        return {
          success: true,
          profile: {
            id: profile.id,
            username: profile.username,
            nickname: profile.nickname,
            avatar_url: profile.avatar_url,
            avatar_emoji: profile.avatar_emoji,
            level: profile.level,
            member_since: profile.member_since,
            isPrivate: true,
            followers_count: profile.followers_count,
            following_count: profile.following_count
          }
        };
      }

      // Recent achievements (public)
      var achSql = `
        SELECT achievement_id, unlocked_at
        FROM achievements_unlocked
        WHERE user_id = ?
        ORDER BY unlocked_at DESC LIMIT 5
      `;
      var [achRows] = await conn.query(achSql, [userId]);
      profile.recentAchievements = achRows;

      return { success: true, profile: profile };

    } catch (err) {
      console.error('Get public profile error:', err);
      return { success: false, error: 'Failed to get profile' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Update user profile fields
   * @param {number} userId
   * @param {Object} data - Fields to update
   * @returns {Object} Updated user or error
   */
  async updateProfile(userId, data) {
    try {
      var allowedFields = [
        'nickname', 'avatar_url', 'bio', 'birth_date',
        'native_language', 'target_level', 'avatar_emoji'
      ];
      var updates = [];
      var params = [];

      for (var i = 0; i < allowedFields.length; i++) {
        var field = allowedFields[i];
        if (data.hasOwnProperty(field)) {
          updates.push(field + ' = ?');
          params.push(data[field]);
        }
      }

      if (updates.length === 0) {
        return { success: false, error: 'No valid fields to update' };
      }

      updates.push('updated_at = NOW()');
      params.push(userId);

      var sql = 'UPDATE users SET ' + updates.join(', ') + ' WHERE id = ?';
      await pool.query(sql, params);

      var updatedUser = await this.getUserById(userId);
      return { success: true, user: updatedUser, message: 'Profile updated successfully' };

    } catch (err) {
      console.error('Update profile error:', err);
      return { success: false, error: 'Failed to update profile' };
    }
  },

  /**
   * Update user settings/preferences
   * @param {number} userId
   * @param {Object} settings - Settings to update
   * @returns {Object} Result
   */
  async updateSettings(userId, settings) {
    try {
      var allowedSettings = [
        'daily_goal', 'daily_word_goal', 'reminder_enabled',
        'reminder_time', 'difficulty_level', 'theme',
        'language', 'notifications_enabled', 'sound_enabled',
        'auto_play', 'dark_mode', 'animation_enabled',
        'speech_rate', 'speech_accent', 'profile_public',
        'anonymous_leaderboard'
      ];
      var updates = [];
      var params = [];

      for (var i = 0; i < allowedSettings.length; i++) {
        var field = allowedSettings[i];
        if (settings.hasOwnProperty(field)) {
          updates.push(field + ' = ?');
          params.push(settings[field]);
        }
      }

      if (updates.length === 0) {
        return { success: false, error: 'No valid settings to update' };
      }

      params.push(userId);

      // Use INSERT ... ON DUPLICATE KEY UPDATE pattern
      var sql = `
        INSERT INTO user_settings (user_id, ` + updates.join(', ') + `, updated_at)
        VALUES (?, ` + updates.map(function() { return '?'; }).join(', ') + `, NOW())
        ON DUPLICATE KEY UPDATE ` + updates.join(' = ?, ') + ` = ?, updated_at = NOW()
      `;
      // Params: userId + setting values + userId + setting values again for the UPDATE clause
      var allParams = [userId].concat(params).concat([userId]).concat(params);
      await pool.query(sql, allParams);

      return { success: true, message: 'Settings updated successfully' };

    } catch (err) {
      console.error('Update settings error:', err);
      return { success: false, error: 'Failed to update settings' };
    }
  },

  /**
   * Get user settings
   * @param {number} userId
   * @returns {Object} Settings object
   */
  async getSettings(userId) {
    try {
      var sql = `
        SELECT * FROM user_settings WHERE user_id = ?
      `;
      var [rows] = await pool.query(sql, [userId]);

      if (rows.length > 0) {
        return { success: true, settings: rows[0] };
      }

      // Return defaults if no settings record exists
      return {
        success: true,
        settings: {
          daily_goal: 20,
          daily_word_goal: 10,
          reminder_enabled: 1,
          reminder_time: '09:00',
          difficulty_level: 'intermediate',
          theme: 'light',
          language: 'en',
          notifications_enabled: 1,
          sound_enabled: 1,
          auto_play: 0,
          dark_mode: 0,
          animation_enabled: 1,
          speech_rate: 1.00,
          speech_accent: 'en-US',
          profile_public: 1,
          anonymous_leaderboard: 0
        }
      };

    } catch (err) {
      console.error('Get settings error:', err);
      return { success: false, error: 'Failed to get settings' };
    }
  },

  /**
   * Upload and set user avatar
   * @param {number} userId
   * @param {string} avatarUrl - URL of uploaded avatar image
   * @returns {Object} Result
   */
  async setAvatar(userId, avatarUrl) {
    try {
      // Validate URL format
      if (!avatarUrl || typeof avatarUrl !== 'string') {
        return { success: false, error: 'Invalid avatar URL' };
      }

      // Basic URL validation
      if (!/^https?:\/\/.+/i.test(avatarUrl)) {
        return { success: false, error: 'Avatar must be a valid URL' };
      }

      // Limit URL length
      if (avatarUrl.length > 500) {
        return { success: false, error: 'Avatar URL too long' };
      }

      var sql = `
        UPDATE users SET avatar_url = ?, updated_at = NOW() WHERE id = ?
      `;
      await pool.query(sql, [avatarUrl, userId]);

      // Also update in profile if it uses avatar_emoji field differently
      await pool.execute(
        'UPDATE user_profiles SET avatar_emoji = NULL WHERE user_id = ?',
        [userId]
      );

      return {
        success: true,
        avatarUrl: avatarUrl,
        message: 'Avatar updated successfully'
      };

    } catch (err) {
      console.error('Set avatar error:', err);
      return { success: false, error: 'Failed to update avatar' };
    }
  },

  /**
   * Set emoji-based avatar
   * @param {number} userId
   * @param {string} emoji - Emoji character(s)
   * @returns {Object} Result
   */
  async setEmojiAvatar(userId, emoji) {
    try {
      if (!emoji || typeof emoji !== 'string') {
        return { success: false, error: 'Invalid emoji' };
      }
      if (emoji.length > 10) {
        return { success: false, error: 'Emoji too long (max 10 chars)' };
      }

      await pool.execute(
        'UPDATE user_profiles SET avatar_emoji = ? WHERE user_id = ?',
        [emoji, userId]
      );

      // Clear URL avatar when using emoji
      await pool.execute(
        'UPDATE users SET avatar_url = NULL, updated_at = NOW() WHERE id = ?',
        [userId]
      );

      return {
        success: true,
        emoji: emoji,
        message: 'Avatar emoji updated'
      };

    } catch (err) {
      console.error('Set emoji avatar error:', err);
      return { success: false, error: 'Failed to update avatar' };
    }
  },

  /**
   * Search users by username or nickname
   * @param {string} query - Search term
   * @param {number} limit - Max results
   * @param {number} offset - Pagination offset
   * @returns {Array} Matching users
   */
  async searchUsers(query, limit, offset) {
    try {
      var searchTerm = '%' + query + '%';
      limit = Math.min(limit || 20, 50);
      offset = offset || 0;

      var sql = `
        SELECT u.id, u.username, u.nickname, u.avatar_url, u.avatar_emoji,
               u.role, u.created_at,
               up.xp, up.level, up.streak
        FROM users u
        LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE u.status = 'active'
          AND (u.username LIKE ? OR u.nickname LIKE ?)
        ORDER BY
          CASE WHEN u.username = ? THEN 0
               WHEN u.username LIKE ? THEN 1
               ELSE 2 END,
          up.xp DESC
        LIMIT ? OFFSET ?
      `;
      var [rows] = await pool.query(sql, [
        searchTerm, searchTerm,
        query, query + '%',
        limit, offset
      ]);

      return { success: true, data: rows, count: rows.length };

    } catch (err) {
      console.error('Search users error:', err);
      return { success: false, error: 'Search failed' };
    }
  },

  /**
   * Get a list of users with pagination (admin function)
   * @param {number} page
   * @param {number} limit
   * @param {string} statusFilter
   * @param {string} roleFilter
   * @returns {Object} Paginated user list
   */
  async getUserList(page, limit, statusFilter, roleFilter) {
    try {
      page = Math.max(page || 1, 1);
      limit = Math.min(limit || 20, 100);
      var offset = (page - 1) * limit;

      var conditions = [];
      var params = [];

      if (statusFilter && ['active', 'banned', 'inactive'].indexOf(statusFilter) !== -1) {
        conditions.push('u.status = ?');
        params.push(statusFilter);
      }
      if (roleFilter && ['user', 'moderator', 'admin'].indexOf(roleFilter) !== -1) {
        conditions.push('u.role = ?');
        params.push(roleFilter);
      }

      var whereClause = conditions.length > 0
        ? 'WHERE ' + conditions.join(' AND ')
        : '';

      var countSql = 'SELECT COUNT(*) as total FROM users u ' + whereClause;
      var [countRows] = await pool.query(countSql, params);
      var total = countRows[0].total;

      var dataSql = `
        SELECT u.id, u.username, u.email, u.nickname, u.role, u.status,
               u.last_login_at, u.login_count, u.created_at,
               up.xp, up.level, up.streak
        FROM users u
        LEFT JOIN user_profiles up ON up.user_id = u.id
        ${whereClause}
        ORDER BY u.created_at DESC
        LIMIT ? OFFSET ?
      `;
      params.push(limit, offset);
      var [rows] = await pool.query(dataSql, params);

      return {
        success: true,
        data: rows,
        pagination: {
          page: page,
          limit: limit,
          total: total,
          totalPages: Math.ceil(total / limit)
        }
      };

    } catch (err) {
      console.error('Get user list error:', err);
      return { success: false, error: 'Failed to get user list' };
    }
  },

  /**
   * Change password after verifying current password
   * @param {number} userId
   * @param {string} currentPassword
   * @param {string} newPassword
   * @returns {Object} Result
   */
  async changePassword(userId, currentPassword, newPassword) {
    try {
      // Validate new password strength
      if (!newPassword || newPassword.length < 6) {
        return { success: false, error: 'New password must be at least 6 characters' };
      }
      if (newPassword.length > 128) {
        return { success: false, error: 'New password must be less than 128 characters' };
      }
      if (currentPassword === newPassword) {
        return { success: false, error: 'New password must differ from current password' };
      }

      // Get current password hash
      var [users] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [userId]);
      if (users.length === 0) {
        return { success: false, error: 'User not found' };
      }

      // Verify current password
      var match = await bcrypt.compare(currentPassword, users[0].password_hash);
      if (!match) {
        return { success: false, error: 'Current password is incorrect' };
      }

      // Hash and save new password
      var hashedNew = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
      await pool.query(
        'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
        [hashedNew, userId]
      );

      return { success: true, message: 'Password changed successfully' };

    } catch (err) {
      console.error('Change password error:', err);
      return { success: false, error: 'Failed to change password' };
    }
  },

  /**
   * Deactivate user account (soft delete)
   * @param {number} userId
   * @param {string} password - Verification password
   * @returns {Object} Result
   */
  async deactivateAccount(userId, password) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Verify password
      var [pwdRows] = await conn.query('SELECT password_hash FROM users WHERE id = ?', [userId]);
      if (pwdRows.length === 0) {
        return { success: false, error: 'User not found' };
      }

      var match = await bcrypt.compare(password, pwdRows[0].password_hash);
      if (!match) {
        return { success: false, error: 'Incorrect password' };
      }

      // Soft deactivate
      await conn.query(
        "UPDATE users SET status = 'inactive', updated_at = NOW() WHERE id = ?",
        [userId]
      );

      // Invalidate sessions
      await conn.query(
        'UPDATE user_sessions SET is_valid = 0, ended_at = NOW() WHERE user_id = ? AND is_valid = 1',
        [userId]
      );

      return { success: true, message: 'Account deactivated successfully' };

    } catch (err) {
      console.error('Deactivate account error:', err);
      return { success: false, error: 'Failed to deactivate account' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Get user activity feed (recent actions)
   * @param {number} userId
   * @param {number} limit
   * @returns {Array} Activity items
   */
  async getActivityFeed(userId, limit) {
    try {
      limit = Math.min(limit || 30, 100);

      var sql = `
        SELECT
          'question' as type, qr.word as title,
          CASE WHEN qr.correct = 1 THEN 'correct' ELSE 'incorrect' END as action,
          qr.xp, qr.created_at
        FROM question_records qr
        WHERE qr.user_id = ?

        UNION ALL

        SELECT
          'word_learned' as type, lw.word as title,
          'learned' as action,
          5 as xp, lw.learned_at as created_at
        FROM learned_words lw
        WHERE lw.user_id = ?

        UNION ALL

        SELECT
          'game' as type, gp.game_type as title,
          'played' as action,
          10 as xp, gp.created_at as created_at
        FROM games_played gp
        WHERE gp.user_id = ? AND gp.played = 1

        ORDER BY created_at DESC
        LIMIT ?
      `;
      var [rows] = await pool.query(sql, [userId, userId, userId, limit]);

      return { success: true, activities: rows };

    } catch (err) {
      console.error('Get activity feed error:', err);
      return { success: false, error: 'Failed to get activity feed' };
    }
  },

  /**
   * Update user's target learning level
   * @param {number} userId
   * @param {string} targetLevel - e.g., A1, A2, B1, B2, C1, C2
   * @returns {Object} Result
   */
  async setTargetLevel(userId, targetLevel) {
    var validLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'beginner', 'intermediate', 'advanced'];
    if (validLevels.indexOf(targetLevel) === -1) {
      return { success: false, error: 'Invalid target level' };
    }

    try {
      await pool.query(
        'UPDATE users SET target_level = ?, updated_at = NOW() WHERE id = ?',
        [targetLevel, userId]
      );
      return { success: true, targetLevel: targetLevel };
    } catch (err) {
      console.error('Set target level error:', err);
      return { success: false, error: 'Failed to update target level' };
    }
  },

  /**
   * Get user statistics summary
   * @param {number} userId
   * @returns {Object} Statistics summary
   */
  async getStatsSummary(userId) {
    var conn;
    try {
      conn = await pool.getConnection();

      var sql = `
        SELECT
          (SELECT xp FROM user_profiles WHERE user_id = ?) as total_xp,
          (SELECT level FROM user_profiles WHERE user_id = ?) as level,
          (SELECT streak FROM user_profiles WHERE user_id = ?) as streak,
          (SELECT COUNT(*) FROM learned_words WHERE user_id = ?) as total_words,
          (SELECT COUNT(*) FROM question_records WHERE user_id = ? AND correct = 1) as correct_answers,
          (SELECT COUNT(*) FROM question_records WHERE user_id = ?) as total_exercises,
          (SELECT COUNT(*) FROM achievements_unlocked WHERE user_id = ?) as achievements,
          (SELECT COUNT(DISTINCT study_date) FROM study_days WHERE user_id = ?) as study_days,
          (SELECT MAX(streak) FROM (
            SELECT @rownum := @rownum + 1 AS rank, study_date,
                   IF(@last_date IS NULL OR DATEDIFF(study_date, @last_date) = 1,
                       @streak := @streak + 1, @streak := 1) AS streak_val,
                   @last_date := study_date
            FROM study_days, (SELECT @streak := 0, @last_date := NULL, @rownum := 0) r
            WHERE user_id = ? ORDER BY study_date
          ) streak_table) as best_streak
      `;
      var params = [];
      for (var i = 0; i < 9; i++) params.push(userId);
      params.push(userId); // For best_streak subquery

      var [rows] = await conn.query(sql, params);
      var stats = rows[0];

      stats.accuracy = stats.total_exercises > 0
        ? Math.round((stats.correct_answers / stats.total_exercises) * 100)
        : 0;

      return { success: true, stats: stats };

    } catch (err) {
      console.error('Get stats summary error:', err);
      return { success: false, error: 'Failed to get stats summary' };
    } finally {
      if (conn) conn.release();
    }
  }
};

module.exports = UserService;
