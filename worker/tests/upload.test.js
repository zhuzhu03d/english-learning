'use strict';

/* upload 模块测试（泳道⑧）：魔数判型拒伪造扩展名、R2 put/get/delete 交互断言、
 * 大小上限、字段名/无文件文案、avatar 与 user_profiles 联动、DELETE 属主与纵深防御。
 * 场景对齐旧栈 server/routes/upload.js 语义（URL 契约变化：/api/upload/file/<kind>/<file>）。 */

var { Hono } = require('hono');
var { makeEnv, ok } = require('./mock-d1');
var { signToken } = require('../src/utils/jwt');
var uploadRoutes = require('../src/routes/upload');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

function buildApp(binding, r2) {
  var { createDb } = require('../src/config/database');
  var app = new Hono();
  app.use('/api/*', async function(c, next) {
    c.set('db', createDb(binding));
    await next();
  });
  app.route('/api/upload', uploadRoutes);
  app.notFound(function(c) { return c.json({ error: '接口不存在' }, 404); });
  app.onError(function(err, c) {
    console.error('[test]', c.req.method, c.req.path, err && err.message || err);
    return c.json({ error: '服务器内部错误' }, 500);
  });
  return app;
}

/* 真 PNG 头字节（8 字节签名 + IHDR 片段），后接填充 */
function pngBytes(total) {
  var bytes = new Uint8Array(total || 64);
  bytes[0] = 0x89; bytes[1] = 0x50; bytes[2] = 0x4E; bytes[3] = 0x47;
  bytes[4] = 0x0D; bytes[5] = 0x0A; bytes[6] = 0x1A; bytes[7] = 0x0A;
  return bytes;
}

/* 真 WAV 头字节：RIFF....WAVE */
function wavBytes(total) {
  var bytes = new Uint8Array(total || 64);
  bytes[0] = 0x52; bytes[1] = 0x49; bytes[2] = 0x46; bytes[3] = 0x46; // RIFF
  bytes[8] = 0x57; bytes[9] = 0x41; bytes[10] = 0x56; bytes[11] = 0x45; // WAVE
  return bytes;
}

/* ===== 魔数判型收紧（Workflow 猎扫 P2）测试用的最小合法/非法头部构造 ===== */

/* 最小合法 ID3v2 头（10 字节）：'ID3' + 版本主号 + 次版本 + flags + syncsafe size=0x10 */
function id3Bytes(ver, flags, total) {
  var b = new Uint8Array(total || 32);
  b[0] = 0x49; b[1] = 0x44; b[2] = 0x33;
  b[3] = (ver === undefined) ? 0x04 : ver;
  b[4] = 0x00;
  b[5] = (flags === undefined) ? 0x00 : flags;
  b[6] = 0x00; b[7] = 0x00; b[8] = 0x00; b[9] = 0x10; // syncsafe：每字节 <0x80
  return b;
}

/* 最小合法 MPEG-1 Layer III 帧头：FF FB 90 00（128kbps / 44.1kHz / 无 CRC） */
function mp3FrameBytes(total) {
  var b = new Uint8Array(total || 32);
  b[0] = 0xFF; b[1] = 0xFB; b[2] = 0x90; b[3] = 0x00;
  return b;
}

/* 完整 GIF89a 签名（收紧后 GIF 判型要求全部 6 字节） */
function gifBytes(total) {
  var b = new Uint8Array(total || 64);
  var sig = 'GIF89a';
  for (var i = 0; i < sig.length; i++) b[i] = sig.charCodeAt(i);
  return b;
}

/* 最小合法 m4a ftyp box：size=0x18 + 'ftyp' + major brand（默认 'M4A '） */
function m4aBytes(brand, total) {
  var b = new Uint8Array(total || 32);
  b[0] = 0; b[1] = 0; b[2] = 0; b[3] = 0x18;
  var fourcc = 'ftyp';
  for (var i = 0; i < 4; i++) b[4 + i] = fourcc.charCodeAt(i);
  var br = brand || 'M4A ';
  for (var j = 0; j < 4; j++) b[8 + j] = br.charCodeAt(j);
  return b;
}

/* ASCII 前缀字节（补零填充；'ID3<html>' / 'GIF8<script>' 式拼接内容） */
function asciiBytes(s) {
  var b = new Uint8Array(Math.max(16, s.length));
  for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}

/* 显式字节序列 + 总长（可精确控制缓冲区长度，如不足 4 字节的帧头） */
function bytesFrom(prefix, total) {
  var b = new Uint8Array(total || Math.max(16, prefix.length));
  for (var i = 0; i < prefix.length; i++) b[i] = prefix[i];
  return b;
}

function fakeTextBytes(n) {
  var bytes = new Uint8Array(n || 32);
  for (var i = 0; i < bytes.length; i++) bytes[i] = 0x41 + (i % 26); // 'A'..'Z'
  return bytes;
}

function makeFile(bytes, name, type) {
  return new File([bytes], name, { type: type });
}

/* R2 mock：put 记录 (key, bytes, opts)；get 从预置桶里取 */
function makeR2(seed) {
  var stored = seed || {};
  return {
    stored: stored,
    put: jest.fn(async function(key, data, opts) {
      stored[key] = { data: new Uint8Array(data), contentType: opts && opts.httpMetadata && opts.httpMetadata.contentType };
      return { key: key };
    }),
    get: jest.fn(async function(key) {
      if (!stored[key]) return null;
      var entry = stored[key];
      return {
        arrayBuffer: async function() { return entry.data.slice().buffer; },
        httpMetadata: { contentType: entry.contentType }
      };
    }),
    delete: jest.fn(async function() { return {}; })
  };
}

async function authedInit(method, body, userId) {
  var token = await signToken({ userId: userId || 7, username: 'alice', role: 'user' }, SECRET, 3600);
  var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
  if (body !== undefined) init.body = body;
  return init;
}

function baseRoutes(overrides) {
  return [].concat(overrides || [], [
    { match: /SELECT id FROM user_sessions/, result: ok.select([{ id: 1 }]) },
    { match: /UPDATE user_sessions SET last_active/, result: ok.update(1) },
    { match: /SELECT avatar_url FROM user_profiles/, result: ok.select([{ avatar_url: null }]) },
    { match: /UPDATE user_profiles SET avatar_url = NULL/, result: ok.update(1) },
    { match: /UPDATE user_profiles SET avatar_url/, result: ok.update(1) },
    { match: /INSERT INTO file_uploads/, result: ok.insert(9) },
    { match: /UPDATE file_uploads SET is_deleted/, result: ok.update(1) },
    { match: /SELECT id, file_path, file_type, stored_name FROM file_uploads/, result: ok.select([]) }
  ]);
}

function multipartInit(method, form) {
  return { method: method, body: form }; // Request 构造器自动补 multipart Content-Type
}

describe('POST /api/upload/avatar', function() {
  test('成功：真 PNG 魔数 → R2 put + user_profiles.avatar_url + file_uploads 行 + url 契约', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('avatar', makeFile(pngBytes(64), 'photo.png', 'image/png'));
    var res = await buildApp(env.env.DB, r2).request('/api/upload/avatar', await authedInit('POST', form), env.env);

    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.success).toBe(true);
    expect(body.url).toMatch(/^\/api\/upload\/file\/avatar\/7-\d+-\d+\.png$/);

    // R2 交互断言：key = avatar/<filename>，httpMetadata 承载 Content-Type，字节原样
    expect(r2.put).toHaveBeenCalledTimes(1);
    var key = r2.put.mock.calls[0][0];
    expect(key).toBe('avatar/' + body.url.split('/').pop());
    expect(r2.put.mock.calls[0][2]).toEqual({ httpMetadata: { contentType: 'image/png' } });
    expect(new Uint8Array(r2.put.mock.calls[0][1]).slice(0, 8)).toEqual(pngBytes(64).slice(0, 8));

    // DB：file_path 存 API url；扩展名由服务端映射（不取 photo.png 的原始名）
    var calls = env.binding.calls;
    var upd = calls.filter(function(x) { return /UPDATE user_profiles SET avatar_url/.test(x.sql); })[0];
    expect(upd.params).toEqual([body.url, 7]);
    var ins = calls.filter(function(x) { return /INSERT INTO file_uploads/.test(x.sql); })[0];
    expect(ins.sql).toContain("'avatar'");             // file_type 为 SQL 字面量（旧栈同形态）
    expect(ins.params[0]).toBe(7);
    expect(ins.params[1]).toBe('photo.png');           // original_name 仅溯源
    expect(ins.params[2]).not.toContain('photo');      // stored_name 服务端生成
    expect(ins.params[3]).toBe(body.url);
    expect(ins.params[4]).toBe(64);
    expect(ins.params[5]).toBe('image/png');
  });

  test('伪造扩展名（审计 🔴-1）：声明 image/png 实为文本 → 魔数拒收，R2 零写入', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('avatar', makeFile(fakeTextBytes(64), 'evil.png', 'image/png'));
    var res = await buildApp(env.env.DB, r2).request('/api/upload/avatar', await authedInit('POST', form), env.env);

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('文件内容不是有效的图片');
    expect(r2.put).not.toHaveBeenCalled();
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO file_uploads/.test(x.sql); }).length).toBe(0);
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET avatar_url/.test(x.sql); }).length).toBe(0);
  });

  test('魔数与声明不同族：完整 GIF89a 内容声明 PNG → 拒收（同族才放行）', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('avatar', makeFile(gifBytes(64), 'x.png', 'image/png'));
    var res = await buildApp(env.env.DB, r2).request('/api/upload/avatar', await authedInit('POST', form), env.env);
    expect(res.status).toBe(400);
    expect(r2.put).not.toHaveBeenCalled();
  });

  test('类型白名单：image/svg+xml → 400 文案对齐旧 fileFilter', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('avatar', makeFile(fakeTextBytes(16), 'x.svg', 'image/svg+xml'));
    var res = await buildApp(env.env.DB, r2).request('/api/upload/avatar', await authedInit('POST', form), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('仅支持 JPG、PNG、WebP、GIF 图片格式');
    expect(r2.put).not.toHaveBeenCalled();
  });

  test('超限：>5MB（即使魔数合法）→ 400 上限文案', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('avatar', makeFile(pngBytes(5 * 1024 * 1024 + 1), 'big.png', 'image/png'));
    var res = await buildApp(env.env.DB, r2).request('/api/upload/avatar', await authedInit('POST', form), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('头像文件大小不能超过 5MB');
    expect(r2.put).not.toHaveBeenCalled();
  });

  test('无文件 / 字段名不符：两种文案区分（对齐 multer 错误映射）', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });

    var emptyForm = new FormData();
    var r1 = await buildApp(env.env.DB, r2).request('/api/upload/avatar', await authedInit('POST', emptyForm), env.env);
    expect(r1.status).toBe(400);
    expect((await r1.json()).error).toBe('请选择要上传的头像文件');

    var wrongField = new FormData();
    wrongField.append('file', makeFile(pngBytes(32), 'a.png', 'image/png'));
    var r2res = await buildApp(env.env.DB, r2).request('/api/upload/avatar', await authedInit('POST', wrongField), env.env);
    expect(r2res.status).toBe(400);
    expect((await r2res.json()).error).toBe('上传字段名必须为 avatar');
  });
});

describe('POST /api/upload/audio', function() {
  test('成功：WAV 魔数 → metadata duration + 响应键名逐字对齐', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('audio', makeFile(wavBytes(256), 'rec.wav', 'audio/wav'));
    form.append('duration', '12');
    var res = await buildApp(env.env.DB, r2).request('/api/upload/audio', await authedInit('POST', form), env.env);

    expect(res.status).toBe(200);
    var body = await res.json();
    expect(body.message).toBe('音频上传成功');
    expect(body.fileId).toBe(9);
    expect(body.url).toMatch(/^\/api\/upload\/file\/audio\/7-\d+-\d+\.wav$/);
    expect(body.filename).toBe(body.url.split('/').pop());
    expect(body.size).toBe(256);
    expect(body.mimeType).toBe('audio/wav');
    expect(body.duration).toBe(12);

    var ins = env.binding.calls.filter(function(x) { return /INSERT INTO file_uploads/.test(x.sql); })[0];
    expect(ins.sql).toContain("'audio'");              // file_type 为 SQL 字面量（旧栈同形态）
    expect(ins.params[1]).toBe('rec.wav');
    expect(JSON.parse(ins.params[6])).toEqual({ duration: 12 });
    expect(r2.put.mock.calls[0][0]).toBe('audio/' + body.filename);
  });

  test('伪造扩展名：声明 audio/wav 实为文本 → 400 文件内容不是有效的音频', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('audio', makeFile(fakeTextBytes(64), 'x.wav', 'audio/wav'));
    var res = await buildApp(env.env.DB, r2).request('/api/upload/audio', await authedInit('POST', form), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('文件内容不是有效的音频');
    expect(r2.put).not.toHaveBeenCalled();
  });
});

/* ===== 魔数判型收紧（Workflow 猎扫 P2）=====
 * 判型函数经 module.exports 的 _detectImageMime/_detectAudioMime 直接驱动，
 * 覆盖"伪造前缀拒收 + 最小合法头部放行"双向矩阵；再补路由级集成验证。 */
describe('魔数判型收紧（Workflow 猎扫 P2）', function() {
  var detectImage = uploadRoutes._detectImageMime;
  var detectAudio = uploadRoutes._detectAudioMime;

  test('mp3/ID3 分支：ID3v2 头字段实证——ID3<html>、残缺头、非法版本/flags/非 syncsafe 全拒', function() {
    expect(detectAudio(asciiBytes('ID3<html>'))).toBeNull();      // 字节 5 = 't'(0x74)，flags 位不合法
    expect(detectAudio(bytesFrom([0x49, 0x44, 0x33], 3))).toBeNull(); // 头不足 10 字节
    expect(detectAudio(bytesFrom([0x49, 0x44, 0x33, 0xFF, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]))).toBeNull(); // 版本主号 0xFF
    expect(detectAudio(bytesFrom([0x49, 0x44, 0x33, 0x04, 0x00, 0x30, 0x00, 0x00, 0x00, 0x10]))).toBeNull(); // flags 高 4 位 0x30 不在 {0,4,8,C}
    expect(detectAudio(bytesFrom([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x80, 0x00, 0x00, 0x00]))).toBeNull(); // size 字节 ≥0x80 非 syncsafe
  });

  test('mp3/ID3 分支：合法 ID3v2.3/2.4 头与常见 flags（0x00/0x40/0x80/0xC0）放行', function() {
    expect(detectAudio(id3Bytes(0x03, 0x00))).toBe('audio/mpeg');
    expect(detectAudio(id3Bytes(0x04, 0x00))).toBe('audio/mpeg');
    expect(detectAudio(id3Bytes(0x04, 0x80))).toBe('audio/mpeg'); // unsynchronisation
    expect(detectAudio(id3Bytes(0x04, 0x40))).toBe('audio/mpeg'); // extended header
    expect(detectAudio(id3Bytes(0x04, 0xC0))).toBe('audio/mpeg'); // 扩展头 + unsync
  });

  test('mp3 帧同步分支：保留版本/保留层/保留码率/保留采样率/不足 4 字节全拒', function() {
    expect(detectAudio(bytesFrom([0xFF, 0xFB], 2))).toBeNull();          // <4 字节不再过判
    expect(detectAudio(bytesFrom([0xFF, 0xEA, 0x90, 0x00]))).toBeNull(); // 版本 ID 保留值 01
    expect(detectAudio(bytesFrom([0xFF, 0xF8, 0x90, 0x00]))).toBeNull(); // Layer 保留值 00
    expect(detectAudio(bytesFrom([0xFF, 0xFB, 0xF0, 0x00]))).toBeNull(); // 码率索引 1111
    expect(detectAudio(bytesFrom([0xFF, 0xFB, 0x9C, 0x00]))).toBeNull(); // 采样率索引 11
  });

  test('mp3 帧同步分支：MPEG-1/2/2.5 Layer III 与带 CRC 帧头放行', function() {
    expect(detectAudio(mp3FrameBytes())).toBe('audio/mpeg');                     // FF FB：MPEG-1 L3（最常见无标签 MP3）
    expect(detectAudio(bytesFrom([0xFF, 0xF3, 0x90, 0x00]))).toBe('audio/mpeg'); // MPEG-2 L3
    expect(detectAudio(bytesFrom([0xFF, 0xE3, 0x90, 0x00]))).toBe('audio/mpeg'); // MPEG-2.5 L3
    expect(detectAudio(bytesFrom([0xFF, 0xFA, 0x90, 0x00]))).toBe('audio/mpeg'); // 带 CRC 位
  });

  test('m4a 分支：box size <8 或 major brand 不在白名单 → null（伪造 ftyp 现形）', function() {
    expect(detectAudio(bytesFrom([0, 0, 0, 0, 0x66, 0x74, 0x79, 0x70, 0x4D, 0x34, 0x41, 0x20]))).toBeNull(); // size=0
    expect(detectAudio(bytesFrom([0, 0, 0, 4, 0x66, 0x74, 0x79, 0x70, 0x4D, 0x34, 0x41, 0x20]))).toBeNull(); // size=4 <8
    expect(detectAudio(m4aBytes('html'))).toBeNull(); // brand 不在白名单
    expect(detectAudio(m4aBytes('JUNK'))).toBeNull();
  });

  test('m4a 分支：白名单 brand（M4A /isom/iso2/mp41/mp42）放行', function() {
    var brands = ['M4A ', 'isom', 'iso2', 'mp41', 'mp42'];
    for (var i = 0; i < brands.length; i++) {
      expect(detectAudio(m4aBytes(brands[i]))).toBe('audio/m4a');
    }
  });

  test('GIF 分支：完整 6 字节签名——GIF8<script> 式内容不再过判', function() {
    expect(detectImage(asciiBytes('GIF8<script>'))).toBeNull();             // 版本号位是 '<'
    expect(detectImage(bytesFrom([0x47, 0x49, 0x46, 0x38], 4))).toBeNull(); // 仅 4 字节 'GIF8'
    expect(detectImage(asciiBytes('GIF87b'))).toBeNull();                   // 版本号非法
    expect(detectImage(asciiBytes('GIF87a'))).toBe('image/gif');
    expect(detectImage(asciiBytes('GIF89a'))).toBe('image/gif');
  });

  test('回归：既有判据不回退（PNG/JPEG/WebP/OGG/WAV 照常，文本照拒）', function() {
    expect(detectImage(pngBytes(64))).toBe('image/png');
    expect(detectImage(bytesFrom([0xFF, 0xD8, 0xFF, 0xE0]))).toBe('image/jpeg');
    var webp = bytesFrom([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    expect(detectImage(webp)).toBe('image/webp');
    expect(detectImage(wavBytes(64))).toBeNull(); // RIFF/WAVE 不是图片
    expect(detectAudio(bytesFrom([0x4F, 0x67, 0x67, 0x53]))).toBe('audio/ogg');
    expect(detectAudio(wavBytes(64))).toBe('audio/wav');
    expect(detectImage(fakeTextBytes(64))).toBeNull();
    expect(detectAudio(fakeTextBytes(64))).toBeNull();
  });

  test('路由级：ID3<html> 声明 audio/mpeg → 400 拒收，R2/DB 零写入', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('audio', makeFile(asciiBytes('ID3<html>'), 'x.mp3', 'audio/mpeg'));
    var res = await buildApp(env.env.DB, r2).request('/api/upload/audio', await authedInit('POST', form), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('文件内容不是有效的音频');
    expect(r2.put).not.toHaveBeenCalled();
    expect(env.binding.calls.filter(function(x) { return /INSERT INTO file_uploads/.test(x.sql); }).length).toBe(0);
  });

  test('路由级：最小合法 ID3v2 头与 MPEG 帧头 → 各自 200 落库 .mp3', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('audio', makeFile(id3Bytes(0x04, 0x00), 'a.mp3', 'audio/mpeg'));
    var res = await buildApp(env.env.DB, r2).request('/api/upload/audio', await authedInit('POST', form), env.env);
    expect(res.status).toBe(200);
    expect((await res.json()).url).toMatch(/^\/api\/upload\/file\/audio\/7-\d+-\d+\.mp3$/);

    var r2b = makeR2();
    var envB = makeEnv(baseRoutes(), { UPLOADS: r2b });
    var formB = new FormData();
    formB.append('audio', makeFile(mp3FrameBytes(), 'b.mp3', 'audio/mpeg'));
    var resB = await buildApp(envB.env.DB, r2b).request('/api/upload/audio', await authedInit('POST', formB), envB.env);
    expect(resB.status).toBe(200);
    expect((await resB.json()).url).toMatch(/^\/api\/upload\/file\/audio\/7-\d+-\d+\.mp3$/);
  });

  test('路由级：GIF8<script> 声明 image/gif → 400；完整 GIF89a → 200 落库 .gif', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('avatar', makeFile(asciiBytes('GIF8<script>'), 'x.gif', 'image/gif'));
    var res = await buildApp(env.env.DB, r2).request('/api/upload/avatar', await authedInit('POST', form), env.env);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('文件内容不是有效的图片');
    expect(r2.put).not.toHaveBeenCalled();

    var r2b = makeR2();
    var envB = makeEnv(baseRoutes(), { UPLOADS: r2b });
    var formB = new FormData();
    formB.append('avatar', makeFile(gifBytes(64), 'ok.gif', 'image/gif'));
    var resB = await buildApp(envB.env.DB, r2b).request('/api/upload/avatar', await authedInit('POST', formB), envB.env);
    expect(resB.status).toBe(200);
    expect((await resB.json()).url).toMatch(/^\/api\/upload\/file\/avatar\/7-\d+-\d+\.gif$/);
  });

  test('路由级：伪造 ftyp（size=0 + brand=html）声明 audio/m4a → 400；合法 ftyp → 200 落库 .m4a', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('audio', makeFile(bytesFrom([0, 0, 0, 0, 0x66, 0x74, 0x79, 0x70, 0x68, 0x74, 0x6D, 0x6C]), 'x.m4a', 'audio/m4a'));
    var res = await buildApp(env.env.DB, r2).request('/api/upload/audio', await authedInit('POST', form), env.env);
    expect(res.status).toBe(400);
    expect(r2.put).not.toHaveBeenCalled();

    var r2b = makeR2();
    var envB = makeEnv(baseRoutes(), { UPLOADS: r2b });
    var formB = new FormData();
    formB.append('audio', makeFile(m4aBytes('M4A '), 'ok.m4a', 'audio/m4a'));
    var resB = await buildApp(envB.env.DB, r2b).request('/api/upload/audio', await authedInit('POST', formB), envB.env);
    expect(resB.status).toBe(200);
    expect((await resB.json()).url).toMatch(/^\/api\/upload\/file\/audio\/7-\d+-\d+\.m4a$/);
  });
});

describe('GET /api/upload/file/:kind/:filename', function() {
  test('公开直出：字节与 Content-Type 从 R2 还原', async function() {
    var bytes = pngBytes(48);
    var r2 = makeR2({ 'avatar/7-1-1.png': { data: bytes, contentType: 'image/png' } });
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var res = await buildApp(env.env.DB, r2).request('/api/upload/file/avatar/7-1-1.png', { method: 'GET' }, env.env);

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('image/png');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);
    expect(r2.get).toHaveBeenCalledWith('avatar/7-1-1.png');
  });

  test('R2 未命中 → 404', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var res = await buildApp(env.env.DB, r2).request('/api/upload/file/avatar/missing.png', { method: 'GET' }, env.env);
    expect(res.status).toBe(404);
  });

  test('kind 白名单与文件名字符集：非法 key 一律 404，不触 R2', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var app = buildApp(env.env.DB, r2);

    var cases = [
      '/api/upload/file/secret/7-1-1.png',   // 非法 kind
      '/api/upload/file/avatar/..%2Fusers',  // 穿越形态
      '/api/upload/file/avatar/.hidden'      // 字符集外（前导点）
    ];
    for (var i = 0; i < cases.length; i++) {
      var res = await app.request(cases[i], { method: 'GET' }, env.env);
      expect(res.status).toBe(404);
    }
    expect(r2.get).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/upload/:id', function() {
  var AVATAR_ROW = { id: 5, file_path: '/api/upload/file/avatar/7-1-1.png', file_type: 'avatar', stored_name: '7-1-1.png' };

  test('avatar 删除：清空头像位 + R2 删对象 + 软删', async function() {
    var r2 = makeR2({ 'avatar/7-1-1.png': { data: pngBytes(8), contentType: 'image/png' } });
    var env = makeEnv(baseRoutes([
      { match: /SELECT id, file_path, file_type, stored_name FROM file_uploads/, result: ok.select([AVATAR_ROW]) },
      { match: /SELECT user_id FROM user_profiles WHERE user_id = \? AND avatar_url = \?/, result: ok.select([{ user_id: 7 }]) }
    ]), { UPLOADS: r2 });

    var res = await buildApp(env.env.DB, r2).request('/api/upload/5', await authedInit('DELETE'), env.env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: '文件已删除', fileId: 5 });

    expect(r2.delete).toHaveBeenCalledTimes(1);
    expect(r2.delete).toHaveBeenCalledWith('avatar/7-1-1.png');
    var calls = env.binding.calls;
    expect(calls.filter(function(x) { return /UPDATE user_profiles SET avatar_url = NULL/.test(x.sql); }).length).toBe(1);
    var soft = calls.filter(function(x) { return /UPDATE file_uploads SET is_deleted/.test(x.sql); })[0];
    expect(soft.params).toEqual([5]);
  });

  test('file_path 被污染（纵深防御，审计 🟡-13 等价物）：跳过物理删除只软删', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes([
      { match: /SELECT id, file_path, file_type, stored_name FROM file_uploads/,
        result: ok.select([{ id: 5, file_path: '/etc/passwd', file_type: 'avatar', stored_name: 'x' }]) },
      { match: /SELECT user_id FROM user_profiles WHERE user_id = \? AND avatar_url = \?/, result: ok.select([]) }
    ]), { UPLOADS: r2 });

    var res = await buildApp(env.env.DB, r2).request('/api/upload/5', await authedInit('DELETE'), env.env);
    expect(res.status).toBe(200);
    expect(r2.delete).not.toHaveBeenCalled();
    expect(env.binding.calls.filter(function(x) { return /UPDATE file_uploads SET is_deleted/.test(x.sql); }).length).toBe(1);
  });

  test('audio 删除：不清头像位，删对应 audio 对象', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes([
      { match: /SELECT id, file_path, file_type, stored_name FROM file_uploads/,
        result: ok.select([{ id: 6, file_path: '/api/upload/file/audio/7-2-3.wav', file_type: 'audio', stored_name: '7-2-3.wav' }]) }
    ]), { UPLOADS: r2 });

    await buildApp(env.env.DB, r2).request('/api/upload/6', await authedInit('DELETE'), env.env);
    expect(r2.delete).toHaveBeenCalledWith('audio/7-2-3.wav');
    expect(env.binding.calls.filter(function(x) { return /UPDATE user_profiles SET avatar_url = NULL/.test(x.sql); }).length).toBe(0);
  });

  test('不属于当前用户 / 不存在 → 404；无效 ID → 400', async function() {
    var r2 = makeR2();
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var app = buildApp(env.env.DB, r2);

    var r1 = await app.request('/api/upload/5', await authedInit('DELETE'), env.env);
    expect(r1.status).toBe(404);
    expect((await r1.json()).error).toBe('文件不存在或不属于当前用户');
    expect(r2.delete).not.toHaveBeenCalled();

    var r2res = await app.request('/api/upload/abc', await authedInit('DELETE'), env.env);
    expect(r2res.status).toBe(400);
    expect((await r2res.json()).error).toBe('无效的文件 ID');
  });
});
