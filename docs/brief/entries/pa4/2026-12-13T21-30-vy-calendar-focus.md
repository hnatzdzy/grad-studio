### 2026-12-13 21:30 — Vy — Keep keyboard focus during calendar export

- **Tool:** OpenAI Codex, GPT-6.
- **Request:** Continue Draft PR #95 on vy/booking-calendar-export after Hằng's review of 6efa60f9. Preserve keyboard focus through download, success and failure. Announce progress, prevent duplicate downloads, allow retry and respect focus moved elsewhere. Keep the API, calendar content, existing assertions and checker unchanged.
- **Acceptance:** Commit a failing regression first. Check keyboard and repeated input, errors and recovery, 360/768/1280 widths and enlarged text. Run checks and build. Push and verify ICS and JPEG on the final SHA using a separate database. Prepare a file for Vy to import, post results and ask Hằng for a new review and separate ICS assessment under §7. Keep Draft and do not merge.
