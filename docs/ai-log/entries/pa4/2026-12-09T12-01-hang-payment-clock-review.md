### 2026-12-09 12:01 — Hằng — Clarify payment expiry on reads and correct review attribution

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-09T11-58-hang-payment-clock-review.md`, on `hang/pa4-staff-gallery-api`, HEAD `9283532`. The brief was drafted by Codex after its review of the gallery diff, the two new tests, the audit and the 11:14 entry. It was committed under Hằng's identity with Hằng's approval.
- **Changed (not staged or committed):**
  - `docs/api/gallery.md`, *Live, expired and paid*:
    - **Two deadlines:** a seed or legacy attempt is checked against its business deadline on the business clock. A real gateway attempt is checked against its stored gateway deadline on the actual time.
    - **Expiry on reads:** each gallery read and staff lock check decides expiry itself, without waiting for a confirmation, a payment GET or a booking GET. A payment is live only while no payments.md expiry condition is reached, and it is expired at the deadline exactly.
    - **Late receipts:** only the confirmation endpoints record one. A gallery read or a staff lock check never does.
    - The 09/12 Changes line is extended.

    Fields, values, messages, `http` examples are unchanged, and no database column is named.
  - `checks/pa4-f9-payment-audit-20261209.md`: a new section, *Follow-up 11:58*, with:
    - the attribution correction (Codex reviewed and drafted the briefs; Hằng approved);
    - the contract change;
    - the confirmed source defect in `gallery-state.js` (`loadState()`, `paymentDto()`), with the order for the next turn;
    - this turn's checks.
  - `docs/ai-log/entries/pa4/2026-12-09T11-14-hang-f9-audit-review-and-contract.md`: an Update line correcting who reviewed and who found the two test mistakes. The entry itself is not rewritten.
  - This entry.
- **Not changed:**
  - source, tests (the two R6 files are kept as reviewed), helpers, seed, mock;
  - `payments.md`, `staff-jobs.md`;
  - the 10:58 entry, root `AI-LOG.md`/`brief.md`, `client/dist/`.
- **Checks (assistant):**
  - `npm run check` passed.
  - `git diff --check` clean, with the untracked files included.
  - `checks/contract-targets.test.mjs` 4/4, and the PA3 contract view builds, so the checksums match.
  - No database test was run in this turn (wording only).
  - Historical evidence from 11:13 is not rerun: 19/23 on the branch, with the 4 PO 37 cases red; 23/23 on merged tree `80960d6`.
- **What was wrong:** the 11:14 entry and the *Follow-up 11:04* section credited Hằng with the review and with catching the two test mistakes. Codex did that review. Codex's 11:58 review caught the error, and it was corrected with an Update and a Follow-up, not by rewriting.
- **Still open:**
  - The next source turn: first the `staff-jobs.md` clock text, then red regressions for the gallery read and the staff hold (gateway deadline past, business now not past), then the source fix.
  - The merge of Vy's PO 37 branch.
  - Vy's 409 opt-in in `usePaymentStart`.
  - The F9 source turn.
  - F9 and PA#4 are not done.
