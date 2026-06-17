/**
 * Upload Routes
 * Avatar upload, audio recording upload, file deletion.
 * Target: ~100 lines
 */

var express = require('express');
var path = require('path');
var pool = require('../config/database');
var UploadService = require('../services/upload.service');
var { authenticateToken } = require('../middleware/authMiddleware');
var { apiLimiter, uploadLimiter } = require('../middleware/rateLimiter');
var multer = require('multer');
var fs = require('fs');

var router = express.Router();

// Configure storage
var uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
var storage = multer.diskStorage({
  destination: function(req, file, cb) {
    var subDir = req.body.type || 'general';
    var destPath = path.join(uploadDir, subDir);
    if (!fs.existsSync(destPath)) {
      fs.mkdirSync(destPath, { recursive: true });
    }
    cb(null, destPath);
  },
  filename: function(req, file, cb) {
    var uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    var ext = path.extname(file.originalname);
    cb(null, req.userId + '-' + uniqueSuffix + ext);
  }
});

var upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: function(req, file, cb) {
    var allowedMimes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3', 'audio/m4a', 'audio/webm'
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件格式。支持 JPG、PNG、GIF、WebP 图片和 MP3、WAV、OGG、M4A 音频格式'));
    }
  }
});

router.use(apiLimiter);

// ============================================================
// POST /avatar - Upload avatar image (rate limited)
// ============================================================
router.post('/avatar', authenticateToken, uploadLimiter, upload.single('avatar'), async function(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请选择要上传的头像文件' });
    }

    // Validate via service
    var validation = UploadService.validateImage(req.file);
    if (!validation.valid) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
      return res.status(400).json({ error: validation.error });
    }

    // Check for old avatar and delete it
    var [userRow] = await pool.execute('SELECT avatar_url FROM users WHERE id = ?', [req.userId]);
    if (userRow[0] && userRow[0].avatar_url && userRow[0].avatar_url.startsWith('/uploads/')) {
      var oldAvatarPath = path.join(__dirname, '..', userRow[0].avatar_url);
      try { fs.unlinkSync(oldAvatarPath); } catch (e) {}
    }

    // Update user avatar URL
    var relativePath = '/uploads/avatars/' + req.file.filename;
    await pool.execute('UPDATE users SET avatar_url = ?, updated_at = NOW() WHERE id = ?', [relativePath, req.userId]);

    // Record in uploads table
    await pool.execute(
      'INSERT INTO file_uploads (user_id, file_type, original_name, stored_name, file_path, file_size, mime_type, created_at) VALUES (?, "avatar", ?, ?, ?, ?, ?, NOW())',
      [req.userId, req.file.originalname, req.file.filename, relativePath, req.file.size, req.file.mimetype]
    );

    res.json({
      message: '头像上传成功',
      url: relativePath,
      filename: req.file.filename,
      size: req.file.size
    });
  } catch (err) {
    if (req.file && req.file.path) { try { fs.unlinkSync(req.file.path); } catch (e) {} }
    next(err);
  }
});

// ============================================================
// POST /audio - Upload audio recording (rate limited)
// ============================================================
router.post('/audio', authenticateToken, uploadLimiter, upload.single('audio'), async function(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请选择要上传的音频文件' });
    }

    // Validate via service
    var validation = UploadService.validateAudio(req.file);
    if (!validation.valid) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
      return res.status(400).json({ error: validation.error });
    }

    var relativePath = '/uploads/audio/' + req.file.filename;
    var duration = parseInt(req.body.duration) || 0;

    // Record upload
    var [result] = await pool.execute(
      'INSERT INTO file_uploads (user_id, file_type, original_name, stored_name, file_path, file_size, mime_type, metadata, created_at) VALUES (?, "audio", ?, ?, ?, ?, ?, ?, NOW())',
      [req.userId, req.file.originalname, req.file.filename, relativePath, req.file.size, req.file.mimetype, JSON.stringify({ duration: duration })]
    );

    res.json({
      message: '音频上传成功',
      fileId: result.insertId,
      url: relativePath,
      filename: req.file.filename,
      size: req.file.size,
      mimeType: req.file.mimetype,
      duration: duration
    });
  } catch (err) {
    if (req.file && req.file.path) { try { fs.unlinkSync(req.file.path); } catch (e) {} }
    next(err);
  }
});

// ============================================================
// DELETE /:id - Delete uploaded file (owner only)
// ============================================================
router.delete('/:id', authenticateToken, async function(req, res, next) {
  try {
    var fileId = parseInt(req.params.id);
    if (!fileId || isNaN(fileId)) {
      return res.status(400).json({ error: '无效的文件 ID' });
    }

    // Verify ownership
    var [fileCheck] = await pool.execute(
      'SELECT id, file_path, file_type, stored_name FROM file_uploads WHERE id = ? AND user_id = ?',
      [fileId, req.userId]
    );

    if (!fileCheck[0]) {
      return res.status(404).json({ error: '文件不存在或不属于当前用户' });
    }

    var fileInfo = fileCheck[0];

    // If avatar, reset user's avatar URL
    if (fileInfo.file_type === 'avatar') {
      var [userAvatar] = await pool.execute(
        'SELECT avatar_url FROM users WHERE id = ? AND avatar_url = ?',
        [req.userId, fileInfo.file_path]
      );
      if (userAvatar[0]) {
        await pool.execute('UPDATE users SET avatar_url = NULL, updated_at = NOW() WHERE id = ?', [req.userId]);
      }
    }

    // Delete physical file
    if (fileInfo.file_path) {
      var filePath = path.join(__dirname, '..', fileInfo.file_path);
      try { fs.unlinkSync(filePath); } catch (e) {}
    }

    // Soft delete in database
    await pool.execute('UPDATE file_uploads SET is_deleted = 1, deleted_at = NOW() WHERE id = ?', [fileId]);

    res.json({ message: '文件已删除', fileId: fileId });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
