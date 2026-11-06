# 长任务开发计划：Cloudflare Workers + D1 全量迁移

- **日期**: 2026-11-06
- **执行模式**: 多会话推进（预计 20-30h，每次会话执行 2-4 块，块间用 PROGRESS.md 交接）
- **计划文档**: 本文件
- **进度文件**: `./PROGRESS.md`（执行时由 skill 维护，旧 PLAN_20260919 历史保留于本文件下方）
- **前序计划**: `docs/plans/PLAN_20260919_next-slices.md`（已完成 vocabulary/games/grammar/reading/listening/writing 切片；剩余 speaking 切片与 api-reference 收尾**并入本计划**在新栈实现）

## 一、总目标

将现有 Express+MySQL 后端全量迁移到 Cloudflare 免费层（Workers + D1 + R2 + Workers Assets），**前端零改动**，功能 100% 对等；顺手补全两处既有功能缺口（social 缺 posts/likes/comments 表、speaking 路由从未挂载）。旧 `server/` 冻结保留，作为可自托管的兜底后端。

### 成功标准（可演示 / 可验收）

成功 = 以下全部满足：

- [ ] `wrangler deploy` 一键部署后，线上站点（自定义域名）22 个页面全部可用，注册→登录→学习→状态云同步→AI 批改真实走通
- [ ] 全部 25 个路由（21 个已挂载 + speaking/messages/groups 补挂载）在 D1 上端点级对等，curl 冒烟矩阵返回 200/预期错误码（对照 `docs/api-reference.md` 契约）
- [ ] 移植到 worker/ 的 service 测试全绿（移植自 server/tests 的 282 用例 + 事务重设计新增用例）
- [ ] 邮件降级桩行为正确：未配置 Resend token 时接口返回明确「邮件服务未配置」而非 500/静默失败；R2 头像/音频上传真实可用
- [ ] 交付从零到上线的 runbook（`DEPLOY.md`：wrangler 配置、D1 迁移、secrets、域名绑定、限额说明）

## 二、核心架构决策（执行块的共同前提）

1. **D1 shim 保接口**：`worker/src/config/database.js` 重写为 D1 后端，但保持 `execute(sql, params) → [rows, fields]`、`query()` 的 mysql2 返回形态——服务层方言改动最小化，移植测试的 mock 范式（`jest.mock('.../config/database')`）继续有效。`insertId`→`meta.last_row_id`、`affectedRows`→`meta.changes` 由 shim 映射。
2. **事务重设计**（最大风险点）：D1 无交互式事务，10 个事务文件（grammar/listening/writing/reading/srs/xp service + state/data/games/email 路由）逐一改为 `batch()`（原子语句组）或乐观并发（条件 `UPDATE ... WHERE status=?` + 检查 changes）；`FOR UPDATE` 6 处同批处理。
3. **方言改写清单**（~237 处）：`NOW()`→`datetime('now')`；`DATE_SUB/DATE_ADD ... INTERVAL`→`date(...,'-N days')`；`INSERT IGNORE`→`INSERT OR IGNORE`；`ON DUPLICATE KEY UPDATE`→`ON CONFLICT(...) DO UPDATE`；`AUTO_INCREMENT`→`INTEGER PRIMARY KEY AUTOINCREMENT`；20 个迁移 SQL 全部改写为 SQLite 方言，用 `wrangler d1 migrations` 体系（替代自研 migrate.js 分词器）。
4. **运行时组件替换**：bcryptjs→PBKDF2（WebCrypto 原生，规避 Workers 10ms CPU 限制）；jsonwebtoken→WebCrypto HMAC-SHA256；multer→R2（`request.formData()` 原生解析）；nodemailer→Resend HTTP API（**降级桩先行**，token 就绪后填 secret 激活）；express-rate-limit→Workers Rate Limiting binding；helmet→`_headers` + Hono 中间件；requestLogger 文件日志→console（wrangler tail 查看）；`req.ip`→`CF-Connecting-IP` header。
5. **静态资产白名单**：构建脚本把前端资产（index.html/app.js/api.js/style.css/js/css/data/templates）复制到 `worker/dist`，杜绝 server/ 源码、.env、docs 泄漏（结构性解决旧审计 🟠-1 关注点）；CSP 沿用现有指令写入 `_headers`。
6. **双后端共存**：`server/` 完全冻结（含 282 测试照常可跑）；新栈在 `worker/`（自有 wrangler.toml / package.json / tests / migrations / scripts）。移植 = 拷贝 + 方言改写 + 事务重设计，测试是规格说明书。
7. **前端约束**：ES5、`API_BASE=''` 同源、22 页面零改动；`js/speaking-scenario-ui.js` 等在途改动勿夹带（沿用旧计划纪律）。
8. **免费额度预算**：Workers 100k req/天、D1 每库 500MB + 500 万行读/10 万行写每天、R2 10GB。AI 保持 BYO key（平台成本 0）。

## 三、时间块

| 序号 | 预算 | 任务 | 产出物 | 退出条件 | 依赖 |
|---|---|---|---|---|---|
| 1 | 120m | **地基**：worker/ 骨架（Hono + wrangler.toml + TS/JS 选型落地）+ D1 shim 数据层 + 静态资产构建脚本 + `_headers` + /api/health | worker/ 全套、shim 单测、wrangler dev 本地跑通 | `wrangler dev` 起服：静态首页 200 + /api/health 200 + shim 三类返回形态单测绿 | - |
| 2 | 120m | **认证栈**：PBKDF2 密码 + WebCrypto JWT + routes/auth 移植（注册/登录/改密/资料/删号）+ 登录分段退避 + 用户相关表迁移（001/003/004/005/011 SQLite 版） | worker/src/routes/auth.js、utils/password、utils/jwt、migrations 001-005/011 | curl 注册→登录→改密→profile→删号全链路；密码策略/弱口令黑名单/退避测试移植绿 | 1 |
| 3 | 120m | **状态与 AI**：routes/state + routes/data（导出/导入/重置/迁移，含事务重设计）+ WebCrypto AES-GCM encryption（异步签名改造）+ routes/ai（key 管理 + /chat 代理） | state/data/ai 路由、utils/encryption 新版 | 状态 PUT→GET 往返一致；AI key 加密存取；/api/ai/chat 用真实 key 转发智谱成功 | 2 |
| 4 | 120m | **词汇 + 游戏**：012/013 迁移改写 + services 移植 + seed-vocabulary/games D1 版（分批 ≤50 语句） | 4 服务/路由 + 2 seed | 端点冒烟矩阵 + 移植测试绿；seed 实跑入库数量正确 | 3 |
| 5 | 150m | **grammar + reading**：014/015/016 迁移 + 两 service 移植，**grammar.service 交互式事务→batch 重设计** | 2 服务/路由 + seeds + 事务新用例 | quiz start→submit 全流程（判分/三表落库/重复提交 404）与旧栈行为对照一致 | 4 |
| 6 | 150m | **listening + writing**：018/019 迁移 + 两 service 移植（含事务重设计）+ essay-evaluator 纯函数直接复用 | 2 服务/路由 + seeds | 理解题/听写双族提交、部分分、写作本地评估、XP 口径与旧栈一致 | 5 |
| 7 | **90m** | **🛡 缓冲块**：吸收 Block 1-6 溢出；若无溢出，预做 Block 8 依赖表梳理 + shim 补强 | - | 视情况 | 1-6 |
| 8 | 120m | **搜索 + 通知 + 成就 + 错题本**：017 迁移 + 4 服务/路由移植 | 4 服务/路由 | 冒烟矩阵 + 移植测试绿 | 7 |
| 9 | 120m | **排行 + 计划 + 会话 + 统计**：006/008/009 迁移 + 4 服务/路由移植（leaderboard 聚合 SQL 方言改写） | 4 服务/路由 | 排行榜两端点数据正确；stats 富化字段对齐 | 8 |
| 10 | 150m | **social 补全**：021_social_completion（posts/likes/comments 建表）+ social 路由全端点激活 + messages/groups 挂载（010/011 相关表收尾）+ reports 评估（补表挂载或确认砍除，当场决策并记录） | 021 迁移、3-4 路由 | 好友/动态/私信全端点不再 500；关注/取关/feeds 流程通；reports 去留有明确记录 | 9 |
| 11 | 150m | **speaking 上线**：0NN_speaking_schema + service + 挂载（旧计划切片 4 在新栈实现）+ 前端 speaking 模块联调 | speaking 全套 | 口语场景提交→评分（本地降级）→历史全流程可用 | 10 |
| 12 | 120m | **邮件桩 + 上传 + 管理**：mailer Resend 降级桩（5 端点）+ upload 迁 R2（avatar/audio/delete）+ admin + logs | mailer 桩、R2 绑定、admin/logs 路由 | 头像/音频 R2 上传→访问往返；邮件未配置返回明确提示；admin 端点全通 | 11 |
| 13 | 120m | **测试收尾 + E2E**：移植测试查漏补缺 + Playwright 对 wrangler dev（复用 e2e/ 27 用例，改 webServer 指向） | worker/tests 全绿、e2e 新配置 | 移植测试全绿 + e2e 27 用例过 | 12 |
| 14 | 120m | **部署上线**：远程 D1 迁移 + seed + wrangler deploy + secrets（JWT_SECRET/AES key/Resend token 位）+ 自定义域名 + DEPLOY.md runbook + CI 手动部署 workflow（额度恢复后可用） | 线上站、DEPLOY.md | 成功标准逐条全勾（线上真实验收） | 13 |
| 15 | **90m** | **🛡 缓冲块**：收尾溢出吸收 / 遗留小项 / api-reference.md 全量核对（旧计划遗留） | 文档更新 | 遗留清单清零或明确移交 | 14 |

## 四、风险表

| # | 风险 | 触发信号 | 预案 |
|---|---|---|---|
| 1 | 交互式事务重设计引入行为回归（10 文件：判分/XP 钳制/防重复提交/审计 Q3 修复点） | quiz 重复提交未被 404 拦住、XP 双发、写作提交不原子 | 事务文件各自在专属块内移植并移植原测试逐条对照；Block 5 开始前先用 30m spike 验证 D1 batch 原子性与错误回滚语义 |
| 2 | D1 免费层硬限制踩坑（单语句绑定参数 ≤100、batch 语句数上限、500MB 库容） | seed 批量插入报错、大 state JSON 写入失败、词库 seed 超时 | seed 全部分批（≤50 语句/批）+ Block 4 首个 seed 实跑即验证；state JSON 大小在 Block 3 打点观测 |
| 3 | shim 与 mysql2 语义差异（insertId/affectedRows/字段元数据/LIKE 转义交互） | 服务层 `affectedRows` 判断失效、upsert 判定错 | Block 1 shim 单测覆盖三类返回形态（select/insert/update）；每服务移植时 grep `affectedRows\|insertId` 逐处核对 |
| 4 | 前端隐性依赖旧响应形态（空数组 vs null、错误 message 中文文案、字段名大小写） | 页面 toast 文案异常、列表空白、图表不渲染 | 冒烟矩阵断言**响应体结构**而非仅状态码；E2E 27 用例对 wrangler dev 跑通为准 |
| 5 | 多会话上下文丢失导致方言改写烂尾 | PROGRESS.md 交接断层、下一块入口模糊 | 每块强制交接摘要 + 入口到文件/函数级；方言改写按服务完整交付（不跨块留半成品服务） |
| 6 | Workers 免费层 CPU 限制（10ms）在慢 SQL/大 JSON 场景超限 | 偶发 1102 错误、state 同步失败 | 大 JSON 读写做压测观测；超限时评估 state 分表或压缩（记录到 DEPLOY.md 已知限制） |

## 五、硬约束

- `server/` 目录完全冻结：只读参照 + 自托管兜底，不修改（其 282 测试继续可跑）
- 前端零改动（Block 11 speaking 联调所需的最小改动除外；在途未提交改动勿夹带）
- 免费 layer 预算内运行；AI 保持 BYO key 模式
- 前端 ES5 约定、docs/数据规范.md 内容契约继续生效
- 部署目标为 Cloudflare 免费层 + 自定义域名（大陆访问走 CF 全球网络，延迟为已知取舍）
