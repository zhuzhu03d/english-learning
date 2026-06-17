# LearnEnglish · 英语学习平台

中文界面、英语内容的全栈英语学习 Web 平台。前端纯原生 JS（ES5，无框架），后端 Node.js + Express + MySQL。

> 当前处于 v1 可用 + 模块化重构进行中。开发路线见 [`开发计划.md`](./开发计划.md)。

---

## 功能概览

- **学习模块**：词汇卡片 / 语法练习 / 分级阅读 / 听力听写 / AI 写作批改 / 口语发音评测 / 完形填空
- **游戏**：单词配对 / 字母重组 / 速度挑战（另有 4 种规划中）
- **测评**：水平测试（A1–C2）、每日挑战
- **AI**：智谱 GLM 驱动的写作批改、对话陪练、智能出题、翻译分析
- **成长体系**：50 级 XP、连续打卡、成就徽章、学习热力图、排行榜
- **用户系统**：注册 / 登录（JWT）、个人资料、好友、错题本、学习计划

---

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | 原生 JS（ES5）、`<script>` 标签加载、Web Speech API、Canvas、localStorage |
| 后端 | Node.js、Express、mysql2、bcryptjs、jsonwebtoken、helmet、express-rate-limit |
| 数据库 | MySQL（utf8mb4） |
| AI | 智谱 GLM（用户自带 API Key，浏览器端调用） |

---

## 目录结构

```
英语学习/
├── index.html            # SPA 入口（页面内联）
├── app.js                # legacy 前端主逻辑（重构中，将拆入 js/modules/）
├── api.js                # HTTP 适配层（fetch + JWT）
├── style.css             # 主样式
├── js/                   # 模块化前端：config/router/state/core/bridge + modules/* + components/*
├── css/                  # 模块化样式系统（base/themes/components/...）
├── templates/            # 模块化页面模板（重构中）
├── data/                 # 学习内容数据（vocabulary/grammar/reading/listening/...）
├── server/               # Express 后端（routes/services/middleware/utils/migrations）
├── scripts/              # 运维与数据脚本（规划中）
├── tests/                # 测试（规划中）
├── docs/                 # 架构与数据规范文档
├── 开发计划.md            # 主开发路线图
└── DEV_PLAN.md / EXPANSION_PLAN.md   # 历史规划存档
```

---

## 本地启动

### 前置依赖

- Node.js ≥ 18
- MySQL ≥ 8（本地实例，或可访问的远程实例）

### 步骤

1. **安装后端依赖**

   ```bash
   cd server
   npm install
   ```

2. **配置环境变量**

   ```bash
   copy .env.example .env
   # 按需填写 DB_PASSWORD、生成 JWT_SECRET 与 AES_ENCRYPTION_KEY（见 .env.example 注释）
   ```

3. **启动服务**（开发模式，nodemon 热重载）

   ```bash
   npm run dev
   ```

   服务启动时会**自动创建数据库并执行 `server/migrations/` 下的全部迁移**，无需手动建表。

4. **访问**

   打开浏览器访问 `http://localhost:3000`。后端同时通过 `express.static` 托管前端（SPA fallback），无需单独启动前端服务。

> 生产模式：`npm start`。

---

## 常用命令（在 `server/` 目录下）

| 命令 | 说明 |
|---|---|
| `npm run dev` | nodemon 开发模式启动 |
| `npm start` | 生产模式启动 |
| `npm run lint` | ESLint 检查（ES5 规则） |
| `npm run lint:fix` | 自动修复 lint 问题 |

---

## 开发约定

- 前端代码保持 **ES5**（`var`、函数表达式），`.eslintrc.json` 已配置 `ecmaVersion: 5`，勿引入 ES6+ 语法（除非评估引入构建工具后另行决定）。
- 前端模块化迁移遵循 [`docs/架构迁移策略.md`](./docs/架构迁移策略.md) 的绞杀者模式，逐模块替换 `app.js`。
- 新增 / 修改 `data/` 内容须符合 [`docs/数据规范.md`](./docs/数据规范.md)，CI 强制校验。
- 后端改动须带测试（service / util 层单测，范式见 P1 阶段）。

---

## 文档索引

- [开发计划.md](./开发计划.md) — 主路线图（活文档）
- [docs/架构迁移策略.md](./docs/架构迁移策略.md) — 前端模块化迁移手册
- [docs/数据规范.md](./docs/数据规范.md) — 内容数据契约
- [DEV_PLAN.md](./DEV_PLAN.md) / [EXPANSION_PLAN.md](./EXPANSION_PLAN.md) — 历史规划存档
