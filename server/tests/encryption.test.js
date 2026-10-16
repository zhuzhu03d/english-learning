/**
 * Unit tests for utils/encryption.js (AES-256-GCM)
 *
 * This module protects user-supplied GLM API keys, so round-trip correctness
 * and tamper-resistance are critical. Tests follow the same paradigm as
 * srs.test.js: pure functions, deterministic, no DB.
 */
var { encrypt, decrypt } = require('../utils/encryption');

describe('encryption (AES-256-GCM)', function() {
  describe('round-trip', function() {
    it('decrypt(encrypt(x)) === x for a typical API key', function() {
      var plain = 'sk-abcdef0123456789.glm-4-flash';
      var cipher = encrypt(plain);
      expect(cipher).not.toBe(plain);
      expect(decrypt(cipher)).toBe(plain);
    });

    it('preserves unicode / special characters', function() {
      var plain = '密钥-with-特殊!chars#123';
      expect(decrypt(encrypt(plain))).toBe(plain);
    });
  });

  describe('format & randomness', function() {
    it('produces colon-separated iv:tag:ciphertext with 3 parts', function() {
      var cipher = encrypt('hello');
      expect(cipher.split(':')).toHaveLength(3);
    });

    it('uses a fresh IV every call (ciphertexts differ for same input)', function() {
      var a = encrypt('same-secret');
      var b = encrypt('same-secret');
      expect(a).not.toBe(b); // random IV → different output
      expect(decrypt(a)).toBe('same-secret');
      expect(decrypt(b)).toBe('same-secret');
    });
  });

  describe('edge cases', function() {
    it('encrypt(null/empty) returns null', function() {
      expect(encrypt(null)).toBeNull();
      expect(encrypt('')).toBeNull();
      expect(encrypt(undefined)).toBeNull();
    });

    it('decrypt(null/empty) returns null', function() {
      expect(decrypt(null)).toBeNull();
      expect(decrypt('')).toBeNull();
    });

    it('decrypt returns null for malformed input (wrong part count)', function() {
      expect(decrypt('not-valid')).toBeNull();
      expect(decrypt('only:two')).toBeNull();
      expect(decrypt('a:b:c:d')).toBeNull();
    });

    it('decrypt returns null for tampered ciphertext (auth tag mismatch)', function() {
      var cipher = encrypt('secret-value');
      var parts = cipher.split(':');
      // Flip the first char of the ciphertext to corrupt it.
      // 密文首字符是随机 hex（含 1/16 概率本来就是 '0'），固定改 '0' 会偶发改无可改
      // → 用例随机挂（实测 4/40）；改为翻转成与原值不同的字符，保证必然篡改。
      parts[2] = (parts[2].charAt(0) === '0' ? '1' : '0') + parts[2].slice(1);
      expect(decrypt(parts.join(':'))).toBeNull();
    });
  });
});
