/**
 * E2E 公共助手：测试账号注册（API）+ UI 登录/游客进入 + XP 读取。
 *
 * 每个用例注册独立账号（用户名带时间戳+随机数），互不污染；
 * 密码满足 8 位 + 非弱口令策略（routes/auth.js 的 password-policy）。
 */
const { expect } = require('@playwright/test');

const TEST_PASSWORD = 'E2eTest#2026';

function uniqueUsername(prefix) {
  // 用户名上限 20 字符（auth.js 注册校验），压缩长度
  const tag = Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6);
  return (prefix || 'e2e').slice(0, 6) + '_' + tag;
}

/** 通过 API 注册新用户，返回 { username, password, token }。 */
async function registerUser(request, prefix) {
  const username = uniqueUsername(prefix);
  const res = await request.post('/api/auth/register', {
    data: { username, password: TEST_PASSWORD },
  });
  if (res.status() !== 200 && res.status() !== 201) {
    throw new Error(`register failed: ${res.status()} ${await res.text()}`);
  }
  const body = await res.json();
  return { username, password: TEST_PASSWORD, token: body.token };
}

/** 通过 UI 登录（登录遮罩表单）。调用前页面应处于未登录态（遮罩可见）。 */
async function loginViaUI(page, username, password) {
  await page.getByRole('textbox', { name: '用户名' }).fill(username);
  await page.getByRole('textbox', { name: '密码' }).fill(password);
  await page.getByRole('button', { name: '登 录' }).click();
  await expect(page.locator('#authOverlay')).toBeHidden({ timeout: 10000 });
  await expect(page.locator('#navUsername')).toHaveText(username);
}

/** 进入游客模式（登录遮罩上的按钮）。 */
async function enterGuestMode(page) {
  await page.goto('/');
  await page.getByRole('button', { name: '游客模式' }).click();
  await expect(page.locator('#authOverlay')).toBeHidden();
  await expect(page.locator('#navUsername')).toHaveText('游客');
}

/** 读取导航栏当前 XP 数字。 */
async function readXp(page) {
  const text = await page.locator('#totalXP').textContent();
  return parseInt(text, 10) || 0;
}

module.exports = { TEST_PASSWORD, uniqueUsername, registerUser, loginViaUI, enterGuestMode, readXp };
