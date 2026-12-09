### 2026-12-09 10:10 — Vy — Match the availability suggestion note to the contract

- **Who / Tool:** Nguyễn Nhật Vy / OpenAI Codex, GPT-6.2 Sol.
- **Request:** [Brief entry](../../../brief/entries/pa4/2026-12-09T10-05-vy-f5-availability-note.md).
- **Changed:** `6021808` adds the red R1 wording tests and brief. `e3bab08` builds the suggestion note from PostgreSQL resource names and job capabilities, the original clash and the proposed time ranges. Generic resources retain name/time descriptions.
- **Rejected:** No hard-coded booking, dependency, fixture seed change, contract edit, existing assertion change or client change.
- **Checks:** On Node 22.23.5 and PostgreSQL 17, baseline strict availability was 10/11 and the new tests were 1/3. After the change, the original course checker with `--strict-values --only availability.md` on a fresh seed passed 11/11. All 7 R1 cases and the full server suite passed (207/207 in 92.0 seconds, no skips). Format and lint passed. No browser work was needed for this server change.
