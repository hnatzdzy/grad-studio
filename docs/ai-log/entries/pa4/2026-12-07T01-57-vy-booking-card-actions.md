### 2026-12-07 01:57 — Vy — Match the booking card actions to the reference

- **Who / Tool:** Nguyễn Nhật Vy · OpenAI Codex (GPT-6).
- **Request:** [Booking card actions brief](../../../brief/entries/pa4/2026-12-07T01-53-vy-booking-card-actions.md), committed first in `d0299e1`.
- **Changed:** `4fda1a1` shows the selected booking's API deposit amount on the filled button in `MyBookingsPage.jsx`. The existing outlined details link is followed by a centered, underlined Maps link with a decorative pin, styled in `f7.css`. The existing pending-payment action and payment request are retained.
- **Rejected:** None.
- **Checks:** The assistant ran `npm run check`, the production client build and root `npm test` (224/224). Chromium passed 12 mock groups, including the 540.000đ and 207.000đ buttons, the selected booking's details route, the Maps placement and accessible link, 360/768/1280 px, one deposit request on a double click, and continuing a pending payment. The local preview at port 4175 served the updated build. No human check or live gateway charge is claimed.
