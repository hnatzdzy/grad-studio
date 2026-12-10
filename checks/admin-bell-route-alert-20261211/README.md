# Admin bell warning across route changes

Source before correction: `e38834f74991d3dfec86151a45f1cf0a67a79220`, branch `vy/admin-bell-followup`, PR #87. Review: [Yến's request](https://github.com/NhatVy177/grad-studio/pull/87#pullrequestreview-6282035037). Brief: `docs/brief/entries/pa4/2026-12-11T00-13-vy-bell-route-alert.md`.

## Regression before implementation

The existing harness now renders production `Layout`, `StudioHeader`, `AdminNotifications`, AuthProvider and route Outlet, with simulated API responses. It no longer keeps a stand-alone bell mounted across route changes. Both destination scenarios assert that the old header DOM is disconnected before checking the alert. The test also requires dismissal on the destination, exactly one PUT and a still-unread badge after a failed receipt.

Actual command from the worktree root, Windows Node 24.12.0 and installed Chrome:

```powershell
$env:CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
node checks/admin-bell-review.browser.mjs
```

The command exited **1** on the unchanged production source. All three `focus` cases passed. All six failed-receipt cases (booking and conversation at 360, 768 and 1280 px) reached the new destination, confirmed the header remount and failed at **error must remain visible after navigation**. This is the expected red regression; no implementation, API, seed or dependency had changed. Runtime assertions remain intact for the subsequent fix.

## Scope

This browser harness verifies real React route/header lifetime with controlled responses, not real PostgreSQL writes or manual gateway acceptance. Read-receipt API/server semantics remain unchanged. Screenshots can be captured before dismissal by setting BELL_REVIEW_OUTPUT to an artifact directory. Fixtures are temporary under client/ and removed after the run; the production build is tested separately.

## Result after correction

Red regression and brief: `d922f7e`. Additional heading-placement/dismiss-focus assertions: `4af0dca`. Production correction: `12f58d4`. Both test commits precede the source commit, without rewriting pushed history.

The persistent Layout owns same-tab read-error feedback, scoped to the signed-in Admin ID and cleared on sign-out. StudioHeader passes a callback into the bell, which closes its menu before navigating. The alert is in the destination's main content flow, with a dismiss button that focuses main, rather than an overlay covering the destination heading. Mark-all/local popover errors and the pathname-keyed header remain.

| Check | Actual result |
| --- | --- |
| Chromium `focus`, booking-failure and conversation-failure at 360/768/1280 | **9/9 passed** |
| Six navigation cases | Header really remounted; one visible alert survived, no destination-heading overlap; close removed it and focused main; exactly one PUT, badge still unread, correct destination, no horizontal overflow |
| Existing `node --test client/test/notification-reads.test.mjs` | **2/2**, no fail/cancel/skip/todo |
| Root `npm test` | **224/224**, 45.966 seconds, no fail/cancel/skip/todo (`root-tests.txt`) |
| Client production build | Passed to an isolated temporary output folder; existing >500 kB chunk warning remains |
| `npm run check`, whitespace | Passed before test/source commits |

Six screenshots in `screenshots/` show the persistent warning before dismissal. Codex visually inspected the final booking-destination screenshots at all three widths. These are assistant browser/visual checks with controlled HTTP responses and placeholder destination content, not a human whole-booking walk-through, a fresh server suite or a PostgreSQL write test. There is no API, database, dependency, seed or contract change.
