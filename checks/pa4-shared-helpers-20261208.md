# Shared helper regression checks — 8 December 2026

Branch: `vy/shared-helper-regressions`, based on F7 `0246fd0`. No PR or merge is requested for this task.

## Changes and test-first evidence

| Part | Evidence |
| --- | --- |
| Brief before changes | `ddd178a`, `docs/brief/entries/pa4/2026-12-08T15-24-vy-shared-helper-regressions.md` |
| Regression tests before implementation | `5d6918c`: 15 tests, 5 passed and 10 failed on Node 22 before either implementation change. Four malformed-URL cases returned 500 instead of 400; two failed-reminder cases did not replace the obsolete reminder; four conversation ownership cases failed because the API is absent. No cancellations, skips or todos in this completed red run. |
| URL normalization | `bf8da48`: only a URIError marked 400 by Express is normalized to `400 VALIDATION_FAILED`. Unexpected application URIError and arbitrary Error.status properties remain logged 500 INTERNAL. |
| Reminder replacement | `ef6e678`: replace both `Chưa gửi` and `Gửi lỗi` when rescheduling/cancelling. Keep sent history unchanged. HTTP tests check the customer's visible list, new times, repeated calls and preservation of the historical sent GS-1020 reminder. |

The focused run of `S1-url-decoding.test.js`, `shared-reminder-regressions.test.js`, `reminder-schedule.test.js`, `skeleton.test.js` and `f7-api.test.js` passed **41/41**, with no skipped or cancelled tests. The new tests have not been edited since their initial commit. Existing tests, dependencies, seed, contracts and teammate feature code are unchanged.

## Full test measurement

The rubric runs the Node container beside PostgreSQL, with an internal Docker network. This measurement used the same separation. It started `server/npm test` against a newly created empty `gradstudio_helpers_benchmark_test` database. A Linux copy of the checkout and installed locked dependencies was prepared before starting the timer; Windows bind-mount import overhead is excluded. Dependency installation used `npm ci --ignore-scripts`, without changing either lockfile.

| Setting | Actual value |
| --- | --- |
| Runtime | Cached `node:22-slim`, Node `v22.23.5` |
| Database | Separate `postgres:17`, PostgreSQL `17.12` |
| CPU | `--cpus=1`; cgroup `cpu.max = 100000 100000` |
| Memory | `--memory=1g`; cgroup `memory.max = 1073741824` bytes |
| Processes | `--pids-limit=256`; cgroup `pids.max = 256` |
| Network | Docker network `gradstudio-shared-helpers-20261208`, `Internal=true`; no outbound network |
| Commands | Unmodified `npm test` in `/work/server`, then unmodified `npm test` in `/work` |

The timer includes npm startup and waits for the complete command. It does not filter test files, alter concurrency or exclude failures. Results and cgroup values are retained in [the measurement JSON](pa4-shared-helpers-20261208-benchmark.json).

| Suite | Wall time | Results | Exit |
| --- | --- | --- | --- |
| Server | 75.761 seconds | 219 tests: 215 passed, 4 failed; no cancellations, skips or todos | 1 |
| Root mock and log tests | 254.017 seconds | 224 tests: 224 passed; no failures, cancellations, skips or todos | 0 |

The server command finishes below the 300-second limit. **It is not a passing full suite:** all four remaining failures are the newly added conversation S4 cases. The successful-owner controls require a real customer conversation API; this branch has no `/api/conversations` router. A missing endpoint's 404 cannot count as an ownership denial. Hằng owns F3/F6 implementation; this task does not implement her feature or add fake routes. These tests must be rerun against that API once available. The branch is intentionally not PR-ready.

To repeat, prepare the same limits and network above, copy the checkout with installed dependencies into the Node container, create a new empty PostgreSQL database, then time the complete commands:

```sh
docker exec -w /work/server -e DATABASE_URL=postgres://postgres@gradstudio-shared-helpers-pg-20261208:5432/gradstudio_helpers_benchmark_test gradstudio-shared-helpers-node22-20261208 npm test
docker exec -w /work gradstudio-shared-helpers-node22-20261208 npm test
```

## Contracts on an independent fresh seed

The unchanged course checker ran with `--strict-values --only <file>`, after `seed(db)` separately for each file, using a real Express test server and test-only gateway credentials:

| File | Result |
| --- | --- |
| `reminders.md` | **3/3**. Its example already uses historical GS-1020 on a fresh seed; GS-1024 correctly has no reminder before a verified deposit. No contract edit is necessary. Existing F7 tests cover the successful deposit creating the earliest 13:00 reminder. |
| `payments.md` | **7/7** |
| `bookings-customer.md` | **8/9**, retained known discrepancy: `GET /api/bookings/GS-1020?mode=error` expects 500 in the contract and returns 200 on Express. Vy's earlier decision is preserved; the example and expectation are unchanged. |

## Verification limits

An initial run from Windows could not reach the PostgreSQL container on its internal network and cancelled database-dependent tests. A subsequent Windows bind-mounted run was stopped before completion. Neither run is used as successful evidence. The completed red, focused and full runs above executed inside the internal Docker network from a Linux copy. No expectation was changed to handle these environment problems.

`npm run check` passed before each implementation commit and is required again before committing this report and its AI-LOG entry. Both measured `npm test` commands individually finish below 300 seconds; they are separate commands, not a combined five-minute run. No front-end changes were made, so no new visual or browser checks are claimed. No live sandbox QR payment was tested in this task.
