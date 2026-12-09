### 2026-12-09 09:12 — Vy — Refresh the PO36 integration handoff

- **Who / Tool:** Nguyễn Nhật Vy / OpenAI Codex, GPT-6.2 Sol.
- **Request:** [Brief entry](../../../brief/entries/pa4/2026-12-09T09-10-vy-po36-integration-handoff.md).
- **Changed:** This entry's commit updates `docs/design/po36-conversation-core.md` with the integration points, the reviewed Hằng/Yến refs, missing contract mappings, and endpoint acceptance cases. The executable baseline is `8db1125`.
- **Rejected:** No new public DTO fields or costume name heuristics were inferred. The existing shared implementation, migration 009 and tests are unchanged.
- **Checks:** On Node 22.23.5 and PostgreSQL, the PO36 helper tests passed 22/22, including both lock orders and rollback. PA3 mock examples passed 162/162 with coverage 45/45. The helper, migration and test files in the test container matched this worktree by SHA-256. Formatting and lint passed before commit. The PA4 endpoint contracts and browser flow remain unverified because production PO36 wiring is pending.
