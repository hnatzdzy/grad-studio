# AGENTS.md — rules for every AI assistant and every team member

This file is the project's rules file. Codex and Copilot read it directly; `CLAUDE.md` imports it for Claude Code. If an instruction in a chat contradicts this file, this file wins unless a team member explicitly says they are overriding it, and that override is recorded in `AI-LOG.md`.

Team: Nguyễn Nhật Vy (lead, 23120192), Trần Kim Yến (23120193), Nguyễn Thị Trúc Hằng (23120201). Course CSC13008, class CQ2024/31.

## 1. What we are building

GradStudio: one photo studio's website that ties every step to **one booking from start to finish** — customer asks → admin checks clashes and agrees a time in chat → booking `Chờ cọc 30%` → deposit through a test gateway → `Đã đặt lịch` → shoot → previews → customer picks photos → pays 70% → `Nhận ảnh` → `Hoàn thành`.

Four roles: `customer`, `staff`, `admin`, `superadmin`. The superadmin never handles bookings.

The scored features are F1–F11 in the table *The features of GradStudio you must implement* of the course [milestones file](<docs/requires/Final project — milestones, features and rubrics (CQ2024-31).md>); `docs/team/YEU-CAU.md` §2 is a Vietnamese summary. Do not build anything on the brief's *Not building* list (marketplace, crawling, Zalo/Facebook sync, SMS, native apps, multiple branches, AI photo editing, face recognition).

### The story every seed, mock and demo tells (GS-1024)

Linh asks for a graduation shoot with make-up on Saturday 24/10/2026 at 09:00. Make-up artist **Mai is busy 08:00–12:00**, so the studio proposes **make-up 13:00–14:00 with Mai, shoot 14:00–16:00 with Tuấn in Phòng B**. Linh agrees in chat. Admin **Thảo** creates booking **GS-1024**: package **Gói Tốt nghiệp Premium** (2 hours, 30 edited photos), shoot type **Tốt nghiệp cá nhân**, price **1.800.000đ**, deposit **540.000đ**, remaining **1.260.000đ**.

### Status names — use exactly these strings

- Conversation: `Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành`
- Booking: `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành` (plus `Đã hủy` for a cancelled booking)

### Domain rules that are easy to get wrong

- A booking in `Chờ cọc 30%` **does not hold the slot**. Only a successful deposit **plus a fresh resource re-check** moves it to `Đã đặt lịch`.
- `Tạo booking` stays disabled until the customer has agreed in chat, and the screen says why.
- A clash is explained **in words** (who/what is busy, from when to when) and offers a free time; never by colour alone.
- Time ranges are half-open: `[start, end)`. 12:00–13:00 does not clash with 08:00–12:00.
- The customer may choose at most the package's photo count (30 for GS-1024).
- Reminders go out by e-mail **and** in the account, the configured number of hours (default 24) before the **earliest** milestone (13:00 make-up for GS-1024).
- Money is an integer number of đồng. Deposit = 30% of price, rounded to the nearest 1.000đ; remaining = price − deposit.

## 2. Stack — do not add to it without asking the team

| Part | Choice |
| --- | --- |
| Front end | React 19 + Vite, `react-router`, plain CSS with custom properties (no CSS framework, no UI kit) |
| Mock API | `mock/server.mjs` — **Node built-in modules only** (`node:http`, `node:fs`, `node:url`…). No npm packages |
| Back end (PA#4) | Node 22+, Express, PostgreSQL (reached only through `DATABASE_URL`), `jsonwebtoken`, `bcryptjs` |
| Tests | `node:test` + `node:assert` (server); add a test runner for the client only if the team agrees |
| Gates | Prettier, ESLint, GitHub Actions (`.github/workflows/ci.yml`), `contract-check` from the PA#3 assignment |

Ports: the API (mock, then Express) listens on the port in `PORT`, **3001 by default** (the PA#3 rubric fixes this). Vite dev runs on 5173; `client/vite.config.js` forwards `/api` to `http://localhost:3001` in **both** `server.proxy` and `preview.proxy`, so `npm run dev` and `npx vite preview` both reach it. The front end only ever calls relative URLs under `/api` (never `http://localhost:3001/…`), so swapping the mock for Express changes nothing in `client/`.

Router: React Router with `BrowserRouter`. No other JavaScript framework (no Next.js, no Remix framework mode). No form library unless the team approves one.

**Never add a dependency** (npm package, CDN script, font service) in the same change as a feature. Propose it, wait for a team member to approve, then add it in its own commit and note it in `AI-LOG.md`.

## 3. Repository layout

```
AGENTS.md  CLAUDE.md  README.md
brief.md  AI-LOG.md  SELF_ASSESSMENT_REPORT.md  HARNESS.md  FRONTEND.md  BACKEND.md
client/            React app (Vite). Built output client/dist/ is handed in for PA#3
mock/              server.mjs + data/*.json — the PA#3 mock, Node built-ins only
server/            Express app (PA#4): src/routes → controllers → services → repositories; db/ schema + seed; test/
docs/api/          The API contract — one file per resource, examples fenced as ```http
docs/design/       Data model, screen specs, Figma links
docs/team/         Internal notes in Vietnamese (plan, requirement summary, setup guide)
checks/            W3C results, gate output, CI screenshots
screenshots/       <page>-360.png, <page>-768.png, <page>-1280.png
docs/pa1/ docs/pa2/  Archived PA#1 proposal and PA#2 static prototype — read-only, do not edit
docs/requires/     The course brief and the milestone rubrics — read-only
```

Put new code where this layout says. Do not create new top-level folders. This repository continues the PA#2 one, so the PA#2 `brief.md`, `AGENTS.md` and self-assessment stay in the history; the PA#2 pages live in `docs/pa2/` and are not part of the app.

## 4. Contract first

1. A new or changed endpoint is written in `docs/api/<resource>.md` **and committed before** any client or server code that calls it.
2. Every endpoint section has: method + path, who may call it (role), request body, success response, every error response, and at least one example request **and** response in a ` ```http ` block.
3. **One error shape** everywhere:

   ```json
   { "error": { "code": "SLOT_CLASH", "message": "Mai bận 08:00–12:00", "details": {} } }
   ```

   `code` is UPPER_SNAKE_CASE and listed in `docs/api/README.md`. `message` is Vietnamese and safe to show to the user.
4. The mock and, later, the Express server must answer every example exactly as written. If code and contract disagree, fix the code, or change the contract in its own commit first.
5. `docs/api/README.md` has the base path `/api`, the header `Authorization: Bearer <token>`, the error shape, the status codes, and **a table of every endpoint**: method, path, roles, file.
6. Examples: a request block followed by its answer block, both ` ```http `. A request that needs a token writes `Authorization: Bearer {{token:linh}}`, with a name from the *Demo accounts* table in `FRONTEND.md`. `…` stands for any value, object, list, or trailing items. The examples are sent to **one freshly started mock** in this order: `README.md`, then the other files alphabetically, each top to bottom — write them so they work in that order (number the files, `01-auth.md`, if the flow needs it).
7. Each resource file ends with a `## Changes` section. Once front-end code calls an endpoint, every later change to it gets a line there: date, what changed, why.

### The mock (`mock/server.mjs`)

- `node mock/server.mjs` with **Node built-in modules only** — it must run with no `npm install`.
- Starts from `mock/data/`, keeps every change in memory, starts over on restart. The data tells the GS-1024 story and can show every state the flow needs (the 09:00 clash, a failed payment, a booking with photos to choose).
- `MOCK_MODE`: `normal` (answers after ~150 ms), `slow` (after 2 s), `error` (`500` with our error shape for **every request except sign-in**), `empty` (every list in an answer is `[]`, including lists inside objects; a single object still answers). `?mode=` may override it per request for manual tests.
- Sign-in returns a token that still works after a restart (`token-<user id>`); every other request reads it to know who is asking.
- Prints one line per request: method, path, status.

## 5. Front-end rules

- Mobile first. Usable at **360, 768 and 1280 px** with no horizontal scroll. No fixed widths on layout boxes; images get `max-width: 100%`. Never hide overflow on `html`, `body` or a wrapper to fake it.
- Breakpoints: `48rem` (768 px) and `80rem` (1280 px), `min-width` media queries only.
- Spacing only from the scale in `client/src/styles/tokens.css` (`--space-1` … `--space-8`). No magic numbers, no `!important`.
- Type follows the Figma file. The team sets no minimum text size. Text must stay easy to read, never cut off or overlapping, and every screen must still work when the browser text is enlarged to 200 %. Text and buttons ≥ 4.5:1 contrast. Stand-alone buttons and links ≥ 44 px tall. (Vy's decision of 29/11/2026, which replaces the earlier 16 px rule of the team; recorded in `AI-LOG.md`.)
- Semantics: `header`, `nav`, `main`, `footer` landmarks; exactly one `<h1>` per screen; no skipped heading levels; `<button>` for actions, router `<Link>` for navigation; every input has a visible `<label>`; every `<img>` has `alt`. No `div` with `onClick`.
- No link to `#`, no demo controls (`Màn 1/2/3`, `Đặt lại demo`, `Mô phỏng…`), no photos of real people without a named licence.
- Never join pieces of text on one line with a middle dot (`·`) or a similar separator (`•`, `|`, `/`, `–`), e.g. `Kỷ yếu · 2026`, `Makeup · 2 giờ chụp · 30 ảnh chỉnh`, `Thảo · Admin`. Use one of:
  - two lines: the main text, then a smaller, muted secondary line below it;
  - `Label: value`, e.g. `Thời lượng: 2 giờ`;
  - separate chips or badges, one fact each;
  - a normal sentence with commas, e.g. `Makeup, 2 giờ chụp và 30 ảnh chỉnh`.

  Time ranges (`13:00–14:00`) and dates (`24/10/2026`) are not joined text. The rule covers screen text, seed and mock data, and e-mail content.
- **All data comes from the API** through `client/src/api/`. No hard-coded bookings, packages or users in components.
- **Call only endpoints that are in `docs/api/`.** If a screen needs one that is missing, **stop and say so** — do not invent it, and do not add it to the mock yourself. A screen task never edits `docs/api/` or `mock/`; the human reads `git diff -- docs/api mock` after every request.
- Every screen that loads data shows three states through the shared component: loading, error with a **Thử lại** (Retry) button that reloads without a page reload, and empty. One request per thing loaded — no repeated requests while waiting.
- Forms: check what the contract requires before sending; after the first try show one message per field next to it, tied with `aria-describedby`; show a `400`'s field messages on the matching fields; keep what the user typed after an error; the submit button cannot send twice while a request is out. The preview upload refuses a wrong type or too large a file before sending, using the contract's limits.
- After an action (send a message, create a booking) the screen updates from the API's answer, without a page reload.
- The signed-in user and token live in one context, read through a hook; sign-out clears them; every request after sign-in sends `Authorization: Bearer`.
- Every route opens directly and after a reload, showing the current state from the API. An unknown path shows a not-found screen. A route that only makes sense after a step (the test payment page, after G7) shows a message, not a blank screen, when opened too early.
- A protected route sends a signed-out user to `/dang-nhap?next=<path>` and back after sign-in. A user of the wrong role sees a "no access" screen, never another role's data. Changing role is signing out and in again, never a link.
- Payment goes to a test-gateway route inside the app, labelled plainly as a test payment, offering success and failure; keep the redirect and result handling a real gateway would need.
- Screen text may be Vietnamese. Code identifiers, comments and documents are English.

## 6. Back-end rules (PA#4)

- Stack of `server/`: Node 22+, Express, PostgreSQL 17 reached only through `DATABASE_URL`, `jsonwebtoken`, `bcryptjs`, Multer for uploads, e-mail through SMTP, and one payment gateway in its sandbox mode (chosen later; its name and test account go into `BACKEND.md`). Every package must install with `npm ci --ignore-scripts`.
- Sign-in gives a JWT signed with `JWT_SECRET` that expires in 24 hours or less. The role always comes from the token, never from the request body.
- Whenever the server compares a date with today (a reminder that is due, a slot in the past), it reads today from `APP_NOW` when that is set.
- The shared functions and test helpers listed in `docs/team/KE-HOACH.md` §10.2 are changed only by Vy, in Vy's pull request; the other members call them and ask Vy for a change.
- Every business rule (R1–R9) is enforced **by the server**, even when the UI also prevents it. Test the failure case of each rule.
- Every route checks authentication and role in middleware; every query that reads a booking, conversation or gallery also checks it belongs to the caller (or the caller is admin).
- Validate every request body; reject unknown fields. Parameterised SQL only — never build SQL from strings.
- Passwords hashed with `bcryptjs`. JWT secret and SMTP credentials come from `server/.env`, which is never committed (`server/.env.example` is).
- Uploaded files: check the first bytes and the size, store them in the folder named by `UPLOAD_DIR`, outside `server/src/`, under a name the server makes up; never serve a path the client chose, and serve a stored file with an image content type, never as HTML.
- The seed recreates GS-1024 and the demo accounts from scratch with one command.

## 7. Git

- Branch per task: `<name>/<task>`, e.g. `vy/f5-clash-check`, `hang/f9-gallery`, `yen/f10-manage-bookings`.
- Commit under the real author's name (`git config user.name`). An assistant never commits as itself and does not add `Co-Authored-By` lines; AI use is recorded in `AI-LOG.md`.
- **One commit per part**: contract, mock, screen, endpoint, test each in their own commit. The message is an English sentence saying what changed (`Add deposit endpoint to payments contract`), never `update` or `fix`.
- Commit **before** each request to the assistant, so each of its changes is its own diff. Contract, then mock, each committed before the front-end code that uses them.
- Before every commit: `npm run check` passes.
- Open a pull request into `main` and name the reviewer in its description (whoever opens the pull request picks the reviewer; see `docs/team/KE-HOACH.md` §6). **Every pull request is approved by a member other than its author, whatever it changes.** Vy reviews and merges the pull requests of Hằng and Yến; a pull request of Vy is reviewed by Hằng or Yến, and either of them may merge it once it is approved and CI is green. Nobody merges a pull request that no other member has approved. CI must be green. Merge with **a merge commit** (no squash, no rebase) so commit ids quoted in `AI-LOG.md` stay valid.
- **Temporary PA#4 exception to the green CI requirement only (12 December 2026).** [Vy](https://github.com/hnatzdzy/grad-studio/pull/84#issuecomment-7649420240), [Yến](https://github.com/hnatzdzy/grad-studio/pull/84#issuecomment-7649791542) and [Hằng](https://github.com/hnatzdzy/grad-studio/pull/84#issuecomment-7651085601) agreed to the following manual review procedure. It takes effect once this policy lands on `main` and expires at **22:00 on 23 December 2026 (Vietnam time, UTC+7)** or upon course guidance, whichever comes first. Then the ordinary green CI rule applies. It first expired at 22:00 on 16 December 2026; on 15 December 2026, after the PA#4 hand-in moved to 23 December, the three members agreed outside GitHub to extend it to the new hand-in time (as Vy reported), and Hằng and Yến confirm that on the pull request that makes this change. Nothing else in the procedure changed.
  1. Keep the original checker, `--strict-values`, runner, workflow and branch protections intact. Report backend **FAIL**. Only the team’s merge decision may allow the strict body mismatch for the JPEG example in `gallery.md` (`GET /api/previews/ph-GS-1020-001`). Consider the iCalendar example in `calendar.md` (`GET /api/bookings/GS-1020/calendar`) separately only after its own PR, SHA, evidence and review. Identify each example by request and expected response, even if line numbers move.
  2. An independent reviewer must verify the exact PR head SHA, record the CI run ID, server test counts, every failing result and its detail on the PR, and approve that revision. The expected and actual HTTP status must both be 200. The only allowed diagnostic is `value: the example shows no body, the answer has …` for the verified file bytes. All other examples, endpoints, gates, build and server tests must pass.
  3. Attach sanitized HTTP evidence on that SHA for access controls, status, Content-Type and actual file contents. Record who reviewed and authorized the decision. Stop for missing evidence, any other error or expiry. Recheck after every SHA change. Keep prior failures in the record. All other review and merge requirements remain in force.
- A branch may start from an unmerged branch of a teammate, at most three levels deep, so that a member does not wait for a merge. The member who continues also reviews the earlier part. Open the pull request of the later branch into `main` only after the earlier one is merged, and bring the earlier branch in with a merge commit, never a rebase.

## 8. AI-LOG.md

One `AI-LOG.md` for the whole project, with a `## PA#n` heading per milestone. Add an entry **the same day** the work is done, in the same branch as the code. From PA#4 the entry is **a file of its own** (see below). Template at the top of `AI-LOG.md`. Each entry has:

- **Who / Tool**: the team member and the exact tool and model (`Claude Code, Claude Opus 5.5`), or `Tool: none`.
- **Request**: what was asked, verbatim or a pointer into `brief.md`.
- **Changed**: files and commit ids. Specific: never "fixed some CSS".
- **Rejected**: what the assistant proposed that we did not keep, and why.
- **Checks**: what the assistant ran vs. what a human checked (widths, W3C, Accessibility pane, test names, mock modes, curl).
- When the assistant got something wrong: **what was wrong, which check caught it, what we told it.**

**One file per entry (from PA#4).** Three people add entries on separate branches, and a line added to the end of one shared file conflicts on every merge. So an entry of `AI-LOG.md` is its own file in `docs/ai-log/entries/pa4/` (`pa5/` for PA#5), and an entry of `brief.md` is its own file in `docs/brief/entries/pa4/`. The name is `<YYYY-MM-DD>T<HH>-<MM>-<first name>-<task>.md`, with the time **read from the clock**, never typed from memory. Two branches then add two different files and never conflict.

- Do not edit `AI-LOG.md` or `brief.md` in a feature branch. A pull request that changes either file, other than the rebuild below, is sent back by its reviewer.
- `AI-LOG.md` and `brief.md` at the root are built from the files with `npm run logs:build` **only when we hand in**; `npm run logs:check` must then pass. Never type between the `<!-- … -->` marker lines; the build replaces it. The steps, the mistakes to avoid and the hand-in checklist are in `docs/ai-log/README.md`.
- Entries of PA#1 to PA#3 stay in `AI-LOG.md` and `brief.md`; do not move or retitle them.
- Fill only the `pending` lines of your own entry. To correct an entry, add a dated line `- **Update (<date>):** …` to its file; never rewrite or delete the entry.

**Entry headings carry no number and have the time.** Head every new entry `### <YYYY-MM-DD HH:MM> — <name> — <task>`, for example `### 2026-12-05 09:30 — Vy — Server skeleton`, with the same date and time as the file name. Entries already merged into `main` keep their numbers; do not renumber or retitle them. Point to an entry by its date and task, or by a commit id, never by a number alone.

Never invent an entry, an error, or a check. An entry that contradicts the code or history scores 0.

When you are an assistant finishing a task, **end your reply with a draft AI-LOG entry**, written as the text of its entry file (heading with the time, file name from the clock), for the human to correct and commit. Never append it to `AI-LOG.md`.

## 9. Never

- Never rewrite pushed history (`push --force`, `rebase`, `commit --amend`, `filter-branch`).
- Never commit `node_modules/`, `.env`, `*.db`, `server/uploads/` or the folder in `UPLOAD_DIR`, or the payment gateway's credentials (they go only into `server/.env` and `marking.env`).
- Never call `cors()` with no options; with the Vite proxy the app needs no CORS, and an allowed origin is read from `CORS_ORIGIN`.
- Never build a query from strings (template strings or `+` with request data); request data goes in as parameters, and a sort or filter field name is checked against a list.
- Never change a test, the contract or the seed to make something pass. Stop and say so.
- Never add a package that needs an install script or native code (`bcrypt`, `sharp`, `better-sqlite3`, an ORM that downloads an engine).
- Never add a dependency, a framework or a CDN link without a team member's approval.
- Never fake a feature: no hard-coded success, no button that only changes the UI when the API should decide.
- Never edit another member's feature without telling them.
- Never run two assistants in the same working copy. Each assistant works in its own git worktree (`git worktree add ../<folder> -b <name>/<task> origin/main`) on its own branch, runs its own `npm ci`, and uses its own port and `DATABASE_URL`. A branch is checked out in one worktree only. Assistants of different members, each in their own clone, and several assistants of one member, each in their own worktree, may run at the same time.
- Never make up prompts, checks, results or someone else's work in any document.

## 10. Done means checked

A task is done only when:

1. `npm run check` passes (and `npm test` once tests exist).
2. The relevant part of the GS-1024 story works with the real role's demo account.
3. Front end: `npm run build`, then `npx vite preview` with the network off; each route opened **directly** (not by clicking from home) at 360 / 768 / 1280 px; mock modes `slow`, `error`, `empty` each show the right state and Retry recovers in `normal`; the mock's request log matches the contract; Accessibility pane shows the landmarks and labels; W3C checker on the rendered `<html>` from DevTools shows 0 errors.
4. Back end: the contract examples for the endpoint pass; the failure case of each rule it enforces is tested.
5. `docs/api/` and the entry files of the brief and of `AI-LOG.md` (§8) are updated in the same branch.
