# 下一批 P1 上线切片：reading 收尾 → listening → writing → speaking → notifications+E2E

- **日期**: 2026-09-20（文件名沿用 20260919 批次代号）
- **预计工时**: ~32.5h（5 个切片，2.5–4 天弹性块）
- **计划文档**: 本文件
- **进度文件**: `./PROGRESS.md`（每切片完成即更新，见 CLAUDE.md:79 约定）
- **上游**: 开发计划.md P1（内容与后端闭环）；切片模式参照 `PLAN_20260804_games-online.md` 与 grammar 先例（cbc72ca）
- **评审记录**: 已吸收独立评审全部 factualErrors（4 项）与 issues；未核实表述已收敛（见「变更记录」）

## 背景与目标

**背景**：

1. P1 切片模式（CLAUDE.md:48-58）已按 vocabulary(012) → games(013) → grammar(014) 上线，reading(015) 为在途未提交工作。2026-09-20 盘点 + 独立评审确认的阻断缺陷，已由并行会话在当前工作树**完成大部分修复但未验证未提交**：
   - 新增 `server/migrations/016_reading_ratings.sql`（采用「015 已应用 → 新增 ALTER」分支：passage_ratings 表 + reading_passages 加 avg_rating/total_ratings + reading_completions 加 attempt_count）；
   - `routes/reading.js` 的 /stats(:190-195) 与 /history(:266-269) 已改读 **reading_completions**（不建 passage_reads——实测全仓无任何写入方），`/passages/:id` 已改返回 `result.passage`（routes/reading.js:83）；
   - `reading.service.js` 修复 upsert 列（:181 attempt_count）、question_records 占位符 9?/8 参数、getPassages COUNT 参数错位、getRecommendation limit 透传；
   - 新增 `server/tests/reading.service.test.js`。
2. 仍开放的现网破绽：reading GET /search（routes/reading.js:295 调不存在的 `SearchService.searchReading`）、grammar GET /search（routes/grammar.js:631 调不存在的 `searchGrammar`，grammar 已挂载 server.js:101）、/api/social 大部分端点（social.service.js:103,128,133-136 引用的 posts/likes/comments 表不存在，010 仅建 user_follows）。
3. `npm run lint` 现存 1 error（services/game.service.js:535 重复 getHistory 键，no-dupe-keys，本轮实测 53 problems = 1 error / 52 warnings），CI 必红。
4. 并行计划 `PLAN_20260920_backend-p1-close.md` 已存在且其 Block 1（reading 修复）即上述工作树内容。本计划 slice 1 与之对齐；若其 Block 2-4（search/notifications/achievements）先行上线，本计划对应延后项直接销项。

**目标**：

1. reading 五件套以干净提交落库，8 端点冒烟通过，/search 破绽消除；
2. listening → writing → speaking 三个技能模块按 docs/api-reference.md:57-58 既定顺序上线（五件套：schema / seed+npm script / service / 挂载 / 单测）；
3. notifications 上线 + 跑通 1 条 E2E + 文档三处对齐，兑现 开发计划.md P1 退出标准；
4. 门禁基线：`npm test` 全绿（本轮实测 8 套件 60/60）、`npm run lint` 0 error、`npm run validate-content` 通过（本轮实测 0 error / 1300 warning）。

## 切片总览

| 序号 | 模块 | 工时 | 一句话 |
|---|---|---|---|
| 1 | reading 收尾 | 4h | 验证+提交在途修复，处置 /search 破绽与 lint error |
| 2 | listening | 10h | 6 表 + service 补 6 方法 + /history 重写 + seed 18 条 |
| 3 | writing | 6.5h | 3 表 + 契约修复（含 :106 必 500 断裂）+ AI 降级本地评分 |
| 4 | speaking | 7h | 表模型超集裁决 + 4 处契约断裂 + 难度枚举口径统一 |
| 5 | notifications + 批量收尾 | 5h | 建表对齐 + seed + 1 条 E2E + 文档三处同步 |

---

## 切片步骤与验收标准

### Slice 1：reading 收尾——验证+提交在途修复（4h）

| # | 步骤 | 产出物 / 命令 |
|---|---|---|
| 1 | **schema 验证与落库**：执行时先连库查 schema_migrations 核实 015 应用状态（016 文件头已声明 015 不可改；本环境无 MySQL，未验证）；运行 016_reading_ratings.sql（passage_ratings 一人一评含 uk_user_passage + reading_passages 加 avg_rating/total_ratings + reading_completions 加 attempt_count——route/service/迁移三方已一致使用 attempt_count，非早期调研所述 total_attempts）+ seed:reading | server/migrations/016_reading_ratings.sql；`cd server && npm run migrate && npm run seed:reading` |
| 2 | **在途契约修复逐项验证**（本轮已核对 diff）：GET /passages/:id 返回 result.passage（修 200 空响应体）、错误体统一 result.error（:81、:108）、/submit upsert 列 attempt_count、question_records 占位符修复、getPassages COUNT 参数错位修复、getRecommendation limit 透传——全部由新增单测覆盖 | server/tests/reading.service.test.js；`cd server && npm test`（实测 8 套件 60/60） |
| 3 | **/search 破绽处置**（评审最重大意见）：reading GET /search（:285-295）与 grammar GET /search（:625-634）降级为 **501 + 明确 JSON 错误体**（保留路由形状，search 上线时恢复实现）；修 lint 唯一 error（game.service.js:535）；已知破绽（/api/social 缺表 500 等）记入 PROGRESS.md | server/routes/reading.js:285-295、server/routes/grammar.js:625-634、server/services/game.service.js:535、PROGRESS.md |
| 4 | **端到端冒烟覆盖全部 8 端点**：GET /passages、GET /passages/:id（响应体非空）、POST /submit 首次+二次（二次须 **201、响应体非空、attempt_count 正确累加**，不是 400/500）、POST /:id/rate、GET /stats（weeklyActivity 有数据）、GET /recommended、GET /history（有数据）、GET /search（501 而非 500） | 8 端点 curl 冒烟清单（npm run dev 起服后） |
| 5 | **门禁 + 逐文件干净提交**：lint 0 error + npm test ≥60 全绿 + validate-content 通过；git **逐文件** add reading 相关 9 文件，**严禁 git add -A**——无关在途改动实测清单：js/modules/speaking/speaking-scenario.js、js/speaking-scenario-ui.js（新）、index.html、style.css、data/scenarios/{daily,travel}-scenarios.js、visa-scenarios.js（新）、CLAUDE.md（新）、PLAN_20260920_backend-p1-close.md（新）；更新 PROGRESS.md | git commit（server.js:103、routes/reading.js、services/reading.service.js、015+016、seed-reading.js、package.json、tests/reading.service.test.js、game.service.js lint 修复）+ PROGRESS.md |

**验收标准**：8 端点冒烟通过（7 个 200/201 + /search 501）；同文章二次提交 201 且 attempt_count 累加；lint 0 error + npm test 60/60 + validate-content 通过；零夹带提交；PROGRESS.md 含已知破绽清单。

### Slice 2：listening 上线（10h）

依据：docs/api-reference.md:57-58 既定顺序 reading 后下一个；内容最齐（data/listening/listening-exercises.js 实测 18 条 = 10 dialogue + 8 dictation，require 失败无导出，seed 须内联）；无音频依赖（浏览器 TTS）。双数据模型按 games 先例**以路由 B 代为准**——实测路由调用的 listDialogues:34 / getDialogueDetail:60 / listScripts:84 / getScriptDetail:107 / submitAnswers:138 / getUserStats:243 在 listening.service.js 全部不存在。

| # | 步骤 | 产出物 / 命令 |
|---|---|---|
| 1 | 建 6 表：listening_dialogues / listening_scripts / script_paragraphs / listening_completions / script_completions / dictation_results，列从路由 SQL 反推；存讲者台词文本而非音频 URL。**迁移编号以执行日 schema_migrations 最大号顺延，不写死** | server/migrations/0NN_listening_schema.sql；`npm run migrate` |
| 2 | service 补齐 6 方法；听写打分统一 `_compareTranscripts`（listening.service.js:295），XP 统一走 XpService（废除路由内 max(2, acc/10) 直写 user_profiles 的第二套口径）；砍掉 /search 端点；**/history 整段重写**——routes/listening.js:298-307 的 UNION 第二分支（:303）缺 SELECT 关键字属语法错误（评审核实），非参数化可修 | server/services/listening.service.js + server/routes/listening.js |
| 3 | seed 内联 18 条；听写条目拆段写入 script_paragraphs 喂 /dictation 查询（routes/listening.js:171-174）；package.json 加 `seed:listening` | server/scripts/seed-listening.js + server/package.json |
| 4 | 取消挂载注释 | server/server.js:104 |
| 5 | 单测（mock pool 模式：双类型提交/两族 completions upsert/统计聚合/打分口径）+ 冒烟 + npm test + lint + docs 移出 [B] Pending + 更新 PROGRESS.md | server/tests/listening.service.test.js；docs/api-reference.md；PROGRESS.md |

**验收标准**：migrate + seed:listening 成功；dialogues/scripts 列表+详情、/submit、/dictation、/stats、/history 全 200 且打分与 XP 口径唯一（重复提交结果稳定）；npm test 全绿、lint 0 error。

### Slice 3：writing 上线（6.5h）

依据：docs 既定顺序紧随 listening。route（262 行 7 端点）与 service（327 行）两代互不对不上；最致命断裂（评审核实成立）：routes/writing.js:106 读 `result.data` 而 submitEssay 返回顶层 essayId（writing.service.js:98-104）→ :109 undefined.essayId **每次提交必 500**。AIService.evaluateWriting 在 ai.service.js 中不存在（本轮 grep 零命中）。

| # | 步骤 | 产出物 / 命令 |
|---|---|---|
| 1 | 以 service 模型为准建表：writing_topics / essays / essay_evaluations（编号顺延）；writing_essays/writing_templates 弃用，/templates 端点砍掉（无任何内容来源） | server/migrations/0NN_writing_schema.sql；`npm run migrate` |
| 2 | 契约修复：:106 改读顶层 essayId（修必 500）；:103 错误体 message vs error 对齐；方法名 :30/:160/:178 改调 getTopics/getEssays/getStats；:111/:217 删除 AIService.evaluateWriting 调用、降级 utils/text-analysis.js 本地评分（路由已在用 :89/:214），AI 路径留 TODO；修服务吞错静默 200 | server/routes/writing.js |
| 3 | seed 内联 20 篇（实测 A1/A2/B1/B2 各 5，含 promptCn/sampleAnswer/scoringCriteria）；package.json 加 `seed:writing` | server/scripts/seed-writing.js + server/package.json |
| 4 | 取消挂载注释 | server/server.js:105 |
| 5 | 单测（提交断言顶层 essayId/本地评分/history）+ 冒烟（/submit→201 带 essayId；/templates 砍除后无 500）+ npm test + lint + docs + PROGRESS.md | server/tests/writing.service.test.js；docs/api-reference.md；PROGRESS.md |

**验收标准**：POST /submit 返回 201 且顶层 essayId 与本地评分落库；其余端点全 200；npm test 全绿、lint 0 error。

### Slice 4：speaking 上线（7h）

依据：docs 既定顺序最后一个技能模块；route+service+本地打分（utils/pronunciation.js）三件全有、无 AI 依赖。表模型裁决：**以 service 富模型为超集，路由 4 处断裂改路由适配**（reading/grammar/writing 同款先例）。难度口径矛盾（评审核实）：route :25 `parseInt(difficulty)` 数字 vs service 白名单 `easy/medium/hard` 枚举（speaking.service.js:165）——**以 service 枚举为唯一标准**。

| # | 步骤 | 产出物 / 命令 |
|---|---|---|
| 1 | 建表（编号顺延）：speaking_prompts（prompt_text/example_response/hints/duration_target_sec/topic_category/prompt_type/**difficulty ENUM('easy','medium','hard')** + 新增 **level VARCHAR(10) CEFR** 列）+ speaking_recordings + speaking_evaluations；不设数字难度列 | server/migrations/0NN_speaking_schema.sql；`npm run migrate` |
| 2 | 契约修复：:28 listPrompts→getPrompts，:25 的数字 difficulty 在 route 适配层做 1/2/3→easy/medium/hard 映射；level 过滤改查新增 level 列并扩展 getPrompts；:76-87 saveRecording 签名（data.text）与返回（顶层 recordingId）及 :84 错误体字段；:165 getHistory→getRecordings；:183 getUserStats→getStats | server/routes/speaking.js:25-28、76-87、165、183 + speaking.service.js |
| 3 | seed 最小 prompt 集（seed-grammar.js 99 行模式）；data/scenarios 双内容源裁决排除在外；package.json 加 `seed:speaking` | server/scripts/seed-speaking.js + server/package.json |
| 4 | 取消挂载注释 | server/server.js:106 |
| 5 | 单测 + 冒烟（/prompts 两种 difficulty 过滤、/evaluate 本地打分落库、/quick-score、/score-word、/history、/stats）+ npm test + lint + docs + PROGRESS.md；**pending_evaluation 无 AI 管线兜底**（本地打分 + 浏览器 ASR 是唯一通路）记为已知限制 | server/tests/speaking.service.test.js；docs/api-reference.md；PROGRESS.md |

**验收标准**：/prompts 数字与枚举 difficulty 过滤均可用；/evaluate 返回本地打分且录音落库；其余端点全 200；npm test 全绿、lint 0 error。

### Slice 5：notifications + 批量收尾（5h）

依据：下一批 achievements 的解锁通知（routes/achievements.js:169-174 以对象形态调 create，服务签名是五参 notification.service.js:17，本轮核实）与 messages 的发信提醒都被它卡住。主要工作：方法名对齐（notifications.js:34,89 调 list/markRead，服务叫 getNotifications/markAsRead）与 schema 形态裁决。本切片收尾同时兑现 开发计划.md P1 退出标准（1 条 E2E、API 文档覆盖核对）。

| # | 步骤 | 产出物 / 命令 |
|---|---|---|
| 1 | 建 notifications 表（编号顺延）：以服务写入形态为准（related_* + action_url，notification.service.js:25-29，INSERT :270、广播 :286）+ metadata JSON 列（notifications.js:45 读）+ **(user_id, is_read) 复合索引**（sendAnnouncement 每活跃用户一行）；reminders 表不建（:218 死代码标注待后续裁决） | server/migrations/0NN_notifications_schema.sql；`npm run migrate` |
| 2 | 对齐：list()/markRead() 薄别名或路由改调 getNotifications/markAsRead；create 五参签名写成 service 头注释约定（为 achievements/messages 立标准） | server/services/notification.service.js + server/routes/notifications.js:34、89 |
| 3 | seed 2-3 条欢迎/系统演示通知（上线初期无真实生产者）；package.json 加 `seed:notifications` | server/scripts/seed-notifications.js + server/package.json |
| 4 | 取消挂载注释 | server/server.js:110 |
| 5 | 单测（服务 mock pool + 路由 supertest：列表分页/未读数/单条已读/全部已读/删除）+ 冒烟（未读数→标记已读→归零链路自洽） | server/tests/notifications.service.test.js |
| 6 | **批量收尾**：①跑通 1 条 E2E——注册→登录→GET /api/reading/passages→POST submit→reading_completions 落库→GET /api/state 仪表盘字段可见；②docs/api-reference.md 全量核对；③更新 开发计划.md 阶段状态表 + PROGRESS.md 总交接 + 提交 | E2E curl 清单；docs/api-reference.md；开发计划.md；PROGRESS.md |

**验收标准**：notifications 5 端点全 200 且未读链路自洽；E2E 全链路跑通；npm test 全绿、lint 0 error、validate-content 通过；docs/api-reference.md、开发计划.md、PROGRESS.md 三处与实际状态一致。

---

## 风险

| 风险 | 预案 |
|---|---|
| reading 在途修复从未连库验证（本环境无 MySQL，015 应用状态未验证） | slice 1 第 1 步先连库查 schema_migrations 再跑 migrate；端到端冒烟放行前不提交 |
| listening 路由/服务双数据模型选边牵动 schema+seed+路由改写 | 已裁决以路由 B 代为准（与 data 内容 10+8 天然对齐）；建表后端到端暴露不匹配 |
| speaking 表模型裁决 + 4 处契约修复工作量易低估 | 已按裁决标准写死步骤；slice 内含联调修参缓冲，pending_evaluation 降级为已知限制 |
| 迁移编号因并行计划（PLAN_20260920）交错而冲突 | 全部写「执行日 schema_migrations 最大号顺延」，不硬编码；并行切片先行上线则本计划对应项销项 |
| 工作树在途文件多，git add -A 会夹带（含已加载进现网页面的 speaking-scenario.js +581 行） | 逐文件 add；slice 1 列出完整排除清单；speaking-scenario.js 单独验证提交 |
| search 改动波及已挂载的 grammar/reading 路由 | 本批只做 501 降级不重写；完整 search 上线独立批次带全量回归 |
| writing/speaking 的 AI 评估缺口（evaluateWriting 不存在 / pending_evaluation 无兜底） | P1 降级为本地 TextAnalysis / 本地打分，AI 路径留 TODO，已知限制写入 PROGRESS |

## 延后项（本次不做）

1. **search 完整上线**：4 个缺失方法（globalSearch/searchGrammar/searchReading/autocomplete，本轮 grep 实测）+ 2 处已核实签名错位（searchVocabulary service:71 vs routes:88；searchUsers service:248 vs routes:62）；原调研所称「第 3 处错位」与「_searchVocabulary:134 未定义变量」**未能复核（lint 无 error 输出），按未核实处理**。service 公共接口近乎重写且被 grammar/reading require，需独立批次带全量回归；即时破绽已由 slice 1 的 501 降级消除；PLAN_20260920 Block 2 亦已排期。
2. **achievements（下一批首位）**：服务端规则 switch 14 case（routes/achievements.js:114-156，实测 grep=14）+ seed-games 4 条 = **14+4**（非此前误写的 15+4）；前端本地 19 条与之 ID/规则完全不同，双体系合并需产品拍板；/check 引用 4 张待修表（user_grammar_progress、passage_reads→应按 reading_completions 重写、listening_completions、writing_essays）须等本批 listening/writing 上线后重写；通知链路依赖 slice 5 立约。
3. **messages**：无前端入口无生产者；三方模型分叉需先定规范；BLOCKED 拉黑无 block 表需降级决策；依赖 notifications。
4. **groups**：路由承诺不存在的功能面（announcements、join 审批，routes/groups.js:3,111,128）须先拍板砍或补；连带 /api/social 的 posts/likes/comments 缺表现网 500 已由 slice 1 记档，修复归社交批次。
5. **reports**：聚合源表 exercise_results/xp_transactions/user_stats/essays 全不存在，指标口径须重写；essays 依赖 writing 上线后数据积累；routes/reports.js:126 的 passage_reads 引用将来一并按 reading_completions 重写。
6. **upload**：头像产品决策未定（图片 vs emoji）+ route/service 双实现收敛未定 + 两个存量 bug（path traversal upload.js:27-28、静态根 server.js:120 为仓库根致 /uploads/* 404）建议先行独立安全修复；前端零入口。
7. **前端接线与在途材料**：js/modules/{listening,writing,speaking} 合计 19,061 行（实测 wc -l）大多未被加载，归 P2 绞杀迁移；**例外**：js/modules/speaking/speaking-scenario.js 已被 index.html:1290 加载（:1291 另有 js/speaking-scenario-ui.js），该在途 +581 行文件属现网加载面，应尽快单独验证并独立提交；data/scenarios 90 场景双源裁决归 P2。

## 变更记录

| 日期 | 版本 | 变更 |
|---|---|---|
| 2026-09-19 | v1 | 初版：reading→listening→writing→speaking→notifications 五切片，约 21.5h |
| 2026-09-20 | v2 | 吸收独立评审：修正 500 级缺陷表述（3 个硬 500 / 1 个 200 空响应体 / 1 个 400 空错误体）、前端行数（19,061）与 speaking-scenario.js 已加载事实、成就数目 14+4、行号偏差；slice 1 增补 /search 破绽处置（reading+grammar 降级 501）与 8 端点全冒烟；passage_reads 改向（/stats、/history 读 reading_completions，已由在途工作落地）；补 writing.js:106 必 500 断裂与 message/error 错误体错位；工作量上调至 32.5h；迁移号改顺延；在途文件清单补全并禁 git add -A；speaking 难度枚举裁决具体化；每切片增 PROGRESS.md 更新步、slice 5 增 E2E 与文档核对（对齐 开发计划.md P1 退出标准）；search「第 3 处错位/未定义变量」按未核实收敛；同步工作树并行计划 PLAN_20260920 的对齐关系 |
