# Request form from a thread starts from the latest stored request (O1), 10/12/2026

Brief: `docs/brief/entries/pa4/2026-12-10T18-45-hang-customer-request-prefill.md` (commit `d8367f4`). Finding O1 of [customer-po36-ui-acceptance-20261210.md](customer-po36-ui-acceptance-20261210.md). Owner: Hằng (customer screens). Everything below was run by the assistant (Claude Code, Claude Opus 5.5) on Hằng's machine; no person checked the screens, no screen reader or DevTools pane was used.

## Result

| Scenario | Build | Checks | Nu (rendered documents) |
| --- | --- | --- | --- |
| `prefill-before` (reads only) | before the change | **6/11**, the 5 failures are O1 | none saved |
| `prefill` | after | **86/86** | 6 documents, 0 errors, 0 warnings |
| `prefill-race` | after | **17/17** | none saved |
| `prefill-gone` | after | **34/34** | 4 documents, 0 errors, 3 warnings (below) |
| `change` (regression) | after | **94/94** | 11 documents, 0 errors, 0 warnings |
| `costume` (regression) | after | **33/33** | 3 documents, 0 errors, 0 warnings |
| `text-size` (regression) | after | **153/153** | 12 documents, 0 errors, 0 warnings |

Evidence: [`customer-request-prefill/`](customer-request-prefill/README.md) (`results-before/`, `results/`, `regression/`). `results/`, `results-after-fix/`, `results-after-layout/` of `customer-po36-ui/` and the earlier reports are unchanged.

## Before (O1 reproduced)

On the build of `d8367f4` (`index.html` `c588f0a8…`), fresh seed, Hoa's `conv-offer-accepted`. The latest stored request has no package, `Tốt nghiệp cá nhân`, 2026-10-26T09:00:00+07:00, `Trang điểm` (`results-before/prefill-before/api/0-latest-request.json`). The current proposal is accepted with Premium. The chat link opens `/yeu-cau?packageId=pkg-tot-nghiep-premium&conversationId=conv-offer-accepted` (`ui/link-query.json`).

| Entry | What the form showed |
| --- | --- |
| Chat link, and reload | Premium selected; day, time and extras empty |
| `/yeu-cau?conversationId=…` | nothing selected, everything empty |
| `?packageId=Premium&conversationId=…` | Premium selected, everything else empty |

Each case is in `ui/form-*.json` with the stored request and the differences.

## The change (source)

Only `client/src/pages/customer/BookingRequestPage.jsx` (+183 −12). `ThreadWorkspace.jsx`, the API wrapper, `useApi`, `useViewToken`, `AsyncView`, CSS and every file of Yến and Vy are unchanged.

- **Source.** With `?conversationId=`, the page reads `GET /api/conversations/{id}` with the existing `getMyConversation` through the shared `useApi`. It takes the last `bookingRequest` in `messages[]` that the thread's customer sent (the contract lists messages oldest first). That message's `request` is used as is, even when its `packageId` is `null`. Neither `currentProposal`, a proposal message nor an older request is used. With a thread, `?packageId=` is ignored: the chat link still carries the proposal's package (`ThreadWorkspace.jsx` unchanged), and the form no longer reads it.
- **Fields.**
  - `packageId` (or **Chưa chọn gói** for `null`), `shootType`, `headcount` (when the stored request has one), the day and time, the extras.
  - The day and time are the instant moved by +7 hours and read in UTC, the same in every browser time zone. A value without an explicit offset is not read.
  - The message starts empty. Nothing is sent until the customer presses **Gửi yêu cầu**.
  - The body is built and checked by the existing code: a head count is still sent only for a per-person package or without a package.
- **No request in the thread:** an empty form and a line that says so. **Without a thread:** `?packageId=` preselects as before, `/yeu-cau` is the plain form, and no conversation is read.
- **Gone from the catalogue.** A saved package that is no longer in the catalogue is named in a notice and no package is selected, so the existing check refuses to send until the customer chooses. A saved extra that is gone is named in a notice and left out. A time that cannot be read asks to choose again. Each notice is tied to its controls with `aria-describedby`. Nothing is added to the catalogue.
- **Loading.**
  - The form is drawn only when both the catalogue and the thread are there. While the thread loads, a skeleton with `role=status` reads *Đang tải yêu cầu trước của bạn*.
  - A failed read shows *Chưa tải được yêu cầu trước của bạn trong cuộc trò chuyện này.* and the API message, with **Thử lại**. **Thử lại** moves focus to the page title and reads again.
  - For 403, 404 or an invalid ID, a link offers a request without the thread. The page never falls back to an empty form or to another thread.
- **Once per thread and session.** The form is filled once, before it is first drawn, for the thread and signed-in user it was opened with. Another thread or session on the same mounted page clears everything (also what was typed) and starts again. An answer for an earlier thread, session or mount is dropped by `useApi`. A later catalogue answer does not fill the form again.
- **Sending is unchanged:** one POST, the busy guard, `useViewToken`, the moved-thread notice and navigation by the answer's `conversationId`.

## What the checks cover

- **Hoa (`prefill`):**
  - The chat link, a reload, the direct URL, and the URL with Premium and the thread all start from her latest request (Chưa chọn gói, not the proposal's Premium).
  - Three costume-only requests, each opened from the chat with Tab and Enter, changing only the costume boxes and the message: add `Thuê áo cử nhân` (360 px), add `Thuê áo dài` (768 px), remove both (1280 px).
    - Each body differs from the latest request only in the extras: no `headcount`, same `preferredStart`.
    - Each answer keeps `prop-offer-accepted` accepted with the same snapshot and `Đã chốt lịch`.
    - Each next form started from the request just sent: the last request, not the first.
    - A harness GET then reads 6 messages, the first 3 unchanged.
  - A change of the day only: body with only `preferredStart` moved, answer `invalidated` with *Khách đã gửi yêu cầu đổi giờ*.
  - Reload, Back, Forward and the direct URL show the new request and send no POST.
  - At Chrome text 16 and 32 px, at 360, 768 and 1280 px:
    - the form is prefilled;
    - no horizontal scroll, one `main`, one `h1`, every control named;
    - Tab from the top reaches **Gửi yêu cầu** with every stop on screen and not covered.
    - At 360 px, Enter with the message empty sends nothing, shows *Nhập lời nhắn cho studio.* tied to the field and focuses it, uncovered.
  - 403 (Linh's thread) and 404: the error, **Thử lại** with keys (one more GET, same error), the link, no form.
  - Network failure: one GET failed by CDP (`Fetch.failRequest`, interfered), then **Thử lại** by keys recovers with the real answer.
  - Browser time zone set to Los Angeles, Kiritimati (UTC+14) and UTC: same day and time.
- **Linh (`prefill-race`).** Real answers held at the response stage over CDP and released unchanged (interfered network; the check names say "held answer"):
  - Back to the same thread keeps what was typed.
  - Forward to the other thread while its answer is held shows the loading state, with no form and no submit.
  - Back to the first thread while that answer is still held: the first thread is filled afresh. The late answer then changes nothing: package, day and the new draft stay.
  - Forward again shows the other thread's own request.
  - A late 404 of an earlier entry, after the app's own link to `/yeu-cau`, shows no error and fills nothing.
  - Back to the chat before the form's answer: the late answer opens no form.
  - **Đăng xuất** before the answer: no form, no move.
  - The entry of the second thread's form was added with `history.pushState`: no link goes from one thread's form to another's. The moves are browser Back/Forward.
- **Bảo (`prefill-gone`):**
  - A thread without a request gives an empty form, also with `?packageId=pkg-ky-yeu`. `/yeu-cau?packageId=pkg-ky-yeu` preselects that package. `/yeu-cau` is plain. Neither reads a conversation.
  - Bảo sends `Gói Kỷ yếu lớp`, 12 people, 28/10 06:30 (23:30 UTC the day before), `Trang điểm` and `Thuê áo dài`. The form is read back with the browser time zone set to UTC and to Los Angeles: same day and time.
  - The fixture [`catalogue-gone.mjs`](customer-request-prefill/catalogue-gone.mjs) removes the package and the extra from the test database's catalogue. The form then:
    - names both; selects no package; keeps `Trang điểm`, the day and the time;
    - refuses to send (package error, focus on the first package, no POST).
  - After **Chưa chọn gói** the saved shoot type and head count show. The body is exactly what the form showed.
- **Regression.** `change`, `costume` and `text-size` pass, with the checks of `results-after-layout/` kept in the same order. The three diffs:
  - **Keyboard helper.** The form now starts filled, so `fillRequestByKeyboard` sets each value whatever the form starts with: Ctrl+A before typing the shoot type and the message, and Space only on the extras that differ. The values sent and every check on them are unchanged. Without this, the helper would have appended to the shoot type and unticked `Trang điểm`.
  - **New prefill checks.** Each scenario checks the prefill before the helper touches the form: +1 `change`, +2 `costume`, +1 `text-size`.
  - **One changed expectation.** The `change` check of Back was *the request form again, empty*. It is now *the request form again, from the request just sent (2026-10-27 09:00), empty message*: O1 changes exactly that behaviour.

  PO 36, double-submit, F1–F5, focus and occlusion checks are untouched.

## Harness changes (`checks/customer-po36-ui/customer-po36-ui.browser.mjs`, +1011 −21)

- Four scenarios and their helpers: `FORM_STATE`, `PAGE_STATE`, `checkPrefill`, `expectedForm`. The expected day and time are read from the text of `preferredStart`, not computed the way the app computes them.
- New CDP helpers: `selectAll`, `hold`/`release` (`Fetch`, response stage), `failOnce` (`Fetch.failRequest`), `timezone`, and `Fetch.requestPaused` handling.
- `submitTwice` takes the expected chat path; Nu is skipped when a scenario saves no document; the `--fixture-env` option.
- The README of the harness and [`customer-request-prefill/README.md`](customer-request-prefill/README.md) describe them.
- The customer's writes are the pages' own; the harness sends GETs only. The one database change outside the UI is the fixture of `prefill-gone`, run on the test database after Bảo's request.

## Environment

- Branch `hang/pa4-staff-gallery-api`, HEAD `d8367f4`; baseline `aeffe7c` verified as its ancestor. Index empty, no `MERGE_HEAD`.
- Database `127.0.0.1:55437/gradstudio_test` (container `gradstudio-hang-pg17-test`). Before each scenario: Express stopped, then `setup.mjs` (0 other sessions, fresh shared seed).
- Express from `server/` with a random JWT secret, gateway and SMTP variables empty, `APP_NOW=2026-10-23T14:00`, uploads in a temp folder.
- Temp builds outside the repo: before `index.html` `c588f0a8…`, after `9aca9e58…`. `client/dist/`: 99 files, the hash of the sorted file hashes `bd288fd2…` at the start and at the end.
- Chrome 158.0.8127.108 headless (reduced motion). Text 32 px through the profile's font-size setting, root font size checked.
- Nu 26.12.9 local (`vnu.jar` SHA-256 in each `w3c.json`), OpenJDK 21.0.8. Node v22.20.0.
- Final runs, sequential, 10/12/2026: `prefill-before` 19:30:10, `prefill` 19:30:29, `prefill-race` 19:31:51, `prefill-gone` 19:32:41, `change` 19:33:39, `costume` 19:43:57, `text-size` 19:45:05 (+07:00).
- SHA-256 at the final runs:
  - `BookingRequestPage.jsx` `a0c4befe…` (before `fadf92e1…`)
  - harness `0b99ccb0…` (before `3b2a9e11…`)
  - `catalogue-gone.mjs` `308b30fb…`
  - `setup.mjs` `3c1f895a…` (unchanged)
- Evidence: JSON formatted with Prettier; LF and a final newline everywhere.
  - The 36 rendered `.html.txt` files each have trailing whitespace on line 12 only (a blank line of the rendered root). They are kept byte for byte, and all 36 SHA-256 match the Nu manifests.
  - No token in the HTML or `network.json`.

## Harness mistakes during the exploratory runs

- `prefill-before` reported *Nu: output readable* as failed: Nu was called with no document. Nu is now skipped and noted when a scenario saves none.
- `prefill` gave 85/86: the POST counter included the sign-in of the 32 px profile. It now counts only conversation writes. No source change followed from either.

## Open

- Nu warns three times in `prefill-gone` (`gone-refused-1280`): `aria-invalid` on the package radios, whose role does not take it. That attribute was already in the form before this change. The error is now reachable more often (a saved package that is gone). Not changed here; a fix would move the invalid state to the group.
- Another thread or session on the same mounted form clears what was typed. Only reachable through Back/Forward between two `/yeu-cau` entries. Chosen so that two threads' data never mix.
- The chat link still carries the proposal's `packageId`. The form ignores it with a thread. `FRONTEND.md` (shared) still says the form opens with that package; not edited here.
- **Not run:**
  - a catalogue refresh after the form was filled (the only trigger, *Tải lại danh sách gói*, follows a server `packageId` error);
  - a stored `preferredStart` without an offset (the API always writes +07:00);
  - other browsers, touch, a screen reader, the DevTools Accessibility pane;
  - the full server, PA3 and PA4 suites, Admin.
- **Out of scope:** expiry, F5, Admin focus, Yến's legacy extras and a booking after a costume-only change.

## Codex review — 10 December 2026, 20:04

**One outstanding correctness finding (P2): catalogue refresh can silently remove an extra from the draft's outgoing payload.** In BookingRequestPage.jsx, source.request prevents prefillOf from running again after initialization (around lines222–234), so gone.extras remains the initial snapshot. build() (line303) filters values.extras against the current catalogue, while check() does not reject or report a selected extra that has disappeared. The notice at line677 reads only gone.extras. After a catalogue reload, a selected extra can therefore vanish from the controls and the outgoing payload without a new removal notice. If it is a non-costume extra, this can change the meaning of a request presented as costume-only. The existing payload filter predates O1; the new O1 handling of removed entries does not cover this refresh path required by the brief.

Codex executed the actual extracted prefillOf/check/build functions in Node's vm with an initially known package and extras, kept the initialized draft, then supplied a refreshed extras catalogue. Synthetic labels Makeup and Costume were used for this logic probe: noticeExtras=[], draftExtras=[Makeup,Costume], validation={}, sentExtras=[Costume]. This is a source-level probe, not a browser/Express reproduction. The first probe accidentally omitted the NONE constant and failed; correcting the extraction to include the source constants produced the result above. No product source was edited. The existing Tải lại danh sách gói action calls catalogue.reload without remounting BookingRequestPage, so this boundary needs a targeted real-UI regression before O1 is closed. Keeping typed fields is correct; silently dropping a selected service is not.

Other review evidence: Codex independently counted the stored JSON (prefill-before6/11; prefill86/86; race17/17; gone34/34; regressions94/94,33/33,153/153). All36 rendered HTML hashes match their Nu manifests: zero errors, three warnings confined to the documented radio aria-invalid case. The old radio attribute is unchanged by this diff. Common regression assertion names retain their order; only the documented Back expectation is replaced and four prefill assertions are added. Earlier results directories have no tracked diff. The377 files under customer-request-prefill include83 valid PNG signatures and294 text files; their only trailing whitespace is line12 of36 raw HTML documents, with no CR bytes and final newlines.

Source SHA-256: a0c4befea56dc3bf027a3b1da958d95f01a8641a18d3a5313c714f2b6748247c. Harness SHA-256: 0b99ccb0766e4be8356128e7cad9ed13def291f07775a1907f550b62ed25edea. Fixture SHA-256: 308b30fba90706798f40f674ae859eb4b30b76a7c514be07d9cb093c0ff1d1e9. Codex ran syntax checks for the two modules, npm run check and tracked git diff --check; all passed. It viewed the saved chat-origin form screenshot. Browser, Nu, DB, build, HTTP race and timezone runs were not repeated by Codex; those execution counts remain Claude's local evidence. Historical dist preservation is Claude's comparison, not independently reproduced by this review.

No commit or integration is approved by this review. The catalogue-refresh finding should be addressed and tested before staging the O1 source/evidence groups. Clearing a draft when switching to another thread/session avoids mixing requests and is acceptable here; radio warnings and the outdated shared FRONTEND.md description remain separate nonblocking follow-ups. No stage, commit, push, merge or DB reset was performed.

- **Update (10/12/2026):** the catalogue-refresh finding of the Codex review above was reproduced through the real UI and fixed under the brief of 20:04; see [customer-request-prefill-refresh-20261210.md](customer-request-prefill-refresh-20261210.md). The O1 results and evidence above are unchanged. The current source no longer has the SHA-256 given in this report.
