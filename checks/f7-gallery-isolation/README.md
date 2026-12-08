# F7 independent gallery loading — 6 December 2026

Branch: `vy/f7-real-payments`, continuing `63d0a44`. Brief `e9be376` was committed before implementation. No new branch or PR.

## Change

Only two application files change: Vy's `client/src/api/customerBookings.js` and `client/src/pages/customer/BookingDetailPage.jsx`. The core booking/reminder read no longer waits for gallery. A child mounted after the booking ownership check loads gallery separately, using the existing API adapter, request hook and AsyncView unchanged. Loading/error/Retry stays in the photo-progress section. Core schedule, prices, deposit action, payment history and reminders remain visible.

A failed gallery is never replaced by an empty success object. Remaining-payment creation is offered only after the gallery API reports `canPayRemaining: true`; the payment endpoint still enforces eligibility. The original payment action lock remains unchanged. Gallery Retry reloads only gallery. No endpoint, contract, existing test, seed, dependency, shared component/hook or teammate file changed.

## Actual checks

| Check | Result |
| --- | --- |
| Browser, built mock client | [25 observations](mock-browser.json) passed: gallery 500, slow, empty-list mode and normal at 360/768/1280; Retry recovery; one h1 and no horizontal overflow |
| Browser, built Express client | [7 observations](express-browser.json) passed: actual missing gallery route (404), core visible and local Retry at all three widths; correct ownership refusal |
| Requests | Each initial detail load: booking 1, reminders 1, gallery 1. After gallery Retry: booking 1, reminders 1, gallery 2. No payment is created by reads/retry |
| Payment clicks | Two immediate clicks on deposit and on remaining each produce one creation POST (201); two immediate mock-success clicks each produce one result POST (200). The booking records each paid part once |
| Server owns eligibility | A second browser tab pays the remaining amount. The original tab's stale payment button is refused with 409; the payment count does not increase. Without a successful gallery read the UI offers no new 70% attempt |
| After deposit | GS-1024 becomes booked, its paid deposit and one reminder remain visible while gallery still returns 500 |
| Late reply / ownership | An actual slow gallery reply completes after SPA navigation to GS-1020 without replacing its data. A booking 403 sends neither gallery nor reminder requests |
| Mock/log tests | Root `npm test`: 224/224, exit 0, 47.3 s |
| Server tests | `npm test` in server: 166/166, exit 0, 74.6 s; separate test database |
| Build | Pass; existing Vite chunk-size warning remains |
| Mock contract | [158/158](mock-contract.json), exit 0, approved runner and original checker in Node 22 Linux; default value comparison, 3 notes retained |
| Express booking contract | [8/9 strict](express-bookings-contract.json), exit 1: the unchanged `mode=error` example expects 500, Express returns 200, retained by Vy's decision |

Browser checks use an isolated headless Chrome profile, built Vite previews, real demo-account sign-in, and a loopback-only browser request allowlist. The harness adds only the mock's supported gallery mode query. There are no synthetic successful API responses. Mock GS-1024 is created through the documented Admin API; GS-1020's choice is saved through its documented API. Existing fixtures and source files are unchanged. Two tabs exercise the real mock payment flow; this is not a new VNPay bank transaction. Existing server tests separately cover payment eligibility and signatures.

Screenshots are in `screenshots/f7-gallery-{mock,express}-error-{360,768,1280}.png`. The 360 px mock and Express images were visually inspected. Browser Accessibility trees include the page landmarks. No human Accessibility-pane or cross-demo check is claimed. Rendered HTML is retained beside the browser receipts.

## Problems and limits

- Before the change, a gallery 500 hid every detail section; this was reproduced with GS-1024 after creating it through the Admin API.
- The new browser harness initially tried clearing a saved selection with `photoIds: []`; the existing API correctly refused 400. That invalid setup was replaced by a valid second-tab payment to exercise stale eligibility. No application code, existing test, seed or contract was changed for this harness mistake.
- Docker Desktop was stopped at the start of this run; it was started and the existing task-owned PostgreSQL container reused. The sandbox demo database was preserved; tests and browser checks use separate databases.
- W3C validation could not be completed: the [W3C endpoint](w3c-attempt.json) returned 403 and the [Nu endpoint](nu-attempt.json) returned 502. No zero-error validation claim.
- Gallery, catalogue/footer and the full choose-photos/receive flow still need their owners' Express APIs. This change isolates their effect on F7 and does not implement those resources. The booking `mode=error` contract mismatch remains explicitly unmet.
- This record precedes the push. GitHub CI is checked separately on the pushed commit; no PR or merge is requested.
