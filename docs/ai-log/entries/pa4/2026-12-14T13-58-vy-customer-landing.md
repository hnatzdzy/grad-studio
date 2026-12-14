### 2026-12-14 13:58 — Vy — Return customers to the homepage after sign-in

- **Who / Tool:** Nguyễn Nhật Vy, OpenAI Codex, GPT-6.
- **Request:** See the 2026-12-14 13:53 customer landing brief.
- **Changed:** 601ac979 added client/test/sign-in-destination.test.mjs. The following UI commit updates client/src/auth/roles.js and client/src/pages/public/{LoginPage,RegisterPage}.jsx.
- **Rejected:** Changing ROLE_HOME.customer would also replace the schedule link. Keep safeNext and reject a second leading slash left after URL normalization before navigating.
- **Checks:** Before implementation three tests failed on the missing helper and Chrome reproduced the old landing for password and simulated Google sign-in. Afterward npm run check, client build, root tests (224/224), client tests (5/5) and git diff --check passed. Chrome passed 28 simulated cases including 360/768/1280, sign-out, return paths, unsafe targets and studio roles. Demo Linh also checked through the local API for homepage, schedule link and protected GS-1024 with query. No real Google consent or human sign-off.
- **Corrections:** ESLint caught a missing URL import in the new test. A browser probe checked the schedule link before the header mounted, so it now waits for the account menu.
