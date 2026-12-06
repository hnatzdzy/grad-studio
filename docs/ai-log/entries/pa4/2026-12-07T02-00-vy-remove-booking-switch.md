### 2026-12-07 02:00 — Vy — Remove the duplicate booking buttons

- **Who / Tool:** Nguyễn Nhật Vy · OpenAI Codex (GPT-6).
- **Request:** [Booking button removal brief](../../../brief/entries/pa4/2026-12-07T01-58-vy-remove-booking-switch.md), committed before code in `b2c7cdb`.
- **Changed:** `4c3dce4` removes the duplicate selector above the right card and its CSS. The calendar list selects the booking and its separate disclosure toggles the timeline.
- **Rejected:** None.
- **Checks:** The assistant ran `npm run check`, the production build and root `npm test` (224/224). Chromium passed 12 mock groups, including absence of the duplicate buttons, mouse and Enter selection from the left list, 360/768/1280 px, timeline disclosure, correct payment and details for the selected booking, and failed, successful and resumed deposits. The live preview at port 4175 served the updated build. No human or live gateway check is claimed.
