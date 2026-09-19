# P1 收口：后端模块上线收尾 + 质量门禁修复

- **日期**: 2026-09-20
- **预计工时**: ~7h（7 块弹性）
- **计划文档**: 本文件
- **进度文件**: `./PROGRESS.md`
- **上游**: 开发计划.md P1（内容与后端闭环）
- **审计输入**: 2026-09-20 四路子代理审计（reading 半成品 / 后端就绪度 / 前端 / 测试质量）

## 背景

P1 已上线 vocabulary/games/grammar（51/51 测试绿）。工作区有 reading 半成品（未提交）。
审计发现：reading 有 6 个阻断性 bug；lint 1 error 使 CI 必红；2 个已挂载路由存量 bug；
死代码存量；search/notifications/achievements 是剩余模块中性价比最高的三个。

## 总目标（成功标准）

1. reading 模块 8 端点全部 200/201，随 slice 提交
2. search/notifications/achievements 三模块上线，端点非 500
3. `npm run lint` 0 error（CI 恢复绿灯），`npm test` 全绿不回归
4. 已挂载路由存量 bug 修复（games leaderboard、grammar/reading 搜索 500）
5. 零引用死代码删除（user/stats/cache service + scheduler + game.service 旧代函数）
6. 每块独立 git commit，PROGRESS.md 交接完整

## 时间块

| 序号 | 时间预算 | 任务 | 退出条件 | 依赖 |
|---|---|---|---|---|
| 1 | 75m | reading 收尾：修 6 个 bug（参数序/占位符/缺表/缺方法）→ migrate+seed → 8 端点 curl 验证 → 补 service 单测 | 8 端点全通 + npm test 绿 + 提交 | - |
| 2 | 45m | search 上线：service 补 4 个适配函数 + 修 2 处参数序 → 挂载 → 验证（含 grammar/reading 搜索存量 500 修复） | /api/search 端点 200，grammar/reading 搜索不再 500 | 1 |
| 3 | 60m | notifications 上线：016 migration（notifications 表）+ service 函数名适配 + 挂载 → 验证 | 端点 200 非 500 | 2 |
| 4 | 90m | achievements 上线：路由 SQL 列名/表名对齐（去 name_cn 等 6 缺列、grammar_progress、reading_completions）+ NotificationService 依赖修复 → 挂载 → 验证 | 端点 200 非 500 | 3 |
| 5 | 45m | 质量收口：删死代码 4 文件 + game.service 旧代函数（含重复 getHistory）→ 修 games.js:325 leaderboard → lint 0 error | lint 0 error + npm test 绿 | 4 |
| 6 | 60m | 缓冲：吸收溢出；若富余则补 achievements/notifications 单测 | - | 5 |
| 7 | 45m | 总验收：全量 lint+test+全端点冒烟 → 更新开发计划.md 阶段表 + PROGRESS.md → 提交 | 成功标准全勾 | 6 |

## 风险表

| 风险 | 预案 |
|---|---|
| 本地 MySQL 不可用，curl E2E 受阻 | Block 1 开始前先确认 DB 连通；不可用则降级为 service 层单测 + 启动冒烟，端点验证记 ⚠️ |
| achievements 列对齐超出预估（M→L） | 缓冲块吸收；仍不够则 achievements 降级为"只对齐不挂载"，记偏离 |
| 死代码删除引发隐性引用断裂 | 只删审计确认零引用项；删后全仓 grep 复核 + npm test + 启动冒烟 |
| 子代理并发限制（本次实测为 1） | 串行派发，每块一个实施代理 + 主线验证 |
| lint 52 条 warning 干扰 | 本轮只清 1 error（CI 门禁），warning 不动避免范围膨胀 |

## 执行约定

- 每块一个子代理实施，主线（本会话）负责验证与提交，子代理只改代码不 commit
- 提交模式沿用 grammar 切片（cbc72ca）：schema + seed + 路由 + service + server.js 挂载
- 验证顺序：npm run lint → npm test → （DB 可用时）curl 端点
