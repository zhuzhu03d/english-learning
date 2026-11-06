'use strict';

/* ===== Upload Routes（自 server/routes/upload.js 移植，Wave2-⑧）
 * 存储层磁盘 → R2（binding UPLOADS，wrangler.toml 已配）。三端点 + 文件直出：
 *   POST /avatar   multipart 字段 avatar，仅 jpg/png/webp/gif，≤5MB
 *   POST /audio    multipart 字段 audio，仅 mp3/wav/ogg/m4a，≤10MB
 *   DELETE /:id    属主校验 → R2 删对象 + DB 软删（avatar 联动清空头像位）
 *   GET /file/:kind/:filename  R2 直出（公开，对齐旧栈 /uploads 静态不要求登录）
 *
 * URL 契约变化（有意为之）：旧栈返回 /uploads/avatars/<file>（express.static 直出）；
 * 新栈返回 /api/upload/file/<kind>/<file>（本路由直出）。前端存什么用什么——
 * url 是服务端下发值，前端零改动成立。不建 /uploads/* 静态路由。
 *
 * 安全员（审计 🔴-1 全保留 + 新栈强化）：
 *   - 扩展名映射是服务端常量表，存储键永不取 path.extname(originalName)；
 *   - 存储键 = <kind>/<userId>-<timestamp>-<rand>.<ext>，无任何用户可控片段；
 *   - 魔数判型：multipart 的 mimetype 客户端可伪造，落盘前读文件头实证，
 *     声明类型与实证类型不同族即拒收（伪造扩展名的 HTML/SVG 在此现形）；
 *   - GET /file 的 kind 白名单 + filename 严格字符集，R2 key 不做用户可控拼接；
 *     删对象前以白名单正则断言 file_path（DB 行被污染时的纵深防御，审计 🟡-13 等价物）。
 *
 * 差异备案：
 *   - multer → c.req.formData() 原生解析（Workers 无 multer）；
 *   - users.avatar_url → user_profiles.avatar_url（worker 0001 的列位置约定）；
 *   - 旧栈 audio 端点冗余的 UploadService.validateFile 二次校验并入本路由统一校验；
 *   - 限流未移植：Workers Rate Limiting 由 Block 12 统一挂载。
 */

var { Hono } = require('hono');
var { authenticateToken } = require('../middleware/auth');

var router = new Hono();

// 扩展名映射（服务端常量表）：文件名扩展名永远由校验后的类型映射生成，
// 不取原始文件名扩展名——客户端文件名不可信（.html/.svg 落盘即存储型 XSS）
var AVATAR_EXT_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp'
};
var AUDIO_EXT_BY_MIME = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/m4a': 'm4a'
};

// 魔数判型（审计 🔴-1）：读文件头实证，伪造 Content-Type 的 HTML/SVG 在这里现形。
// 入参为 Uint8Array（file.arrayBuffer() 产物）；返回规范化 mime 或 null。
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

/* 端点固定配置（子目录/字段名/上限/文案均为模块常量，不信任请求指定——防 ../ 穿越） */
var KIND_CONFIG = {
  avatar: {
    extByMime: AVATAR_EXT_BY_MIME,
    detect: detectImageMime,
    maxBytes: 5 * 1024 * 1024,
    noFile: '请选择要上传的头像文件',
    badType: '仅支持 JPG、PNG、WebP、GIF 图片格式',
    oversize: '头像文件大小不能超过 5MB',
    badContent: '文件内容不是有效的图片'
  },
  audio: {
    extByMime: AUDIO_EXT_BY_MIME,
    detect: detectAudioMime,
    maxBytes: 10 * 1024 * 1024,
    noFile: '请选择要上传的音频文件',
    badType: '仅支持 MP3、WAV、OGG、M4A 音频格式',
    oversize: '音频文件大小不能超过 10MB',
    badContent: '文件内容不是有效的音频'
  }
};

/* GET /file 的白名单：R2 key 与 file_path 只允许 <kind>/<安全文件名> 形态 */
var FILE_KEY_OK = /^\/api\/upload\/file\/(avatar|audio)\/([A-Za-z0-9][A-Za-z0-9._-]*)$/;
var FILENAME_OK = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/* 存储文件名：用户 id + 时间戳 + 随机数后缀 + 白名单扩展名，防碰撞且可溯源归属。
 * 全部片段为服务端生成，无用户可控拼接。 */
function buildStoredFilename(userId, ext) {
  var uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
  return userId + '-' + uniqueSuffix + '.' + ext;
}

/* 解析 multipart 并做前置校验（字段名 → 类型白名单 → 大小上限）。
 * 返回 { file, form } 或 { error }。 */
async function pickFile(c, kind) {
  var cfg = KIND_CONFIG[kind];
  var form = await c.req.formData().catch(function() { return null; });
  if (!form) {
    return { error: { message: cfg.noFile } };
  }
  var file = form.get(kind);
  if (!file || typeof file === 'string') {
    // 旧栈语义区分：传了文件但字段名不符 vs 没传文件
    var hasOtherFile = false;
    form.forEach(function(value) {
      if (value && typeof value === 'object' && typeof value.arrayBuffer === 'function') hasOtherFile = true;
    });
    return { error: { message: hasOtherFile ? '上传字段名必须为 ' + kind : cfg.noFile } };
  }
  // 类型白名单（旧 multer fileFilter 同款；mimetype 为声明值，真正实证在魔数步）
  if (!(file.type in cfg.extByMime)) {
    return { error: { message: cfg.badType } };
  }
  // 大小上限（旧 multer limits.fileSize 同款；Workers 内存校验，无磁盘写）
  if (file.size > cfg.maxBytes) {
    return { error: { message: cfg.oversize } };
  }
  return { file: file, form: form };
}

/* 魔数实证：文件头与声明的 mimetype 同族（别名归一后比对扩展），不符返回 false */
function verifyMagicBytes(bytes, declaredType, cfg) {
  var realMime = cfg.detect(bytes);
  return realMime !== null && cfg.extByMime[realMime] === cfg.extByMime[declaredType];
}

/* 通用上传处理：avatar/audio 共用（kind 决定全部常量与落库差异） */
async function handleUpload(c, kind) {
  var db = c.get('db');
  var userId = c.get('userId');
  var cfg = KIND_CONFIG[kind];

  var picked = await pickFile(c, kind);
  if (picked.error) {
    return c.json({ error: picked.error.message }, 400);
  }
  var file = picked.file;
  var form = picked.form;

  var bytes = new Uint8Array(await file.arrayBuffer());
  if (!verifyMagicBytes(bytes, file.type, cfg)) {
    return c.json({ error: cfg.badContent }, 400);
  }

  var ext = cfg.extByMime[file.type];
  var storedName = buildStoredFilename(userId, ext);
  var r2Key = kind + '/' + storedName;
  var url = '/api/upload/file/' + kind + '/' + storedName;

  try {
    // R2 写入（本地 dev 为 wrangler 模拟桶）；httpMetadata 承载直出时的 Content-Type
    await c.env.UPLOADS.put(r2Key, bytes, { httpMetadata: { contentType: file.type } });
  } catch (err) {
    return c.json({ error: '文件存储失败，请稍后重试' }, 500);
  }

  try {
    if (kind === 'avatar') {
      // 旧头像对象清理（旧头像文件不清理会无限堆积）；键形态不合法则跳过（纵深防御）
      var profileRows = await db.execute('SELECT avatar_url FROM user_profiles WHERE user_id = ?', [userId]);
      var oldUrl = profileRows[0].length > 0 ? profileRows[0][0].avatar_url : null;
      if (oldUrl && oldUrl !== url) {
        var oldMatch = FILE_KEY_OK.exec(oldUrl);
        if (oldMatch) {
          await c.env.UPLOADS.delete(oldMatch[1] + '/' + oldMatch[2]).catch(function() {});
        }
      }
      // 更新用户头像 URL（worker 0001：avatar_url 在 user_profiles）
      await db.execute('UPDATE user_profiles SET avatar_url = ? WHERE user_id = ?', [url, userId]);

      await db.execute(
        "INSERT INTO file_uploads (user_id, file_type, original_name, stored_name, file_path, file_size, mime_type, created_at) VALUES (?, 'avatar', ?, ?, ?, ?, ?, datetime('now'))",
        [userId, file.name, storedName, url, file.size, file.type]
      );

      // P1 契约：{ success: true, url }，url 直接可用于 <img src>
      return c.json({ success: true, url: url });
    }

    // audio（duration 为 multipart 附加字段，同旧栈 req.body.duration）
    var duration = parseInt(form.get('duration'), 10) || 0;
    var ins = await db.execute(
      "INSERT INTO file_uploads (user_id, file_type, original_name, stored_name, file_path, file_size, mime_type, metadata, created_at) VALUES (?, 'audio', ?, ?, ?, ?, ?, ?, datetime('now'))",
      [userId, file.name, storedName, url, file.size, file.type, JSON.stringify({ duration: duration })]
    );

    return c.json({
      message: '音频上传成功',
      fileId: ins[0].insertId,
      url: url,
      filename: storedName,
      size: file.size,
      mimeType: file.type,
      duration: duration
    });
  } catch (err) {
    // DB 失败补偿：回滚刚写入的 R2 对象（对齐旧栈 catch 内 unlink 语义）
    await c.env.UPLOADS.delete(r2Key).catch(function() {});
    throw err;
  }
}

// ============================================================
// POST /avatar - Upload avatar image
// ============================================================
router.post('/avatar', authenticateToken, async function(c) {
  return handleUpload(c, 'avatar');
});

// ============================================================
// POST /audio - Upload audio recording
// ============================================================
router.post('/audio', authenticateToken, async function(c) {
  return handleUpload(c, 'audio');
});

// ============================================================
// GET /file/:kind/:filename - Serve stored file from R2 (public,
// 对齐旧栈 /uploads 静态直出不要求登录)
// ============================================================
router.get('/file/:kind/:filename', async function(c) {
  var kind = c.req.param('kind');
  var filename = c.req.param('filename');

  // kind 白名单 + filename 严格字符集（防 ../ 与任意 key 探测）
  if (!(kind in KIND_CONFIG) || !FILENAME_OK.test(filename)) {
    return c.json({ error: '文件不存在' }, 404);
  }

  var obj = await c.env.UPLOADS.get(kind + '/' + filename).catch(function() { return null; });
  if (!obj) {
    return c.json({ error: '文件不存在' }, 404);
  }

  var buf = await obj.arrayBuffer();
  var headers = new Headers();
  headers.set('Content-Type', (obj.httpMetadata && obj.httpMetadata.contentType) || 'application/octet-stream');
  headers.set('Content-Length', String(buf.byteLength));
  return new Response(buf, { headers: headers });
});

// ============================================================
// DELETE /:id - Delete uploaded file (owner only)
// ============================================================
router.delete('/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var fileId = parseInt(c.req.param('id'));
  if (!fileId || isNaN(fileId)) {
    return c.json({ error: '无效的文件 ID' }, 400);
  }

  // Verify ownership
  var fileCheck = await db.execute(
    'SELECT id, file_path, file_type, stored_name FROM file_uploads WHERE id = ? AND user_id = ?',
    [fileId, userId]
  );

  if (fileCheck[0].length === 0) {
    return c.json({ error: '文件不存在或不属于当前用户' }, 404);
  }

  var fileInfo = fileCheck[0][0];

  // If avatar, reset user's avatar URL
  if (fileInfo.file_type === 'avatar') {
    var userAvatar = await db.execute(
      'SELECT user_id FROM user_profiles WHERE user_id = ? AND avatar_url = ?',
      [userId, fileInfo.file_path]
    );
    if (userAvatar[0].length > 0) {
      await db.execute('UPDATE user_profiles SET avatar_url = NULL WHERE user_id = ?', [userId]);
    }
  }

  // Delete R2 object.
  // 审计 🟡-13 等价物：物理删除前断言 file_path 只指向本服务的合法键形态
  // （写入口为服务端常量，此处是 DB 行被污染时的纵深防御）；
  // 不匹配则跳过物理删除，只走下方软删，防二阶任意对象删除。
  var pathMatch = FILE_KEY_OK.exec(fileInfo.file_path || '');
  if (pathMatch && pathMatch[1] === fileInfo.file_type) {
    await c.env.UPLOADS.delete(pathMatch[1] + '/' + pathMatch[2]).catch(function() {});
  }

  // Soft delete in database
  await db.execute(
    "UPDATE file_uploads SET is_deleted = 1, deleted_at = datetime('now') WHERE id = ?",
    [fileId]
  );

  return c.json({ message: '文件已删除', fileId: fileId });
});

module.exports = router;
