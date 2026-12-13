# PR 95 integrated follow-up

## Revision and scope

Runtime revision 8d6b841c merges main 9e1db227 with a merge commit and retains Dot's history through 34d8df81. Vy approved keeping both calendar export and booking review imports and routers. The merged UI retains both components. No application changes beyond these merge resolutions were needed.

The Google help link uses hl=vi and announces its new tab. Actual Google Calendar import, manual screen-reader, touch and cross-browser acceptance remain unverified.

## Local verification

- npm run check passed before the merge commit.
- Client production build passed, with the existing bundle-size warning.
- Root mock/log tests passed 224/224, no failed, skipped or cancelled tests, in 45.5422479 seconds.
- Prior evidence is retained without replacement. The old 687/687 benchmark is 194.863987762 seconds, not 213.98 seconds.
- Dot's corrected PostgreSQL 17 run passed 697/697 in 631.62349 seconds. Its prior PostgreSQL 16 run passed 695/697. These are distinct historical runs, not measurements on the new merge.
- Comparing 323 matching top-level TAP entries between the 194.864-second run and the 631.623-second run gives a median duration ratio of 3.34. This indicates broad slowdown rather than an isolated new calendar test. It does not prove its cause.
- The historical records do not establish an equivalent controlled CPU/memory environment. Docker inspection of the retained PostgreSQL 17 container reports no CPU or memory limit. A controlled under-five-minute result is not established by the 631-second run.

## Local environment interruption

A fresh verification container was configured for Node 22, one CPU and 1 GiB RAM, with its own pr95_final_test database. Preparation failed before tests ran. Copying the root node_modules also included its .cache browser profiles; Docker reported input/output errors during that copy and later could not execute sh. No test success is claimed for this attempt. The new disposable container was requested for removal; Docker did not promptly respond.

The Windows C drive had approximately 697 MB free when inspected. A direct connection to the PostgreSQL test port 54759 was refused. These observations are an environment blocker, not an application test result, and do not establish a root cause for the historical slow run. No Docker restart or broad cleanup was performed.

Independent CI on the pushed revision is used for the fresh server and original strict-checker result. Record the completed run ID, tested SHA and exact counts in the PR. Preserve both JPEG and ICS diagnostics separately. Do not claim final-head live HTTP probes or browser checks from earlier evidence.

## File-response evidence and review limits

Historical browser/HTTP evidence at 34d8df81 is in browser-http.json and the three ICS base64 captures in this directory. Earlier exact JPEG and ICS hashes remain historical evidence, not fresh probes of the merged revision.

For the final revision, calendar HTTP regressions must pass for owner access, rejected roles/statuses, Unicode, folding, stable milestone UIDs and read-only database behavior. JPEG bytes/permissions must also be checked. The original strict runner remains authoritative for its result, even when the status is correct and the non-JSON body produces a failure.

JPEG is governed by AGENTS.md section 7. ICS requires its own independent review. No merge exception has been applied. Keep PR 95 Draft until the reviewer evaluates the final SHA and the remaining evidence gaps. No actual Google import is claimed.


## Completed independent CI on the merged runtime revision

Run [49112444739](https://github.com/hnatzdzy/grad-studio/actions/runs/49112444739), revision 8d6b841c1af64092d07b16dde59be70954af42c8, completed with gates success and backend failure. All 716 server tests passed, zero failures, in 159.175128436 seconds. This is a GitHub ubuntu-latest runner with Node 22/PostgreSQL 17, not a demonstrated one-CPU/one-GB benchmark.

The original strict checker passed 204/206 examples. Its only two failures are calendar.md:35 (ICS) and gallery.md:443 (JPEG). Each expects and receives HTTP 200, has no problems and exactly one nonempty-body note. The increase from the old 183/185 result reflects main's merged review contract; counts from different revisions are not interchangeable. See ci-8d6b841c-summary.json for the exact diagnostics.

Together with the 3.34 median slowdown across historical matched tests, the new passing 159-second suite supports treating the 631-second run as environment-dependent evidence. It does not isolate Windows I/O, CPU contention, database latency or another individual cause, and no runtime optimization is justified from these records alone.

Final documentation commits will trigger CI again. Refer to the PR comment for the final head/run result. Local final-revision file-byte probes and responsive browser verification remain blocked by Docker. An independent reviewer must reverify those before accepting either file-response exception.
