# Remaining PA#4 verification: evidence (11 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-11T10-26-hang-complete-remaining-pa4-verification.md`, committed in `01944cfe89d506a7d979f8a61798ed8c33a3a4a7`. Report: [`../pa4-remaining-verification-20261211.md`](../pa4-remaining-verification-20261211.md). Every run here was done by Claude Code (Claude Opus 5.5) for Hằng, one at a time, on the local integrated tree. None of it is a manual check, a screen-reader check, a sandbox payment or CI.

## Source and environment

| | Value |
| --- | --- |
| HEAD / tree under test | `01944cf`; since the integration merge `5a9d40d` only `BACKEND.md`, the integration evidence and brief/AI-LOG files changed, no source, test or contract |
| Client build | `npx vite build --outDir <scratchpad>/build-01944cf --emptyOutDir`, exit 0, the known >500 kB chunk warning; `index.html` SHA-256 `27c038bf26a6b872c3ee0d68f5134f29d536ef5d9d3ca8fdac4d8bb4b8002d71`. `client/dist/` was not used or touched |
| Runtime | Windows 11, Node 22.20.0, headless Chrome 158.0.8127.108, PostgreSQL 17.11 in `gradstudio-hang-pg17-test` at `127.0.0.1:55437/gradstudio_test` |
| Nu | `vnu.jar` 26.12.9 (SHA-256 `92b0cb708e011d7e3267f53746291a56149b1b355d6eca209b5252fdae534191`, already on disk) with the OpenJDK 21.0.8 already installed under `C:/Program Files/Android/openjdk/`. Nothing downloaded or installed; only the **new** documents rendered in these runs were validated |
| Express | started through a scratchpad wrapper that reads only `DATABASE_URL` from `server/.env`, refuses any target other than `127.0.0.1|localhost:55437/gradstudio_test`, removes `VNP_*`, `ZALOPAY_*`, `SMTP_*`, `MAIL_*`, `JWT_*`, and sets a random `JWT_SECRET`, `APP_NOW=2026-10-23T14:00` and a temporary `UPLOAD_DIR`. For the walk-through only, it also sets `VNP_TMN_CODE=WALKTEST` and a random per-run `VNP_HASH_SECRET` (see `walkthrough/`). No gateway, SMTP or Internet host was contacted |
| Database | Docker Desktop was not running; Claude started it and the container with Hằng's standing permission in the brief. 0 other sessions before each reset. Each scenario: Express stopped, fresh seed by the scenario's existing setup script, Express started, harness, Express stopped. The container and Docker Desktop were stopped at the end, with no other container running |

## Runs

| Folder / file | Harness (unchanged unless marked new) | Result | Earlier evidence it repeats on the new tree |
| --- | --- | --- | --- |
| `guard-main/`, `.txt` | `checks/pr86-focus-guard-review/focus-guard-review.browser.mjs --run main` (SHA-256 `052c1ecf…`), setup `checks/pr86-accessibility/setup.mjs` | **49/49**, Nu 6 documents 0 errors/0 warnings | `pr86-focus-guard-review/results/main` 49/49, same 49 names |
| `guard-text-200/`, `.txt` | same, `--run text-200` | **49/49**, Nu 6/0/0 | same harness 49/49, same names |
| `guard-extra/`, `.txt` | same, `--run extra` | **29/29**, Nu 6/0/0 | same harness 29/29, same names |
| `customer-decline/`, `.txt` | `checks/customer-final-verification/customer-final-verification.browser.mjs --scenario decline` (SHA-256 `1997800e…`), setup `checks/customer-po36-ui/setup.mjs` | **70/70**, Nu 6/0/0 | `results-after-form-css/decline` 70/70, same names |
| `customer-pending-leave/`, `.txt` | same, `--scenario pending-leave` | **38/38**, Nu 3/0/0 | `results-after-form-css/pending-leave` 38/38, same names |
| `f9-acceptance-unpaid/`, `.txt` | `checks/f9-payment-ui.browser.mjs --mode acceptance --phase unpaid` (SHA-256 `1b147b30…`), setup `checks/f9-payment-ui.express-setup.mjs` | **80/80**, Nu 8/0/0 | `f9-payment-ui/acceptance-unpaid` 80/80, same names |
| `f9-acceptance-paid-link/`, `.txt` | same, `--phase paid-link`, setup stage `paid-link` | **38/38**, Nu 3/0/0 | 38/38, same names |
| `f9-acceptance-final-link/`, `.txt` | same, `--phase final-link`, setup stage `paid-edited` | **40/40**, Nu 3/0/0 | 40/40, same names |
| `shell-matrix/`, `.txt` | **new** `shell-matrix.browser.mjs` (SHA-256 `78fc3eae4611c128d0e584c6950ba61c390649cad9febb4975be15f483f8c651`), setup `checks/customer-po36-ui/setup.mjs` | **FAIL, 431/447**, exit 1. The 16 failures are three groups, see the report | none: the shared shell on Express was not covered before (F8 staff evidence was on mocks) |
| `shell-matrix-calibration-1…4/`, `.txt` | earlier drafts of the new harness | kept as harness-development history only, screenshots removed; **not results**. Draft 1 used wrong selectors and IDs, draft 2 compared stops by a key that moves with the sticky header and counted visually hidden text, draft 3 judged “covered” by one point, draft 4 failed tall boxes under the header | — |
| `walkthrough/` | **new** `gs1024-walkthrough.mjs` (SHA-256 `29242080896a5e8454d68e684e66675f25b3d4f049fcc8f09700f81de1daf53a`), setup `checks/customer-po36-ui/setup.mjs` | flow **80/80**, after restart without seed **6/6** | none: no earlier HTTP-only walk of the whole flow on Express |
| `walkthrough-try1/` | the first version of the same script | 77/77 and 6/6, **superseded**: its R7 reschedule step passed on a `400` caused by a wrong body (the check accepted 400 or 409). The final script sends the contract's body and requires `409` | — |

The F9 harness prints its Nu line as “W3C”. Nu ran on the HTML documents the harnesses rendered in these runs only; the 26 documents of the integration report were not validated again.

## The two new scripts

**`shell-matrix.browser.mjs`** opens 19 routes directly as their real role (public, Linh, Tuấn, Thảo) in seven configurations: 360, 768 and 1280 px at 16 px; 360 and 1280 px with Chrome's default font size at 32 px (text 200 %); and two **emulations** of browser zoom on a 1280 px window (200 %: 640 CSS px at DPR 2; 400 %: 320 CSS px at DPR 4, `Emulation.setDeviceMetricsOverride`). That is the layout effect of zoom, not Chrome's own zoom control. Per page: horizontal overflow, one `h1`, one `main`, no exception or foreign request; a Tab walk with one Shift+Tab; at 1280 px a computed-contrast probe and a mouse click on empty space in `main`. Flow checks: the sign-in guard with `next`, Back, reload, wrong role, both menus with Enter/Tab/Escape and focus return, and sign-out clearing the stored token. Each failing stop has a viewport screenshot in `stop-shots/` and its probe in `results.json` (`observations[].stopShot`). Limits are in the header of the file and in the report.

**`gs1024-walkthrough.mjs`** sends only HTTP requests to Express as the demo accounts, from a fresh seed: no SQL, no test helper. The only stand-in is the gateway: VNPay return queries are signed by the script with the random key the wrapper gave that Express process. This is an **offline gateway stub**, not a sandbox payment. After the flow, Express is stopped and started again without a seed, on the same database and upload folder, with a new `JWT_SECRET`, and `after-restart` reads the results again.

```sh
# one scenario at a time, Express stopped, no other session on the test database
node checks/customer-po36-ui/setup.mjs <abs upload dir>          # with DATABASE_URL of the test DB
WALK_VNP_SECRET=<64 hex> ... node src/index.js                     # Express with VNP_HASH_SECRET=$WALK_VNP_SECRET
WALK_VNP_SECRET=<same> node checks/pa4-remaining-verification-20261211/gs1024-walkthrough.mjs --phase flow --out <dir>
# stop Express, start it again without a seed (same DB, same UPLOAD_DIR), then:
node checks/pa4-remaining-verification-20261211/gs1024-walkthrough.mjs --phase after-restart --out <dir>
node checks/pa4-remaining-verification-20261211/shell-matrix.browser.mjs --build <abs vite build> --out <dir>
```

## Hygiene

- JSON was formatted with Prettier after the runs; TXT, TAP-like output and `html/*.html.txt` / `rendered/*.html.txt` are raw.
- No token, password or secret is in the evidence: the scripts never write them, and `grep -rlI "eyJ[A-Za-z0-9_-]{10,}\."` over the folder finds nothing.
- `client/dist/`: 99 files, per-file SHA-256 identical at start and end. The 3285 files that were in `checks/` before this turn: identical per-file SHA-256 at start and end.
- **Trailing whitespace, kept byte for byte** (42 files): 41 rendered HTML documents, each at line 12 (the app's own markup, as in earlier evidence): 6 in each of `guard-main/html/`, `guard-text-200/html/`, `guard-extra/html/` and `customer-decline/html/`, 3 in `customer-pending-leave/html/`, 8 in `f9-acceptance-unpaid/rendered/`, 3 in each of `f9-acceptance-paid-link/rendered/` and `f9-acceptance-final-link/rendered/`; and the raw tool output `customer-pending-leave.txt`, line 24. The exact paths are listed in the report.
