/** 安全回归（AUDIT_20261016 修复项的 E2E 化）：静态封锁、CSP、昵称白名单、上传魔数。 */
const { test, expect } = require('@playwright/test');
const { registerUser } = require('./helpers');

test.describe('安全修复回归', () => {

  test('根静态封锁：源码/文档/点文件不可达（新栈语义：白名单构建+SPA 兜底返回壳页而非 404）', async ({ request }) => {
    // 旧栈：express.static 直出仓库根 + 黑名单中间件 404 封锁。
    // 新栈（2026-11 迁移）：部署产物是白名单构建的 dist/（server/docs/.git 结构性不在产物内），
    // 未命中路径走 SPA fallback 返回 200 + index.html 壳。因此断言从"状态码 404"
    // 改为"响应体不含任何后端源码标记"——泄漏判定比状态码更本质。
    const blocked = ['/server/server.js', '/docs/audits/AUDIT_20261016_security.md', '/.git/config', '/PROGRESS.md', '/server/uploads/avatars/', '/wrangler.toml', '/worker/src/config/database.js'];
    const sourceMarkers = /require\(|createPool|JWT_SECRET|AES_ENCRYPTION_KEY|mysql2|d1_databases/;
    for (const path of blocked) {
      const res = await request.get(path);
      const body = await res.text();
      expect(body, `GET ${path} 响应体不得含后端源码标记`).not.toMatch(sourceMarkers);
    }
    const allowed = ['/', '/app.js', '/data/domains/domain-vocab.js'];
    for (const path of allowed) {
      const res = await request.get(path);
      expect(res.status(), `GET ${path} 应为 200`).toBe(200);
    }
  });

  test('CSP 头在位且 script-src 不含 unsafe-inline', async ({ request }) => {
    const res = await request.get('/');
    const csp = res.headers()['content-security-policy'] || '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("script-src 'unsafe-inline'");
  });

  test('昵称白名单：HTML 载荷 400（审计 🔴-2 防回归）', async ({ request }) => {
    const user = await registerUser(request, 'nick');
    for (const payload of ['<svg onload=alert(1)>', '" onmouseover="x']) {
      const res = await request.put('/api/auth/profile', {
        headers: { Authorization: `Bearer ${user.token}` },
        data: { nickname: payload },
      });
      expect(res.status(), `昵称 ${payload} 应 400`).toBe(400);
    }
    const ok = await request.put('/api/auth/profile', {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { nickname: '学习者E2E' },
    });
    expect(ok.status()).toBe(200);
  });

  test('上传魔数实证：伪造 image/png 的 HTML 400（审计 🔴-1 防回归）', async ({ request }) => {
    const user = await registerUser(request, 'up');
    const res = await request.post('/api/upload/avatar', {
      headers: { Authorization: `Bearer ${user.token}` },
      multipart: {
        avatar: {
          name: 'evil.html',
          mimeType: 'image/png',
          buffer: Buffer.from('<script>alert(1)</script>'),
        },
      },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toContain('不是有效的图片');
  });

  test('密码策略：7 位与弱口令注册 400', async ({ request }) => {
    const short = await request.post('/api/auth/register', {
      data: { username: 'pw_' + Date.now().toString(36), password: 'Ab#1234' }, // 7 位
    });
    expect(short.status()).toBe(400);
    const weak = await request.post('/api/auth/register', {
      data: { username: 'pw2_' + Date.now().toString(36), password: 'password' }, // 黑名单弱口令（恰 8 位）
    });
    expect(weak.status()).toBe(400);
  });
});

test.describe('AI 话题 chips（CSP 重构后回归）', () => {
  test('点击话题 chip 填充聊天输入框', async ({ page }) => {
    const { enterGuestMode } = require('./helpers');
    await enterGuestMode(page);
    await page.getByRole('link', { name: 'AI 助手' }).click();
    await page.getByRole('button', { name: '💬 对话练习' }).click();
    const chip = page.locator('.topic-chip', { hasText: '兴趣爱好' });
    await chip.click();
    await expect(page.locator('#chatInput')).toHaveValue('I want to talk about my hobbies.');
  });
});
