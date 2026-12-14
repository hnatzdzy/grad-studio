# PA4 binary response compatibility, 11 December 2026

**Archived experiment at commit `29d84483`.** The 196/196 report and its green CI run below used a modified checker through an adapter. PR #91 subsequently removed the adapter and restored the original course checker. The commands and descriptions below describe that historical commit only.

This repair is part of PR #91 on `vy/booking-reviews`, after feature head `311a1df`. It changes the team's harness, not the reviews API or the image-serving API.

## Cause and scope

CI [48743908533](https://github.com/NhatVy177/grad-studio/actions/runs/48743908533) passed gates, all 692 server tests and all 21 reviews examples. PA4 contract execution failed only `gallery.md:443`, the authenticated 200 JPEG response: 195/196 examples, 14/15 files.

The bundled [course README](../../docs/requires/contract-check-README.md) says a non-JSON response may have a bodyless answer example, in which case only status is compared. The bundled checker instead adds an unexpected-body note and promotes it to a strict value failure. This also happens against the independent HTTP fixture in `contract-binary.test.mjs`.

`checks/contract-check-compat.mjs` executes an ephemeral copy of the pinned checker. Only the bodyless, explicitly declared non-JSON branch is handled differently. The original status check still runs, and the adapter adds a media-type check and JPEG/PNG signature checks. An undeclared media type or JSON response keeps the original unexpected-body rule; every JSON structural/value comparison remains unchanged. Signatures do not prove full image validity; the existing S5 HTTP tests additionally compare the served bytes to the uploaded image.

The original course files remain byte-for-byte unchanged. SHA-256 of `docs/requires/contract-check.mjs` is `e50c242f1f99c6547d46adc4eee08f39c27d26f7bf3244a5cdfa032a2b441a34`. The adapter verifies this fingerprint after line-ending normalization and refuses any other version. This is a team-owned compatibility correction, not an official course release. An external grader using the unadapted version can still reproduce the original tool limitation.

All examples still run, strict mode remains enabled, and PA4 still resets/seeds/restarts for each file. Missing reports, crashes, signals and endpoint coverage failures still fail the runner. PA3 still runs the unchanged original checker against its preserved full view. No source, contract, seed, dependency, assertion or gate was removed to obtain a pass.

## Evidence

- `red.tap`: Node 22 baseline before implementation, committed separately. Original-checker control passed; four required adapter/integration subtests failed (the parent is also counted as failed): 1 pass, 5 fail, no skips. This is the actual red regression, not a new coverage test labelled red after it passed.
- `green.tap`: the same regression plus existing runner/target tests, Node 22.23.5: 13/13 passed, zero failures/skips. Negative fixtures cover wrong status, wrong media type, wrong/empty image bytes, JSON masquerading as an image, extra/missing fields, a different JSON value, invalid JSON and an unexpected JSON body. Existing runner tests cover crashes, kills and missing/invalid JSON reports.
- `pa4-results.json` and `pa4.txt`: PostgreSQL 17.12, disposable database `gradstudio_binary_contract_test`, fresh seed and Express instance per file: 15/15 files, 196/196 examples, zero missing endpoints, zero failures. Reviews: 21/21; gallery: 18/18; staff jobs: 52/52. The human's separate manual demo database was not reset.
- `s5.tap`: existing S5 upload and image-read tests replayed on the same disposable database after contract execution: 13/13 passed, no failures/skips, including exact JPEG/PNG byte equality.
- `npm run check` completed successfully after the final adapter source and tooling tests were in place.

## Reproduce

Use Node 22 and PostgreSQL 17, with the locked root/server dependencies installed. Set `DATABASE_URL` to a disposable database ending in `_test`; set `UPLOAD_DIR` to a temporary directory outside source, `APP_NOW=2026-10-23T14:00`, a random `JWT_SECRET`, `VNP_TMN_CODE=CONTRACTCHECK` and a random `VNP_HASH_SECRET`. These are test-only secrets; no merchant credentials are required for this contract run.

```sh
node --test checks/*.test.mjs
node checks/run-server-contract.mjs --output checks/server-contract-results.json
```

The first command includes a real HTTP reproduction with the original checker as well as positive/negative adapter cases. The second executes every PA4 file with the original report/coverage aggregation. CI uses these same entry points. A green local report is not substituted for the GitHub Actions result; the actual run is reported on the PR after push.
