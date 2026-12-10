# PA4 limited-resource test benchmark

Measured on 10 December 2026, from the tracked source of `yen/bookings-admin` at
`7503ebfa94cb0902bba904cffeb307304c8eef7e`. This was the newest published integration
when selected and contains the published #84 head `a8f6a806da03dff62ba7b2909d19d77fe9c2ae0c`.
The measurement worktree is on `vy/pa4-test-benchmark`.

## Results

| Command and directory | Wall time | Tests | Passed | Failed / cancelled / skipped / todo | Exit | Timeout |
| --- | --- | --- | --- | --- | --- | --- |
| `npm test` in `server/` | 265.770 s (4 min 25.770 s) | 643 | 643 | 0 / 0 / 0 / 0 | 0 | no |
| `npm test` in the repository root | 257.321 s (4 min 17.321 s) | 224 | 224 | 0 / 0 / 0 / 0 | 0 | no |

The rubric runs `npm test` in `server/` with a five-minute limit. That command finished
34.230 seconds below 300 seconds in this measured run. Root mock/log tests were measured
separately as supplemental evidence. These commands ran consecutively, and their combined
523.091 seconds is not the server-test time.

## Environment and method

- Linux `node:22-slim`, Node 22.23.5 and npm 10.9.9.
- The Node container had Docker `--cpus=1 --memory=1g --memory-swap=1g --pids-limit=256`.
  Observed cgroup limits were `cpu.max=100000 100000`, `memory.max=1073741824`,
  `memory.swap.max=0` and `pids.max=256`.
- A separate `postgres:17` container ran PostgreSQL 17.12. The rubric assigns these
  resource limits to Node; PostgreSQL did not share Node's memory cgroup or CPU quota.
- Both containers were on a dedicated Docker network created with `--internal`,
  without published ports. Tests used the disposable `gradstudio_benchmark_test`
  database. Demo databases were not used.
- Root and server lockfiles were installed using `npm ci --offline --ignore-scripts
  --no-audit --no-fund --cache /tmp/npm-cache` inside Node 22. The cache was prepared
  beforehand from the existing lockfiles. Both installs passed. Installation time is
  outside the test timings.
- The source was copied from `git archive` of the recorded SHA. Tests, seed,
  lockfiles and production code were unchanged. The archive contained no local `.env`
  or `node_modules`. The test JWT secret was generated at runtime.
- `measure.mjs` ran each existing `npm test` entry point, streamed both outputs to its
  TAP file and measured wall time with `performance.now()`. It applied a 300-second
  process-group timeout. No test flags or concurrency settings were overridden.
- Server tests started at 15:09:49 Vietnam time; root tests started at 15:14:27.
  Exact UTC timestamps and cgroup CPU/memory-event snapshots are in `results.json`.

There were no test failures, test timeouts or cgroup OOM events. No performance source
correction was needed for this result. Peak-memory counters are for the entire container
lifetime, including setup and previous commands; they are not isolated per-test RSS.

The assistant turn was interrupted while root tests were running. Both commands completed
and wrote final TAP summaries and result records before Docker Desktop later stopped.
The completed records were recovered from the stopped container. Its later lifecycle exit
255 is separate from the two recorded npm exit codes of 0; a new test run was not needed.

## Reproduce

Use the recorded source SHA, two disposable containers and a private internal network.
Allocate the limits above to Node and point `DATABASE_URL` at the dedicated PostgreSQL
database. Keep `APP_NOW=2026-10-23T14:00`. Prepare the lockfile cache and install dependencies
before starting the clock. Copy the source to `/work`, provide a writable output directory,
and run the saved measurement harness from Node 22:

```sh
BENCHMARK_OUTPUT=/results node /path/to/measure.mjs
```

The harness expects the same Linux cgroup layout and the project at `/work`. It generates
the test secret, invokes both unmodified package scripts and saves each raw result.
Cached Docker image IDs and observed limits are in `environment.json`.

This record validates test execution and timing for the pinned integration SHA. Contract
checker binary handling, browser acceptance, live sandbox payments and later unpushed
expiry changes are outside this measurement.
