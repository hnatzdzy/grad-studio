# Review corrections of the customer focus fix: evidence (11 December 2026, 13:43 brief)

Brief: `docs/brief/entries/pa4/2026-12-11T13-43-hang-review-customer-focus-fix.md`, committed in `56d122e2caf4b8f0fa2a2a4a579bf466480121de`. Report: the dated section *Review corrections* of [`../../pa4-r7-sync-customer-focus-20261211.md`](../../pa4-r7-sync-customer-focus-20261211.md). Every run here was done by Claude Code (Claude Opus 5.5) for Hằng, one at a time, in the main working copy. The evidence of the first turn (folders beside this one) was not changed: its 304 PNG still match `../screenshots.sha256`.

## Builds and environment

| Build (scratchpad, not `client/dist/`) | `index.html` SHA-256 | What |
| --- | --- | --- |
| original | `27c038bf26a6b872c3ee0d68f5134f29d536ef5d9d3ca8fdac4d8bb4b8002d71` | the client of `365673b`/`56d122e`, no focus fix (the build of the committed red baseline) |
| review-before | `53c405e57f554549ce9ac931f5afa99f38f896a10655beb8cd6eb3a35684fa0b` | the first fix as handed over (the “after” build of the first turn) |
| review-after | `9caa51bd96d102471955f0abf851117d7c37e346e464a7c1d74ace2a3f0a412d` | with this turn's corrections |

Same runtime, wrapper, database rules and Nu as `../README.md`: Windows 11, Node 22.20.0, headless Chrome 158.0.8127.108, PostgreSQL 17.11 in `gradstudio-hang-pg17-test` at `127.0.0.1:55437/gradstudio_test` (container started for this turn, stopped at the end, 0 other sessions before each reset), vnu 26.12.9 `92b0cb70…` with OpenJDK 21.0.8 at `C:/Program Files/Android/openjdk/jdk-21.0.8/bin/java.exe`. No full server run (UI and harness only).

## Runs

| File / folder | Harness | Build | Result |
| --- | --- | --- | --- |
| `guard-original/`, `.txt` | new `focus-guard.browser.mjs` (SHA-256 `c41ad0909ca5001dd884a3868f53a71c22383537777d5bc44bbff31eff6865bb`) | original | **42/65** |
| `guard-before/`, `.txt` | same | review-before | **51/65** |
| `guard-after/`, `.txt` | same | review-after | **65/65**; same 65 names, same order in all three |
| `f1-geometry-compare.txt` | written from the three `guard-*/results.json` (`observations[].f1`) | — | F1 geometry per configuration, original vs review-after and review-before vs review-after |
| `targeted-after/`, `.txt` | unchanged `../focus-targeted.browser.mjs` (`3b73f8da…`) | review-after | **86/86**, same names and order as `../targeted-after` |
| `shell-matrix-after/`, `.txt` | unchanged `../../pa4-remaining-verification-20261211/shell-matrix.browser.mjs` (`78fc3eae…`) | review-after | **437/447**; the same 10 F-D native date/time failures as `../shell-matrix-after`; same 447 names |
| `f9-acceptance-unpaid/`, `-paid-link/`, `-final-link/`, `.txt` | unchanged `../../f9-payment-ui.browser.mjs`, `--vnu` | review-after | **80/80, 38/38, 40/40**; Nu 8, 3, 3 documents 0/0 |
| `customer-chat-text-size/`, `.txt` | unchanged `customer-po36-ui.browser.mjs --scenario text-size`, `--vnu` | review-after | **153/153**; Nu 12 documents 0/0 |
| `customer-catalogue-32/`, `.txt` | unchanged `customer-final-verification.browser.mjs --scenario catalogue-32`, temporary env file with only `DATABASE_URL` (deleted), `--vnu` | review-after | **79/79**; Nu 9 documents 0/0 |
| `screenshots.sha256` | SHA-256 of the 216 PNG of this folder | — | — |
| `png-subset-proposal.txt` | 160 PNG paths (41.1 MB) across this folder and the first turn's folders, if a subset is committed | — | see the report |

Three earlier versions of `focus-guard.browser.mjs` were run and left in the scratchpad, not here: the first could not place its cases at 1280 × 900 (the page scrolls 26 px), the second had check names that followed the observed bar state (64 vs 65 checks), the third did not pass the 600 px height to the resize run. Their outputs are not evidence of the product.

## What `focus-guard.browser.mjs` checks

It adds checks; it does not change `../focus-targeted.browser.mjs` or the matrix. On `/chon-anh/GS-1020` as Linh it puts photo 9's check box or zoom button at a chosen place by scrolling, focuses the stop before it without scrolling, presses Tab (or Shift+Tab) once and compares `scrollY` and the stop's box before and after. A spy on `Element.prototype.scrollIntoView` records every call the page makes, so a scroll with no call is the browser's own.

- Configurations: 1280 × 600 at 16 px (bar hidden), 768 at 16 px and 768 at 32 px (bar sticks), 360 at 32 px (bar static); in one page, 768 → 1280 → 768 at 16 px (600 high) and 360 → 768 → 360 at 32 px; then F9 → `/chat` by its header link.
- Cases per state: Tab and Shift+Tab to a stop wholly between the header and the bar's top (or the window's bottom): `scrollY` must not change. Tab to a zoom button 8 px into the sticking bar: it must end wholly above the bar. Shift+Tab to a check box whose bottom is 8 px below the header: it must end wholly below the header. A mouse click on a wholly visible check box: no scroll.
- Properties: `--cu-g-bar-room` equals the bar's height where it sticks and is unset or `0px` where it is hidden or static; `--cu-g-header-room` equals the header's height; both gone on `/chat`, and `/chat` keeps the scroll padding it has when opened directly.
- F1 `/` in the 8 configurations of the targeted script: the dots and the focused pause/play inside the window, over no hero text (text-node rectangles) and no dot, no horizontal scroll; the geometry is kept for the comparison.

Limits: headless Chrome only, zoom emulated, CDP key events; “wholly” is geometry; the cases use one photo per state.

## Hygiene

- JSON formatted with Prettier after the runs; TXT and `html/`, `rendered/` documents raw.
- No token in the folder (`grep -rlIE "eyJ[A-Za-z0-9_-]{10,}\."`: nothing).
- `client/dist/` 99 files and the 3669 files that were in `checks/` before the first turn: per-file SHA-256 identical to the start of the first turn.
- **Trailing whitespace, kept byte for byte (36 files of this folder):** `customer-catalogue-32.txt`; `customer-catalogue-32/html/` 9; `customer-chat-text-size/html/` 12; `f9-acceptance-unpaid/rendered/` 8; `f9-acceptance-paid-link/rendered/` 3; `f9-acceptance-final-link/rendered/` 3. The exact paths are in the report.
