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
 *     Workflow 猎扫 P2 收紧：GIF 完整 6 字节签名、ID3v2 头字段、MPEG 帧头
 *     保留值、ftyp box size + major brand 白名单（判据依据见各 helper 注释）；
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
// 判型函数全部为纯函数（无 IO/无副作用），单测可直接驱动（tests/upload.test.js
// 经 module.exports 的 _detectImageMime/_detectAudioMime 引用）。
//
// Workflow 猎扫 P2 收紧范围：GIF 完整 6 字节签名、ID3v2 头字段实证、
// MPEG 帧头保留值校验、ftyp box size + major brand 白名单（判据见各注释）。
function detectImageMime(buf) {
  // PNG：8 字节完整签名（PNG 规范 ISO/IEC 15948 §5.2，签名含 CR/LF/EOF 防文本混淆）
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47
    && buf[4] === 0x0D && buf[5] === 0x0A && buf[6] === 0x1A && buf[7] === 0x0A) return 'image/png';
  // JPEG：SOI = FF D8 FF（ITU-T T.81 B.1.1.2；第 3 字节恒为 0xFF 且后续为标记字节，
  // 文本内容不可能出现该三字节序列，3 字节判据已足够强，维持不变）
  if (buf.length >= 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'image/jpeg';
  // GIF（Workflow 猎扫 P2 收紧）：完整 6 字节版本签名 'GIF87a'/'GIF89a'——
  // GIF 规范（GRAPHICS INTERCHANGE FORMATsm）仅定义这两个版本号。
  // 原 4 字节 'GIF8' 判据过弱：'GIF8<script>' 式拼接内容可部分通过
  // （'<'=0x3C 落在版本号第 1 字节，六字节校验即可排除）。
  if (buf.length >= 6 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38
    && ((buf[4] === 0x37 && buf[5] === 0x61) || (buf[4] === 0x39 && buf[5] === 0x61))) return 'image/gif';
  // WebP：RIFF 容器头 + 偏移 8 的 'WEBP' 四字（维持原判据）
  if (buf.length >= 12 && buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46
    && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return 'image/webp';
  return null;
}

/* ID3v2 头实证（依据 id3.org ID3v2 规范的 10 字节头布局）：
 *   49 44 33 | 版本主号 | 次版本号 | Flags | Size(4B, syncsafe)
 *   - 字节 3 版本主号：规范取值 0x02/0x03/0x04，最高位恒为 0（≠0xFF，防伪造）；
 *   - 字节 5 flags：实际发行的编码器高 4 位只写 0x00 / 0x40(扩展头) / 0x80
 *     (unsynchronisation) / 0xC0(扩展头+unsync)——即 0x10、0x20 位不应置位，
 *     (flags & 0x30) !== 0 即判非 ID3。'ID3<html>' 的字节 5 = 't'(0x74)，
 *     0x74 & 0x30 = 0x30 ≠ 0，在此被拒；
 *   - 字节 6-9 标签大小：syncsafe 整数，每字节最高位恒为 0（<0x80）。普通
 *     大端数据不可能四字节全部 <0x80，是区分真实头与拼凑内容的强判据。
 * 字节 4（次版本号）规范定义为 0x00 但同时要求读方忽略，不参与判型。 */
function looksLikeId3v2(buf) {
  if (buf.length < 10) return false;
  if (buf[3] === 0xFF) return false;                        // 版本主号非法
  if ((buf[5] & 0x30) !== 0) return false;                  // flags 只允许 0x00/0x40/0x80/0xC0
  if (buf[6] >= 0x80 || buf[7] >= 0x80 || buf[8] >= 0x80 || buf[9] >= 0x80) return false; // syncsafe
  return true;
}

/* MPEG 音频帧头实证（依据 ISO/IEC 11172-3 帧头布局，共 4 字节）：
 *   111 VV LLC EEEE FF GG
 *   - 字节 1：VV 版本 ID——规范保留值 01，(b1 & 0x18) !== 0x08 拒之；
 *     LL 层——保留值 00，(b1 & 0x06) !== 0x00 拒之；
 *     C 为 CRC 位，0/1 均合法，无保留值，不参与判型。
 *     【对任务书公式的一处修正】任务书原写 (b1 & 0x18) !== 0x18，会把版本 11
 *     （MPEG-1——规范帧头 FF FB 即 MPEG-1 Layer III，最常见的无标签 MP3）整体
 *     误杀。规范保留值是 01，故收紧判据取 0x08；对伪造 0xFFxx 前缀的排除力等价。
 *   - 字节 2：EEEE 码率索引——1111 为保留值(bad)；FF 采样率索引——11 为保留值。
 *     （EEEE=0000 是规范允许的 free-format，罕见但不拒，避免误杀合法文件。）
 * 经此四条，任意 0xFFxx 两字节前缀（含 0xFFFF 全 1）不再足以判 mpeg。 */
function looksLikeMpegFrame(buf) {
  if (buf.length < 4) return false;
  if ((buf[1] & 0x18) === 0x08) return false;   // 版本 ID 保留值 01
  if ((buf[1] & 0x06) === 0x00) return false;   // Layer 保留值 00
  if ((buf[2] & 0xF0) === 0xF0) return false;   // 码率索引保留值 1111
  if ((buf[2] & 0x0C) === 0x0C) return false;   // 采样率索引保留值 11
  return true;
}

/* MP4/ftyp box 实证（依据 ISO BMFF 容器规范 ISO/IEC 14496-12 §4.2）。
 * ftyp 恒为文件首个 box：
 *   - 字节 0-3 box size（大端）：最小合法值 8（header 自身即 8 字节）；
 *     size 0（延伸至文件尾）与 size 1（64 位扩展长度）出现在首 box 位置不具备
 *     实证意义，统一按 ≥8 硬校验——size<8 的 'ftyp' 前缀即伪造；
 *   - 字节 8-11 major brand 白名单：'M4A '（苹果音频）、'isom'/'iso2'
 *     （ISO Base Media 衍生档）、'mp41'/'mp42'（MP4 v1/v2）。
 *     'html' 等任意字符串直接拒。 */
var M4A_MAJOR_BRANDS = { 'M4A ': true, 'isom': true, 'iso2': true, 'mp41': true, 'mp42': true };

function detectAudioMime(buf) {
  if (buf.length >= 4 && buf[0] === 0x4F && buf[1] === 0x67 && buf[2] === 0x67 && buf[3] === 0x53) return 'audio/ogg';
  if (buf.length >= 12 && buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46
    && buf[8] === 0x57 && buf[9] === 0x41 && buf[10] === 0x56 && buf[11] === 0x45) return 'audio/wav';
  // mp3 收紧（Workflow 猎扫 P2）：'ID3' 三字节前缀升级为 ID3v2 头字段实证
  // （'ID3<html>' 式内容被 flags/syncsafe 校验拒绝）；帧同步分支从 2 字节
  // 升级为 4 字节帧头保留值校验（0xFFxx 任意前缀不再过判）。
  if (buf.length >= 3 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33
    && looksLikeId3v2(buf)) return 'audio/mpeg';
  if (buf.length >= 4 && buf[0] === 0xFF && (buf[1] & 0xE0) === 0xE0
    && looksLikeMpegFrame(buf)) return 'audio/mpeg';
  // m4a 收紧（Workflow 猎扫 P2）：'ftyp' 四字节升级为 box size ≥8 + major brand 白名单
  if (buf.length >= 12 && buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) {
    // 用乘法而非 << 24 组装大端值，避免最高字节 ≥0x80 时符号位翻负
    var boxSize = (buf[0] * 16777216) + (buf[1] << 16) + (buf[2] << 8) + buf[3];
    var brand = String.fromCharCode(buf[8], buf[9], buf[10], buf[11]);
    if (boxSize >= 8 && M4A_MAJOR_BRANDS[brand]) return 'audio/m4a';
  }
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
// POST /avatar - 上传头像图片
// ============================================================
router.post('/avatar', authenticateToken, async function(c) {
  return handleUpload(c, 'avatar');
});

// ============================================================
// POST /audio - 上传录音音频
// ============================================================
router.post('/audio', authenticateToken, async function(c) {
  return handleUpload(c, 'audio');
});

// ============================================================
// GET /file/:kind/:filename - 从 R2 直出已存储文件（公开，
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
// DELETE /:id - 删除已上传文件（仅属主）
// ============================================================
router.delete('/:id', authenticateToken, async function(c) {
  var db = c.get('db');
  var userId = c.get('userId');

  var fileId = parseInt(c.req.param('id'));
  if (!fileId || isNaN(fileId)) {
    return c.json({ error: '无效的文件 ID' }, 400);
  }

  // 校验属主身份
  var fileCheck = await db.execute(
    'SELECT id, file_path, file_type, stored_name FROM file_uploads WHERE id = ? AND user_id = ?',
    [fileId, userId]
  );

  if (fileCheck[0].length === 0) {
    return c.json({ error: '文件不存在或不属于当前用户' }, 404);
  }

  var fileInfo = fileCheck[0][0];

  // 若为头像，则重置用户的头像 URL
  if (fileInfo.file_type === 'avatar') {
    var userAvatar = await db.execute(
      'SELECT user_id FROM user_profiles WHERE user_id = ? AND avatar_url = ?',
      [userId, fileInfo.file_path]
    );
    if (userAvatar[0].length > 0) {
      await db.execute('UPDATE user_profiles SET avatar_url = NULL WHERE user_id = ?', [userId]);
    }
  }

  // 删除 R2 对象。
  // 审计 🟡-13 等价物：物理删除前断言 file_path 只指向本服务的合法键形态
  // （写入口为服务端常量，此处是 DB 行被污染时的纵深防御）；
  // 不匹配则跳过物理删除，只走下方软删，防二阶任意对象删除。
  var pathMatch = FILE_KEY_OK.exec(fileInfo.file_path || '');
  if (pathMatch && pathMatch[1] === fileInfo.file_type) {
    await c.env.UPLOADS.delete(pathMatch[1] + '/' + pathMatch[2]).catch(function() {});
  }

  // 数据库软删除
  await db.execute(
    "UPDATE file_uploads SET is_deleted = 1, deleted_at = datetime('now') WHERE id = ?",
    [fileId]
  );

  return c.json({ message: '文件已删除', fileId: fileId });
});

module.exports = router;
// 判型纯函数的测试面：仅供单测直接驱动判型矩阵（运行时零影响，路由内部不经过）
module.exports._detectImageMime = detectImageMime;
module.exports._detectAudioMime = detectAudioMime;
