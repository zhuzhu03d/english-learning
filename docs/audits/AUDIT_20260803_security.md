# 安全审计报告 — 英语学习平台后端（server/）

- **日期**: 2026-08-03
- **范围**: `server/{routes,services,middleware,utils,config}` 全量源码静态审计
- **审计类型**: 静态白盒审计（SAST + 人工深审，**非渗透测试**）
- **数据敏感度**: 普通（含用户凭证、邮箱、第三方 API key）
- **SAST 工具**: 无（项目未安装 eslint-plugin-security 等；`npm audit` 已跑，见依赖节）
- **审计依据**: [OWASP Top 10](https://owasp.org/www-project-top-ten/) + [OWASP Code Review Guide](https://owasp.org/www-project-code-review-guide/)

## 摘要

- 共发现 **12 个问题**：🔴 严重 2 / 🟠 重要 4 / 🟡 一般 4 / 🔵 提示 2
- **🔴 问题必须在上线前修复**：硬编码 AES 加密兜底密钥、FNV-1a 遗留哈希仍可登录
- 依赖漏洞：5 个（2 high / 3 moderate），见依赖节
- **整体判断**：认证架构（bcrypt + JWT + 限流 + 锁定）基础扎实，SQL 注入和 IDOR 防护到位；但**密钥管理、令牌撤销、admin 接口信息泄露**存在严重缺陷，上线前必须处理。

### 值得肯定的安全实践

- 全量使用参数化查询（`?` 占位符），零 SQL 拼接注入风险
- 所有 `:id` 路由都按 `user_id` 过滤，无 IDOR
- 密码用 bcrypt cost 12；JWT secret 启动期强校验（拒绝弱默认值）
- 邮箱重置令牌 SHA-256 哈希存储、一次性、带过期 + `FOR UPDATE` 锁
- GLM API key 加密存储且永不回传客户端（`glmApiKey: ''`）
- 全部敏感路由有 `authenticateToken`；admin 路由挂载级鉴权 + 角色校验

---

## 🔴 必须立即修复（2 个）

### C1. 硬编码 AES-256 加密兜底密钥（A02 加密失效）
- **位置**: `server/utils/encryption.js:4`
- **代码**: `var KEY = Buffer.from(process.env.AES_ENCRYPTION_KEY || '0123456789abcdef...', 'hex');`
- **问题**: 与 `JWT_SECRET`（启动期强校验、缺失即拒绝启动）不同，AES 密钥在 `AES_ENCRYPTION_KEY` 未设置时**静默回退到一个公开已知的硬编码密钥**。此密钥用于加密用户的 GLM API key（`user_profiles.glm_api_key_enc`）。
- **攻击场景**: 任何部署若 `.env` 缺失/配置错误，所有"加密"的 API key 实际上用的是公开密钥加密——攻击者拿到 DB 读权限即可瞬间解密全部存储的第三方 key。
- **严重度**: 🔴（可达性中等 × 影响严重；部署失误即触发）
- **修复**: 在 `server.js` 启动期增加校验，镜像 JWT_SECRET 模式——`AES_ENCRYPTION_KEY` 缺失、长度非 64 hex 字符、或等于占位符时拒绝启动。

### C2. FNV-1a 遗留密码哈希仍可作为有效凭证登录（A07 认证失效）
- **位置**: `server/routes/auth.js:98-110`，`verifyLegacyHash` 于 `:269-279`
- **代码**: bcrypt 校验失败后，若账号有 `legacy_hash`/`legacy_salt`，用 FNV-1a（32 位非加密校验和）匹配，匹配则登录成功并自动升级。
- **问题**: FNV-1a 是 32 位哈希，**暴力破解空间极小**，盐也无法抵御定向单哈希爆破。自动升级只在用户登录时触发——**长期不登录的休眠账号永远停留在弱哈希状态**。
- **攻击场景**: DB 泄露后，攻击者对遗留账号离线爆破密码（32 位 keyspace，秒级完成）。
- **严重度**: 🔴（需 DB 泄露前提，但一旦泄露影响全部遗留账号）
- **修复**: 不要无限期接受弱哈希。强制所有 `legacy_hash` 非空的账号在下次登录时**必须重置密码**（而非自动升级），或设一个硬性迁移截止日后禁用遗留登录。

---

## 🟠 重要（4 个）

### H1. Admin 接口用 `SELECT u.*` 泄露密码哈希与加密 key（敏感信息泄露）
- **位置**: `server/routes/admin.js:69`
- **代码**: `SELECT u.*, p.* FROM users u LEFT JOIN user_profiles p ...` → 直接 `res.json({ user })`
- **问题**: 响应包含 `password_hash`、`legacy_hash`、`legacy_salt`、`glm_api_key_enc`。任何 admin（或利用 H2 提权的用户）可获取全部用户的 bcrypt 哈希离线爆破 + 加密 API key（若 C1 的弱密钥生效则可直接解密）。
- **修复**: 用显式列名替代 `SELECT u.*`，排除 `password_hash`/`legacy_hash`/`legacy_salt`，永不返回 `glm_api_key_enc`。

### H2. Admin 鉴权信任 JWT role 声明，未数据库复核（A01/A07）
- **位置**: `server/middleware/adminMiddleware.js:9-11`
- **问题**: `req.userRole === 'admin'` 直接放行（快路径），DB 角色查询只在 fallback 路径。Token 有效期 7 天（`JWT_EXPIRY=7d`）——admin 被降级/封禁后，已签发的 token 仍保留 admin 权限直到过期。
- **修复**: admin 中间件始终查 DB 校验角色；或缩短 admin token TTL；或实现 token 撤销（见 H3）。

### H3. JWT 无法撤销；session 表从未被校验（A07）
- **位置**: `server/middleware/authMiddleware.js:11-27`（只 `jwt.verify` + UPDATE last_active，从不查 session 行）
- **问题**: `user_sessions` 表有插入、有删除接口，但 `authenticateToken` **从不校验 session 行是否存在/有效**。登出、删 session、admin 封禁（`locked_until`）、改密码——**都不影响已签发 token 的有效性**，stolen token 7 天内一直可用。
- **攻击场景**: 被盗 token 即使用户登出/改密/被封禁也持续有效 7 天。
- **修复**: `authenticateToken` 每次按 `token_hash` 查 session 行，不存在或 `is_valid=0` 即拒绝；提供真正的登出（删 session 行 + 中间件强制校验）。

### H4. CORS 允许通配符 origin + credentials（A02/A05）
- **位置**: `server/server.js:31-34`
- **代码**: `app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));`
- **问题**: `CORS_ORIGIN` 未设置时回退 `*`。虽当前用 Bearer token（非 cookie），浏览器会阻断带凭证的 `*`，但一旦未来引入 cookie 功能即变可利用 CSRF。生产环境暴露过宽。
- **修复**: 生产环境启动期校验 `CORS_ORIGIN` 必须显式设置（镜像 JWT_SECRET 校验）；永不 `*` + `credentials: true`。

---

## 🟡 一般（4 个）

### M1. 开发环境错误响应泄露内部信息（A09）
- **位置**: `server/middleware/errorHandler.js:12-15`
- **问题**: `NODE_ENV === 'development'` 时向客户端发送原始 `err.message`（如 `ER_DUP_ENTRY: Duplicate entry ... for key 'username'`），泄露 schema/表/列名。
- **修复**: 用显式 `allowDevErrorLeak` 标志控制，非测试环境默认通用错误信息。

### M2. sanitizer 中间件误伤合法输入 + 异常时放行（A03/XSS）
- **位置**: `server/middleware/sanitizer.js:8-15,81-106`
- **问题 (a)**: SQL 关键词正则会把普通英文单词（`SELECT`/`UPDATE`/`DELETE`/`AND`/`OR`）判为注入并 400 拒绝——**英语学习 app 写含这些词的作文会被拦**。
- **问题 (b)**: 异常时调用 `next()` 继续放行（fail-open），构造 payload 触发异常即可绕过全部过滤。
- **修复**: 删除 SQL 关键词黑名单（参数化查询才是正道，黑名单既无效又误伤）；XSS 用真正的输出编码库；异常时 fail-closed（拒绝请求）。

### M3. 注册/重置密码路由缺少专用限流（A07）
- **位置**: `server/server.js:45`（只有 login 挂了 loginLimiter）；`middleware/rateLimiter.js:63-76` 定义了 `strictAuthLimiter`/`authLimiter` 但**全仓从未引用**
- **问题**: `/register`、`/forgot-password`、`/reset-password` 仅受全局 100/min 限流——可批量注册账号、邮件轰炸受害者。
- **修复**: 把已定义但未启用的 `strictAuthLimiter` 挂到 `/forgot-password`、`/reset-password`；`authLimiter` 挂到 `/register`。

### M4. JWT 签名/校验未固定算法（A02）
- **位置**: `server/middleware/authMiddleware.js:11,31-35`
- **问题**: `jwt.verify` 未传 `algorithms` 数组。虽 v9 默认较安全，但未显式固定，若密钥被复用为公钥或库默认值变化可能遭受 `alg: none` / 算法混淆攻击。
- **修复**: `jwt.verify(token, secret, { algorithms: ['HS256'] }, cb)`。

---

## 🔵 提示（2 个）

### L1. 邮箱地址明文写入 operation_logs（PII 扩散）
- **位置**: `server/routes/email.js:118`
- **修复**: 日志只记录脱敏邮箱（如 `u***@x.com`），将 `operation_logs` 视为含 PII 数据管理留存。

### L2. 服务端用 `atob` 解码遗留 API key（代码异味）
- **位置**: `server/routes/data.js:301`
- **修复**: 改用 `Buffer.from(s, 'base64').toString('utf8')`。

---

## 依赖漏洞（npm audit）

| 包 | 严重度 | 漏洞 | 影响路径 | 修复 |
|---|---|---|---|---|
| js-yaml | high | DoS（YAML merge-key 二次复杂度） | jest 配置加载链 | `npm audit fix` |
| qs | moderate | comma-format 数组 DoS | express → qs | `npm audit fix` |

> 共 5 个漏洞（2 high / 3 moderate）。多数在 dev 依赖（jest 链），但 qs 经 express 进入生产。运行 `npm audit fix` 升级。

---

## OWASP Top 10 覆盖矩阵

| 类别 | 是否审查 | 发现数 | 说明 |
|---|---|---|---|
| A01 访问控制失效 | ✅ | 1（H2） | 路由鉴权覆盖完整，仅 admin 角色信任有缺陷 |
| A02 加密失效 | ✅ | 3（C1, H4, M4） | 密码哈希扎实，但密钥管理与 CORS 有缺陷 |
| A03 注入 | ✅ | 1（M2） | **零 SQL 注入**（全参数化）；sanitizer 误伤是次要问题 |
| A05 安全配置错误 | ✅ | 含于 H4/M1 | — |
| A07 认证失效 | ✅ | 3（C2, H3, M3） | 架构基础好，但令牌撤销缺失严重 |
| A08 数据完整性 | ✅ | 0 | 无不安全反序列化 |
| A09 日志监控 | ✅ | 1（M1） | — |
| XSS | ✅ | 含于 M2 | 后端为主；前端 legacy 未在本范围 |
| 敏感信息泄露 | ✅ | 2（H1, L1） | — |

## 未覆盖项（诚实声明）

- **未做动态渗透测试**——本报告仅静态白盒审计
- **未覆盖前端**（`app.js`/`index.html`/`js/`）的 XSS、token 存储、敏感信息硬编码
- **未验证 `.env` 实际配置**（仅审了 `.env.example`），生产 `.env` 的密钥强度需人工确认
- **未测试并发竞态**（如重置令牌的 `FOR UPDATE` 锁是否真正生效）
- **建议补充**：安装 `eslint-plugin-security` + `snyk` 做 CI 持续扫描；前端补一轮独立安全审计

## 建议的修复优先级

1. **立即（上线前必修）**: C1（AES 兜底密钥）+ C2（FNV 遗留哈希）—— 部署/泄露即触发
2. **高优（上线前应修）**: H1 + H2 + H3（admin 信息泄露 + 令牌撤销）—— 三者叠加放大危害
3. **中优**: H4 + M3 + M4（配置加固，多为启动期校验，改动小）
4. **渐进改善**: M1 + M2 + L1 + L2

> 🔴 问题修复前不应上线。如需系统性修复这些问题，可用 `long-task-planner` skill 规划一个安全加固长任务（8h 规模恰好可覆盖上述全部修复）。
