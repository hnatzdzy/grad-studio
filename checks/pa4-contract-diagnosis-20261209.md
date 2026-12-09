# PA4 contract diagnosis: Hằng's files — 9 December 2026

Branch `hang/pa4-staff-gallery-api`, HEAD `89466ff` plus uncommitted edits of `docs/api/catalogue.md` and `docs/api/gallery.md`. Brief: `docs/brief/entries/pa4/2026-12-09T09-07-hang-contract-example-corrections.md`.

This is a diagnosis. `staff-jobs.md`, `conversations-customer.md`, the seed, helpers, runners, the course checker and CI are **not changed** here. A contract change proposed below needs its own commit before any code that calls it.

## Environment

- Node `v22.20.0` (Windows). Docker Desktop on WSL `3.0.5`: the WSL engine had stopped with `0x40010004` on 8/12. After `wsl --shutdown` and `wsl --update`, `docker-desktop` runs. `gradstudio-hang-pg17-test` (PostgreSQL 17, `127.0.0.1:55437`, database `gradstudio_test`) restarted, recovered its WAL and accepted connections before any run.
- PA4 runs set up as in CI: a random `JWT_SECRET` and `VNP_HASH_SECRET`, `VNP_TMN_CODE=CONTRACTCHECK`, `APP_NOW=2026-10-23T14:00`, and the other variables from `server/.env`. No secret was printed. VNPay order creation only builds a URL, and no ZaloPay call was made, so no live sandbox was contacted.
- Reports were written outside the repository. Runs were sequential and never shared a database reset.

## Results

| Check | Before (`89466ff`) | After the two contract edits |
| --- | --- | --- |
| `--only catalogue.md` | 4/6, FAIL (both `?mode=empty`) | **4/4, PASS** |
| `--only gallery.md` | 16/18, FAIL (preview bytes; literal token → 401) | 17/18, FAIL (preview bytes only) |
| Full PA4 runner | 6/14 files; 156 examples, 57 failing (Codex `%TEMP%/pa4-contract/full.json`) | **7/14 files**; 154 examples, 54 failing; exit 1 |
| Endpoint coverage (union of all reports) | no missing endpoint | no missing endpoint |
| PA3 mock, preserved set, fresh mock on port 3191 | — | 162/162, 45/45 endpoints, exit 0 |
| `node --test checks/contract-targets.test.mjs` | — | 4/4 |

PA4 is **not** complete: 7 files still fail.

### Catalogue: two examples scoped to PA3

`GET /api/catalogue?mode=empty` and `GET /api/catalogue/packages/pkg-chan-dung-cv?mode=empty` are now inside `contract:pa3` markers. Express does not simulate mock modes, so it returned the full lists.

Checked with `selectTargetExamples` from `checks/contract-view.mjs`:

- The PA3 selection keeps all 12 `http` blocks. The PA4 selection keeps 8.
- Exactly the 4 blocks of the two pairs are blanked, on lines 183–277. Line count (306) and line numbers are unchanged, and no prose was removed.
- `createContractView('pa3')` still matches the manifest checksums. `docs/api/mock/pa3/` is unchanged.
- Both catalogue endpoints keep PA4 examples: the ordinary list, two package reads and the `404`.

### Gallery: token, and the binary limit

- The editing-notes example now sends `{{token:linh}}`. Its state follows from the earlier examples: the three photos `ph-GS-1020-012`, `-004`, `-007` were saved last and no payment exists. It answers `200` with the note, under strict values. No expected value was changed.
- `GET /api/previews/ph-GS-1020-001` (line 432) still fails. The checker reads the answer as text; with no body in the example, strict mode treats the JPEG bytes as a mismatch. The example, API and runner are unchanged.

**Supplemental binary verification (not a checker pass).** A separate HTTP script ran on a fresh seed and a fresh Express server:

| Caller | Result |
| --- | --- |
| Linh (owner) | `200`, `image/jpeg`, magic `ffd8ffe0`, 51139 bytes equal to `Content-Length`, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` |
| Tuấn (shoot/edit) | same as Linh |
| Mai (make-up only), staff3, customer2 | `404 NOT_FOUND` |
| Thảo (admin) | `403 FORBIDDEN` |
| No token, token in the query string | `401 UNAUTHENTICATED` |
| Missing photo ID | `404` |

`server/test/S5-upload.test.js`, which reads stored bytes and `nosniff`, passed 13/13.

**Proposal for Vy (not implemented; the scope needs agreement first).** Keep the course checker unchanged. Pick one:

1. In `run-server-contract.mjs`, classify a failure as `binary-status-only` only when all of these hold: the example has no body, its `Content-Type` is `image/*`, the status matches, and the only note is the body. Report it separately; it is never counted as a pass. Its file stays red until an HTTP test named in the report passes in the same CI job.
2. Or keep the red example and add a CI step that runs `S5-upload.test.js` plus the byte checks above, so the report shows both results side by side.

Either way, keep the binary example in PA4 coverage, and do not add a JSON `…` body or an empty-image API.

## `conversations-customer.md` (3 failing, owner Hằng; blocked by Yến)

- **Seed at the start of the file:** `conv-linh-pending` has proposal `prop-linh-pending` pending. No seeded conversation has a proposal that was replaced by a newer one.
- **Chain:**
  1. Earlier examples decline `prop-linh-pending` and refuse a second answer. Both pass.
  2. Line 511: `POST /api/admin/conversations/conv-linh-pending/proposals` (Thảo). This is Yến's endpoint (`conversations-admin.md`, 0/8: no Express route on this branch). It returns `404`.
  3. Line 528: answering the replaced proposal expects `Đề xuất này đã được thay bằng đề xuất mới.`. Without a newer proposal the server correctly answers `Bạn đã trả lời đề xuất này.`.
  4. Line 545 (PO 36): a text message expects the new proposal to stay `pending` and 7 messages. Without the new proposal there are 6.
- **Options:**
  - Keep 511 → 528 as the real prerequisite chain until Yến's endpoint is merged. Do not fake a replaced proposal in the seed.
  - PO 36 does not need the replacement. A PA4 example could send the text message on `conv-linh-pending` **before** it is declined, while `prop-linh-pending` is still `pending`, and check that it stays `pending`. This is a contract change that needs its own commit.

## `staff-jobs.md` (26 failing, owner Hằng)

- **Seed at the start of the file** (`server/db/seed/bookings.js`):
  - GS-1024 is `Chờ cọc 30%` with **no jobs**.
  - GS-1023 is `Chờ cọc 30%` (deposit `pay-9003` paid), **not cancelled**, with no jobs.
  - GS-1022 is `Đã đặt lịch`: remaining paid, choice saved, three jobs `Hoàn thành`, **no final link**.
  - GS-1020 is `Đã đặt lịch`: make-up and shoot `Hoàn thành`, edit `Chưa bắt đầu`, 12 previews, **no saved choice**, remaining unpaid.
- **Why the examples fail:** they were written for one mock running from `README.md` onwards. There, `payments.md` paid GS-1024's deposit, `bookings-admin.md` cancelled GS-1023 and set GS-1022's link, and `gallery.md` saved GS-1020's choice. PA4 reseeds before every file.
- **Probe on a fresh seed:** a separate script called only existing APIs. Each result below is what the server answered.

| Group | Examples (lines) | Cause | Real alternative, as probed |
| --- | --- | --- | --- |
| A. GS-1024 jobs absent | 289, 303, 399, 433, 450, 465, 482, 516, 533, 548, 563, 578, 593, 608, 623, 653, 670 (17) | Jobs exist only after a confirmed deposit. In Express that is Vy's signed VNPay confirmation, and a static example cannot sign with the CI's random secret. | Most can move to GS-1020:<br>• Tuấn reads `job-GS-1020-shoot`: `200`.<br>• Tuấn reads `job-GS-1020-makeup`: `403`.<br>• `job-GS-1020-edit` → `Hoàn thành`: `409` with the rule 9 sentence.<br>• PO 26 on the shoot (`Đang làm`, `Hoàn thành`, same again): `200` each.<br>• Mai sets the make-up `Hoàn thành`: `200`.<br>• Tuấn uploads to `job-GS-1020-shoot`: `201` `ph-GS-1020-013`.<br>• Mai uploads: `403`.<br>• Upload to the edit job: `403` with the shoot-only sentence.<br>• The edit job with an empty, unlocked choice: read `job-GS-1020-edit` before the choice is saved.<br>Not probed: jumping straight from `Chưa bắt đầu` to `Hoàn thành` (PO 26) on GS-1020 would first need a move back to `Chưa bắt đầu`; the 413 and wrong-field uploads were not repeated on GS-1020. Jobs being created by a confirmed deposit stays in Vy's signed-payment tests, not in a static example. |
| B. GS-1023 cancelled | 331 | Cancelling is Yến's `bookings-admin.md` endpoint (0/11 on this branch). No seeded booking is cancelled. | Keep it with a prerequisite cancel example once Yến's endpoint is merged, or move it to a server test. Do not add a cancelled booking to the seed only for this. |
| C. GS-1022 final-link lock | 382 | The final link is set by Yến's `bookings-admin.md`. The seed has no link, so the server answered **200** and moved `job-GS-1022-edit` to `Đang làm` for the rest of the file. | Keep it with Yến's final-link example as a prerequisite once merged. Until then, the side effect affects later GS-1022 examples. |
| D. Editor reads GS-1020's saved choice | 684 | Depended on `gallery.md` having saved the choice. | Add a prerequisite `PUT /api/bookings/GS-1020/selection` (Hằng's own endpoint, implemented): it answered `200`. Then `job-GS-1020-edit` showed the three IDs in order, the note and `locked: false`. |
| E. PO 34 hold, payment and report provenance | 756, 771, 786, 801, 816 | `POST /api/payments` returned `409` because no choice is saved. `POST /api/payments/pay-3/result` is the PA3 outcome simulation and is not in the PA4 endpoint table; Express needs a signed VNPay confirmation. The editing and report examples then returned `409`. | **Hold:** after the choice is saved, `POST /api/payments` `remaining` answered `201` `Chờ thanh toán`. Moving `job-GS-1020-shoot` or `job-GS-1020-makeup` away from `Hoàn thành` then answered `409` with `details.expiresAt`, and uploads still answered `201`. `expiresAt` follows the provider clock, not `APP_NOW` (documented in `payments.md` and `BACKEND.md`), so an example must write it as `…`.<br>**Expiry:** needs control of the clock, so it stays an HTTP/server test.<br>**Paid:** seeded GS-1022 (lines 348, 365, 499, 638 already pass).<br>**Report provenance on seeded, paid GS-1022:** editing `PATCH` v1→v2→v3 `200`; report `200` with `reportedBy: u-tuan`, v4; the same report repeated returns the same v4; a stale-version `PATCH` returns `409` `Tiến độ đã thay đổi…`. This conflicts with group C's order on GS-1022, so put it before C or use a different job. |
| F. Admin reads the handoff | 833 | `GET /api/admin/bookings/GS-1020` is Yến's (404 on this branch). | Keep it as a cross-owner example; it fails until Yến's endpoint is merged. |

Total: 17 + 1 + 1 + 1 + 5 + 1 = 26.

**What stays required:**

- PO 34: hold on GS-1020, expiry in a test, paid on GS-1022.
- PO 26 transitions on GS-1020.
- Report provenance: version, reporter and idempotent repeat.

No group is moved to PA3 only, and none is dropped. Groups B, C and F stay red until Yến's endpoints exist. They depend on a real API, not on seed edits.

## Other failures, for their owners (unchanged)

| File | Owner | Fails | Cause |
| --- | --- | --- | --- |
| `availability.md` | Vy | 1 | `suggestion.note` wording |
| `bookings-admin.md` | Yến | 11 | No Express route on this branch |
| `conversations-admin.md` | Yến | 8 | No Express route on this branch |
| `notifications-admin.md` | Yến | 3 | No Express route on this branch |
| `gallery.md` | Hằng | 1 | Preview bytes (binary limit above) |

## Follow-up: fresh-seed examples (10:18)

Brief `docs/brief/entries/pa4/2026-12-09T10-02-hang-fresh-seed-contract-flows.md`, after `193fb99` and `46874f7`. `docs/api/staff-jobs.md` and `docs/api/conversations-customer.md` were changed; no source, mock, test, seed, helper, runner, CI or PA3 snapshot.

**Correction.** The *Results* table above says 57 failing before and 54 after. Recounted from the same JSON reports, the totals are **56** (Codex `full.json`) and **53**. The file counts (6/14, 7/14) and example totals (156, 154) were right.

| Check | Before (HEAD `46874f7`) | After |
| --- | --- | --- |
| `--only staff-jobs.md` | 9/35 | 46/52 |
| `--only conversations-customer.md` | 15/18 | 16/18 |
| Full PA4 runner | 7/14 files; 154 examples, 53 failing | 7/14 files; 171 examples, 32 failing; exit 1 |
| Endpoint coverage | no missing endpoint | no missing endpoint |

All 8 remaining failures in the two files are prerequisites owned by Yến. Every other example of the two files passes.

| File:line (after) | Request | Answer | Prerequisite |
| --- | --- | --- | --- |
| `staff-jobs.md:1146` | `GET /api/admin/bookings/GS-1022` | 404 | Yến, `bookings-admin.md` detail |
| `staff-jobs.md:1160` | `PUT /api/admin/bookings/GS-1022/final-link` | 404 | Yến, final link |
| `staff-jobs.md:1177` | `PATCH job-GS-1022-edit` expects rule 8 `409` | **200**, reopens the job | the final link above; placed last so nothing after it depends on GS-1022 |
| `staff-jobs.md:1194` | `PATCH /api/admin/bookings/GS-1023/schedule` | 404 | Yến, reschedule (confirms GS-1023 and creates its jobs) |
| `staff-jobs.md:1209` | `POST /api/admin/bookings/GS-1023/cancel` | 404 | Yến, cancel |
| `staff-jobs.md:1223` | `PATCH job-GS-1023-shoot` expects rule 5 `409` | 404 (no job) | the two above |
| `conversations-customer.md:539` | `POST /api/admin/conversations/conv-linh-pending/proposals` | 404 | Yến, `conversations-admin.md` |
| `conversations-customer.md:556` | answer to the replaced proposal expects `Đề xuất này đã được thay bằng đề xuất mới.` | 409 `Bạn đã trả lời đề xuất này.` | the replacement above |

**Changed targets.** In `staff-jobs.md`, six pairs are now inside `contract:pa3`: the GS-1020 remaining payment `pay-3`, its mock-only `POST /api/payments/pay-3/result`, the GS-1020 editing change, two reports and the Admin read of GS-1020. They need the PA3 mock's simulated gateway result; Express confirms a payment only from a signed gateway result. Their PA4 counterparts are:

- the GS-1022 editing and report sequence, on the seeded paid booking;
- the Admin hand-off read on GS-1022 (Yến dependency).

No other example changed target; `conversations-customer.md` has no marker. The PA4 view keeps 104 of the 116 request/answer blocks of `staff-jobs.md` and every line number.

**Static limits.**

- The PO 34 hold message and `details.expiresAt` follow the gateway's real clock and are written `…`. The exact sentence is checked by `server/test/staff-jobs.test.js`.
- Expiry, several payments and the paid lock after a signed result stay in that test.
- That a report retry returns the same `reportedAt` is compared by the same test, because the contract-check cannot compare two answers.
- `gallery.md:432` (preview bytes) is still red, as above.

**Other checks.**

- Server tests, run one at a time:

  | Test | Result |
  | --- | --- |
  | `staff-jobs` | 35/35 |
  | `R5-photo-choice` | 16/16 |
  | `R6-steps` | 13/13 |
  | `S5-upload` | 13/13 |
  | `conversations-customer` | 30/30 |
  | `S4-ownership` | 4/4 |

- `checks/contract-targets.test.mjs`: 4/4. PA3 checksums match.
- PA3 mock on port 3192: 162/162.
- `npm run check`, `git diff --check`: pass.
- The full server suite was not run.
