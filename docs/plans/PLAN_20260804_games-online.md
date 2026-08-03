# P1 切片：games 模块上线

- **日期**: 2026-08-04
- **预计工时**: ~4h（弹性块）
- **计划文档**: 本文件
- **进度文件**: `./PROGRESS.md`
- **上游**: 开发计划.md P1（内容与后端闭环）

## 背景与现状

games 模块存在**两套实现**（项目"三代际"问题的体现）：
- **路由 B 代**（`routes/games.js`）：用 `game_sessions/game_session_questions/game_session_answers/game_types/game_history`，结构完整，当前被注释未挂载
- **service 旧代**（`services/game.service.js`）：用 `games/games_played`，简化版，被路由的部分功能调用

目标：让 games 路由（B 代）上线可用——参照 vocabulary 的成功模式（补 migration → 挂载 → seed → 验证）。

## 需新建的表（013_games_schema.sql）

路由 B 代引用的表，全部无 migration：

| 表 | 用途 | 关键字段（从路由 SQL 反推）|
|---|---|---|
| `game_types` | 游戏类型字典 | id, name, code, description |
| `game_sessions` | 一局游戏会话 | id, user_id, game_type_id, difficulty, question_count, mode, status, score, started_at, completed_at, time_spent |
| `game_session_questions` | 每局的问题 | id, session_id, question_order, question_data(json), correct_answer, points |
| `game_session_answers` | 每局玩家答案 | id, session_id, question_id, user_answer, is_correct, answered_at |
| `game_history` | 历史记录 | id, user_id, game_type, score, played_at |
| `achievements` | 成就字典 | id, code, name, description |
| `user_achievements` | 用户成就 | id, user_id, achievement_id, unlocked_at |

## 时间块（4 块）

| 序号 | 时间预算 | 任务 | 退出条件 | 依赖 |
|---|---|---|---|---|
| 1 | 60m | 建 `013_games_schema.sql`（7 张表 + 索引 + FK），跑 migrate | migration 应用成功，表存在 | - |
| 2 | 60m | seed 游戏类型 + 成就字典；解决路由/service 两套实现的冲突（确认以路由 B 代为准，service 旧代标注废弃或对齐） | seed 成功；路由引用的表都有数据 | Block 1 |
| 3 | 60m | 挂载 `/api/games` 路由（解除 server.js 注释）；端到端验证：开始游戏/提交/排行榜 | games 端点 200 非 500 | Block 2 |
| 4 | 30m | 验收 + 提交 | 成功标准全勾 | Block 3 |

## 成功标准

- [ ] `013_games_schema.sql` 7 张表创建成功
- [ ] `/api/games` 路由挂载，开始游戏 → 200（返回 sessionId + questions）
- [ ] 提交游戏 → 200（评分 + XP）
- [ ] 游戏历史/排行榜端点 → 200
- [ ] npm test 51/51 不回归

## 风险

| 风险 | 预案 |
|---|---|
| 路由 B 代字段与实际 SQL 不完全匹配 | 以路由代码的 SQL 为准反推建表；建表后跑端到端暴露不匹配 |
| service 旧代（game.service）仍被路由调用导致表名混乱 | Block 2 梳理调用关系；必要时路由内调用改走一致的表 |
| achievements 表可能已有部分定义（migration 提到） | 建表用 IF NOT EXISTS 避免冲突 |
