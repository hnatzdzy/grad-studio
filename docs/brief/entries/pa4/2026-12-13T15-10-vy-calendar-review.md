### 2026-12-13 15:10 — Vy — Booking calendar review

Tool: Dot coordinated the request. Codex performed the repository work.

Request: Address Hằng's review of PR #95 at af941c69. Export one VEVENT per saved booking milestone (1–10), with its own label, room and exact times. Form each UID from booking code and persisted position. The admin reschedule query updates times by that key. Vy approved replacing the old draft UIDs and their assertion. A previously imported draft event can be duplicated on reimport. Downloads are snapshots with no automatic sync.

Acceptance: Verify distinct and repeatable UIDs for one, three and ten milestones, including renamed makeup and changed times. Preserve ownership, status errors, headers, folding and privacy. Use Vietnamese Google instructions and announce the new tab in the existing export component. Keep contract, red regression and implementation commits separate. Verify isolated server/mock tests, strict contract, client build, responsive download and HTTP probes. Preserve raw JPEG and ICS failures separately. Merge main into this branch, update #95 with measured results and ask TrucHang676 to review the final head.
