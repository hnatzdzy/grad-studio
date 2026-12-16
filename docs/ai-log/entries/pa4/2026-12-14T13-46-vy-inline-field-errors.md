### 2026-12-14 13:46 — Vy — Show validation errors directly below the affected controls

- **Who / Tool:** Nguyễn Nhật Vy, OpenAI Codex, GPT-6.
- **Request:** See the brief entry for 13:43 on 14 December 2026, inline field errors.
- **Changed:** UI patch based on 7de23406. Updated layout.css, tokens.css, AuthScene, BookingReview and its styles, PhotoGrid, PhotoStack, gallery.css, PhotoEditingWorkspace, BookingListPage, BookingPanel, RescheduleDialog and SettingsPage. Kept general and filtered-photo summaries.
- **Rejected:** Attaching network errors to a guessed input would misidentify the problem.
- **Checks:** npm run check and client build passed. Inspected field rendering across the client. Chrome at 360, 768 and 1280 px verified error colour, position, description references and horizontal fit on registration, customer request, admin booking filters, staff status and Superadmin reminder window. Demo account sessions, form writes blocked. Other forms reviewed in source only.
- **Correction:** The initial browser probe selected the staff status chooser instead of the submit button. Restricted the probe to the submit button and verified all three widths. No application change for that test mistake.
