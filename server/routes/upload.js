/**
 * Upload Routes
 * Avatar upload (P1 切片契约), audio recording upload, file deletion.
 *
 * P1 切片契约（POST /avatar）：
 *   - multipart/form-data，字段名 avatar，仅图片 jpg/png/webp/gif，≤5MB；
 *   - 存 server/uploads/avatars/，文件名 = 用户 id + 时间戳 + 随机数（防碰撞、可溯源归属）；
 *   - 成功返回 { success: true, url: "/uploads/avatars/<文件名>" }，url 直接可用于 <img src>
 *     （/uploads 静态直出在 server.js 挂载，不要求登录）；
 *   - 无文件 / 非图片类型 / 超限分别 400 + 中文错误信息。
 *
 * 旧实现两处硬伤修复（本切片）：
 *   - UploadService.validateImage/validateAudio 在 upload.service.js 中不存在，
 *     任何到达校验的请求都会 TypeError → 500；改用真实存在的 validateFile(file, category)。
 *   - 共享 storage 用 req.body.type 决定子目录（客户端可传 "../" 穿越写任意路径）；
 *     改为按端点固定子目录常量。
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

// 扩展名映射（服务端常量表）：文件名扩展名永远由校验后的类型映射生成，
// 不取 path.extname(originalName)——客户端文件名不可信（审计 🔴-1：.html/.svg 落盘即存储型 XSS）
var AVATAR_EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp'
};
var AUDIO_EXT_BY_MIME = {
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/m4a': '.m4a'
};

// 文件名：用户 id + 时间戳 + 随机数后缀 + 白名单扩展名，防碰撞且可溯源归属（P1 契约）
function buildStoredFilename(req, ext) {
  var uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
  return req.userId + '-' + uniqueSuffix + ext;
}

// 子目录固定为模块常量——不信任 req.body.type 指定子目录（防 ../ 目录穿越）
function makeStorage(subDir, extByMime) {
  var destPath = path.join(uploadDir, subDir);
  if (!fs.existsSync(destPath)) {
    fs.mkdirSync(destPath, { recursive: true });
  }
  return multer.diskStorage({
    destination: function(req, file, cb) {
      cb(null, destPath);
    },
    filename: function(req, file, cb) {
      cb(null, buildStoredFilename(req, extByMime[file.mimetype] || '.bin'));
    }
  });
}

// 魔数判型（审计 🔴-1）：multipart 的 mimetype 是客户端自报可伪造的，必须用文件头实证。
// 返回规范化 mime 或 null；伪造 Content-Type 的 HTML/SVG 在这里现形。
function detectImageMime(buf) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47
    && buf[4] === 0x0D && buf[5] === 0x0A && buf[6] === 0x1A && buf[7] === 0x0A) return 'image/png';
  if (buf.length >= 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'image/jpeg';
  if (buf.length >= 4 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return 'image/gif';
  if (buf.length >= 12 && buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46
    && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return 'image/webp';
  return null;
}

function detectAudioMime(buf) {
  if (buf.length >= 4 && buf[0] === 0x4F && buf[1] === 0x67 && buf[2] === 0x67 && buf[3] === 0x53) return 'audio/ogg';
  if (buf.length >= 12 && buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46
    && buf[8] === 0x57 && buf[9] === 0x41 && buf[10] === 0x56 && buf[11] === 0x45) return 'audio/wav';
  if (buf.length >= 3 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return 'audio/mpeg';
  if (buf.length >= 2 && buf[0] === 0xFF && (buf[1] & 0xE0) === 0xE0) return 'audio/mpeg';
  if (buf.length >= 8 && buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) return 'audio/m4a';
  return null;
}

// 落盘后实证文件头与声明的 mimetype 同族（别名归一后比对扩展），不符即删文件拒收
function verifyMagicBytes(req, file, extByMime, detectFn) {
  var header = fs.readFileSync(file.path);
  var realMime = detectFn(header);
  var ok = realMime !== null && extByMime[realMime] === extByMime[file.mimetype];
  if (!ok) {
    try { fs.unlinkSync(file.path); } catch (e) { /* 文件可能已不存在，清理失败可容忍 */ }
    return false;
  }
  return true;
}

/**
 * multer 中间件包装：把 multer 的错误统一映射（P1 契约）：
 *   - LIMIT_FILE_SIZE → oversizeMessage；
 *   - 其余 MulterError（字段名不符等）→ 固定中文提示；
 *   - fileFilter 业务校验错误（带 isClientError 标记的中文消息）→ 原样 400 返回；
 *   - 非 MulterError 的未知异常 → next(err) 交 errorHandler（审计 🟡-14：
 *     系统错误消息含路径等细节，不再 400 直返客户端）。
 */
function clientError(message) {
  var err = new Error(message);
  err.isClientError = true;
  return err;
}

function makeUploadMiddleware(multerInstance, fieldName, oversizeMessage) {
  return function(req, res, next) {
    multerInstance.single(fieldName)(req, res, function(err) {
      if (!err) {
        next();
        return;
      }
      if (err instanceof multer.MulterError) {
        var message = err.code === 'LIMIT_FILE_SIZE'
          ? oversizeMessage
          : '上传字段名必须为 ' + fieldName;
        return res.status(400).json({ error: message });
      }
      if (err && err.isClientError) {
        return res.status(400).json({ error: err.message });
      }
      return next(err);
    });
  };
}

// 头像：仅图片 jpg/png/webp/gif，≤5MB，存 uploads/avatars/（P1 契约 §1）
var AVATAR_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
var avatarUpload = multer({
  storage: makeStorage('avatars', AVATAR_EXT_BY_MIME),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function(req, file, cb) {
    if (AVATAR_IMAGE_MIMES.indexOf(file.mimetype) !== -1) {
      cb(null, true);
      return;
    }
    cb(clientError('仅支持 JPG、PNG、WebP、GIF 图片格式'));
  }
});
var avatarMiddleware = makeUploadMiddleware(avatarUpload, 'avatar', '头像文件大小不能超过 5MB');

// 音频：10MB + 音频白名单（与 UploadService.ALLOWED_AUDIO_TYPES 对齐）
var AUDIO_MIMES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a'];
var audioUpload = multer({
  storage: makeStorage('audio', AUDIO_EXT_BY_MIME),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: function(req, file, cb) {
    if (AUDIO_MIMES.indexOf(file.mimetype) !== -1) {
      cb(null, true);
      return;
    }
    cb(clientError('仅支持 MP3、WAV、OGG、M4A 音频格式'));
  }
});
var audioMiddleware = makeUploadMiddleware(audioUpload, 'audio', '音频文件大小不能超过 10MB');

router.use(apiLimiter);

// ============================================================
// POST /avatar - Upload avatar image (rate limited)
// ============================================================
router.post('/avatar', authenticateToken, uploadLimiter, avatarMiddleware, async function(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请选择要上传的头像文件' });
    }

    // 魔数实证（审计 🔴-1）：伪造 Content-Type 的 HTML/SVG 在此现形，拒收并清理落盘文件
    if (!verifyMagicBytes(req, req.file, AVATAR_EXT_BY_MIME, detectImageMime)) {
      return res.status(400).json({ error: '文件内容不是有效的图片' });
    }

    // Check for old avatar and delete it（旧头像文件不清理会无限堆积）
    var [userRow] = await pool.execute('SELECT avatar_url FROM users WHERE id = ?', [req.userId]);
    if (userRow[0] && userRow[0].avatar_url && userRow[0].avatar_url.startsWith('/uploads/')) {
      var oldAvatarPath = path.join(__dirname, '..', userRow[0].avatar_url);
      try { fs.unlinkSync(oldAvatarPath); } catch (e) { /* 文件可能已不存在，清理失败可容忍 */ }
    }

    // Update user avatar URL（020_uploads：users.avatar_url + file_uploads 表）
    var relativePath = '/uploads/avatars/' + req.file.filename;
    await pool.execute('UPDATE users SET avatar_url = ?, updated_at = NOW() WHERE id = ?', [relativePath, req.userId]);

    // Record in uploads table
    await pool.execute(
      'INSERT INTO file_uploads (user_id, file_type, original_name, stored_name, file_path, file_size, mime_type, created_at) VALUES (?, "avatar", ?, ?, ?, ?, ?, NOW())',
      [req.userId, req.file.originalname, req.file.filename, relativePath, req.file.size, req.file.mimetype]
    );

    // P1 契约：{ success: true, url }，url 直接可用于 <img src>
    return res.json({ success: true, url: relativePath });
  } catch (err) {
    if (req.file && req.file.path) { try { fs.unlinkSync(req.file.path); } catch (e) { /* 文件可能已不存在，清理失败可容忍 */ } }
    next(err);
  }
});

// ============================================================
// POST /audio - Upload audio recording (rate limited)
// ============================================================
router.post('/audio', authenticateToken, uploadLimiter, audioMiddleware, async function(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请选择要上传的音频文件' });
    }

    // 魔数实证（审计 🔴-1）：音频端点与头像同款攻击面，伪造类型拒收
    if (!verifyMagicBytes(req, req.file, AUDIO_EXT_BY_MIME, detectAudioMime)) {
      return res.status(400).json({ error: '文件内容不是有效的音频' });
    }

    // Validate via service（validateAudio 不存在，改用真实 API validateFile）
    var validation = UploadService.validateFile(req.file, 'audio');
    if (!validation.valid) {
      try { fs.unlinkSync(req.file.path); } catch (e) { /* 文件可能已不存在，清理失败可容忍 */ }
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
    if (req.file && req.file.path) { try { fs.unlinkSync(req.file.path); } catch (e) { /* 文件可能已不存在，清理失败可容忍 */ } }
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
    // 审计 🟡-13：物理删除前断言 file_path 只指向 /uploads/avatars|audio/ 子目录
    // （写入口为服务端常量，此处是 DB 行被污染时的纵深防御）；
    // 不匹配则跳过物理删除，只走下方软删，防二阶任意文件遍历删除。
    if (fileInfo.file_path && /^\/uploads\/(avatars|audio)\//.test(fileInfo.file_path)) {
      var filePath = path.join(__dirname, '..', fileInfo.file_path);
      try { fs.unlinkSync(filePath); } catch (e) { /* 文件可能已不存在，清理失败可容忍 */ }
    }

    // Soft delete in database
    await pool.execute('UPDATE file_uploads SET is_deleted = 1, deleted_at = NOW() WHERE id = ?', [fileId]);

    res.json({ message: '文件已删除', fileId: fileId });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
