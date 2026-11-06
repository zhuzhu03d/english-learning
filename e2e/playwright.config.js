/**
 * Playwright 配置
 *
 * - 通过 webServer 自动拉起后端。2026-11 迁移后新栈为 worker/（Cloudflare
 *   Workers + D1，wrangler dev 本地模式），端口保持 3123 不与开发 3000 冲突。
 * - 旧栈（server/ npm start）保留可切回：把 command 换回 'npm --prefix ../server start'。
 * - 复用已运行的开发服务器仅限本地（CI 每次全新起）。
 */
const { defineConfig } = require('@playwright/test');

const PORT = process.env.E2E_PORT || '3123';
const baseURL = `http://localhost:${PORT}`;

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    headless: true,
    locale: 'zh-CN',
    actionTimeout: 8000,
  },
  webServer: {
    command: 'npx wrangler dev --port 3123',
    cwd: '../worker',
    url: baseURL,
    timeout: 120000,
    reuseExistingServer: !process.env.CI,
  },
});
