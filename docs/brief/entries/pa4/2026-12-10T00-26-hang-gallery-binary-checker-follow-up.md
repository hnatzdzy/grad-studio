### 2026-12-10 00:26 — Hằng — Resolve the gallery binary-checker decision

## Baseline and verified evidence

- Branch: `hang/pa4-staff-gallery-api`; HEAD before this brief: `1efd15f5926cfdcb08dd834ea05eba815cd4ce42`. Codex pushed this HEAD with Hằng's explicit permission. PR #84 remains Open/Draft. Tracked tree was clean; `client/dist/` remains untracked and must be preserved.
- GitHub CI, not a new local test run: pull-request run [48359586354](https://github.com/NhatVy177/grad-studio/actions/runs/48359586354) and push run [48359586555](https://github.com/NhatVy177/grad-studio/actions/runs/48359586555) both finished with gates SUCCESS and backend FAILURE for this HEAD.
- Both backend jobs passed server tests 619/619. Both PA4 runners passed 13/14 resource files, with exactly one failed example: `gallery.md:442`, `GET /api/previews/ph-GS-1020-001`, expected and actual status 200. Gallery passed 17/18; staff-jobs passed 52/52. The pull-request gates log also records runner tests 7/7, PA3 examples 162/162, mock tests 224/224 and a successful client build. The `pa4-contract-results` artifact is available on that run.
- Codex read the current source, contract, checker README and CI logs. No DB reset, gateway request or local server suite was run for this review. Prior Claude/Codex local results remain historical results.

## Finding from the actual code

1. `docs/api/gallery.md` describes an authenticated private binary response. The successful preview example contains status 200, `Content-Type: image/jpeg` and `Cache-Control: private, no-store`, with no example body. Its prose assigns byte and header assertions to the HTTP test.
2. `docs/requires/contract-check-README.md`, under the answer-block instructions, explicitly allows no body for a non-JSON answer such as PDF or CSV and says only status is compared.
3. `docs/requires/contract-check.mjs:563` nevertheless adds a note when an example has no body but the response text is nonempty. Immediately afterward, strict mode promotes every note except a stand-in note to a failure. `send()` reads responses as text; this path does not exempt image responses. Expected response headers are parsed but are not compared in this execution path.
4. Adding `…` as an example body does not provide binary support: the nonempty-body path attempts to JSON-parse the actual response. An empty API response, removing the example, changing its target to PA3 or disabling strict values would weaken the verification.
5. `checks/run-server-contract.mjs` invokes the unchanged course checker with `--strict-values` on a fresh seed/server per resource. `checks/contract-execution.mjs` retains both child-process and JSON failures and continues the resource loop. Those safeguards correctly preserve the current failure; they are not an upload regression.
6. Existing `server/test/S5-upload.test.js` checks uploaded JPEG/PNG bytes, content types and security headers. Its seeded-preview test checks byte equality for Linh/Tuấn and refusals for other callers. This is useful independent evidence, not a pass for the failed course-checker example. The earlier diagnosis in `checks/pa4-contract-diagnosis-20261209.md` already documents the binary limitation; do not repeat its completed diagnosis as new implementation work.

## Decision required before implementation

Coordinate with Vy on the checker/runner ownership and the course requirement. Preferred next action: share the README-versus-code discrepancy and the real CI links, then ask whether the team should obtain clarification or a corrected checker from the course owner. Keep `docs/requires/` unchanged locally.

If Vy proposes a team-owned binary verification adapter, agree its scope and course acceptability before writing code. Any later implementation brief must require:

- The raw course-checker result remains available and attributed; no failed example is relabelled as a course-checker pass.
- The preview example remains executed and included in endpoint coverage. Strict JSON comparisons, all other failures, fresh seed/server boundaries and failure artifacts remain intact.
- A separate binary HTTP verification must fail on wrong status/type, empty or altered bytes, incorrect private/security headers or unauthorised access. It must be linked to the exact example and executed on the relevant CI tree, not inferred from an old local run.
- No broad exception for image responses, filtering by a loose error substring, removed examples, changed API bytes, disabled strict mode or edits to the frozen PA3 snapshots.
- A supplemental test alone does not erase the existing checker exit code. Any proposed change to aggregate CI policy needs an explicit decision and honest reporting.

No runner, CI, helper, API, contract or checker modification is authorised by this brief. This file records the evidence and the pending coordination decision; it is not an implementation handoff yet. Do not send Claude a task to redo completed work.

## Follow-up boundaries

- Legacy extras remains Yến's source and requires review of her actual new diff. PR #86 has not been integrated. Neither belongs in this binary-checker change.
- The expiry-clock follow-up remains separate and requires coordination with Vy before shared-helper changes.
- No merge, Draft-state change or further push is authorised by this brief. A later push requires its own approval.
- A future Claude turn must write its own actual AI-LOG entry. Request points only to the relevant brief and its committed hash; checks distinguish Claude, Codex, GitHub and human work. Do not fabricate a Claude entry for this Codex review.

Proposed documentation commit: `Document the gallery binary checker discrepancy and CI evidence`.
