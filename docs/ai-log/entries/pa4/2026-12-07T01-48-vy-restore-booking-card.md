### 2026-12-07 01:48 — Vy — Restore the PA#3 booking card

- **Who / Tool:** Nguyễn Nhật Vy · OpenAI Codex (GPT-6).
- **Request:** [Restore the PA#3 card brief](../../../brief/entries/pa4/2026-12-07T01-44-vy-restore-booking-card.md), committed before the code in `a5e438f`.
- **Changed:** `0883156` restores the original right booking card from PA#3 in `MyBookingsPage.jsx`. The Maps link sits below the complete card. `f7.css` drops the extra summary and card-border styles. `BookingCalendar.jsx` keeps its room lookup local to the calendar.
- **Went wrong → caught by → corrected:** The earlier redesign preserved the PA#3 payment section but inserted a detailed schedule and the map inside the card. Vy compared the running screen against the PA#3 capture and clarified the whole card should match, with the Maps link below. The JSX comparison with PA#3 now matches after normalizing indentation.
- **Checks:** The assistant ran `npm run check`, the production build and root `npm test` (224/224). Chromium passed 12 mock browser groups and four Express groups, including both booking selections, collapsed and expanded schedules, 360/768/1280 px, the original price/status/buttons and Maps below the card, and mock deposit success, failure and resume. The live local preview returned HTTP 200 with the new production asset. No human check or live gateway transaction is claimed.
