### 2026-12-09 09:17 — Vy — Guard live checkout attempts and clarify retained deposits

Tool: OpenAI Codex, GPT-6.2 Sol.

Request: Implement PO37 and verify PO38 in a separate F7 branch including the payment clock and migration fixes from PR80. Reject duplicate active attempts across providers, refresh a conflicting checkout from the API, and show the verified retained deposit and studio follow-up. Write the payment contract and failing tests before implementation, then record actual checks, commit and push without creating a PR.

Use the booking row lock to serialize creation with settlement. Preserve provider deadlines, baseline seed and late-receipt reconciliation. Existing tests that deliberately expect two live checkouts will be reported if they conflict with the new rule; do not weaken those tests. Use only F7 code and its shared payment hook.
