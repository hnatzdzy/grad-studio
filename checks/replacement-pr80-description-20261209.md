# Draft PR description: replacement for PR #80

**Title:** Integrate the customer and staff APIs with shared helper and contract runner fixes

**Base:** `main`

**Head:** `hang/pa4-staff-gallery-api`

**Proposed state:** Draft

**Reviewer:** @NhatVy177 (Vy)

---

Supersedes #80. This branch contains all of PR #80 (`vy/shared-helper-regressions` at `0fa6d01`, which is an ancestor of this branch, with nothing cherry-picked) and adds three things:

- the customer and staff API work of Hằng (F8 staff jobs and previews, F9 gallery);
- `main` at `6dcd8c4`, merged in `56f075b`, with the PO36 helpers and the availability corrections;
- the PO37 payment guard of Vy, merged in `eb6d10e` from `vy/f7-po37-payment-guard` at `879c92f`. It includes migration `010-backfill-gateway-deadlines.sql` and `npm run migrate`.

The shared-helper source was merged in `6d8e3d5`, main in `56f075b`, and PO37 in `eb6d10e`, preserving ancestry without rebase. Keep #80 and its source branch until this replacement is merged and all of #80's work is verified as included; only then link and close the superseded PR in coordination with Vy.

## Dependencies

| Needed for | Branch | Owner | State |
| --- | --- | --- | --- |
| `bookings-admin.md`, and part of `staff-jobs.md` | `yen/bookings-admin` `715b96c` (PR #77) | Yến | Draft. Conflicts with this branch in `server/src/routes/index.js`. |
| `conversations-admin.md`, and part of `conversations-customer.md` | `yen/f4-conversations-admin` `97b54a5` (PR #78) | Yến | Draft. Same conflict in `server/src/routes/index.js`. |
| `notifications-admin.md` | `vy/admin-notifications` `0fc8991` | Vy | No PR yet. Conflicts in `checks/run-mock-contract.mjs`. |
| Upload examples in CI | `UPLOAD_DIR` in the `backend` job of `.github/workflows/ci.yml` | Vy | Not set |

## Validation

Hằng ran these with Claude Code on Windows, against the test database `gradstudio_test`, on 9/12/2026. They are not CI results.

| Check | Result |
| --- | --- |
| `npm run check` | pass |
| root `npm test` | 224/224 |
| PA3 mock contracts on one fresh mock | 162/162, preserved checksums verified |
| client `vite build`, output outside the repo | pass |
| server `npm test` (on `eb6d10e`) | 397/397 |
| `node --test checks/*.test.mjs` | 6/7. On Windows, `process.kill(self, 'SIGTERM')` gives no signal (`contract-execution.test.mjs:40`). |
| Full PA4 (`run-server-contract.mjs`, CI env) | 8/14 files, 136/172 examples |

The runner-test failure is specific to Windows. The Ubuntu gates of `879c92f` passed that step. This tree has not yet run on Ubuntu.

The PA4 failures and their owners are listed in `checks/replacement-pr80-readiness-20261209.md`. The full run has 36 distinct failing examples; no server defect was confirmed among those observed failures:

- **30 examples** depend on Admin endpoints that are not integrated yet, including downstream precondition failures;
- **6** that come from `UPLOAD_DIR` not being set in CI;

After configuring uploads, the diagnostic run exposes a binary-checker limitation at `gallery.md:442`. This is one of the same six examples, not an additional failure. It still blocks a green backend job and needs an agreed verification approach that preserves coverage and follows the course rules. Do not suppress the failure. Missing endpoint integration must be checked again; passing all dependent examples is not yet established.

## Known limitations

- CI has not yet run on this branch. The backend job is expected to fail on the PA4 examples above until the dependencies are in.
- Expiry of a gateway payment is computed with two clocks: gallery and staff use PostgreSQL `CURRENT_TIMESTAMP`, and payments use Node time with a legacy VNPay fallback. There is no regression test for the difference yet.
- Not in this PR: the F9 UI dialog and resume after a PO37 409 (`usePaymentStart` still navigates), the PO36 endpoint, the `BACKEND.md` update, and browser acceptance.

Ready for review only once CI is green on Ubuntu and the dependencies above are in. Merge needs another member's approval.
