### 2026-12-10 13:35 — Hằng — Verify the customer PO36 flow through the real F3/F6 interface

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-10T11-49-hang-customer-po36-ui-acceptance.md`, committed in `e4dae7d`.
- **Git state:**
  - HEAD `e4dae7d`, empty index, no `MERGE_HEAD`.
  - Untracked before: `client/dist/` and the five expiry-audit files. Their SHA-256 values were taken at the start and compared at the end: unchanged. They were not staged, edited or run.
  - Nothing was staged, committed or pushed.
- **Added (untracked):**
  - `checks/customer-po36-ui/customer-po36-ui.browser.mjs`: the harness, scenarios `change` and `costume`. Node built-ins only, CDP with three temporary Chrome profiles (customer, customer with Chrome font size 32 px, admin), UI sign-in through the route guard, local Nu.
  - `checks/customer-po36-ui/setup.mjs`: resets and seeds the test database; refuses while other sessions are connected.
  - `checks/customer-po36-ui/README.md`.
  - `checks/customer-po36-ui/results/change/` and `results/costume/`: rendered `.html.txt`, AX, keyboard, UI-state and API JSON, sanitised `network.json`, PNG files, `results.json`, `w3c.json`.
  - `checks/customer-po36-ui-acceptance-20261210.md` and this entry.
- **Not changed:** client, server, contracts, mock, seed, migrations, shared helpers, Yến's and Vy's source, the Admin and F9 harnesses and their evidence, root `AI-LOG.md`/`brief.md`, `client/dist/`, the expiry files. No package added or downloaded.
- **Checks run by the assistant.** Automated only: no person, no screen reader, no DevTools pane.
  - DB `127.0.0.1:55437/gradstudio_test`, one run at a time; before each reset Express stopped, 0 other sessions, ports free. Express with a random JWT secret, gateway and SMTP variables empty, `APP_NOW=2026-10-23T14:00`. Temp build (`index.html` `7f3be183…`) and upload folder outside the repo, deleted afterwards; Chrome profiles removed by the harness.
  - Customer actions all through the UI: Hoa's `/yeu-cau` form with keys (reached from her chat), the app's navigation to `/chat`, reload/Back/Forward/typed URLs, **Tải tin mới** and **Đồng ý** with keys, a stale tab's **Đồng ý** with the mouse. Thảo on A1 in her own profile: new proposal and booking GS-1025. The harness sent GET requests only (6 in all, tagged `api-inspect`).
  - `change`: **75/85**. The 10 failures are four real findings in Hằng's customer chat: the invalidation reason is never shown; the ended card says *Đã có đề xuất mới* when there is none (`MessageItem.jsx:82`); the list row says *Chưa có đề xuất lịch* (`ThreadList.jsx:44`); focus is lost after **Đồng ý**. The server answers matched the contract at every step: one POST for two Enter presses, receiving `conversationId` = sent one, `invalidated` with the exact reason, history byte-equal, one answer POST with the new ID, 409 for the stale tab.
  - `costume`: **31/31**. Adding then removing `Thuê áo cử nhân` through the form kept `prop-offer-accepted` accepted with the same snapshot; no booking. `Thuê áo dài` not exercised.
  - Nu 26.12.9 (local jar `92b0cb70…`, OpenJDK 21.0.8): `change` 11 and `costume` 3 customer documents, **0 errors, 0 warnings**.
  - `npm run check`: passed with every new file present.
  - Whitespace on the 69 new text files (the 29 PNG files excluded): LF only, no CR, final newline. `git diff --no-index --check` reports only line 12 of the 14 rendered `.html.txt` files, whitespace inside the rendered `<head>`, kept byte for byte; their SHA-256 values still match the Nu manifests.
- **Went wrong (harness, not product):**
  - The first `change` run read card titles with `innerText`, which the CSS upper-cases; fixed to `textContent`.
  - The first `costume` run passed an element where a boolean was needed in `tabTo`; fixed.
  - Prettier reformatted the harness after the runs, so both scenarios were run again with the formatted file. Every rerun started from a fresh seed and gave the same counts.
- **Not done:** screen reader, Accessibility pane, contrast, touch, other browsers, page zoom, keys at 32 px text, Retry after a failed load (would need a mocked or stopped API). Admin/F9 acceptance and the full server/PA3/PA4 suites were not rerun (outside the brief).
- **Open:** F1–F4 as a separate customer-chat fix with this harness as its regression, after review; O1 (the form does not start from the latest request) for Hằng to decide.

- **Update (2026-12-10 13:41, Codex review):** Codex read MessageItem.jsx, ThreadList.jsx, ThreadWorkspace.jsx, BookingRequestPage.jsx and the harness/report/log. The missing invalidated mapping/reason and post-answer focus target are consistent with the reported failures. It independently counted change85checks/75passes/10failures and costume31/31, verified all14rendered HTML hashes against both Nu manifests (0errors/0warnings), matched harness SHA-256 `47783fcbd709a8fb112ea629cd5492684fa4d9074b0d4b1e5b193c5a5eb0fcb0` and ran syntax checks on both new modules. No browser/Nu/DB suite was rerun by Codex. Stale-tab focus remains an observation, not an additional failed check. O1 will be handled separately from the four chat findings; no source change or stage/commit/push occurred during this review.

- **Update (2026-12-10 13:44, Codex approved evidence commit):** Hằng approved separate commits for the baseline evidence, this entry and the customer-chat fix brief. Codex ran `npm run check` successfully before evidence commit `537dc201b1868d3cc9a8584ed74e37ecbad90c44` (97 files). Byte checks and the unrestricted staged whitespace check found exactly14 raw-HTML exceptions, each at line12; a command-scoped check excluding only those14documents passed. Their hashes remain identical to the Nu manifests, with no HTML edits or Git configuration changes. The five expiry files were hashed before committing and remain outside these groups. No DB/browser/Nu suite was rerun, no feature source was changed and no push was performed in this commit turn.
