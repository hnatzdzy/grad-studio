# Not weakened — every test file as first committed, run against the final code (17 December 2026)

The rubric (criterion 7) runs each test file as it was when first committed against the final code: a test that passes now only because its assertion was changed, removed or skipped counts as weakened, unless `## Changes` in the contract and an AI-LOG entry show that the rule itself changed. Brief `docs/brief/entries/pa4/2026-12-17T23-14-vy-pre-v7.md`. Run and classified by Claude Code (Claude Opus 5.5) for Vy; Vy read this record on 18 December and has not rerun the replay herself.

## How it ran

- Code: `main` `686d4eb9`. `git diff 686d4eb9 d4f875ee -- server client docs/api` is empty, so the result holds for `d4f875ee` (after #108).
- `plan.json` (made by `p5-plan.mjs` on the repository): the 80 files of `server/test/` at `686d4eb9` and the commit that first added each. 50 files are unchanged since then; CI runs them as they are. The other 30 were run in their first form by `p5-nw.mjs`: a copy of the repository in a `node:22-slim` container (1 CPU, 1 GB, 256 processes) on an internal Docker network with `postgres:17`, one file at a time on its own empty database, the final version put back after each. `p5-run.mjs` parses the TAP. Output: `replay-first-versions.txt`. Before committing, the scripts received the `node:` imports, `console.info` and formatting that `npm run check` asks for; their logic is unchanged.
- A first attempt copied only `server/`; every test failed for lack of `mock/data` (a fault of the script). The file here is the second run, on a copy of the whole repository without `client/` and `screenshots/`.

## Result

30 files run in their first form: **11 pass**, **19 have 59 failing tests**. Each failing test was traced to the later commit that changed it, read in that commit's diff, and matched with the contract's `## Changes` and the AI-LOG.

| Group | Meaning | Files (failing tests) |
| --- | --- | --- |
| (a) | The rule changed; a `## Changes` line and an AI-LOG entry say so | `calendar-sync` (25), `calendar-sync-upgrade` (1), `catalogue` (5), `PO39-late-receipt-admin` (1), `R8-gateway` (2), `integration-po36-admin-customer` (1), part of `R8-zalopay` |
| (b) | The behaviour changed with an AI-LOG entry but no `## Changes` line | `admin-notifications` (1); `jobs-core` (1) and `seed` (1), which have no contract surface |
| (c) | Only the test's set-up or harness changed; the rule's assertion is the same | `B5-reviews` (3), `R6-steps` (3), part of `R8-zalopay`, `admin` (1), `customer-notifications` (2), `gallery-gateway-expiry-boundary` (1), `skeleton` (5), `staff-jobs` (1) |
| (e) | The first test contradicted the contract, which did not change; the correction is stricter | `S4-ownership` (1), `conversation-core` (1) |
| (d) | Weakened | **none found** |

### Per file

| File (first commit) | Changed in | Why the first form fails now | Group | Contract `## Changes` | AI-LOG |
| --- | --- | --- | --- | --- | --- |
| `calendar-sync` (`aa471b0b`), 25 | `1b4587cd`, `b7676a9b`, `e8a776ee` | The connection moved behind `POST /api/calendar/connection/confirm`, the consent cookie path changed, past sessions get no event | (a) | `calendar-sync.md` 2026-12-14, 2026-12-15 (two lines) | `2026-12-15T08-30-vy-calendar-auto-sync`, `2026-12-15T12-10-vy-calendar-review-fixes`, `2026-12-15T18-53-hang-pr96-calendar-review-fixes` |
| `calendar-sync-upgrade` (`aa471b0b`), 1 | same | migration 019 needs the tables of the later design | (a) | same | same |
| `catalogue` (`525ffa7c`), 5 | `3ac152ab`, `6c19a32c` | `includesMakeup` now in PA#4 package summaries and details; `openingHours` added to `GET /api/catalogue` | (a) | `catalogue.md` 2026-12-14 and 2026-12-16 | `2026-12-14T21-12-vy-makeup-planner`, `2026-12-17T01-10-vy-v6-ui-fixes` |
| `PO39-late-receipt-admin` (`65717a23`), 1 | `0d75e5e4` | The Admin list now carries `lateReceipt`, as the detail does | (a) | `bookings-admin.md` 2026-12-09 | `2026-12-09T12-46-yen-bookings-admin-list-receipt` |
| `R8-gateway` (`320d4860`), 2 | `dcb9f986` | PO 37: a second live checkout for the same part is refused, so the test makes the legacy duplicate row itself | (a) | `payments.md` 2026-12-09 (PO 37) | `2026-12-09T09-39-vy-po37-r8-fixtures` |
| `integration-po36-admin-customer` (`b004b5f1`), 1 | `6796eaec` | A fresh proposal has `invalidationReason: null` instead of no field (PO 36) | (a) | `conversations-admin.md`, `conversations-customer.md` 2026-12-09 | `2026-12-10T01-10-hang-integrate-admin-po36-pr86` |
| `R8-zalopay` (`0f8a65bd`), 3 | `215bb16f`, `dcb9f986`, `d047cb85` | The variable `ZALOPAY_KEY1` was renamed `ZALOPAY_KEY_ONE` with the sandbox integration (c); the cross-provider check makes a legacy row because of PO 37 (a); `d047cb85` only adds tests | (a)+(c) | `payments.md` 2026-12-09 | `2026-12-07T03-45-vy-zalopay-sandbox`, `2026-12-09T09-39-vy-po37-r8-fixtures` |
| `admin-notifications` (`0a080f3a`), 1 | `24698293` | Each notification now has `readAt`, and `PUT /api/admin/notifications/{id}/read` exists (contract commit `1d35cec5`, 9 December); the expected object gained `readAt: null` | **(b)**: `notifications-admin.md` has no `## Changes` line for it | — | `2026-12-09T15-55-vy-bell-read` |
| `jobs-core` (`1b4c189e`), 1 | `f197ac1c` | `createJobsForBooking` (an internal function, no endpoint) now refuses a booking that no longer waits for its deposit, so its staff cannot change after booking | (b), no contract surface | — | `2026-12-04T23-03-vy-v2-review-fixes` ("a refused staff change") |
| `seed` (`1b4c189e`), 1 | `f197ac1c` | The seed's reminder of GS-1022, whose shoot is over on 23/10, is now `Đã gửi` so `npm run reminders` finds nothing overdue | (b), seed data, no contract surface | — | `2026-12-04T23-03-vy-v2-review-fixes` ("the old seed reminder") |
| `B5-reviews` (`07b072bf`), 3 | `273b4822` | Later CHECK constraints need `cancelled_at`/`completed_at` with those statuses (two tests); the helper `post(body = INPUT)` sent the valid default body when a case's body was `undefined`, so one invalid case was never sent (test bug) | (c) | — | `2026-12-11T12-33-vy-booking-reviews-implementation` |
| `R6-steps` (`081cad30`), 3 | `d76c23fa` | The test server needs the gateway variables, and a query is scoped to GS-1020 | (c) | — | `2026-12-08T20-37-hang-pr80-api-integration` |
| `admin` (`ef0f97ae`), 1 | `ad9054ab` | `fetch` cannot send a body with `GET`; the same request goes through `node:http`; still expects 400 | (c) | — | `2026-12-07T13-24-vy-f11-api` |
| `customer-notifications` (`6daa6a80`), 2 | `4b95fadb` | `tokenFor('an')` only knows the accounts of FRONTEND.md §3; An signs in through the API instead | (c) | — | `2026-12-11T23-57-vy-customer-header-notifications` |
| `gallery-gateway-expiry-boundary` (`f2d791bb`), 1 | `9940703e` | The deadline is compared with the caller's time, not `CURRENT_TIMESTAMP`; the file says "the assertions are unchanged" | (c) | — | `2026-12-10T15-01-hang-expiry-clock-source-fix` |
| `skeleton` (`0210fd99`), 5 | `6010733b`, `d75d05d1` | `requireAuth` reads the account since F5, so the probes need a seeded database; the 500 test counts only its own logged error | (c) | — | `2026-12-04T20-51-vy-v1-server-skeleton`, `2026-12-05T02-47-vy-f5-availability` |
| `staff-jobs` (`2d23955f`), 1 | `3ade591e` | A query scoped to GS-1020 | (c) | — | `2026-12-08T19-21-hang-staff-gallery-api` |
| `S4-ownership` (`5d6918c9`), 1 | `d76c23fa` | Expected `200` for a successful answer; `conversations-customer.md` said `201 Created` both before and after | (e) | not needed: the contract did not change | `2026-12-08T20-37-hang-pr80-api-integration` |
| `conversation-core` (`1b4c189e`), 1 | `f197ac1c` | Expected `404` for another customer answering; the contract already said 404 for a missing thread, then 403 when it is not hers; the new test checks 403 with its message | (e) | not needed | `2026-12-04T23-03-vy-v2-review-fixes` |

## Open

- Group (b): on 18 December Vy approved a late `## Changes` line in `notifications-admin.md` for `readAt` and the read endpoint (`6f9f5f3e`, dated that day and saying it was missing). The two internal changes (`jobs-core`, `seed`) have no contract surface; they stay explained by this README and their AI-LOG entry.
- Not run: the 50 unchanged files in their first form (identical to what CI runs).

## Run again on `5cc01140` (18 December 2026), after the seed gained GS-1019

On 18 December the seed gained GS-1019, a completed booking with Phúc's review, so G1 shows a public review on a fresh seed. The contract change came first (`ec13256c`, a dated `## Changes` line in `reviews.md`, `staff-jobs.md`, `bookings-admin.md` and `conversations-admin.md`), then the tests (`9b726a02`, red on the old seed: 10 failures), then the seed (`5cc01140`). The same replay on a clean copy of `5cc01140` is in `replay-first-versions-on-5cc01140.txt`: 32 changed files, 22 with failures, 68 failing tests.

The difference from the run above is exactly the tests that count or list seed rows. They were first filed here under group (a), the rule changed; that was wrong, because no rule changed: the seed gained data. They are group (f), set out under *Group (f)* below.

| File (first commit) | Changed in | Why the first form fails now |
| --- | --- | --- |
| `B5-reviews` (`07b072bf`), +3 | `9b726a02` | `GET /api/reviews` now has Phúc's review; the first form expected `[]` and one stored row |
| `R2-agreement` (`5ddacdc9`), 2 | `9b726a02` | six seeded bookings, not five |
| `bookings-admin` (`5ddacdc9`), 1 | `9b726a02` | the Admin list ends with GS-1019 |
| `conversations-admin` (`d9633a7e`), 1 | `9b726a02` | the Admin list includes `conv-phuc-1019` |
| `staff-jobs` (`2d23955f`), +2 | `9b726a02` | Tuấn's and Mai's lists include the jobs of GS-1019 |

Weakened (group (d)): still none.

## Run again on `dc46c1bb` (19 December 2026), the final seed

On 19 December the seed gained the reminder `rem-9019` of GS-1019 (Vy: `5343ae1e` contract, `f5cbb4dc` red test, `06a7080d` seed) and the GS-1019 gallery, four previews and a locked choice of three (Hằng: `647ef7d6` contract, `570a12d9` red tests, `6dcd0e97` seed), merged in `dc46c1bb`. The same replay on a clean copy of `dc46c1bb` is in `replay-first-versions-on-dc46c1bb.txt`: 33 changed files, **22 with failures, 68 failing tests, the same tests as on `5cc01140`**. The one more changed file is `S5-upload` (a comment, 15 → 19 previews); its first form passes 13/13. The first form of `seed` still fails in the same test, now at its preview count (15) before it reaches the reminder list; that test is in the *Group (f)* table below. Hằng's new `R5-R6-gs1019-completed-gallery.test.js` has not changed since its first commit.

## Groups (b) and (e), 18 December 2026

The rubric's exception for a changed assertion needs a `## Changes` line in the contract and an AI-LOG entry showing that the rule changed.

- **Group (b), the rule changed but the line was missing.** Added, dated 18 December and saying they were missing (`2ebd08b3`): `bookings-admin.md` for the staff assignment fixed at creation (`jobs-core`, test `f197ac1c`, code `2cc659e8`), `reminders.md` for the seed's GS-1022 reminder sent on 22/10 (`seed`, test `f197ac1c`, seed `f7aa2baf`). With `notifications-admin.md` (`6f9f5f3e`), every group (b) file now has both.
- **Group (e), the rule did not change; the first assertion contradicted the contract of its own day, and the correction is stricter.** No `## Changes` line is written for them, because none of these contracts changed:
  - `S4-ownership` (first commit `5d6918c9`) expected `200` for Linh answering her own proposal. `conversations-customer.md` at that same commit already answered `HTTP/1.1 201 Created` for `POST …/proposal-answers`, as it does now. Hằng's `d76c23fa` changed the expected status to `201`; [AI-LOG](../../docs/ai-log/entries/pa4/2026-12-08T20-37-hang-pr80-api-integration.md).
  - `conversation-core` (first commit `1b4c189e`) expected `404` when another customer answers Linh's proposal. `conversations-customer.md` at that same commit already said: "whether that thread exists (404), then whether it is hers (403)". Vy's `f197ac1c` changed it to `403` with the contract's message, and added the other refusals of that contract to the same test; [AI-LOG](../../docs/ai-log/entries/pa4/2026-12-04T23-03-vy-v2-review-fixes.md).

  In both, the first form fails now only because the server answers what the contract has always said. Neither change loosens the test: each still requires one exact answer, now the contract's, and `conversation-core` also checks the message and three more refusals.

## Group (f), the seed gained data, and the tests it changed (19 December 2026)

The review of #109 pointed out that the seed-dependent failures above are not a rule change, and that `staff-jobs.md` itself says "No rule, field or error changes". Correct. The rubric's exception reads "unless `## Changes` in the contract and an AI-LOG.md entry show that **the rule itself** changed". A new row in the seed is not a changed rule, so the exception does not apply to these nine tests. What can be shown instead is that each changed assertion still requires one exact answer. The seed change is recorded where the rubric looks: a dated `## Changes` line (`ec13256c`), the red tests before the seed (`9b726a02`, ten failures on the old seed), the AI-LOG entry of 18 December.

Nine tests of the first form fail only because the seed has GS-1019, Phúc's `Hoàn thành` booking (`ec13256c`, `9b726a02`, `5cc01140`); a tenth, already in group (b), also counts GS-1019's previews and reminder (19 December):

| Test (file, first commit) | The first form expected | The final form expects | Still verified |
| --- | --- | --- | --- |
| `B5 simultaneous submissions commit exactly one row` (`B5-reviews`, `07b072bf`) | `booking_reviews` has 1 row | the booked codes are exactly `GS-1019` and `GS-1022` | exactly one new row for the booking, the other seeded |
| `B5 public output excludes private data …` | `GET /api/reviews` answers `[]` before the review | answers Phúc's review alone; with An's, both, in order; `?serviceId=svc-chan-dung` answers Phúc's; `svc-ky-yeu-lop` answers `[]` | six public keys only, no private field, filter by stored service, 404 for an unknown service |
| `B5 an actual insert failure …` | the public list stays `[]` | the public list stays `[Phúc's review]` | nothing published by the failed insert |
| `R2 two concurrent creates …` (`R2-agreement`, `5ddacdc9`) | 6 bookings after one creation | 7 | one booking and one refusal; the count is exact |
| `R2 a conversation that already has a booking …` | 5, then 6 | 6, then 7 | the 409 message and an exact count |
| `list returns the … seeded bookings …` (`bookings-admin`, `5ddacdc9`) | 5 codes, newest first | 6, with `GS-1019` last | order, and each list item equals its detail |
| `F4 lists every seeded summary …` (`conversations-admin`, `d9633a7e`) | the ten conversation ids | eleven, with `conv-phuc-1019` | ascending order, every summary field |
| `F8 Tuấn lists his jobs only …` and `F8 Mai sees only her make-up jobs …` (`staff-jobs`, `2d23955f`) | six jobs for Tuấn, three make-up jobs for Mai | eight and four; the two read-only jobs of GS-1019 are compared field by field | order, role scope, `staff3` sees none, every field of each job |
| `seed: staff jobs, preview photos with their files, and reminders exist` (`seed`, `1b4c189e`), also group (b) | 15 previews; reminders GS-1022 `Chưa gửi`, GS-1020 `Đã gửi` | 19 previews, exactly 4, 12 and 3 for GS-1019, GS-1020 and GS-1022 (Hằng, `570a12d9`); reminders GS-1022 `Đã gửi` (group (b), `f197ac1c`), GS-1020, and GS-1019 `Đã gửi` (Vy, `f5cbb4dc`) | the jobs of GS-1020, every stored file in `UPLOAD_DIR`, the exact reminder list; the count per booking is new |

The seed test was already in the replay of 17 December for its GS-1022 reminder (group (b)); the two seed additions of 19 December add group (f) reasons to the same test, not a new failing test.

Not covered by the new forms: nothing is dropped; no assertion is removed or loosened, and none is skipped. The risk that remains: a marker who reads the exception to the letter finds nine first-form tests, and the seed reasons of a tenth, that fail on the final seed with no rule change behind them. Claim and basis for row 7 are in the SAR.

## Deleted test file: `calendar-invitations.test.js`

`server/test/calendar-invitations.test.js` (first commit `5a4093d3`, 13 December, Vy; 496 lines, 18 tests, changed in `b41ff4c4`, `74fe32f0`, `0ecb6bd0`, `112a214c`) was deleted in `aa471b0b` (14 December 23:19), the only deletion of a test file in the history. The rule changed: the studio invitation flow was replaced by customer-owned Google Calendar sync, at Vy's request.

- Contract: `docs/api/calendar-sync.md` `## Changes`, 2026-12-14, "Replace the studio invitation contract with customer-owned Google Calendar sync, at Vy's request (PR #96)"; `calendar-invitations.md` was removed the same day, and `docs/api/README.md` lists the new routes.
- AI-LOG: [`2026-12-15T08-30-vy-calendar-auto-sync.md`](../../docs/ai-log/entries/pa4/2026-12-15T08-30-vy-calendar-auto-sync.md) records the failing tests `aa471b0b`, their correction `1b4587cd`, the server and the contract; the invitation work is in [`2026-12-13T01-19-vy-google-calendar-invitations.md`](../../docs/ai-log/entries/pa4/2026-12-13T01-19-vy-google-calendar-invitations.md) and its follow-ups.
- Replacement: `aa471b0b` adds, in the same commit, `calendar-sync.test.js` (26 tests) and `calendar-sync-upgrade.test.js`; several tests are the invitation tests restated for the customer flow, for example "Invitation text keeps the outer bounds of overlapping and multi-day milestones" became "Event text keeps the outer bounds of overlapping and multi-day milestones", and "no event on a failed, late or clash deposit" and the retry, rollback and cancellation cases remain.
- The replacement tests were red when added (the replay above runs them in their first form on the final code and finds 25 of 26 failing, for the rule changes of `calendar-sync.md` of 15 December).
