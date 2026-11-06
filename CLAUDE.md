# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

LearnEnglish · 英语学习平台 — a Chinese-UI / English-content full-stack learning web platform. Docs, commit messages, and code comments are in Chinese. The live roadmap is `开发计划.md` (P0–P4 phases); `DEV_PLAN.md` / `EXPANSION_PLAN.md` are historical archives, not execution basis.

## Commands

All backend commands run from `server/` (this is also where `package.json` lives):

```bash
npm run dev            # nodemon dev server → http://localhost:3000 (also serves the frontend)
npm start              # production mode
npm run migrate        # apply pending DB migrations (versioned, idempotent)
npm test               # Jest (unit tests mock the DB pool — no MySQL needed)
npx jest tests/srs.test.js          # run one test file
npx jest -t "pattern"               # run tests matching a name
npm run lint           # ESLint (ES5 rules, 0 errors baseline)
npm run lint:fix
npm run validate-content    # validate data/vocabulary against docs/数据规范.md
npm run seed:vocabulary      # also seed:games / seed:grammar / seed:reading
```

Requires MySQL ≥ 8 and a `server/.env` (copy from `server/.env.example`). Startup **exits fatally** if `JWT_SECRET` is < 16 chars, `AES_ENCRYPTION_KEY` is not 64 hex chars, or (in production) `CORS_ORIGIN` is `*`/missing. The server auto-applies migrations at startup unless `DB_AUTO_MIGRATE=false`.

CI (`.github/workflows/ci.yml`): lint + Jest + migration smoke test against a MySQL 8 service container, on push/PR to `main`/`dev`.

## Architecture

### Dual frontend architecture (the central constraint)

Two coexisting frontend layers, connected by a bridge:

- **Legacy layer**: root `app.js` (~11.7k lines) + `index.html` + `style.css` — currently renders the real product UI.
- **Modular layer**: `js/config.js`, `js/router.js`, `js/state.js` (AppState), `js/core` (EventBus), `js/modules/*` (9 modules), `js/components/*`, `css/*`, `templates/*` — scaffolded, migrated module-by-module.
- **Bridge**: `js/bridge.js` monkey-patches legacy globals (`saveState`/`addXP`/`navigateTo`/`showToast`) to emit EventBus events. Infra modules load before `app.js`.

Migration strategy is **strangler fig** (manual: `docs/架构迁移策略.md`): per module — extract from `app.js` → switch to AppState/EventBus → swap rendering in `index.html` → delete the legacy segment → remove the bridge patch. Bridge monkey-patches must only decrease, never increase. Never rewrite `app.js` wholesale.

**Frontend code must stay ES5** (`var`, function expressions, no ES modules/build tools) — `.eslintrc.json` enforces `ecmaVersion: 5`. Everything loads via `<script>` tags.

### Backend (server/)

> **2026-11 迁移注**：生产后端已迁至 `worker/`（Cloudflare Workers + D1），见 `docs/plans/PLAN_20261106_cloudflare-migration.md` 与 `worker/DEPLOY.md`。本节保留作为旧栈（自托管兜底）说明。**移植约定**：从 server/ 拷贝代码到 worker/ 时，英文注释必须顺手翻译成中文（项目约定：注释/提交信息/文档一律中文）；D1 方言改写与事务范式见 `worker/src/config/database.js` 与 `worker/src/services/state-writer.js` 头注释。

Layering: `routes/*` → `services/*` → `config/database.js` (mysql2 pool, parameterized queries). Middleware: `authMiddleware` (JWT), `adminMiddleware`, `rateLimiter`, `sanitizer`, `errorHandler`, `requestLogger`.

**B-generation module mounting**: new learning-module routes are brought online one at a time as vertical "P1 slices" (see git history: vocabulary → games → grammar → reading). Each slice consists of:

1. `server/migrations/0NN_<name>_schema.sql`
2. `server/scripts/seed-<name>.js` + npm script
3. `server/services/<name>.service.js`
4. Route mount in `server.js` with a `// P1 切片` comment

Routes whose schema doesn't exist yet are deliberately **commented out** in `server.js` (listening/writing/speaking/achievements/notifications/messages/groups/search/reports/upload). Follow this pattern for the next module; don't mount a route without its schema + seed.

Migrations are tracked in the `schema_migrations` table via `scripts/migrate.js` (quote/comment-aware SQL splitter; tolerates pre-existing 001–011 objects on first run).

`server.js` also serves the frontend: `express.static` from repo root + SPA fallback to `index.html`. AI features (writing grading, dialogue, question generation) call 智谱 GLM from the browser using user-supplied API keys (encrypted server-side with `AES_ENCRYPTION_KEY`).

### Content data (data/)

`data/<category>/*.js` files hold learning content, governed by the contract in `docs/数据规范.md`: every entry needs `id` (unique), `level` (CEFR A1–C2), `source`, and category-specific fields. CI-enforced via `validate-content.js` — content changes must pass it.

### Testing convention

Backend changes must come with tests. Tests in `server/tests/*.test.js` mock the DB pool:

```js
jest.mock('../config/database', function () {
  return { execute: jest.fn(), query: jest.fn() };
});
```

Test services/routes against mocked `pool.query`/`pool.execute` return values (see `tests/vocabulary.service.test.js` for the canonical pattern).

### Working docs

- Per-task plans live in `docs/plans/PLAN_YYYYMMDD_<topic>.md`; `PROGRESS.md` holds the current slice's handoff state — update it when finishing a block of work.
- `docs/api-reference.md` — API inventory; `docs/audits/` — past audit findings (security fixes reference these, e.g. "审计 C1").
