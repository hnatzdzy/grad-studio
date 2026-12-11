### 2026-12-10 14:21 — Vy — Follow up Admin bell accessibility and navigation

- **Who / Tool:** Nguyễn Nhật Vy / OpenAI Codex, gpt-6.1-sol.
- **Request:** Yến's non-blocking review of merged PR #85; see the brief in 7f0ca43.
- **Changed:** 7f0ca43 adds the Chromium regression harness, which simulates delayed GET and failed receipt writes against the real React component. f5159bd focuses the panel before marking all, allows following links after a failed receipt, displays an accessible dismissible error after the popover closes, and corrects the comment about initial count loading.
- **Rejected:** Changing which notification IDs count as already read. As Yến noted, a stable conversation or previews ID retains its receipt when the source changes; this follows the current per-ID contract. Changing it would require a separately agreed event-version policy.
- **Checks:** Six Chromium cases were red before the fix and passed afterwards at 360, 768 and 1280 px. Verified focus during and after delayed reload, navigation despite a failed read, a visible error after navigation, and no horizontal page overflow. Existing client receipt tests passed 2/2 and production build passed with the existing chunk-size warning. Format/lint and diff whitespace passed before the implementation commit. No server source changed or new full-server result claimed.
- **Corrections:** ESLint caught unqualified fetch/WebSocket globals in the new harness before its test commit. Corrected them to globalThis. A patch attempt had mismatched context and made no change; a checked replacement completed it.
