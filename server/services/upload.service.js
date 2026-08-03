var pool = require('../config/database');
var path = require('path');
var fs = require('fs');
var fsPromises = fs.promises; // 复审 P1-new：异步写文件，避免阻塞事件循环
var crypto = require('crypto');

/**
 * UploadService - File upload handling (avatars, audio, documents)
 */
var UploadService = {

  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  ALLOWED_AUDIO_TYPES: ['audio/mpeg', 'audio/wav', 'audio/mp3', 'audio/ogg', 'audio/m4a'],
  ALLOWED_DOC_TYPES: ['application/pdf', 'text/plain', 'text/csv'],

  MAX_IMAGE_SIZE: 5 * 1024 * 1024,       // 5MB
  MAX_AUDIO_SIZE: 20 * 1024 * 1024,      // 20MB
  MAX_DOC_SIZE: 10 * 1024 * 1024,        // 10MB
  UPLOAD_DIR: path.join(__dirname, '..', 'uploads'),

  /**
   * Initialize upload directory structure
   */
  init: function() {
    var dirs = ['avatars', 'audio', 'documents', 'temp'];
    for (var i = 0; i < dirs.length; i++) {
      var dirPath = path.join(this.UPLOAD_DIR, dirs[i]);
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
    }
  },

  /**
   * Generate a unique filename
   * @param {string} originalName
   * @param {string} subDir - Subdirectory (avatars, audio, etc.)
   * @returns {Object} { filename, filepath, url }
   */
  generateFilePath(originalName, subDir) {
    var ext = path.extname(originalName).toLowerCase();
    var hash = crypto.randomBytes(16).toString('hex');
    var filename = hash + ext;
    var filepath = path.join(this.UPLOAD_DIR, subDir, filename);
    var url = '/uploads/' + subDir + '/' + filename;

    return { filename: filename, filepath: filepath, url: url };
  },

  /**
   * Validate uploaded file against type and size constraints
   * @param {Object} file - File object with mimetype, size, etc.
   * @param {string} category - 'image', 'audio', 'document'
   * @returns {Object} { valid, error }
   */
  validateFile(file, category) {
    if (!file) {
      return { valid: false, error: 'No file provided' };
    }

    switch (category) {
      case 'image':
        if (this.ALLOWED_IMAGE_TYPES.indexOf(file.mimetype) === -1) {
          return { valid: false, error: 'Invalid image type. Allowed: JPEG, PNG, GIF, WebP' };
        }
        if (file.size > this.MAX_IMAGE_SIZE) {
          return { valid: false, error: 'Image too large. Max size: 5MB' };
        }
        break;

      case 'audio':
        if (this.ALLOWED_AUDIO_TYPES.indexOf(file.mimetype) === -1) {
          return { valid: false, error: 'Invalid audio type. Allowed: MP3, WAV, OGG, M4A' };
        }
        if (file.size > this.MAX_AUDIO_SIZE) {
          return { valid: false, error: 'Audio file too large. Max size: 20MB' };
        }
        break;

      case 'document':
        if (this.ALLOWED_DOC_TYPES.indexOf(file.mimetype) === -1) {
          return { valid: false, error: 'Invalid document type. Allowed: PDF, TXT, CSV' };
        }
        if (file.size > this.MAX_DOC_SIZE) {
          return { valid: false, error: 'Document too large. Max size: 10MB' };
        }
        break;

      default:
        return { valid: false, error: 'Invalid upload category' };
    }

    return { valid: true, error: null };
  },

  /**
   * Process avatar upload
   * @param {number} userId
   * @param {Object} file - Uploaded file object
   * @returns {Object} { url, message }
   */
  async processAvatarUpload(userId, file) {
    try {
      var validation = this.validateFile(file, 'image');
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      var fileInfo = this.generateFilePath(file.originalname || 'avatar.jpg', 'avatars');

      // Write file to disk (in production, you'd stream it)
      await fsPromises.writeFile(fileInfo.filepath, file.buffer);

      // Update database
      await pool.query(
        'UPDATE users SET avatar_url = ?, updated_at = NOW() WHERE id = ?',
        [fileInfo.url, userId]
      );

      // Log the upload
      await pool.query(
        'INSERT INTO uploads (user_id, file_type, file_name, file_url, file_size, created_at) VALUES (?, \'avatar\', ?, ?, ?, NOW())',
        [userId, fileInfo.filename, fileInfo.url, file.size]
      );

      return {
        success: true,
        url: fileInfo.url,
        message: 'Avatar uploaded successfully'
      };

    } catch (err) {
      console.error('Avatar upload error:', err);
      return { success: false, error: 'Failed to upload avatar' };
    }
  },

  /**
   * Process audio recording upload (speaking practice)
   * @param {number} userId
   * @param {Object} file - Audio file
   * @param {Object} metadata - { durationSec, exerciseType }
   * @returns {Object} Result with URL
   */
  async processAudioUpload(userId, file, metadata) {
    try {
      var validation = this.validateFile(file, 'audio');
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      var fileInfo = this.generateFilePath(file.originalname || 'recording.mp3', 'audio');
      await fsPromises.writeFile(fileInfo.filepath, file.buffer);

      // Save recording record
      var sql = `
        INSERT INTO speaking_recordings (
          user_id, text, audio_url, duration_sec,
          exercise_type, language, created_at
        ) VALUES (?, '', ?, ?, ?, 'en', NOW())
      `;
      var [result] = await pool.query(sql, [
        userId, fileInfo.url, metadata.durationSec || 0,
        metadata.exerciseType || 'free_speaking'
      ]);

      return {
        success: true,
        recordingId: result.insertId,
        audioUrl: fileInfo.url,
        message: 'Audio uploaded successfully'
      };

    } catch (err) {
      console.error('Audio upload error:', err);
      return { success: false, error: 'Failed to upload audio' };
    }
  },

  /**
   * Process document upload (essay PDF, etc.)
   * @param {number} userId
   * @param {Object} file
   * @param {string} docType - Type of document
   * @returns {Object} Result
   */
  async processDocumentUpload(userId, file, docType) {
    try {
      var validation = this.validateFile(file, 'document');
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      var fileInfo = this.generateFilePath(file.originalname || 'document.pdf', 'documents');
      await fsPromises.writeFile(fileInfo.filepath, file.buffer);

      await pool.query(
        'INSERT INTO uploads (user_id, file_type, file_name, file_url, file_size, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
        [userId, docType || 'document', fileInfo.filename, fileInfo.url, file.size, JSON.stringify({ originalName: file.originalname })]
      );

      return {
        success: true,
        url: fileInfo.url,
        fileId: fileInfo.filename,
        message: 'Document uploaded successfully'
      };

    } catch (err) {
      console.error('Document upload error:', err);
      return { success: false, error: 'Failed to upload document' };
    }
  },

  /**
   * Delete an uploaded file
   * @param {number} userId
   * @param {string} fileUrl - URL of the file to delete
   * @returns {Object} Result
   */
  async deleteFile(userId, fileUrl) {
    try {
      // Verify ownership
      var [rows] = await pool.query(
        'SELECT id, file_name FROM uploads WHERE user_id = ? AND file_url = ?',
        [userId, fileUrl]
      );
      if (rows.length === 0) {
        return { success: false, error: 'File not found or access denied' };
      }

      // Delete physical file
      var filePath = path.join(__dirname, '..', 'public', fileUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      // Delete database record
      await pool.query('DELETE FROM uploads WHERE id = ?', [rows[0].id]);

      return { success: true, message: 'File deleted' };

    } catch (err) {
      console.error('Delete file error:', err);
      return { success: false, error: 'Failed to delete file' };
    }
  },

  /**
   * Get user's upload history
   * @param {number} userId
   * @param {Object} options - { page, limit, fileType }
   * @returns {Object} Paginated uploads
   */
  async getUploadHistory(userId, options) {
    try {
      var page = Math.max(options.page || 1, 1);
      var limit = Math.min(options.limit || 20, 50);
      var offset = (page - 1) * limit;
      var params = [userId];
      var whereClause = 'WHERE user_id = ?';

      if (options.fileType) {
        whereClause += ' AND file_type = ?';
        params.push(options.fileType);
      }

      var countSql = 'SELECT COUNT(*) as total FROM uploads ' + whereClause;
      var [countRows] = await pool.query(countSql, params);

      var dataSql = `SELECT id, file_type, file_name, file_url, file_size, created_at FROM uploads ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);
      var [rows] = await pool.query(dataSql, params);

      return {
        success: true, uploads: rows,
        pagination: { page: page, limit: limit, total: countRows[0].total, totalPages: Math.ceil(countRows[0].total / limit) }
      };
    } catch (err) {
      console.error('Get upload history error:', err);
      return { success: false, error: 'Failed to get upload history' };
    }
  }
};

// Initialize directories on load
UploadService.init();

module.exports = UploadService;
