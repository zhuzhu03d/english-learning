'use strict';

var { encrypt, decrypt } = require('../src/utils/encryption');

var KEY = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';

describe('AES-256-GCM（WebCrypto）', function() {
  test('加密→解密往返（中文+长文本）', async function() {
    var text = 'sk-my-glm-api-key-测试-1234567890';
    var enc = await encrypt(text, KEY);
    expect(enc).toMatch(/^[0-9a-f]{24}:[0-9a-f]{32}:[0-9a-f]+$/);
    await expect(decrypt(enc, KEY)).resolves.toBe(text);
  });

  test('同明文两次加密结果不同（随机 IV）', async function() {
    var e1 = await encrypt('same-text', KEY);
    var e2 = await encrypt('same-text', KEY);
    expect(e1).not.toBe(e2);
  });

  test('篡改密文解密返回 null（GCM 认证标签）', async function() {
    var enc = await encrypt('secret', KEY);
    var parts = enc.split(':');
    var ct = parts[2];
    var flipped = (parseInt(ct[0], 16) ^ 1).toString(16) + ct.slice(1);
    await expect(decrypt(parts[0] + ':' + parts[1] + ':' + flipped, KEY)).resolves.toBeNull();
  });

  test('错误密钥解密返回 null', async function() {
    var enc = await encrypt('secret', KEY);
    var other = 'ffeeddccbbaa99887766554433221100ffeeddccbbaa99887766554433221100';
    await expect(decrypt(enc, other)).resolves.toBeNull();
  });

  test('空值往返 null', async function() {
    expect(await encrypt('', KEY)).toBeNull();
    expect(await encrypt(null, KEY)).toBeNull();
    await expect(decrypt('', KEY)).resolves.toBeNull();
    await expect(decrypt(null, KEY)).resolves.toBeNull();
  });

  test('畸形线格式返回 null 而非抛错', async function() {
    await expect(decrypt('not-valid-format', KEY)).resolves.toBeNull();
    await expect(decrypt('a:b', KEY)).resolves.toBeNull();
  });

  test('密钥校验：缺失/格式错/占位值抛错（审计 C1）', async function() {
    await expect(encrypt('x', null)).rejects.toThrow(/AES_ENCRYPTION_KEY/);
    await expect(encrypt('x', 'short')).rejects.toThrow(/AES_ENCRYPTION_KEY/);
    await expect(encrypt('x', '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'))
      .rejects.toThrow(/占位/);
    await expect(decrypt('a:b:c', 'zz')).rejects.toThrow(/AES_ENCRYPTION_KEY/);
  });
});
