### 2026-12-09 10:58 — Hằng — Audit F9 remaining payment and prepare R6 tests

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-09T10-42-hang-f9-payment-handoff.md`, on `hang/pa4-staff-gallery-api`, HEAD `11823d6` (the contract commit is `608c92a`). Audit F9 and prepare the R6 tests. Do not change source or Vy's payment logic. No commit or push.
- **Changed (not committed):**
  - `server/test/R6-remaining-payment.test.js` (new). Five HTTP cases on GS-1020 against the contracts of this branch:
    - live attempt read back by GET;
    - PO 35 signed VNPay success at the deadline: late receipt, no Nhận ảnh even with the final link;
    - verified failure, then a new attempt;
    - expiry on read, then a new attempt;
    - paid, then no new attempt, and Nhận ảnh only after that.
  - `server/test/R6-PO37-remaining-checkout.test.js` (new). Five cases. The expected values come from Vy's contract commit `eb6aa4d` on `origin/vy/f7-po37-payment-guard`, which is not merged into this branch:
    - a second live attempt is 409 on the same or the other provider, and no order, booking, conversation, selection or job changes;
    - a double click creates one row;
    - an attempt is released at its deadline.

    Only the ZaloPay sandbox host is stubbed, inside the test.
  - `checks/pa4-f9-payment-audit-20261209.md` (new): sources, a state table, 5 gaps, the test matrix, a browser checklist and the next steps.
  - This entry.
- **Not changed:** client and server source, `docs/api/`, mock, seed, `test/helpers/`, `test/fixtures/`, existing tests, CI, dependencies, root `AI-LOG.md` and `brief.md`, `client/dist/`.
- **Checks (run by the assistant, sequentially, DB `127.0.0.1:55437/gradstudio_test`, reports in the scratchpad outside the repo, no sandbox call):**
  - HEAD, `R6-steps`, `R6-remaining-payment` and `R6-PO37-remaining-checkout`: 23 tests, 19 pass, **4 fail**. All four are PO 37 cases that get `201` instead of `409`: three provider/same-provider cases and the double click. The reason is that the guard is not on this branch. They are kept red, not skipped. Run twice, before and after Prettier, with the same result.
  - Merged tree `80960d6` (`git merge-tree` of HEAD and `origin/vy/f7-po37-payment-guard`, no conflicts), extracted outside the repo. The same three files plus Vy's `R8-PO37-live-checkout`: **26/26 pass**.
  - A first try on Vy's branch alone failed in the seed hook (`ENOENT mock/data/previews`, only `server/` was extracted). It was not a test result, and the merged tree was used instead.
  - `npm run check` passed, `git diff --check` clean.
  - Code review of the F9 client. Not run: the browser smoke and the checklist, the full server suite, ZaloPay late receipt at GS-1020.
- **Findings for review (not fixed):**
  - F9 renders no `PaymentProviderDialog`. On Express the pay button only reaches `choosing`, so nothing appears.
  - F9 has no resume link for a live attempt.
  - Vy's hook navigates on the PO 37 409 instead of showing `error.message`. This needs a decision by Hằng and Vy.
  - `gallery.md` lines 76 and 94 contradict PO 37: `canPayRemaining` stays `true` while a POST would be 409. This is Hằng's contract, to change in its own commit before the F9 source.
- **Still open:** the merge of Vy's PO 37 branch; PO 37–39 are not in the local `PO-DECISIONS.md`; `BACKEND.md`; PO 36; browser acceptance; the selection/payment race. F9 and PA#4 are not done.
