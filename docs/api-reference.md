# API Reference

> Source of truth for the backend route surface. Each route is tagged with a status:
>
> - **[A] Live** — mounted and backed by an existing schema (part of the legacy core, in use by the active frontend).
> - **[B] Ready** — B-generation module route that has been unblocked: migration + service + seed are in place and it is mounted.
> - **[B] Pending** — B-generation module route whose backing schema does not yet exist. It is **unmounted** to avoid 500s; it returns `404 {"error":"API not found"}` until a vertical-slice migration is added.
> - **[X] Deleted** — dead/vision code removed during the backend cleanup.

All routes are prefixed with `/api`. Authenticated routes require `Authorization: Bearer <jwt>`.

---

## [A] Live — Legacy core (mounted)

| Route | Methods | Purpose |
|---|---|---|
| `/api/auth` | `POST /register`, `POST /login`, `POST /change-password`, `PUT /profile`, `DELETE /account` | Registration, login, password change, profile update, account deletion |
| `/api/state` | `GET /`, `PUT /` | Load / save the full client learning state (assembled by `services/state.service.js`) |
| `/api/ai` | `POST /chat`, `PUT /api-key`, `GET /api-key-status` | GLM chat proxy, encrypted API-key management |
| `/api/data` | `GET /export`, `POST /import`, `DELETE /reset`, `POST /migrate` | Data export / import / reset / local-storage migration |
| `/api/logs` | `GET /` | Operation log paging |
| `/api/email` | `POST /bind`, `GET /status`, `POST /forgot-password` | Email bind, status, password reset |
| `/api/sessions` | `GET /`, `DELETE /:id`, `DELETE /` | Active session listing and revocation |
| `/api/stats` | `GET /daily`, `GET /summary` | Daily XP / summary statistics |
| `/api/notebook` | `POST /auto-collect`, `GET /`, `POST /:id/review`, `POST /:id/master`, `DELETE /:id`, `GET /stats` | Wrong-answer notebook |
| `/api/plans` | `POST /`, `GET /`, `GET /templates`, `GET /:id`, `POST /:id/progress`, `DELETE /:id` | Study plans |
| `/api/leaderboard` | `GET /`, `PUT /privacy` | Leaderboard + privacy toggle |
| `/api/social` | `POST/DELETE /follow/:id`, `GET /followers`, `GET /following`, `GET /profile/:id`, `GET /search` | Social graph |
| `/api/admin` | `GET /stats`, `GET /users`, `POST /users/:id/ban`, `POST /users/:id/unban`, `DELETE /users/:id` | Admin (auth + admin middleware) |

---

## [B] Ready — Vocabulary module (mounted, schema `012_vocabulary_schema.sql`)

| Route | Methods | Purpose |
|---|---|---|
| `/api/vocabulary` | `GET /` | List/search words (level, category, pagination) |
| | `GET /random` | Random words (quiz / SRS-review mode) |
| | `GET /categories` | Word categories with counts |
| | `GET /levels` | CEFR levels (A1–C2) with per-user progress |
| | `GET /search`, `GET /autocomplete` | Vocabulary search / autocomplete |
| | `GET /export/csv` | Export personal list as CSV |
| | `POST /my-list`, `DELETE /my-list/:wordId`, `GET /my-list` | Personal list add / remove / list |
| | `PUT /my-list/:wordId/mastery` | Update SRS mastery (SM-2 via `utils/srs.js`) |
| | `PUT /my-list/:wordId/favorite` | Toggle favorite |
| | `GET /my-list/stats`, `GET /my-list/due` | List statistics / words due for review |
| | `POST /import`, `POST /import/csv` | Batch import |
| | `GET /:id` | Word detail |

**Schema:** `vocabulary`, `user_vocabulary_list`, `user_profiles`, `learning_activities`, `srs_schedule` (migration `012`).
**Seed:** `npm run seed:vocabulary` (minimum-viable set from `data/vocabulary/`).

---

## [B] Ready — Listening module (mounted, schema `018_listening_schema.sql`)

| Route | Methods | Purpose |
|---|---|---|
| `/api/listening` | `GET /dialogues`, `GET /dialogues/:id` | Dialogue list (level/category/difficulty filters) / detail with lines & questions |
| | `GET /scripts`, `GET /scripts/:id` | Dictation-material list / detail with paragraphs & questions |
| | `POST /submit` | Comprehension answers (`itemType`: `dialogue` \| `script`) → judging, completion upsert, XP |
| | `POST /dictation` | Word-level dictation check per paragraph → accuracy + XP |
| | `GET /stats` | Listening dashboard (completions / averages / total minutes / best scores by type) |
| | `GET /history` | Merged practice history (dialogues + scripts, `type` filter, pagination) |

**Schema:** `listening_dialogues`, `listening_scripts`, `script_paragraphs`, `listening_questions`, `listening_completions`, `script_completions`, `dictation_results` (migration `018`).
**Seed:** `npm run seed:listening` (10 dialogues + 8 dictation scripts inlined from `data/listening/`).
**Note:** XP 统一走 `XpService`（理解题 `10+acc/10*2`、听写 `max(2,acc/10)`）；`GET /search` 已移除（无 `searchListening` 实现）。

---

## [B] Ready — Writing module (mounted, schema `019_writing_schema.sql`)

| Route | Methods | Purpose |
|---|---|---|
| `/api/writing` | `GET /topics` | 题目列表：`page`/`limit`/`level`（CEFR 或 beginner/intermediate/advanced 别名）/`category`/`type`/`difficulty`；固定 `ORDER BY level,id` 确定序 → 200 `{topics, pagination}`（修前 500：service 无 `listTopics`） |
| | `GET /topics/:id` | 题目详情，含 `sample_essay`/`tips`/`vocabulary`/`scoring_criteria`（JSON 已 parse）；404 `{error}` |
| | `POST /submit` | 提交作文：`topicId` + `content` 20..10000 字符，字数服务端重算；`timeSpent` 钳 0..86400、`title` 截 200；本地规则评估；XP 基础 `min(20,floor(words/20))` + 奖励 `floor(score/10)` 走 `XpService`；事务内一律 `conn.query` → **201 直发 service `result.data`**（`essayId`/`status`/`wordCount`/`score`/`evaluation`/`textAnalysis`/`xpEarned`/`evaluationXpEarned`；修前 :106 契约断裂必 500）；400/404 |
| | `POST /evaluate` | 独立本地评估（`aiLimiter`）→ `{success, evaluation, textAnalysis, estimatedCEFR}`（修前 500：`AIService.evaluateWriting` 不存在） |
| | `POST /ai-correct` | `/evaluate` 同 handler 别名（前端 `js/utils/constants.js:246` 契约） |
| | `POST /analyze` | 纯本地 TextAnalysis → `{success, analysis, complexityMarkers, topVocabulary}`（契约原样保留，回归项） |
| | `GET /history` | 作文历史分页（`status`/`type` 白名单）→ 200 `{essays, pagination}`，列表不下发 `content` 大字段（修前 500：`getEssayHistory` 不存在） |
| | `GET /history/:id` | 作文详情，含评价列与 `detailed_feedback`（`WHERE id AND user_id` 归属校验，他人作文 404） |
| | `GET /stats` | 统计 + `cefrDistribution`（SQL 别名即键名）→ 200 解包 data 恰十键 camelCase：`totalEssays`/`evaluatedCount`/`avgWordCount`/`totalWords`/`avgScore`/`bestScore`/`totalTimeSpent`/`activeDays`/`recentCount`/`cefrDistribution`（修前 500：`getUserStats` 不存在） |
| | ~~`GET /templates`~~ | 已砍除：`writing_templates` 幻影表不建（PLAN_20260919 既定），请求落 API 404 兜底而非 500 |

**Schema:** `writing_topics`, `writing_essays`（migration `019`；评价列内嵌 `writing_essays`，不建独立评价表）.
**Seed:** `npm run seed:writing`（20 条题目内联自 `data/writing/`；源文件 `writing-prompts.js` 有语法错误，seed 不 require 它）.
**Note:** 评估为本地规则启发式（`utils/essay-evaluator.js`），非 AI 语义批改；`/evaluate` 与 `/ai-correct` 共用 handler 并限 `aiLimiter`。

---

## [B] Pending — Module routes (unmounted, schema not yet built)

These return `404` until a vertical-slice migration + seed are added, then they are
re-mounted one by one (remaining planned order: `speaking → …`; social/utility
batch afterwards).

| Route | Schema tables needed (referenced by route/service) |
|---|---|
| `/api/speaking` | speaking exercises / recordings |
| `/api/messages` | messages |
| `/api/groups` | study groups |
| `/api/reports` | reports |
| `/api/upload` | `file_uploads` (uses `multer`) |

> To bring a module online: add `0NN_<module>_schema.sql` (number follows the latest applied
> migration), write a seed, re-enable its `app.use(...)` line in `server.js`, and run the
> corresponding end-to-end smoke test (see `vocabulary` / `listening` as reference implementations).

---

## [X] Deleted — Dead/vision code (removed during cleanup)

Removed for referencing a third, never-created schema and having zero references:

- `services/auth.service.js` (1469 lines)
- `validators/`: `admin`, `auth`, `common`, `game`, `grammar`, `plan`, `social`, `user`, `writing` (kept: `vocabulary`, `reading`)
- `middleware/`: `compression.js`, `cors.js`, `websocket.js`, `validate.js`

> `middleware/requestLogger.js` was retained (now mounted for observability).

---

## Cross-cutting middleware

| Middleware | Location | Notes |
|---|---|---|
| Helmet | `server.js` | Security headers |
| CORS | `server.js` | `CORS_ORIGIN` (non-`*`) |
| Request logger | `middleware/requestLogger.js` | Per-request log → `logs/requests.log` |
| Rate limiter | `middleware/rateLimiter.js` | Unified `express-rate-limit`; `generalLimiter` (global), `loginLimiter`, plus per-route limiters |
| Auth | `middleware/authMiddleware.js` | JWT verification, session tracking |
| Admin | `middleware/adminMiddleware.js` | Admin-only guard |
| Sanitizer | `middleware/sanitizer.js` | Input sanitization (`sanitize` / `sanitizeInput`) |
| Error handler | `middleware/errorHandler.js` | Unified `{ error }` body |

## Operations

| Command | Purpose |
|---|---|
| `npm run dev` | Start with nodemon |
| `npm start` | Start server (auto-applies pending migrations unless `DB_AUTO_MIGRATE=false`) |
| `npm run migrate` | Apply pending migrations (versioned via `schema_migrations`) |
| `npm run seed:vocabulary` | Seed minimum-viable vocabulary |
| `npm run lint` / `npm test` | Lint / Jest |
