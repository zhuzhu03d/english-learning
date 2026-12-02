# LearnEnglish · 英语学习平台

中文界面、英语内容的全栈英语学习 Web 平台。前端原生 JS（ES5，无框架、无构建），后端 Cloudflare Workers + D1 + R2。

> 当前状态：开发与打磨已收口，**待部署上线**（见 [`worker/DEPLOY.md`](worker/DEPLOY.md)）；交接记录见 [`PROGRESS.md`](PROGRESS.md)。

---

## 功能概览

- **学习模块**：词汇卡片 / 语法练习 / 分级阅读 / 听力听写 / AI 写作批改 / 口语发音评测 / 完形填空
- **游戏**：单词配对 / 字母重组 / 速度挑战，另有每日挑战
- **测评**：水平测试（A1–C2），测后按水平推荐词汇与计划
- **AI**：智谱 GLM 驱动的写作批改、对话陪练、智能出题（用户自带 Key，或用平台托管额度）
- **成长体系**：50 级 XP、连续打卡、成就徽章、学习热力图、排行榜
- **用户系统**：注册 / 登录、个人资料、好友、错题本、学习计划；PWA 离线可学

---

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | 原生 JS（ES5）、`<script>` 标签加载、Web Speech API、Canvas、localStorage、Service Worker |
| 生产后端 | `worker/`：Cloudflare Workers + Hono、D1（SQLite）、R2（上传） |
| 旧栈 | `server/`：Node.js + Express + MySQL，冻结为自托管兜底，只修安全缺陷 |
| AI | 智谱 GLM（glm-4-flash），由 Worker 代理调用 |

---

## 目录结构

```
英语学习/
├── index.html / app.js / style.css / api.js   # 前端单页应用（app.js 约 1.36 万行）
├── sw.js / sw-register.js / manifest.json / assets/   # PWA：离线壳、图标
├── js/                   # 前端基础层：config / router / state / event-bus / i18n / storage / bridge + 口语情景模块
├── data/                 # 学习内容数据（词汇 / 语法 / 阅读 / 听力 / 写作 / 口语场景 / 题库 / 领域词库）
├── worker/               # 生产后端：路由 / 服务 / 迁移 / 种子 / 测试，部署手册 DEPLOY.md
├── server/               # 旧栈（Express + MySQL），冻结
├── e2e/                  # Playwright 端到端测试（自动拉起 wrangler dev）
├── scripts/              # 仓库工具（GitHub token 加密存储）
├── docs/                 # 数据规范、API 参考、审计报告、计划、归档
├── 开发计划.md            # 路线图
├── PROGRESS.md           # 当前交接状态
└── CLAUDE.md             # AI 编码助手工作指引
```

---

## 本地启动

### 生产栈（worker/，推荐）

前置：Node.js（LTS）、Cloudflare 账号仅在部署时需要。

```bash
cd worker
npm install
# 本地密钥：新建 .dev.vars，写入两行
#   JWT_SECRET=<任意随机字符串>
#   AES_ENCRYPTION_KEY=<64 位 hex：node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
npm run migrate:local                   # 本地 D1 建表
node scripts/seed-vocabulary.js --all  # 灌词库（不带 --all 只灌每级前 200 词）
node scripts/seed-games.js && node scripts/seed-grammar.js && node scripts/seed-reading.js
node scripts/seed-listening.js && node scripts/seed-writing.js
npm run dev                             # 构建静态资产 + wrangler dev → http://localhost:8787
```

### 旧栈（server/，自托管兜底）

需要 MySQL 8：`cd server && npm install && copy .env.example .env`（填 `DB_PASSWORD` 等），`npm run dev` → http://localhost:3000（同时托管前端）。

---

## 测试与校验

```bash
cd worker && npm test                              # Jest，D1 用 mock，无需数据库
cd server && npm test && npm run lint && npm run validate-content   # 旧栈单测 + ESLint + data/ 内容校验
cd e2e && npx playwright test                      # 端到端：自动拉起 wrangler dev，需先完成本地迁移与种子
```

---

## 开发约定

- 前端保持 **ES5**、无构建步骤（根目录 `.eslintrc.json` 为 `ecmaVersion: 5`）。新功能写成独立文件，在 `index.html` 用 `<script>` 引入（范例：口语情景模块 `js/modules/speaking/` + `js/speaking-scenario-ui.js`）。
- 上线资产是**白名单**：只有 `worker/scripts/build-assets.js` 中 `FILES` / `DIRS` 列出的文件会被部署。
- 新增 / 修改 `data/` 内容须符合 [`docs/数据规范.md`](docs/数据规范.md)，CI 强制校验。
- 后端改动须带测试（worker：`tests/mock-d1.js` 按 SQL 路由 mock D1；server：mock 连接池）。
- 种子脚本默认只灌**本地**库；`grammar` / `listening` / `writing` 种子会清空重建，上线后不可在远端重跑。

---

## 文档索引

- [`开发计划.md`](开发计划.md) — 路线图与现状
- [`PROGRESS.md`](PROGRESS.md) — 当前交接状态（恢复工作先读这个）
- [`worker/DEPLOY.md`](worker/DEPLOY.md) — 部署手册（Cloudflare 免费层）
- [`docs/api-reference.md`](docs/api-reference.md) — API 参考（以 worker 源码为准）
- [`docs/数据规范.md`](docs/数据规范.md) — 内容数据契约
- [`docs/audits/`](docs/audits/) — 审计报告 · [`docs/plans/`](docs/plans/) — 各批次计划 · [`docs/archive/`](docs/archive/) — 历史规划与进度
