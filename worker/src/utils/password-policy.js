/**
 * 密码策略 — 审计 🟡-6：原策略仅 ≥6 字符，无常见弱口令黑名单。
 * auth.js（注册/改密）与 email.js（重置）三处共用同一份策略，保证口径一致。
 * 只拦新设置的密码，已注册用户的存量密码不受影响。
 */

var MIN_PASSWORD_LENGTH = 8;

// 常见弱口令黑名单（中英文场景高频，命中直接 400，不进 bcrypt）
var TOP_COMMON_PASSWORDS = [
  '123456', 'password', '12345678', 'qwerty', 'abc123', '111111', '123123',
  'admin123', 'letmein', 'iloveyou', 'welcome', 'monkey', 'dragon', 'sunshine',
  'princess', 'football', 'baseball', 'master', 'shadow', 'superman', 'trustno1',
  'password1', 'p@ssw0rd', 'qazwsx', '1qaz2wsx', '1q2w3e4r', 'a123456',
  '123456789', '1234567890', '000000', '666666', '888888', 'abc123456',
  'qwerty123', 'iloveyou1', 'woaini', 'woaini520', '5201314'
];

/**
 * 校验新密码强度。
 * @param {string} password - 待设置的新密码
 * @returns {Object} { valid: boolean, error?: string } — error 为可直接下发的中文提示
 *
 * 迁移期加固（Block 15 缓冲项，仅 worker/ 栈；server/ 冻结不改）：
 * 黑名单精确匹配会被后缀变体绕过（password123/password1! 等）——
 * 去除尾部数字/常见符号后再次比对黑名单。
 */
function validatePasswordStrength(password) {
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return { valid: false, error: '密码至少' + MIN_PASSWORD_LENGTH + '个字符' };
  }
  var lower = String(password).toLowerCase();
  if (TOP_COMMON_PASSWORDS.indexOf(lower) !== -1) {
    return { valid: false, error: '密码过于简单' };
  }
  var stripped = lower.replace(/[0-9!@#$%^&*._-]+$/, '');
  if (stripped && stripped !== lower && TOP_COMMON_PASSWORDS.indexOf(stripped) !== -1) {
    return { valid: false, error: '密码过于简单' };
  }
  return { valid: true };
}

module.exports = {
  MIN_PASSWORD_LENGTH: MIN_PASSWORD_LENGTH,
  TOP_COMMON_PASSWORDS: TOP_COMMON_PASSWORDS,
  validatePasswordStrength: validatePasswordStrength
};
