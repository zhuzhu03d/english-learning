# 代码质量审计报告 — 英语学习平台后端（server/）

- **日期**: 2026-08-03
- **范围**: `server/{services,routes,middleware,utils}` 全量（51 源文件 + 4 测试文件）
- **深度**: 深度审查
- **自动工具**: ESLint（0 error / 46 warning，均为风格类）
- **审计依据**: [SonarQube/Codacy 方法论](https://blog.codacy.com/static-code-analysis-tools) + 人工审查清单

## 摘要

- 共发现 **20 个质量问题**：🔴 6 / 🟠 7 / 🟡 7
- **最严重**：两套 SM-2 算法实现并存且行为不一致（潜在 bug）、XP award SQL 重复 9 个文件、stats.service.js 1111 行上帝对象
- **整体判断**：功能完整度高，但存在严重的**重复代码**（XP/pagination/事务样板）和**双实现并存**（grammar/SRS 各有两套），任何改动都要改多处且极易遗漏。错误处理有多个静默吞咽，测试只覆盖 service 层（routes 零覆盖）

## 🔴 严重（6 个）

### Q1. 两套 SM-2 算法实现并存且行为不一致
- **位置**: `utils/srs.js`（237 行，有文档，EF 钳制 [1.3, 3.0]）vs `services/srs.service.js:19 calculateNextReview`（另一套，EF 只设下限 1.3 无上限）
- **问题**: 两套算法差异——utils 版 EF 有上限 3.0，service 版无上限（EF 可无限增长→间隔失控）。且写不同表（service 写 `srs_schedule`，vocabulary 路由写 `user_vocabulary_list`）→ 同一用户 SRS 状态两处可能不一致
- **影响**: 算法分歧 + 双数据源 = bug 温床
- **修复**: 删 `srs.service.js#calculateNextReview`，统一调用 `utils/srs.js`；选定单一持久化表

### Q2. XP award SQL 重复 9 个文件 15+ 处
- **位置**: `game.service.js`、`srs.service.js`、`grammar.service.js`(×2)、`social.service.js`、`speaking.service.js`(×2)、`reading.service.js`、`listening.service.js`(×2)、`writing.service.js`(×2)、`routes/grammar.js`、`routes/vocabulary.js`
- **SQL**: `UPDATE user_profiles SET xp = COALESCE(xp,0)+?, daily_xp_earned=COALESCE(daily_xp_earned,0)+? WHERE user_id=?`
- **问题**: 任何 XP 逻辑改动（加事务、加 xp_transactions 记录、加上限）都要改 15+ 处，必遗漏
- **修复**: 新建 `XpService.award(userId, amount, reason)`，事务感知 + 记日志，全仓替换

### Q3. 事务样板 + 潜在事务 bug
- **位置**: 18 处 `getConnection + try + commit + catch rollback + finally release` 样板
- **🔴 真 bug**: `grammar.service.js:submitAnswer` 和 `srs.service.js:submitReview` 调 `conn.commit()` 但**从未 `beginTransaction()`** 也无 rollback——提交了个空气事务
- **修复**: 抽 `withTransaction(async conn => {...})` helper 统一 begin/commit/rollback/release；顺带修两个真 bug

### Q4. pagination 样板重复 25+ 处
- **位置**: 跨 12 个 service/route 文件，`page/limit/offset` 计算 + `pagination meta` 返回结构各写一遍，默认 limit/max 还不一致（10/15/20/30/50）
- **修复**: `utils/pagination.js` 导出 `parsePagination` + `buildPaginationMeta`

### Q5. stats.service.js 上帝对象（1111 行）
- **位置**: `services/stats.service.js`
- **问题**: 单个对象字面量混了：仪表盘聚合、趋势查询、streak 计算、热力图、XP 历史、报告生成、等级计算、推荐逻辑。`generateReport`(149行)、`getStreakInfo`(113行)、`getDashboardStats`(114行) 都是超长方法
- **影响**: 任何 schema 改动波及 10+ 无关方法；不可测
- **修复**: 拆为 Dashboard/Trend/Streak/Report/Level 多个 service

### Q6. routes 完全无测试（27 个路由文件零覆盖）
- **位置**: tests/ 只有 4 文件，全测 utils/services
- **最高风险未测路由**: auth(登录锁定)、data(导入/重置/迁移不可逆)、admin(提权面)、upload(文件清理)、state(主写路径)
- **修复**: 优先补 auth + data 路由测试

## 🟠 重要（7 个）

### Q7. 两套 grammar 实现并存（路由 vs service 用不同表）
- **位置**: `routes/grammar.js` 用 `quiz_sessions/user_answers/user_grammar_stats`；`services/grammar.service.js` 用 `grammar_results/grammar_stats/grammar_progress`
- **问题**: 同一功能两套 schema，数据分散
- **修复**: 合并到单一 grammar 栈

### Q8. 路由里混业务逻辑 + SQL（grammar.js 628 行）
- **位置**: `routes/grammar.js:245` quiz submit（120 行含事务+循环SQL+评分+XP）、`:405` stats（80 行 6 查询）
- **修复**: 移入 GrammarService

### Q9. 错误静默吞咽（多处）
| 位置 | 吞咽内容 | 危险 |
|---|---|---|
| `routes/data.js:302` | base64 解码 API key 失败 → 用错误数据继续加密存储 | 🔴 凭证损坏 |
| `routes/games.js:278` | 整个成就解锁块 catch 注释"non-critical" | 成就永不解锁且无日志 |
| `routes/achievements.js:199` | calculateStreak DB 错返回 0 | 用户被误判断签 |
| `services/grammar.service.js:196` | JSON.parse(options) 失败 | 答案被静默判错 |

### Q10. 🔴 A2 连带 bug：generateToken 的 session INSERT 是 fire-and-forget
- **位置**: `middleware/authMiddleware.js:77`（`.catch(err => console.warn)` 不 await）
- **问题**: **这是 Block 3 H3 修复引入的连带风险**——H3 让 authenticateToken 校验 session 行存在，但 generateToken 登录时 INSERT session 是 fire-and-forget。若 INSERT 失败，用户登录成功但下个请求 401"会话已失效"
- **修复**: generateToken 改为 await session INSERT（make it async）——**本审计的紧急修复项**

### Q11. ai.service 错误契约不一致
- **位置**: `services/ai.service.js`（8 方法都 return `{success:false}`）vs 其他 service（throw 让路由 catch）
- **问题**: 调用方要记得对 AIService 检查 .success，对其他用 try/catch——心智负担
- **修复**: 统一为 throw 模式

### Q12. user.service.js 职责混杂（669 行）
- 混了 profile/settings/avatar/search/admin列表/密码/账号停用/stats摘要
- **修复**: 拆 SettingsService、AvatarService，admin 列表移走

### Q13. `_scramble` 递归无终止保护
- **位置**: `services/game.service.js:435`
- **问题**: `result === word ? this._scramble(word) : result`——对 'aa' 这类无法打乱的词会无限递归栈溢出
- **修复**: 加递归次数上限；或对短词直接返回

## 🟡 一般（7 个，简列）

| # | 位置 | 问题 |
|---|---|---|
| Q14 | stats.service.js 多处 | 超长 SQL 字符串（手写 UNION 0..29 数字表），不可读不可测 |
| Q15 | 多处 | "today/week/month→日期过滤" switch 重复 3+ 处，应提 buildDateFilter |
| Q16 | grammar.service.js:369 | _compareGrammarAnswer 的 fill_blank 用 indexOf→"a" 匹配任何含 a 的答案 |
| Q17 | 答案评分循环重复（grammar/reading/game 各一套 N+1 评分） | 提 gradeAnswers helper |
| Q18 | getRecommendation 模式重复（grammar/reading/路由 三套弱项推荐） | 提 recommendByWeakness |
| Q19 | Fisher-Yates shuffle 重复 2 处（一处递归有 bug） | 提 utils/shuffle.js |
| Q20 | 搜索校验样板重复（grammar/vocabulary 路由） | 提 validateSearchQuery |

## 未覆盖项

- 未测前端代码质量（app.js 11.7K 行 + 模块化层）
- 未跑复杂度工具（如 eslint-plugin-complexity）量化精确圈复杂度
- 未评估现有 4 个测试文件的错误路径覆盖（目前只测 happy path + 边界，未测 service 的 catch 块）

## 建议的改进优先级

1. **Q10（紧急）**: 修 generateToken session INSERT——这是 Block 3 引入的连带 bug
2. **Q1+Q3**: 统一 SM-2 实现 + 修事务 bug（含真 bug）
3. **Q2+Q4**: 抽 XpService + pagination 工具（消除最多重复）
4. **Q6**: 补 auth/data 路由测试
5. Q5/Q8/Q12: 大文件拆分（渐进，结合日常重构）

> 如需系统性重构，可用 `long-task-planner` 规划。Q10 应立即修，不等规划。
