# Request form: the catalogue reloaded on the open form, 10/12/2026

Follow-up of [customer-request-prefill-20261210.md](customer-request-prefill-20261210.md) (O1), for the finding of its *Codex review — 10 December 2026, 20:04*. Brief: `docs/brief/entries/pa4/2026-12-10T20-04-hang-request-prefill-catalogue-refresh.md` (commit `a95ae46`).

Who did what:
- **Codex's probe.** Codex ran a source-only probe on the reviewed O1 source (extracted functions in Node's `vm`, synthetic names). That probe is Codex's, and it is described in the O1 report.
- **Everything below** was run by the assistant (Claude Code, Claude Opus 5.5) on Hằng's machine. No person checked the screens, and no screen reader or DevTools pane was used.

## Result

| Scenario | Build | Checks | Nu |
| --- | --- | --- | --- |
| `prefill-refresh` | O1, before this fix (`index.html` `9aca9e58…`) | **30/32**, the 2 failures are the finding | 3 documents, 0 errors, 10 warnings |
| `prefill-refresh` | after this fix (`08e8cb7d…`) | **41/41** | 5 documents, 0 errors, 10 warnings |
| `prefill` (regression) | after | **86/86** | 6, 0 errors, 0 warnings |
| `prefill-race` (regression) | after | **17/17** | none saved |
| `prefill-gone` (regression) | after | **34/34** | 4, 0 errors, 3 warnings |
| `change` (regression) | after | **94/94** | 11, 0 errors, 0 warnings |
| `costume` (regression) | after | **33/33** | 3, 0 errors, 0 warnings |
| `text-size` (regression) | after | **153/153** | 12, 0 errors, 0 warnings |

- Every Nu warning is the one already reported for O1: `aria-invalid` on the package radios, shown after a package error. `prefill-refresh` reaches that error four times by design (two refused requests, then reloads), so the count is 10.
- The regression check names and their order are identical to the O1 runs.
- Evidence: [`customer-request-prefill/results-after-refresh/`](customer-request-prefill/README.md). `results-before/`, `results/` and `regression/` of O1 are unchanged: no file there is newer than the O1 AI-LOG entry.

## Reproduction on the open form (O1 build)

The only control that reloads the catalogue without leaving the form is **Tải lại danh sách gói**. It appears after the server refuses a request because its package is gone. The scenario uses that path; the page is never reloaded between the prefill and the checks. A marker set on `window` after the form opened is still there after each reload, and the thread is not read again.

1. Bảo (`conv-first-reply`, fresh seed) sends, through the form: `Gói Kỷ yếu lớp`, 12 people, 28/10 06:30, `Trang điểm`, `Thuê áo cử nhân`, `Thuê áo dài`.
2. The fixture [`catalogue-refresh.mjs`](customer-request-prefill/catalogue-refresh.mjs) `add-test-package` has already copied `pkg-ky-yeu` as `pkg-thu-nghiem`.
3. The form opens from that request with the whole catalogue, and no notice shows.
4. With keys, Bảo moves the day to 29/10, takes `Thuê áo cử nhân` out and writes a message.
5. **Round A.**
   - `drop-ky-yeu` removes his package. **Gửi yêu cầu** sends one POST; the server answers 400 `request.packageId` and appends nothing.
   - **Tải lại danh sách gói** (keys) sends one `GET /api/catalogue`. The extras did not change: the draft is the same, `Thuê áo cử nhân` is not brought back, and the gone package is named.
   - Bảo chooses `Gói thử nghiệm` (per person); the head count 12 is still there.
6. **Round B.**
   - `drop-test-package` removes that package and the extra `Trang điểm`, which is still chosen in the draft. The same 400 and the same reload follow.
   - On the O1 build no notice appears and the `Trang điểm` box simply goes away.
   - After **Chưa chọn gói**, **Gửi yêu cầu** sends `extras: ["Thuê áo dài"]` and the server answers 201. `Trang điểm` (not a costume) left the request without the customer being told. Saved in `before-fix/prefill-refresh/api/refresh-b-sent-without-notice.json`.

This confirms Codex's probe through the real UI.

## The fix

Only `client/src/pages/customer/BookingRequestPage.jsx`. Against `HEAD` it is now +250 −20; the reviewed O1 version was +183 −12. SHA-256 `9b767af3…` (O1 reviewed: `a0c4befe…`).

- **Two lists, recomputed on every render against the catalogue of now (no snapshot):**
  - *missing*: chosen extras the catalogue no longer has;
  - *left out*: extras taken out (when the form was filled, or by the customer) and still not in the catalogue.
- **A missing extra stays in the draft.**
  - A notice names it and says what it changes: *Yêu cầu gửi đi sẽ không có nó; nếu bạn đã thống nhất lịch với studio, studio có thể phải đề xuất lại*.
  - A button, **Bỏ … khỏi yêu cầu**, takes it out.
  - Until then, `check()` refuses to send with a message tied to that button, and focus goes to the button.
  - After the button, the extra is listed as left out, and focus moves to that note.
- **The body is sent as the form shows it.** `build()` no longer filters the extras against the catalogue: `check()` guarantees there is nothing to filter. A name the server would refuse is never sent, and nothing is dropped without the customer's own action.
- **Nothing typed is replaced.** Nothing chosen is brought back. A gone package is named by the existing notice, and the head count stays in the draft.
- **The O1 notice for extras gone at the start** now reads from the same *left out* list: *Không còn trong danh mục nên không có trong yêu cầu này: …*.
- **Unchanged:** the O1 rules (latest request, `packageId: null`, Vietnam time, source precedence, entry, session and late-answer protection), the server and PO 36.

## Checks after the fix (`prefill-refresh`, 41/41)

- The prefill and the draft are as above.
- **Round A** (extras unchanged): the draft stays, the extra Bảo took out is not brought back, there is no extras notice, the gone package is named, and the head count stays when he picks a per-person package.
- **Round B** (a chosen extra removed):
  - The notice names `Trang điểm` and its effect, and the button reads **Bỏ Trang điểm khỏi yêu cầu**.
  - The rest of the draft stays.
  - Layout and AX at 1280 and 360 px.
  - After **Chưa chọn gói**, the shoot type and head count are there.
- **Sending is refused while Trang điểm is chosen and gone:** no POST, and focus is on the button, on screen and not covered.
- **The button takes it out;** the left-out note gets focus.
- **The body sent:** `{packageId: null, preferredStart: 2026-10-29T06:30:00+07:00, extras: ["Thuê áo dài"], shootType: Kỷ yếu lớp, headcount: 12}` with the message; answer 201.
- **The thread** has 3 messages: the two refused POSTs appended nothing.

## Not run, limits

- **A package that changes type while chosen.** It is not reachable with the real trigger: the reload only follows a refusal because the chosen package is gone, so after the reload that package must be chosen again. Choosing another package keeps the head count typed (checked).
- **Other ways to reload.** No other control reloads the catalogue on the open form. The catalogue's own **Thử lại** only shows before the form is drawn.
- **A catalogue that brings back an extra listed as left out.** The note then drops it and the box stays unticked. Not run.
- **32 px text** was not repeated for the new notice; layout at 360 and 1280 px with 16 px text only.
- **Also not run:** other browsers, touch, a screen reader, the full server, PA3 and PA4 suites.

## Environment and commands

- Branch `hang/pa4-staff-gallery-api`, HEAD `a95ae46` (the brief), baseline `d8367f4` its ancestor. Index empty, no `MERGE_HEAD`. The O1 changes were kept in the working tree.
- DB `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test` (started for the runs, stopped after). Before each scenario: Express stopped, then `checks/customer-po36-ui/setup.mjs` (0 other sessions, fresh shared seed).
- Express with a random JWT secret, no gateway or SMTP, `APP_NOW=2026-10-23T14:00`, uploads in a temp folder.
- Temp builds outside the repo. `client/dist/`: the hash of its 99 file hashes `bd288fd2…` at the start and at the end.
- Chrome 158.0.8127.108 headless, Nu 26.12.9 local, OpenJDK 21.0.8, Node v22.20.0.
- Command per scenario, as in [the harness README](customer-po36-ui/README.md#run):

  ```sh
  node checks/customer-po36-ui/customer-po36-ui.browser.mjs --scenario <s> --build <temp build> \
    --out checks/customer-request-prefill/results-after-refresh/... --fixture-env server/.env \
    --vnu <vnu.jar> --java <java>
  ```

  `npx prettier --write` on the new JSON.
- Final runs, sequential, 10/12/2026 (+07:00):

  | Scenario | Started |
  | --- | --- |
  | before-fix `prefill-refresh` | 20:37:10 |
  | `prefill-refresh` | 20:37:46 |
  | `prefill` | 20:38:23 |
  | `prefill-race` | 20:39:23 |
  | `prefill-gone` | 20:39:50 |
  | `change` | 20:40:22 |
  | `costume` | 20:49:01 |
  | `text-size` | 20:49:28 |

  An exploratory pair (before and after) at 20:35–20:36 gave the same counts.
- SHA-256 at the final runs:

  | File | Final runs | Before |
  | --- | --- | --- |
  | `BookingRequestPage.jsx` | `9b767af3…` | O1 `a0c4befe…` |
  | harness | `0fc3378a…` | O1 `0b99ccb0…` |
  | `catalogue-refresh.mjs` | `3f1739fe…` | new |
  | `setup.mjs` | `3c1f895a…` | unchanged |
- **Harness changes:**
  - the `prefill-refresh` scenario;
  - `yc-pkg-gone` and `yc-extras-missing` read by `FORM_STATE`.

  No O1 or F1–F5 check was removed or changed.
- **Evidence:** 419 files, 89 PNG, LF and a final newline everywhere.
  - The 44 rendered `.html.txt` files each have trailing whitespace on line 12 only (the rendered root's blank line). They are kept byte for byte, and all 44 SHA-256 match the Nu manifests.
  - No token in the files.

## Codex review — 10 December 2026, 21:01

The catalogue-refresh finding from the O1 review is addressed in the current source within the checked scope. Codex inspected the dynamic missingExtras/leftOutExtras calculations, check() at submission, controlOf() directing focus to the removal button, the explicit dropMissing action, and build() sending the draft extras unchanged after validation. A missing selected extra now blocks sending; it is not silently filtered away. The missing list is derived from current draft selections, so an extra the customer already unticked is not restored. This review changed no product source.

Codex independently counted the recorded browser results: before-fix30/32, after-fix41/41, and six regressions86/86,17/17,34/34,94/94,33/33,153/153. The two before-fix failures are the missing notice and the absent send guard; the harness records the actual201 payload without the selected extra on that earlier build. The scenario verifies the real UI catalogue-reload action, the window marker and the lack of another thread GET. Every regression assertion name and its order matches the earlier O1 result files. The44 rendered documents across the before/after and regression runs match their Nu SHA-256 manifests: zero errors and23 radio aria-invalid warnings, exactly as reported. Those warnings are pre-existing markup, not introduced by this diff.

The419 new evidence files contain89 valid PNG signatures and330 text files. The text files have final newlines and no CR bytes; trailing whitespace occurs only at line12 of44 raw HTML documents. Source SHA-256 is9b767af3ecf54f83320542b3d2ed61f15d727bd920ad1a6bce23a674186502e3; harness SHA-256 is0fc3378a684c89e434049a0f2defc22e7e010883ca2f7b1ff63ce200834d31d4; refresh-fixture SHA-256 is3f1739fe05daf0509f89f91e9395ae444a9797353469741205fe7d25581b16fd. Earlier tracked customer evidence directories have no diff. Matching current O1 files and manifests is not an independent historical byte comparison of every untracked O1 artifact.

Codex ran syntax checks for the harness and both fixture modules, npm run check and tracked git diff --check; all passed. It viewed the saved1280px blocked-send screenshot: the focused removal button is visible below the site header. Codex did not rerun browser, Express, DB, Nu, build, gateway or server tests; their execution counts above remain Claude's local evidence, not CI or human acceptance.

No additional blocking defect was found in this source/evidence review. The new notice at32px, reintroduced catalogue entries and a package changing type were not demonstrated at runtime and remain explicit limits. The existing23 Nu warnings are not described as a clean warning-free run. O1 and this follow-up can be proposed as three commit groups (customer source; harness/fixtures/evidence/reports; the two Claude AI-LOG entries), subject to Hằng's approval. Nothing was staged, committed, pushed or merged in this review.
