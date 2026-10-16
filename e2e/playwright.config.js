/**
 * Playwright 配置
 *
 * - 通过 webServer 自动拉起后端（server/ 的 npm start），PORT 覆盖为 3123，
 *   不与开发用的 3000 端口冲突；dotenv 不会覆盖已存在的环境变量，所以 PORT 生效。
 * - 服务器读取 server/.env（本机开发）；CI 里由 workflow 生成 .env。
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
    command: 'npm --prefix ../server start',
    url: baseURL,
    timeout: 60000,
    reuseExistingServer: !process.env.CI,
    env: {
      PORT,
      NODE_ENV: 'test',
    },
  },
});
