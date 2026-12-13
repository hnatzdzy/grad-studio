### 2026-12-11 15:42 — Vy — Correct binary response handling in the PA4 CI harness

Tool: Codex, GPT-6.

Request (verbatim):

> là sao, ý là lỗi do mình k, nếu có thì mình sửa lại để CI được xanh, chớ nói gì z

Starting point and scope:

- Continue `vy/booking-reviews` at `311a1df`, PR #91. CI run 48743908533 passed gates and 692 server tests but failed one of 196 PA4 examples: the successful image response in gallery.md. All 21 review examples passed.
- Read AGENTS.md, plan §10, the current PO decisions, CI, the team's runners and the original course checker/README. The README documents a bodyless example for non-JSON answers. The original strict checker instead treats every nonempty response body as a value failure, including image bytes.
- Preserve `docs/requires/` byte-for-byte, every contract example, seed, API and existing strict JSON assertion. Do not omit an example, reinterpret a recorded failure as success, or disable strict mode. PA3 continues using the original checker.
- Add a transparent PA4 compatibility adapter under `checks/`, using an ephemeral copy of the pinned course checker. Scope the correction to an explicitly declared non-JSON response without a textual example body. Check status, declared media type, and JPEG/PNG signatures; preserve failures for wrong status/type/bytes, empty images, malformed or mismatching JSON, and checker crashes/missing reports. Refuse unsupported checker versions rather than silently applying a broad patch.
- Commit this brief before changes. Commit a failing regression before implementation, retain the original false failure as evidence, run focused tooling tests, full fresh-seed PA4 contracts and check. Record honest results, commit/push into #91 and verify the actual GitHub CI result before reporting green. No new dependency or PR and no self-merge.
- This is a team-owned CI compatibility correction, not an official replacement issued by the course or a claim about the external grader. Document the distinction and the unchanged upstream limitation.
