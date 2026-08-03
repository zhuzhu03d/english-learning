# 后台项目（server/）优化与可运行化计划

> 目标：让项目**能跑起来**，消除三套并存的代码与 schema 错配，收敛重复逻辑，补齐迁移与测试。
> 范围：仅 `server/`（Node + Express + MySQL）。前端（ES5 legacy）不在本计划内。
> 基线已验证：Node v24.12.0、依赖已安装、MySQL(3306) 可达、`.env` 已配置（DB_PASSWORD/JWT_SECRET 已填）。

---

## 一、现状结论（已通过代码 + 启动测试核实）

### 阻断性问题（必须先修）
- **服务器无法启动**：`server.js` → `require('./routes/upload')` → `routes/upload.js:13` `require('multer')`，而 `multer` 不在 `package.json`。启动即抛 `MODULE_NOT_FOUND` 退出。
  - 启动实测错误：`Error: Cannot find module 'multer'`（`upload.js` → `server.js`）。
- 次要：`middleware/websocket.js` `require('ws')`，`ws` 也缺失；但该文件**未被任何地方 require**（死代码），当前不影响启动。

### 三套"代际"并存 + schema 错配（核心问题）
| 代际 | 代码 | schema | 状态 |
|---|---|---|---|
| **A 遗留核心（真实在用）** | `server.js` + `routes/{auth,state,data,ai,logs,email,sessions,stats,notebook,plans,leaderboard,social,admin}.js` | 与迁移 `001–011` 一致 | 可运行 |
| **B 模块路由（已挂载但运行即崩）** | `routes/{vocabulary,grammar,reading,listening,writing,speaking,games,achievements,notifications,messages,groups,search,reports,upload}.js` 及其 `services/`、部分 `validators/`、`middleware/{sanitizer,rateLimiter}.js` | 引用**无迁移**的表：`vocabulary`、`user_vocabulary_list`、`learning_activities`、`essays`、`srs_cards`、`reading_passages`、`listening_exercises`、`grammar_topics`、`game_results`… | 已登录用户调用即 500 |
| **C 愿景死代码（从未挂载）** | `services/auth.service.js`(1469 行) + 9 个未用 `validators/{admin,auth,common,game,grammar,plan,social,user,writing}` + 5 个未用 `middleware/{compression,cors,requestLogger,websocket,validate}` | 引用**第三套不存在的表**：`user_stats`、`user_settings`、`user_security`、`security_logs`、`xp_transactions`、`user_achievements`、`follows`、`roles`、`admin_logs` | 完全未接；若挂载即崩 |

**重要矛盾**：`开发计划.md` P1 把 `services/auth.service.js` 列为补测对象，但它是死代码且 schema 不存在 —— 需修订该计划。

### 其他问题
- 重复限流：`server.js` 内联 `generalLimiter/loginLimiter`，同时 `middleware/rateLimiter.js` 又导出 `apiLimiter/searchLimiter/aiLimiter/uploadLimiter`（各路由 `router.use`），两套并存。
- 重复 CORS：`server.js` 用 `cors` 包，另存在未用的 `middleware/cors.js`。
- 重复状态装配：`routes/auth.js#loadFullState` 与 `routes/state.js#assembleState` 是几乎相同的副本，且每次登录/取状态串行执行 **10 条**查询（N+1）。
- 迁移器脆弱：`server.js#initDatabase` 按 `;` 朴素切分 SQL（遇触发器/存储过程/字符串内 `;` 会断裂），无版本表，靠 `CREATE TABLE IF NOT EXISTS` + 吞错；每次启动都重跑全部迁移。
- 测试极少：仅 `tests/encryption.test.js`、`tests/srs.test.js`。

---

## 二、关键决策（已定，含推荐方案）

1. **代际归一**：以 **A 遗留核心** 为唯一真实产品基线；**B 模块路由** 为未来方向但必须先有 schema；**C 死代码** 全部删除/归档。
   - 推荐：删除 C 代全部文件（见 T1.2 清单）；修订 `开发计划.md` P1。
2. **B 代 schema 缺口的处理顺序**：先**解挂**会 500 的模块路由（避免线上 500），再**逐模块补迁移 + seed**，每补一个模块再重新挂载。优先词汇模块（对齐 `开发计划.md` P1/P3 的 SRS + 词汇）。
   - 推荐落地：新增 `012_vocabulary_schema.sql` 等垂直切片迁移；未就绪模块在 `server.js` 暂不 `use`。
3. **限流/CORS/状态装配去重**：统一到 `middleware/` 与 `services/`，删除 `server.js` 内联副本。

---

## 三、任务清单（按优先级执行）

### Phase 0 — 让项目跑起来（实现 agent 首先执行）
- [x] **T0.1** `multer` 已在 `package.json`（`^2.2.0`）并已安装（Round 1 子代理复核）。如需重装：`server/` 下 `npm i multer`。
- [ ] **T0.2** 决定 `ws`：因 `middleware/websocket.js` 未挂载，**不要**安装 `ws`；该文件随 T1.2 删除（若决定保留 WebSocket 路线再装）。
- [ ] **T0.3/T0.4 待跑**：启动验证尚未执行（子代理无执行权限）。需在实现 agent 中跑通：`npm run dev` → 期望日志 `Database "english_learning" created/verified`、`Database initialized successfully`、`running on http://localhost:3000`；`GET /`→200、注册→200+token、`GET /api/state`→200、`GET /api/vocabulary/`→500（证明 B 代 schema 缺口）。
- [ ] **T0.3** 启动验证：`npm run dev`；预期日志含 `Database "english_learning" created/verified`、`Database initialized successfully`、`English Learning Server running on http://localhost:3000`。
- [ ] **T0.4** 冒烟验证（在 `server/` 下）：
  - `GET http://localhost:3000/` → 200（返回 `index.html`）。
  - `POST /api/auth/register`（合法用户名/密码）→ 200 + `token`。
  - `GET /api/state`（带 Bearer token）→ 200。
  - （确认问题范围）带 token 访问 `GET /api/vocabulary/` → 预期 **500**（表不存在，证明 B 代未就绪）。

### Phase 1 — 删除死代码 / 去重（低风险、先做）
- [ ] **T1.1** 删除 C 代死代码（删除前用 `rg "require\(.*<file>"` 二次确认零引用）：
  - `services/auth.service.js`
  - `validators/{admin,auth,common,game,grammar,plan,social,user,writing}.validator.js`（仅 `vocabulary/reading` 在用，保留）
  - `middleware/{compression,cors,requestLogger,websocket,validate}.js`
- [ ] **T1.2** 限流去重：把 `server.js` 内联 `generalLimiter`/`loginLimiter` 移入 `middleware/rateLimiter.js` 统一导出；`server.js` 改为 `require` 引用，删除内联定义。
- [ ] **T1.3** CORS 去重：删除 `middleware/cors.js`（T1.1 已含），保留 `server.js` 的 `cors` 包用法；确保 `CORS_ORIGIN` 真正生效（非 `'*'`）。
- [ ] **T1.4** 修订 `开发计划.md` P1：将补测对象从 `services/auth.service.js` 改为**真实在用**的 auth/state 逻辑。

### Phase 2 — 解决 B 代 schema 缺口（最高风险，分模块推进）
- [ ] **T2.1** 解挂未就绪模块：在 `server.js` 注释/移除尚无 schema 的 14 个模块 `app.use(...)`（`vocabulary/grammar/reading/listening/writing/speaking/games/achievements/notifications/messages/groups/search/reports/upload`），避免 500；保留 `authMiddleware` 等已验证路由。同步检查 `routes/admin.js` 等是否引用 B 代表，按需调整。
  - **Round 1 已确认降风险**：线上前端 `api.js`/`app.js`（`index.html` 实际加载者）**不调用任何 B 代接口**；调用 B 代的模块化前端（`js/services`、`js/modules`、`js/utils/constants.js`）未被加载、处于休眠。故 14 个 B 代路由可**全部安全暂时解挂**，原"解挂会打断前端"风险对当前线上前端不成立。
- [ ] **T2.2** 垂直切片：新增迁移 `012_vocabulary_schema.sql`，创建 `vocabulary`、`user_vocabulary_list`、`learning_activities`（字段以 `routes/vocabulary.js` + `services/vocabulary.service.js` 实际引用为准反推）。
  - **表名修正**：SRS 实际表名为 `srs_schedule` + `review_logs`（**非** `srs_cards`）；以 `services/srs.service.js` 实际 SQL 为准。
- [ ] **T2.3** 词汇 seed 脚本（对齐 `data/` 与 `docs/数据规范.md`）：`scripts/seed-vocabulary.js` 灌入最小可用量。
- [ ] **T2.4** 重新挂载 `/api/vocabulary`，端到端验证（加词/列表/SRS 掌握度/导出 CSV）。
- [ ] **T2.5** 后续模块按 `vocabulary → grammar → reading → listening → writing → speaking → games` 顺序重复 T2.2–T2.4（每模块独立迁移 + seed + 回挂）。

### Phase 3 — 健壮性 / 可运维
- [ ] **T3.1** 迁移器加固：新增 `schema_migrations(version, applied_at)` 版本表；替换按 `;` 切分的实现（用 `mysql2` `multipleStatements` 或逐语句解析）；将自动迁移从启动路径抽离为 `scripts/migrate.js`（对齐 `开发计划.md` P4），启动时仅校验而非重跑。
- [ ] **T3.2** 状态装配去重 + 提速：把 `loadFullState`/`assembleState` 抽到 `services/state.service.js` 单一实现；10 条只读查询用 `Promise.all` 并行（或合并为少量 union 查询）。
- [ ] **T3.3** 可观测性：挂载 `middleware/requestLogger.js`（T1.1 删除前先评估是否改造后启用；若启用则保留该文件）。
- [ ] **T3.4** 启动期校验：`server.js` 启动时若 `JWT_SECRET` 为默认值则 `process.exit(1)` 并提示；统一 `errorHandler` 错误体结构，补 `/api/*` 404 处理。
- [ ] **T3.5** 修正 `package.json` lint 脚本路径（当前 `eslint ../server/` 依赖工作目录），改为相对 `.`。

### Phase 4 — 测试 / 文档
- [ ] **T4.1** 为**在用**的 auth（注册/登录/改密/锁屏）与 state（装配/保存）补 Jest 单测（mock `pool`）。
- [ ] **T4.2** 产出 `docs/api-reference.md`：标注每个路由属于 A（live）/ B（待 schema）/ 已删除。
- [ ] **T4.3** CI（`.github/workflows/ci.yml`）增加：`npm ci` → `npm run lint` → `npm test`，并以 MySQL service container 跑迁移冒烟。

---

## 四、风险与缓解

| 风险 | 缓解 |
|---|---|
| 删错"看似未用其实被动态引用"的文件 | 每个文件删除前 `rg "require\(.*(filename)"` 全仓核验；先在分支上验证启动 |
| B 代解挂影响前端已调用的接口 | 先用 `rg "/api/(vocabulary|grammar|...)"` 在前端确认哪些接口被实际调用，仅解挂前端未用者；被用者必须先补 schema 再解挂/重挂 |
| 词汇迁移字段与 service 引用不一致 | 以 `vocabulary.service.js`/`vocabulary.js` 实际 SQL 列为准反推建表；建表后跑该路由冒烟 |
| 迁移器重构破坏现有 11 个迁移 | 先加版本表回填已有迁移为"已应用"，再切换运行机制；保留旧逻辑作回退 |

## 五、验证清单（整体完成判定）
- [ ] `npm run dev` 无 `MODULE_NOT_FOUND`，正常监听 3000。
- [ ] `npm run lint` 通过；`npm test` 通过且覆盖率提升。
- [ ] 全仓无 C 代死代码；`server.js` 无内联重复限流/CORS。
- [ ] 任一已挂载路由调用不再因"表不存在"返回 500（B 代要么已补 schema 并重挂，要么已解挂）。
- [ ] 注册→登录→取/存 state 全链路单测 + 手测通过。

## 六、明确不在本计划范围
- 前端 `app.js` 绞杀者迁移（属 `开发计划.md` P2，独立推进）。
- 引入 Vite / TypeScript（`开发计划.md` 关键决策点，后续周期评估）。
- PWA / Docker / CD（`开发计划.md` P4）。

---

## 七、Round 1 子代理结果与关键修正（2026-07-15）

### 7.1 工具现实（重要）
- 本环境中 `general` **子代理为只读**：无 Write/Edit 工具，且 bash/background_process 被 catch-all deny（仅允许 ls/cat/grep/rg 等只读命令）。故**子代理无法写代码、无法起服务、无法 npm**。
- 因此实际"开发/写码/运行"只能由**主 agent 在实现模式（非计划模式）下**执行。下列任务需切到实现 agent 跑。

### 7.2 已交付的高价值只读成果
- API 盘点完成（27 路由）：A 代 13（auth/state/ai/data/logs/email/sessions/stats/notebook/plans/leaderboard/social/admin）+ B 代 14（vocabulary/grammar/reading/listening/writing/speaking/games/achievements/notifications/messages/groups/search/reports/upload）。**无未挂载路由**（C 代死代码在 services/validators/middleware）。

### 7.3 对本计划的事实修正
1. `multer ^2.2.0` 已在 `package.json` 并已安装 → Phase 0 启动阻断疑似已解，**待启动验证**。
2. **线上前端零 B 代依赖** → T2.1 解挂全部 B 代路由对线上前端安全（已并入 T2.1）。
3. SRS 表为 `srs_schedule` + `review_logs`（非 `srs_cards`）（已并入 T2.2）。
4. `report.service` 引用**第三套**缺失表：`exercise_results, reading_completions, games, xp_transactions, essays, user_stats, reports` —— T2.5 处理 reports 时需统一，不要与路由层 `user_reports` 混淆。
5. 两套社交 schema：A `social.js` 用真实 `user_follows`；B `social.service`（groups/messages）用不存在的 `follows`/`posts`。
6. 两套 AI 层：A `ai.js` 仅 `user_profiles`+直连 GLM；`ai.service`（writing 依赖）引 `ai_conversations` 等不存在表。
7. `leaderboard_snapshots`（迁移 009）为死表（`leaderboard.js` 实时计算）。
8. 休眠模块化前端还引用了**不存在路由**：`/api/auth/refresh|logout|password/*`、`/api/sync/push|pull`、`/api/user/sync` → 404（若激活模块化前端需先补这些）。

### 7.4 待产出（子代理已分析但未能落盘）
- `docs/api-reference.md`：子代理已产出完整内容（见本轮 task 输出），但因无写权限未落盘 → 实现 agent 首项应据此生成该文件。
