# DEPLOY — Cloudflare 免费层部署 Runbook

> 迁移后唯一部署路径。执行前置条件：本机 `node ≥ 18`、已 `npm install`（worker/ 目录）、
> 有 Cloudflare 账号。**全程免费层可用**（Workers 100k req/天、D1 5GB/500 万行读每天、R2 10GB）。
> 大陆访问：`*.workers.dev` 默认域基本不可靠，**必须绑自有域名**（见第 6 步）。

## 0. 登录

```bash
cd worker
npx wrangler login          # 浏览器授权一次
npx wrangler whoami         # 确认账号
```

## 1. 创建远端资源（一次性）

```bash
npx wrangler d1 create english_learning
# 输出给出 database_id → 回填 wrangler.toml 的 [[d1_databases]] database_id
npx wrangler r2 bucket create english-learning-uploads   # 与 wrangler.toml 同名即用
```

## 2. 迁移 + 种子（远端 D1）

```bash
npm run migrate:remote      # 0001-0027 全部应用（幂等，可重复执行）
node scripts/seed-vocabulary.js --remote   # 若 seed 脚本未带 --remote 支持，
node scripts/seed-games.js --remote        # 用 wrangler d1 execute --remote --file=<seed 生成的 sql>
node scripts/seed-grammar.js --remote      # （seed 脚本生成的 SQL 文件在执行时打印路径）
node scripts/seed-reading.js --remote
node scripts/seed-listening.js --remote
node scripts/seed-writing.js --remote
```

> 种子幂等（UNIQUE + INSERT OR IGNORE / upsert），重复执行安全。
> 注意 D1 限制：单语句绑定参数 ≤100、单库 500MB（免费层）——本仓种子已分批。

## 3. 生产 Secrets

```bash
npx wrangler secret put JWT_SECRET          # node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
npx wrangler secret put AES_ENCRYPTION_KEY  # 64 位 hex；⚠️ 一旦有用户存 AI key 后不可更换（解不开）
# 平台托管 AI（强烈建议，用户价值最大的一步）：
npx wrangler secret put PLATFORM_GLM_TOKEN  # 智谱 open.bigmodel.cn 免费注册 → 创建 API Key（glm-4-flash 免费）
                                            # 配置后所有登录用户开箱可用 AI（默认 20 次/人/天）
npx wrangler secret put PLATFORM_AI_DAILY_LIMIT  # 可选，默认 20
# 邮件激活（可选，降级桩无需此步）：
npx wrangler secret put RESEND_TOKEN        # Resend 控制台 API Key（re_ 开头）
npx wrangler secret put MAIL_FROM           # 例: 'English Learning <no-reply@yourdomain.com>'（需在 Resend 验证域名）
```

## 4. 部署

```bash
npm run deploy              # = build-assets（白名单复制前端到 dist/）+ wrangler deploy
curl https://<workers.dev 子域>/api/health   # {"ok":true} 即成功
```

- 静态资产走 CDN 边缘（免费、不计 Workers 额度）；`/api/*` 进 Worker。
- 已知取舍：大陆访问 workers.dev 域不稳定 → 第 6 步绑域名。

## 5. 上线验收清单（对照 PLAN_20261106 成功标准）

- [ ] `/api/health` 200
- [ ] 首页渲染、注册→登录→学习→`PUT /api/state`→刷新后状态回读
- [ ] AI：设置页保存智谱 key → `POST /api/ai/chat` 真实回复
- [ ] 词汇/游戏/语法/阅读/听力/写作/口语 各模块可开一局
- [ ] 排行榜有数据、好友关注/发帖/私信走通
- [ ] 邮件：未配 Resend 时返回 503「邮件服务未配置」（预期）；配置后 bind/forgot 全链路
- [ ] 头像上传 → URL 可访问；伪造扩展名 400
- [ ] e2e（可选）：`cd e2e && E2E_PORT=3123 npx playwright test`（对线上跑改 baseURL）

## 6. 自定义域名（大陆可达的关键一步）

1. 域名接入 Cloudflare（免费计划，NS 切换生效 10 分钟~24 小时）
2. Workers & Pages → english-learning-platform → Settings → Domains & Routes → **Add Custom Domain**（如 `en.yourdomain.com`），证书自动签发
3. DNS 由 Cloudflare 托管即自动解析，无需额外配置

## 7. 运维速查

| 事项 | 命令/位置 |
|---|---|
| 看实时日志 | `npx wrangler tail` |
| 手动重部署 | `npm run deploy` |
| D1 备份/回档 | Dashboard → Storage & Databases → D1 → english_learning → **Time Travel**（免费，近 30 天任意时点回档） |
| 用量看板 | Dashboard → Workers（请求数）、D1（读/写行数）、R2（存储量） |
| CI 部署（可选） | GitHub Actions 额度恢复后：secret `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`，`npx wrangler deploy`（现有 workflow_dispatch 手动触发器可复用） |
| 回滚 | `npx wrangler rollback`（Worker 版本级）；D1 用 Time Travel |

## 8. 已知限制（如实告知）

- 免费层 Workers CPU 10ms/请求：PBKDF2 100k 轮已按此调低（低于 OWASP 600k 建议，配合密码策略兜底）；升级付费层可调高 `worker/src/utils/password.js` 的 ITERATIONS
- D1 无交互式事务：提交类流程为「条件占位 + batch 原子写」，依赖客户端同步幂等自愈（PLAN §二.2）
- Speaking 的 AI 语义评估未接入（本地发音评估降级运行）；writing 同理已用本地规则评估器
- 邮件默认降级桩（503），配置 RESEND_TOKEN 后原路激活
- reports 模块砍除（半成品，证据见 wave2-lane6 提交）
