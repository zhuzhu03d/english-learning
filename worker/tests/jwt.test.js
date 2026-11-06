'use strict';

var { signToken, verifyToken, sha256Hex } = require('../src/utils/jwt');

var SECRET = 'test-secret-0123456789abcdef-test-secret-0123456789abcdef';

describe('JWT HS256（WebCrypto）', function() {
  test('签发→校验往返，载荷完整', async function() {
    var token = await signToken({ userId: 7, username: 'alice', role: 'user' }, SECRET, 3600);
    var payload = await verifyToken(token, SECRET);
    expect(payload).not.toBeNull();
    expect(payload.userId).toBe(7);
    expect(payload.username).toBe('alice');
    expect(payload.role).toBe('user');
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  test('过期 token 返回 null', async function() {
    var token = await signToken({ userId: 7 }, SECRET, -1);
    await expect(verifyToken(token, SECRET)).resolves.toBeNull();
  });

  test('篡改载荷返回 null（签名不匹配）', async function() {
    var token = await signToken({ userId: 7, role: 'user' }, SECRET, 3600);
    var parts = token.split('.');
    var forged = Buffer.from(JSON.stringify({ userId: 1, role: 'admin', exp: 9999999999, iat: 1 })).toString('base64url');
    await expect(verifyToken(parts[0] + '.' + forged + '.' + parts[2], SECRET)).resolves.toBeNull();
  });

  test('错误密钥返回 null', async function() {
    var token = await signToken({ userId: 7 }, SECRET, 3600);
    await expect(verifyToken(token, 'another-secret-0123456789abcdef-000')).resolves.toBeNull();
  });

  test('格式残缺返回 null 而非抛错', async function() {
    await expect(verifyToken('not-a-jwt', SECRET)).resolves.toBeNull();
    await expect(verifyToken('a.b', SECRET)).resolves.toBeNull();
    await expect(verifyToken('', SECRET)).resolves.toBeNull();
  });

  test('alg 混淆（header 改 none）返回 null（审计 M4）', async function() {
    var token = await signToken({ userId: 7 }, SECRET, 3600);
    var parts = token.split('.');
    var noneHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    await expect(verifyToken(noneHeader + '.' + parts[1] + '.', SECRET)).resolves.toBeNull();
  });

  test('sha256Hex 稳定且 64 位', async function() {
    var h = await sha256Hex('abc');
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(await sha256Hex('abc')).toBe(h);
  });
});
