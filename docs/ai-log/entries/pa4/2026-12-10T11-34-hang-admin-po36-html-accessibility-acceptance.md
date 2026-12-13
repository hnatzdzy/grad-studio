### 2026-12-10 11:34 — Hằng — Check the rendered HTML, accessibility tree and keyboard of the Admin PO36 flow

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-10T11-08-hang-admin-po36-html-accessibility-acceptance.md`, committed in `030bf75`.
- **Git state:**
  - HEAD `030bf75`, empty index, no `MERGE_HEAD`.
  - Untracked before: `client/dist/` and the five expiry-audit files. Their SHA-256 values were taken at the start and compared at the end: unchanged. They were not staged, edited or run.
  - Nothing was staged, committed or pushed.
- **Added (untracked):**
  - `checks/pr86-accessibility/admin-po36-a11y.browser.mjs`: the harness. Node built-ins only, CDP with two temporary Chrome profiles, one of them with Chrome's font-size preference at 32 px. It runs the local Nu.
  - `checks/pr86-accessibility/setup.mjs`: resets the database and seeds it, and refuses to run while other sessions are connected.
  - `checks/pr86-accessibility/README.md`.
  - `checks/pr86-accessibility/results/`: 25 rendered `.html.txt` documents, AX and keyboard JSON, 65 PNG files, `results.json`, `w3c.json`.
  - `checks/pr86-admin-po36-accessibility-20261210.md` and this entry.
- **Not changed:** client, server, contracts, mock, seed, helpers, Yến's and Vy's source, the F9 harness, `checks/pr86-integration/`, root `AI-LOG.md`/`brief.md`, `client/dist/`, the expiry files.
- **Checks run by the assistant.** Automated only: no person, no screen reader, no DevTools pane.
  - Run on the DB `127.0.0.1:55437/gradstudio_test`, sequentially.
  - Before each reset: Express stopped, 0 other sessions, ports free.
  - Express with a random JWT secret, no gateway or SMTP, `APP_NOW=2026-10-23T14:00`. Temp build and upload folders outside the repo, deleted afterwards.
  - Final harness run: **333/335**. The 2 failures are real: focus goes to `body` after **Gửi đề xuất vào chat** and after **Tạo booking** (Yến's `Planner.jsx` `send` and `BookingPanel.jsx`). The same result came in all three runs.
  - Nu 26.12.9, local jar `92b0cb70…`, OpenJDK 21.0.8 already installed: **25 rendered documents, 0 errors, 0 warnings**.
  - States:
    - Hoa invalidated the proposal and later accepted the new one through the customer **API**.
    - Thảo sent the new proposal and created GS-1025 on A1 with **keys only**.
    - No answer was simulated, and no disabled control was forced.
  - `npm run check`: passed with every new file present.
  - Whitespace on the 102 new text files: LF only, no CR, final newline. `git diff --no-index --check` reports only line 12 of the 25 rendered `.html.txt` files, whitespace inside the rendered `<head>`. That is kept byte for byte, as in the committed F9 rendered files.
  - The first report draft gave wrong JSON counts (47 `ax`, 22 `keyboard`). They were recounted from the folder (61 and 9) and corrected before the hand-over.
- **Went wrong (harness, not product):**
  - The two trial runs exposed several harness errors, each fixed and rerun from a fresh seed. They are listed in the report: PNG files saved as JSON, the role of native date inputs, the inbox toggle matched by its text, Shift+Tab compared on geometry, PageDown measured while scrolling still animated, and the header Menu check.
  - At 360 px the earlier header check had passed only because of A1's own `nav`.
  - Nu with Java 11 failed with `UnsupportedClassVersionError`; Java 21 was used.
- **Not done:** screen reader, the DevTools Accessibility pane, contrast, a person judging focus visibility, the browser text-size slider moved in a visible browser, page zoom, other browsers or touch devices. No CI.
- **Earlier evidence, separate:** the #86 integration browser run (18/18, root font 200 %); Codex's review; CI 641/641 on the published #84.
- **Open:** the two focus findings, to send to Yến; the expiry policy with Vy; legacy extras with Yến.

- **Update (2026-12-10 11:41, Codex review):** Codex independently read the harness, setup, results, Nu JSON, README and affected A1 source. It verified 335 records/333 passes/two focus failures, all 25 HTML hashes against Nu's document list, the four primary file hashes in the report, 65 valid PNG signatures and 102 new text files. It viewed `keyboard/send-focused-1280.png` and `shots/invalidated-text-200-360-booking.png`, and ran syntax checks on both new modules. The two known expiry test blob hashes are unchanged. Codex did not rerun the browser, Nu or DB checks. The report wording was corrected: `FOCUS === null` does not distinguish body from html and does not record the next Tab destination; a status role does not prove a screen-reader announcement. The proposal-form key change at Planner.jsx:656 explains its remount. Findings remain owner Yến's; no UI/source change, stage, commit or push was made.

- **Update (2026-12-10 11:45, Codex approved evidence commit):** Hằng approved the evidence/report and AI-LOG as two separate local commits and confirmed she had messaged Yến. Codex ran `npm run check` successfully before evidence commit `946c7fdb4c089fa8fa6fae8e6cd20187dbf6cdd5` (166 files). Byte checks and the unrestricted staged whitespace output confirmed exactly 25 raw-HTML exceptions, each at line12; a command-scoped check excluding only those 25 documents passed. Their hashes remain identical to the Nu manifest, with no HTML edits or Git configuration changes. The remaining text files passed whitespace checks. No browser/Nu/DB suite was rerun and no source fix or push was performed. The five expiry files remain outside these commit groups; their hashes were recorded before committing for a final comparison.
