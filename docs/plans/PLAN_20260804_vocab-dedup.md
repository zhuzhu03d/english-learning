# 词汇数据去重 + 内容校验脚本

- **日期**: 2026-08-04
- **预计工时**: ~2h（弹性 3 块，不足 8h 按实际规划）
- **计划文档**: 本文件
- **进度文件**: `./PROGRESS.md`
- **深度**: 实用修复

## 工时校准

3 个重叠数据集，去重 + 建校验脚本约 2h。不足 8h，按弹性块规划 3 块。

## 一、现状

| 数据集 | 词数 | 角色 | 处理 |
|---|---|---|---|
| `js/data/vocabulary-database.js`（267KB） | 9371 行 | **零引用死代码** | 删除 |
| `vocab-data.js`（根，826 词） | 826 | live 前端内联（app.js 用） | 归档不动（改 API 取词属前端迁移，风险高留后续） |
| `data/vocabulary/`（6 CEFR，3582 词） | 3582 | 后端 seed 源（API 返回） | 保留为权威源，加校验 |

重叠：live 的 826 词中 519（63%）在 seed 源里；live 独有 307 词。

## 二、总目标

消除零引用的死代码数据集；建立内容校验脚本（P0 退出标准，docs/数据规范.md 要求）；明确 data/vocabulary/ 为唯一权威 seed 源。

### 成功标准

- [ ] `js/data/vocabulary-database.js` 已删（grep 确认零引用）
- [ ] `scripts/validate-content.js` 可执行，校验 data/vocabulary/ 的格式合规（字段完整、level 合法、无重复词）
- [ ] 校验脚本跑过，报告当前数据的健康状况
- [ ] npm test 全绿

## 三、时间块（3 块）

| 序号 | 时间预算 | 任务 | 退出条件 | 依赖 |
|---|---|---|---|---|
| 1 | 30m | 删 `js/data/vocabulary-database.js`（零引用死代码）；确认 app.js/index.html 不受影响 | 删除后前端正常加载 | - |
| 2 | 60m | 建 `scripts/validate-content.js`：校验 data/vocabulary/*.js 的字段完整性（id/word/level/source）、level 合法（A1-C2）、跨文件无重复词、无格式异常 | 脚本可跑，输出报告 | Block 1 |
| 3 | 30m | 跑校验脚本修复发现的问题；验收 + 提交 | 校验通过；npm test 绿；成功标准全勾 | Block 2 |

## 四、风险

| 风险 | 预案 |
|---|---|
| 删 vocabulary-database.js 后某处隐式引用报错 | 已 grep 确认 index.html/js/modules 零引用；删除后跑前端加载验证 |
| 校验脚本发现 data/vocabulary/ 有大量脏数据 | 只修结构性问题（缺字段/重复），内容质量问题记录留后续 |
