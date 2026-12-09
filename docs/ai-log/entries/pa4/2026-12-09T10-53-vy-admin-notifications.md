### 2026-12-09 10:53 — Vy — Admin notification feed

- **Who / Tool:** Nguyễn Nhật Vy / OpenAI Codex, GPT-6.
- **Request:** See the Admin notifications brief in `2e58540`.
- **Changed:** Vy approved separate 200 examples before implementation. `2e58540` preserves the stateful PA#3 example, documents the fresh PA#4 seed and selects the archived contract in the mock runner. `0a080f3` adds HTTP regression tests. `657320d` adds the role-guarded route and derives notifications from one PostgreSQL statement, including the current edit report. The existing client already requests this route.
- **Rejected:** A second notification store or generated report timestamps. The source tables already hold the data needed for every kind.
- **Checks:** All three new tests failed before implementation (404). All three passed afterwards, including authorization, seed events, deadline, repeated reads and reopening editing. Full server suite on Node 22 passed 207/207. Format and lint passed. The Admin notifications examples passed strict checking on the PA#3 mock and separately on freshly seeded Express, 3/3 each. The mock course checker passed 162/162 in normal checking. No manual UI run.
- **Open findings:** Full strict mock checking passed 160/162. The availability example expects 20:00 but the mock sequence returns 20:30. The gallery checker compares an omitted response body with actual JPEG bytes. Neither resource was edited. An initial temporary mock run had a port collision; repeated on a fresh dedicated port.
