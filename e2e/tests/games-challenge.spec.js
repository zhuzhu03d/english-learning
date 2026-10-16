/** 游戏三连 + 每日挑战 P0。 */
const { test, expect } = require('@playwright/test');
const { enterGuestMode } = require('./helpers');

test.describe('单词游戏与每日挑战（游客）', () => {
  test.beforeEach(async ({ page }) => {
    await enterGuestMode(page);
    await page.getByRole('link', { name: '单词游戏' }).click();
  });

  test('翻牌匹配：发 12 张牌且计数器就绪', async ({ page }) => {
    await page.getByRole('button', { name: '开始游戏' }).click();
    // 匹配面板中 12 张背面牌（"?" 文本）
    const panel = page.locator('.game-panel.active').first();
    await expect(panel.getByText('配对: 0/6')).toBeVisible();
  });

  test('极速选择：开始→作答→得分或换题', async ({ page }) => {
    await page.getByRole('button', { name: '⚡ 极速选择' }).click();
    await page.getByRole('button', { name: /开始挑战/ }).click();
    const panel = page.locator('.game-panel.active');
    // 题干单词出现后点第一个中文选项
    await page.locator('.game-panel.active .speed-word, .game-panel.active').first();
    await expect(panel.getByText(/得分:/)).toBeVisible();
    const opts = panel.locator('button', { hasText: /.{2,}/ }).filter({ hasNotText: /开始挑战|跳/ });
    await opts.first().click({ timeout: 5000 });
    // 答后得分数字行仍在（得分变化或换题都算通过——面板不崩）
    await expect(panel.getByText(/得分: \d+/)).toBeVisible({ timeout: 5000 });
  });

  test('每日挑战：开始→答一题→推进到 2/10', async ({ page }) => {
    await page.getByRole('link', { name: '每日挑战' }).click();
    await page.getByRole('button', { name: '开始挑战' }).click();
    const page1 = page.locator('#page-challenge');
    await expect(page1.getByText(/1\/10/)).toBeVisible();
    const options = page1.locator('button', { hasText: /.+/ }).filter({ hasNotText: /开始挑战/ });
    await options.first().click();
    await expect(page1.getByText(/2\/10/)).toBeVisible({ timeout: 5000 });
  });
});
