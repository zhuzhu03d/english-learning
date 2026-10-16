/** 五大学习模块 P0：分级闪卡/阅读/完形/听力/写作（游客本地模式，确定性最高）。 */
const { test, expect } = require('@playwright/test');
const { enterGuestMode, readXp } = require('./helpers');

test.describe('学习模块（游客本地模式）', () => {
  test.beforeEach(async ({ page }) => {
    await enterGuestMode(page);
  });

  test('分级闪卡：开始→翻卡→认识 +10XP', async ({ page }) => {
    await page.getByRole('link', { name: '单词学习' }).click();
    await page.getByRole('button', { name: '开始学习' }).click();
    const card = page.getByRole('button', { name: '单词闪卡，点击翻转查看释义' });
    await expect(card).toContainText(/[A-Za-z]/);
    const before = await readXp(page);
    await card.click();
    await page.getByRole('button', { name: '认识了 ✓' }).click();
    await expect
      .poll(() => readXp(page), { timeout: 5000 })
      .toBeGreaterThanOrEqual(before + 10);
  });

  test('阅读：出题→作答→提交出结果', async ({ page }) => {
    await page.getByRole('link', { name: '阅读理解' }).click();
    await page.getByRole('button', { name: '开始阅读' }).click();
    // 本地题库随机文章：断言题目（单选）与提交按钮就绪
    const radios = page.locator('#page-reading input[type="radio"]');
    await expect(radios.first()).toBeVisible({ timeout: 5000 });
    expect(await radios.count()).toBeGreaterThanOrEqual(4);
    // 逐题选每题第一个选项后提交
    const count = await radios.count();
    for (let i = 0; i < count; i += 4) {
      await radios.nth(i).check();
    }
    await page.getByRole('button', { name: '提交答案' }).click();
    // 结果区块（#readingResult：Score: X / Y (Z%)）
    await expect(page.locator('#readingResult')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('#readingResult')).toContainText(/Score: \d+ \/ \d+/);
  });

  test('完形填空：开始→作答→出现判分反馈', async ({ page }) => {
    await page.getByRole('link', { name: '完形填空' }).click();
    await page.getByRole('button', { name: '开始练习' }).click();
    // 稳定计数器：题目: 1/5（不同 passage 的空格形态不一，不用题干断言）
    await expect(page.locator('#page-cloze').getByText(/题目: 1\/5/)).toBeVisible({ timeout: 5000 });
    // 点任意一个选项词按钮（作答后出现「下一题」）
    const opts = page.locator('#page-cloze button', { hasText: /.+/ }).filter({
      hasNotText: /开始练习|下一题|初级|中级|高级/,
    });
    await opts.first().click();
    await expect(page.getByRole('button', { name: '下一题' })).toBeVisible({ timeout: 5000 });
  });

  test('听力：开始→播放计数递减→提交推进', async ({ page }) => {
    await page.getByRole('link', { name: '听力练习' }).click();
    await page.getByRole('button', { name: '开始练习' }).click();
    await expect(page.getByRole('button', { name: '🔊 播放句子' })).toBeVisible();
    await page.getByRole('button', { name: '🔊 播放句子' }).click();
    await expect(page.getByText(/可播放 1 \/ 3 次/)).toBeVisible({ timeout: 5000 });
    await page.getByRole('textbox', { name: '输入你听到的句子...' }).fill('anything');
    await page.getByRole('button', { name: '检查' }).click();
    // 判分后进入下一题/完成态（本地模式文案）
    await expect(page.locator('#page-listening')).toContainText(/下一题|完成|得分/, { timeout: 8000 });
  });

  test('写作（游客）：获取题目→提示区出现英文题目', async ({ page }) => {
    await page.getByRole('link', { name: '写作练习' }).click();
    await page.getByRole('button', { name: '获取题目' }).click();
    await expect
      .poll(async () => {
        const text = await page.locator('#page-writing').innerText();
        // 本地题库的提示词为英文句子（出现连续 3 个以上字母单词即视为出题成功）
        return /[A-Za-z]{3,}\s+[A-Za-z]{3,}/.test(text) && text.includes('写作题目');
      }, { timeout: 5000 })
      .toBe(true);
  });
});
