var crypto = require('crypto');

var ALGORITHM = 'aes-256-gcm';
var KEY = Buffer.from(process.env.AES_ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef', 'hex');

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
