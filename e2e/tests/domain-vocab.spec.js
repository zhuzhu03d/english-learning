/** 领域词汇（新功能）：模式切换/词表/搜索/闪卡 XP/测验 XP。 */
const { test, expect } = require('@playwright/test');
const { enterGuestMode, readXp } = require('./helpers');

test.describe('领域词汇', () => {
  test.beforeEach(async ({ page }) => {
    await enterGuestMode(page);
    await page.getByRole('link', { name: '单词学习' }).click();
    await page.getByRole('tab', { name: '领域词汇' }).click();
  });

  test('七个领域加载（含考试·雅思/托福），词表渲染 15 词带音标/中文/例句', async ({ page }) => {
    await expect(page.locator('#domainSelect')).toHaveValue('0');
    const options = page.locator('#domainSelect option');
    await expect(options).toHaveCount(7);
    // 默认第一个子类词表渲染
    await expect(page.locator('#domainWordList .domain-word-row')).toHaveCount(15);
    await expect(page.locator('.dw-word').first()).toBeVisible();
    await expect(page.locator('.dw-example').first()).toContainText(/[A-Za-z]/);
  });

  test('切到科研与大模型 → 大模型与提示子类 → 关键术语在列', async ({ page }) => {
    await page.locator('#domainSelect').selectOption({ label: '🔬 科研与大模型' });
    await page.getByRole('button', { name: '大模型与提示 (15)' }).click();
    await expect(page.locator('#domainWordList .domain-word-row')).toHaveCount(15);
    const text = await page.locator('#domainWordList').innerText();
    for (const term of ['prompt', 'token', 'hallucination', 'RAG']) {
      expect(text.toLowerCase()).toContain(term.toLowerCase());
    }
  });

  test('搜索过滤：中文关键词命中唯一词条', async ({ page }) => {
    await page.locator('#domainSearch').fill('议程');
    await expect(page.locator('#domainWordList .domain-word-row')).toHaveCount(1);
    await expect(page.locator('.dw-word').first()).toHaveText('agenda');
  });

  test('闪卡：开始→翻卡→认识 +10XP 且记录 dv- 前缀', async ({ page }) => {
    const before = await readXp(page);
    await page.getByRole('tab', { name: '🃏 闪卡' }).click();
    await page.getByRole('button', { name: '开始闪卡' }).click();
    const card = page.getByRole('button', { name: '领域词汇闪卡，点击翻转查看释义' });
    await expect(card).toContainText(/[A-Za-z]/);
    await card.click();
    await page.getByRole('button', { name: '认识了 ✓' }).click();
    await expect.poll(() => readXp(page)).toBeGreaterThanOrEqual(before + 10);
    const learned = await page.evaluate(() =>
      (JSON.parse(localStorage.getItem('englishLearnState') || '{}').learnedWords || [])
        .filter((k) => k.indexOf('dv-') === 0).length
    );
    expect(learned).toBeGreaterThanOrEqual(1);
  });

  test('测验：10 题作答完毕出结果页，XP 增加不超过 50', async ({ page }) => {
    const before = await readXp(page);
    await page.getByRole('tab', { name: '🎯 测验' }).click();
    await page.getByRole('button', { name: '开始测验' }).click();
    for (let i = 0; i < 10; i++) {
      await page.locator('.domain-quiz-opt').first().waitFor({ timeout: 5000 });
      await page.locator('.domain-quiz-opt').first().click();
      await page.getByRole('button', { name: i === 9 ? '查看结果' : '下一题' }).click();
    }
    await expect(page.getByText(/测验完成：\d+ \/ 10/)).toBeVisible();
    const after = await readXp(page);
    expect(after - before).toBeLessThanOrEqual(50);
  });
});
