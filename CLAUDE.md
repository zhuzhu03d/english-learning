# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

LearnEnglish · 英语学习平台 — a Chinese-UI / English-content full-stack learning web platform. Docs, commit messages, and code comments are in Chinese.

- **Production backend** = `worker/` (Cloudflare Workers + D1 + R2, Hono). Deploy with `worker/DEPLOY.md`.
- **Legacy stack** = `server/` (Express + MySQL): frozen, kept only as a self-hosted fallback. Fix security defects there; do not add features.
- **Frontend** = root `index.html` + `app.js` (~13.6k lines) + `api.js` + `style.css`, plus a few infrastructure files under `js/`. Pure ES5, loaded with `<script>` tags, no build step.

Roadmap: `开发计划.md`. Current handoff state: `PROGRESS.md` — read it first when resuming work. Superseded plans and progress logs live in `docs/archive/`.

## Commands

```bash
# worker/ — production backend
npm test                               # Jest; D1 is mocked (tests/mock-d1.js), no database needed
npm run build                          # copy whitelisted front-end assets to dist/ (terser + SW version hash)
npm run dev                            # build + wrangler dev; local D1 lives in .wrangler/
npm run migrate:local                  # apply worker/migrations/*.sql to local D1
node scripts/seed-vocabulary.js --all # seeds target --local by default; add --remote for production

# server/ — legacy stack
npm test                               # Jest; the mysql2 pool is mocked, no MySQL needed
npm run lint                           # ESLint, must stay at 0 errors
npm run validate-content               # validate data/ — must stay at 0 errors

# e2e/ — Playwright; boots `wrangler dev` on :3123 (needs local migrations + seeds first)
npx playwright test
```

`validate-content` syntax-checks every `data/**/*.js` and rejects duplicate vocabulary words; run it after any content change.

## Architecture

### Frontend

- `app.js` is the real product: page rendering, learning logic, offline-first state in `localStorage`. `api.js` is the HTTP adapter (fetch + JWT) talking to `/api/*`.
- Infra under `js/`, loaded by `index.html` before `app.js`: `config.js`, `router.js`, `state.js` (AppState), `core/event-bus.js`, `core/i18n.js`, `core/storage.js`, `bridge.js` (emits EventBus events by wrapping legacy globals such as `saveState` / `addXP` / `navigateTo` / `showToast`).
- New front-end features go into a standalone file wired with a `<script>` tag in `index.html` — see `js/modules/speaking/speaking-scenario.js` + `js/speaking-scenario-ui.js`. Do not introduce a parallel "modular" implementation of something `app.js` already renders; the unused scaffold that used to live in `css/`, `templates/`, `js/components|services|utils` was removed on 2026-12-02 for exactly that reason.
- **Frontend code must stay ES5** (`var`, function expressions, no ES modules / build tools) — the root `.eslintrc.json` enforces `ecmaVersion: 5`.

### Backend (worker/)

- `src/index.js` is a thin ESM shell (`export default app`); the application is `src/app.js` (CommonJS, Hono), which mounts everything under `src/routes/`.
- Layering: `routes/*` → `services/*` → `config/database.js`. That file is a D1 shim exposing a mysql2-like shape (`execute`/`query` → `[rows, fields]`, `batch`); its header comment holds the SQLite dialect notes (MySQL→D1 rewrites).
- **D1 has no interactive transactions.** Write flows follow the pattern documented in `src/services/state-writer.js`: read + judge in JS → conditional write as a placeholder (UNIQUE / status guard + affected rows) → one atomic `batch()`. On the free tier also mind the per-invocation query count and daily row-write budget — prefer one `batch()` over many `execute()` calls.
- Middleware: `middleware/auth.js` (WebCrypto JWT + session check), `admin.js`, `ratelimit.js` (in-memory per isolate).
- Migrations: `worker/migrations/NNNN_*.sql` (SQLite dialect). Gaps in the numbering are deliberate — ranges were pre-allocated for parallel work; see `worker/migrations/README.md`.
- Content seeds: `worker/scripts/seed-*.js` generate SQL and apply it through `wrangler d1 execute`. `grammar` / `listening` / `writing` seeds delete and rebuild their tables (user progress is cascaded away) — they are for an empty database only.
- Static assets ship by whitelist: `scripts/build-assets.js` copies only `FILES` / `DIRS` into `dist/`. A new front-end file is not deployed until it is listed there.

When porting code from `server/` to `worker/`, translate English comments into Chinese (project convention) and follow the D1 dialect and transaction rules above.

### Content data (data/)

`data/<category>/*.js` hold the learning content. Seeds on both stacks load them with `vm`; `data/domains/domain-vocab.js` is also loaded by `index.html` directly. The contract is `docs/数据规范.md` (every entry needs `id`, `level` in A1–C2, `source`), enforced by `validate-content`.

### Testing convention

Backend changes must come with tests.

- worker: mock the D1 binding with `tests/mock-d1.js` — routes map SQL regexes to canned results; an unmatched query fails the test loudly.
- server: mock the pool with `jest.mock('../config/database', ...)` and assert on `pool.query` / `pool.execute` calls (see `tests/vocabulary.service.test.js`).

### Working with the repo

- **Stage files by explicit path.** This repository is often edited by several agent sessions at once: run `git status` before committing and never sweep in-flight work that is not yours — `git add -A` is forbidden by convention. If a file you edited is also being edited by another session, stage only your hunks.
- Secrets stay out of git: `worker/.dev.vars`, `server/.env`, `.secrets/` are gitignored. Never paste them into docs or commits.
- Per-task plans live in `docs/plans/PLAN_YYYYMMDD_<topic>.md`; append a handoff block to `PROGRESS.md` when finishing a block of work. `docs/audits/` holds past audit findings — fixes reference them (e.g. "审计 C1").
- `docs/api-reference.md` is the API inventory; it is written against `worker/src/routes/` and must follow code changes.
