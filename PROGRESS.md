# PROGRESS — 当前交接状态

> 本文件只保留**当前批次**（Cloudflare 迁移，`docs/plans/PLAN_20261106_cloudflare-migration.md`）的交接摘要；已完结的历史批次见 `docs/archive/`。

- **状态**（2026-12-02）：仓库整理完成（见文末"仓库整理"段）。**下一步 = 部署上线**。
- **下一步入口**：按 [`worker/DEPLOY.md`](worker/DEPLOY.md) 从第 0 步执行。需要你提供三样：`PLATFORM_GLM_TOKEN`（平台托管 AI）、`RESEND_TOKEN`（邮件，可缓）、域名（大陆可达的关键）。远端灌词库用 `--all --remote`。
- **基线**：worker jest 511/511 · server jest 281/281 · e2e 27/27 · server lint 0 error · validate-content 0 error。
- **架构**：生产后端 = `worker/`（Cloudflare Workers + D1 + R2）；`server/`（Express + MySQL）冻结为自托管兜底，只修安全缺陷；API 契约以 `docs/api-reference.md` 为准。
- **可选遗留（均不阻断上线）**：
  1. 跟读评分进词汇页（`worker/src/utils/pronunciation.js` 已就位，前端词汇卡缺按钮）
  2. 猎扫备案的未修 P2（见 `docs/audits/AUDIT_20261107_bug-hunt.md`）
  3. Block 13+15 记录的 7 项 P2/P3（见下方对应段落）
  4. CI：workflow 仍为禁用状态（Actions 额度耗尽）；恢复时先确认 e2e job 与 `e2e/playwright.config.js`（已切到 `wrangler dev`）匹配
- **历史归档**（`docs/archive/`）：Express 栈 P1 切片批次、更早的 `PROGRESS_*_done.md`、`DEV_PLAN.md`、`EXPANSION_PLAN.md`、前端迁移策略。

---

## 交接摘要（按时间顺序追加，最新的在最下面）

<!-- 每个 Block 结束时，在文件末尾追加一段，格式见 ~/.agents/skills/long-task-planner/references/handoff-format.md -->

## Block: 前端 E2E 测试落地（Playwright）✅ (2026-10-17)
- 完成: e2e/ 独立脚手架（webServer 自动拉起 server 于 3123 端口）+ 27 用例 5 spec（认证/游客、五大学习模块、领域词汇、游戏挑战、口语+全站巡检、安全回归）+ CI e2e job（MySQL service + chromium）；归档死测试（test.html/tests/frontend-tests.js；该归档目录已于 2026-12 清理时删除，内容见 git 历史）
- e2e 抓出并修复 3 个真问题: ①阅读结果面板从未显示（.reading-result 靠 .show 类但代码只设 style.display=''，改 classList）②CSP unsafe-hashes 组被 chromium 报 script-src-attr 违规——5 个内联 onclick chips 重构为 data-chat-prompt+事件委托，CSP 净化为纯 script-src 'self' ③口语场景卡非 button 标签（测试侧修正）
- 验证: e2e 27/27 全绿（本地 chromium headless）；后端 lint 0 error
- 提交: 未提交（待用户确认）

## Block: GitHub 远程托管 + CI 暂停说明 (2026-10-17)
- 完成: 查重(57仓库无重复)→新建私有仓 Richardzhuyujing/english-learning-platform→全量推送(8+提交)；e2e job 首跑全绿✅
- CI 状态: **workflow 已禁用(disabled_manually)** — 账号 Actions 免费额度耗尽(billing 拒绝)，恢复入口: Settings→Billing & plans 处理后，Actions 页面 → CI → Enable workflow（或 API PUT .../enable），现有 workflow_dispatch 手动触发器可直接验证
- 已知问题: CI Linux 上 jest 282 用例全过后偶发不退出(本地正常/空库模拟/无env三种均不复现)，Test 步骤已套 timeout 240s 兜底；额度恢复后首跑如仍挂，取 job 日志定位(疑似 server.security.test.js spawn 进程句柄)
- 推送备注: github.com TLS 间歇重置时可用 api.github.com Git Data API 构造提交(blob→tree→commit→ref)绕过

## Block 1: CF 迁移地基——worker/ 骨架 + D1 shim + batch spike ✅ (~75m / 预算 120m)

- 完成: worker/ 全套骨架（wrangler.toml assets+D1 binding、Hono 入口、/api/health）；D1→mysql2 接口形态 shim（execute/query→[rows,fields]，INSERT→insertId←last_row_id、UPDATE/DELETE→affectedRows←changes，首关键词嗅探容忍前导注释；getConnection 故意抛错作事务守卫）；静态资产白名单构建脚本（173 文件 6MB→dist，泄漏防御断言 server/.env/docs/migrations 等禁止出现）；_headers 复刻 helmet CSP；9 用例 shim 契约单测钉死接口形态；**batch spike 7 项结论**：S1 batch 全成功 / S2 含 UNIQUE 冲突整组回滚(cRolledBack=true，事务重设计根基成立) / S3 INSERT OR IGNORE changes=0 / S4 ON CONFLICT DO UPDATE upsert 正确 / S5 LIMIT ? 原生数字绑定(旧 ER_WRONG_ARGUMENTS 缺陷类消失) / S6 datetime('now') 返回 'YYYY-MM-DD HH:MM:SS' 同 MySQL 形态 / S7 事务守卫抛错
- 踩坑记录: 纯 CJS 入口被 wrangler 当 service-worker 格式报 "No event handlers were registered"——解法：src/index.js 用 ESM `export default app` 薄壳，业务应用在 src/app.js 保持 CommonJS（esbuild interop 衔接，后续拷贝 server/ 的 require 风格服务零摩擦）
- 产出文件: worker/{package.json, wrangler.toml, _headers, .gitignore}、src/{index.js(ESM 薄壳), app.js(Hono 应用), config/database.js(shim), routes/{health,dev-spike}.js}、scripts/build-assets.js、migrations/README.md(方言映射速查+并发泳道迁移号段预分配)、tests/database.test.js(9 用例)、docs/plans/PLAN_20261106_cloudflare-migration.md(计划本体)
- 验证: jest 9/9 绿；wrangler dev(4.158.0) 起服冒烟 5 项全过——/api/health 200、静态首页 200(74118B)、/app.js 200、SPA fallback(/page-vocabulary) 200、API 404 返回 {error} 形态；POST /api/dev/d1-spike 7 项全符合预期
- 提交: 见 git log block1
- 下一块入口: Block 2 认证栈——新建 worker/src/utils/password.js(PBKDF2-SHA256 100k via WebCrypto, 格式 `pbkdf2$100000$salt$hash`) + utils/jwt.js(WebCrypto HMAC-SHA256, 7d, 载荷 {userId, role}) + worker/src/routes/auth.js(从 server/routes/auth.js 移植: register/login/change-password/profile/delete, 对照密码策略+登录分段退避) + migrations/001_users.sql 系(SQLite 方言改写 server/migrations/001_create_tables.sql+003+004+005+011 的用户相关表)。npm script 已备好: npm run migrate:local
- 阻塞/决策点: 无（app.js 20 行在途 diff 未夹带，归属仍待并行会话确认）

## Block 2: 认证栈——PBKDF2 + WebCrypto JWT + auth 路由 ✅ (~110m / 预算 120m)

- 完成: 0001_auth_core.sql（users/user_profiles/user_sessions/operation_logs/admin_actions/email_verification_tokens 六表 SQLite 方言，role/email/昵称列一并并入免后续改号）；utils/password.js（PBKDF2-SHA256 100k via WebCrypto，格式 pbkdf2$iter$salt$hash，迭代数入库可平滑上调；免费层 CPU 取舍已记录）；utils/jwt.js（HS256 显式固定=审计 M4、恒定时间签名比较、sha256Hex）；middleware/auth.js（authenticateToken：session 行存在性校验=审计 H3 + 异步 last_active；generateToken：await INSERT=审计 Q10/A2，CF-Connecting-IP 取代 trust proxy）；routes/auth.js 七端点逐行对齐旧栈（register/login/change-password/me/profile/account/logout，含弱口令黑名单、昵称白名单=审计 🔴-2、改密撤销其他会话=复审 S1、登录分段退避 30s/5min/30min、审计 C2 拒绝 legacy FNV）；password-policy.js 原样拷贝
- 踩坑记录: ①jwt.verifyToken 曾把 parts[2]（签名段）当载荷解析→往返恒 null，单测当场抓住（测试范式价值的实证）②wrangler dev 被 TaskStop 杀壳后 workerd.exe 僵尸进程继续监听端口，多实例并存致请求挂起/500——清理法 taskkill //F //IM workerd.exe，之后冒烟一律换新端口 ③curl -d 直接传中文经 Git Bash GBK 污染，测中文用 JSON \uXXXX 转义
- 产出文件: worker/migrations/0001_auth_core.sql、src/{utils/password.js, utils/jwt.js, utils/password-policy.js, utils/logger.js, middleware/auth.js, routes/auth.js}、src/app.js（挂载）、.dev.vars（gitignore）、tests/{mock-d1.js, password.test.js, jwt.test.js, auth-route.test.js}
- 验证: jest 34/34 绿（shim 9 + password 4 + jwt 7 + auth 路由 14，登录锁定/session 撤销/alg 混淆等安全分支全覆盖）；真库 migrate:local 14 commands 成功；wrangler dev 真库 curl 全链路 15 项通过：注册/重复 409/弱口令与旧栈同行为/登录//me/改密→旧会话保留当前撤销/登出→token 即刻 401（H3）/错密码 5 次锁定 30s 且锁定期正确密码也 429/中文昵称+emoji 回读 UTF-8 完整/XSS 昵称 400/删号级联后登录 401/静态站+CSP 头正常
- 提交: 见 git log block2
- 已知限制（如实记录）: ①弱口令黑名单为精确匹配，'password123' 类后缀变体可通过（旧栈同行为，忠实移植；加固候选记入 Block 15 缓冲）②login 响应 state 暂为 null（StateService.assembleState 归 Block 3，register 本就返回 null，前端兼容）③PBKDF2 100k 轮低于 OWASP 600k 建议（免费层 CPU 取舍，DEPLOY.md 待记）
- 下一块入口: Block 3 状态与 AI——①移植 server/services/state.service.js（assembleState/全量保存，注意 study_days/learned_words 等 state 表需新建 0002_state.sql，事务点改 batch/乐观并发）②routes/state.js + routes/data.js（导出/导入/重置/migrate；data.js 有 beginTransaction→重设计）③utils/encryption.js 改 WebCrypto AES-GCM（**签名变异步**，调用方 routes/ai.js 同步改）④routes/ai.js（key 管理 + /chat 代理 glm-4-flash + aiLimiter 占位）
- 阻塞/决策点: 无

## Block 3: 状态同步 + data 导入导出 + AI 代理 ✅ (~115m / 预算 120m)

- 完成: 0002_state_tables.sql（10 张 state 表 SQLite 方言，UNIQUE 约束保留支撑 INSERT OR IGNORE）；services/state.service.js（assembleState 十查询并发，db 依赖注入，created_at/taken_at 经 sqliteDateToMs 转 ms）；services/state-writer.js（旧栈三处重复写入逻辑收敛为 saveFullState[钳制+身份列+daily]/overwriteState[import]/migrateState[增量+key] 三入口，chunkedInserts 多行 VALUES 每语句 ≤90 绑定参数）；utils/encryption.js（WebCrypto AES-256-GCM 异步化：encrypt/decrypt(keyHex) 显式传参、线格式保持 iv:tag:ct、解密失败返 null 而密钥配置错误显式抛）；routes/state.js + routes/data.js + routes/ai.js（glm-4-flash 代理 + key 管理）；login 响应接入真实 state 组装（Block 2 遗留位）；reset 用单次 d1.batch 原子执行（9 DELETE + profile 归零）
- 事务偏差记录: 旧栈 PUT /state 大事务 → 分批写入。依据：全量覆盖语义幂等，任一批失败即 500，客户端下次同步以同载荷覆盖自愈，无脏状态残留。batch 原子性已由 Block 1 spike S2 证明，reset 这类小语句集保留单 batch 原子
- 踩坑记录: ①profileUpsert 丢了旧栈 `||0/||1` 兜底，稀疏载荷（仅 xp）绑 undefined → D1_TYPE_ERROR 500——E2E 抓住，修复并补测试认知（D1 比 mysql2 严格：undefined 不能绑定，移植时所有可选列必须有 fallback 或 null 化）②Windows Python 与 Git Bash /tmp 不互通，E2E 中转文件统一放 worker/.wrangler/（gitignored）③AI 代理假 key 实测打通真实智谱上游：data.error.message 正确映射回传
- 产出文件: worker/migrations/0002_state_tables.sql、src/services/{state.service.js, state-writer.js}、src/utils/{encryption.js, sqlite-date.js}、src/routes/{state.js, data.js, ai.js}、src/routes/auth.js（login state）、src/app.js（挂载）、.dev.vars（+AES key）、tests/{mock-d1.js(+batch 支持), encryption.test.js(7), state-route.test.js(8), data-route.test.js(7), auth-route.test.js(+state 兜底)}
- 验证: jest **54/54 绿**（+20）；真库 E2E：注册→登录（state 29 键）→PUT 全量（500 词/6 天/2 记录/8 统计类）→GET 回读逐键全等（含 UTC ms 时间戳往返）→AI key 保存→status→chat 代理真实转发智谱→export（附件头+29 键+key 永不下发）→migrate 409（xp>0）→新号 migrate 成功+key 加密入库 hasKey→reset 原子归零
- 提交: 见 git log block3
- 下一块入口: **地基收官，进入并发阶段**。Wave 1 四泳道并行（各泳道文件互不相交，迁移号段已预分配见 worker/migrations/README.md）：①词汇+游戏（012/013，源 server/{services/vocabulary,game}.service.js + routes + seed-*.js）②grammar+reading（014/015/016 + grammar.service 事务重设计——事务模式照抄 state-writer 的幂等分批 + batch）③listening+writing（018/019 + listening.service 事务重设计 + essay-evaluator 直接拷贝复用）④search+notifications+achievements+notebook（017 + 依赖表）。每泳道交付物：SQLite 迁移 + service 移植 + 路由移植 + seed + 移植测试全绿 + wrangler dev 冒烟
- 阻塞/决策点: 无

## Wave 1: 四泳道并发移植（词汇游戏/语法阅读/听力写作/搜索批次）✅ (~2.5h 墙钟 / 4 并行 agent)

- 完成: 泳道①②③④并行执行（文件互不相交+迁移号段预分配+smoke 脚手架隔离+禁碰 app.js 四项护栏，零冲突零夹带）；泳道① vocabulary+games+srs（0012/0013、seed 1006 词-UNIQUE 去重 194、39+17 用例、27 端点冒烟零 500）；泳道② grammar+reading（0014-0016、quiz 事务重设计=乐观并发占位[条件 UPDATE+affectedRows 检查替代 FOR UPDATE]+batch 原子写明细+失败补偿回退、30+21 用例、重复提交 404/attempt_count 累加实测）；泳道③ listening+writing（0018/0019、双 service batch 化、essay-evaluator+连带 text-analysis 拷贝、25+29 用例、XP 账目 69 分毫不差、顺带修旧栈 params 顺序 bug 并钉防回归）；泳道④ search+notifications+achievements+notebook（0017/0020、reminders 死代码不移植、63 用例、审计 LIKE 转义真库验证、ESCAPE '\'→'\' 方言修正）
- 协调者收口: 独立复核 jest 279/279（不信自报）；统一挂载 10 路由进 src/app.js；补 0021_leaderboard_deps.sql（泳道①暴露的跨泳道缺口：games/leaderboard 依赖 user_profiles.anonymous_leaderboard，源 009 属 Wave 2 段——先行补列解锁，真库复验 200 返回真实排行）；主应用冒烟 17 读端点全 200 + grammar quiz start 201 + games start/submit 契约复验
- 事务重设计范式（Wave 2 沿用）: 读段散查 JS 判分 → 条件写占位（UNIQUE/状态守卫+affectedRows）→ 单 batch 原子写（spike S2 原子回滚）→ XpService 发放；无法单 batch 的（评估依赖 insertId）顺序执行+幂等覆盖语义
- 已知偏差备案（均记录在各文件头注释）: XP 失败不再回滚主流程（XpService 吞错，旧栈会 500 回滚）；SQLite 整数除法需 *100.0 显式化；GREATEST→MAX(a,b)/LEAST→MIN/FIELD→CASE/RAND→RANDOM/LEFT→substr；streak 按 UTC（workerd 无本地时区）；sortOrder=asc 旧栈即失效（恒 DESC）逐字保留两处；writing 搜索分片依赖 019 补列（旧栈同此行为）
- 产出: 12 迁移+10 服务+10 路由+6 seed+12 测试文件+4 smoke 入口（见 wave1-lane1..4 四提交）
- 验证: jest 279/279（Wave1 净增 225 用例）；四泳道各自真库冒烟矩阵全过（报告在会话存档）；主应用集成冒烟 17 读+2 写+leaderboard 修复复验
- 提交: 66ff2d3(脚手架)/abfdea4(lane1)/ccefe09(lane2)/a5327cf(lane3)/2a12f32(lane4)/集成提交见下
- 下一块入口: Wave 2 四泳道——⑤leaderboard+plans+sessions+stats（006/008/009+0009 相关，注意 0021 已补 anonymous_leaderboard 列勿重复）、⑥social 补全（021 号段已占改用 0022 起；posts/likes/comments 建表+social 路由激活+messages/groups/reports 评估）、⑦speaking 新建（0023 起，schema+service+路由+前端 js/speaking-scenario-ui.js 联调——在途改动先确认归属）、⑧email 桩+upload R2+admin+logs（mailer 降级桩 5 端点、multer→R2、admin/logs 移植）。dev/smoke-lane5..8.js 需新建（照抄 smoke-lane1 形态）
- 阻塞/决策点: speaking 前端在途改动归属未确认（动 js/speaking-scenario-ui.js 前需用户确认）；app.js 根目录 20 行 diff 仍在途（并行会话遗留，未夹带）

## Wave 2: 四泳道并发移植（排行计划会话统计/social补全/speaking新建/邮件桩R2admin）✅ (~2.3h 墙钟 / 4 并行 agent)

- 完成: 泳道⑤ leaderboard+plans+sessions+stats（0022/0023、52 用例；**抓到并修复真差异**：重复放弃计划 SQLite changes() 按匹配行计≠MySQL affectedRows 同值不计，条件化 AND status!='abandoned' 复刻旧语义，单测+真库双验）；泳道⑥ social 补全+messages+groups（0024 补齐 posts/likes/comments/conversations/messages/study_groups/group_members 8 表，旧栈 500 端点**全数复活实测**（发帖/点赞toggle/评论/私信/群组全链路 56 项），**reports 决策砍除**留证：6 张幻影表+Node fs 依赖+从未挂载）；泳道⑦ **speaking 首次上线**（0026 schema 按 service 模型反推；前端调查结论：纯离线零 API 调用，契约以旧路由端点为准；本地评估降级+每日 10 条 XP 封顶；**修复 pronunciation.js Levenshtein 内层循环越界**——旧路由从未运行故从未暴露，冒烟实抓）；泳道⑧ 邮件降级桩+R2 上传+admin+logs（0027、Resend 桩 503 明确文案+激活步骤已备案、魔数判型保留（伪造扩展名 400 实测）、R2 字节级往返 cmp 全等）
- 协调者收口: 独立复核 jest 452/452；统一挂载 12 路由；主应用集成冒烟：14 读端点全 200 + follow/plans/messages.send/social.posts 写链路真库 200/201 + speaking 校验链 + email 桩 503 精确文案 + admin 非 admin 403（冒烟中 5 处"异常"均为测试脚本字段名/路径误用，逐一按旧栈契约复验排除）
- 产出: 5 迁移+4 服务+12 路由+1 中间件+2 工具+17 测试文件（见 wave2-lane5..8 四提交）
- 验证: jest **452/452**（较 Wave 1 净增 173）；四泳道各自真库冒烟矩阵全过
- 提交: 9fca5cb(脚手架)/a937ae2(⑤)/a783cc9(⑥)/3aaa259(⑦)/fe7c4af(⑧)/集成提交见下
- 下一块入口: **Block 13 测试收尾+E2E**——①wrangler.toml 的 main 已是 src/index.js，直接复用 e2e/ 27 用例（改 playwright.config.js 的 webServer: `npm run dev` 于 worker/ 目录 + baseURL 端口对齐）②补迁移测试：全迁移在干净库（删 .wrangler/state 后 migrate:local）一遍过 ③api-reference.md 全量核对（旧计划 Block 15 遗留项，21+12 路由逐一对照）④shuffleArray/vocab-data.js 死文件确认后从 build-assets 白名单评估剔除
- 阻塞/决策点: 无（reports 砍除已留证在 lane6 提交；app.js 根目录 diff 已收口为 content 提交，工作区干净）

## Block 13+15: E2E 收尾 + 文档核对 + 缓冲项 ✅ (2026-11-06 收口，部署 Block 14 按用户要求搁置)

- 完成: ①干净库迁移测试（state 清空→12 迁移一遍过→6 类种子重灌 vocab1006/games4/ach4/speaking12/听力72/写作20）②e2e 27 用例切 wrangler dev **全绿**（webServer 换 npx wrangler dev，端口 3123 不变；唯一失败项为新栈语义差异：白名单构建+SPA 兜底返回壳页 vs 旧黑名单 404，断言改为"响应体不含源码标记"+新增 wrangler.toml/worker/src 探测路径）③api-reference.md 全量重写为 Workers 栈权威文档（后台 agent 逐路由核对：**160 端点/27 路由文件**，修正 9 处文档过期项，含旧栈从未成文的 6 个模块新章节）④spike 路由按计划移除 ⑤DEPLOY.md runbook 备齐（8 步+验收清单+运维速查+已知限制）⑥密码黑名单后缀变体加固（password123/qwerty1! 类拦截，仅 worker 栈）
- 核对 agent 报告的 7 项可疑代码问题（**只记录不修**，均为 P2/P3 非上线阻断，入口已注明）：①games/stats 与 achievements 的 streak 计算为 N+1 串行查询（最长 365 次 D1 往返，性能项，改单查日期列表 JS 遍历即可）②streak 按 UTC 日界（UTC+8 用户晚 8 小时切"今天"，全局既定语义）③admin ban/unban 无目标存在性校验（沿旧栈 200）④notebook review 对不存在 id 返回成功（旧语义保留，与 master/DELETE 不对称）⑤messages GET conversations/:userId 带标记已读副作用（旧契约）⑥email bind 桩期"token 已入库但邮件未发"中间态（激活 Resend 后自然消失）⑦stats days=0 回落 30 的钳制写法问题
- 验证: jest **452/452** + e2e **27/27** + 干净库迁移 12/12 + 种子计数核对
- 提交: 01c9ee0(block13) + 本提交（api-reference）
- 下一块入口: **Block 14 部署（用户明确暂缓，触发条件=用户发话）**——按 worker/DEPLOY.md 从第 0 步（wrangler login）逐步执行；需要用户配合的动作已在该文档标注（login 授权、域名 NS 接入）
- 阻塞/决策点: 7 项 P2/P3 问题是否修（①性能项建议下会话优先）由用户定

## 用户价值冲刺 + agent 限额中断收口 ✅ (2026-11-06 深夜，7 agent 撞 5h 上限后协调者接手)

- 用户价值走查（真实浏览器）：定位三堵墙——AI 墙/内容墙/找回密码。已拆前两堵：
- **平台托管 AI key（770b16c）**: 0028_ai_usage 表 + ai.js 双模式（自有 key 优先/平台 PLATFORM_GLM_TOKEN 兜底日限 20 次防刷、失败回退额度）+ 前端放行四处本地拦截 + 免费额度提示条。激活=站长 wrangler secret put PLATFORM_GLM_TOKEN（glm-4-flash 免费）
- **PWA（cc88f48）+ SW 离线壳**: manifest+图标+apple-touch；sw.js 静态 SWR/导航网络优先离线回退/api 直连；浏览器实测注册+6 壳文件入缓存
- **新手引导条**: 零记录未测级用户首页 CTA→水平测试，关闭本地记忆，浏览器实测三态
- **背单词升级（2dd886b）**: 今日复习按钮接线闲置 SRS 引擎（徽标 N/禁用态）、错词本轮重现（限一次）、学习小结卡、自动发音开关；浏览器全链路实测（学 20→错 2→重现→小结 91%→复习轮 2→归零）
- **7 agent 限额中断收口**: 阅读清理 agent 已交付（94 行注释，17963e6）；其余 7 个死在半途，协调者接手：①streak N+1→单查 + 北京日界（ee64fb9 games/achievements/stats/sqlite-date + a828358 state-writer daily 补齐；mock 登记补齐修红）②内容扩充（3ec7f6f：阅读 4→32 篇 155 题、语法 12 组 70 题中文解析、写作 20→40、口语 12→30——data+seed 两栈同源 vm 加载；修 worker seed-writing 作用域 bug、重写 seed-reading 数据段接 data 文件）③注释第二批 13 文件 195 行（527b413，numstat 相等验证纯注释）
- **听力扩充未完成**（agent 死得早，data/seed 零改动）——遗留：对话 10→20、听写 8→16，下次会话补
- 验证: jest **459/459** + e2e **27/27** + validate-content 0 error + worker 库实测 writing40/grammar70(12 组)/speaking30/reading32(155 题)/listening 10+8(34 段 72 题) + 起服 10 端点冒烟全 200
- 提交: 770b16c/cc88f48/新手引导/2dd886b/17963e6/ee64fb9/3ec7f6f/a828358/527b413（9 笔，工作区干净）
- 下一块入口: ①听力内容扩充（照 3ec7f6f 模式：data/listening + 两栈 seed 同源化）②admin ban/unban 补 404（等下次）③部署（DEPLOY.md 就绪，PLATFORM_GLM_TOKEN/RESEND_TOKEN 两个 secret 待用户）
- 阻塞/决策点: agent 用量上限 2026-11-07 01:19 重置；听力扩充建议重置后再派或协调者手做

## 批量用户价值冲刺 ✅ (2026-11-07，5 笔提交)

- **测评→个性化联动（967666a）**: 测完水平三步引导（按水平背单词/一键 30 天词汇计划/按档推荐练习 A→词汇 B→阅读 C→写作）、推荐语中文化、词汇页级别预设消费+手动选择持久化；浏览器实测 A1 全流程+B2/C1 组+计划跳转
- **错题本↔背单词联动（618be3f）**: 错词一键闪卡重练（vocabModule.startWithWords + _noRequeue 错题场景不重复重现）；dashboard 图表**替换 mock 假数据为真实聚合**（state.questionRecords 北京日界逐日聚合）+ 本周 vs 上周对比卡；浏览器实测（计数/复习轮/不重现/报告卡渲染）
- **admin ban/unban 404（ca257fe）**: 目标存在性校验对齐 delete 行为
- **构建期 JS 压缩（d0fdd72）**: terser 进白名单构建链 490KB→329KB(-33%)，SW 缓存 bump v2；修复 terser.minify Promise 误用
- **听力内容扩充（本提交）**: 对话 10→20、听写 8→16（63 段/144 题，两栈 seed 同源 vm 化，listen-005 options 历史转义 bug 修复），validate-content 0 error
- 验证: jest **459/459** + e2e **27/27** + 全部浏览器实测 + 库内计数核对（听力 20/16/63/144）
- 内容墙**全面拆除**：阅读 32 篇/语法 70 题/写作 40 题/听力 20+16/口语 30 条/词库 1006
- 下一块入口: 部署（DEPLOY.md 就绪，等用户 PLATFORM_GLM_TOKEN+域名）；可选余项：跟读评分进词汇页（pronunciation.js 已在 worker，前端词汇卡加跟读按钮）

## 猎扫修复冲刺 ✅ (2026-11-07，Workflow 35 条发现分两波修复完毕)

- **猎扫交付**: Workflow 四区猎扫（前端/后端/契约/数据）36 条→去重 35 条（0P0/13P1/22P2），32 条独立复核 verified、3 条判定已被修复；报告 docs/audits/AUDIT_20261107_bug-hunt.md + 看板 artifact
- **修复提交（本轮 9 笔）**: 84eb918 限流 / 406e7f9 exams+SW 双 fetch / d9ed87a 批②(判分刷分+投毒+LIKE) / a19f441 批③(migrate 幂等+batch 化) / f3c3376 批④(前端契约×9) / 3214ace 批⑤(XP 封顶×3) / 34e7b21 批⑥(邮件落地页) / f1e5710 批⑦(P2 小件×6) / b4c2e42 e2e 断言
- **P1 13 条全灭**: grammar 判分刷分/vocab import 投毒/migrate 不幂等/排行榜假榜单/好友关注假成功/计划假成功/改密死代码/401 语义/会话管理/邮箱状态/错题本读路径/邮件落地页 + 前端预设（3 条在修前已被 3e63008 覆盖，复核如实标注）
- **P2 22 条**: 修复 16 条（XP 封顶×3/joinGroup/games/admin 钳制/限长×2/AI 兜底/SW 双 fetch/api.js catch/exams 括号/dashboard 契约），余 6 条为"自然重叠/低概率/需运行时条件"类已备案
- 验证: jest **499/499**（+16）+ e2e **27/27** + 构建/泄漏检查全过；8798 用户服务在跑
- 下一块入口: 部署（DEPLOY.md + 限流已落地，等用户 PLATFORM_GLM_TOKEN/RESEND_TOKEN/域名）；可选遗留: leaderboard accuracy 0-1/0-100 口径复核、upload 魔数收紧、vocabulary 数据去重、CI 恢复
- 阻塞/决策点: 无

## 打磨档清零 ✅ (2026-11-07，5 件全部交付)

- ① leaderboard accuracy 口径复核 **PASS**（路由 ROUND(×100.0,2) 下发 0-100，前端一致，无需修）
- ② admin.js 用户搜索/日志筛选 LIKE 补 escapeLike+ESCAPE 成对（审计 🟡-3 最后两处漏网，5c9f962）
- ④ vocab 去重 4881→3581（-1300 冗余：同文件纯重复 18/同词多义合并 303/跨级别归并 979；义项级去重避免倒序冗余、级别保留策略、pottery phonetric 拼写修复）；validate-content 升级（重复 warning→error 大小写不敏感跨文件、新增 data/ 全目录 vm 语法扫描——data/exams 类事故永久免疫、level 值域扩展 633 处；负向测试三类故障全捕获）；本地 D1 已 --all 重灌 3581（d16fe76）
- ⑤ upload 魔数收紧：ID3v2 头规范/MP3 帧保留值四查/m4a box size+brand 白名单/GIF 完整签名；**修正任务书 MPEG 版本位公式错误**（0x18→0x08，防误杀 FF FB 真实帧）；对照矩阵 12+1 用例（4bbd704）
- 验证: jest **511/511** + e2e **27/27** + validate-content **0 error 0 warning** + 本地 D1 全量词库 3581 实灌
- 下一块入口: 部署（DEPLOY.md + 限流已就绪；用户侧三钥匙：PLATFORM_GLM_TOKEN/RESEND_TOKEN/域名）；**注意远端 seed 用 --all**（DEPLOY.md 种子步骤已标注）
- 阻塞/决策点: 无


## 仓库整理 ✅ (2026-12-02，清理 + 部署坑修复 + 文档重写，3 笔提交)

- **删除死文件**：`gui-test-screenshots/`（6 张测试截图）、`docs/archive/frontend-tests-legacy/`、根目录 `vocab-data.js`（入口页不加载；其 826 词中有 307 个不在 `data/vocabulary`，需要的话从 git 历史取）、一次性去重脚本 `extract_words.py` + `data/vocabulary/temp/`。
- **删除未接入的模块化脚手架（137 个文件 / 3.4MB）**：`css/`、`templates/`、`js/components|services|utils`、`js/core/audio-manager.js`、`js/core/theme.js`、`js/modules/` 下 38 个文件。依据：`index.html` 不加载、线上脚本对其 75 个全局名零引用、自 2026-06-17 零改动。`build-assets.js` 的 `DIRS` 随之收缩为 `js/ data/ assets/`，构建产物 6.3MB → 2.5MB。路线图 P2 取消。
- **文档归位**：`DEV_PLAN.md`、`EXPANSION_PLAN.md`、`PROGRESS_*_done.md`、`docs/架构迁移策略.md` 与本文件 2026-09~10 的 Express 栈历史块 → `docs/archive/`；`out/bug-report.md` → `docs/audits/AUDIT_20261107_bug-hunt.md`；`.kilo/` 退出跟踪（本地保留）。
- **部署坑修复**：6 个 `worker/scripts/seed-*.js` 原本写死 `--local`，DEPLOY.md 写的 `--remote` 会被忽略并静默灌进本地库。已补 `--remote` 透传；DEPLOY.md 第 2 步重写——词库须带 `--all`（否则只有 1200 词）、`grammar`/`listening`/`writing` 种子清空重建只能在空库跑、附行数核对命令。
- **文档重写**：README / CLAUDE.md / 开发计划.md 对齐 Cloudflare 现状；`docs/数据规范.md` 校验规则对齐脚本实现；本文件头部改为真实状态。
- **验证**（把暂存区导出到全新目录，不含任何在途改动）：worker jest 511/511 · 构建 42 个文件 2.5MB · 全新本地 D1 上 18 个迁移一遍过 · 6 个种子经真实 wrangler 全过、行数与 DEPLOY.md 表格逐项一致 · e2e 27/27。server jest 281/281 + lint 0 error + validate-content 0 error 在工作区复跑。
- **并行会话备注**：同一时段另一会话在做"上线就绪审计 + 修复"（约 57 个文件 + 5 个新文件，未提交）。本次整理的提交只含本会话的改动；对方在 `PROGRESS.md`、`worker/DEPLOY.md`、`sw.js` 中的修改仍留在工作区，待其自行提交。
- **阻塞/决策点**: 无
