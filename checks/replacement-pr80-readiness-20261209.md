# Readiness of the replacement for PR #80 (9/12/2026)

- **Tree checked:** branch `hang/pa4-staff-gallery-api`, HEAD `c7c8608`. The tracked tree was clean, with only `client/dist/` untracked.
- **Run by:** Claude Code (Claude Opus 5.5) for Hằng, on Windows with Node 22, on 9/12/2026 between 15:20 and 15:30.
- **Database:** `127.0.0.1:55437/gradstudio_test`, in the container `gradstudio-hang-pg17-test`.
- Each run was started only after the previous one ended. No other database run was going on.

## Ancestry

Checked with `git merge-base --is-ancestor` and with `gh` (reading only):

| Commit | What it is | Ancestor of `c7c8608` |
| --- | --- | --- |
| `0fa6d01` | head of PR #80 (`vy/shared-helper-regressions`, Draft, Open) | yes |
| `6dcd8c4` | `origin/main` (GitHub `main` gives the same hash) | yes |
| `879c92f` | `vy/f7-po37-payment-guard`, merged in `eb6d10e` | yes |

A replacement PR from this branch therefore carries the whole history of PR #80, with nothing cherry-picked.

- The diff against `origin/main` is 145 files, 16203 insertions and 317 deletions.
- `docs/api/mock/pa3/` (15 files with `manifest.json`) has no diff between `0fa6d01` and HEAD.

## Gates on the integrated tree

| Check | Command | Result | Run by |
| --- | --- | --- | --- |
| Format and lint | `npm run check` | pass | Claude, this turn (after the two new files were written) |
| Root tests | `npm test` | 224/224 pass | Claude, this turn |
| PA3 mock contracts | `node checks/run-mock-contract.mjs --base http://localhost:3191` on one fresh `node mock/server.mjs` | **162/162** examples pass | Claude, this turn |
| Client build | `npx vite build --outDir <temp outside the repo> --emptyOutDir` in `client/` | pass | Claude, this turn |
| Runner tests | `node --test checks/*.test.mjs` | 6/7 on Windows | Claude, previous turn (the files have not changed since) |
| Server tests | `npm test` in `server/` | 397/397 | Claude, previous turn |
| Payments contract | `run-server-contract.mjs --only payments.md` | 8/8 | Claude, previous turn |

Notes on the table:

- **PA3 mock contracts:** the runner first compares each preserved PA3 file with its SHA-256 in `docs/api/mock/pa3/manifest.json`, and stops if one differs. It did not stop.
- **Client build:** Vite warned that one chunk is larger than 500 kB. `client/dist/` was not written: its time is still 11:44.
- **Runner tests on Windows:** the assertion at `checks/contract-execution.test.mjs:40` receives `signal: null` instead of `'SIGTERM'`. On Windows, `process.kill(process.pid, 'SIGTERM')` ends the process with an exit code and no signal.
  - On Ubuntu, the gates job of run `48214913949` (head `879c92f`, read from GitHub, not run by us) passed the step "Contract target runner tests".
  - `checks/contract-execution*.mjs` is the same in HEAD as in `879c92f`.
  - We did not run the current tree on Linux, so the Ubuntu result for this tree is **not verified**.
- **Server tests and payments contract:** these come from the previous turn, on tree `eb6d10e`. The commits after it changed only records. They were not run again in this turn.

## Full PA4 run

- **Command:** `node checks/run-server-contract.mjs --output <temp>/pa4-full.json`, run from the repository root.
- **Environment:** the same as the CI `backend` job:
  - a random `JWT_SECRET` and `VNP_HASH_SECRET`;
  - `VNP_TMN_CODE=CONTRACTCHECK` and `APP_NOW=2026-10-23T14:00`;
  - `DATABASE_URL` read from `server/.env`, and nothing else from that file;
  - `UPLOAD_DIR` not set, as in CI.
- **Result:** exit 1. **8/14 files pass, and 136/172 examples pass (36 FAIL).**
- The report and the log are kept outside the repository.

| File | Pass | Fail |
| --- | --- | --- |
| README.md | 2/2 | 0 |
| admin.md | 14/14 | 0 |
| auth.md | 11/11 | 0 |
| availability.md | 11/11 | 0 |
| bookings-admin.md | 0/11 | 11 |
| bookings-customer.md | 9/9 | 0 |
| catalogue.md | 4/4 | 0 |
| conversations-admin.md | 0/8 | 8 |
| conversations-customer.md | 16/18 | 2 |
| gallery.md | 17/18 | 1 |
| notifications-admin.md | 0/3 | 3 |
| payments.md | 8/8 | 0 |
| reminders.md | 3/3 | 0 |
| staff-jobs.md | 41/52 | 11 |

### Diagnostic run with `UPLOAD_DIR` set (not CI)

- **Command:** `--only gallery.md` and `--only staff-jobs.md`, one after the other, with the same environment plus `UPLOAD_DIR=<temp outside the repo>`.
- **staff-jobs.md:** 46/52. The 5 upload failures are gone. The 6 left all depend on the Admin endpoints.
- **gallery.md:** 17/18. `gallery.md:442` now answers **200** with the JPEG, but the course checker still reports it, because the example shows no body and it compares the binary body as text.

## Every PA4 failure

The kinds of cause:

- **API:** a defect of the server code.
- **Admin dependency:** an endpoint that exists on a teammate's branch but is not in this tree, or an example that depends on such a request.
- **CI environment:** the backend job does not set something the server needs.
- **Binary:** a limitation of the course checker.

| File:line | Request | Expected | Actual | Cause, from the code | Kind | Owner | What to do |
| --- | --- | --- | --- | --- | --- | --- | --- |
| bookings-admin.md:60, 83, 146, 171, 190, 206, 234, 277, 332, 346, 364 (11) | `POST`/`GET /api/admin/bookings`, `GET /:code`, `PATCH /:code/schedule`, `POST /:code/cancel`, `PUT /:code/final-link` | 200, 201, 4xx as written | 404 | `server/src/routes/` has no `bookings-admin` router. It exists on `yen/bookings-admin` (`715b96c`, PR #77, Draft). | Admin dependency | Yến | Integrate PR #77 |
| conversations-admin.md:51, 67, 103, 116, 133, 165, 223, 238 (8) | `GET /api/admin/conversations`, `GET /:id`, `POST /:id/messages`, `POST /:id/proposals` | as written | 404 | There is no `conversations-admin` router. It exists on `yen/f4-conversations-admin` (`97b54a5`, PR #78, Draft), including `/proposals`. | Admin dependency | Yến | Integrate PR #78 |
| conversations-customer.md:539 | `POST /api/admin/conversations/conv-linh-pending/proposals` | 201 | 404 | Same as above | Admin dependency | Yến | PR #78 |
| conversations-customer.md:556 | `POST /api/conversations/conv-linh-pending/proposal-answers` | 409, "Đề xuất này đã được thay bằng đề xuất mới." | 409, "Bạn đã trả lời đề xuất này." | The precondition fails: the new proposal from line 539 was never made, so the customer API checks the old proposal. | Admin dependency | Yến (precondition) | Check again after PR #78. It is not a customer API defect unless it still fails then. |
| notifications-admin.md:78, 98, 112 (3) | `GET /api/admin/notifications` | 200 | 404 | Not in `routes/admin.js`. `vy/admin-notifications` (`0fc8991`, 4 commits ahead, no PR) adds it. | Admin dependency | Vy | Vy publishes and merges that branch. A read-only merge-tree shows a conflict in `checks/run-mock-contract.mjs`. |
| gallery.md:442 | `GET /api/previews/ph-GS-1020-001` | 200 image | 500 `INTERNAL` | `services/gallery.js:206`: "UPLOAD_DIR is not set" | CI environment, then binary | CI: Vy. Checker: course. Endpoint: Hằng. | Set `UPLOAD_DIR` in the backend job. The binary comparison cannot be fixed on our side, so it stays as a known limitation. |
| staff-jobs.md:536, 551, 566, 817 (4) | `POST /api/staff/jobs/job-GS-1020-shoot/photos` | 201, then the upload rules | 500 `INTERNAL` | `services/staff-jobs.js:277`: "UPLOAD_DIR is not set". They pass with `UPLOAD_DIR` set. | CI environment | Vy (workflow) | Add `UPLOAD_DIR` (a temp folder) to the backend job env |
| staff-jobs.md:671 | `GET /api/staff/jobs/job-GS-1020-shoot` | 15 previews | 12 | It follows from the 3 failed uploads. It passes with `UPLOAD_DIR` set. | CI environment | Vy (workflow) | As above |
| staff-jobs.md:1150, 1164, 1198, 1213 (4) | Admin `GET /bookings/GS-1022`, `PUT final-link`, `PATCH schedule`, `POST cancel` | 200 | 404 | No `bookings-admin` router | Admin dependency | Yến | PR #77 |
| staff-jobs.md:1181 | `PATCH /api/staff/jobs/job-GS-1022-edit` | 409 "link ảnh cuối … đã khóa" | 200 | The precondition fails: the final link from line 1164 was never set | Admin dependency | Yến (precondition) | Check again after PR #77 |
| staff-jobs.md:1227 | `PATCH /api/staff/jobs/job-GS-1023-shoot` | 409 `INVALID_STATUS` | 404 `NOT_FOUND` | The precondition fails: the schedule change at line 1198 is what creates the GS-1023 jobs, so the job does not exist | Admin dependency | Yến (precondition) | Check again after PR #77 |

Totals:

| Kind | Examples | Owner |
| --- | --- | --- |
| Admin dependency | **30**: 24 Yến endpoints, 3 Yến preconditions, 3 Vy notifications | Yến 27, Vy 3 |
| `UPLOAD_DIR` missing in CI | **6**: 5 in staff-jobs, gallery:442 | Vy (workflow) |
| Binary checker | **1**: gallery:442, which remains after `UPLOAD_DIR` is set | course checker |
| API defect | **0** found in this run | |

The full run has **36 distinct failing examples: 30 Admin dependencies + 6 missing-upload-directory failures**. The binary-checker failure is a second blocker for the same `gallery.md:442` example, exposed by the diagnostic run after configuring uploads; it is not a 37th failing example. These diagnoses do not prove that integrating the missing endpoints will introduce no further failures.

No example was skipped, no coverage was lowered, and the course checker and the workflow were not changed.

## Earlier GitHub results (read only, not run by us)

- **PR #80 (`0fa6d01`):** the gates job passed and the backend job failed.
- **Run `48214913949` (`879c92f`, before the merge with this branch):**
  - gates passed;
  - backend failed: server tests 223/227, with the 4 `S4 customer conversation ownership` tests failing, and PA4 at 6/14 files.
  - In this integrated tree, the server suite was 397/397 in the previous turn.
- **PR #77, run `48096302359`:** the gates job failed on the old PA3 mock contract, 124/162 with 38 FAIL.
  - On this tree, the PA3 run passes 162/162. That does not show that PR #77 will pass after a merge. Its own changes must be checked again on top of this branch.

## Known limitations

- **Gallery and payment expiry differ** (found by reading the code in the previous turn; Codex has a logic probe, and there is no DB or HTTP regression test):
  - `gallery.remainingPayments` compares a gateway deadline with PostgreSQL `CURRENT_TIMESTAMP` and has no legacy VNPay URL fallback.
  - `paymentExpired` uses Node `new Date()` and does have the fallback.
  - This is not fixed, and it is not covered by an acceptance test.
- F9 UI (dialog and resume after the PO37 409), the PO36 endpoint, `BACKEND.md` and browser acceptance are not done. `usePaymentStart` still navigates on a PO37 409.
- Upload previews in the CI backend job need `UPLOAD_DIR` (see above).

## What blocks a green backend job, and the smallest next steps

1. **Vy (CI):** add `UPLOAD_DIR` (for example `${{ runner.temp }}/uploads`) to the env of the `backend` job. This clears 6 examples. Proposal only: the workflow was not changed in this turn.
2. **Yến:** PR #77 `yen/bookings-admin` at `715b96c` and PR #78 `yen/f4-conversations-admin` at `97b54a5`.
   - They supply the missing endpoints and preconditions for 27 examples. Rerun after integration to establish how many then pass.
   - A read-only `git merge-tree` against HEAD gives one conflict for each, in `server/src/routes/index.js` (both add a router there). The same conflict appears between the two branches.
   - Hằng can ask Yến to merge this branch into hers, or agree who resolves `routes/index.js`. Nothing was merged in this turn.
3. **Vy:** publish `vy/admin-notifications` at `0fc8991` (3 examples). It has a conflict in `checks/run-mock-contract.mjs` with this branch.
4. **gallery.md:442** stays FAIL because of the binary checker even after steps 1–3. It must be written down as a known limitation, not hidden.

So the replacement PR can be opened now as **Draft**, with the backend job expected to show these failures. Steps 1–3 alone do not make the job green: the binary-checker failure in step 4 still needs an agreed, coverage-preserving verification approach within the course rules. Do not change the course checker, suppress failures or claim a green job while it still fails. Ready requires the remaining blockers resolved and green CI on Ubuntu; merge additionally requires another member's approval. Keep PR #80 and its source branch until the replacement is merged and its included history is verified.
