/** 口语情景对话 + 全站页面渲染巡检（无 JS 错误）。 */
const { test, expect } = require('@playwright/test');
const { enterGuestMode } = require('./helpers');

test.describe('口语情景对话（游客）', () => {
  test('情景列表 14 个，进入餐厅场景→提交回答→出得分', async ({ page }) => {
    await enterGuestMode(page);
    await page.getByRole('link', { name: '口语练习' }).click();
    await page.getByRole('button', { name: '💬 情景对话' }).click();
    const cards = page.getByRole('button', { hasText: '句对话' });
    await expect.poll(() => cards.count(), { timeout: 8000 }).toBeGreaterThanOrEqual(14);

    await page.getByRole('button', { name: /At the Restaurant/ }).click();
    await expect(page.getByText(/回答框架/).first()).toBeVisible();
    await page.getByRole('textbox', { name: /用英文输入你的回应/ }).fill('Yes, I have a reservation for two.');
    await page.getByRole('button', { name: '提交回答' }).click();
    await expect(page.getByText(/得分 \d+/).first()).toBeVisible({ timeout: 8000 });
  });
});

// 全站巡检：19 个导航页逐页打开，断言标题文案，收集 console/pageerror 并要求为空。
const PAGES = [
  ['首页', '开始你的英语学习之旅'],
  ['单词学习', '使用闪卡模式记忆单词'],
  ['语法练习', '选择正确的答案完成句子'],
  ['阅读理解', '阅读短文'],
  ['听力练习', '听英语句子'],
  ['写作练习', '根据提示写英语短文'],
  ['完形填空', '从上下文中选择合适的单词'],
  ['口语练习', '跟读句子'],
  ['单词游戏', '通过趣味游戏巩固单词记忆'],
  ['每日挑战', '限时综合测试'],
  ['水平测试', '全面评估你的英语水平'],
  ['语法手册', '系统学习英语语法规则'],
  ['学习进度', '查看你的学习记录'],
  ['AI 助手', '接入智谱 GLM'],
  ['翻译分析', '粘贴英文文本'],
  ['错题本', '收集做错的题目'],
  ['数据统计', '深入了解你的学习趋势'],
  ['学习计划', '制定目标'],
  ['排行榜', '看看你在学习者中的排名'],
  ['好友', '关注其他学习者'],
];

test.describe('全站页面渲染巡检（游客）', () => {
  test(`每个页面打开都渲染标题且零 JS 错误（${PAGES.length} 页）`, async ({ page }) => {
    const errors = [];
    let currentPage = '(init)';
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`[console@${currentPage}] ${msg.text().slice(0, 300)}`);
    });
    page.on('pageerror', (err) => errors.push(`[pageerror@${currentPage}] ${String(err).slice(0, 150)}`));

    await enterGuestMode(page);
    for (const [linkName, expectedText] of PAGES) {
      currentPage = linkName;
      await page.getByRole('link', { name: linkName }).click();
      await expect(
        page.locator('.page.active').getByText(expectedText).first(),
        `页面「${linkName}」应包含「${expectedText}」`
      ).toBeVisible({ timeout: 6000 });
    }
    expect(errors, '巡检期间不应有 JS 错误').toEqual([]);
  });

  test('移动端视口：汉堡菜单分组折叠可用', async ({ page }) => {
    await enterGuestMode(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: '菜单' }).click();
    await page.getByRole('button', { name: /学习内容/ }).click();
    await expect(page.getByRole('link', { name: '单词学习' })).toBeVisible();
  });
});
