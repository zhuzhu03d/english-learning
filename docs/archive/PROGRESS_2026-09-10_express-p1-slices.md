# PROGRESS（历史归档）— Express + MySQL 栈 P1 切片批次（2026-09 ~ 2026-10）

> 自 `PROGRESS.md` 拆出的已完结批次：PLAN_20260919 / PLAN_20261015 的 Block 1–9 与安全审计修复。
> 该栈已冻结为自托管兜底（生产后端见 `worker/`），本文件仅作历史参照，不再更新。
> 当前交接状态见仓库根目录 `PROGRESS.md`。

---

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
