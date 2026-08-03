# 性能审计报告 — 英语学习平台后端（server/）

- **日期**: 2026-08-03
- **范围**: `server/{services,routes,middleware,utils}` 全量 + `migrations/` 索引分析
- **数据来源**: 静态代码审查（未跑 profiler；建议后续补充运行时数据）
- **审计依据**: [TestVox 性能审计方法论](https://testvox.com/application-performance-audit-guide-for-ctos-and-founders/) + [Gatling 瓶颈识别](https://gatling.io/blog/performance-bottlenecks-common-causes-and-how-to-avoid-them)

## 摘要

- 共发现 **18 个性能问题**：🔴 6 / 🟠 5 / 🟡 7
- **最高收益修复**：① requestLogger 改流式写入（消除每请求同步 I/O）；② 启用已有的 leaderboard_snapshots 表（消除两个热端点的全表聚合）；③ 批量化 6 处 N+1 INSERT 循环
- **整体判断**：SQL 注入/IDOR 防护到位（前序安全审计已确认），但存在多处 N+1 查询、同步 I/O 阻塞事件循环、以及全表聚合跑在热路径上——用户量增长后会显著恶化

## 🔴 严重（6 个）

### P1. requestLogger 每个请求同步写文件（阻塞事件循环）
- **位置**: `middleware/requestLogger.js:98,137`
- **问题**: `fs.appendFileSync` 在 `res.end` 钩子里，全局挂载 → **每个 HTTP 响应都阻塞事件循环做磁盘写**。高并发下所有请求被串行化到这个 fd 上。
- **影响**: 单点最大性能瓶颈。每个请求多花数毫秒（打开/seek/写/fsync/关闭）
- **修复**: 改为模块加载时建一个 `fs.createWriteStream(LOG_FILE, {flags:'a'})`，每请求 `.write(logLine)`（异步缓冲）；或用 pino/winston

### P2. 排行榜热端点全表聚合（每次请求重算）
- **位置**: `routes/leaderboard.js:41-67`（列表）+ `:82-104`（我的排名）；`services/leaderboard.service.js:42-62,107`
- **问题**: 每次 `/api/leaderboard` 都 `JOIN daily_xp_records GROUP BY u.id ORDER BY SUM(...)` 全量重算。"我的排名"还嵌套 COUNT 子查询再聚合一次全用户。`daily_xp_records` 随用户×天数无界增长。
- **影响**: 用户量增长后这个端点会指数级变慢
- **修复**: **migration 009 已建了 `leaderboard_snapshots` 表**（含 `idx_period_xp` 索引）——用定时任务预聚合，读走快照表。这是最高杠杆修复（表都建好了没用）

### P3. 6 处 N+1 INSERT/SELECT 循环
| # | 位置 | 模式 | 修复 |
|---|---|---|---|
| P3a | `routes/notebook.js:16-33` | 每条错词 1 SELECT + 1 INSERT（2N 查询） | `INSERT ... ON DUPLICATE KEY UPDATE` + 复合唯一键 |
| P3b | `services/vocabulary.service.js:284-351` | 每个导入词 3-4 查询 | `WHERE word IN (...)` 批量解析 + 批量 INSERT |
| P3c | `routes/grammar.js:279-307` | 每题 1 SELECT + 1 INSERT（2N） | `WHERE id IN (...)` + 多行 INSERT |
| P3d | `routes/games.js:105,167` | 每题/每答 1 INSERT（N） | 多行 INSERT VALUES |
| P3e | `services/notification.service.js:269` | 广播每用户 1 INSERT（N，10k 用户=10k 查询） | 单条 `INSERT ... SELECT FROM users` |
| P3f | `routes/achievements.js:117-153` | 每个成就 1 COUNT（12 查询/请求） | 去重相同表 COUNT + Promise.all |

### P4. `LIKE '%term%'` 全表扫描（多个搜索端点）
- **位置**: `services/search.service.js` 多处（searchVocabulary/_searchGrammarTopics/_searchReadingPassages 等）
- **问题**: 前导通配符 LIKE 无法走索引 → 全表扫 `vocabulary`、`reading_passages.content`(TEXT) 等，每输入一次触发一次
- **修复**: 加 MySQL FULLTEXT 索引，改 `MATCH ... AGAINST`

### P5. getUserRank 把全平台用户加载进内存
- **位置**: `services/leaderboard.service.js:107`
- **问题**: `SELECT user_id, SUM(amount)... GROUP BY user_id` 无 LIMIT → 返回所有用户，JS 线性扫描找排名。10k 用户=10k 行入内存
- **修复**: SQL 直接算排名：`SELECT COUNT(*)+1 FROM (... HAVING SUM > ?) t`（leaderboard.js 路由已用此法，复制过来）

### P6. ~25 个被代码引用的表无 migration 文件（索引状态不可验证）
- **问题**: `posts/likes/comments/messages/game_history/user_answers/xp_transactions` 等大量表在代码里被查询，但 migrations/ 里没有它们的建表语句 → 索引是否存在无法确认。如果 `likes(post_id)`、`xp_transactions(user_id,created_at)` 等无索引，上述多个查询都是全表扫
- **修复**: 对照线上 DB 核查这些表的索引；至少补 `likes(post_id)`、`comments(post_id)`、`xp_transactions(user_id,created_at)`、`messages(sender_id,receiver_id,created_at)`

## 🟠 重要（5 个）

### P7. upload 写文件用 writeFileSync（最多 20MB 阻塞）
- **位置**: `services/upload.service.js:111,152,194`
- **修复**: `fs.promises.writeFile` 或流式 pipeline

### P8. cache.service 每条目一个 setTimeout（最多 5000 个定时器）
- **位置**: `services/cache.service.js:9,44`
- **修复**: 换 LRU 库；删逐条 setTimeout，靠 get() 懒过期 + 定时清扫

### P9. state 装配加载 2000 条 question_records（含 TEXT 字段）
- **位置**: `services/state.service.js:31`
- **修复**: LIMIT 降到 ~200 最近；全量走分页端点

### P10. 多处串行可并行（admin stats 5查询 / grammar stats 7查询 / data 导出 9查询）
- **位置**: `routes/admin.js:173-183`、`routes/grammar.js:408-464`、`routes/data.js:8-22`
- **修复**: 互相独立的读用 `Promise.all`（注：state.service.js 已正确并行，无需改）

### P11. correlated subquery 算 like_count/comment_count（feed 每行 3 子查询）
- **位置**: `services/social.service.js:130-139`
- **修复**: 在 posts 表维护反范式化计数字段，或单次 JOIN 聚合

## 🟡 一般（7 个，简列）

| # | 位置 | 问题 | 修复 |
|---|---|---|---|
| P12 | `routes/data.js:16`,`state.service.js:31` | `SELECT *` 含 TEXT 字段拉 2000 行 | 显式列名 |
| P13 | `services/user.service.js:634` | `correct=1` 过滤非索引前缀 | 加 `(user_id,correct)` 索引 |
| P14 | `services/leaderboard.service.js:140` | O(n²) 排名查找（内层 indexOf） | 用 Map |
| P15 | `services/stats.service.js:652` | indexOf 在增长数组上（O(n²)） | 用 Set |
| P16 | `routes/achievements.js:137,184` | streak 按天 UNION 循环×2 | 单查询 + memoize |
| P17 | `utils/scheduler.js:178-190` | 清理临时文件用同步 fs | fs.promises + Promise.all |
| P18 | `utils/scheduler.js:247` | 启动 setTimeout 无 handle，无法 clearTimeout | 存 handle + stop 清理 |

## 验证方法

每项优化后建议验证：慢查询日志、`EXPLAIN` 确认走索引、P95 延迟对比。

> 如需系统性优化，可用 `long-task-planner` 规划（建议优先 P1+P2+P3，这三个收益最高）。
