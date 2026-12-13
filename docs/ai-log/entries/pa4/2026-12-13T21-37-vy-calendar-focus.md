### 2026-12-13 21:37 — Vy — Keep keyboard focus during calendar export

- **Who / Tool:** Nguyễn Nhật Vy / OpenAI Codex, GPT-6.
- **Request:** See docs/brief/entries/pa4/2026-12-13T21-30-vy-calendar-focus.md.
- **Changed:** eb059336 adds the brief and checks/calendar-review-pr95-20261213/focus.mjs. 3d034a05 changes client/src/components/customer/bookings/BookingCalendarExport.jsx to keep the button focusable with aria-disabled and announce progress and browser handoff through role="status". The in-flight request guard still rejects repeated activation.
- **Rejected:** Forcing focus back on completion would interrupt a user who had tabbed away.
- **Checks:** On 6efa60f9 Chrome moved focus to BODY. The new regression recorded 120 failed checks across 30 attempts before the fix and zero afterwards. Enter, repeated activation, Tab, 409, offline, retry and download passed at 360/768/1280 with 16px and 32px root text. A separate local probe also checked 502, accessible status, disabled state and focus in Chrome's accessibility tree. Local Node 24.12.0, PostgreSQL 17, isolated databases. Calendar and customer notification tests passed 15/15, root tests 224/224. npm run check and the client build passed with the existing bundle size warning. Final SHA HTTP and CI results belong on PR #95. No live screen reader or Google Calendar import was tested.
