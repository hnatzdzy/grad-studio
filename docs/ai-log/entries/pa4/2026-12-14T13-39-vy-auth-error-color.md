### 2026-12-14 13:39 — Vy — Make authentication errors visible on the dark form

- **Who / Tool:** Nguyễn Nhật Vy, OpenAI Codex, GPT-6.
- **Request:** docs/brief/entries/pa4/2026-12-14T13-36-vy-auth-error-color.md
- **Changed:** client/src/components/auth/auth.css on vy/ui-polish based on 1e2d787a. Use a light red error foreground for field text, invalid borders and focus outlines. The same UI commit includes the Google actions documented at 13:33.
- **Rejected:** Removing the profile step would change the registration contract.
- **Correction:** Diff inspection caught a duplicated invalid-field rule in the compact layout. Removed it and rebuilt.
- **Checks:** Codex ran npm run check, client build, Prettier for auth.css and git diff --check. Chrome with a simulated Google profile and an eleven-digit phone confirmed focus on the invalid input, matching red text and outlines, and no horizontal overflow at 360, 768 and 1280 px. Human verification pending.
