# Payment contract transition repair — 6 December 2026

Branch: `vy/f7-real-payments`, continuing `ac4f76d`. No new branch or PR. Brief committed first in `dd4971c`; Vy approved the exact shared-file proposal in the conversation before it was applied. `proposal.patch` is that review artifact; the final runner additionally fixes lint findings and uses the repository formatter.

## Why the original gate failed

The PA#4 payment examples replaced the PA#3 failure/retry/success sequence. Later shared staff examples therefore had no confirmed GS-1024/jobs and no expected pay-3. Run [536](https://github.com/NhatVy177/grad-studio/actions/runs/47547839110) failed 22 examples and skipped subsequent steps. This was introduced by F7, not by a teammate.

## Target-specific checks

- PA#3: start a fresh `node mock/server.mjs`, then `node checks/run-mock-contract.mjs --base http://localhost:3001`. The original course checker receives every current flat resource; 12 files are copied byte-for-byte. Only payments uses `docs/api/mock/payments.md` (restoring all 12 original examples from `21f97be`, with current provider/resume metadata), and README changes only its payment-result endpoint-table row. There is no resource filtering or altered expected status in a shared example. No course-checker, test or seed file changed.
- PA#4: use the flat contracts with the original checker and `--only <resource>.md --strict-values`; stop, seed and start the separate contract database before each resource. This follows the rubric's per-file reset, rather than the mock's cross-file state. Signed gateway results are represented by refusals in the executable contract and checked with signatures in server HTTP tests and sandbox receipts. The mock outcome route is absent from Express.
- CI changes only the mock contract command to the approved runner. Formatting, lint, the contract exit status, mock tests, build and PostgreSQL server tests remain mandatory. This does not claim every PA#4 team resource is implemented.

## Results from this repair

| Check | Result | Evidence / environment |
| --- | --- | --- |
| Full mock contract, final runner | 158/158, exit 0; 42/42 endpoints covered | [Receipt](mock-contract-final.json), Node 22 Linux container; fresh mock on Windows |
| Mock value notes | 3 notes, not a strict-values pass | Existing availability settings (2) and a binary gallery response where the example checks status only (1); recorded by the unchanged default checker, as in the existing CI gate |
| Express payments | 5/5, strict, exit 0 | [Receipt](express-payments.json), Node 22 checker, fresh seed |
| Express reminders | 3/3, strict, exit 0 | [Receipt](express-reminders.json), Node 22 checker, separately fresh seed |
| Express customer bookings | 8/9, strict, exit 1 | [Receipt](express-bookings-customer.json): unchanged `mode=error` example expects 500, Express returns 200; explicitly retained by Vy |
| Mock/log tests | 224/224, exit 0 | Root `npm test`, Node 24.12.0 Windows, 46.0 s |
| Server tests | 166/166, exit 0 | `npm test` in server, Node 24.12.0 Windows, PostgreSQL 17, separate test database, 105.7 s |
| Client build | Pass | `npm run build` in client; existing chunk-size warning remains |
| Runner failure propagation | Pass | Unreachable loopback API: 0/158, checker exit 1 propagated. `--only` is refused with exit 1 |
| Sandbox verification | Pass for existing actual receipts | [Receipt](sandbox-reverification.json): both deposit/remaining replays 409, tampered amounts 400, missing signatures 400, unsigned legacy result route 404; jobs/reminders stay 3/1 |

The sandbox check re-verifies two previously obtained actual NCB browser-return receipts; it is not a new bank transaction. Merchant credentials, references, signatures and raw returns are omitted. The existing demo database was preserved. The earlier live remaining-payment setup used a test helper for shoot/selection because the gallery APIs were absent; full gallery/payment integration is still not claimed.

An initial runner draft failed lint for a missing URL import and a throw directly inside finally. Both were corrected without changing lint rules. The original F7 [limitations](../f7-real-payments/README.md#still-not-done), including unavailable gallery integration and W3C validation, remain. No front-end/runtime payment code was changed in this repair.

This record precedes the repair push; GitHub CI must be checked separately on the pushed commit. No PR is opened while the retained Express contract failure and the previously reported integration gaps remain.
