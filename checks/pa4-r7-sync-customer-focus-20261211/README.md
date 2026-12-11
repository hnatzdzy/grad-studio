# R7 synchronization integration and customer focus fixes: evidence (11 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-11T12-31-hang-integrate-r7-sync-and-fix-customer-focus.md`, committed in `15f4af0350b0a9d62b7c54cd047ade6a026e73eb`. Report: [`../pa4-r7-sync-customer-focus-20261211.md`](../pa4-r7-sync-customer-focus-20261211.md). Every run here was done by Claude Code (Claude Opus 5.5) for Hằng, one at a time, in the main working copy. None of it is a manual check, a screen-reader check, real browser zoom, a sandbox payment or CI.

## Source and environment

| | Value |
| --- | --- |
| Merge commit | `365673bf554c496d4d64fb989c708949f2c963e1` (parents `15f4af0` and #77 `b325a1f`), tree `304f2f26932360042fca985c278485cbaee66344` |
| Server tree under test | the merge commit; `git diff HEAD -- server` empty during and after the runs (the UI edits below touch `client/` only) |
| UI under test | the merge commit plus the uncommitted edits of `catalogue.css`, `gallery.css`, `useBarSticks.js` (diff in the report) |
| Builds (scratchpad, not `client/dist/`) | **before**: the merge commit's client, `index.html` SHA-256 `27c038bf26a6b872c3ee0d68f5134f29d536ef5d9d3ca8fdac4d8bb4b8002d71`, the same hash as the build of the committed red baseline (`01944cf`); the client source is unchanged between them. **after**: with the three edits, `index.html` `53c405e57f554549ce9ac931f5afa99f38f896a10655beb8cd6eb3a35684fa0b`. Both `npx vite build --outDir <scratchpad> --emptyOutDir`, exit 0, the known >500 kB chunk warning |
| Runtime | Windows 11, Node 22.20.0, headless Chrome 158.0.8127.108 (`--force-prefers-reduced-motion`), PostgreSQL 17.11 in `gradstudio-hang-pg17-test` at `127.0.0.1:55437/gradstudio_test` |
| Nu | `vnu.jar` 26.12.9 (`e927f78`), SHA-256 `92b0cb708e011d7e3267f53746291a56149b1b355d6eca209b5252fdae534191` (the file already on disk from an earlier session), OpenJDK 21.0.8 at `C:/Program Files/Android/openjdk/jdk-21.0.8/bin/java.exe` (`java -version` checked). Only documents rendered in these runs were validated |
| Express and tests | through a scratchpad wrapper that reads only `DATABASE_URL` from `server/.env`, refuses any target other than `127.0.0.1|localhost:55437/gradstudio_test`, drops `VNP_*`, `ZALOPAY_*`, `SMTP_*`, `MAIL_*`, `JWT_*`, and sets a random `JWT_SECRET`, `APP_NOW=2026-10-23T14:00` and a temporary `UPLOAD_DIR`. No gateway, SMTP or Internet host |
| Database | Docker Desktop was already running; the container was stopped and was started for this turn. 0 other sessions before every reset. Each browser scenario: refuse if port 3001 is taken, fresh seed by the scenario's existing setup script, Express, harness, Express stopped. Container stopped at the end |

## Runs

| File / folder | What | Result |
| --- | --- | --- |
| `server/r7-admin.tap` (+ `.exit.txt`, `.stderr.txt`, `.time.txt`) | `node --test --test-concurrency=1 --test-reporter=tap test/R7-admin-payment-expiry.test.js` | **21/21**, 0 fail/cancelled/skipped/todo, 20.4 s. The start line of `r7-admin.time.txt` was printed in UTC (05:44:32 UTC = 12:44:32 +07) |
| `server/server-full.tap` (+ `.exit.txt`, `.stderr.txt` empty, `.time.txt`) | `node --test --test-concurrency=1 --test-reporter=tap "test/*.test.js"`, **once**, 0 other DB sessions at start | **680/680**, 84 suites, 0 fail/cancelled/skipped/todo, 346.5 s, exit 0, 12:44:59–12:50:45 +07 |
| `shell-matrix-after/`, `.txt` | the **unchanged** `../pa4-remaining-verification-20261211/shell-matrix.browser.mjs` (SHA-256 `78fc3eae…c8f2`), after build | **437/447**, exit 1: the 10 F-D native date/time checks only. Same 447 names in the same order as the committed red baseline (431/447) |
| `targeted-before/`, `.txt` | new `focus-targeted.browser.mjs` (SHA-256 `3b73f8da9db4ee88288ffcba3138c0294c53080ad19ba96a3cccf89713738c14`), **before** build | **55/86**, exit 1 |
| `targeted-after/`, `.txt` | same script, **after** build | **86/86**, exit 0. Same 86 names in the same order |
| `targeted-before-run1/`, `targeted-after-run1/` (results.json and .txt only) | an earlier revision of the same script | **superseded**, 55/87 and 85/87: the bar-growth check ran at 1280 px where the bar is hidden (`display: none` from 80rem), and the after build then lacked the F1 hero-padding change. Screenshots removed |
| `f9-acceptance-unpaid/`, `-paid-link/`, `-final-link/`, `.txt` | `../f9-payment-ui.browser.mjs --mode acceptance` (SHA-256 `1b147b30…`), setups `unpaid`, `paid-link`, `paid-edited`, after build, `--vnu` | **80/80, 38/38, 40/40**; same names as `../pa4-remaining-verification-20261211/f9-acceptance-*`; Nu 8, 3, 3 documents, 0 errors, 0 warnings |
| `customer-chat-text-size/`, `.txt` | `../customer-po36-ui/customer-po36-ui.browser.mjs --scenario text-size` (SHA-256 `0fc3378a…`), after build, `--vnu` | **153/153**; the 152 names of `../customer-po36-ui/results-after-layout/text-size` plus one check added to the harness later (`8bb3e80`); Nu 12 documents 0/0 |
| `customer-catalogue-32/`, `.txt` | `../customer-final-verification/customer-final-verification.browser.mjs --scenario catalogue-32` (SHA-256 `1997800e…`), `--fixture-env` = a temporary file with only `DATABASE_URL` (deleted), after build, `--vnu` | **79/79**: the 78 names of `../pa4-integration-20261211/customer/catalogue-32` plus the Nu check (9 documents 0/0). A first attempt without `--fixture-env` stopped at its env check before any page check; it is not kept here |
| `screenshots.sha256` | SHA-256 of every PNG in this folder (304) | for a subset commit, see the report |

## The new script

`focus-targeted.browser.mjs` reads `FOCUS_PROBE` byte for byte from the matrix harness at run time (its SHA-256 is in `results.json`), so “entirely obscured”, “outside sideways”, “under the header” and “ring” are the matrix's own predicates. It adds, per configuration (360, 768, 1280 at 16 px; 360, 768, 1280 at 32 px; zoom emulations 640@DPR 2 and 320@DPR 4; and 1280 × 600 at 32 px):

- F9 `/chon-anh/GS-1020` as Linh: Tab through the whole page, then Shift+Tab from the last stop back to the first (36–42 stops, 24 photo controls); a photo control must lie wholly between the sticky header's bottom and the sticking bar's top (geometry) and not overlap the bar; the last tile's controls; ticking with Space past the package limit (local draft only, nothing saved) so that the limit message and the save button make the bar taller, then the focused check box and the next Tab/Shift+Tab stops; where the bar is static (text 200 %/360) or hidden (1280), that `--cu-g-bar-room` is unset or `0px`.
- Navigation: `/chat` (header link) and `/yeu-cau` (history `popstate`, no link on F9) after F9, and Back to F9, at 32 px/360, 32 px/768 and 16 px/768: no `--cu-g-bar-room` on `<html>` outside F9, the same `scroll-padding` as the page opened directly, the property set again on F9.
- F1 `/`: pause/play and the five dots by Tab, each inside the window sideways, wholly in view, a ring, at least 44 × 44 CSS px, its name, one `aria-current` dot, no horizontal scroll; pause/play not over a dot; the group and the focused control not over the hero text (text-node rectangles); Enter toggles pause/play and keeps focus.

Limits: Chrome headless only; zoom is emulated; Space/Tab are CDP key events; “in view” is geometry, it does not say what a person perceives; the scroll position comes from the browser's own focus scrolling plus the page's handler.

## Hygiene

- JSON was formatted with Prettier after the runs; TXT, TAP and `html/*.html.txt`, `rendered/*.html.txt` are raw.
- No token, password or secret in the folder: `grep -rlIE "eyJ[A-Za-z0-9_-]{10,}\."` finds nothing.
- `client/dist/`: 99 files, per-file SHA-256 identical at start and end. The 3669 files that were in `checks/` before this turn: identical per-file SHA-256 at start and end.
- **Trailing whitespace, kept byte for byte (36 files):** the rendered HTML documents of `customer-catalogue-32/html/` (9), `customer-chat-text-size/html/` (12), `f9-acceptance-unpaid/rendered/` (8), `f9-acceptance-paid-link/rendered/` (3), `f9-acceptance-final-link/rendered/` (3), and the raw output `customer-catalogue-32.txt`. The exact list is in the report.
