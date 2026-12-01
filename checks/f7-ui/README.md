# F7 customer screen checks — 1 December 2026

These are assistant-run checks on a production build with a private, freshly started mock. They are not manual checks by Vy or a reviewer. No client test runner or dependency was added.

## Browser checks

- `browser.json`: 540 assertions passed in Chrome through the DevTools protocol. Five routes (booking list, detail, reminders, test gateway and result) at 360/768/1280 CSS px, browser default font 16/32 px, then loading/error/Retry/empty, role denial, invalid/missing/foreign IDs, sign-in return and the complete customer flow. Font 32 is browser text enlargement, not a CSS zoom or a larger viewport.
- The full flow uses actual UI links/actions: booked chat, booking, failed deposit, a new deposit, successful confirmation, gallery selection/save, remaining payment, receipt and return to the completed booking/list. Makeup/shoot/edit job completion, preview upload and final-link preparation use the existing staff/Admin HTTP endpoints, not F8 screens.
- Data/role checks count network requests; double clicks send one POST and the controls are disabled while waiting. The result page reload sends no POST. After settlement, payment, booking, reminders and gallery are read again.
- Layout checks inspect document width, visible F7 element bounds, heading order and 44 px action targets. Accessibility checks read Chrome's accessibility tree: page landmarks with the mobile dialog closed, navigation inside the open dialog. Real Enter/Escape events exercise actions and menus.
- `edge-cases.json`: 19 assertions passed on the final build, including the paid-but-unconfirmed `SLOT_CLASH` case, no second deposit, a second pending attempt after another deposit was paid, cancellation, stored payment data and refund guidance. The payment action has a keyboard focus outline; measured gateway text contrast has a minimum ratio of 5.65:1. This is not a complete contrast audit of every gallery state.
- The 540-assertion run preceded the final wording-only change for a paid cancelled booking. The 19-assertion run checks that final build, including the revised cancelled-result wording and the same payment behavior.

Screenshots are in `screenshots/f7-*.png`: all five routes at each width, plus 360 px with browser text at 200%. They were taken before the wording-only cancelled-result change; their pending-payment examples are unaffected. The local Figma K7–K10 source was read for typography and structure; no running prototype side-by-side comparison is claimed.

## CLI gates

Run from the repository root:

```bash
npm run check
npm test
npm run build --prefix client
```

Results: check and build pass; 153/153 server tests pass. `mock-tests.txt` retains the test output, converted from PowerShell's UTF-16 to UTF-8 for review. For each contract-check run, start a new normal mock, run the assignment checker with its base URL, then stop that mock. Normal: 144/144. Strict: 143/144; the only failure is the already-known binary image example `gallery.md:416`, `GET /api/previews/ph-GS-1020-001`. The two `contract-*.txt` files retain the output with binary-image NUL bytes rendered as literal `\u0000` so GitHub can display the text. No result was changed. No checker, contract or mock was changed.

## HTML validation and remaining checks

`w3c-before-final.json` retains live Nu validation of an earlier rendered snapshot: zero errors on all five pages, two list-page warnings because an outer article contained separately headed sections. The list wrapper was changed to a named group. Requests to revalidate the later snapshots returned HTTP 403, including a retry; final W3C validation remains pending. Do not read the earlier result as final-build validation.

Vy has not manually checked this build. Firefox/Safari, a human screen reader, the browser Accessibility pane and the complete contrast audit have not been checked. Chrome accessibility-tree inspection is recorded separately above. Production artifacts in `client/dist/` remain local build output and are not part of this feature commit.
