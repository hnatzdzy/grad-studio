### 2026-12-09 10:05 — Vy — Match the availability suggestion note to the contract

Tool: OpenAI Codex, GPT-6.2 Sol.

Request: Correct the existing strict availability example (10/11) by making the server describe the actual suggested activities, resources and times in Vietnamese. Write and commit failing tests before implementation. Preserve the existing contract, seed and assertions. Run format/lint, R1 and the strict availability contract, record results, then commit and push without opening or merging a PR.

Use resource roles and names from PostgreSQL and preserve the scheduling algorithm and clash details. The existing PR80 runner may be used as local test tooling without bringing PR80 into this branch.
