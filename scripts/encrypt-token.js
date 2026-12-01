#!/usr/bin/env node
/**
 * GitHub Token 加密存储工具（AES-256-GCM）
 *
 * 用法（passphrase 统一走环境变量 TOKEN_PASS，token 走 stdin 或命令行）：
 *   加密：  TOKEN_PASS=xxx node scripts/encrypt-token.js save            （token 从 stdin 粘贴）
 *           TOKEN_PASS=xxx node scripts/encrypt-token.js save <token>
 *   解密：  TOKEN_PASS=xxx node scripts/encrypt-token.js read
 *
 * - 密文存放在 TOKEN_FILE，请确保该文件不要提交到仓库
 * - passphrase 不传时从环境变量 TOKEN_PASS 取；都没有则交互式输入
 */
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const TOKEN_FILE = path.join(__dirname, '..', '.secrets', 'github.token.enc');

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.stdoutMuted = true;
  const origWrite = rl._writeToOutput;
  rl._writeToOutput = function (s) {
    if (rl.stdoutMuted && s.includes(question)) origWrite.call(rl, s);
    else if (rl.stdoutMuted) origWrite.call(rl, '*');
    else origWrite.call(rl, s);
  };
  return new Promise((res) => rl.question(question, (a) => { rl.close(); res(a); }));
}

function keyFrom(passphrase) {
  return crypto.scryptSync(passphrase, 'english-learning-token-salt', 32);
}

function encrypt(token, passphrase) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyFrom(passphrase), iv);
  const enc = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  const payload = {
    v: 1,
    alg: 'aes-256-gcm',
    iv: iv.toString('hex'),
    tag: cipher.getAuthTag().toString('hex'),
    data: enc.toString('hex'),
    createdAt: new Date().toISOString(),
  };
  fs.mkdirSync(path.dirname(TOKEN_FILE), { recursive: true });
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(payload, null, 2), { mode: 0o600 });
  console.log('已加密保存到 ' + TOKEN_FILE);
}

function decrypt(passphrase) {
  if (!fs.existsSync(TOKEN_FILE)) {
    console.error('未找到加密文件：' + TOKEN_FILE);
    process.exit(1);
  }
  const p = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8'));
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', keyFrom(passphrase), Buffer.from(p.iv, 'hex'));
    decipher.setAuthTag(Buffer.from(p.tag, 'hex'));
    return decipher.update(p.data, 'hex', 'utf8') + decipher.final('utf8');
  } catch {
    console.error('解密失败：passphrase 错误或文件已损坏。');
    process.exit(1);
  }
}

async function main() {
  const [cmd, tokenArg, passArg] = process.argv.slice(2);

  if (cmd === 'save') {
    let token = tokenArg || (await ask('粘贴 GitHub Token: '));
    const pass = process.env.TOKEN_PASS || (await ask('设置 passphrase: '));
    if (!token || !pass) { console.error('token 和 passphrase 都不能为空'); process.exit(1); }
    encrypt(token, pass);
  } else if (cmd === 'read') {
    const pass = process.env.TOKEN_PASS || (await ask('输入 passphrase: '));
    process.stdout.write(decrypt(pass));
  } else {
    console.log('用法: node scripts/encrypt-token.js save|read [参数]');
    process.exit(1);
  }
}

main();
