### 2026-12-10 10:38 — Hằng — Audit expiry consistency and add focused regressions before any source change

Trong lúc chờ bản sửa legacy extras của Yến và quyết định binary checker, tôi muốn bạn kiểm phần expiry còn mở của gallery/staff so với payments. Làm regression trước, không triển khai fix hoặc sửa shared helper của Vy trong lượt này.

## Baseline and completed work

- Branch `hang/pa4-staff-gallery-api`, HEAD trước brief `a8f6a806da03dff62ba7b2909d19d77fe9c2ae0c`; tracked tree/index sạch, không MERGE_HEAD, chỉ `client/dist/` untracked. Giữ nguyên dist.
- #86 đã tích hợp và publish lên Draft #84. Không giao lại phần đó. CI thật trên head này: pull_request `48463760866`, push `48463755790`, cả hai gates SUCCESS, server641/641; backend FAILURE do PA4 13/14 file, chỉ gallery.md:442. Không gọi đó là backend pass.
- Description #84 đã được cập nhật theo head mới, có S5 evidence và CI641. Ngoại lệ binary vẫn chỉ là đề xuất đang trao đổi, không phải quyền bỏ gate hoặc merge. Không sửa checker/API/example trong lượt này.
- #77 lần đọc cuối vẫn `89a992c`, legacy extras đang chờ Yến. Không sửa source booking/Admin của Yến hoặc tự lấy nhánh mới.

## Known discrepancy to investigate

- `server/src/repositories/gallery.js:remainingPayments` computes expiry using business `expires_at <= appNow` and persisted `gateway_expires_at <= CURRENT_TIMESTAMP`. The query does not recover a deadline from a legacy checkout URL.
- `server/src/gateway-deadline.js` exports `gatewayDeadline` and `paymentExpired`, owned by Vy. They use a supplied/captured actual Node time and can recover VNPay deadlines from a trusted persisted redirect URL when the column is null. Payment reads may persist expiry; gallery/staff reads are intended to classify it without recording a receipt.
- `BACKEND.md`, *Clocks of the gallery and staff jobs* and *Not done*, already records the gap. Read those sections, payments/gallery/staff contracts, migration010 and existing source before selecting assertions. Do not treat the different expressions alone as proof of a user-visible defect.
- Keep fixes/tests from `c33193c`, `ad704ee`, `f2d791b` and the R6/PO37 audit `0ae7c45`. Existing `gallery-staff-payment-expiry.test.js` covers real HTTP expiry in the past and business-clock equality. `gallery-gateway-expiry-boundary.test.js` covers equality around PostgreSQL transaction time at repository/state level. Do not redo those completed tests as new coverage.

## Work authorised in this turn

1. Verify branch/HEAD/index and no concurrent assistant writes. Read current source, ownership, contracts, `gallery-state.js`, the gallery/staff services, payment repository/services, `gateway-deadline.js`, relevant R6/R7/R8 tests and fixtures. Map which read or lock observes which clock and whether it writes. Changes to production source, shared helpers, schema, seed source and contracts are outside this turn.
2. Audit the two gaps separately:
   - a persisted gateway deadline around an explicitly controlled real clock, including the difference between PostgreSQL transaction-start time and a later Node observation;
   - an otherwise valid pending legacy VNPay attempt with `gateway_expires_at` null but a trusted persisted checkout URL carrying a deadline, before migration010 recovery, alongside a backfilled control.
3. Add narrowly scoped tests in new Hằng-owned files under `server/test/` and, only if needed, a new dedicated fixture under `server/test/fixtures/`. Use existing helpers as callers, without editing their source. Tests should assert the intended invariant and expose a real discrepancy when present, not merely assert that the current defect exists. Keep each failure isolated and explain the production call path it represents.
4. Compare the same persisted payment snapshot and business clock. Read gallery/staff state before any payment endpoint that expires the row, or use independent fresh fixtures; a mutating payment read must not erase the discrepancy before observation. Distinguish fixture construction from a real API-created gateway order. Never describe a manually constructed legacy row as a real gateway transaction.
5. Prefer deterministic, local controls: explicit helper parameters and test-local clock facilities, transaction time or observable DB synchronisation. Do not change the OS/DB server clock, add a production test seam, globally patch Date across tests, wait for a real 15-minute expiry, or use timing sleeps as proof. If an exact HTTP-boundary test cannot be written without a production seam, retain the lower-level evidence with its limitation and request an owner decision instead of fabricating coverage.
6. Include useful controls: seed payment without a gateway link still follows the business clock, backfilled attempt uses the stored deadline, terminal paid/failed outcomes remain terminal, and malformed/untrusted legacy URLs do not become trusted gateway data. Reuse existing controls when they already establish these facts; add only what is needed to make the new regression meaningful.
7. Where an HTTP proof is feasible with the existing APIs, show the externally visible impact on gallery remainingPayments/resume or staff hold, without modifying production code or contacting a gateway. A helper/repository comparison alone is not a full HTTP regression; label it accurately. Do not expand the task into Yến's Admin expiry source.

## Ownership and verification

- Do not edit `gateway-deadline.js`, payments services/repositories, shared clock/app/test helpers or other Vy-owned source. Do not duplicate their logic under a new helper to avoid ownership. Any fix that calls an existing shared helper still belongs to a later source turn after review and coordination of the clock policy.
- Run the new tests first, then only relevant existing gallery/staff expiry and payment-clock tests needed to assess controls. Run sequentially on `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`; stop Express and check sessions before reset. No parallel DB reset/test, no gateway/SMTP, no secret output, no new dependency. Keep uploads/builds outside the repo.
- An intended red regression is a reported failure, not a pass. Do not weaken assertions or change contracts/seed/source to turn it green. If the hypothesis is not reproduced, report what was actually tested and do not invent a defect.
- Do not rerun full server/PA4/PA3/browser suites solely for a test-only diagnostic turn. Run `npm run check` and explicit whitespace checks on new files. No agents, commits, staging, merges, pushes, PR edits/comments or messages to others.

## Records and handover

- Write a focused report in `checks/` with the clock matrix, exact test commands/results, hashes/tree, red assertions, controls, fixture provenance and limitations. Keep earlier reports as history; do not claim prior CI or someone else's result as your own run.
- Self-write an actual AI-LOG entry under `docs/ai-log/entries/pa4/` using the current Asia/Saigon clock. Request points only to this brief and its committed hash; do not identify who drafted the brief. No edits to root logs/brief, no logs:build, no invented results.
- Draft a polite message for me to send Vy, with thanks, concrete reproduction and the smallest ownership question (clock source/capture point, existing helper reuse and legacy semantics). Do not send it. If no discrepancy is established, draft a clarification instead of announcing a confirmed bug.
- Stop before stage/commit/source fix. Return the actual diff, findings, test outcomes, report/log paths, proposed test/record commit groups with English messages and a later fix plan for review. Preserve `client/dist/` and unrelated work.
