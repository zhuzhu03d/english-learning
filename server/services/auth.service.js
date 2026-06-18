var pool = require('../config/database');
var bcrypt = require('bcryptjs');
var jwt = require('jsonwebtoken');
var crypto = require('crypto');

var JWT_SECRET = process.env.JWT_SECRET || 'english_learning_secret_key_2024';
var JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
var BCRYPT_ROUNDS = 12;
var MAX_LOGIN_ATTEMPTS = 5;
var LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
var PASSWORD_MIN_LENGTH = 8;
var USERNAME_MIN_LENGTH = 3;
var USERNAME_MAX_LENGTH = 30;

/**
 * AuthService - Handles all authentication and user management operations
 */
var AuthService = {

  /**
   * Register a new user with validation
   * @param {string} username - Desired username
   * @param {string} password - Plain text password
   * @param {Object} [extraData] - Optional extra data (email, nickname)
   * @returns {Object} User object without password
   */
  async register(username, password, extraData) {
    var conn;
    try {
      // Validate inputs
      var usernameValidation = this.validateUsername(username);
      if (!usernameValidation.valid) {
        return { success: false, error: usernameValidation.error };
      }

      var passwordValidation = this.validatePassword(password);
      if (!passwordValidation.valid) {
        return { success: false, error: passwordValidation.error };
      }

      // Check if username already exists
      var existingUser = await this.userExists(username);
      if (existingUser) {
        return { success: false, error: 'Username is already taken' };
      }

      // Hash the password
      var hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

      // Generate verification token
      var emailToken = crypto.randomBytes(32).toString('hex');

      conn = await pool.getConnection();
      await conn.beginTransaction();

      // Insert new user
      var insertSql = `
        INSERT INTO users (
          username, password_hash, email, nickname,
          role, email_verification_token, status,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'user', ?, 'active', NOW(), NOW())
      `;
      var insertParams = [
        username,
        hashedPassword,
        extraData && extraData.email ? extraData.email : null,
        extraData && extraData.nickname ? extraData.nickname : username,
        emailToken
      ];

      var [result] = await conn.query(insertSql, insertParams);
      var userId = result.insertId;

      // Initialize user statistics record
      var statsSql = `
        INSERT INTO user_stats (
          user_id, total_xp, current_streak, best_streak,
          total_study_time, words_learned, exercises_completed,
          reading_passages_completed, games_played, created_at
        ) VALUES (?, 0, 0, 0, 0, 0, 0, 0, 0, NOW())
      `;
      await conn.query(statsSql, [userId]);

      // Initialize user settings with defaults
      var settingsSql = `
        INSERT INTO user_settings (
          user_id, daily_goal, reminder_enabled, reminder_time,
          difficulty_level, theme, language, notifications_enabled,
          sound_enabled, auto_play, created_at
        ) VALUES (?, 20, 1, '09:00', 'intermediate',
        'light', 'en', 1, 1, 0, NOW())
      `;
      await conn.query(settingsSql, [userId]);

      await conn.commit();

      // Get the created user (without password)
      var user = await this.getUserById(userId);

      // Generate JWT token
      var token = this.generateToken(userId, username, 'user');

      return {
        success: true,
        user: user,
        token: token,
        message: 'Registration successful'
      };

    } catch (err) {
      if (conn) await conn.rollback();
      console.error('Registration error:', err);
      return { success: false, error: 'Registration failed. Please try again.' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Login with lockout protection against brute force
   * @param {string} username
   * @param {string} password
   * @param {Object} [req] - Request object for IP tracking
   * @returns {Object} Login result with user and token
   */
  async login(username, password, req) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Find user by username or email
      var sql = `
        SELECT u.*, us.failed_login_attempts, us.locked_until,
               us.last_login_attempt
        FROM users u
        LEFT JOIN user_security us ON u.id = us.user_id
        WHERE (u.username = ? OR u.email = ?) AND u.status != 'deleted'
      `;
      var [rows] = await conn.query(sql, [username, username]);

      if (rows.length === 0) {
        return { success: false, error: 'Invalid username or password' };
      }

      var user = rows[0];

      // Check if account is locked
      if (user.locked_until && new Date(user.locked_until) > new Date()) {
        var remainingTime = Math.ceil(
          (new Date(user.locked_until) - new Date()) / 60000
        );
        return {
          success: false,
          error: 'Account locked. Try again in ' + remainingTime + ' minutes.'
        };
      }

      // Verify password
      var passwordMatch = await bcrypt.compare(password, user.password_hash);

      if (!passwordMatch) {
        // Increment failed attempts
        var newAttempts = (user.failed_login_attempts || 0) + 1;
        var lockUntil = null;

        if (newAttempts >= MAX_LOGIN_ATTEMPTS) {
          lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
        }

        var updateSecuritySql = `
          INSERT INTO user_security (user_id, failed_login_attempts, locked_until,
                                     last_login_attempt, updated_at)
          VALUES (?, ?, ?, ?, NOW())
          ON DUPLICATE KEY UPDATE
            failed_login_attempts = ?,
            locked_until = ?,
            last_login_attempt = NOW(),
            updated_at = NOW()
        `;
        await conn.query(updateSecuritySql, [
          user.id, newAttempts, lockUntil, newAttempts, lockUntil
        ]);

        var remainingAttempts = MAX_LOGIN_ATTEMPTS - newAttempts;
        if (remainingAttempts > 0) {
          return {
            success: false,
            error: 'Invalid credentials. ' + remainingAttempts + ' attempts remaining.'
          };
        } else {
          return {
            success: false,
            error: 'Account locked for 15 minutes due to too many failed attempts.'
          };
        }
      }

      // Password correct - reset failed attempts and update last login
      var resetSecuritySql = `
        INSERT INTO user_security (user_id, failed_login_attempts, locked_until,
                                   last_successful_login, updated_at)
        VALUES (?, 0, NULL, NOW(), NOW())
        ON DUPLICATE KEY UPDATE
          failed_login_attempts = 0,
          locked_until = NULL,
          last_successful_login = NOW(),
          updated_at = NOW()
      `;
      await conn.query(resetSecuritySql, [user.id]);

      // Update last login timestamp on user record
      await this.updateLastLogin(user.id);

      // Create session record
      var clientIp = req && req.ip ? req.ip : null;
      var userAgent = req && req.headers ? req.headers['user-agent'] : null;
      var token = this.generateToken(user.id, user.username, user.role);

      await this.createSession(user.id, token, { ip: clientIp, userAgent: userAgent });

      // Remove sensitive fields
      delete user.password_hash;
      delete user.email_verification_token;
      delete user.password_reset_token;
      delete user.failed_login_attempts;
      delete user.locked_until;

      return {
        success: true,
        user: user,
        token: token,
        message: 'Login successful'
      };

    } catch (err) {
      console.error('Login error:', err);
      return { success: false, error: 'Login failed. Please try again.' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Change user password after verifying old password
   * @param {number} userId
   * @param {string} oldPassword
   * @param {string} newPassword
   * @returns {Object} Result of password change
   */
  async changePassword(userId, oldPassword, newPassword) {
    try {
      // Validate new password strength
      var validation = this.validatePassword(newPassword);
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      // Prevent using same password as old
      if (oldPassword === newPassword) {
        return { success: false, error: 'New password must be different from old password' };
      }

      // Get current user
      var user = await this.getUserById(userId);
      if (!user) {
        return { success: false, error: 'User not found' };
      }

      // Verify old password
      var passwordMatch = await bcrypt.compare(oldPassword, user.password_hash);
      if (!passwordMatch) {
        return { success: false, error: 'Current password is incorrect' };
      }

      // Hash new password
      var hashedNewPassword = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

      // Update password in database
      var updateSql = `
        UPDATE users
        SET password_hash = ?,
            password_changed_at = NOW(),
            updated_at = NOW()
        WHERE id = ?
      `;
      await pool.query(updateSql, [hashedNewPassword, userId]);

      // Log password change to security table
      var logSql = `
        INSERT INTO security_logs (
          user_id, action_type, action_detail,
          ip_address, user_agent, created_at
        ) VALUES (?, 'password_change', 'Password changed successfully',
                ?, ?, NOW())
      `;
      await pool.query(logSql, [
        userId,
        null, // Would come from request context
        null
      ]);

      // Invalidate all existing sessions for this user
      var invalidateSql = `
        UPDATE user_sessions SET is_valid = 0, ended_at = NOW()
        WHERE user_id = ? AND is_valid = 1
      `;
      await pool.query(invalidateSql, [userId]);

      return {
        success: true,
        message: 'Password changed successfully. Please login again.'
      };

    } catch (err) {
      console.error('Change password error:', err);
      return { success: false, error: 'Failed to change password' };
    }
  },

  /**
   * Generate JWT token for authenticated user
   * @param {number} userId
   * @param {string} username
   * @param {string} role
   * @returns {string} JWT token string
   */
  generateToken: function(userId, username, role) {
    var payload = {
      sub: userId,
      username: username,
      role: role || 'user',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) // 7 days
    };

    var token = jwt.sign(payload, JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: JWT_EXPIRES_IN
    });

    return token;
  },

  /**
   * Verify and decode a JWT token
   * @param {string} token
   * @returns {Object} Decoded payload or error
   */
  verifyToken: function(token) {
    try {
      var decoded = jwt.verify(token, JWT_SECRET, {
        algorithms: ['HS256']
      });
      return { valid: true, decoded: decoded };
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return { valid: false, error: 'Token has expired', expired: true };
      } else if (err.name === 'JsonWebTokenError') {
        return { valid: false, error: 'Invalid token' };
      } else {
        return { valid: false, error: 'Token verification failed' };
      }
    }
  },

  /**
   * Refresh an existing token
   * @param {string} oldToken
   * @returns {Object} New token result
   */
  async refreshToken(oldToken) {
    try {
      var verification = this.verifyToken(oldToken);

      if (!verification.valid) {
        return { success: false, error: verification.error };
      }

      var decoded = verification.decoded;
      var user = await this.getUserById(decoded.sub);

      if (!user || user.status !== 'active') {
        return { success: false, error: 'User not found or inactive' };
      }

      var newToken = this.generateToken(decoded.sub, decoded.username, decoded.role);

      return {
        success: true,
        token: newToken,
        message: 'Token refreshed successfully'
      };

    } catch (err) {
      console.error('Refresh token error:', err);
      return { success: false, error: 'Failed to refresh token' };
    }
  },

  /**
   * Update user's last login timestamp
   * @param {number} userId
   */
  async updateLastLogin(userId) {
    try {
      var sql = `
        UPDATE users
        SET last_login_at = NOW(),
            login_count = COALESCE(login_count, 0) + 1,
            updated_at = NOW()
        WHERE id = ?
      `;
      await pool.query(sql, [userId]);
      return true;
    } catch (err) {
      console.error('Update last login error:', err);
      return false;
    }
  },

  /**
   * Check if a username (or email) already exists in the system
   * @param {string} username
   * @returns {boolean} True if user exists
   */
  async userExists(username) {
    try {
      var sql = `
        SELECT id FROM users
        WHERE (username = ? OR email = ?) AND status != 'deleted'
        LIMIT 1
      `;
      var [rows] = await pool.query(sql, [username, username]);
      return rows.length > 0;
    } catch (err) {
      console.error('User exists check error:', err);
      return false;
    }
  },

  /**
   * Get user by ID (without sensitive fields)
   * @param {number} userId
   * @returns {Object|null} User object
   */
  async getUserById(userId) {
    try {
      var sql = `
        SELECT id, username, email, nickname, avatar_url, role, status,
               bio, birth_date, native_language, target_level,
               last_login_at, login_count, email_verified,
               created_at, updated_at
        FROM users
        WHERE id = ? AND status != 'deleted'
      `;
      var [rows] = await pool.query(sql, [userId]);

      if (rows.length === 0) {
        return null;
      }

      return rows[0];
    } catch (err) {
      console.error('Get user by ID error:', err);
      return null;
    }
  },

  /**
   * Get full user profile with stats and settings
   * @param {number} userId
   * @returns {Object} Complete user profile
   */
  async getUserProfile(userId) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Get basic user info
      var userSql = `
        SELECT id, username, email, nickname, avatar_url, role, status,
               bio, birth_date, native_language, target_level,
               last_login_at, login_count, email_verified,
               created_at, updated_at
        FROM users
        WHERE id = ? AND status != 'deleted'
      `;
      var [userRows] = await conn.query(userSql, [userId]);

      if (userRows.length === 0) {
        return { success: false, error: 'User not found' };
      }

      var user = userRows[0];

      // Get user stats
      var statsSql = `
        SELECT total_xp, level, current_streak, best_streak,
               total_study_time, words_learned, exercises_completed,
               reading_passages_completed, games_played,
               perfect_exercises, total_accuracy
        FROM user_stats
        WHERE user_id = ?
      `;
      var [statsRows] = await conn.query(statsSql, [userId]);
      user.stats = statsRows.length > 0 ? statsRows[0] : null;

      // Get user settings
      var settingsSql = `
        SELECT daily_goal, reminder_enabled, reminder_time,
               difficulty_level, theme, language,
               notifications_enabled, sound_enabled, auto_play
        FROM user_settings
        WHERE user_id = ?
      `;
      var [settingsRows] = await conn.query(settingsSql, [userId]);
      user.settings = settingsRows.length > 0 ? settingsRows[0] : null;

      // Get achievement count
      var achievementSql = `
        SELECT COUNT(*) as achievement_count
        FROM user_achievements
        WHERE user_id = ? AND unlocked_at IS NOT NULL
      `;
      var [achievementRows] = await conn.query(achievementSql, [userId]);
      user.achievementCount = achievementRows[0].achievement_count;

      // Get follower/following counts
      var socialSql = `
        SELECT
          (SELECT COUNT(*) FROM follows WHERE following_id = ?) as followers_count,
          (SELECT COUNT(*) FROM follows WHERE follower_id = ?) as following_count
      `;
      var [socialRows] = await conn.query(socialSql, [userId, userId]);
      user.followers = socialRows[0].followers_count;
      user.following = socialRows[0].following_count;

      return { success: true, profile: user };

    } catch (err) {
      console.error('Get user profile error:', err);
      return { success: false, error: 'Failed to get profile' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Update user profile information (nickname, avatar, bio, etc.)
   * @param {number} userId
   * @param {Object} data - Fields to update
   * @returns {Object} Updated user or error
   */
  async updateProfile(userId, data) {
    try {
      var allowedFields = [
        'nickname', 'avatar_url', 'bio', 'birth_date',
        'native_language', 'target_level'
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

      // Return updated user
      var updatedUser = await this.getUserById(userId);

      return {
        success: true,
        user: updatedUser,
        message: 'Profile updated successfully'
      };

    } catch (err) {
      console.error('Update profile error:', err);
      return { success: false, error: 'Failed to update profile' };
    }
  },

  /**
   * Delete user account after password verification
   * @param {number} userId
   * @param {string} password - Must verify before deletion
   * @returns {Object} Result of deletion
   */
  async deleteAccount(userId, password) {
    var conn;
    try {
      conn = await pool.getConnection();
      await conn.beginTransaction();

      // Verify password first
      var userSql = 'SELECT password_hash FROM users WHERE id = ?';
      var [userRows] = await conn.query(userSql, [userId]);

      if (userRows.length === 0) {
        return { success: false, error: 'User not found' };
      }

      var passwordMatch = await bcrypt.compare(password, userRows[0].password_hash);
      if (!passwordMatch) {
        return { success: false, error: 'Incorrect password' };
      }

      // Soft delete - mark as deleted instead of removing
      var deleteSql = `
        UPDATE users
        SET status = 'deleted',
            deleted_at = NOW(),
            username = CONCAT('deleted_', id, '_', UNIX_TIMESTAMP()),
            email = NULL,
            updated_at = NOW()
        WHERE id = ?
      `;
      await conn.query(deleteSql, [userId]);

      // Invalidate all sessions
      var sessionSql = `
        UPDATE user_sessions SET is_valid = 0, ended_at = NOW()
        WHERE user_id = ?
      `;
      await conn.query(sessionSql, [userId]);

      // Anonymize related data
      var anonymizeSql = `
        UPDATE user_stats SET user_id = -? WHERE user_id = ?;
        UPDATE user_settings SET user_id = -? WHERE user_id = ?;
        UPDATE user_word_list SET user_id = -? WHERE user_id = ?;
        UPDATE exercise_results SET user_id = -? WHERE user_id = ?;
        UPDATE reading_results SET user_id = -? WHERE user_id = ?;
        UPDATE game_results SET user_id = -? WHERE user_id = ?;
        UPDATE srs_cards SET user_id = -? WHERE user_id = ?;
        UPDATE essays SET user_id = -? WHERE user_id = ?;
        UPDATE follows SET follower_id = -? WHERE follower_id = ?;
        UPDATE follows SET following_id = -? WHERE following_id = ?;
        UPDATE notifications SET user_id = -? WHERE user_id = ?;
      `;
      await conn.query(anonymizeSql, [
        userId, userId, userId, userId, userId, userId,
        userId, userId, userId, userId, userId, userId,
        userId, userId, userId, userId, userId, userId,
        userId, userId, userId, userId, userId, userId,
        userId, userId
      ]);

      await conn.commit();

      return {
        success: true,
        message: 'Account deleted successfully'
      };

    } catch (err) {
      if (conn) await conn.rollback();
      console.error('Delete account error:', err);
      return { success: false, error: 'Failed to delete account' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Request a password reset link via email
   * @param {string} email
   * @returns {Object} Result with reset token info
   */
  async requestPasswordReset(email) {
    try {
      // Find user by email
      var sql = `
        SELECT id, username, email, status
        FROM users
        WHERE email = ? AND status = 'active'
        LIMIT 1
      `;
      var [rows] = await pool.query(sql, [email]);

      if (rows.length === 0) {
        // Don't reveal whether email exists for security
        return {
          success: true,
          message: 'If an account exists with that email, a reset link has been sent.'
        };
      }

      var user = rows[0];

      // Generate secure reset token
      var resetToken = crypto.randomBytes(32).toString('hex');
      var tokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      // Store token in database
      var updateSql = `
        UPDATE users
        SET password_reset_token = ?,
            password_reset_expires = ?,
            updated_at = NOW()
        WHERE id = ?
      `;
      await pool.query(updateSql, [resetToken, tokenExpires, user.id]);

      // Log the request
      var logSql = `
        INSERT INTO security_logs (user_id, action_type, action_detail, created_at)
        VALUES (?, 'password_reset_request', 'Password reset requested', NOW())
      `;
      await pool.query(logSql, [user.id]);

      return {
        success: true,
        message: 'If an account exists with that email, a reset link has been sent.',
        token: resetToken, // In production, this would be sent via email
        expiresAt: tokenExpires
      };

    } catch (err) {
      console.error('Request password reset error:', err);
      return { success: false, error: 'Failed to process reset request' };
    }
  },

  /**
   * Reset password using a valid reset token
   * @param {string} token - Password reset token
   * @param {string} newPassword - New password
   * @returns {Object} Result of password reset
   */
  async resetPassword(token, newPassword) {
    try {
      // Validate new password
      var validation = this.validatePassword(newPassword);
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      // Find user with valid reset token
      var sql = `
        SELECT id, username, password_reset_expires
        FROM users
        WHERE password_reset_token = ? AND status = 'active'
        LIMIT 1
      `;
      var [rows] = await pool.query(sql, [token]);

      if (rows.length === 0) {
        return { success: false, error: 'Invalid or expired reset token' };
      }

      var user = rows[0];

      // Check if token has expired
      if (new Date(user.password_reset_expires) < new Date()) {
        return { success: false, error: 'Reset token has expired. Please request a new one.' };
      }

      // Hash new password
      var hashedPassword = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

      // Update password and clear reset token
      var updateSql = `
        UPDATE users
        SET password_hash = ?,
            password_reset_token = NULL,
            password_reset_expires = NULL,
            password_changed_at = NOW(),
            updated_at = NOW()
        WHERE id = ?
      `;
      await pool.query(updateSql, [hashedPassword, user.id]);

      // Invalidate all sessions (force re-login)
      var sessionSql = `
        UPDATE user_sessions SET is_valid = 0, ended_at = NOW()
        WHERE user_id = ? AND is_valid = 1
      `;
      await pool.query(sessionSql, [user.id]);

      // Log the reset
      var logSql = `
        INSERT INTO security_logs (user_id, action_type, action_detail, created_at)
        VALUES (?, 'password_reset', 'Password was reset via token', NOW())
      `;
      await pool.query(logSql, [user.id]);

      return {
        success: true,
        message: 'Password reset successful. You can now login with your new password.'
      };

    } catch (err) {
      console.error('Reset password error:', err);
      return { success: false, error: 'Failed to reset password' };
    }
  },

  /**
   * Verify user's email address using verification token
   * @param {string} token - Email verification token
   * @returns {Object} Verification result
   */
  async verifyEmail(token) {
    try {
      var sql = `
        SELECT id, username, email, email_verified
        FROM users
        WHERE email_verification_token = ? AND status = 'active'
        LIMIT 1
      `;
      var [rows] = await pool.query(sql, [token]);

      if (rows.length === 0) {
        return { success: false, error: 'Invalid verification token' };
      }

      var user = rows[0];

      if (user.email_verified) {
        return { success: true, message: 'Email already verified' };
      }

      // Mark email as verified
      var updateSql = `
        UPDATE users
        SET email_verified = 1,
            email_verified_at = NOW(),
            email_verification_token = NULL,
            updated_at = NOW()
        WHERE id = ?
      `;
      await pool.query(updateSql, [user.id]);

      // Award XP for email verification
      var xpSql = `
        UPDATE user_stats
        SET total_xp = total_xp + 50,
            updated_at = NOW()
        WHERE user_id = ?
      `;
      await pool.query(xpSql, [user.id]);

      // Log XP award
      var xpLogSql = `
        INSERT INTO xp_transactions (user_id, amount, reason, created_at)
        VALUES (?, 50, 'email_verification', NOW())
      `;
      await pool.query(xpLogSql, [user.id]);

      return {
        success: true,
        message: 'Email verified successfully! You earned 50 XP.'
      };

    } catch (err) {
      console.error('Verify email error:', err);
      return { success: false, error: 'Failed to verify email' };
    }
  },

  /**
   * Create a session record for tracking active sessions
   * @param {number} userId
   * @param {string} token - JWT token
   * @param {Object} reqInfo - Request metadata (IP, user agent)
   * @returns {number|null} Session ID
   */
  async createSession(userId, token, reqInfo) {
    try {
      var ip = reqInfo && reqInfo.ip ? reqInfo.ip : null;
      var userAgent = reqInfo && reqInfo.userAgent ? reqInfo.userAgent : null;

      // Parse token to get expiry
      var tokenData = this.verifyToken(token);
      var expiresAt = null;
      if (tokenData.valid && tokenData.decoded && tokenData.decoded.exp) {
        expiresAt = new Date(tokenData.decoded.exp * 1000);
      } else {
        expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      }

      var sql = `
        INSERT INTO user_sessions (
          user_id, token_hash, ip_address, user_agent,
          is_valid, expires_at, created_at
        ) VALUES (?, SHA2(?, 256), ?, ?, 1, ?, NOW())
      `;

      var [result] = await pool.query(sql, [
        userId, token, ip, userAgent, expiresAt
      ]);

      return result.insertId;

    } catch (err) {
      console.error('Create session error:', err);
      return null;
    }
  },

  /**
   * Validate a session by checking token validity
   * @param {string} token
   * @returns {Object} Session validation result
   */
  async validateSession(token) {
    try {
      var sql = `
        SELECT s.*, u.status as user_status
        FROM user_sessions s
        JOIN users u ON s.user_id = u.id
        WHERE s.token_hash = SHA2(?, 256)
          AND s.is_valid = 1
          AND (s.expires_at IS NULL OR s.expires_at > NOW())
        LIMIT 1
      `;
      var [rows] = await pool.query(sql, [token]);

      if (rows.length === 0) {
        return { valid: false, error: 'Session not found or expired' };
      }

      var session = rows[0];

      if (session.user_status !== 'active') {
        return { valid: false, error: 'User account is not active' };
      }

      // Update last activity time
      var updateSql = `
        UPDATE user_sessions
        SET last_activity = NOW()
        WHERE id = ?
      `;
      await pool.query(updateSql, [session.id]);

      return { valid: true, session: session };

    } catch (err) {
      console.error('Validate session error:', err);
      return { valid: false, error: 'Session validation failed' };
    }
  },

  /**
   * Logout / destroy a specific session
   * @param {number} userId
   * @param {string} token
   * @returns {boolean} Success status
   */
  async logout(userId, token) {
    try {
      var sql = `
        UPDATE user_sessions
        SET is_valid = 0, ended_at = NOW()
        WHERE user_id = ? AND token_hash = SHA2(?, 256) AND is_valid = 1
      `;
      await pool.query(sql, [userId, token]);
      return true;
    } catch (err) {
      console.error('Logout error:', err);
      return false;
    }
  },

  /**
   * Logout from all devices/sessions
   * @param {number} userId
   * @returns {boolean} Success status
   */
  async logoutAll(userId) {
    try {
      var sql = `
        UPDATE user_sessions
        SET is_valid = 0, ended_at = NOW()
        WHERE user_id = ? AND is_valid = 1
      `;
      await pool.query(sql, [userId]);
      return true;
    } catch (err) {
      console.error('Logout all error:', err);
      return false;
    }
  },

  /**
   * Get all active sessions for a user
   * @param {number} userId
   * @returns {Array} List of active sessions
   */
  async getActiveSessions(userId) {
    try {
      var sql = `
        SELECT id, ip_address, user_agent, created_at,
               last_activity, expires_at
        FROM user_sessions
        WHERE user_id = ? AND is_valid = 1
        ORDER BY last_activity DESC
      `;
      var [rows] = await pool.query(sql, [userId]);
      return rows;
    } catch (err) {
      console.error('Get active sessions error:', err);
      return [];
    }
  },

  /**
   * Validate password strength according to security requirements
   * @param {string} password
   * @returns {Object} Validation result with valid flag and error message
   */
  validatePassword: function(password) {
    if (!password || typeof password !== 'string') {
      return { valid: false, error: 'Password is required' };
    }

    if (password.length < PASSWORD_MIN_LENGTH) {
      return {
        valid: false,
        error: 'Password must be at least ' + PASSWORD_MIN_LENGTH + ' characters long'
      };
    }

    if (password.length > 128) {
      return { valid: false, error: 'Password must be less than 128 characters' };
    }

    // Check for at least one uppercase letter
    if (!/[A-Z]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one uppercase letter' };
    }

    // Check for at least one lowercase letter
    if (!/[a-z]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one lowercase letter' };
    }

    // Check for at least one digit
    if (!/[0-9]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one number' };
    }

    // Check for at least one special character
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one special character' };
    }

    // Check for common weak passwords
    var commonPasswords = [
      'password', '12345678', 'qwerty123', 'abc12345',
      'password1', 'iloveyou', 'admin123', 'letmein',
      'welcome1', 'monkey123', 'dragon11', 'master123',
      'login123', 'hello123', 'charlie1', 'donald1',
      'whatever1', 'qwer1234', 'asdf1234', 'zxcv1234'
    ];
    var lowerPassword = password.toLowerCase();
    for (var i = 0; i < commonPasswords.length; i++) {
      if (lowerPassword.indexOf(commonPasswords[i]) !== -1) {
        return { valid: false, error: 'Password is too common. Choose something more unique.' };
      }
    }

    // Check for sequential characters (e.g., "abcd", "1234")
    if (/(?:012|123|234|345|456|567|678|789|987|876|765|654|543|432|321|210|abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|zyx|yxw|xwv|wvu|uts|tsr|srq|rqp|qpo|pon|onm|nml|mlk|lkj|kji|ihg|hgf|fed|edc|dcb|cba)/i.test(password)) {
      return { valid: false, error: 'Password must not contain sequential characters' };
    }

    // Check for repeated characters (e.g., "aaaa", "1111")
    if (/(.)\1{3,}/.test(password)) {
      return { valid: false, error: 'Password must not contain repeated characters' };
    }

    return { valid: true };
  },

  /**
   * Validate username format and availability
   * @param {string} username
   * @returns {Object} Validation result
   */
  validateUsername: function(username) {
    if (!username || typeof username !== 'string') {
      return { valid: false, error: 'Username is required' };
    }

    if (username.length < USERNAME_MIN_LENGTH) {
      return {
        valid: false,
        error: 'Username must be at least ' + USERNAME_MIN_LENGTH + ' characters long'
      };
    }

    if (username.length > USERNAME_MAX_LENGTH) {
      return {
        valid: false,
        error: 'Username must be no more than ' + USERNAME_MAX_LENGTH + ' characters long'
      };
    }

    // Only allow alphanumeric, underscore, and hyphen
    if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
      return {
        valid: false,
        error: 'Username can only contain letters, numbers, underscores, and hyphens'
      };
    }

    // Must start with a letter
    if (!/^[a-zA-Z]/.test(username)) {
      return { valid: false, error: 'Username must start with a letter' };
    }

    // Reserved usernames
    var reservedNames = [
      'admin', 'administrator', 'root', 'system', 'api',
      'support', 'help', 'info', 'news', 'blog',
      'www', 'mail', 'ftp', 'smtp', 'pop',
      'test', 'demo', 'guest', 'anonymous', 'null',
      'undefined', 'settings', 'config', 'login', 'logout',
      'register', 'signup', 'signin', 'profile', 'account',
      'password', 'email', 'user', 'users', 'moderator'
    ];
    var lowerName = username.toLowerCase();
    for (var i = 0; i < reservedNames.length; i++) {
      if (lowerName === reservedNames[i]) {
        return { valid: false, error: 'This username is reserved' };
      }
    }

    return { valid: true };
  },

  /**
   * Get user's security information (for security settings page)
   * @param {number} userId
   * @returns {Object} Security information
   */
  async getSecurityInfo(userId) {
    try {
      var sql = `
        SELECT
          us.failed_login_attempts,
          us.locked_until,
          us.last_login_attempt,
          us.last_successful_login,
          us.two_factor_enabled,
          u.password_changed_at,
          u.email_verified,
          u.email_verified_at,
          (SELECT COUNT(*) FROM user_sessions
           WHERE user_id = ? AND is_valid = 1) as active_sessions,
          (SELECT COUNT(*) FROM security_logs
           WHERE user_id = ?
           AND created_at > DATE_SUB(NOW(), INTERVAL 30 DAY)) as recent_security_events
        FROM user_security us
        JOIN users u ON us.user_id = u.id
        WHERE us.user_id = ?
      `;
      var [rows] = await pool.query(sql, [userId, userId, userId]);

      if (rows.length === 0) {
        // Return defaults if no security record exists
        return {
          failed_login_attempts: 0,
          locked_until: null,
          two_factor_enabled: false,
          active_sessions: 0,
          recent_security_events: 0
        };
      }

      return rows[0];

    } catch (err) {
      console.error('Get security info error:', err);
      return null;
    }
  },

  /**
   * Update user's email address
   * @param {number} userId
   * @param {string} newEmail
   * @param {string} password - Current password for verification
   * @returns {Object} Result of email update
   */
  async updateEmail(userId, newEmail, password) {
    try {
      // Basic email format validation
      var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(newEmail)) {
        return { success: false, error: 'Invalid email format' };
      }

      // Check if email is already in use
      var checkSql = 'SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1';
      var [checkRows] = await pool.query(checkSql, [newEmail, userId]);
      if (checkRows.length > 0) {
        return { success: false, error: 'Email is already in use by another account' };
      }

      // Verify current password
      var user = await this.getUserById(userId);
      if (!user) {
        return { success: false, error: 'User not found' };
      }

      // Need raw password hash for comparison
      var pwdSql = 'SELECT password_hash FROM users WHERE id = ?';
      var [pwdRows] = await pool.query(pwdSql, [userId]);
      if (pwdRows.length === 0) {
        return { success: false, error: 'User not found' };
      }

      var passwordMatch = await bcrypt.compare(password, pwdRows[0].password_hash);
      if (!passwordMatch) {
        return { success: false, error: 'Current password is incorrect' };
      }

      // Generate new verification token for the new email
      var verifyToken = crypto.randomBytes(32).toString('hex');

      var updateSql = `
        UPDATE users
        SET email = ?,
            email_verified = 0,
            email_verified_at = NULL,
            email_verification_token = ?,
            updated_at = NOW()
        WHERE id = ?
      `;
      await pool.query(updateSql, [newEmail, verifyToken, userId]);

      return {
        success: true,
        message: 'Email updated. Please verify your new email address.',
        verificationToken: verifyToken
      };

    } catch (err) {
      console.error('Update email error:', err);
      return { success: false, error: 'Failed to update email' };
    }
  },

  /**
   * Regenerate email verification token
   * @param {number} userId
   * @returns {Object} New token info
   */
  async regenerateVerificationToken(userId) {
    try {
      var newToken = crypto.randomBytes(32).toString('hex');
      var tokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      var sql = `
        UPDATE users
        SET email_verification_token = ?,
            updated_at = NOW()
        WHERE id = ? AND email_verified = 0
      `;
      var [result] = await pool.query(sql, [newToken, userId]);

      if (result.affectedRows === 0) {
        return { success: false, error: 'Email already verified or user not found' };
      }

      return {
        success: true,
        token: newToken,
        expiresAt: tokenExpires
      };

    } catch (err) {
      console.error('Regenerate verification token error:', err);
      return { success: false, error: 'Failed to generate new token' };
    }
  },

  /**
   * Check if a username is available (for registration form validation)
   * @param {string} username
   * @returns {Object} Availability result
   */
  async checkAvailability(username) {
    try {
      var usernameCheck = this.validateUsername(username);
      if (!usernameCheck.valid) {
        return { available: false, reason: usernameCheck.error };
      }

      var exists = await this.userExists(username);
      if (exists) {
        return { available: false, reason: 'Username is already taken' };
      }

      return { available: true };

    } catch (err) {
      console.error('Check availability error:', err);
      return { available: false, reason: 'Unable to check availability' };
    }
  },

  /**
   * Get user roles and permissions
   * @param {number} userId
   * @returns {Object} User role and permissions
   */
  async getUserRole(userId) {
    try {
      var sql = `
        SELECT u.role, r.permissions
        FROM users u
        LEFT JOIN roles r ON u.role = r.name
        WHERE u.id = ? AND u.status = 'active'
      `;
      var [rows] = await pool.query(sql, [userId]);

      if (rows.length === 0) {
        return { role: null, permissions: [] };
      }

      var row = rows[0];
      return {
        role: row.role,
        permissions: row.permissions ? JSON.parse(row.permissions) : []
      };

    } catch (err) {
      console.error('Get user role error:', err);
      return { role: null, permissions: [] };
    }
  },

  /**
   * Promote/demote user role (admin only)
   * @param {number} adminId - Admin performing the action
   * @param {number} targetId - User whose role is changing
   * @param {string} newRole - New role to assign
   * @returns {Object} Result of role change
   */
  async changeUserRole(adminId, targetId, newRole) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Verify admin has permission
      var adminSql = 'SELECT role FROM users WHERE id = ? AND status = "active"';
      var [adminRows] = await conn.query(adminSql, [adminId]);

      if (adminRows.length === 0 || adminRows[0].role !== 'admin') {
        return { success: false, error: 'Insufficient permissions' };
      }

      // Valid roles
      var validRoles = ['user', 'moderator', 'admin'];
      if (validRoles.indexOf(newRole) === -1) {
        return { success: false, error: 'Invalid role specified' };
      }

      // Cannot demote yourself
      if (adminId === targetId) {
        return { success: false, error: 'Cannot change your own role' };
      }

      // Update role
      var updateSql = `
        UPDATE users SET role = ?, updated_at = NOW() WHERE id = ?
      `;
      await conn.query(updateSql, [newRole, targetId]);

      // Log the action
      var logSql = `
        INSERT INTO admin_logs (admin_id, action, target_user_id, detail, created_at)
        VALUES (?, 'role_change', ?, CONCAT("Changed role to ", ?), NOW())
      `;
      await conn.query(logSql, [adminId, targetId, newRole]);

      return {
        success: true,
        message: 'User role updated to ' + newRole
      };

    } catch (err) {
      console.error('Change user role error:', err);
      return { success: false, error: 'Failed to change role' };
    } finally {
      if (conn) conn.release();
    }
  },

  /**
   * Ban/unban a user account (admin only)
   * @param {number} adminId
   * @param {number} targetId
   * @param {string} reason
   * @param {boolean} ban - true to ban, false to unban
   * @returns {Object} Result of ban action
   */
  async banUser(adminId, targetId, reason, ban) {
    var conn;
    try {
      conn = await pool.getConnection();

      // Verify admin
      var adminSql = 'SELECT role FROM users WHERE id = ? AND status = "active"';
      var [adminRows] = await conn.query(adminSql, [adminId]);

      if (adminRows.length === 0 || (adminRows[0].role !== 'admin' && adminRows[0].role !== 'moderator')) {
        return { success: false, error: 'Insufficient permissions' };
      }

      var newStatus = ban ? 'banned' : 'active';
      var updateSql = `
        UPDATE users
        SET status = ?, ban_reason = ?, updated_at = NOW()
        WHERE id = ?
      `;
      await conn.query(updateSql, [newStatus, ban ? reason : null, targetId]);

      // Invalidate sessions if banning
      if (ban) {
        var sessionSql = `
          UPDATE user_sessions SET is_valid = 0, ended_at = NOW()
          WHERE user_id = ? AND is_valid = 1
        `;
        await conn.query(sessionSql, [targetId]);
      }

      // Log action
      var actionType = ban ? 'ban_user' : 'unban_user';
      var logSql = `
        INSERT INTO admin_logs (admin_id, action, target_user_id, detail, created_at)
        VALUES (?, ?, ?, ?, NOW())
      `;
      await conn.query(logSql, [adminId, actionType, targetId, reason || '']);

      return {
        success: true,
        message: ban ? 'User has been banned' : 'User has been unbanned'
      };

    } catch (err) {
      console.error('Ban user error:', err);
      return { success: false, error: 'Failed to update user status' };
    } finally {
      if (conn) conn.release();
    }
  }
};

module.exports = AuthService;
