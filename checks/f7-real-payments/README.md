# F7 verification, 5–6 December 2026

Branch: `vy/f7-real-payments`, based on `21f97be`. Brief was committed before implementation (`424d54c`). This is a work-in-progress record: no PR is opened because mandatory contract and integration checks remain unresolved.

## Checks actually run

- New HTTP tests: the first 22 failed with 404 before the routes existed (`320d486`); two recovery tests failed before recovery code (`8759ba4`); two display tests failed before public booking fields (`184111d`); the reserved-field test failed with 201 instead of 400 (`3d59132`). Existing tests were not edited.
- Server: final full run after the reserved-field correction was 166/166, 78.1 s, Node 24.12.0 on Windows, PostgreSQL 17.12 in a separate container. The correction and related API/money tests also passed 10/10.
- Root mock/log tests: 224/224, 48.3 s. Client build passed; its existing chunk-size warning remains.
- Actual NCB sandbox deposit 540.000đ and remaining 1.260.000đ returned through the browser and were verified by Express. `sandbox-deposit.json` and `sandbox-remaining.json` omit merchant credentials/checksums. The remaining check prepared shoot/selection using the existing test helper, because gallery endpoints are not yet implemented on this main; this is not a full gallery integration check.
- Replaying the real deposit return answered 409, with jobs/reminders unchanged at 3/1. Pending-page reads fell from 64 in about 2.5 s to 1 after fixing the wall-clock/APP_NOW reload loop.
- Node 22 Linux container, checker unchanged, strict values: payments 5/5 with exit 0; reminders 3/3 with exit 0. Each file had a separately fresh seed. A Windows Node 24 payment-check run printed 5/5 but exited abnormally with a libuv assertion; it is not counted as a successful process exit.
- Customer bookings: 8/9 strict examples on a fresh seed. `?mode=error` expects 500, whereas Express ignores mock mode and answers 200. Vy explicitly chose to keep that example and report it unmet; the file is unchanged.
- Whole mock contract: 129/151 examples, 22 failures; `mock-contract.json` records every example. Removing PA#3 simulated payment outcomes from the current payments contract leaves later staff-job examples without the assumed confirmed GS-1024/jobs, and the old pay-3 outcome example without its assumed payment ID/table entry. These are consequences of this contract transition, not pre-existing failures; no teammate contract or seed was changed to hide them.
- Built client direct routes at 360/768/1280: `browser-real-api.json`, with one h1, no horizontal scroll, and Chromium Accessibility-tree landmarks. Result screenshots are in `screenshots/f7-vnpay-result-*.png`. The 360 screenshot was visually inspected.
- Mock slow/error/empty and Retry to normal: `mock-ui-states.json`. Empty shows zero bookings and the customer empty-state message. The harness appended actual mode queries to F7 reads only, not to authentication.

## Still not done

- W3C validation: attempted, but the validator request failed to connect; no 0-error claim. No human Chrome Accessibility-pane or cross-demo check is claimed.
- The real booking-detail page still fails on its required gallery API read; the shared public footer also reports catalogue unavailable. Those Express resources belong to Hằng and do not yet exist in the checked main. The payment result itself no longer reads unrelated gallery data.
- Full R6/gallery integration, a sandbox failure through the bank UI, production-like 1 CPU/1 GB test timing, and the remaining team endpoints have not been checked here. Failure/tampering/cancellation paths are covered by offline HTTP tests.
- Resource locks serialize F7 deposit confirmations. Other booking writers must coordinate the same locks before their final clash check; concurrent rescheduling integration is pending Yến's endpoints.
- CI/PR readiness: not achieved. Local unit tests and a live payment do not replace the failed contract checks.

## Local-only tools

The browser was a separate headless Chrome profile controlled through CDP, with Node built-ins only. Preview used a temporary config outside the repository to proxy `/api` to the separate F7 server, leaving the project's normal port configuration unchanged. PostgreSQL had separate test, demo and contract databases. Credential values were read privately from the project's existing environment, never printed or committed. No dependency was added.
