### 2026-12-09 11:14 — Hằng — Apply the F9 audit review and clarify the gallery payment contract

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-09T11-04-hang-f9-audit-review-and-contract.md` (committed by Hằng in `a4469fe`), on `hang/pa4-staff-gallery-api`.
- **Who reviewed:** Hằng reviewed the 10:58 audit and the two new tests and decided the F9 direction (from Vy's hand-off). Codex reran the three R6 files before this turn (19/23). The assistant (Claude Code) made the changes below. Nothing was staged, committed, merged or pushed.
- **Changed (not committed):**
  - `server/test/R6-remaining-payment.test.js` (new since 10:58): the late-receipt case no longer turns the clock back. The new attempt is created at the deadline and must be 201.
  - `server/test/R6-PO37-remaining-checkout.test.js` (new since 10:58): the PO 37 message is asserted exactly. The `HH:MM` comes from `payment.expiresAt` in Vietnam time, using a formatter in the test, not production code.
  - `docs/api/gallery.md`:
    - `canPayRemaining` is described as the step condition, not every check of `POST /api/payments`;
    - the sentence that a pending payment allows another attempt is replaced by PO 37, with source `eb6aa4d`, not merged;
    - F9 resume (`/thanh-toan-thu/{id}`, no new POST, no browser-clock expiry) and 409 display, with a resume link only for the PO 37 conflict;
    - the clock text follows the payments.md clocks instead of `APP_NOW` for every deadline;
    - one Changes line.

    Fields, values, messages, endpoints and `http` examples are unchanged.
  - `checks/pa4-f9-payment-audit-20261209.md`: a *Follow-up 11:04* section with:
    - the decisions;
    - the dependency on Vy's hook;
    - the corrected checklist item 1;
    - a new finding about the clock in `gallery-state.js`;
    - this turn's checks;
    - a draft request to Vy (not sent).

    The 10:58 sections are kept as history.
  - This entry.
- **Not changed:** client and server source, `usePaymentStart.js`, `PaymentProviderDialog.jsx`, helpers, fixtures, seed, mock, existing tests, `payments.md`, `staff-jobs.md`, root `AI-LOG.md`/`brief.md`, `client/dist/`, the 10:58 entry.
- **Checks (assistant, sequential, DB `127.0.0.1:55437/gradstudio_test`, reports outside the repo, no gateway call):**
  - Working copy, HEAD `a4469fe`, with server code identical to `11823d6`: `R6-steps`, `R6-remaining-payment` and `R6-PO37-remaining-checkout` give 23 tests, 19 pass, 4 fail. All four are PO 37 cases with `expected 409`, `actual 201`, because Vy's guard is not on this branch. They are not skipped.
  - Tree `80960d6` (the 10:58 merge-tree of `11823d6` and `879c92f`, extracted outside the repo with the updated tests): 23/23 pass. This includes the exact `HH:MM` and the at-deadline attempt.
  - `checks/contract-targets.test.mjs` 4/4. The PA3 contract view builds (checksums match). `npm run check` passed. `git diff --check` is clean, with the new files included.
  - Not run: the full server suite, the PA4 contract runner (no `http` example changed), the browser.
- **What was wrong:**
  - The first version of the late-receipt test moved the clock back to `START` before the new attempt. That hid whether a new attempt is accepted at the deadline. Hằng's review caught it.
  - The PO 37 message check accepted any `HH:MM`. Hằng's review caught it.
  - While editing `gallery.md`, the PO 34 sentences after the replaced sentence were joined to the new bullet list. The assistant found this in the diff and split them back into their own paragraph.
- **Still open:**
  - The merge of Vy's PO 37 branch.
  - Vy's opt-in for 409 handling in `usePaymentStart` (draft in the audit, not sent).
  - The F9 source turn: dialog data from the booking GET, the resume link, the 409 display.
  - `gallery-state.js` live check against the gateway clock, and the `staff-jobs.md` clock text.
  - The PO-DECISIONS sync, `BACKEND.md`, PO 36, browser acceptance, the selection/payment race. F9 and PA#4 are not done.
- **Update (2026-12-09):**
  - "Who reviewed" and "What was wrong" credit Hằng with the review and with catching the two test mistakes. That is not accurate. The review was done by Codex, which also drafted the 11:04 brief. The brief was committed under Hằng's identity with Hằng's approval.
  - The decisions are Hằng-approved, as written in the brief. There is no evidence that Hằng ran or checked the tests or the contract herself.
  - The two test mistakes were found in Codex's review. See the 12:01 entry and *Follow-up 11:58* in `checks/pa4-f9-payment-audit-20261209.md`.
