/** 认证流：游客模式进入/退出保数据、UI 注册登录、API 账号 UI 登录。 */
const { test, expect } = require('@playwright/test');
const { registerUser, loginViaUI, enterGuestMode } = require('./helpers');

test.describe('认证与游客模式', () => {

  test('未登录显示登录遮罩，含游客模式入口', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#authOverlay')).toBeVisible();
    await expect(page.getByRole('button', { name: '游客模式' })).toBeVisible();
  });

  test('游客模式进入 → 刷新保持 → 学习动作记账 → 退出回遮罩且数据保留', async ({ page }) => {
    await enterGuestMode(page);
    // 刷新保持游客态
    await page.reload();
    await expect(page.locator('#authOverlay')).toBeHidden();
    await expect(page.locator('#navUsername')).toHaveText('游客');

    // 游客浏览写作/语法页不发任何业务 API 请求
    const apiCalls = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/') && !req.url().includes('/api/auth')) apiCalls.push(req.url());
    });
    await page.getByRole('link', { name: '写作练习' }).click();
    await page.getByRole('link', { name: '语法练习' }).click();
    await page.waitForTimeout(800);
    expect(apiCalls).toEqual([]);

    // 退出 → 遮罩回归，本地进度保留
    await page.getByRole('button', { name: '退出' }).click();
    await expect(page.locator('#authOverlay')).toBeVisible();
    const saved = await page.evaluate(() => localStorage.getItem('englishLearnState'));
    expect(saved).not.toBeNull();
  });

  test('API 注册的账号可通过 UI 登录并显示用户名', async ({ page, request }) => {
    const user = await registerUser(request, 'login');
    await page.goto('/');
    await loginViaUI(page, user.username, user.password);
    await expect(page.locator('#navUsername')).toHaveText(user.username);
  });

  test('UI 注册新账号 → 直接进入应用', async ({ page }) => {
    const username = 'ui_' + Date.now().toString(36);
    await page.goto('/');
    await page.getByRole('tab', { name: '注册' }).click();
    await page.getByRole('textbox', { name: '用户名' }).fill(username);
    await page.getByRole('textbox', { name: '密码' }).first().fill('E2eTest#2026');
    await page.getByRole('textbox', { name: '确认密码' }).fill('E2eTest#2026');
    await page.getByRole('button', { name: '注 册' }).click();
    await expect(page.locator('#authOverlay')).toBeHidden({ timeout: 10000 });
    await expect(page.locator('#navUsername')).toHaveText(username);
  });

  test('错误密码登录被拒，遮罩不消失', async ({ page, request }) => {
    const user = await registerUser(request, 'bad');
    await page.goto('/');
    await page.getByRole('textbox', { name: '用户名' }).fill(user.username);
    await page.getByRole('textbox', { name: '密码' }).fill('WrongPass#999');
    await page.getByRole('button', { name: '登 录' }).click();
    await page.waitForTimeout(1500);
    await expect(page.locator('#authOverlay')).toBeVisible();
  });
});
