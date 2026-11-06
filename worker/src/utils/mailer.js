'use strict';

/* ===== 邮件发送（Resend HTTP API）=====
 * 自 server/utils/mailer.js 重写。旧栈是"控制台模拟"桩（console.log 即成功）；
 * Cloudflare Workers 无 SMTP，生产方案定为 Resend API（Block 12/Wave2-⑧ 激活）。
 *
 * 「先降级桩后激活」策略（用户已拍板）：
 *   - env.RESEND_TOKEN 缺失 → 抛 MAIL_NOT_CONFIGURED 标记错误（code 属性），
 *     routes/email.js 捕获后统一映射 503 {error:'邮件服务未配置（管理员尚未接入 Resend）'}，
 *     除发信外的 DB 逻辑（token 生成/sha256 入库/过期/一次性使用）照旧栈执行；
 *   - env.RESEND_TOKEN 存在 → fetch https://api.resend.com/emails（from 用 env.MAIL_FROM）。
 *
 * 激活步骤（Block 14 文档用）：
 *   wrangler secret put RESEND_TOKEN   # Resend 控制台 API Key（re_ 开头）
 *   wrangler secret put MAIL_FROM      # 发件人，如 'English Learning <no-reply@example.com>'
 *   （本地 dev 在 .dev.vars 加同名变量；MAIL_FROM 缺省回落 Resend 共享测试发件人
 *    onboarding@resend.dev，仅够发往账号自身邮箱，正式域名需在 Resend 验证）
 */

var RESEND_ENDPOINT = 'https://api.resend.com/emails';
var DEFAULT_FROM = 'onboarding@resend.dev';

function mailNotConfiguredError() {
  var err = new Error('邮件服务未配置（管理员尚未接入 Resend）');
  err.code = 'MAIL_NOT_CONFIGURED';
  return err;
}

/**
 * @param {string} to - 收件人邮箱
 * @param {string} subject - 邮件主题
 * @param {string} htmlBody - HTML 正文
 * @param {Object} env - Worker env（RESEND_TOKEN / MAIL_FROM）
 * @returns {Promise<{success: boolean, id?: string}>}
 */
async function sendMail(to, subject, htmlBody, env) {
  env = env || {};
  if (!env.RESEND_TOKEN) {
    throw mailNotConfiguredError();
  }

  var res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + env.RESEND_TOKEN,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: env.MAIL_FROM || DEFAULT_FROM,
      to: [to],
      subject: subject,
      html: htmlBody
    })
  });

  if (!res.ok) {
    // 上游拒绝：不吞错误（与旧栈"发信失败即 500"语义一致），但避免泄漏 token
    var text = '';
    try { text = (await res.text()).slice(0, 200); } catch (e) { /* 正文读不出可容忍 */ }
    throw new Error('邮件发送失败（Resend HTTP ' + res.status + '）' + (text ? ': ' + text : ''));
  }

  var data = null;
  try { data = await res.json(); } catch (e) { /* 非 JSON 响应可容忍 */ }
  return { success: true, id: data && data.id };
}

module.exports = { sendMail: sendMail };
