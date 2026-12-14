### 2026-12-14 13:33 — Vy — Place Google actions below password forms

- **Who / Tool:** Nguyễn Nhật Vy, OpenAI Codex, GPT-6.
- **Request:** docs/brief/entries/pa4/2026-12-14T13-30-vy-google-button-placement.md
- **Changed:** Local edits on 1e2d787a in client/src/pages/public/LoginPage.jsx and RegisterPage.jsx, client/src/components/auth/GoogleLogin.jsx and GoogleLogin.css. Put the divider and Google action after the submit button. Select signup_with or signin_with.
- **Rejected:** Replacing the provider's localized text by hand. Google renders the Vietnamese sign-in label with “bằng”.
- **Correction:** Diff inspection caught a duplicate separator and broken accents from the shell encoding. Corrected the JSX and checked the rendered order.
- **Checks:** Codex ran npm run check, client build, git diff --check, eight simulated focus probes and Chrome at 360/768/1280 with simulated and real Google buttons. No account selection, consent or real sign-in. Human verification pending.
