'use strict';

var { hashPassword, verifyPassword } = require('../src/utils/password');

describe('PBKDF2 密码哈希', function() {
  test('hash→verify 往返成功', async function() {
    var hash = await hashPassword('RightPass123');
    expect(hash).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    await expect(verifyPassword('RightPass123', hash)).resolves.toBe(true);
  });

  test('错误密码返回 false', async function() {
    var hash = await hashPassword('RightPass123');
    await expect(verifyPassword('wrong', hash)).resolves.toBe(false);
  });

  test('同密码两次哈希不同（随机盐）', async function() {
    var h1 = await hashPassword('SamePass123');
    var h2 = await hashPassword('SamePass123');
    expect(h1).not.toBe(h2);
    await expect(verifyPassword('SamePass123', h1)).resolves.toBe(true);
    await expect(verifyPassword('SamePass123', h2)).resolves.toBe(true);
  });

  test('畸形存储值返回 false 而非抛错', async function() {
    await expect(verifyPassword('x', 'garbage')).resolves.toBe(false);
    await expect(verifyPassword('x', 'bcrypt$$2a$12$abc')).resolves.toBe(false);
    await expect(verifyPassword('x', 'pbkdf2$100000$zz$gg')).resolves.toBe(false);
    await expect(verifyPassword('x', 'pbkdf2$abc$00$00')).resolves.toBe(false);
    await expect(verifyPassword('x', 'pbkdf2$1$00$00')).resolves.toBe(false);
  });
});
