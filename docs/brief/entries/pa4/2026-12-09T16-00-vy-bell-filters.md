### 2026-12-09 16:00 — Vy — Admin bell filters and mark all read

Add All and Unread filters and an explicit checkmark action for the current Admin's unread notifications. Use existing idempotent per-notice receipts; changing filters or opening the bell does not write. Refresh authoritative state on success or partial failure and preserve keyboard access and the PA#3 mock.
