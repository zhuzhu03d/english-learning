'use strict';

/* ===== JWT HS256（WebCrypto HMAC）=====
 * 替换 jsonwebtoken。算法显式固定 HS256（审计 M4：防 alg:none/算法混淆），
 * 签名校验用恒定时间比较。载荷契约与旧栈一致：{ userId, username, role, iat, exp }。
 */

var te = new TextEncoder();

function b64urlFromBytes(bytes) {
  var s = '';
  for (var i = 0; i < bytes.length; i++) {
    s += String.fromCharCode(bytes[i]);
  }
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlToString(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return atob(s);
}

function hmacKey(secret) {
  return crypto.subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function signToken(payload, secret, expiresInSeconds) {
  var now = Math.floor(Date.now() / 1000);
  var header = { alg: 'HS256', typ: 'JWT' };
  var body = {};
  for (var k in payload) body[k] = payload[k];
  body.iat = now;
  body.exp = now + expiresInSeconds;

  var h = b64urlFromBytes(te.encode(JSON.stringify(header)));
  var p = b64urlFromBytes(te.encode(JSON.stringify(body)));
  var key = await hmacKey(secret);
  var sig = await crypto.subtle.sign('HMAC', key, te.encode(h + '.' + p));
  return h + '.' + p + '.' + b64urlFromBytes(new Uint8Array(sig));
}

async function verifyToken(token, secret) {
  try {
    var parts = String(token).split('.');
    if (parts.length !== 3) return null;
    var key = await hmacKey(secret);
    var sig = await crypto.subtle.sign('HMAC', key, te.encode(parts[0] + '.' + parts[1]));
    var expected = b64urlFromBytes(new Uint8Array(sig));
    // 恒定时间比较
    if (expected.length !== parts[2].length) return null;
    var diff = 0;
    for (var i = 0; i < expected.length; i++) {
      diff |= expected.charCodeAt(i) ^ parts[2].charCodeAt(i);
    }
    if (diff !== 0) return null;

    var header = JSON.parse(b64urlToString(parts[0]));
    if (header.alg !== 'HS256') return null;
    var payload = JSON.parse(b64urlToString(parts[1]));
    if (!payload.exp || Math.floor(Date.now() / 1000) >= payload.exp) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

async function sha256Hex(str) {
  var digest = await crypto.subtle.digest('SHA-256', te.encode(str));
  var bytes = new Uint8Array(digest);
  var out = '';
  for (var i = 0; i < bytes.length; i++) {
    out += ('0' + bytes[i].toString(16)).slice(-2);
  }
  return out;
}

module.exports = { signToken: signToken, verifyToken: verifyToken, sha256Hex: sha256Hex };
