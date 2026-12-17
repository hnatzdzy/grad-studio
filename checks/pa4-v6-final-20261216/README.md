# V6 final — the hand-in run like the marker on `main` `2bb28171` (16–17 December 2026)

Task V6 of `docs/team/SUA-PA4-DOT-1.md`, run again on the final `main`. Brief `docs/brief/entries/pa4/2026-12-16T19-39-vy-v6-final.md`. The first V6 run, on a local integration tree, stays as it was in [`../pa4-v6-20261215/README.md`](../pa4-v6-20261215/README.md).

**Who ran what.** Step 1 (server, contract, API walk, restart) was run by Claude Code (Claude Opus 5.5) for Vy. The browser walk of step 2 was run by Codex for Vy (headless Chrome). Vy looked through Codex's screenshots and walked parts of the interface and the flow again by hand with existing demo accounts. Nothing here was run by Hằng or Yến.

## What was tested

`main` **`2bb28171`** (merge of #98), from `git archive` into a Docker volume. Since then only #107 has merged (`686d4eb9`). Among other changes, it changed the client, `docs/api/bookings-admin.md`, `docs/api/catalogue.md` and two server services and their repositories, with their tests. Its own checks are in [`../pa4-v6-ui-fixes-20261217/README.md`](../pa4-v6-ui-fixes-20261217/README.md) and the CI below; step 1 was not run again on `686d4eb9`.

## Environment

The same as the first V6 run, with new names:

- `node:22-slim` with `--cpus=1 --memory=1g --memory-swap=1g --pids-limit=256`, `postgres:17` (`gs-v6f-pg`) and Mailpit (`gs-v6f-mail`) on a Docker network created with `--internal` (`gs-v6f`). `npm ci --ignore-scripts` while the network was open. A new empty database for each phase: `v6f_test`, `v6f_test2`, `v6f_test3` (npm test), `v6f_contract`, `v6f_api`, `v6f_ui` (browser walk, seeded once at 22:33:50 on 16 December and never seeded again).
- `server/.env` made by `env.sh`: `.env.example`, then `PORT`, `DATABASE_URL`, a random `JWT_SECRET`, `SMTP_*` to Mailpit and the variables of `marking.env`, which lives outside every repository. No value is in this folder.
- The server reaches only `sb-openapi.zalopay.vn`, through `gw.mjs`; the same bridge exposes port 3001 and Mailpit to this machine only. `static.mjs` serves `client/dist/` (built from `2bb28171`) on `http://localhost:4173` and forwards `/api`.
- These are historical scripts with local paths and fixed resource names. `env.sh` drops the named database, `ui-env.sh` calls it, and `contract.sh` removes its output directory and replaces the API container. Do not run them against a shared environment. The scripts are the ones that ran, formatted by Prettier before committing; their logic is unchanged. Passwords in them are the public demo password and that of a throwaway test account.

## Results — step 1, run by Claude Code for Vy

| # | Check | Result |
| --- | --- | --- |
| 5 | `npm test` on an empty database, limits above | **793/793** in all three runs, 0 fail, 0 cancelled, 0 skipped, 0 todo. Node's time: **237.7 s, 244.6 s, 238.8 s**, all under the 300 s limit. Wall time: 495.0 s for run 1, started just after Docker Desktop, unexplained; 264 s for run 2 (detached); 255.1 s for run 3. Runs 1 and 3 in `npm-test-summary.txt`; the log of run 2 was not kept |
| 5 | Server answers after `npm start` | 1.9–2.8 s in every one of the 38 starts of the contract runs (limit 30 s) |
| 5 | Original checker `docs/requires/contract-check.mjs`, **without** `--strict-values`, every file of `docs/api/`, server stopped, seeded and started before each file | **19/19 files** (`contract-original-checker.txt`) |
| 5 | The same with `--strict-values` | **18/19 files**; the only failure is `gallery.md:443`, the JPEG answer of an example with no body (AGENTS.md §7 exception) (`contract-strict-values.txt`) |
| G1–G11 | API walk on one fresh seed (`g-api.mjs`) | [29/29 as printed](g1-g11-api-checks.txt). G9 accepted 200 with `limit ""` and never asserted `gallery.photoLimit`. The count alone does not verify the data. See the [separate #108 replay for Yến](../pa4-v6-pr108-20261217/README.md) for a check of 10 on GS-1020 and 30 on GS-1024. |
| 4 | Restart without seed on `v6f_api` | **PASS**: 13 users, 6 bookings, 5 payments before and after; an account registered before the restart signs in after it (200) (`restart-jwt.txt`) |
| 4 | New `JWT_SECRET`, restart without seed | **PASS on the API**: the old token 401 `UNAUTHENTICATED` on `/api/auth/me`, `/api/bookings`, `/api/admin/bookings`; a new sign-in gets 200 |

## Results — step 2, the browser walk on `http://localhost:4173` and `v6f_ui`

Run by **Codex for Vy** on the night of 16 December, headless Chrome, the real API, no reseed. Its report and screenshots are kept outside the repository and are not committed. In summary:

| Step | Codex's result |
| --- | --- |
| G1 | Partial: home, catalogue, prices, samples, extras and the service filter worked; reviews showed the empty state (no review in the database) |
| G2 | Passed: Linh, Thảo, Tuấn and Superadmin reach their homes and sign out; Linh is refused the Admin bookings |
| G3–G6 | Passed: the 09:00 request; Thảo's reply and the four status filters; "Mai 08:00–12:00" clash in words with a free time; `Tạo booking` disabled with "Khách chưa đồng ý giờ đề xuất." until Linh agreed; GS-1025 in `Chờ cọc 30%` |
| G7 | Passed: a VNPay sandbox cancel left GS-1024 in `Chờ cọc 30%`; the NCB retry paid 540 000 đ; `npm run reminders` sent one mail to Mailpit; the account reminder listed |
| G8 | Passed: Tuấn moved the job to `Đang làm` and uploaded 31 JPEG previews to GS-1024 |
| S4 | Passed on a real GS-1024 preview after the sandbox deposit: `GET /api/previews/ph-GS-1024-031` 200 `image/jpeg` for Linh and Tuấn, 404 for customer2 and staff3, 403 for Thảo and Superadmin, 401 without a token |
| G9 | Passed: the choice stopped at 30 on the 31st photo; the 1 260 000 đ remainder paid in the VNPay sandbox; Nhận ảnh moved GS-1024 to `Hoàn thành`. The final link was a test URL; no download was checked |
| G10 | Passed, with the display errors fixed later in #107: moving GS-1023 to 24 October refused with 409 and Mai busy 13:00–14:00 |
| G11 | Passed: an Admin account created; opening hours and reminder lead saved, then put back |
| 4 (browser) | Passed: Codex changed `JWT_SECRET` in the test container only; Linh's old session got 401 and went to `/dang-nhap?next=%2Flich-chup`; signing in again loaded her bookings. A further restart without seed kept everything |
| R8 | ZaloPay: **not checked**, no order was created |

**Read from `v6f_ui` by Claude Code on 17 December, without seeding:** payments `pay-1` (GS-1024 deposit, VNPay, 540 000, `Thất bại`), `pay-2` (deposit, 540 000, `Đã thanh toán`), `pay-3` (remainder, 1 260 000, `Đã thanh toán`); GS-1024 `Hoàn thành` with 31 previews and 30 chosen photos; GS-1025 `Chờ cọc 30%`. The app clock is fixed (`APP_NOW`), so sign-in times cannot tell Codex's run apart from Vy's.

**Checked by Vy:** Vy looked through Codex's screenshots and walked parts of the interface and the flow again by hand with existing demo accounts on this run. Codex's report listed the 13 interface and flow errors; Vy checked each one before sending them to be fixed in [#107](https://github.com/hnatzdzy/grad-studio/pull/107). The further errors Vy reported while #107 was being fixed were found by Vy alone.

**Before G9 and G10** the walk needs two staff steps the first guide left out; they are now in [`ui-walk-guide.md`](ui-walk-guide.md).

## CI on `main`

| Revision | Run | Gates | Server | PA#4 contract (strict) |
| --- | --- | --- | --- | --- |
| `2bb28171` (this run) | push [49797636329](https://github.com/hnatzdzy/grad-studio/actions/runs/49797636329) | PASS, 224/224 | 793/793 | 18/19 files, only `gallery.md:443` |
| `686d4eb9` (after #107) | push [50025792294](https://github.com/hnatzdzy/grad-studio/actions/runs/50025792294) | PASS, 224/224 | 795/795 | 18/19 files, only `gallery.md:443` |

The run is marked failed only because of `gallery.md:443`.

**Tests by id on `686d4eb9`**, counting the `type: 'test'` entries of the server job's TAP whose title starts with the id (the way the SAR counted 721 tests on `39b90eb7`): R1 7, R2 91, R3 3, R4 5, R5 16, R6 23, R7 41, R8 55, R9 10, S1 11, S2 4, S3 3, S4 12, S5 13. Each is the same as on `39b90eb7`; the 74 new tests have other titles.

## Still open

- ZaloPay through the allowed host (only VNPay was paid).
- Real phone, real browser zoom, a screen reader, W3C.
- The marking machine's speed: 237.7–244.6 s here, one CPU.
- At the original handoff the environment (`gs-v6f-*`, `v6f_*`, 4173) was still running. Its current state was not checked in #108.
