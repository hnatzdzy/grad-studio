### 2026-12-06 01:55 — Vy — Repair the payment contract transition

- **Who / Tool:** Vy / Codex (GPT-6).
- **Request:** [Repair brief](../../../brief/entries/pa4/2026-12-06T01-37-vy-repair-payment-contract-transition.md), committed first in `dd4971c`. Vy approved the shared-file proposal before application.
- **Changed:** `f21be4e` separates the PA#3 payment examples; `5b3e7a6` adds the runner, changes the CI command and explains the targets in HARNESS. [Evidence](../../../../checks/payment-contract-transition/README.md) is committed with this entry. Teammate files, existing tests, seed, course checker and signed Express contract are unchanged.
- **Rejected:** A separate shared-README snapshot was discarded to avoid drift; the runner changes only its payment endpoint-table row in a temporary copy. Unsigned outcomes remain mock-only.
- **Checks:** Mock contract 158/158 (default checker, 3 notes); Express strict payments 5/5, reminders 3/3, bookings 8/9 (retained mode=error: expected 500, actual 200). Mock tests 224/224; server 166/166; build and check pass. Existing actual sandbox receipts: replay 409, tampering/missing signature 400, unsigned result route 404, jobs/reminders unchanged at 3/1. No new bank payment or human check is claimed. Runner propagates checker failure and rejects resource filtering. GitHub CI is not yet checked at entry time. No PR or merge.
- **Mistake caught:** Lint found an unimported URL and a throw directly in finally in the initial runner; both corrected. Prior integration/validation limitations remain in the evidence.
