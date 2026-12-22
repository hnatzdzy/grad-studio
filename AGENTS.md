# AGENTS.md — rules for every assistant and team member

GradStudio: one photo studio's website where one booking goes from the customer's request to `Hoàn thành` (the GS-1024 story). Team: Nguyễn Nhật Vy (lead, 23120192), Trần Kim Yến (23120193), Nguyễn Thị Trúc Hằng (23120201). `CLAUDE.md` imports this file. If a chat contradicts it, this file wins unless a member says they override it and `AI-LOG.md` records that.

## Stack

- Front end: React 19, Vite, React Router, plain CSS. Mock: `mock/server.mjs`, Node built-ins only.
- Back end: Node 22, Express, PostgreSQL 17 through `DATABASE_URL`, `jsonwebtoken`, `bcryptjs`, Multer, SMTP, VNPay and ZaloPay sandboxes.
- Tests: `node:test`. Gates: Prettier, ESLint, GitHub Actions, the course `contract-check`.
- API on `PORT` (3001); Vite proxies `/api`; the client calls only relative `/api` URLs.

## Commands (from the repository root, as in `HARNESS.md`)

- Install: `npm ci`, `npm ci --prefix client`, `npm ci --ignore-scripts --prefix server`; copy `server/.env.example` to `server/.env`.
- Before every commit: `npm run check` (Prettier and ESLint).
- Tests: `npm test` (mock, logs) and `npm test --prefix server` (empty PostgreSQL in `DATABASE_URL`).
- Build and data: `npm run build --prefix client`, `npm run seed --prefix server`.
- Also run `node --test checks/*.test.mjs`, `node checks/run-mock-contract.mjs --base http://localhost:3001` (start and stop the mock as in HARNESS.md §3), `node --env-file-if-exists=server/.env checks/run-server-contract.mjs --output checks/server-contract-results.json` and, after rebuilding the logs, `npm run logs:check`.

## Conventions

- Contract first: an endpoint changes in `docs/api/` (with a `## Changes` line) in its own commit, before the code. One error shape everywhere.
- Test first: a rule's test is red and committed before its code.
- One branch per task; one commit per part, an English sentence saying what changed; a commit before each request to an assistant. Another member approves each pull request; merge commits only.
- Every task: its brief entry first, the work, its AI-LOG entry last, each a file of its own in `docs/brief/entries/` and `docs/ai-log/entries/`, with the time read from the clock.
- Screen text may be Vietnamese; code and documents are English.

The details moved on 20 December 2026: the product, stack, layout, contract and front-end rules (former §1–§5) to `FRONTEND.md`; back-end rules (§6) to `BACKEND.md`; git, never and done (§7, §9, §10) to `docs/team/KE-HOACH.md`; AI-LOG rules (§8) to `docs/ai-log/README.md`.

## Never

- Commit `.env`, `marking.env`, a gateway key, `node_modules/` or uploaded files.
- Edit, skip or loosen a test, or change the contract or the seed, to make something pass. Stop and say so.
- Change the database schema outside a migration in `server/db/migrations/`.
- Call a payment gateway outside its sandbox.
- Call `cors()` with no options, or build SQL from strings.
- Add a package with an install script or native code, or any dependency without a member's approval.
- Rewrite pushed history (`push --force`, `rebase`, `commit --amend`).
- Fake a feature, or invent a prompt, a check or a result.
- Run two assistants in one working copy, or edit another member's feature without telling them.

## Done

`npm run check` and the tests pass, the GS-1024 step works with the role's demo account, and `docs/api/` and the entry files are updated in the same branch.
