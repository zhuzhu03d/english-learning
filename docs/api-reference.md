# API Reference — Cloudflare Workers 后端（权威版）

> **唯一权威实现**：`worker/src/routes/`（Hono 路由，27 个文件，全部挂载于 `worker/src/app.js`）。
> 2026-11 完成 Express + MySQL → Cloudflare Workers + D1 全量迁移；`server/` 已冻结只读，仅作历史参照。
> 本文档逐路由对照 worker 源码编写：方法、路径、鉴权、请求参数、响应键名、错误码与文案均以代码为准（文档迁就代码）。
> 最近核对：2026-11-06。

---

## 0. 全局约定

### 0.1 基础路径与兜底

- 全部业务端点前缀 `/api`，由 `worker/src/app.js` 统一挂载；`/api/*` 经 `wrangler.toml` 的 `run_worker_first` 一律进 Worker，其余路径由静态资产层直出（`dist/`，SPA fallback），不经 API。
- 404 兜底（未匹配路由）：`404 {"error":"接口不存在"}`。
- 500 兜底（未捕获异常）：`500 {"error":"服务器内部错误"}`（`app.onError`，服务端 console.error 记录堆栈）。
- 错误响应统一为 `{ "error": "<中文文案>" }` 形态——前端 `api.js` 读 `err.error`。各端点文档中只列差异文案与状态码。

### 0.2 鉴权

- 机制：`Authorization: Bearer <jwt>`（HS256，payload `{userId, username, role}`，有效期 `JWT_EXPIRY_SECONDS`，默认 7 天）。
- 中间件 `worker/src/middleware/auth.js`（`authenticateToken`）：除验签外还校验 `user_sessions` 表中该 token（sha256 指纹）的会话行存在且未过期——登出/被撤销的 token 立即失效；校验通过后异步刷新 `last_active`，并向路由注入 `userId` / `username` / `userRole`。
- 鉴权失败统一文案：
  - `401 {"error":"未提供认证令牌"}`（无 Bearer token）
  - `403 {"error":"令牌无效或已过期"}`（JWT 验签失败/过期）
  - `401 {"error":"会话已失效，请重新登录"}`（会话行不存在或已过期）
- 管理员守卫 `worker/src/middleware/admin.js`（`requireAdmin`）：**每次请求实时查库校验 `users.role`**，不信任 JWT 内的 role 声明（管理员降级/封禁立即生效）。`401 未认证` / `403 需要管理员权限` / 校验异常 `500 权限验证失败`。
- 文中「鉴权」列：`公开` = 无需 token；`JWT` = `authenticateToken`；`JWT+Admin` = `authenticateToken + requireAdmin`。

### 0.3 其他横切行为

- **限流现状**：旧栈 express-rate-limit（`apiLimiter`/`aiLimiter`/`loginLimiter` 等）**尚未在 Workers 侧重新挂载**，为 Block 12 TODO（Workers Rate Limiting binding）。登录爆破防护目前仅依赖 auth 模块内置的账号锁定（见 §2）。
- **安全响应头**：`/api/*` 统一追加 `X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`Cache-Control: no-store`。
- **日期语义**：D1/SQLite 日期为 UTC `YYYY-MM-DD HH:MM:SS` 字符串；「今天/本周」等边界按 UTC 计算（workerd 时区 UTC）。
- **XP 发放**：所有学习类端点的 XP 统一经 `worker/src/services/xp.service.js`（`XpService.award`，写 `user_profiles.xp` 与 `daily_xp_earned`）。
- **数据库 shim**：`worker/src/config/database.js` 保持 mysql2 调用形态（`execute/query → [rows, fields]`，写操作返回 `{insertId, affectedRows, changedRows}`）；无交互式事务，多语句写入用 `d1.batch()` 原子组 + 乐观并发（条件 UPDATE + affectedRows 校验）。
- **分页响应**：列表类端点普遍返回 `{ <主名>, pagination: { page, limit, total, totalPages } }`；`page`/`limit` 非法或越界时静默钳回默认值（个别端点报 400，见各节）。
- **用户输入净化**：昵称、帖子/评论/消息正文、搜索词等跨用户展示内容入库前 strip HTML 标签 + trim（`sanitizeInput`）；LIKE 搜索统一 `escapeLike` + `ESCAPE '\'`。

---

## 1. Health — 实现：`worker/src/routes/health.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/health` | 公开 | 连通性冒烟；不触库 |

- 响应 `200 {ok: true, service: "english-learn-worker", ts: <ISO 时间戳>}`。

---

## 2. Auth — 实现：`worker/src/routes/auth.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/auth/register` | 公开 | 注册（用户名 + 密码） |
| POST | `/api/auth/login` | 公开 | 登录，返回 token + 全量学习状态 |
| POST | `/api/auth/change-password` | JWT | 修改密码（撤销其他会话，保留当前 token） |
| GET | `/api/auth/me` | JWT | 当前用户信息 |
| PUT | `/api/auth/profile` | JWT | 更新昵称/头像 emoji |
| DELETE | `/api/auth/account` | JWT | 注销账户（FK 级联清理） |
| POST | `/api/auth/logout` | JWT | 登出（删会话行，token 立即失效） |

- **POST /register**：body `{username, password}`。`400`：`用户名需要3-20个字符` / `用户名只能包含字母、数字、下划线或中文` / 密码策略文案（`密码至少8个字符` / `密码过于简单`，注册/改密/重置三处同口径）；`409 用户名已存在`。成功 `200 {token, user:{id, username}, state: null}`（新用户无状态）。
- **POST /login**：body `{username, password}`。`400 请输入用户名和密码`；`401 用户名或密码错误`；存量 FNV-1a 旧哈希账号另返回 `401 {error:"该账号使用旧版密码格式，需重置密码后才能登录", requirePasswordReset: true}`。**账号锁定**：连续失败 ≥5 次锁定，分段退避 5–9 次 30s / 10–19 次 5min / ≥20 次 30min，`429 登录尝试过多，请 N 秒后再试`。成功 `200 {token, user:{id, username, role}, state: <全量状态，结构同 GET /api/state>}`。
- **POST /change-password**：body `{oldPassword, newPassword}`。`400 请输入旧密码和新密码` / 新密码策略文案；`401 旧密码错误`；`404 用户不存在`。成功 `200 {message:"密码修改成功"}`；副作用：删除当前 token 以外的全部会话。
- **GET /me**：`200 {user:{id, username, role, nickname, avatarEmoji}}`；`404 用户不存在`。
- **PUT /profile**：body `{nickname?, avatarEmoji?}`（均可省略）。`400`：`昵称最多30个字符` / `昵称只能包含中文、字母、数字、空格、下划线、连字符` / `头像表情最多10个字符` / `头像表情包含非法字符`。成功 `200 {message:"个人资料更新成功"}`。
- **DELETE /account**：body `{password}`。`400 请输入密码确认删除`；`401 密码错误，无法删除账户`；`404 用户不存在`。成功 `200 {message:"账户已成功删除"}`（FK ON DELETE CASCADE 级联清理）。
- **POST /logout**：`200 {message:"已登出"}`。

---

## 3. State — 实现：`worker/src/routes/state.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/state` | JWT | 全量学习状态组装 |
| PUT | `/api/state` | JWT | 全量保存（客户端权威） |

- **GET /**：`200` 直发 `StateService.assembleState` 产物，顶层键（camelCase）：`_version, xp, level, streak, nickname, avatarEmoji, lastStudyDate, studyDays[], learnedWords[], questionRecords[]（最近 2000 条）, dailyXpEarned, dailyGoal, dailyWordGoal, dailyDate, darkMode, animationEnabled, speechRate, speechAccent, challengeBest, challengeLastDate, testLevel, testScores, glmApiKey（恒为空串，密钥永不下发）, gamesPlayed{}, achievementUnlocked[], vocabStats{}, grammarStats{}, categoryStats{}, totalXP`。
- **PUT /**：body 即完整客户端状态对象。**全量覆盖语义（前端同步契约核心）**：
  - 服务端权威，逐表 `DELETE + INSERT` 覆盖；但 **`studyDays` 仅在非空数组时才覆盖**（空数组不清空旧数据）；`learnedWords/questionRecords/gamesPlayed/achievementUnlocked/vocabStats/grammarStats/categoryStats/testScores` 提供该键即覆盖（数组/对象可为空）。
  - 入库前服务端钳制：`xp ≤ 1,000,000`、`streak ≤ 3650`、`dailyXpEarned ≤ 10,000`、`level ≤ floor(xp/100)+1`（防排行榜污染）。
  - `nickname`/`avatarEmoji` 经此路径入库并跨用户展示，校验与 `/auth/profile` 同款（超限/非法字符 `400`，文案见 §2）。
  - 写入分批执行（D1 单语句参数上限 100），无整体事务：任一批失败返回 500，同步协议幂等——客户端重发同载荷即可自愈，无脏状态残留。
  - 成功 `200 {success: true}`；body 非法 `400 无效的状态数据`。

---

## 4. Data — 实现：`worker/src/routes/data.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/data/export` | JWT | 导出全量状态为 JSON 附件 |
| POST | `/api/data/import` | JWT | 导入（全量覆盖、无钳制、不带昵称/头像） |
| DELETE | `/api/data/reset` | JWT | 学习数据重置（单次 batch 原子） |
| POST | `/api/data/migrate` | JWT | localStorage 一次性迁移（增量合并 + key 迁移） |

- **GET /export**：`200` 全量状态 JSON，响应头 `Content-Disposition: attachment; filename="english_learn_data_<UTC 日期>.json"`。
- **POST /import**：body 同 state 形态；`400 无效的数据格式`；成功 `200 {success: true, message: "数据导入成功"}`。与 PUT /state 的差异：**不钳制数值、不覆盖昵称/头像列、不做 daily 统计**。
- **DELETE /reset**：清空 `question_records / learned_words / study_days / games_played / achievements_unlocked / vocab_stats / grammar_stats / category_stats / test_scores`，并将 profile 恢复默认（xp=0、level=1、daily_goal=20、清空 GLM key 等）。单次 `d1.batch` 原子执行。`200 {success: true, message: "数据已重置"}`。
- **POST /migrate**：body 为 localStorage 状态；已有数据（`xp > 0`）时 `409 服务器已有数据，无法重复迁移`（一次性语义）；`400 无效的迁移数据`。`glmApiKey` 支持旧版 `enc:<base64>` 前缀（解码失败则跳过，不阻断），AES 加密入库。成功 `200 {success: true, message: "数据迁移成功"}`。

---

## 5. AI — 实现：`worker/src/routes/ai.js`（BYO Key 代理）

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/ai/chat` | JWT | GLM 聊天代理（用户自带 Key） |
| PUT | `/api/ai/api-key` | JWT | 保存用户 API Key（AES 加密入库） |
| GET | `/api/ai/api-key-status` | JWT | 查询是否已保存 Key |

- **BYO key 代理语义（前端契约核心）**：服务端不内置任何模型 Key。`/chat` 从 `user_profiles.glm_api_key_enc` 解密出用户自备的 GLM Key，服务端代理请求 `https://open.bigmodel.cn/api/paas/v4/chat/completions`，模型固定 `glm-4-flash`；密文 AES 加密（`AES_ENCRYPTION_KEY`），明文永不下发。
- **POST /chat**：body `{messages: [{role, content}, ...]}`。`400 请提供有效的消息内容`（空/非数组）；`400 请先在设置中保存 API Key`；`400 API Key 解密失败，请重新保存`；上游错误映射：GLM code `1001`/`1211` → `API Key 无效，请检查设置`，`1301` → `请求过于频繁`，其余取上游 message，均 `400`。成功 `200 {content: <回复文本>}`。
- **PUT /api-key**：body `{apiKey}`；`400 请输入 API Key`；成功 `200 {message:"API Key 已安全保存"}`（upsert）。
- **GET /api-key-status**：`200 {hasKey: <bool>}`（不下发 Key 本体）。

---

## 6. Vocabulary — 实现：`worker/src/routes/vocabulary.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/vocabulary` | JWT | 词表分页（level/category/search/sortBy/sortOrder） |
| GET | `/api/vocabulary/random` | JWT | 随机词（quiz / SRS review 两种模式） |
| GET | `/api/vocabulary/categories` | JWT | 分类及词数（可按 level 过滤） |
| GET | `/api/vocabulary/levels` | JWT | CEFR 等级词数 + 用户各等级进度 |
| POST | `/api/vocabulary/my-list` | JWT | 加入个人词表 |
| GET | `/api/vocabulary/my-list` | JWT | 个人词表分页（masteryLevel/favorites/sort） |
| DELETE | `/api/vocabulary/my-list/:wordId` | JWT | 移出个人词表 |
| PUT | `/api/vocabulary/my-list/:wordId/mastery` | JWT | 复习打分（SM-2，发 XP） |
| PUT | `/api/vocabulary/my-list/:wordId/favorite` | JWT | 收藏/取消收藏 |
| GET | `/api/vocabulary/my-list/stats` | JWT | 词表统计 + SRS 总览 + 30 天复习日历 |
| GET | `/api/vocabulary/my-list/due` | JWT | 到期待复习词（SRS） |
| POST | `/api/vocabulary/import` | JWT | 批量导入（JSON 数组） |
| POST | `/api/vocabulary/import/csv` | JWT | CSV 文本导入 |
| GET | `/api/vocabulary/export/csv` | JWT | 导出个人词表 CSV |
| GET | `/api/vocabulary/search` | JWT | 词汇搜索 |
| GET | `/api/vocabulary/autocomplete` | JWT | 前缀自动补全（≤10 条） |
| GET | `/api/vocabulary/:id` | JWT | 单词详情（注册在最后，不遮蔽上面的静态段） |

- `GET /`：query `page`(默认 1) `limit`(默认 20，>100 回落 20) `level`(A1–C2，非法 `400 无效的等级，可选值: A1, A2, ...`) `category`(>50 字符 `400 分类名称过长`) `search` `sortBy`(word/level/category/difficulty/created_at/frequency，非法 `400 无效的排序字段...`) `sortOrder`(asc|desc，默认 desc)。`200 {words[], pagination}`。
- `GET /random`：query `count`(1–50，默认 10) `level` `category` `excludeLearned=true` `mode=quiz|review`。review 模式先取 SRS 到期词，不足部分以随机新词补齐。`200 {words[], mode, count}`。
- `GET /levels`：`200 {levels: [{level, word_count, min_diff, max_diff, userProgress|null}]}`。
- `POST /my-list`：body `{wordId}`；`400 请提供有效的单词 ID`；`404 单词不存在`；已存在 `409 该单词已在你的词汇表中`；成功 `201 {message, listId}`。
- `PUT /my-list/:wordId/mastery`：body `{masteryLevel(1–5), isCorrect?}`。`400 无效的单词 ID` / `掌握等级必须在 1-5 之间`；不在词表 `404 该单词不在你的词汇表中，请先添加`。SM-2 由 `services/srs.service.js` 计算，`isCorrect` 映射 quality 5/2。`200 {message:"掌握等级已更新", masteryLevel, xpEarned(对5错2), srs:{nextReview, interval, easeFactor, repetitionCount}}`。
- `PUT /my-list/:wordId/favorite`：body `{isFavorite}` → `200 {message: "已添加到收藏"|"已取消收藏", isFavorite}`。
- `GET /my-list/stats`：`200 {totalWords, favorites, todayReviews, averageMastery, activeDaysLast30, byMasteryLevel[], byLevel[], byCategory[], srs:{dueNow, dueTomorrow, upcoming, averageEaseFactor, averageInterval, totalRepetitions}, reviewCalendar[]}`。
- `GET /my-list/due`：query `limit`(1–50，默认 20) → SRS 到期词（service 包装形态 `{success, dueWords[], ...}`）。
- `POST /import`：body `{words[]}`（元素可为 id/单词文本/完整对象），上限 200；`400 请提供要导入的单词列表` / `单次最多导入 200 个单词`；`201 {imported, skipped, errors[], message:"已导入 N 个单词（跳过 M 个）"}`。
- `POST /import/csv`：body `{csvContent}`；`400 请提供 CSV 内容` / `没有找到有效的词汇数据`（附 `invalidRows` 前 10 条）；`201 {message:"CSV 导入完成", totalParsed, validCount, invalidCount, imported, skipped, invalidRows?}`。CSV 表头支持 `word, definition, translation, part_of_speech, level, category`。
- `GET /export/csv`：`200 text/csv`（`Content-Disposition: attachment; filename=vocabulary_<ts>.csv`）；空表 `200 {message:"词汇表为空，无法导出", csvContent: ""}`。
- `GET /search`：query `q`（必填，`400 请输入搜索内容`）`limit`(1–50) → `{items[], count}`。
- `GET /autocomplete`：query `q` → `200 {suggestions: [{id, word, translation, phonetic, level}]}`（空 q 返回空数组）。
- `GET /:id`：`400 无效的单词 ID`；`404 单词不存在`；`200` 词详情（含用户掌握状态）。

---

## 7. Games — 实现：`worker/src/routes/games.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/games/types` | JWT | 游戏类型列表 + 用户各类型统计 |
| POST | `/api/games/start` | JWT | 开局（服务端生成并落表题目） |
| POST | `/api/games/submit` | JWT | 交卷判分（服务端留存答案判分）+ XP/成就 |
| GET | `/api/games/history` | JWT | 对局历史分页 |
| GET | `/api/games/leaderboard` | JWT | 游戏积分榜（game_history 聚合） |
| GET | `/api/games/stats` | JWT | 游戏统计总览 |

- `GET /types`：`200 {gameTypes: [..., userStats|null]}`。
- **POST /start**：body `{gameTypeId, difficulty(1–5,默认3), questionCount(1–50,默认10), mode(normal|timed|challenge,默认normal)}`。`400 请选择游戏类型` / `难度必须在 1-5 之间` / `题目数量必须在 1-50 之间` / `无效的游戏模式`；类型不存在 `404 游戏类型不存在`；题目生成失败 `500 无法生成题目，请稍后重试`。**响应剥离每题 `correctAnswer`**（判分以服务端落表的 `game_session_questions.correct_answer` 为准，防全对刷分）。`201 {message:"游戏已开始", sessionId, gameType, difficulty, mode, questionCount, questions[], timeLimit(timed 模式=题数×15s，否则 null)}`。
- **POST /submit**：body `{sessionId, answers:[{selectedAnswer}], timeSpent?}`，answers 硬上限 50。`400 无效的游戏会话 ID` / `请提供答案` / `答案数量超过上限（50 条）`；会话不存在/已结束 `404 游戏会话不存在或已结束`；并发重复提交由状态守卫拒绝 `409 游戏会话状态已变更，请勿重复提交`。XP = `round(finalScore/5) + (accuracy≥80?15 : ≥50?8 : 3)`；内联成就解锁（first_game / perfect_game / games_10 / games_50，INSERT OR IGNORE）。`201 {message:"游戏结果已保存", sessionId, score, xpEarned, earnedPoints, accuracy, correctAnswers, totalQuestions, results:[{questionOrder, isCorrect, correctAnswer, userAnswer, points}]}`。
- `GET /history`：query `page` `limit`(1–30，默认 10) `gameTypeId` → GameService.getHistory 直发。
- `GET /leaderboard`：query `gameTypeId?` `period=all|weekly|monthly` `limit`(1–100，默认 20)。
- `GET /stats`：`200 {totalGames, totalScore, bestScore, averageScore, averageAccuracy, totalCorrect, totalQuestions, totalTimeSpent, weeklyGamesPlayed, currentStreak, xpFromGames, byGameType[], byDifficulty[], recentGames[]}`。

---

## 8. Grammar — 实现：`worker/src/routes/grammar.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/grammar/topics` | JWT | 语法主题列表（level 过滤） |
| GET | `/api/grammar/topics/:id` | JWT | 主题详情 + 练习 + 本主题作答进度 |
| GET | `/api/grammar/categories` | JWT | 分类及主题数 |
| GET | `/api/grammar/exercises` | JWT | 练习分页（topicId/type/difficulty 过滤） |
| POST | `/api/grammar/quiz/start` | JWT | 开测验会话（随机抽题） |
| POST | `/api/grammar/quiz/:sessionId/submit` | JWT | 交卷判分 + XP（乐观并发防重复） |
| GET | `/api/grammar/stats` | JWT | 语法学习统计 |
| GET | `/api/grammar/progress` | JWT | 30/90/180 天进步趋势 |
| GET | `/api/grammar/recommendations` | JWT | 薄弱点推荐练习 |
| GET | `/api/grammar/search` | JWT | 语法主题搜索 |

- `GET /topics/:id`：`400 无效的语法主题 ID`；`404`（`Topic not found` 或 service 文案）；详情附 `userProgress {total_attempts, avg_score, correct_count}`。
- `GET /exercises`：query `page` `limit`(1–50，默认 15) `topicId` `type`(multiple_choice/fill_blank/sentence_ordering/error_correction) `difficulty`(easy/medium/hard)。`200 {exercises[], pagination}`（每条附最近一次作答 `user_answered_correctly`/`user_last_answer`）。
- **POST /quiz/start**：body `{topicId?, questionCount(3–50,默认10), difficulty(easy|medium|hard|mixed), types?[]}`。`400 题目数量必须在 3-50 之间` / `题目类型数量必须在 1-10 之间` / `无效的题目类型` / 题量不足 `没有足够的题目来生成测验，请调整筛选条件`。`201 {sessionId, totalQuestions, timeLimit(题数×60s), questions[]}`（问题剥离 `correct_answer`，下发 `questionText/questionType/difficulty/xpReward/options/topicId`）。
- **POST /quiz/:sessionId/submit**：body `{answers:[{questionId, selectedAnswer, questionType?, timeSpent?}], timeSpent?}`，上限 50 条。`400`：`无效的测验会话 ID` / `请提供答案` / `答案数量超过上限（50 条）` / `答案与题目数不符（存在重复题目）` / `答案与题目数不符`；会话无效/已结束 `404 测验会话不存在或已结束`；并发重复提交 `409 测验会话状态已变更，请勿重复提交`。写段 batch 原子（明细 + 主题进度 + 统计 + 活动日志），batch 失败补偿回退会话状态。XP = 正确题 `xp_reward` 之和 + 准确率加成（≥80→10 / ≥50→5 / 其余→2）。`200 {message:"测验提交完成", score, totalPoints(可得 XP 总额，旧契约键名), accuracy, correctCount, totalQuestions, xpEarned, results:[{questionId, isCorrect, correctAnswer, userAnswer, xpEarned}]}`。
- `GET /progress`：query `range=30days|90days|180days`（默认 90days）→ `{range, dailyTrend[], topicMastery[], improvementByType[]}`。
- `GET /recommendations`：query `limit`(1–20，默认 8) → `{weakTopics[], recommendedExercises[], message}`。
- `GET /search`：query `q`（`400 请输入搜索内容`）`limit`(1–50，默认 20) → `{items[], count}`。

---

## 9. Reading — 实现：`worker/src/routes/reading.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/reading/passages` | JWT | 文章分页（level/category，page/limit 校验失败 400） |
| GET | `/api/reading/passages/:id` | JWT | 文章详情（含题目与词汇高亮） |
| POST | `/api/reading/passages/:id/submit` | JWT | 提交答案判分 + XP（可重复提交，upsert 计次） |
| POST | `/api/reading/passages/:id/rate` | JWT | 文章评分（1–5，可改评） |
| GET | `/api/reading/stats` | JWT | 阅读统计（含 30 天热图/阅读速度） |
| GET | `/api/reading/recommended` | JWT | 个性化推荐 |
| GET | `/api/reading/history` | JWT | 阅读历史分页 |
| GET | `/api/reading/search` | JWT | 标题/正文搜索 |

- `GET /passages`：query `page` `limit`(1–30，默认 10) `level`(A1–C2) `category`；校验失败 `400`（英文文案：`Page must be a positive integer` / `Limit must be a positive integer` / `Invalid level. Valid: A1, ...`）。
- **POST /passages/:id/submit**：body `{answers:[{questionId, answer}], timeSpent?}`，answers ≤30；校验失败 `400`（`answers must be an array` / `answers cannot be empty` / `Maximum 30 answers per submission` / `Missing questionId at index N` 等）；service 判分失败 `400`。**无会话一次性语义**：重复提交放行，完成记录 upsert 计次。`201 {results[], summary, message}`。
- **POST /passages/:id/rate**：body `{rating(1–5), review?}`；`400 无效的文章 ID` / `评分必须在 1-5 之间`；`200 {message:"评分已保存", rating, newAverage, totalRatings}`（平均分回写文章表）。
- `GET /stats`：ReadingService.getProgress 展开 + `totalTimeSpent, totalWordsRead, averageReadingSpeedWPM, weeklyActivity[]`。
- `GET /history`：query `page` `limit`(1–50，默认 15) `status`——`reading_completions` 只存已读完，**`status` 非 `completed` 的过滤恒返回空页**（不报错）。`200 {history[], pagination}`。
- `GET /search`：query `q`（`400 请输入搜索内容`）`limit` → `{items[], count}`。

---

## 10. Listening — 实现：`worker/src/routes/listening.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/listening/dialogues` | JWT | 对话分页（level/category/difficulty/sort） |
| GET | `/api/listening/dialogues/:id` | JWT | 对话详情（行 + 题目，`correct_index` 不下发） |
| GET | `/api/listening/scripts` | JWT | 听写材料分页 |
| GET | `/api/listening/scripts/:id` | JWT | 材料详情（段落 + 题目） |
| POST | `/api/listening/submit` | JWT | 理解题提交（dialogue 或 script）+ XP |
| POST | `/api/listening/dictation` | JWT | 逐词听写比对 + XP |
| GET | `/api/listening/stats` | JWT | 听力统计面板 |
| GET | `/api/listening/history` | JWT | 双族合并练习历史 |

> 注：`GET /api/listening/search` 无实现，不存在（沿旧栈砍除决策）。

- `GET /dialogues`：query `page` `limit`(1–30，默认 10) `level` `category` `difficulty` `sortBy` `sortOrder`。
- `GET /dialogues/:id`、`GET /scripts/:id`：`400 无效的听力对话 ID`/`无效的听力脚本 ID`；`404`（service 文案）。
- **POST /submit**：body `{itemType: "dialogue"|"script", itemId, answers[], timeSpent?}`。`400 itemType 必须为 dialogue 或 script` / `无效的项目 ID` / `请提供答案`；service 失败 `404`（notFound）或 `400`。`201` 直发 service data（判分/完成记录/XP 结果键以 `services/listening.service.js` 为准）。
- **POST /dictation**：body `{scriptId, paragraphIndex(≥0), userText(≥3 字符), timeSpent?}`。`400 无效的脚本 ID` / `无效的段落索引` / `听写内容不能少于 3 个字符`；`201` 直发 service data（准确率 + XP；比对统一走 `_compareTranscripts`）。
- `GET /history`：query `page` `limit`(1–50，默认 15) `type=dialogue|script`。

---

## 11. Writing — 实现：`worker/src/routes/writing.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/writing/topics` | JWT | 题目分页（level/category/type/difficulty，固定 `ORDER BY level,id`） |
| GET | `/api/writing/topics/:id` | JWT | 题目详情（`sample_essay`/`tips`/`vocabulary`/`scoring_criteria` 已 parse） |
| POST | `/api/writing/submit` | JWT | 提交作文：本地规则评估 + XP，`201` 直发 `essayId` 顶层数据 |
| POST | `/api/writing/evaluate` | JWT | 独立本地评估 |
| POST | `/api/writing/ai-correct` | JWT | `/evaluate` 同 handler 别名（前端 `WRITING_AI_CORRECT` 契约） |
| POST | `/api/writing/analyze` | JWT | 纯本地文本分析（无 DB） |
| GET | `/api/writing/history` | JWT | 作文历史分页（列表不下发 `content` 大字段） |
| GET | `/api/writing/history/:id` | JWT | 作文详情（归属校验，他人作文 404） |
| GET | `/api/writing/stats` | JWT | 统计 + CEFR 分布 |

> `GET /api/writing/templates` 已砍除：`writing_templates` 幻影表不建（既定决策），未注册路由 → 请求落 404 兜底而非 500。

- **POST /submit**：body `{topicId, content(20–10000 字符), title?(截 200), timeSpent?(钳 0–86400), type?, autoEvaluate?(默认 true)}`；字数服务端重算，客户端传入的 `wordCount/textAnalysis` 不采信。`400 请提供有效的写作主题 ID` / `作文内容不能少于 20 个字符` / `作文内容不能超过 10000 个字符`；题目不存在 `404`。**`201` 直发 service `result.data`**（顶层可读 `essayId/status/wordCount/score/evaluation/textAnalysis/xpEarned/evaluationXpEarned`）。评估为本地规则启发式（`utils/essay-evaluator.js`），非 AI 语义批改；XP 基础 `min(20, floor(words/20))` + 奖励 `floor(score/10)`。
- **POST /evaluate · /ai-correct**：body `{text(20–10000), topicId?, level?, type?}`；`400 文本内容不能少于 20 个字符` / `文本内容不能超过 10000 个字符`。`200 {success: true, evaluation, textAnalysis, estimatedCEFR}`。
- **POST /analyze**：body `{text(10–10000)}`；`400 文本内容不能少于 10 个字符` / `文本内容不能超过 10000 个字符`。`200 {success: true, analysis, complexityMarkers, topVocabulary}`。
- `GET /history/:id`：`400 无效的作文 ID`；他人/不存在 `404`。
- `GET /stats`：`200` 恰十键 camelCase：`totalEssays, evaluatedCount, avgWordCount, totalWords, avgScore, bestScore, totalTimeSpent, activeDays, recentCount, cefrDistribution`。

---

## 12. Search — 实现：`worker/src/routes/search.js`（全局搜索）

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/search` | JWT | 跨类型全局搜索 |
| GET | `/api/search/users` | JWT | 用户搜索（username/昵称） |
| GET | `/api/search/words` | JWT | 词汇搜索 |
| GET | `/api/search/topics` | JWT | 语法主题搜索 |
| GET | `/api/search/passages` | JWT | 阅读文章搜索 |
| GET | `/api/search/autocomplete` | JWT | 快捷补全 |

- `GET /`：query `q`（`400 请输入搜索内容`）`limit`(1–30，默认 10) `types`(逗号分隔，白名单 vocabulary/grammar/reading/writing/users，全非法时回落全类型)。`200 {success, query, results: {vocabulary|grammar_topics|reading_passages|writing_topics|users: {items[], count}}, totalResults, searchedTypes}`。
- `GET /users`：query `q`（`400 请提供搜索关键词`；<2 字符 `400 搜索关键词至少需要 2 个字符`）`limit`(1–50) → SearchService.searchUsers 形态（`{success, users[], count}`）。
- `GET /words | /topics | /passages`：query `q`（`400 请提供搜索关键词` / `请输入有效的搜索内容`）`limit`（words 1–50 默认 20；topics/passages 1–30 默认 15）+ 各自的 level/category 过滤 → `{items[], count}`。
- `GET /autocomplete`：query `q`（空 → `{suggestions: []}`）。

---

## 13. Notifications — 实现：`worker/src/routes/notifications.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/notifications` | JWT | 通知分页（type/isRead/sort；metadata 已 JSON.parse） |
| GET | `/api/notifications/unread-count` | JWT | 未读数 + 分类型统计 |
| PUT | `/api/notifications/:id/read` | JWT | 单条标记已读 |
| PUT | `/api/notifications/read-all` | JWT | 全部已读（`?type=` 可选过滤，**经 query 传参**） |
| DELETE | `/api/notifications/:id` | JWT | 删除通知 |

- `GET /`：query `page` `limit`(1–50，默认 20) `type` `isRead` `sortBy`(created_at/is_read/type 白名单) `sortOrder`。`200` service 直发（`{notifications[], ...}`，主名 + 旧名别名由 service 提供）。
- `GET /unread-count`：`200 {unreadCount, byType: [{type, unread_count}]}`。
- `PUT /:id/read`：`400 无效的通知 ID`；`404 通知不存在或不属于当前用户`；`200 {message:"已标记为已读", id}`。
- `PUT /read-all`：`200 {message:"全部标记为已读", markedAsRead}`。
- `DELETE /:id`：`404` 同上；`200 {message:"通知已删除", id}`。

---

## 14. Achievements — 实现：`worker/src/routes/achievements.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/achievements` | JWT | 全量成就 + 解锁状态（category 分组） |
| GET | `/api/achievements/recent` | JWT | 最近解锁（limit 1–50，默认 10） |
| POST | `/api/achievements/check` | JWT | 规则检查并解锁新成就（每项发通知） |
| GET | `/api/achievements/stats` | JWT | 成就统计 + 解锁时间线 |

- `GET /`：query `category?`。`200 {achievements[], grouped{}, summary:{total, unlocked, progressPercent, totalPoints(恒0), earnedPoints(恒0)}}`（achievements 表无 points 列，积分维度收缩为 0，补列后再启用）。
- `POST /check`：`200 {message:"检查完成", newlyUnlocked:[{id, code, name, icon, category}], count}`。规则覆盖：first_login / first_game / vocabulary_50/200/500 / grammar_master（练习满 10 题且正确率 ≥80% 的主题数 ≥10）/ reading_10/50 / listening_20（**模块表不存在的分片恒不达标，不发 SQL**）/ streak_7 / streak_30 / games_10/50 / perfect_game / writing_5（同 listening 降级）/ all_rounder（活动类型 ≥4）。
- `GET /stats`：`200 {overall:{total, unlocked, progressPercent, totalPoints:0, earnedPoints:0}, byCategory[], byDifficulty([]恒空), unlockTimeline:[{month, unlocks}], nextAchievable[]}`。

---

## 15. Notebook（错题本）— 实现：`worker/src/routes/notebook.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/notebook/auto-collect` | JWT | 批量收集错题（body 为 JSON 数组） |
| GET | `/api/notebook` | JWT | 错题分页（type/mastered 过滤） |
| POST | `/api/notebook/:id/review` | JWT | 标记复习（对不存在 id 也返回成功——旧语义保留） |
| POST | `/api/notebook/:id/master` | JWT | 标记已掌握 |
| DELETE | `/api/notebook/:id` | JWT | 删除记录 |
| GET | `/api/notebook/stats` | JWT | 错题统计 |

- **POST /auto-collect**：body 为**顶层数组** `[{type?, word?, question?, topic?, level?, userAnswer?, correctAnswer?}]`；非数组/空 `400 请提供错题数据`。按 `word+question` 组合去重后批量插入。`200 {message:"已收集 N 条错题记录", collected: N}`。
- `GET /`：query `page`(≥1) `limit`(1–100，默认 20) `type` `mastered=true|1|...`。`200 {notes:[{id, type, word, question, topic, level, userAnswer, correctAnswer, reviewCount, mastered, firstWrongAt, lastReviewAt}], total, page}`。（移植差异：page/limit 增加防御性钳制，旧行为对负数会 500。）
- `POST /:id/master`、`DELETE /:id`：`404 记录不存在`。
- `GET /stats`：`200 {totalNotes, masteredCount, pendingCount, byType[]}`。

---

## 16. Leaderboard（XP 榜）— 实现：`worker/src/routes/leaderboard.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/leaderboard` | JWT | 学习 XP 排行榜（daily_xp_records 聚合） |
| PUT | `/api/leaderboard/privacy` | JWT | 匿名模式开关 |

> 游戏积分榜在 `/api/games/leaderboard`（§7），两者数据源不同。

- **GET /**：query `type=weekly|monthly|all_time`（默认 weekly；非法 `400 无效的排行榜类型`）`limit`(钳 1–100，默认 50)。`200 {type, leaders:[{rank, userId(匿名→null), username(匿名→"匿名用户"), nickname(匿名→null), avatarEmoji, totalXP, questionsDone, accuracy|null, isCurrentUser}], myRank(榜外且未匿名时按真实名次补算), isAnonymous}`。周榜自周日起算、月榜自 1 日起算（UTC）。
- **PUT /privacy**：body `{anonymous}`（缺省视为关闭）。`200 {message: "已开启匿名模式"|"已关闭匿名模式", anonymous}`。

---

## 17. Plans（学习计划）— 实现：`worker/src/routes/plans.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/plans` | JWT | 创建计划 |
| GET | `/api/plans` | JWT | 计划列表（`?status=` 过滤） |
| GET | `/api/plans/templates` | 公开 | 预置模板（静态端点，无鉴权，同旧栈） |
| GET | `/api/plans/:id` | JWT | 计划详情 + 每日进度 |
| POST | `/api/plans/:id/progress` | JWT | 记录每日进度（upsert + 状态联动） |
| DELETE | `/api/plans/:id` | JWT | 放弃计划（置 `abandoned`） |

- **POST /**：body `{name(≤100), planType, targetMetric, targetValue(≥1), startDate, endDate}`，接受 snake_case 别名（`plan_type`/`target_metric`/`target_value`/`start_date`/`end_date`）。`400 请输入计划名称(最多100字符)` / `请选择计划类型` / `请选择目标指标` / `请设置有效目标值` / `请设置开始和结束日期`。`200 {id, message:"学习计划创建成功"}`。
- `GET /templates`：`200 {templates: [8 条静态模板]}`（name/planType/targetMetric/targetValue/durationDays）。
- `GET /:id`：`404 计划不存在`；`200 {id, name, planType, targetMetric, targetValue, currentValue, startDate, endDate, status, createdAt, progress:[{date, completed, progress}]}`。
- **POST /:id/progress**：body `{progress?, completed?, date?(默认 UTC 今日)}`。计划不存在/非 active `404 计划不存在或已结束`。累计 `progress ≥ target_value` → 状态自动转 `completed`；已过期 → `abandoned`。`200 {message:"进度记录成功", currentTotal, status}`。
- `DELETE /:id`：重复放弃（已 abandoned）`404 计划不存在`（复刻 MySQL affectedRows 语义）；成功 `200 {message:"计划已放弃"}`。

---

## 18. Sessions（登录会话管理）— 实现：`worker/src/routes/sessions.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/sessions` | JWT | 活跃会话列表（`isCurrent` 按 token 指纹比对，`token_hash` 不下发） |
| DELETE | `/api/sessions/:id` | JWT | 删除指定会话 |
| DELETE | `/api/sessions` | JWT | 清除当前以外的全部会话 |

- `GET /`：`200 {sessions: [{id, deviceInfo, ipAddress, createdAt, lastActive, expiresAt, isCurrent}]}`。
- `DELETE /:id`：`400 无效的会话ID`；`404 会话不存在或不属于当前用户`；`200 {message:"会话已删除"}`。
- `DELETE /`：`200 {message:"其他会话已清除"}`。

---

## 19. Stats — 实现：`worker/src/routes/stats.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/stats/daily` | JWT | 近 N 天逐日统计（缺日期补零） |
| GET | `/api/stats/summary` | JWT | 总量统计 + 最佳连续天数 |

- `GET /daily`：query `days`（默认 30；>365 钳 365；负数钳 0 → 空结果；`days=0` 经 `||30` 回落 30 天）。`200 {dailyStats: [{date, xpEarned, questions, correct, accuracy(round 2 位), wordsLearned}]}`（UTC 日界）。
- `GET /summary`：`200 {totalXP, totalStudyDays, totalQuestions, totalCorrect, avgAccuracy, totalWordsLearned, bestStreak}`。

---

## 20. Social（关注/动态/帖子）— 实现：`worker/src/routes/social.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/social/follow/:userId` | JWT | 关注 |
| DELETE | `/api/social/follow/:userId` | JWT | 取关 |
| GET | `/api/social/followers` | JWT | 粉丝列表（每页固定 20） |
| GET | `/api/social/following` | JWT | 关注列表（每页固定 20） |
| GET | `/api/social/profile/:userId` | JWT | 他人公开资料（隐私开关 → 403） |
| GET | `/api/social/search` | JWT | 用户搜索（LIKE 转义，≤20 条） |
| GET | `/api/social/feed` | JWT | 关注者学习动态（近 7 天 daily_xp_records） |
| GET | `/api/social/posts` | JWT | 帖子流（自己 + 关注者；**本次补全新增**） |
| POST | `/api/social/posts` | JWT | 发帖（**本次补全新增**） |
| POST | `/api/social/posts/:id/like` | JWT | 点赞/取消（幂等切换；**本次补全新增**） |
| GET | `/api/social/posts/:id/comments` | JWT | 评论列表（**本次补全新增**） |
| POST | `/api/social/posts/:id/comments` | JWT | 评论（**本次补全新增**） |

> 帖子五端点为迁移时补全：旧栈服务层函数存在但路由从未挂载（posts/likes/comments 表亦未建）；新栈建表并挂载，响应键沿用服务层形态。

- `POST /follow/:userId`：`400 不能关注自己`（含非法 id）；`404 用户不存在`；`409 已经关注了该用户`；`200 {message:"关注成功"}`。
- `DELETE /follow/:userId`：`404 未关注该用户`；`200 {message:"已取消关注"}`。
- `GET /followers | /following`：query `page`（limit 固定 20）。`200 {followers|following: [{userId, username, nickname, avatarEmoji, followedAt}], total, page}`。
- `GET /profile/:userId`：`404 用户不存在`；非公开且非本人 `403 该用户的资料不公开`。`200 {profile: {userId, username, nickname, avatarEmoji, xp, level, streak, studyDays, joinedAt, isFollowing, isFollowedBy}}`。
- `GET /search`：query `q`（≥2 字符，`400 搜索关键词至少2个字符`）。`200 {users: [{userId, username, nickname, avatarEmoji, isFollowing, profilePublic}]}`。
- `GET /feed`：query `limit`（默认 20）。无关注 `200 {activities: [], message:"还没有关注任何用户"}`；否则 `200 {activities: [{userId, username, nickname, avatarEmoji, date, xpEarned, questions, correct, wordsLearned}]}`。
- **帖子**：`POST /posts` body `{content(≤2000), type?, imageUrl?, metadata?}` → `201 {success, postId, message}`；`400 Post content cannot be empty` / `Post too long (max 2000 chars)`。`GET /posts` query `page` `limit`(≤50) → `{success, feed[], pagination}`。`POST /posts/:id/like` → `200 {success, action: "liked"|"unliked", message}`；帖子不存在 `404 Post not found`。`GET /posts/:id/comments` query `page` `limit`(1–100，默认 30) → `{success, comments[], pagination}`。`POST /posts/:id/comments` body `{content(≤1000)}` → `201 {success, commentId, message}`；`400 Comment cannot be empty` / `Comment too long (max 1000 chars)`。

---

## 21. Messages（私信）— 实现：`worker/src/routes/messages.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/messages/conversations` | JWT | 会话列表（含未读数） |
| GET | `/api/messages/conversations/:userId` | JWT | 与指定用户的对话历史（**副作用：标记对方消息已读**） |
| POST | `/api/messages/send` | JWT | 发送私信（对方收到通知） |
| PUT | `/api/messages/:id/read` | JWT | 单条标记已读 |
| DELETE | `/api/messages/:id` | JWT | 软删消息（仅发送者） |
| GET | `/api/messages/unread-summary` | JWT | 未读摘要（总数 + 按会话） |

- `GET /conversations`：query `page` `limit`(1–50，默认 20)。
- `GET /conversations/:userId`：`400 无效的用户 ID` / `不能与自己的对话`；query `page` `limit`(1–100，默认 30)。
- **POST /send**：body `{receiverId, content(≤5000，text 类型必填), type: text|image|file}`。`400 请提供接收者 ID` / `不能给自己发送消息` / `消息内容不能为空` / `消息内容不能超过 5000 个字符` / `无效的消息类型`；service 拒绝：`BLOCKED→403`、`NOT_FOUND→404`、其余 `400`。`201 {message:"消息已发送", messageId, conversationId}`。
- `PUT /:id/read`：`404 消息不存在或不属于当前用户`；`200 {message:"已标记为已读", id}`。
- `DELETE /:id`：仅发送者可删；`404 消息不存在或无权删除`；`200 {message:"消息已删除", id}`。
- `GET /unread-summary`：`200 {totalUnread, conversations: [{conversation_id, other_user_id, username, display_name, avatar_url, unread_count, last_message_time, last_message}]}`（键名为 SQL 别名 snake_case，前端契约原样）。

---

## 22. Groups（学习群组）— 实现：`worker/src/routes/groups.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/groups` | JWT | 群组列表（category/search/myGroups 过滤） |
| POST | `/api/groups` | JWT | 创建群组 |
| GET | `/api/groups/:id` | JWT | 群详情（公告 + 活动） |
| POST | `/api/groups/:id/join` | JWT | 加入（公开即入，私有 pending） |
| POST | `/api/groups/:id/leave` | JWT | 退出（群主不可退） |
| GET | `/api/groups/:id/members` | JWT | 成员列表（需为成员） |
| GET | `/api/groups/:id/leaderboard` | JWT | 群内排行榜（需为成员） |
| PUT | `/api/groups/:id` | JWT | 更新群设置（仅 owner/admin） |

- `POST /`：body `{name(2–50), description(≤500), category?(默认 general), maxMembers(2–500，默认 50), isPublic?(默认 true)}`。`400 群组名称长度必须在 2-50 个字符之间` / `群组描述不能超过 500 个字符` / `成员数量限制在 2-500 人之间`。`201 {message:"学习群组创建成功", groupId}`。
- `POST /:id/join`：`FULL→400`、`ALREADY_MEMBER→409`、`NOT_FOUND→404`；`201 {message: "已成功加入群组"|"申请已提交，等待管理员审核", status: "active"|"pending"}`。
- `POST /:id/leave`：`NOT_MEMBER→404`、`OWNER_CANT_LEAVE→400`；`200 {message:"已退出群组"}`。
- `GET /:id/members`：非成员 `403 你需要先加入该群才能查看成员列表`；query `page` `limit`(1–50) `role` → `{members[], pagination}`（owner/admin 排前）。
- `GET /:id/leaderboard`：非成员 `403 你需要先加入该群才能查看排行榜`；query `period=all|weekly|monthly` `limit`(1–100) → `{leaderboard[], currentUserRank, period}`。
- `PUT /:id`：非管理员 `403 只有管理员可以修改群组设置`；可更新 `name/description/category/maxMembers/isPublic/avatarUrl`（部分字段有长度/范围校验，同创建口径）；无更新字段 `400 没有提供需要更新的字段`；`200 {message:"群组设置已更新"}`。

---

## 23. Speaking（口语）— 实现：`worker/src/routes/speaking.js` ⚠️ 首次上线

> **有意差异 ②**：口语模块**首次上线**（旧栈路由存在但历史长期处于 Pending/未挂载状态，前端口语练习纯离线零调用本 API）。当前评估为**本地规则降级**（`utils/pronunciation.js` 纯函数：词命中/流利度近似），grammar/vocabulary/content 等语义级评分为 0 占位，**AI 语义评估待接入**（表列已预留，上线后回填）。

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/speaking/prompts` | JWT | 口语题目列表（category/level/difficulty/type 过滤） |
| GET | `/api/speaking/prompts/:id` | JWT | 题目详情（评分参照 `sample_answer_start` 不下发） |
| POST | `/api/speaking/evaluate` | JWT | 提交录音 + 本地评估降级（append-only） |
| POST | `/api/speaking/quick-score` | JWT | 快速发音评分（不落库） |
| POST | `/api/speaking/score-word` | JWT | 单词发音评分 |
| GET | `/api/speaking/history` | JWT | 练习历史分页（status/promptId 过滤） |
| GET | `/api/speaking/stats` | JWT | 口语统计面板 |
| GET | `/api/speaking/history/:id` | JWT | 单条录音详情 + 完整反馈 |

- **POST /evaluate**：body `{promptId, audioUrl, duration(5–600 秒), transcript?}`。`400 请提供有效的口语题目 ID` / `请提供录音文件` / `录音时长不能少于 5 秒` / `录音时长不能超过 10 分钟`；题目不存在 `404 口语题目不存在`。`201 {message:"录音已提交", recordId, status: "pending_evaluation"|"evaluated", localAnalysis|null, xpEarned, note}`（note 文案：`本地分析结果仅供参考，AI 评估完成后将更新详细评分` / `等待 AI 语音评估`）。每日第 11 条起 XP 封顶（仍落库仍评分）；append-only，不去重。
- **POST /quick-score**：body `{expectedText, spokenText}` → `200 {quickScore, detailedAnalysis}`；**POST /score-word**：body `{expectedWord, spokenWord}` → Pronunciation.scoreWord 直发。
- `GET /history`：query `page` `limit`(1–30，默认 10) `status` `promptId` → `{success, recordings[], pagination}`。
- `GET /history/:id`：`400 无效的记录 ID`；`404`（service 文案）。

---

## 24. Email — 实现：`worker/src/routes/email.js` ⚠️ Resend 降级桩

> **有意差异 ③**：邮件为 **Resend 降级桩**——`env.RESEND_TOKEN` 未配置时，发信一步抛 `MAIL_NOT_CONFIGURED`，`/bind` 与 `/forgot-password` 返回 **`503 {"error":"邮件服务未配置（管理员尚未接入 Resend）"}`**；**其余 DB 逻辑全量可用**（token 生成/sha256 入库/24h 过期/一次性使用照常执行，桩激活前即可验证全链路）。激活方式：`wrangler secret put RESEND_TOKEN` + `MAIL_FROM`（见 `worker/src/utils/mailer.js` 头注释）。

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/email/bind` | JWT | 绑定邮箱（发验证邮件） |
| POST | `/api/email/verify` | 公开 | 邮箱验证令牌核销 |
| POST | `/api/email/forgot-password` | 公开 | 请求密码重置（防枚举文案） |
| POST | `/api/email/reset-password` | 公开 | 令牌重置密码（乐观并发防令牌复用） |
| GET | `/api/email/status` | JWT | 查询绑定邮箱与验证状态 |

- **POST /bind**：body `{email}`；`400 请输入有效的邮箱地址`；`503` 桩文案。**防枚举**：邮箱被他人占用时仍返回 `200 {message:"验证邮件已发送，请查收"}`（不发邮件、不写库）。正常流程写验证令牌（24h）+ 预写 `users.email` 后发信。
- **POST /verify**：body `{token}`；`400 请提供验证令牌` / `验证令牌无效或已过期`；`200 {message:"邮箱验证成功"}`。
- **POST /forgot-password**：body `{email}`；`400 请输入邮箱地址`；邮箱不存在 `200 {message:"如果该邮箱已注册，重置邮件将发送到您的邮箱"}`（不揭示存在性）；存在则写 `reset_password` 令牌后发信；`503` 桩文案。操作日志只记脱敏邮箱（`x***@domain`）。
- **POST /reset-password**：body `{token, newPassword}`；`400 请提供重置令牌` / 新密码策略文案（前缀「新」）/ `重置令牌无效或已过期`（含并发已消费）。成功改密 + 撤销该用户全部会话，`200 {message:"密码重置成功，请使用新密码登录"}`。
- **GET /status**：`200 {email, emailVerified}`；`404 用户不存在`。

---

## 25. Upload — 实现：`worker/src/routes/upload.js`（R2 存储）

> **URL 契约变化（有意为之）**：旧栈返回 `/uploads/avatars/<file>`（express.static 直出）；新栈统一返回 **`/api/upload/file/<kind>/<file>`**（kind = `avatar` | `audio`，本路由 R2 直出，公开访问对齐旧栈 `/uploads` 不要求登录）。url 是服务端下发值，前端存什么用什么，零改动成立。不建 `/uploads/*` 静态路由。
> 安全员：扩展名由服务端常量表映射（永不取用户文件名扩展名）；存储键 `<kind>/<userId>-<ts>-<rand>.<ext>` 无用户可控片段；**魔数判型**（声明 mimetype 可伪造，落 R2 前读文件头实证，不同族即拒收）；`GET /file` 的 kind 白名单 + filename 严格字符集。

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/upload/avatar` | JWT | 上传头像（multipart 字段 `avatar`；jpg/png/webp/gif ≤5MB） |
| POST | `/api/upload/audio` | JWT | 上传音频（multipart 字段 `audio`；mp3/wav/ogg/m4a ≤10MB） |
| GET | `/api/upload/file/:kind/:filename` | 公开 | R2 直出文件 |
| DELETE | `/api/upload/:id` | JWT | 删除文件（属主校验；R2 删对象 + DB 软删） |

- **POST /avatar**：`400` 文案：`请选择要上传的头像文件` / `上传字段名必须为 avatar` / `仅支持 JPG、PNG、WebP、GIF 图片格式` / `头像文件大小不能超过 5MB` / `文件内容不是有效的图片`；R2 写失败 `500 文件存储失败，请稍后重试`。成功 `200 {success: true, url: "/api/upload/file/avatar/<file>"}`；副作用：联动清理旧头像对象、更新 `user_profiles.avatar_url`、写 `file_uploads` 行。
- **POST /audio**：附加 multipart 字段 `duration`（同旧栈 body.duration）。`400` 文案同上（音频版：`请选择要上传的音频文件` / `仅支持 MP3、WAV、OGG、M4A 音频格式` / `音频文件大小不能超过 10MB` / `文件内容不是有效的音频`）。成功 `200 {message:"音频上传成功", fileId, url, filename, size, mimeType, duration}`；DB 失败补偿回滚刚写入的 R2 对象。
- `GET /file/:kind/:filename`：kind 不在白名单或 filename 非法/对象不存在 → `404 {"error":"文件不存在"}`；命中则按存储时 `httpMetadata.contentType` 直出（缺省 `application/octet-stream`）。
- `DELETE /:id`：`400 无效的文件 ID`；`404 文件不存在或不属于当前用户`；`200 {message:"文件已删除", fileId}`。avatar 类型联动清空头像位；物理删除前以白名单正则断言 `file_path` 键形态（DB 行被污染时的纵深防御）。

---

## 26. Admin — 实现：`worker/src/routes/admin.js`（全路由 `JWT+Admin`）

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/admin/users` | JWT+Admin | 用户分页（每页固定 20；search/role 过滤） |
| GET | `/api/admin/users/:id` | JWT+Admin | 用户详情（显式列名，排除 password_hash/密钥等敏感列） |
| POST | `/api/admin/users/:id/ban` | JWT+Admin | 封禁（撤销该用户全部会话，立即生效） |
| POST | `/api/admin/users/:id/unban` | JWT+Admin | 解封 |
| DELETE | `/api/admin/users/:id` | JWT+Admin | 强制删号（FK 级联；admin_actions 先写后删） |
| GET | `/api/admin/stats` | JWT+Admin | 平台统计 |
| GET | `/api/admin/logs` | JWT+Admin | 全站操作日志（每页固定 50；action/userId 过滤） |

- `GET /users`：query `page` `search`（username/email LIKE）`role=user|admin`。`200 {users:[{id, username, email, role, emailVerified, createdAt, lastLoginAt, loginAttempts, lockedUntil, xp, level, streak}], total, page}`。
- `GET /users/:id`：`404 用户不存在`；同上键 + `nickname, avatarEmoji`，包在 `{user: {...}}`。
- **POST /users/:id/ban**：body `{reason?, days?(默认 30)}`；`400 不能封禁自己`。`200 {message:"用户已封禁"}`。（注：目标用户不存在时 UPDATE 零命中仍返回 200——沿旧栈行为，未做存在性校验。）
- **POST /users/:id/unban**：`200 {message:"用户已解封"}`。
- **DELETE /users/:id**：`400 不能删除自己的账号（请使用账户删除功能）`；`404 用户不存在`；`200 {message:"用户已删除"}`。
- `GET /stats`：`200 {totalUsers, adminUsers, newUsersThisWeek, activeUsersToday, activeUsersThisWeek, totalXPEarned, totalQuestionsAnswered}`。
- `GET /logs`：query `page` `action`（LIKE）`userId`。`200 {logs[], total, page}`。

---

## 27. Logs（操作日志）— 实现：`worker/src/routes/logs.js`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/logs` | JWT | 当前用户操作日志分页（每页固定 20） |

- query `page`。`200 {logs: [{action, detail, ip_address, created_at}], total, page}`（键为 SQL 原名 snake_case）。

---

## 有意差异备案（三件）

1. **reports 模块砍除**：旧栈 `/api/reports` 属于从未落地的 Pending 模块（服务层与迁移从未创建、前端零调用），worker/ 不移植、不建表——新栈不存在任何 reports 端点，请求一律落 `/api` 404 兜底。
2. **speaking 首次上线**：口语模块为迁移时首次挂载（详见 §23）；评估为本地规则降级，AI 语义评估待接入（评估表列已预留）。
3. **邮件为 Resend 降级桩**：未配置 `RESEND_TOKEN` 时 `/api/email/bind`、`/api/email/forgot-password` 返回 503 明确文案，DB 逻辑不受影响（详见 §24）。

另有两处契约级差异需前端知晓（均已在对应小节展开）：**上传 URL 形态** `/api/upload/file/<kind>/<file>`（§25）；**state 全量覆盖语义**（§3，客户端权威 + 边界钳制 + 空数组不清空 `studyDays`）。`/api/writing/templates` 与 `/api/listening/search` 沿旧栈决策砍除。

---

## 运维（Operations）

| 命令/配置 | 说明 |
|---|---|
| `npm run dev`（worker/） | 构建资产 + `wrangler dev` 本地开发（D1/R2 为本地模拟；secrets 用 `.dev.vars`） |
| `npm run build` | `node scripts/build-assets.js`：前端资产复制到 `dist/`（静态层白名单构建） |
| `npm run deploy` | 构建 + `wrangler deploy` |
| `npm run migrate:local` / `migrate:remote` | 应用 `worker/migrations/`（D1 版本化迁移，`wrangler d1 migrations apply english_learning`） |
| `npm test` | Jest（`worker/tests/`，含 D1 shim 契约测试） |
| `npx wrangler secret put <NAME>` | 配置 `JWT_SECRET` / `AES_ENCRYPTION_KEY` / `JWT_EXPIRY_SECONDS` / `RESEND_TOKEN` / `MAIL_FROM` / `APP_URL` 等 |
| 种子脚本 | `node scripts/seed-<module>.js`（games/grammar/listening/reading/vocabulary/writing，见 scripts/） |
| 绑定清单（wrangler.toml） | `DB`（D1 english_learning）、`UPLOADS`（R2 english-learning-uploads）、`ASSETS`（dist/）；`run_worker_first: ["/api/*"]` |
| TODO Block 12 | Workers Rate Limiting binding 替代旧 express-rate-limit（登录/AI/各模块 apiLimiter 额度） |

---

## 迁移前历史（旧栈简述）

2026-11 之前，后端为 **Express + MySQL（mysql2）**（`server/`，已冻结只读）：`server.js` 挂载 helmet/CORS/express-rate-limit/multer/requestLogger 等中间件，路由按 A/B 代管理（[A] Live 旧核心、[B] Ready/Pending 模块化路由、[X] Deleted 死代码），状态同步为单个大 MySQL 事务，文件上传落本地磁盘 `/uploads/`，邮件为控制台模拟桩。旧版 `docs/api-reference.md` 反映的就是该栈的端点状态（含历史上多次"已上线却仍列 Pending"的修正）。迁移后上述差异由本文档取代：路由移植自 server/ 并保持响应键名与错误文案逐字一致，事务改为 `d1.batch()` 原子组 + 乐观并发，上传改 R2，邮件改 Resend HTTP API；本文末尾不再保留旧栈逐端点清单，历史细节见 `docs/archive/` 与 `server/` 源码。
