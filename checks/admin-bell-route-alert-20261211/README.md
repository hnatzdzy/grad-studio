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
