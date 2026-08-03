# 安全加固修复计划（基于 AUDIT_20260803_security.md）

- **日期**: 2026-08-03
- **预计开始时间**: 23:00
- **预计工时**: ~6 小时（弹性块，按实际工时规划，不强凑 8h）
- **计划文档**: 本文件
- **进度文件**: `./PROGRESS.md`
- **上游报告**: `docs/audits/AUDIT_20260803_security.md`（12 个问题：2🔴 / 4🟠 / 4🟡 / 2🔵）

## 工时校准记录

- 修复 12 个问题实际约 5h，加测试/验证/提交约 1h，合计 ~6h
- 按 long-task-planner 步骤 1.3.5：不足 8h，按实际工时分块，不强凑

## 一、总目标

修复安全审计发现的 12 个问题中所有 🔴 和 🟠 级（6 个必修），并完成全部 🟡/🔵 级硬化（6 个），使后端通过 `npm test` + `npm run lint`，达到可安全上线状态。

### 成功标准

- [ ] 🔴 C1、C2 已修：AES 密钥启动期校验；FNV 遗留哈希改为强制重置
- [ ] 🟠 H1-H4 已修：admin 不泄露密码哈希；admin 角色 DB 复核；JWT 可撤销；CORS 启动期校验
- [ ] 🟡 M1-M4、🔵 L1-L2 已修
- [ ] `npm test` 全绿（原有 36 测试 + 新增的修复相关测试不破坏）
- [ ] `npm run lint` 0 error
- [ ] 改动提交为语义化 commit

## 二、时间块（6 块弹性，总 ~6h）

| 序号 | 时间预算 | 任务 | 产出物 | 退出条件 | 依赖 |
|---|---|---|---|---|---|
| 1 | 60m | **密钥与凭证硬化**：C1（encryption.js + server.js 启动期校验 AES 密钥）、C2（auth.js FNV 改强制重置，删自动登录路径）、H4（server.js CORS 启动期校验）、M4（authMiddleware.js JWT 固定 HS256） | 4 文件改动 | 4 项修复完成，启动期对弱密钥/通配 CORS 拒绝启动 | - |
| 2 | 60m | **admin 鉴权修复**：H1（admin.js SELECT u.\* 改显式列名，排除 password_hash/legacy_*/glm_api_key_enc）、H2（adminMiddleware.js 始终查 DB 角色） | 2 文件改动 | admin 接口响应不含敏感字段；降级 admin 后 token 立即失效 | Block 1 |
| 3 | 60m | **JWT 撤销机制**（最复杂）：H3——authMiddleware.js 按 token_hash 查 user_sessions 行，不存在/失效即拒；提供真正的登出（删 session 行 + 强制校验）；改密码/封禁触发 session 失效 | authMiddleware.js + sessions 路由改动 | 登出后 token 立即不可用；删 session 后 token 拒绝 | Block 2 |
| 4 | 60m | **硬化项批量**：M1（errorHandler dev 泄露加标志位）、M2（sanitizer 删 SQL 黑名单 + fail-closed）、M3（挂载已定义的 strictAuthLimiter/authLimiter）、L1（email.js 日志脱敏）、L2（data.js atob 改 Buffer） | 5 文件改动 | 5 项修复；sanitizer 不再误伤英文单词 | Block 3 |
| 5 | 60m | **测试 + 验证**：npm test 全绿；npm run lint 0 error；手动冒烟关键路径（注册/登录/登出后 token 失效/admin 接口不含 hash）；为 H3（session 撤销）补单测 | 测试通过记录 | 全部成功标准达成 | Block 4 |
| 6 | 30m | **提交**：整理为语义化 commit（安全硬化），git log 干净 | commit | 工作树干净 | Block 5 |

**说明**：总工时 5.5h（6 块，末块 30m）。无独立缓冲块——总工时 <4h 才强制设缓冲；这里 5.5h 接近 6h，Block 5 的测试本身具备缓冲性质（发现问题可回退修复）。

## 三、风险表

| # | 风险 | 触发信号 | 预案 |
|---|---|---|---|
| 1 | H3 改 authMiddleware 后现有 token 全部失效（session 表无对应行） | Block 3 后所有登录态用户被踢 | 迁移：启动时为现有有效 token 补 session 行；或部署时清空 session 表强制重新登录（用户量小可接受）|
| 2 | C2 改 FNV 强制重置后，遗留账号用户无法登录（不知需重置） | Block 1 后遗留用户登录失败 | 这是**预期行为**（安全优先）；遗留账号应有重置入口；登录失败提示"账号需重置密码"|
| 3 | M2 改 sanitizer 后某些依赖该中间件过滤的逻辑暴露 | Block 4 后某输入未过滤导致异常 | 参数化查询是真正防线，sanitizer 只是辅助；改后重点测写作/作文提交路径 |
| 4 | 修复破坏现有 36 个测试 | Block 5 npm test 出红 | 每个修复块结束先跑一次 test，定位是哪个修复引入的 |

## 四、硬约束

- 仅修 server/，不动前端
- 不引入大型新依赖（M2 的 XSS 库选轻量的，如 `he` 或手写转义）
- C2 的"强制重置"采用最小改动：不建完整的密码重置流程，而是在遗留哈希登录时返回特定错误码提示重置
