### 2026-12-14 13:50 — Vy — Match the customer bell and account menu to the studio header

- **Who / Tool:** Nguyễn Nhật Vy, OpenAI Codex, GPT-6.
- **Request:** See the 13:44 customer header brief on 14 December 2026.
- **Changed:** CustomerAccountMenu.jsx, CustomerNotifications.jsx and customer-notifications.css after b58d1a6b. Reuse the studio menu and notification styles, preserve customer actions and the reminders link.
- **Rejected:** Separate badge and menu dimensions drifted from the Admin design.
- **Checks:** npm run check, client build, git diff --check. Chrome compared customer and Admin panel widths, badge typography and avatar sizes at 360/768/1280. Tested Enter, Escape, focus return, outside close, filters and logout. Customer panels also fit at 200% root font size on the notifications page. An unrelated home chat card extended beyond 1280 px at 200%, outside this header change. Human verification pending.
- **Correction:** At 200% the first desktop panel positioning extended left of the viewport. Anchored panels to the header when space is limited. An outside-click probe initially targeted a covered heading. Rechecked with an exposed background point.
