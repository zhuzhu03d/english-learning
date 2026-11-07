# PROGRESS — Cloudflare Workers + D1 全量迁移（PLAN_20261106 批次）

- **计划文档**: docs/plans/PLAN_20261106_cloudflare-migration.md
- **开始时间**: 2026-11-06
- **状态**: 🔄 新计划已立项，Block 1（地基：worker/ 骨架 + D1 shim）未开始
- **重新规划决策（2026-11-06）**: 用户确认部署目标改为 Cloudflare 免费层（Workers + D1 + R2），全量迁移保功能完整，不赶上线时间；旧 PLAN_20260919 剩余工作（speaking 切片 → 新 Block 11、api-reference 收尾 → Block 15）并入新计划；邮件走 Resend 降级桩（域名/token 就绪后激活）；server/ 冻结为自托管兜底，新栈在 worker/ 平行生长
- **历史任务**: PLAN_20260919 批次（P1 切片：vocabulary/games/grammar/reading/search/notifications/achievements/listening/writing 全部上线，见下方 Block 1-9 及更早 PROGRESS_*_done.md）——该批次在 Express+MySQL 栈上已完成，其产出即本次迁移的规格基线

## 当前位置

- **下一块**: Block 1 地基——新建 `worker/` 目录（Hono 骨架 + wrangler.toml + D1 shim 数据层 + 静态资产白名单构建脚本 + `_headers` + /api/health），从零开始无既有文件入口
- **迁移源清单**: 已挂载 21 路由全量移植；未挂载 4 路由中 speaking（Block 11 新建上线）、messages/groups（Block 10 挂载）、reports（Block 10 一并评估：补表挂载或确认砍除）
- **已知破绽**: /api/social 缺 posts/likes/comments 表（Block 10 补 021 迁移）；js/speaking-scenario-ui.js 前端在途改动仍未提交、app.js 工作树有 20 行 diff（并行会话遗留，动前端前先确认归属，勿夹带）

---

## 交接摘要（按时间顺序追加，最新的在最下面）

<!-- 每个 Block 结束时，在文件末尾追加一段，格式见 ~/.agents/skills/long-task-planner/references/handoff-format.md -->

## Block 1: reading 模块上线 ✅ (~60m / 预算 75m)
- 完成: 修 6 个阻断 bug（detail 参数序+返回字段、submit 9?/8 参、total_attempts 幻影列、rate 缺表、stats/history 查幻影表 passage_reads、字段映射）+ 顺手修 getPassages count 参数错绑、submit 路由返回空 body；建 016_reading_ratings.sql（passage_ratings 表 + avg_rating/total_ratings 列 + attempt_count 列）
- 产出文件: server/routes/reading.js、server/services/reading.service.js、server/migrations/015+016、server/scripts/seed-reading.js、server/tests/reading.service.test.js(9 用例)、server/package.json、server/server.js
- 验证: npm test 60/60（存量 51+新增 9）；lint 零新增；端到端实测 7/8 端点全通（含重复提交 upsert attempt_count=2、改评分唯一键、correct_answer 无泄漏）
- 提交: 7ea5790
- 未完成/偏离: GET /api/reading/search 当时仍 500，归 Block 2 修复（已修）
- 下一块入口: server/services/search.service.js 补适配函数
- 阻塞/决策点: 无

## Block 2: search 模块上线 ✅ (~50m / 预算 45m)
- 完成: service 新增 globalSearch/searchGrammar/searchReading/autocomplete 4 个薄适配函数；searchVocabulary/searchUsers 参数序统一为 (userId, query, opts) 并同步 vocabulary.js:548 调用点；顺手修 _searchVocabulary 未定义变量（globalSearch 词库分片恒空）、searchUsers 幻影列（u.nickname→up.nickname 等）
- 产出文件: services/search.service.js、server.js（挂载）、routes/vocabulary.js、routes/reading.js（TODO 注释移除）、tests/search.service.test.js(17 用例)
- 验证: npm test 77/77；E2E：/api/search 全端点矩阵 + grammar/reading 搜索存量 500 修复实测 200
- 提交: 5b51d90
- 阻塞/决策点: 无

## Block 3: notifications 模块上线 ✅ (~55m / 预算 60m)
- 完成: 017_notifications.sql（13 列 + 2 索引 + FK）；create 适配对象形态 (userId, {type,title,message,metadata,...}) 兼容旧位置参数（achievements.js:169/messages.js:98 对象形态实测命中）；list/markRead 主名+旧名别名；join 列修正（users.username + user_profiles.nickname/avatar_emoji）
- 产出文件: migrations/017_notifications.sql、services/notification.service.js、server.js、tests/notification.service.test.js(16 用例)
- 验证: npm test 93/93；E2E 10 场景全通（分页/过滤/排序白名单/标记已读/全读/删除/404 隔离/400 校验）
- 提交: c126498
- 遗留: service 的 createReminder/getReminders 依赖不存在的 reminders 表且无路由调用——死代码候选，下次清理
- 阻塞/决策点: 无

## Block 4: achievements 模块上线 ✅ (~65m / 预算 90m)
- 完成: 路由 12 项 SQL 对齐实际 schema（收缩 6 幻影列、grammar_progress 表对齐、reading_completions 对齐、listening/writing 分片优雅降级、category 参数占位符 bug、INSERT IGNORE 防并发 ER_DUP、LIMIT 字符串绑定、补 first_game/games_50 解锁 case）；不建 018（seed 中文名无增量信息，改路由代价小）
- 产出文件: routes/achievements.js、server.js、tests/achievements.route.test.js(12 用例，含幻影表/列防回归断言)
- 验证: npm test 105/105；E2E 全端点 200 + 解锁→notifications 入库→幂等重查 全链路实测
- 提交: b9cafb6
- 新发现（转 Block 5/6）: admin.js/grammar.js 的 LIMIT ? 数字绑定在真实 DB 报 ER_WRONG_ARGUMENTS（mock 掩盖）；grammar.js 整体按想象 schema 编写多数端点 500
- 阻塞/决策点: 无

## Block 5: 死代码清理 + lint 0 error ✅ (~70m / 预算 45m)
- 完成: 删 4 个零引用文件（user.service.js 669 行/stats.service.js 1111 行/cache.service.js 244 行/utils/scheduler.js 250 行，删除前逐一 grep 复核）；game.service.js 565→160 行（删 10 个旧代函数含重复 getHistory@359，lint no-dupe-keys 消除）；leaderboard.service.js 重写为 game_history 聚合（修 /api/games/leaderboard 恒 success:false）；admin.js/grammar.js 共 6 处 LIMIT 绑定修复 + grammar_experiments 表名笔误
- 产出文件: 删 4 文件 + 改 game/leaderboard.service、routes/games.js、routes/admin.js、routes/grammar.js
- 验证: lint **0 error**（52→43 warnings）；npm test 105/105；启动冒烟干净；真实 DB 实测 leaderboard 两端点
- 提交: c071b0e
- 阻塞/决策点: 无

## Block 6（缓冲块改用途）: grammar 路由想象 schema 修复 ✅ (~95m / 预算 60m，超时但有价值)
- 完成: grammar.js 10 端点全部改写真实 schema（user_answers→grammar_results 15 处、grammar_categories→GROUP BY category、user_grammar_stats→grammar_progress+grammar_stats、exercise_type/points→question_type/xp_reward、quiz 会话真实列）；/stats 改委托 GrammarService.getStats；顺带修 service 4 处幻影列；确认前端零调用 /api/grammar（离线模式），响应结构自由对齐
- 产出文件: routes/grammar.js（重写）、services/grammar.service.js、tests/grammar.route.test.js(18 用例，SQL 级+源码级双防回归)
- 验证: npm test 123/123；E2E：全端点 200 + quiz start→submit 完整流程（判分/落库 grammar_results+grammar_progress+grammar_stats 实查验证）+ 重复提交 404
- 提交: 7bf8fe4
- 阻塞/决策点: 无

## Block 7: 总验收 ✅ (~40m / 预算 45m)
- 完成: 全 20 个已挂载路由端点冒烟（vocabulary/games/grammar/reading/search/notifications/achievements/leaderboard×2/stats×2/sessions/plans 全 200）；甄别 3 个异常：vocabulary 400 与 stats 404 为冒烟 URL 用错（非缺陷），**notebook 500 为真 bug**（LIMIT 数字绑定同类缺陷最后一处）已修；更新 开发计划.md 阶段表（P0 ✅ / P1 后端收口 / P2 未启动+审计结论）
- 验证: npm test 123/123、lint 0 error、notebook + notebook/stats 复测 200
- 提交: defb90a
- 阻塞/决策点: 无

---

## 本次会话总计（2026-09-20）

- 7 个提交：7ea5790 / 5b51d90 / c126498 / b9cafb6 / c071b0e / 7bf8fe4 / defb90a
- 模块上线 +4（reading/search/notifications/achievements），存量 bug 修复 5 处（games 排行榜、grammar 想象 schema、notebook LIMIT、vocabulary 搜索参数序、_searchVocabulary 未定义变量）
- 死代码 -2,270 行；测试 51→123（+72）；lint 1 error→0
- 下一步建议：P1 剩余（API 文档、1 条 E2E）或 P2 前端 vocabulary 迁移（入口：app.js 24-3002 词库段 + 6382-6574 vocabModule，参照范式 js/speaking-scenario-ui.js + docs/架构迁移策略.md 2.2 节）

---

## Block 8: listening 模块上线（PLAN_20260919 切片 2）✅ (~110m / 预算 120m)
- 完成: 018_listening_schema 建 7 表（计划书 6 表之外补 listening_questions——/submit 判题需要题目存储，与 reading_questions 同先例）；listening.service 整体重写为 B 代 8 方法（旧 A 代 5 方法引用幻影表 listening_materials 系且零调用方，同 block5 清理先例）；路由 /dictation 下沉 service、/stats 富化 SQL 下沉并修 UNION 第二分支缺 SELECT、/history 整段重写（原 UNION 语法错误无法参数化修）、砍 /search（searchListening 不存在）；XP 双口径统一走 XpService（理解题 10+floor(acc/10)*2、听写 max(2,round(acc/10))）；LIMIT/OFFSET 全部钳制后内联不绑定（block4 ER_WRONG_ARGUMENTS 教训）；seed-listening 内联 18 条内容（10 dialogue + 8 dictation / 34 段 / 72 题，paragraph_order 从 0 起、difficulty 由 level 推导、duration 按词数估算）；顺手修 data/listening/listening-exercises.js 4 处未转义内嵌引号（该文件此前无法被 require，eval/语法均报错）
- 产出文件: server/migrations/018_listening_schema.sql(新)、services/listening.service.js(重写)、routes/listening.js、server.js(挂载)、scripts/seed-listening.js(新)、package.json(+seed:listening)、tests/listening.service.test.js(新 18 用例)、data/listening/listening-exercises.js(引号修复)、docs/api-reference.md(listening 移出 Pending + Ready 段，并修正 grammar/reading/games/search/achievements/notifications 已上线却仍列 Pending 的过期行)
- 验证: npm test 141/141（存量 123 + 新增 18）；lint 0 error（39 warnings）；真库 migrate 018 应用成功 + seed:listening（10/8/34/72）+ 起服全端点冒烟 15 项全过（列表/筛选/详情无答案泄漏/双族提交 201/重复提交 attempts 累加+best_score GREATEST/听写满分+部分分+坏段落 404/stats 富化字段/history 双族合并与 type 筛选/已砍的 /search 404）；真库另抓到 SUM 返回字符串拼接 bug（"35"+"45"="3545" → 统计显示 59 分钟，Number() 强转修复，mock 单测无法暴露）
- 提交: 53c0488
- 未完成/偏离: api-reference.md 其余段落的全量核对仍留待 PLAN_20260919 切片 5 批量收尾；listening 素材无真实音频（浏览器 TTS 播放），时长为估算值
- 下一块入口: 切片 3 writing 上线——从 server/routes/writing.js:106 的 result.data 契约断裂开始（修为顶层 essayId），按 docs/plans/PLAN_20260919_next-slices.md Slice 3 步骤表执行（0NN_writing_schema 以 service 模型为准建 writing_topics/essays/essay_evaluations）
- 阻塞/决策点: 无

---

## Block 9: writing 模块上线（PLAN_20261015_writing-slice，P1 切片 3）✅ (2026-10-16 收尾)

- 完成: 019_writing_schema 两表（writing_topics + writing_essays；评价列内嵌作文表不建独立评价表；writing_templates 幻影表不建，/templates 端点砍除落 server.js 404 兜底而非 500）；seed-writing 内联 20 条题目（源 data/writing/writing-prompts.js:100 缺引号无法 require，内联时顺手修复 write-004 promptCn 引号，源文件不动）；writing.service 整文件重写 7 方法（DB 错 throw 交 next 不再吞错返 200；LIMIT/OFFSET clampInt 后内联不绑定；/stats 的 CEFR SQL 迁入 service 且 data 恰十键 camelCase；事务内一律 conn.query）；utils/essay-evaluator.js 新建本地规则评估器（AI 评估降级本地，纯函数可单测）；routes/writing.js 整文件重写销 7 项在册缺陷——①方法名错位（listTopics/getEssayHistory/getUserStats→getTopics/getEssays/getStats）②submit 契约断裂（service 返 {success,data:{essayId}}、路由 201 读 result.data；修前 INSERT+XP 已落库但响应 500）④AIService.evaluateWriting 不存在（改走本地评估器）⑤死导入 PdfGenerator/sanitizeInput/ai.service ⑥口径漂移（阈值统一 20/10000、ORDER BY RAND()→level,id 确定序、服务端重算字数、timeSpent 钳 0..86400、title 截 200）⑦新增 POST /ai-correct（/evaluate 同 handler 别名，前端 constants.js:246 契约）；XP 统一 XpService 事务外发放（基础 min(20,floor(words/20)) + 奖励 floor(score/10)）；server.js:106-107 取消注释挂载
- 产出文件: server/migrations/019_writing_schema.sql(新)、scripts/seed-writing.js(新，20 条)、utils/essay-evaluator.js(新)、services/writing.service.js(重写)、routes/writing.js(重写)、server.js(挂载两行)、package.json(+seed:writing)、tests/writing.service.test.js(14 用例)+essay-evaluator.test.js(7)+writing.route.test.js(9) 共 30 用例、docs/plans/PLAN_20261015_writing-slice.md(计划)、docs/api-reference.md(writing 移出 [B] Pending、新增 [B] Ready 段登记 9 端点契约)
- 验证: lint **0 error**（35 warnings）；npm test **171/171**（存量 141 + 新增 30；首跑出现 1 例瞬时失败未复现，其后连续 4 次全绿）；真库 migrate 019 + seed:writing 实跑、起服冒烟全端点通过（切片会话完成，冒烟清单见 PLAN_20261015 §9：topics 分页/level 别名、submit 201/400/404、evaluate 与 ai-correct 同形、analyze 回归、history(+/:id 归属 404)、stats 十键、templates 404）
- 提交: 未提交（本会话与切片均禁 git 写操作；工作树前端在途改动勿夹带，逐文件 add 清单见 PLAN_20261015 §11/§12）
- 已知限制: 评估为本地规则启发式非 AI 语义批改（与 listening/speaking 降级先例同款）；C1/C2 题目空缺（列先行）；9/20 范文词数偏离声明区间（计划 D6 记录不改文）
- 下一块入口: 切片 4 speaking(M-L)（PLAN_20260919_next-slices.md Slice 4；js/speaking-scenario-ui.js 等前端在途改动仍未提交，勿动勿夹带）
- 阻塞/决策点: 无

## Block: 安全审计 AUDIT_20261016 + 两轮修复 ✅ (2026-10-16)
- 完成: 全栈安全审计（3 并行审计代理 + 运行时 PoC）：🔴×2（上传存储型 XSS / 昵称跨用户 XSS，均 PoC 实锤）+ 🟠×7 + 🟡×18 + 依赖 1 critical；两轮修复（第一轮 🔴×2 手修，第二轮 3 并行代理修 🟠×7 + 🟡×14 + npm audit fix）
- 关键修复: upload 魔数判型+扩展名服务端映射；昵称白名单×3 写入点+escapeHtml；根静态封锁中间件（源码/logs/审计文档不再可下载）；CSP 启用（unsafe-hashes 精确放行 5 个内联 onclick）；quiz answers 上限+去重+FOR UPDATE 竞态封堵；games/grammar 答案泄露剥离；XP 钳制+每日上限；LIKE 转义 15+ 处；登录分段退避；密码策略 8 位+弱口令黑名单；proxy-addr critical 已升
- 产出文件: server.js、middleware/(authMiddleware|rateLimiter).js、routes/(upload|auth|state|grammar|games|writing|email|sessions).js、services/(grammar|listening|writing|search|vocabulary|reading).service.js、utils/(escape-like|password-policy).js、app.js（排行榜/好友 escapeHtml）、.gitignore、tests/（+95 条防回归，共 282）
- 验证: lint 0 error；jest 282/282；PoC 复测全拦截；curl 实测封锁 6 路径 404+前端资产 200；浏览器五页面零 CSP 违规
- 未完成: 🟡-4 audio 免鉴权下载、🟡-7 JWT localStorage（架构）、🟡-8 前端 FNV（前端在途）、data.js import XP、vocabulary.js:569 LIKE——见 AUDIT_20261016_security.md 修复实录节
- 下一块入口: 按 PLAN_20260919 继续 speaking 切片(M-L)；或先收审计遗留小项

## Block: 前端 E2E 测试落地（Playwright）✅ (2026-10-17)
- 完成: e2e/ 独立脚手架（webServer 自动拉起 server 于 3123 端口）+ 27 用例 5 spec（认证/游客、五大学习模块、领域词汇、游戏挑战、口语+全站巡检、安全回归）+ CI e2e job（MySQL service + chromium）；归档死测试（test.html/tests/frontend-tests.js → docs/archive/frontend-tests-legacy/）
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

- **猎扫交付**: Workflow 四区猎扫（前端/后端/契约/数据）36 条→去重 35 条（0P0/13P1/22P2），32 条独立复核 verified、3 条判定已被修复；报告 out/bug-report.md（64KB）+ 看板 artifact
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
