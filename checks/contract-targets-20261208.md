# PA3 / PA4 contract separation — 8 December 2026

Branch: `vy/shared-helper-regressions`. No PR or merge is part of this task.

## History and scope

- `841fd5b`: brief before changes.
- `2993d30`: contract scope change before runner implementation. Preserve all 14 PA3 files from the previously working `4d96fb5` contract view, including the already approved mock payment overlay, in `docs/api/mock/pa3/`. Its manifest records provenance and checksums. Keep the original mock-error 500 example. Add a separately scoped ordinary PA4 200 read.
- `a7208a8`: new runner tests committed before implementation. The first run exited 1 because `contract-view.mjs` did not yet exist; it did not establish four assertion failures.
- `b131dce`: independent mock/backend CI jobs, target selection, checksum validation, fresh Express process and guarded database reset/seed per PA4 file, strict values and aggregate endpoint coverage. The original course checker is unchanged.
- `c0ac8c7`: correct an encoding defect in the newly added booking example and record the authorization in the API conventions changelog. PowerShell-to-Node input had converted its ellipsis to `?`; the real course checker caught the invalid answer JSON. The expected status, booking code and ownership field were preserved. This correction does not change an existing test expectation or Express behavior.

The user explicitly superseded the earlier decision to leave booking at 8/9: milestone scope clarification is now authorized. The mock-only example remains required on PA3; it is not an Express requirement. No example is discarded from its declared target. Existing unscoped PA4 examples remain required, even when they fail.

## Node 22 results

Verification uses cached Node `v22.23.5` and a separate PostgreSQL 17 test container on an internal Docker network. Full server tests use `gradstudio_helpers_benchmark_test`; PA4 contracts use `gradstudio_helpers_test`, so parallel verification does not share database state. These are validation runs, not a repeat of the earlier isolated performance benchmark.

| Check | Result |
| --- | --- |
| New runner tests | **4/4**, no skips or cancellations |
| Full preserved PA3 sequence, original checker | **162/162**, every endpoint has an example (**45/45**) |
| All PA4 files, strict original checker | **58/155 examples**; **6/14 files** pass; runner exits **1** |
| Full server tests | **215/219**, exactly four unchanged conversation S4 tests fail; no skips or cancellations |
| Root mock/log tests | **224/224**, no skips or cancellations |

Each PA4 file was executed, with a new seed and new Express process before it. The full runner does not use a resource filter or convert failures into success. CI uploads its JSON report and remains red while APIs are absent or contract answers differ. The separate PA3 job can report its own result.

| PA4 file | Examples | Result |
| --- | --- | --- |
| README.md | 2/2 | PASS |
| admin.md | 14/14 | PASS |
| auth.md | 11/11 | PASS |
| availability.md | 10/11 | FAIL: suggestion.note differs from the contract |
| bookings-admin.md | 0/11 | FAIL: endpoints not implemented on this branch |
| bookings-customer.md | **9/9** | **PASS**, including the normal GS-1020 read |
| catalogue.md | 0/6 | FAIL: endpoints not implemented on this branch |
| conversations-admin.md | 0/8 | FAIL: endpoints not implemented on this branch |
| conversations-customer.md | 0/17 | FAIL: endpoints not implemented on this branch |
| gallery.md | 2/18 | FAIL: required API behavior is missing |
| notifications-admin.md | 0/3 | FAIL: endpoints not implemented on this branch |
| payments.md | 7/7 | PASS |
| reminders.md | 3/3 | PASS |
| staff-jobs.md | 0/35 | FAIL: endpoints not implemented on this branch |

The availability difference is a newly exposed strict-value failure: the API's suggestion text names the free resources differently from the example. It remains visible; neither the example nor implementation was changed in this task. The four S4 cases still require Hằng's real customer chat API, including successful owner controls; a missing route's 404 cannot establish ownership enforcement. No teammate API was implemented or merged into this branch.

## Reproduction and limits

- PA3: start one fresh mock and run `node checks/run-mock-contract.mjs --base http://localhost:3001`. Do not reset it between files.
- PA4: configure a disposable `_test` database, random `JWT_SECRET`, fixed seeded `APP_NOW=2026-10-23T14:00` and gateway configuration; run `node --env-file-if-exists=server/.env checks/run-server-contract.mjs --output checks/server-contract-results.json`. CI uses random signing material and a test merchant label for local contract requests/refusals. This is not live sandbox payment verification.
- Diagnostics may use `--only bookings-customer.md`, but CI runs all files. Per-file `--only` disables the course checker's global endpoint coverage, so the wrapper explicitly checks the union of all report coverage afterward.
- Runner tests: `node --test checks/contract-targets.test.mjs`.
- Negative checks: an unknown `--only` resource exits 1; an unreachable mock exits 1 with 0/162 examples passing. Neither is treated as success.
- The initial Windows Node 24 test process crashed with exit code 3221226505. Docker was initially stopped and was started for Linux Node 22 verification. ESLint caught missing explicit `URL` imports in the new tooling; imports were corrected without changing lint rules.
- No production server, mock, seed, existing test, dependency or course-checker file changed. No browser or human QR verification is claimed. Final documentation is gated by `npm run check` before commit.
