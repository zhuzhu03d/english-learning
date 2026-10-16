# writing 模块上线切片（P1 切片 3）

- **日期**: 2026-10-15
- **上游**: `docs/plans/PLAN_20260919_next-slices.md` Slice 3（writing，:72-80 既定"契约修复 + AI 降级本地评分 + /templates 砍除"）；`PROGRESS.md:5-11`（"下一块 writing，入口 routes/writing.js:106 契约断裂"）
- **迁移号**: 019（实测 `server/migrations/` 现存 001-018，全目录 grep `writing|essay` 零命中——019 可用且 writing 无任何既有表）
- **可写边界**: 仅 `server/**` 与 `docs/plans/**`。`app.js/index.html/style.css/api.js/js/**/css/**/templates/**/data/**/tests/**`（仓库根 tests）有并行在途改动，严禁触碰；不执行任何 git 写操作（commit/stash 禁止，逐文件 add 纪律见 §9 供后续提交会话使用）。

---

## 1. 背景与在册缺陷（本切片全部销项）

现状：writing 路由已写好但**未挂载**（server.js:106 注释态），模块 100% 不可用；唯一能跑的端点是 POST /analyze（routes/writing.js:238，纯本地 TextAnalysis）。逐条缺陷与销项方式：

| # | 缺陷（现状行号） | 销项 |
|---|---|---|
| ① | 方法名错位必 500：/topics:30 调 `listTopics`、/history:160 调 `getEssayHistory`、/stats:178 调 `getUserStats`，service 实名 `getTopics`/`getEssays`/`getStats`（writing.service.js:14/213/258） | 路由与 service 双侧重写，方法名以 §5 契约为唯一准绳 |
| ② | /submit 契约断裂：`submitEssay` 返顶层 `essayId`（service:98-104），路由 :106 取 `result.data` 得 undefined，:109 `essayData.essayId` 必 TypeError → **INSERT+XP 已落库但响应 500** | service 改返 `{success, data:{essayId,…}}`，路由读 `result.data`（§5.3、§7.1 防回归测试） |
| ③ | 幻影表：路由 :53 `writing_templates`、:115/:185 `writing_essays`；service 的 `writing_topics`(:29)、`essays`(:76,123,156,186,226,271)、`essay_evaluations`(:130,186,233)——migrations 全目录无任何 writing/essay 建表（已实测 grep） | 迁移 019 建 `writing_topics` + `writing_essays`（§3）；`writing_templates` 不建、/templates 端点砍除（§4 决策 D3）；`essays`/`essay_evaluations` 表名废弃 |
| ④ | 幻影方法：路由 :111/:217 调 `AIService.evaluateWriting`，ai.service.js 八个方法（:16/:64/:100/:148/:173/:222/:271/:299，已实测）无此名 → /evaluate 必 500；/submit 内被 :130 catch 吞 | AI 评估降级为本地规则评估器 `utils/essay-evaluator.js`（§6，既定决策），路由不再 require ai.service |
| ⑤ | 死导入：:12 `PdfGenerator`、:14 `sanitizeInput` 全文件未用 | 重写时删除；`ai.service` 导入一并删除 |
| ⑥ | 口径漂移：getTopics 只认 difficulty/type 而路由传 level/category 被丢（service:22-27 vs 路由 :30-35）；service:40 `ORDER BY RAND()` 分页不可复现；:41/:238 LIMIT `?` 绑定违背内联惯例；service 吞错返 `{success:false}` 而 /topics:37、/history:167 不查 success → **DB 错返 200**；阈值 10/50000 字（service:64,67）vs 路由 20/10000（:81,84）；路由 :89 TextAnalysis 结果被 service:72 无视重算；`saveEvaluation`（essay_evaluations）与路由内联 UPDATE（writing_essays）两套评价 schema | §5 全部统一：level/category 过滤生效、ORDER BY 确定列、LIMIT/OFFSET parseInt 钳制内联、DB 错 throw 交 next(err)、阈值 20/10000 单一口径、服务端统一重算指标、评价单表化（列内嵌 writing_essays，无第二张评价表） |
| ⑦ | 前端 `js/utils/constants.js:246` `WRITING_AI_CORRECT: '/writing/ai-correct'` 无后端端点 | 新增 POST /ai-correct（与 /evaluate 同实现体的别名，§7） |

另记录不修（越界/超范围）：legacy 前端 app.js:6988-6992 过滤写死 easy/medium 与 select 三档不匹配、写作页 100% 本地——前端文件禁改，属 P2 接线；data/writing/writing-prompts.js:100 `promptCn` 缺开引号导致源文件无法 require——data/** 禁改，seed 内联时修复（§4 决策 D6）。

---

## 2. 目标与验收门禁

五件套一次交齐（对齐 docs/api-reference.md:87 "To bring a module online" 流程）：

1. `server/migrations/019_writing_schema.sql`：writing_topics + writing_essays 两表；
2. `server/scripts/seed-writing.js` + `package.json` `seed:writing`：灌 20 条题目；
3. `server/utils/essay-evaluator.js`（新建）+ `server/services/writing.service.js`（整文件重写）；
4. `server/routes/writing.js`（整文件重写）+ `server/server.js` 取消注释挂载；
5. 三个 jest 测试文件 ≥10 用例（本计划 30 例）；`npm run migrate && npm run seed:writing && npm test && npm run lint` 全绿 + §8 冒烟 14 项全过。

**修前基线**（供冒烟对照）：/topics、/submit、/evaluate 修前均必 500（缺陷①②④）；挂载前全部 404（server.js:106 注释 + server.js:127 API 404 兜底）。

---

## 3. 迁移 019（全文，新建 `server/migrations/019_writing_schema.sql`）

```sql
-- 019_writing_schema.sql — writing 模块上线（P1 切片 3）
-- 表结构由 server/routes/writing.js 的既有 SQL 与前端期望契约反推
-- （docs/plans/PLAN_20261015_writing-slice.md §3/§5/§7）：
--   writing_topics：题目内容表，seed:writing 灌 20 条（源 data/writing/writing-prompts.js，
--     该源文件 :100 有语法错误无法 require，内容经 seed 内联，源文件不动）。
--   writing_essays：用户作文表。评价列内嵌本表（score/grammar_score/vocabulary_score/
--     content_score/structure_score/feedback_summary/detailed_feedback/status/evaluated_at，
--     与 routes/writing.js:115 既有 UPDATE 列完全一致），不再建独立评价表——
--     旧 service 的 essay_evaluations（writing.service.js:130）双评价 schema 是在册缺陷⑥。
-- 表名统一裁决：旧 service 的 essays/writing_topics（writing.service.js:76,29）与旧路由的
--   writing_essays/writing_templates（writing.js:115,53）两套并存，按本切片统一为
--   writing_topics + writing_essays；writing_templates 不建（无内容源，/templates 端点随
--   切片砍除，PLAN_20260919:80 既定；js/utils/constants.js:248 的引用今日同为 404，行为不变）。
-- type 归并：数据源 11 种原始 type 归并为枚举 essay/email/story/summary/opinion
--   （原始值经 seed 存入 tags JSON 保溯源，见 §4）。
-- level 存 CEFR 六档（数据源现仅 A1/A2/B1/B2 各 5 条，C1/C2 无内容源，列先行）；
--   difficulty 由 level 推导 A*=1 B*=2 C*=3（018 listening 同口径）。
-- 上游裁决翻转（supersede）：PLAN_20260919:74-75「以 service 模型为准建表：writing_topics /
--   essays / essay_evaluations」与 :76「:106 改读顶层 essayId」两方向均由本计划推翻——
--   表模型改为 writing_topics + writing_essays 两表（评价列内嵌），契约修复方向改为
--   service 返 {success, data:{essayId}}、路由 201 读 result.data（而非改 service 为顶层
--   essayId）；PROGRESS.md:89 同句「以 service 模型为准」一并作废。以本节 DDL + §5 为准绳。
-- 列宽口径：除 sample_essay（TEXT，范文为 500 字限制唯一豁免列）外，
--   全部字符串内容字段 ≤500 字符（sampleAnswer 实测最长 3205 字符 @write-017，本轮 node 实测）。

CREATE TABLE IF NOT EXISTS writing_topics (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source_id VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  level VARCHAR(10) NOT NULL,
  difficulty TINYINT UNSIGNED NOT NULL DEFAULT 1,
  type ENUM('essay','email','story','summary','opinion') NOT NULL DEFAULT 'essay',
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  source VARCHAR(100) NOT NULL DEFAULT '自制',
  tags TEXT DEFAULT NULL,
  prompt_text TEXT NOT NULL,
  prompt_cn TEXT DEFAULT NULL,
  word_limit_min SMALLINT UNSIGNED NOT NULL DEFAULT 50,
  word_limit_max SMALLINT UNSIGNED NOT NULL DEFAULT 200,
  tips TEXT DEFAULT NULL,
  sample_essay TEXT DEFAULT NULL,
  vocabulary TEXT DEFAULT NULL,
  scoring_criteria TEXT DEFAULT NULL,
  is_active TINYINT UNSIGNED NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_writing_topics_source_id (source_id),
  INDEX idx_writing_topics_level (level),
  INDEX idx_writing_topics_type (type),
  INDEX idx_writing_topics_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS writing_essays (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  topic_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  word_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  sentence_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  paragraph_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  time_spent INT UNSIGNED NOT NULL DEFAULT 0,
  type ENUM('essay','email','story','summary','opinion') NOT NULL DEFAULT 'essay',
  status ENUM('submitted','evaluated') NOT NULL DEFAULT 'submitted',
  score TINYINT UNSIGNED DEFAULT NULL,
  grammar_score TINYINT UNSIGNED DEFAULT NULL,
  vocabulary_score TINYINT UNSIGNED DEFAULT NULL,
  content_score TINYINT UNSIGNED DEFAULT NULL,
  structure_score TINYINT UNSIGNED DEFAULT NULL,
  feedback_summary VARCHAR(1000) DEFAULT NULL,
  detailed_feedback TEXT DEFAULT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  evaluated_at DATETIME DEFAULT NULL,
  INDEX idx_writing_essays_user_date (user_id, submitted_at),
  INDEX idx_writing_essays_user_status (user_id, status),
  INDEX idx_writing_essays_topic (topic_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES writing_topics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

要点核对：头注"表结构由路由 SQL 反推"（018:2 惯例）；`CREATE TABLE IF NOT EXISTS` + `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY`（018:12-13）；每表 `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`（018:27）；`UNIQUE KEY uk_*`/`INDEX idx_*`（018:50,24）；FK `ON DELETE CASCADE`（018:79-80）；`created_at DEFAULT CURRENT_TIMESTAMP`（018:23）。JSON 落 TEXT 列（tips/tags/vocabulary/scoring_criteria/detailed_feedback），与 018 的 `dialogue_lines TEXT` 存 JSON 同款。topic_id 冗余 `type` 列（自 topic 反范式），history 按 type 过滤免 JOIN。migrate.js 按文件名升序、以文件名在 schema_migrations 记账（migrate.js:139-141,169），`npm run migrate` 与启动自动执行（server.js:148-154）均无需改动。

---

## 4. seed 设计（新建 `server/scripts/seed-writing.js` + `package.json` 加 npm script）

### 4.1 决策记录（实现前必读）

| # | 决策 | 依据 |
|---|---|---|
| D1 | 内容**内联** `ITEMS` 数组（20 条），不 require 源文件 | 源文件 writing-prompts.js:100 `promptCn:` 缺开引号无法 require（已实测 node 解析失败）；seed-listening.js:2-3 同款先例 |
| D2 | 内联时**顺手修复 write-004 的 promptCn 引号**；`data/**` 源文件不动 | 禁改边界；seed-listening.js:3 "无导出，按计划内联" 同款 |
| D3 | `/templates` 端点砍除、不建 writing_templates 表 | 无内容源（data/writing 仅有 prompts）；PLAN_20260919:80 既定"砍除后无 500" |
| D4 | type 归并映射：`descriptive/analytical/argumentative/explanatory/procedural/reflective→essay`；`narrative/imaginative→story`；`letter/formal letter→email`；`opinion→opinion`（summary 枚举保留、暂无来源）。原始 type 存 `tags` JSON 首元素 | 数据源实测 11 种（descriptive×6 narrative×3 analytical×2 argumentative×2 其余各1），letter 与 formal letter 近重复；归并到 writing.service.js:25 既有枚举 |
| D5 | `source:'自制'`、`tags:[原始type]` 由 seed 补齐 | docs/数据规范.md:19-20 公共元数据要求 source/tags，数据源缺 |
| D6 | 范文词数偏离**不修文、不校验**：9/20 样文词数偏离声明区间（write-006/007/009/010/011 偏少、017-020 超出）——范文仅参考，seed 校验不断言 sample_essay 词数，头注记录偏离清单 | 改文即篡内容、缩文损质量；校验收紧留 P2 |
| D7 | C1/C2 空缺**不在本切片新造内容**，level 列枚举先行 | 内容新造超出上线切片范围 |
| D8 | difficulty = level 推导：A1/A2=1，B1/B2=2，C1/C2=3 | seed-listening.js:105-110 同函数口径 |
| D9 | 幂等：先 `DELETE FROM writing_essays`（子表）再 `DELETE FROM writing_topics`（父表），再 INSERT；计数输出 `'[seed] topics: 20'` + `'[seed] done'`；失败 `process.exit(1)` | seed-listening.js:36-43,96-102 同款 |

### 4.2 脚本骨架（与 seed-listening.js 逐段同构）

```
头注：来源/语法错误说明/幂等（仅种子环境，FK CASCADE 连带清用户作文）/口径（type 映射表、
      difficulty 推导、sample_essay 唯一 TEXT 豁免、9/20 样文词数偏离记录、C1/C2 空缺）
'use strict'; require('dotenv').config(); var pool = require('../config/database');
var ITEMS = [ /* 20 条，字段与源同构：id/title/level/type(原始)/category/prompt/promptCn/
               wordCount{min,max}/tips[3]/sampleAnswer/vocabulary[{word,meaning}]/scoringCriteria{} */ ];
async function seed() {
  // DELETE 子表→父表；逐条 INSERT writing_topics：
  //   source_id=item.id, level, difficulty=levelToDifficulty(level),
  //   type=canonicalType(item.type), category=item.category||'general',
  //   source='自制', tags=JSON.stringify([item.type]),
  //   prompt_text=item.prompt, prompt_cn=item.promptCn||null,
  //   word_limit_min/max=item.wordCount.min/max,
  //   tips=JSON.stringify(item.tips), sample_essay=item.sampleAnswer,
  //   vocabulary=JSON.stringify(item.vocabulary), scoring_criteria=JSON.stringify(item.scoringCriteria)
  // 每条先跑 assertItem(item)：必填字段非空；除 sampleAnswer 外字符串字段 ≤500 字符；
  //   另按 DDL 列界断言 title ≤200、source_id ≤50、category ≤50（越界直插必 500，seed 层拦截）
  console.log('[seed] topics: ' + count); console.log('[seed] done'); process.exit(0);
  // catch: console.error('[seed] error:', err.message); process.exit(1);
}
```

### 4.3 package.json（修改一处）

`server/package.json:14` `"seed:listening"` 行后新增：`"seed:writing": "node scripts/seed-writing.js",`

---

## 5. service 契约（`server/services/writing.service.js` 整文件重写 + `server/utils/essay-evaluator.js` 新建）

总纲（listening.service.js:4-13 先例照抄）：对象字面量 + `module.exports`；返 `{success, data}` 或 `{success:false, notFound?, message}`；**DB 错一律 `console.error` + `throw`** 交路由 next(err)（废除旧 service :50-53/:106-109 吞错返 200 的模式）；LIMIT/OFFSET 一律 `clampInt` 后**内联进 SQL 字符串**（mysql2 execute 数字绑定 LIMIT 报 ER_WRONG_ARGUMENTS，listening.service.js:12-13）；排序列/枚举白名单；XP 只走 `XpService.award(userId, amount)` 且在事务外（listening.service.js:336-338）。模块级私有 helper：`clampInt(value,min,max,fallback)`、`parseJsonField(text,fallback)`（listening.service.js:19-35 原样复制）。**事务执行器钉死：事务内一律 `conn.query`，禁用 `conn.execute`**——listening 先例事务内全部 conn.query（listening.service.js:280,325,327），且 §8.1 照抄的 createMockConn（listening.service.test.js:34-42）只 mock 了 query；B 线若写 conn.execute，C 线照抄的 mock 直接塌。

模块级常量：

```js
var TOPIC_TYPES = ['essay', 'email', 'story', 'summary', 'opinion'];
var ESSAY_STATUSES = ['submitted', 'evaluated'];
var LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
var LEVEL_ALIASES = { beginner: ['A1', 'A2'], intermediate: ['B1', 'B2'], advanced: ['C1', 'C2'] };
var MIN_CONTENT_LENGTH = 20;    // 与路由同常数（销缺陷⑥阈值漂移：废 service 的 10/50000）
var MAX_CONTENT_LENGTH = 10000;
```

### 5.1 `async getTopics(options)` → `{ topics, pagination }`（无 success 包裹，listening listDialogues 同款；列表端点路由直接 `res.json(result)`）

- options `{ page, limit, level, category, type, difficulty }`；`page=clampInt(page,1,1e5,1)`、`limit=clampInt(limit,1,50,20)`
- level 过滤：`LEVELS` 直认；`LEVEL_ALIASES` 别名翻译为 `level IN ('A1','A2')`（legacy 前端 select 三档 beginner/intermediate/advanced 直用）；两者之外丢弃该过滤（listening.service.js:101-115 白名单手法）
- type 过滤仅认 `TOPIC_TYPES`；difficulty 仅认 1-3 整数；category 原样绑定
- 固定 WHERE `wt.is_active = 1`；固定 `ORDER BY wt.level ASC, wt.id ASC`（**销毁 `ORDER BY RAND()`**，分页可复现）
- COUNT + SELECT 两条 `pool.query`；SELECT 列：`id, source_id, title, level, difficulty, type, category, word_limit_min, word_limit_max, LEFT(prompt_text, 200) AS prompt_text`（列表不下发 sample_essay/tips 等大列）
- 返回 `{ topics: rows, pagination: { page, limit, total, totalPages } }`

### 5.2 `async getTopicDetail(topicId)` → `{ success, data }` | `{ success:false, notFound:true, message:'写作题目不存在' }`

- SELECT `*` FROM writing_topics WHERE id=?；JSON 列 tips/tags/vocabulary/scoring_criteria 经 `parseJsonField` 还原；data 含 `sample_essay`（详情页学习参考；题目答案保护不适用——范文即课程内容）
- 不存在 → notFound 形态（listening getDialogueDetail:107-109 同款）

### 5.3 `async submitEssay(userId, payload)` → `{ success, data }` | `{ success:false, notFound?, message }`

- payload `{ topicId, title, content, timeSpent, type, autoEvaluate }`
- 校验（service 权威，与路由同常数双保险）：`content` trim 后长度 `< 20` → `{success:false, message:'作文内容不能少于 20 个字符'}`；`> 10000` → 同形态。**校验失败零 SQL**
- 输入钳制（堵 500 路径，落库前）：`timeSpent = clampInt(payload.timeSpent, 0, 86400, 0)`（listening.service.js:317 先例——客户端可控负数直插 INT UNSIGNED 列必 500）；`title = String(payload.title || '').trim().slice(0, 200)`（VARCHAR(200) 列界）
- 事务（`pool.getConnection` → beginTransaction，listening submitAnswers:270-358 同款）：
  1. `SELECT id, type, word_limit_min, word_limit_max FROM writing_topics WHERE id = ?` → 空则 **rollback + notFound**（`message:'写作题目不存在'`，不发 XP）
  2. 服务端以 `TextAnalysis.analyze(content)` 统一重算 `wordCount/sentenceCount/paragraphCount`（**不信任客户端 wordCount**；路由的 :89 预分析删除，销缺陷⑥重算漂移）
  3. `INSERT INTO writing_essays (user_id, topic_id, title, content, word_count, sentence_count, paragraph_count, time_spent, type, status, submitted_at) VALUES (?,?,?,?,?,?,?,?,?,'submitted',NOW())`；essay type 口径：`TOPIC_TYPES.includes(payload.type) ? payload.type : topic.type`
  4. commit
- 事务外 XP 基础分：`min(20, floor(wordCount/20))`（保留旧 service:95 口径）→ `XpService.award`
- `autoEvaluate !== false` 时评估：调 `EssayEvaluator.evaluateEssay(content, analysis, { minWords: topic.word_limit_min, maxWords: topic.word_limit_max })` → `UPDATE writing_essays SET score=?, grammar_score=?, vocabulary_score=?, content_score=?, structure_score=?, feedback_summary=?, detailed_feedback=?, status='evaluated', evaluated_at=NOW() WHERE id=?`（列名与旧路由 :115 完全一致）；事务外奖励 XP `floor(score/10)` → `XpService.award`
- **评估器抛错不回滚提交**：try/catch 仅包评估段，落 `console.error`；作文保留 `status='submitted'`，响应 `evaluation:null`（与旧 :130-132 的差别：旧处吞的是"不存在的 AI 方法"，新处兜底的是纯函数之外的真实异常）
- **返回 data（销缺陷②的契约本体）**：

```js
{ success: true, data: {
    essayId: insertId,            // 路由读 result.data.essayId —— 防回归测试钉死
    status: 'evaluated' | 'submitted',
    wordCount: n,                 // 服务端重算值
    score: n | null,
    evaluation: { score, dimensions:{grammar,vocabulary,content,structure},
                  feedbackSummary, detailedFeedback } | null,
    textAnalysis: analysis,
    xpEarned: baseXp, evaluationXpEarned: bonusXp | 0,
    message: '作文已提交' | '作文已提交并完成评分'
} }
```

### 5.4 `async evaluateText(text, options)` → `{ success, data }`（POST /evaluate 与 /ai-correct 共用实现体）

- 纯本地无 DB：`TextAnalysis.analyze(text)` + `EssayEvaluator.evaluateEssay(text, analysis, options)`（options `{level,minWords,maxWords,type}` 全可缺省，缺省 minWords=50/maxWords=200）
- 返回 `{ success: true, data: { evaluation, textAnalysis, estimatedCEFR: analysis.estimatedCEFR } }`（与旧 /evaluate :224-229 响应键位对齐）

### 5.5 `async getEssayDetail(userId, essayId)` → `{ success, data }` | notFound（`message:'作文不存在'`）

- `SELECT * FROM writing_essays WHERE id = ? AND user_id = ?`（归属校验，他人作文 404）；`detailed_feedback` 经 `parseJsonField` 还原

### 5.6 `async getEssays(userId, options)` → `{ essays, pagination }`

- options `{ page, limit, status, type }`；`status` 仅认 `ESSAY_STATUSES`、`type` 仅认 `TOPIC_TYPES`，非法值丢弃过滤；`limit=clampInt(limit,1,50,10)`
- SELECT `id, topic_id, title, type, status, score, word_count, time_spent, feedback_summary, submitted_at, evaluated_at`（**列表不下发 content 大字段**）；WHERE `user_id = ?` + 可选过滤；固定 `ORDER BY submitted_at DESC`；COUNT + SELECT 两查询

### 5.7 `async getStats(userId)` → `{ success, data }`

- 两条查询：聚合 `SELECT COUNT(*) AS totalEssays, SUM(CASE WHEN status='evaluated' THEN 1 ELSE 0 END) AS evaluatedCount, ROUND(AVG(word_count), 0) AS avgWordCount, SUM(word_count) AS totalWords, ROUND(AVG(score), 1) AS avgScore, MAX(score) AS bestScore, SUM(time_spent) AS totalTimeSpent, COUNT(DISTINCT DATE(submitted_at)) AS activeDays, (近 30 天子查询) AS recentCount FROM writing_essays WHERE user_id = ?`（旧 service:260-273 口径迁新表名；**SQL 别名即响应键名，全部 camelCase，B 线照抄本行**）+ `cefrDistribution`（旧路由 :185 的 CASE WHEN score>=90 'C2' >=80 'C1' >=70 'B2' >=60 'B1' >=50 'A2' ELSE 'A1'，`status='evaluated' AND score IS NOT NULL`，GROUP BY + FIELD 排序，**SQL 原样迁入 service**，销缺陷①）
- data **恰十键**（camelCase）：`totalEssays / evaluatedCount / avgWordCount / totalWords / avgScore / bestScore / totalTimeSpent / activeDays / recentCount / cefrDistribution`——测试 #14 用 `Object.keys(...).sort()` 逐键 `toEqual` 钉死，防键名漂移；路由 `res.json(result.data)`

---

## 6. 本地规则评估器（新建 `server/utils/essay-evaluator.js`）

既定决策：AI 评估降级为本地规则实现，**不依赖 AIService**（缺陷④；PLAN_20260919:75 "AI 降级本地评分"）。纯函数、无 DB、无随机无时间 → 同输入必同输出（可单测钉死）。speaking 切片"pending_evaluation 无 AI 管线兜底（本地打分是唯一通路）"（PLAN_20260919:94）同理适用于本模块，记为已知限制。

```js
/**
 * evaluateEssay(content, analysis, options) — 纯函数
 * @param {string} content
 * @param {Object} analysis - TextAnalysis.analyze(content) 的结果（调用方已算好，避免重复计算）
 * @param {Object} options - { minWords=50, maxWords=200 }（来自 topic，standalone 时缺省）
 * @returns {Object} {
 *   score,               // 0-100 整数
 *   dimensions,          // { grammar, vocabulary, content, structure } 各 0-100 整数
 *   feedbackSummary,     // 中文一句话
 *   detailedFeedback,    // { strengths:[], weaknesses:[], suggestions:[], estimatedCEFR }
 *   estimatedCEFR        // analysis.estimatedCEFR 透传
 * }
 */
```

评分公式（权重：grammar 0.30 / vocabulary 0.25 / content 0.25 / structure 0.20；各维度先算再 `Math.max(min, Math.min(max, v))` 钳制）：

| 维度 | 规则（自上而下累加后钳制） |
|---|---|
| content | `words=analysis.wordCount, min=options.minWords, max=options.maxWords`。words < ⌈min/2⌉ → `round(words/min*100)`；⌈min/2⌉ ≤ words < min → `50 + round((words-min/2)/(min/2)*30)`；min ≤ words ≤ max → `85 + (paragraphCount≥2 ? 8 : 0) + (avgSentenceLength 在 8..25 ? 7 : 0)`；words > max → `max(60, 95 - round((words-max)/max*40))`。钳 0..100 |
| grammar | base 75；相邻重复词（`/\b(\w+)\s+\1\b/gi`，如 "the the"）每个 −8（至多 −24）；无句末标点句子占比 > 0 → −`round(占比*20)`；存在小写开头的句子 −5；`TextAnalysis.detectComplexityMarkers(content).score` ≥3 → +8、≥5 → +12；avgSentenceLength > 35 → −8。钳 30..100 |
| vocabulary | base 按 `analysis.typeTokenRatio`（0-100）：≥65→92、55-64→85、45-54→75、35-44→65、<35→55；`uniqueWords ≥ 80` → +5；`avgWordLength ≥ 5` → +3；`extractVocabulary` 首词频次占比 > 15% → −5（用词过度）。钳 30..100 |
| structure | base 55；paragraphCount ≥2 → +15、≥3 → +20（取大）；连接词命中（固定清单 first/second/third/finally/however/therefore/moreover/furthermore/in addition/for example/for instance/in conclusion/on the other hand/because/although）每个 +4 至多 +20。钳 30..100 |
| score | `round(grammar*0.30 + vocabulary*0.25 + content*0.25 + structure*0.20)` |
| feedbackSummary | 中文模板：`'作文已评分：'+score+'/100。亮点在'+{grammar:'语法',vocabulary:'词汇',content:'内容',structure:'结构'}[最强维度]+'；建议加强'+[最弱维度]+'。'` + 字数评语（words<min → `'当前 '+words+' 词，未达到建议下限 '+min+' 词。'`；words>max → 超上限；否则 `'字数 '+words+' 词符合要求（'+min+'-'+max+'）。'`） |
| detailedFeedback | strengths/weaknesses/suggestions：按维度阈值生成中文条目（如 grammar≥85 → strengths 加"句式与语法运用较为规范"；<60 → weaknesses + suggestions 各一条）。estimatedCEFR 透传 |

导出形态：`module.exports = { evaluateEssay: evaluateEssay };`（对象导出，测试可 jest.spyOn）。`server/routes/writing.js` 与 `server/services/writing.service.js` 均不再 require `ai.service`。

---

## 7. 路由清单（`server/routes/writing.js` 整文件重写）+ 挂载

中间件：`router.use(apiLimiter)`（保留 :18）；全部端点 `authenticateToken`；/evaluate 与 /ai-correct 追加 `aiLimiter`（保留 :199 既有用法；rateLimiter.js:54/91 两导出已实测存在）。删除导入：`ai.service`、`pdf-generator`、`sanitizer`（缺陷④⑤）；`TextAnalysis` 仅 /analyze 保留使用。错误体统一 `{ error }`（既有惯例）；service 异常走 `next(err)` 由全局 errorHandler 兜底——**DB 错不再返 200**。

| Method & Path | 请求 | 响应/状态码 | 实现 |
|---|---|---|---|
| GET `/api/writing/topics` | query: `page,limit,level(CEFR 或 beginner/intermediate/advanced),category,type,difficulty` | 200 `{ topics, pagination }` | `WritingService.getTopics(options)`；路由只解析参数不查 success（列表无包裹） |
| GET `/api/writing/topics/:id` | path id | 200 data（含 sample_essay）/ 404 `{error}` / 400（id 非法） | `getTopicDetail`；`!result.success → res.status(404).json({error: result.message})`（listening:57-60 同款） |
| POST `/api/writing/submit` | body: `topicId*, title, content*, timeSpent, type, autoEvaluate(默认 true)` | **201** `{ essayId, status, wordCount, score, evaluation, textAnalysis, xpEarned, evaluationXpEarned, message }` / 400（缺 topicId、content <20 或 >10000 字符，沿用 :78-86 文案）/ 404（topic 不存在） | 校验 → `submitEssay(req.userId, payload)`；`!result.success → res.status(result.notFound ? 404 : 400).json({ error: result.message })`；成功 **`res.status(201).json(result.data)`**——缺陷② :106 `result.data` 契约断裂的修复点，data.essayId 必有值 |
| POST `/api/writing/evaluate` | body: `text*(20..10000), topicId?, level?, type?` | 200 `{ success, evaluation, textAnalysis, estimatedCEFR }` / 400 | `evaluateText`；aiLimiter；不再调 AIService（缺陷④）。响应为 service data **解包**：`var d = result.data; res.json({ success: true, evaluation: d.evaluation, textAnalysis: d.textAnalysis, estimatedCEFR: d.estimatedCEFR })`——/ai-correct 与本行共用同一 handler 函数 |
| POST `/api/writing/ai-correct` | 同 /evaluate | 同 /evaluate | **新增别名**（缺陷⑦ constants.js:246），handler 与 /evaluate 共用同一函数 |
| POST `/api/writing/analyze` | body: `text*(≥10)` | 200 `{ success, analysis, complexityMarkers, topVocabulary }` | **原样保留** :238-259（今日唯一可用端点，契约零变更，冒烟回归项） |
| GET `/api/writing/history` | query: `page,limit,status,type` | 200 `{ essays, pagination }` | `getEssays`；`limit<1||>30 → 10`（保留 :158 钳制） |
| GET `/api/writing/history/:id` | path id | 200 data / 404 / 400 | `getEssayDetail`（新增详情端点，service 既有能力补路由出口） |
| GET `/api/writing/stats` | — | 200 `{ totalEssays, …, cefrDistribution }` | `getStats`；`res.json(result.data)`；路由内联 CEFR SQL（:184-188）**删除**（迁入 service，销缺陷①:178） |
| ~~GET `/templates`~~ | — | **404**（端点砍除，非 500） | 决策 D3；constants.js:248 引用今日同样 404，行为不变 |

### server.js 挂载（`server/server.js:106` 一行改动）

```js
// P1 切片：writing 模块上线（019_writing_schema + seed-writing + 契约修复 + AI 降级本地规则评估）
app.use('/api/writing', authenticateToken, require('./routes/writing'));
```

（替换现有注释行 `// app.use('/api/writing', …)`，'P1 切片：' 注释风格与 :98-105 一致；speaking 行 :107 不动。）

---

## 8. 测试清单（30 例 ≥10；范式照抄现有 tests）

### 8.1 `server/tests/writing.service.test.js`（新建，14 例；范式 = listening.service.test.js）

setup 逐行照抄 listening.service.test.js:14-64：`jest.mock('../config/database')` 返 `execute/query/getConnection` 三个 jest.fn；`jest.mock('../services/xp.service')` 返 `{ award: jest.fn() }`；`ok(rows)=[rows,[]]`；`createMockConn()`（只有 query——事务内一律 conn.query，见 §5 总纲钉死）；`expectPlaceholderParity`。

| # | 用例 | 断言要点 |
|---|---|---|
| 1 | getTopics 分页结构 + LIMIT/OFFSET 内联 | `sql` 含 `LIMIT 20 OFFSET 20` 且**不含** `LIMIT ?`；**不含** `ORDER BY RAND()`（防回归）；含 `ORDER BY wt.level ASC, wt.id ASC`；pagination 四键 |
| 2 | level 别名与白名单 | `level:'beginner'` → SQL 含 `level IN ('A1','A2')`；`level:'Z9'` → 不含 level 条件；`type:'hack'` → 不含 type 条件 |
| 3 | getTopicDetail notFound | `{success:false, notFound:true}` |
| 4 | getTopicDetail JSON 列还原 | tips/vocabulary/scoring_criteria parse 成对象；data 含 sample_essay |
| 5 | **getEssayDetail 归属校验** | mock 返 `ok([])`（他人作文/不存在同走空集）→ `{success:false, notFound:true}`；SQL 含 `user_id = ?` 且 params 顺序 `[essayId, userId]`（WHERE id 在前 user_id 在后）——安全用例，销评审应修⑤ |
| 6 | submitEssay 成功落库 | INSERT 参数含服务端重算 word_count（构造 content 词数≠payload.wordCount 证明重算）；status 'submitted' 字面量在 SQL 中 |
| 7 | submitEssay 返回 data.essayId | `result.data.essayId === insertId` 且为 number（**缺陷② :106 契约断裂防回归**） |
| 8 | XP 基础分口径 | `XpService.award` 以 `(userId, min(20, floor(words/20)))` 调用恰一次（autoEvaluate=false） |
| 9 | autoEvaluate=true 全链 | UPDATE 含 score/grammar_score/vocabulary_score/content_score/structure_score/feedback_summary/detailed_feedback/status='evaluated'/evaluated_at；detailed_feedback 参数 `JSON.stringify` 可还原；bonus XP=`floor(score/10)` 第二次 award；commit+release |
| 10 | topic 不存在 | notFound + rollback + commit 未调 + **award 未调** |
| 11 | 内容 <20 字符 | `{success:false, message:…}` 且 pool.query/execute **零调用**（service 校验先于 SQL） |
| 12 | 评估器抛错不回滚提交 | `jest.spyOn(EssayEvaluator,'evaluateEssay').mockImplementationOnce(throw)` → success 仍 true、evaluation null、status 'submitted'、仅 base XP |
| 13 | getEssays 过滤与分页 | status='evaluated'/type 白名单进 SQL；`ORDER BY e.submitted_at DESC`；`LIMIT 10 OFFSET 0` 内联；SELECT 不含 `content` 列 |
| 14 | getStats 十键钉死 + expectPlaceholderParity | `Object.keys(result.data).sort())` `toEqual` 恰为 `['activeDays','avgScore','avgWordCount','bestScore','cefrDistribution','evaluatedCount','recentCount','totalEssays','totalTimeSpent','totalWords']`（十键逐键，防 §5.7 键名漂移）；事务内全部 (sql,params) 占位符数对齐 |

### 8.2 `server/tests/essay-evaluator.test.js`（新建，7 例；纯函数无 mock）

| # | 用例 | 断言要点 |
|---|---|---|
| 15 | 值域 | score 与 4 维度均为 0-100 整数 |
| 16 | content 单调性 | 达标词数作文 content 分 > 过短作文 content 分 |
| 17 | 重复词惩罚 | 含 "the the" 文 grammar 分 < 干净同文 |
| 18 | 连接词增益 | 含 however/therefore/in conclusion 文 structure 分 > 裸文 |
| 19 | 反馈形态 | feedbackSummary 非空且含中文；detailedFeedback.strengths/weaknesses/suggestions 为数组 |
| 20 | 确定性 | 同输入两次调用 `toEqual` 全等（无随机无时间） |
| 21 | 缺省 options | 不传 options 不抛错，按 minWords=50/maxWords=200 计算 |

### 8.3 `server/tests/writing.route.test.js`（新建，9 例；范式 = achievements.route.test.js:18-61：`jest.mock('../config/database')` + **`jest.mock('../middleware/authMiddleware')` 透传注入 `req.userId=7`** + supertest buildApp）

本文件 `jest.mock('../services/writing.service')`（路由层只测 HTTP 契约映射，service 逻辑已由 8.1 覆盖）：

| # | 用例 | 断言要点 |
|---|---|---|
| 22 | POST /submit 成功映射 | service mock 返 `{success:true, data:{essayId:42,…}}` → **201** 且 `res.body.essayId === 42`（**缺陷②修复防回归：读的是 result.data**） |
| 23 | POST /submit notFound → 404 | `{success:false, notFound:true, message}` → 404 `{error: message}` |
| 24 | POST /submit 校验短路 | content='short' → 400 且 **service mock 零调用** |
| 25 | GET /topics 参数透传 | query level/type/page/limit 原样进 options；200 `{topics, pagination}` 直通 |
| 26 | GET /stats 解包 | service 返 `{success:true, data:{…, cefrDistribution:[…]}}` → `res.body` **就是** data（不是 `{success,data}` 包裹） |
| 27 | /ai-correct 与 /evaluate 同形 | 同一 text 两端点均 200 且响应键集相同 `{success, evaluation, textAnalysis, estimatedCEFR}` |
| 28 | GET /templates → 404 | 砍除防回归（404 而非 500，PLAN_20260919:80 冒烟预期） |
| 29 | **GET /history 映射** | query page/limit/status/type 原样进 `getEssays` options；mock 返 `{essays:[…], pagination:{…}}` → 200 直通（**缺陷① :160 getEssayHistory 错位防回归**——history 家族此前零自动化覆盖） |
| 30 | **GET /history/:id 映射** | mock notFound 形态 → 404 `{error: message}`；正常形态 → 200 data（**:160 同族防回归**） |

---

## 9. 冒烟脚本设计（起服后 curl 清单；修前/修后对照）

**前置 A——端口（必做，否则 14 项全灭）**：实测 `netstat -ano | findstr :3000` → `0.0.0.0:3000 ... LISTENING 19976`（本机当前有旧进程占 3000），且 `server/.env:2` 为 `PORT=3000`——直接 `npm start` 必 EADDRINUSE。两种处置择一：

- **覆盖端口起服**（推荐；已实测 dotenv 不覆盖 shell 已设变量：`PORT=3100` 预设后 `require('dotenv').config()` 仍为 3100，未预设时才读 .env 的 3000；server.js:1 dotenv、:165 `process.env.PORT || 3000`）：
  - cmd：`cd server && set "PORT=3100" && npm start`
  - Git Bash：`cd server && PORT=3100 npm start`
  - 下列 curl 一律打 **3100**。
- 或先 `taskkill /PID <PID> /F` 杀旧进程再用 3000——旧进程加载的是改动前路由（路由 require 发生在启动时，server.js:97-119 形态），不能将就着冒烟新契约。

**前置 B——shell 声明**：下列「0) 取 token」为 **Git Bash 语法**（`$()` 命令替换）；本机默认 shell 是 cmd.exe，`$()` 是语法错误。cmd 用户改用第二块等价写法；两块之外的第 1-14 项 curl 本体两壳通用（cmd 下 `$AUTH` → `%AUTH%`，JSON body 内层双引号须转义为 `\"`）。

**前置 C**：`cd server && npm run migrate && npm run seed:writing`（起服时也会自动 migrate，server.js:148-154）。

```bash
# —— Git Bash —— 0) 取 token（register 直接返 {token}，routes/auth.js:55-59；重复执行换用户名或改用 /api/auth/login）
TOKEN=$(curl -s -X POST localhost:3100/api/auth/register -H 'Content-Type: application/json' \
  -d '{"username":"smoke_writing3","password":"Smoke1234"}' \
  | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>console.log(JSON.parse(d).token))")
AUTH="Authorization: Bearer $TOKEN"
# 用法示例：curl -s -H "$AUTH" localhost:3100/api/writing/topics
```

```cmd
:: —— cmd.exe 等价 —— 0) 取 token
curl -s -X POST localhost:3100/api/auth/register -H "Content-Type: application/json" -d "{\"username\":\"smoke_writing3\",\"password\":\"Smoke1234\"}" -o resp.json
for /f "delims=" %t in ('node -e "process.stdout.write(String(require("./resp.json").token))"') do set TOKEN=%t
set "AUTH=Authorization: Bearer %TOKEN%"
:: 用法示例：curl -s -H "%AUTH%" localhost:3100/api/writing/topics
```

| # | 请求 | 期望（修前基线） |
|---|---|---|
| 1 | `GET /api/writing/topics` | 200，`topics.length=20`，`pagination.total=20`；连打两次顺序一致（无 RAND）｜挂载前 404 |
| 2 | `GET /api/writing/topics?level=beginner` | 200，`topics.length=10`（A1+A2 各 5） |
| 3 | `GET /api/writing/topics/1` | 200 含 `sample_essay`；`/topics/99999` → 404 `{error}` |
| 4 | `POST /submit`（topicId=1，content 取样文字数≥min 的原文） | **201**，`essayId` 为数字、`status='evaluated'`、`score`∈0-100、`evaluation.dimensions` 四键、`xpEarned>0`｜**修前必 500**（:109 TypeError） |
| 5 | `POST /submit` + `"autoEvaluate":false` | 201，`status='submitted'`、`evaluation=null` |
| 6 | `POST /submit` content=`"short"` | 400 `{error:…20 个字符}`；topicId=99999 → 404 |
| 7 | `POST /evaluate` `{"text":"<≥20字符英文>"}` | 200 `{success:true, evaluation, textAnalysis, estimatedCEFR}`｜修前必 500（evaluateWriting 不是函数） |
| 8 | `POST /ai-correct` 同体 | 与 #7 同形（缺陷⑦销项） |
| 9 | `POST /analyze` 同体 | 200（既有唯一可用端点回归不破） |
| 10 | `GET /history` | 200，`essays.length=2`，含 #4/#5 两笔，无 content 大字段 |
| 11 | `GET /history/<essayId>` | 200 含评价列；`/history/99999` → 404 |
| 12 | `GET /stats` | 200，`totalEssays=2`、`evaluatedCount=1`、`cefrDistribution` 非空数组｜修前必 500（getUserStats 不是函数） |
| 13 | `GET /templates` | **404**（砍除后非 500）｜挂载前 404 |
| 14 | 重复幂等 | 再跑 `npm run seed:writing` → 仍 `topics: 20`、无 uk 冲突（uk_writing_topics_source_id 由先 DELETE 兜底） |

门禁命令：`cd server && npm run migrate && npm run seed:writing && npm test && npm run lint`（lint 0 error 基线，PLAN_20260919:24 门禁口径）。

---

## 10. 三人并行分工（接口全部冻结于本计划，可同时开工）

| 线 | 文件 | 依赖 |
|---|---|---|
| A 数据线 | `migrations/019_writing_schema.sql`、`scripts/seed-writing.js`、`package.json`（seed:writing 一行） | 零依赖（DDL/映射见 §3/§4 冻结）；完成后连库 `npm run migrate && npm run seed:writing` |
| B 服务线 | `utils/essay-evaluator.js`、`services/writing.service.js`（整文件重写） | 零依赖（对 §3 DDL 写 SQL、按 §5 契约写函数）；不碰 routes/server.js/tests |
| C 路由测试线 | `routes/writing.js`（整文件重写）、`server.js:106`（两行）、三个 test 文件、本计划执行记录 | 零依赖起步（路由测试 mock service，§8.3）；B 落地后跑全量 `npm test` |

冲突面：三线文件集互不相交；`package.json` 仅 A 触碰；`server.js` 仅 C 触碰。联调顺序建议 A 落库 → B 完成 → C 冒烟，但不阻塞并行。

## 11. 提交纪律与收尾待办（供有 git 权限的后续会话）

- 逐文件 `git add`（仅 §12 清单内文件），**严禁 `git add -A`**：工作树在途改动实测含 `api.js/app.js/index.html/style.css/data/scenarios/*/js/core/storage.js/js/modules/speaking/*/js/speaking-scenario-ui.js/CLAUDE.md`（git status 快照），一律不得夹带。
- 收尾待办（超出本切片可写边界 `server/**` + `docs/plans/**`，需另行授权）：`docs/api-reference.md:76-93` 把 `/api/writing` 移出 [B] Pending 并登记 9 端点契约；`PROGRESS.md` 交接更新（下一片 speaking）；`data/writing/writing-prompts.js:100` 语法错误源文件修复（P2）；legacy 前端接后端（P2：app.js:6971-7092 writingModule、constants.js:244-249）。
- 已知限制（记 PROGRESS）：评估为本地规则启发式，非 AI 语义批改（与 speaking 同款兜底，PLAN_20260919:94）；C1/C2 题目空缺；9/20 范文词数偏离声明区间（D6 记录不改）；app.js:6988-6992 三档过滤 bug（前端禁改，仅记录）。

## 12. 文件清单（与提交结果字段一致）

**新建（7）**：`server/migrations/019_writing_schema.sql`、`server/scripts/seed-writing.js`、`server/utils/essay-evaluator.js`、`server/tests/writing.service.test.js`、`server/tests/essay-evaluator.test.js`、`server/tests/writing.route.test.js`、`docs/plans/PLAN_20261015_writing-slice.md`（本文件）
**修改（4）**：`server/services/writing.service.js`、`server/routes/writing.js`、`server/server.js`、`server/package.json`
