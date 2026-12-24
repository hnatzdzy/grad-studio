### 2026-12-24 13:33 — Vy — Verify the PA5 release candidate

- **Who / Tool:** Nguyễn Nhật Vy · Codex, GPT-6.
- **Request:** See `docs/brief/entries/pa5/2026-12-24T13-25-vy-final-evidence.md` (6ec766ef).
- **Changed:** d43ca70e archives the original transcript. 29fb3882 updates HARNESS and SAR. 919ba4e9 records candidate A (b19b36e8) in `checks/history/` and `checks/gates-final.txt`. A separate generated commit includes both new entries.
- **Rejected:** Relabelling A as release B would misstate which checkout was tested.
- **Checks:** Codex ran HARNESS §3 on Linux with Node 22 and PostgreSQL 17. Strict failed only on the JPEG body (215/216), server 810/810. The root install reported two audit findings. See the evidence PR for HEAD checks. Independent review and release B remain pending.
