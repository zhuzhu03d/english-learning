# PROGRESS — P1 切片：listening 模块上线（PLAN_20260919 批次）

- **计划文档**: docs/plans/PLAN_20260919_next-slices.md
- **开始时间**: 2026-09-20
- **状态**: 🔄 进行中（切片 1 reading / 切片 2 listening / notifications 已完成，下一片 writing）
- **历史任务**: 后端收口 PLAN_20260920（reading/search/notifications/achievements 上线 + grammar 修复 + lint 0 error，git 7ea5790..4946356）；games 上线见 git 3b549a7/033d3f3；grammar 上线见 git cbc72ca；更早的 security/perf/vocab 进度见 PROGRESS_*_done.md

## 当前位置

- **下一块**: 切片 3 writing 上线（PLAN_20260919 Slice 3，入口：routes/writing.js:106 契约断裂——读 result.data 而 submitEssay 返回顶层 essayId，:109 undefined.essayId 必 500）
- **挂载全景**: 已上线 21 个路由（本次 +listening/018）；未挂载 6 个：writing(L)/speaking(M-L)/messages(M-L)/groups(L)/upload(S-M)/reports(M)
- **已知破绽**: /api/social 大部分端点缺 posts/likes/comments 表（500，归社交批次）；writing/speaking 的 AI 评估缺口按计划降级本地实现；js/speaking-scenario-ui.js 等前端在途改动未提交（并行会话工作区，勿动勿夹带）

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
