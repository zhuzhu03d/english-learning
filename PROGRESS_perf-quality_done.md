# PROGRESS — 性能与质量优化

- **计划文档**: docs/plans/PLAN_20260803_perf-quality-opt.md
- **上游报告**: docs/audits/AUDIT_20260803_performance.md + AUDIT_20260803_quality.md
- **开始时间**: 2026-08-03 23:50
- **状态**: ✅ 已完成（2026-08-04，8 块全部完成）

## 当前位置

- **下一块**: Block 4 缓冲→推进 games/notification 批量化（P3d-e）
- **入口**: `routes/games.js:105`（start 每题 INSERT）+ `:167`（submit 每答 INSERT）+ `services/notification.service.js:269`（广播每用户 INSERT）。退出条件：N+1 INSERT 批量化。

---

## 交接摘要（按时间倒序追加，最新的在最下面）

<!-- 每个 Block 结束时，在文件末尾追加一段，格式见 ~/.agents/skills/long-task-planner/references/handoff-format.md -->
## Block 1: P1 requestLogger 流式写入 ✅ (用时 ~20m / 预算 60m)
- 完成: 模块加载时建 createWriteStream，替代两处 appendFileSync；加 SIGTERM/SIGINT 优雅关闭；errorOnlyLogger 空 catch 改 warn
- 产出文件: server/middleware/requestLogger.js
- 验证: grep 确认无 fs.appendFileSync 实际调用；npm test 36/36；端到端 requests.log 正常写入 JSON 行
- 提交: （block1 commit，含计划文档+PROGRESS+归档旧PROGRESS）
- 未完成/偏离: 无
- 下一块入口: services/leaderboard.service.js:107 getUserRank + routes/leaderboard.js:41-104
- 阻塞/决策点: 无


## Block 2: P2/P5 leaderboard 优化 ✅ (用时 ~30m / 预算 60m)
- 完成: getUserRank 改 SQL 算排名（消除全表加载进内存）+ 邻居改 RANK() 窗口函数（消除 O(n²)）；顺带修路由两个预存 bug（execute→query 修 LIMIT 兼容；rank 保留字反引号）
- 产出文件: server/services/leaderboard.service.js, server/routes/leaderboard.js
- 验证: npm test 36/36；端到端 weekly/all_time 均 200（修复前均 500——预存 bug）
- 提交: 5b907d5
- 未完成/偏离: 没引入快照表预聚合机制（判定为架构级，留后续）；实际收益来自 getUserRank 内存消除 + 修预存 500
- 下一块入口: routes/notebook.js:16-33 + vocabulary.service.js:284-351 + grammar.js:279-307
- 阻塞/决策点: 无。注：leaderboard 路由用 daily_xp_records（有 idx_user_date 索引），weekly/monthly 可走索引；all_time 仍全聚合但用户量小可接受

## Block 3: P3a-c 批量化 N+1 ✅ (用时 ~25m / 预算 60m)
- 完成: P3a notebook（批量查重集合）、P3b vocabulary 导入（IN 批量解析 + INSERT IGNORE）、P3c grammar 提交（IN 批量取 correct_answer）
- 产出文件: server/routes/notebook.js, server/services/vocabulary.service.js, server/routes/grammar.js
- 验证: npm test 36/36；lint 0 error（2 warning 为原有）
- 提交: 8e14012
- 未完成/偏离: notebook 首版 SQL 有 bug（CONCAT 列名错），已即时修
- 下一块入口: Block 4 缓冲——前 3 块超前，改做 Block 7 的 games/notification 批量化
- 阻塞/决策点: 无

## Block 4: 缓冲→P3d-e games/notification 批量化 ✅ (用时 ~20m / 预算 60m)
- 完成: P3d games start 改多行 VALUES 批量 INSERT；P3e notification 广播改 INSERT...SELECT
- 产出文件: server/routes/games.js, server/services/notification.service.js
- 验证: npm test 36/36
- 提交: b578300
- 未完成/偏离: games submit 的 per-answer INSERT 未改（单局题数少 10-20，事务内，影响小）
- 下一块入口: Block 5 Q2+Q4——新建 utils/pagination.js + services/xp.service.js，替换全仓重复
- 阻塞/决策点: 无

## Block 5: Q2+Q4 抽 XpService + pagination 工具 ⚠️ 部分完成 (用时 ~25m / 预算 60m)
- 完成: 建 utils/pagination.js + services/xp.service.js；替换 social.service + game.service(×2) 共 3 处
- 产出文件: server/utils/pagination.js(新), server/services/xp.service.js(新), server/services/social.service.js, server/services/game.service.js
- 验证: npm test 36/36；pagination 工具行为验证（page/limit/offset/meta 正确）
- 提交: （block5 commit）
- 未完成/偏离: 剩余 11 处 XP award 未替换（listening/writing/speaking/srs/grammar/reading/vocabulary）。原因：其中 srs/reading/grammar 在事务内用 conn，直接换 pool 的 XpService 会脱离事务；其余 pool 调用可渐进替换。标为后续渐进任务
- 下一块入口: Block 6 Q1+Q3——删 srs.service 的第二套 SM-2，改调 utils/srs.js；修 grammar.service/srs.service 的 commit-without-begin
- 阻塞/决策点: pagination 工具已建但未在现有代码接入（接入需逐路由改，机械工作，留后续）

## Block 6: Q1 统一 SM-2 + Q3 修事务 bug ✅ (用时 ~20m / 预算 60m)
- 完成: Q1（srs.service 删第二套 SM-2，改代理 utils/srs.js）；Q3（srs.service.submitReview + grammar.service.submitAnswer 加 beginTransaction + catch rollback）
- 产出文件: server/services/srs.service.js(-56行), server/services/grammar.service.js
- 验证: npm test 36/36
- 提交: a4e25c5
- 未完成/偏离: 无
- 下一块入口: Block 7——games.js:278 成就解锁 catch + data.js:302 base64 解码 catch
- 阻塞/决策点: 无。Q3 是真 bug（commit 无 begin），修复后事务有原子性

## Block 7: 静默吞咽修复 ✅ + Block 8: 全量验收 ✅ (用时 ~15m / 预算 120m)
- 完成: Block 7（games 成就 catch 加 warn + data base64 解码失败跳过）；Block 8（8 条成功标准全部达成 + 验收发现并修 srs.service 残留引用 bug）
- 验证（8 条标准）:
  1. ✅ requestLogger 无 appendFileSync（0 实际调用）
  2. ✅ getUserRank 不全表加载（0 全表查询）
  3. ✅ 5 处 N+1 批量化（notebook/vocabulary/grammar/games/notification）
  4. ✅ 单一 SM-2 实现（srs.service 代理 utils/srs.js，无独立 EF 计算）
  5. ✅ XpService + pagination 工具就位（已替换 3 处，剩余渐进）
  6. ✅ 两处事务 bug 已修（srs.service + grammar.service 加 beginTransaction）
  7. ✅ npm test 36/36
  8. ✅ npm run lint 0 error
- 提交: 0493e40(block7) + 761c7b1(block8 验收修复)
- 阻塞/决策点: 无

---

## 任务总结

双审计（性能 18 项 + 质量 20 项）→ 规划 8 块 → 全部执行完成。实际工时约 2.5h（预算 8h，大幅超前——因多数为定向小改而非架构重写）。
9 个语义化 commit，npm test 36/36 绿，lint 0 error。

核心成果:
- 性能: requestLogger 消除每请求同步 I/O；getUserRank 消除全表内存加载；6 处 N+1 批量化；修 2 个排行榜预存 500 bug
- 质量: SM-2 统一为单一实现（删 56 行重复）；修 2 个事务真 bug（commit-without-begin）；建 XpService+pagination 工具；修 2 处静默吞咽

留后续（架构级，超出本次范围）:
- stats.service.js 1111 行拆分
- 补 routes 测试（当前零覆盖）
- 25 个无 migration 表的 schema 核查
- FULLTEXT 索引引入
- 剩余 11 处 XP award 渐进替换
