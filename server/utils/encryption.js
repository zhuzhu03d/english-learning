var crypto = require('crypto');

var ALGORITHM = 'aes-256-gcm';
var PLACEHOLDER_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

// 审计 C1：不再用硬编码占位密钥做静默兜底。
// 生产环境由 server.js validateConfig() 在启动期强制校验 AES_ENCRYPTION_KEY（缺失/占位/格式错即拒绝启动）。
// 此处仅在 env 缺失时用占位 key 让模块可加载（测试场景），并打警告提醒配置。
var keyHex = process.env.AES_ENCRYPTION_KEY;
if (!keyHex) {
  console.warn('WARNING: AES_ENCRYPTION_KEY not set — using insecure placeholder. Server startup validation will block this in production.');
  keyHex = PLACEHOLDER_KEY;
}
var KEY = Buffer.from(keyHex, 'hex');

function encrypt(text) {
  if (!text) return null;
  var iv = crypto.randomBytes(16);
  var cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  var encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  var tag = cipher.getAuthTag();
  return iv.toString('hex') + ':' + tag.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(encryptedText) {
  if (!encryptedText) return null;
  var parts = encryptedText.split(':');
  if (parts.length !== 3) return null;
  var iv = Buffer.from(parts[0], 'hex');
  var tag = Buffer.from(parts[1], 'hex');
  var encrypted = Buffer.from(parts[2], 'hex');
  var decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(tag);
  try {
    return decipher.update(encrypted, null, 'utf8') + decipher.final('utf8');
  } catch (e) {
    return null;
  }
}

module.exports = { encrypt: encrypt, decrypt: decrypt };
