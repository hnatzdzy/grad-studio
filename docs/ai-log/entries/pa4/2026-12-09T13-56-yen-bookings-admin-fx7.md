### 2026-12-09 13:56 — Yến — Bookings admin review round seven fixes

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.1-sol).
- **Request:** The brief of this turn, commit `ce53023`.
- **Changed:** `605e81b` archives the original review pair, byte-for-byte SHA-256 verified. `5145209` serializes the existing SQL queries in the booking repository. `909a618` displays VNPay and ZaloPay in A3, retaining unknown provider codes. Dated updates were appended to the FX6 and A5 entries.
- **Rejected:** None of the requested corrections. A-3 keeps the fixed chip wording because the A5 prompt requires “Nhận sau hạn” and the contract fixes label to “nhận sau hạn”. A-4 is reproduced and deferred to Yến's separate decision, as the review requests. A-5 needs only the historical log updates.
- **Went wrong → caught by → corrected:**
  - A-1, caught by Claude Code review, vòng 7, ý A-1. The snapshot connection received concurrent queries. Before correction, the PO39 file passed 8/8 while --trace-deprecation traced the warning to bookingRows:223. Sequential awaits now retain the same SQL and result shape. This corrects API usage without changing endpoint behavior, so the review requests verification with the existing tests.
  - A-2, caught by Claude Code review, vòng 7, ý A-2. The UI showed the technical code vnpay. Edge reproduced it before correction. The A3 formatter now supplies the display names.
  - A-4, caught by Claude Code review, vòng 7, ý A-4. The prior A5 report measured the receipt only when enlarging text. The existing Information card's value cells collapse to zero width at 1280 with root font size 32 px. This limitation is now recorded in the A5 entry; the review explicitly defers that UI work.
- **Checks:** Codex performed these locally.

| Item | Decision and evidence | Result |
| --- | --- | --- |
| SHA and worktree | Review b68374a equals initial HEAD; initial status clean | Passed |
| A-1 before correction | PO39 --trace-deprecation on gradstudio_yen_bk_test | 8/8 passed with the reported pg warning |
| A-1 full suite after correction | npm test in server on gradstudio_yen_bk_test | 303/303 passed, 169.8 s, zero cancelled/skipped/todo and zero DeprecationWarning occurrences |
| A-1 snapshot | bookings-admin-concurrency.test.js, 20 sequential processes on the test DB | All 20 passed, 34.8 s total |
| A-1 contract | Fresh demo seed before each run, server 3101, --only bookings-admin.md, plain then --strict-values | 12/12 each; no warning |
| A-2 formatter | Direct assertions for vnpay, zalopay and other | 3/3 passed |
| A-2 UI | Real F7 on demo DB, Linh login, create deposit 201, signed VNPay success after injected expiry 409; Thảo login via Vite proxy | GS-1024 direct route/reload shows Cổng: VNPay at 360/768/1280, 100%/200% root text size. No receipt overflow. |
| A-2 mock and PO38 | PA#3 GS-1023 direct/reload; real GS-1023 | Both load without receipt block; real paid deposit retains the unheld-booking warning |
| A-3 | Contract bookings-admin.md lines 38, 49 and A5 prompt; browser chip text | Fixed chip matches requested text; retained |
| A-4 | Edge at 1280, root text 200% | Reproduced zero-width Information values; receipt fits; deferred |
| A-5 | Read old brief and AI-LOG, compared cited SHAs and this run | Appended dated corrections to FX6 and A5 logs |
| Root tests | npm test | 224/224 passed, 56.6 s |
| Build | npm --prefix client run build -- --outDir ../node_modules/.cache/fx7-dist | Passed in 0.891 s; chunk-size warning |
| Gates | npm run check before every commit | Passed for brief, review archive, A-1 and A-2; final entry gate follows |
| Scope | git diff b68374a -- server/test docs/api server/db/seed server/test/helpers | Empty |
| Cleanup | Listener check for 3001, 3101, 5173, 9337 | All free; Docker left running |

- **Not checked yet:** Remote CI and review of these corrections. The PA#3 runner dependency and PO36 remain pending as described by the review. This turn does not repeat the prior review's historical detached-commit red runs, seed-dump comparison, W3C or offline preview checks. The user requested local corrections and no push.
