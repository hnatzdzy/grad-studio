# Booking reviews: implementation and verification, 11 December 2026

Branch: `vy/booking-reviews`. This branch is based on the published integration at `b325a1f`; it is not a claim that its parent PRs or this feature have merged into main. Vy approved the interface of `docs/api/reviews.md` (`dbcde73`) before implementation. No PR/merge is authorised for this task.

## Changes and boundaries

- `87b763e`: implementation brief. `07b072b`: initial failing tests. `273b482`: corrected test fixtures with unchanged expectations and a fresh failing run against the unimplemented baseline.
- `158e496`: migration `012-booking-reviews.sql`, separate routes/controller/service/repository and two resource-specific transport-error hooks. Review creation locks its booking, derives author/service on the server and enforces one row per booking. Public responses expose only six approved fields. The table is separate from the catalogue's existing quotes; deleting bookings during the existing seed cascades their new reviews without changing seed source.
- `25b8d76`: API client and experience card/modal. BookingDetailPage changes by exactly one import and one component insertion; existing sections remain unchanged. No public F1 UI was added and no catalogue source/contract was changed.
- `1750535`: browser focus regression and its failing result. `73d3635`: restore focus after the native dialog has closed rather than attempting to focus outside a still-modal dialog.
- No dependency/lockfile, shared seed, course checker, runner, payment, gallery or catalogue implementation change. Existing API response contracts remain unchanged; documentation status labels were updated after approval/verification without changing the review interface.

## Results

| Check | Actual result | Evidence |
| --- | --- | --- |
| Missing-API baseline | 19 failed, 0 skipped/cancelled | `red.tap` |
| Corrected fixtures on the same unimplemented baseline | 19 failed, 0 skipped/cancelled, 4.436 s | `red-fixtures-corrected.tap` |
| Intermediate implementation | 18/19; final test leaked its predecessor's changed test-server clock | `intermediate-18-of-19.tap` |
| Related API suites (7 files) | 64/64, including all 19 B5 cases, 0 skipped/cancelled, 22.095 s | `related.tap` |
| Complete server suite | 692/692, 85 suites, 0 failed/skipped/cancelled/todo, 263.244 s | `full-server.tap` |
| Strict resource contract, fresh seed/server | 21/21 examples, 0 FAIL; partial resource diagnostic only | `contract.json` |
| Root mock/log suite | 224/224, 17 suites, 0 failed/skipped/cancelled/todo, 48.005 s | Terminal run of root `npm test`; no stored raw transcript |
| Built-app browser checks | 31/31 at 360/768/1280 | `browser.mjs`, `browser-results.json`, screenshots |
| Nu HTML validation | 7 rendered HTML documents, 0 messages, exit 0 | `w3c.json`, `review-*.html.txt` |
| Formatting/lint | `npm run check` passed before commits | Terminal output; final run recorded in AI-LOG |
| Client build | Passed; existing large-chunk warning remains | Terminal `npm run build --prefix client`; no dependency or chunk-policy change |

The server/contract runs used Node v22.23.5 and PostgreSQL 17.12 on an isolated Docker database. Host check/build/root/browser tooling used Node v24.12.0 on Windows. This is not the grading benchmark: no 1 CPU/1 GB limits were applied, and no full PA#4 contract/gate pass is claimed. The inherited binary-gallery checker issue is outside this task; the original checker is unchanged.

The raw TAP evidence is retained as emitted, including indentation-only lines that `git diff --check` calls trailing whitespace. This is output evidence, not source formatting, and does not affect `npm run check`. Earlier failing reports are labelled and retained; none is presented as a green run.

## What was tested

The B5 HTTP/database file covers authenticated ownership and successful owner controls, all wrong roles, expired/malformed tokens, missing/malformed/undecodable booking codes, every non-complete status, required/unknown/forged fields, rating bounds/types, Unicode/text boundaries, GET bodies sent with `node:http`, filtered/private/public responses, eight simultaneous writes, uniqueness, transaction rollback, an actual database-trigger failure, app restart, stored author-name snapshots and public ordering across separate bookings.

The related run also executes catalogue, F7 API/input, R6 steps, S4 ownership and S1 injection tests. The complete suite covers the rest of the integrated server. Success setup for GS-1022 uses the existing final-link and receipt HTTP operations, with no forged payment result or shared seed edit.

Browser verification drives the actual built app/API using headless Chrome and Node built-in CDP/WebSocket. Only the test browser injects GET/POST failures and pauses POSTs to verify retry, retained text/rating and the in-flight guard. The production API is not changed for these states. It verifies responsive overflow, modal/44 px rating targets, named dialog/radios, Tab containment, Escape/trigger focus, a real successful POST, post-submit heading focus, reload/persistence and public field allowlisting. The first browser run exposed a real focus issue; `browser-red-results.json` preserves that failure. The later AX checks and HTML captures are additional green coverage, not claimed as initial red tests.

Nu HTML Checker 26.12.9 (e927f78) was run locally with Java 25 against the seven captured HTML files. Tool SHA-256: `92b0cb708e011d7e3267f53746291a56149b1b355d6eca209b5252fdae534191`. The jar was downloaded from the official validator/validator release into the OS temporary directory, not added to the project or its dependencies. Rendered HTML excludes tokens; the harness checks this before writing it. This is automated accessibility/markup evidence, not a claim of a human Accessibility-pane check or a new audit of every inherited screen.

## Reproduce API checks

Use an isolated disposable database whose name ends in `_test`, Node 22+ and PostgreSQL 17. Install the existing root/server/client lockfiles using `npm ci --ignore-scripts` in each package. Do not point these commands at the demo database: tests reseed/drop their test database.

```sh
cd server
node --test --test-concurrency=1 test/B5-reviews.test.js test/catalogue.test.js test/f7-api.test.js test/f7-input.test.js test/R6-steps.test.js test/S4-ownership.test.js test/S1-injection.test.js
npm test
cd ..
node checks/run-server-contract.mjs --only reviews.md --output /tmp/reviews-contract.json
npm test
npm run check
npm run build --prefix client
```

Supply `DATABASE_URL`, a disposable `JWT_SECRET`, `APP_NOW=2026-10-23T14:00` and an absolute temporary `UPLOAD_DIR` in the environment. The contract runner seeds/restarts before the file. It resolves `an` using the documented existing demo account. `--only` never stands for the full gate.

## Live manual demo left for Vy

- Built web: `http://127.0.0.1:5187/lich-chup/GS-1022`.
- API: `http://127.0.0.1:3017`. The preview proxy override points `/api` at this process; committed Vite proxy configuration is unchanged.
- Account: `an@gradstudio.test`, password `demo1234`, display name An.
- Separate PostgreSQL database: `gradstudio_booking_reviews_demo` on the task's local PostgreSQL container port 55446. Test runs use a different `_test` database.
- Existing seed command logic recreated the isolated demo. Thảo's `PUT /api/admin/bookings/GS-1022/final-link`, then An's `POST /api/bookings/GS-1022/receive`, completed the booking through actual endpoints. Final GET review returned `canReview: true, review: null` after browser testing. No review was left submitted for the human tester.
- Open the detail, scroll to **Trải nghiệm của bạn**, choose **Viết đánh giá**, select stars/text and submit. Reload to check persistence. There is intentionally no second create action, edit/delete or Admin reply.
- The browser harness submits its final review. To rerun it, recreate only this task's demo using the existing seed and repeat the two preparation API calls; do not change the shared seed files or any teammate's database. The running API/preview launchers and upload folder are in the OS temporary directory; no merchant/JWT secret is committed.

The B5 APIs require Express and are not added to the historical PA#3 mock. Sandbox gateways, 200% browser text sizing and the inherited full-contract binary failure were not rechecked by this task. No human review/test or approval beyond Vy's contract approval is asserted.
