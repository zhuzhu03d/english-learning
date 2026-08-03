# 性能与质量优化计划（基于双审计报告）

- **日期**: 2026-08-03
- **预计开始时间**: 23:50
- **预计工时**: ~8 小时（弹性块，7 执行 + 1 缓冲）
- **计划文档**: 本文件
- **进度文件**: `./PROGRESS.md`
- **上游报告**:
  - `docs/audits/AUDIT_20260803_performance.md`（18 项：6🔴/5🟠/7🟡）
  - `docs/audits/AUDIT_20260803_quality.md`（20 项：6🔴/7🟠/7🟡）
- **深度**: 实用修复（发现问题就修，不做架构级重写）

## 工时校准记录

- 两份报告共 38 项问题，去重 + 按"实用修复"深度筛选后，选 15 项高价值项
- 估算 ~8h，正好饱满，按 7 执行块 + 1 缓冲块规划
- 未选入的（Q5 stats.service 拆分、Q6 补全路由测试、P4 FULLTEXT 索引、P6 补 25 表 migration）属架构级/需 DBA，留后续周期

## 一、总目标

修复性能审计的 6 个🔴（热路径阻塞 + N+1）和质量审计的 4 个🔴（重复代码 + 双实现 + 事务 bug），使后端在用户量增长下不退化，且核心重复逻辑收敛为单一实现。

### 成功标准

- [ ] P1: requestLogger 改流式写入，无 appendFileSync 在请求路径
- [ ] P2: leaderboard 用 leaderboard_snapshots 快照表（或至少 getUserRank 不再全表加载）
- [ ] P3: 5 处 N+1 INSERT 批量化（notebook/vocabulary/grammar/games/notification）
- [ ] Q1: SM-2 统一到 utils/srs.js（删 srs.service 的第二套）
- [ ] Q2: 抽 XpService.award，替换 9 文件 15+ 处 XP SQL
- [ ] Q3+Q4: 抽 withTransaction helper + pagination 工具
- [ ] Q3 真 bug: 修 grammar.service/srs.service 的 commit-without-begin
- [ ] npm test 全绿；npm run lint 0 error；端到端冒烟通过

## 二、时间块（8 块）

| 序号 | 时间预算 | 任务 | 产出物 | 退出条件 | 依赖 |
|---|---|---|---|---|---|
| 1 | 60m | **性能 P1**: requestLogger 改 createWriteStream 流式写入（消除每请求同步 I/O） | requestLogger.js | 无 appendFileSync 在请求路径；日志仍正常写入 | - |
| 2 | 60m | **性能 P2**: leaderboard 启用快照表——写一个预聚合脚本 + 改路由读快照；getUserRank 改 SQL 算排名（不全表加载） | leaderboard.service.js + scripts/refresh-leaderboard.js | 排行榜端点不再全表 GROUP BY | Block 1 |
| 3 | 60m | **性能 P3a-c**: 批量化 3 处 N+1（notebook ON DUPLICATE KEY、vocabulary 导入 IN 批量、grammar submit IN 批量） | notebook.js + vocabulary.service.js + grammar.js | 3 处循环内无单条查询 | Block 2 |
| 4 | **60m** | **🛡 缓冲块**（吸收 Block 1-3 溢出；若无溢出则做 P3d-e games/notification 批量化） | - | <视情况> | Block 1-3 |
| 5 | 60m | **质量 Q2+Q4**: 抽 utils/pagination.js + services/xp.service.js，替换全仓 XP SQL 和 pagination 样板 | xp.service.js + pagination.js + 9 文件替换 | grep 不到重复 XP SQL；pagination 样板消除 | Block 3 |
| 6 | 60m | **质量 Q1+Q3**: 统一 SM-2（删 srs.service 第二套，改调 utils/srs.js）+ 抽 withTransaction helper + 修 commit-without-begin 真 bug | srs.service.js + utils/with-transaction.js + grammar.service.js | 单一 SM-2 实现；无 commit-without-begin | Block 5 |
| 7 | 60m | **性能 P3d-e + 收尾**: games/notification 批量化（若缓冲块未做）+ 修复几个静默吞咽（data.js base64、games 成就 catch） | games.js + notification.service.js + data.js | N+1 批量化完成；关键吞咽有日志 | Block 6 |
| 8 | 60m | **验收 + 提交**: npm test 全绿 + lint 0 error + 端到端冒烟（登录/排行榜/词汇导入/答题）+ 语义化 commit | git log 干净 | 成功标准全勾 | Block 7 |

## 三、风险表

| # | 风险 | 触发信号 | 预案 |
|---|---|---|---|
| 1 | Q1 统一 SM-2 后，旧 srs_schedule 表数据与 user_vocabulary_list 冲突 | Block 6 后 SRS 复习间隔异常 | 保留两表数据，只统一算法入口；写迁移把 srs_schedule 状态同步到 user_vocabulary_list |
| 2 | P2 快照表预聚合脚本和现有 xp_transactions 结构不匹配 | Block 2 脚本报错 | 先 EXPLAIN 确认 xp_transactions 结构；快照失败则回退到原查询（但加分页缓存） |
| 3 | Q2 XpService 替换时漏改某处导致 XP 不累加 | Block 5 后某功能 XP 异常 | 替换后 grep 确认无残留旧 SQL；端到端测答题/复习的 XP |
| 4 | P1 requestLogger 改流式后日志格式/文件变化 | Block 1 后日志丢失 | 保持日志行格式不变；同一 LOG_FILE 路径；流式写入失败时 console.error |

## 四、硬约束

- 不拆分 stats.service.js（属架构级，留后续）
- 不补 25 个无 migration 的表的 schema（需 DBA 核实线上，留后续）
- 不引入 FULLTEXT 索引（需 DBA 操作线上，留后续）
- 保持现有 API 响应格式不变（只改内部实现）
