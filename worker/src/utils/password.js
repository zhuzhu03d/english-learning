'use strict';

/* ===== PBKDF2 密码哈希（WebCrypto）=====
 * 替换 bcryptjs（纯 JS 实现在 Workers 免费 10ms CPU 限制下会超时）。
 * 格式：pbkdf2$<iterations>$<saltHex>$<hashHex>——迭代数入库，未来可平滑上调。
 *
 * 已知取舍（记入 DEPLOY.md）：免费层 CPU 预算内取 100k 轮（低于 OWASP 2023
 * 建议的 600k），配合 8 位下限 + 弱口令黑名单（utils/password-policy.js）。
 * 升级付费层后调大 ITERATIONS 即可，存量哈希按各自存储的轮数校验，自动兼容。
 */

var ITERATIONS = 100000;
var SALT_BYTES = 16;
var KEY_BITS = 256;

var te = new TextEncoder();

function toHex(bytes) {
  var out = '';
  for (var i = 0; i < bytes.length; i++) {
    out += ('0' + bytes[i].toString(16)).slice(-2);
  }
  return out;
}

function fromHex(hex) {
  var out = new Uint8Array(hex.length / 2);
  for (var i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return out;
}

function deriveBits(password, salt, iterations) {
  return crypto.subtle.importKey('raw', te.encode(password), 'PBKDF2', false, ['deriveBits'])
    .then(function(key) {
      return crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: iterations },
        key,
        KEY_BITS
      );
    });
}

async function hashPassword(password) {
  var salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  var bits = await deriveBits(String(password), salt, ITERATIONS);
  return 'pbkdf2$' + ITERATIONS + '$' + toHex(salt) + '$' + toHex(new Uint8Array(bits));
}

async function verifyPassword(password, stored) {
  try {
    var parts = String(stored).split('$');
    if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
    var iterations = parseInt(parts[1], 10);
    if (!iterations || iterations < 1000 || iterations > 10000000) return false;
    var salt = fromHex(parts[2]);
    var expected = fromHex(parts[3]);
    var bits = new Uint8Array(await deriveBits(String(password), salt, iterations));
    if (bits.length !== expected.length) return false;
    var diff = 0;
    for (var i = 0; i < bits.length; i++) {
      diff |= bits[i] ^ expected[i];
    }
    return diff === 0;
  } catch (e) {
    return false;
  }
}

module.exports = { hashPassword: hashPassword, verifyPassword: verifyPassword, ITERATIONS: ITERATIONS };
