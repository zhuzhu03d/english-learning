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

  test('魔数与声明不同族：GIF 内容声明 PNG → 拒收（同族才放行）', async function() {
    var r2 = makeR2();
    var gif = new Uint8Array(64);
    gif[0] = 0x47; gif[1] = 0x49; gif[2] = 0x46; gif[3] = 0x38; // GIF8
    var env = makeEnv(baseRoutes(), { UPLOADS: r2 });
    var form = new FormData();
    form.append('avatar', makeFile(gif, 'x.png', 'image/png'));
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
