### 2026-12-08 15:06 — Vy — Document the VNPay return limitation and reply to Hằng

Tool: OpenAI Codex, GPT-6 family; exact deployment identifier not exposed.

> ủa comment trên pr đi cho Hằng thấy và merge, và xem lại mình cần sửa gì nhen
> comment bth, đừng icon gì nha

Read the actual PR #76 review, comments and head CI, inspect the named functions and earlier shared-helper findings, and report which follow-ups remain. Before replying, add the promised factual BACKEND.md note that VNPay has no IPN and depends on the authenticated browser return; describe collection/expiry and late-receipt limitations accurately. Do not change runtime behavior, contract examples, tests, seed or dependencies in this documentation follow-up. Keep booking contract 8/9 explicitly unresolved under Vy's earlier decision and keep human QR testing unverified. Check and commit this brief first; write documentation, check, then record true results in an AI-LOG entry and push. Post one ordinary Vietnamese PR comment tagging TrucHang676, with no icons, confirming acceptance of the open booking example and asking Hằng to approve/merge with a merge commit after the latest head CI is green. Do not approve or merge on Hằng's behalf, and do not enable auto-merge.
