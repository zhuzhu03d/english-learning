'use strict';

/* ===== AES-256-GCM（WebCrypto，异步）=====
 * 自 server/utils/encryption.js 移植。两处签名变化：
 *   1. encrypt/decrypt 变异步（WebCrypto 全 async），调用方 await
 *   2. 密钥显式传参（keyHex），不再模块加载期读 env——Workers 无启动钩子，
 *      校验在调用处（ routes/ai.js、routes/data.js 读 c.env.AES_ENCRYPTION_KEY）
 * 线格式与旧栈一致：iv:tag:ct（均 hex）；IV 用 12 字节（WebCrypto 推荐）。
 * 解密失败（密钥不符/数据篡改）返回 null，不抛错——与旧栈语义一致。
 */

var KEY_BYTES = 32;
var IV_BYTES = 12;
var TAG_BYTES = 16;
var PLACEHOLDER_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

function hexToBytes(hex) {
  var out = new Uint8Array(hex.length / 2);
  for (var i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return out;
}

function bytesToHex(bytes) {
  var out = '';
  for (var i = 0; i < bytes.length; i++) {
    out += ('0' + bytes[i].toString(16)).slice(-2);
  }
  return out;
}

function resolveKey(keyHex) {
  if (!keyHex || !/^[0-9a-fA-F]{64}$/.test(String(keyHex)) || String(keyHex).toLowerCase() === PLACEHOLDER_KEY) {
    throw new Error('AES_ENCRYPTION_KEY 缺失、非法或为占位值（须 64 位 hex）');
  }
  return crypto.subtle.importKey('raw', hexToBytes(String(keyHex)), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function encrypt(text, keyHex) {
  if (!text) return null;
  var key = await resolveKey(keyHex);
  var iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  var combined = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv, tagLength: 128 },
    key,
    new TextEncoder().encode(String(text))
  ));
  // WebCrypto 输出 ct||tag；拆开保持 iv:tag:ct 线格式
  var ct = combined.subarray(0, combined.length - TAG_BYTES);
  var tag = combined.subarray(combined.length - TAG_BYTES);
  return bytesToHex(iv) + ':' + bytesToHex(tag) + ':' + bytesToHex(ct);
}

async function decrypt(encryptedText, keyHex) {
  if (!encryptedText) return null;
  // 密钥校验在 try 外：配置错误必须显式抛出，不能被吞成 null（那会被误报为数据损坏）
  var key = await resolveKey(keyHex);
  try {
    var parts = String(encryptedText).split(':');
    if (parts.length !== 3) return null;
    var iv = hexToBytes(parts[0]);
    var tag = hexToBytes(parts[1]);
    var ct = hexToBytes(parts[2]);
    var combined = new Uint8Array(ct.length + tag.length);
    combined.set(ct, 0);
    combined.set(tag, ct.length);

    var plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv, tagLength: 128 },
      key,
      combined
    );
    return new TextDecoder().decode(plain);
  } catch (e) {
    return null;
  }
}

module.exports = { encrypt: encrypt, decrypt: decrypt };
