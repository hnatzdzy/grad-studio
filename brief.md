# brief.md — what we actually gave the assistant

The PA#2 brief is in the history (`git show 3c17687:brief.md`); this file replaces it for PA#3.

This file holds the prompts we gave our assistants, **in the order we gave them**, pasted before the work they started. It is not a summary written afterwards. The standing constraints live in `AGENTS.md`; each section below adds what a milestone or task needed on top of them.

---

## PA#3 — standing brief (paste before the first line of React code)

> Status: draft written 2026-11-18. Finalise and paste into the assistant before the first React commit (sprint 1), then record the date here.

You are helping a three-person team build the front end of GradStudio for PA#3. Read `AGENTS.md` first; everything in it applies.

**What to build.** The whole main flow G1–G11 for four roles, as a React app made with Vite in `client/`, with `react-router`. Every screen's data comes from the API described in `docs/api/`, served during PA#3 by `mock/server.mjs` on port 3001 (`PORT`; Vite forwards `/api` to it in both `server.proxy` and `preview.proxy`). In PA#4 the same contract will be served by Express on the same port, so the front end must not depend on anything mock-specific.

**Screens.** Our Figma frames (link in `docs/design/README.md`) at 360, 768 and 1280 px are the design. Layout and wording may differ from the lecturer's three screens; behaviour may not differ from the brief.

**Constraints the assistant must not break.**

- Stack: React + Vite + react-router, plain CSS with the custom properties in `client/src/styles/tokens.css`. No CSS framework, no UI kit, no other JavaScript framework, no form library, **no new dependency** — if you think one is needed, ask first and wait.
- Mobile first; breakpoints `48rem` and `80rem` with `min-width`; no fixed widths; no horizontal scroll at 360, 768, 1280 px; no `overflow-x: hidden` on html/body/wrappers.
- Spacing only from `--space-*`; body text ≥ 16 px; contrast ≥ 4.5:1; stand-alone buttons and links ≥ 44 px tall; no `!important`.
- Semantics: header/nav/main/footer; one `<h1>` per screen; no skipped heading level; `<button>` for actions, router `<Link>` for navigation; every input has a visible `<label>`; every image has `alt`. No link to `#`, no demo controls.
- **Follow `docs/api/`.** Call only the endpoints it lists, with the fields it lists. If a screen needs an endpoint or a field that is not there, **stop and tell us**; do not invent it. **Do not edit anything in `docs/api/` or `mock/`** — we change the contract ourselves, in its own commit, and we read `git diff -- docs/api mock` after every request.
- Relative paths only: `/api/...`, never `http://localhost:3001/...`.
- Data: only through `client/src/api/`; nothing the user sees on a main-flow screen is written into a component. Every data-loading screen uses the shared async view: loading, error with **Thử lại**, empty.
- Forms: check what the contract requires before sending; after the first try, one message per field next to it (`aria-describedby`); a `400`'s field messages on the matching fields; values kept after an error; the submit button cannot send twice. The preview upload refuses a wrong type or size before sending.
- After an action, update the screen from the API's answer, without a page reload. An unknown path shows a not-found screen.
- Sign-in with the demo accounts; each role lands on its own home; a protected route goes to `/dang-nhap?next=…` and back.
- Use the exact status names and the GS-1024 story from `AGENTS.md` §1.
- Fonts and CSS are bundled by Vite; nothing is loaded from a CDN.

**How done is checked.** Each step G1–G11 of the task walked with the demo accounts through the app's own links and buttons; `npm run build` then `npx vite preview` with the network off; open each route **directly** (and after a reload) at 360, 768, 1280 px; restart the mock with `MOCK_MODE=slow`, `error`, `empty` and check the loading, error + Retry and empty states, then Retry back in `normal`; the mock's request log shows only contract endpoints and no repeated requests; W3C checker on the rendered `<html>` outerHTML (0 errors); DevTools Accessibility pane for landmarks and labels; `npm run check` passes.

**When you finish a task,** list the files you changed and end with a draft AI-LOG entry.

---

## PA#3 — task prompts

<!-- Paste each task prompt here, in order, before giving it to the assistant:

### <date> · <member> · <task>
<the prompt, verbatim>
-->

### 2026-11-21 · Vy · restructure the PA#2 repository for PA#3

Tool: Claude Code (Claude Opus 5.5), with this folder and the 18/11 scaffold folder `grad-studio/` open. Recorded after the session, verbatim:

> đọc PA#3 và xem thử mình nên cấu trúc lại như thế nào ở bên git của pa2 và tiếp tục thực hiện

### 2026-11-22 · Vy · review and publish the layout branch

Tool: OpenAI Codex (GPT-6). Excerpts from the user's handoff in this conversation, recorded before the documentation corrections; initial read-only review and the local Git identity correction had already happened:

> `git config user.name` đang là `NhatVy177`. Rubric đọc tên tác giả trong commit, nên nên đặt `git config user.name "Nguyễn Nhật Vy"` cho các commit sau.
>
> Theo `AGENTS.md`, các commit không có dòng `Co-Authored-By`.
>
> Xem lại các diff, rồi push nhánh, mở PR để Hằng hoặc Yến review, và xem CI lần đầu có xanh không.

The handoff also says the standing brief needs a team member's approval before React work. This task reviews the layout and prepares its PR; it does not implement auth, the mock or React, and does not delete the old scaffold directory.

