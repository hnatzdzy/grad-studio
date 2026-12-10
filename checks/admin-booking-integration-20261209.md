# Admin booking (#77) integration: real endpoint boundaries, 9 December 2026

Branch `hang/pa4-staff-gallery-api`, HEAD `57dc26d`, local merge of #77 head `89a992c317e854b927f7ec39cbc242dd5bb7f398` (`--no-ff --no-commit`, MERGE_HEAD set). Brief: `docs/brief/entries/pa4/2026-12-09T23-00-hang-admin-booking-integration.md`, committed in `57dc26d`. The assistant (Claude Code, Claude Opus 5.5) ran every check here. The files below are outside the merge index.

## New checks (outside the merge index)

| File | What it does |
| --- | --- |
| `server/test/integration-po36-admin-customer.test.js` | PO36 across both production APIs: Admin proposal, customer answer and booking request, Admin booking. 9 tests. |
| `server/test/integration-selection-payment-final-link.test.js` | Selection against the signed 70 % confirmation, and the Admin final link followed by Nhận ảnh. 4 tests. |
| `checks/po36-legacy-extras-probe.mjs` | Evidence for Yến's legacy-extras finding. A probe that prints and exits 0, not a test. |
| `checks/f9-payment-ui.browser.mjs`, `checks/f9-payment-ui.express-setup.mjs` | New setup stage `paid-edited` and browser phase `final-link`, which stores the link with the real `PUT /api/admin/bookings/GS-1020/final-link`. The `unpaid` and `paid-link` phases and their artifacts are unchanged. |
| `checks/f9-payment-ui/acceptance-final-link/` | Results, screenshots, AX tree, rendered HTML and `w3c.json` of that phase. |

**Test control vs product path.**
- Every booking request, proposal, answer, booking creation, selection save, payment attempt, payment confirmation, final link and Nhận ảnh goes through its production route. No HTTP adapter and no shared-helper call is used.
- SQL appears only as named setup or control:
  - a test-only trigger holds one transaction on an advisory lock, so the order is proven by `pg_stat_activity` lock waits rather than timing;
  - in the probe, the inserted legacy request;
  - GS-1020's saved choice and booked state come from the existing test helpers;
  - the edit job's `Hoàn thành` comes from one SQL update.
- Triggers and functions are dropped in `finally`.
- **Payments:** confirmed with a test-signed VNPay return (`helpers/f7.js`, the existing mechanism). No gateway is called.

## Results

### PO36, customer and Admin endpoints (9/9)

- **Race, the request commits first:**
  - the request is held after its append, while it still holds the thread locks;
  - `POST /api/admin/bookings` then waits on the conversation row;
  - after release: the request gets 201 with `invalidated` and the reason; the booking gets `409 INVALID_STATUS` `Khách đã gửi yêu cầu đổi giờ`;
  - in the DB: no booking, conversation `Đang tư vấn`.
- **Race, the booking commits first:**
  - the booking is held after its insert;
  - the request then waits on the customer's thread rows;
  - after release: the booking gets 201, and the request gets 201 in a **new** thread (`Chưa trả lời`, no proposal);
  - the source thread's proposals and messages are unchanged and its status stays `Đã chốt lịch`;
  - the booking's package, price, photos, make-up flag, items and extras equal the accepted proposal, both in the answer and on a second Admin detail read.
- **Costume-only changes:** add or remove Thuê áo cử nhân, add or remove Thuê áo dài (4 tests).
  - The proposal stays `accepted` with no `invalidationReason`.
  - The booking keeps the proposal's time, price, photos and make-up flag, and its extras are the new selection.
- **Make-up changes:** removing Trang điểm, or removing it while adding a costume, invalidates the proposal, and the Admin booking is refused with the reason.
- **After an invalidation:** a new Admin proposal, accepted again, is booked at the new time.

### Selection and 70 % payment (3/3), final link (1/1)

- **A pending attempt alone** does not lock the choice; a save is accepted. After the confirmation, a save is refused `409 Bạn đã thanh toán 70%, danh sách ảnh đã khóa.`.
- **Race, the save commits first:** the save is held, and the confirmation waits on the booking row. The save gets 200 with 4 photos, the confirmation 200 `Đã thanh toán`. The choice stays 4 photos and is locked; a later save gets 409.
- **Race, the confirmation commits first:** the confirmation is held, and the save waits. The confirmation gets 200, the save 409 `LOCKED`. The paid choice stays the 3 earlier photos.
- **Final link through `PUT /api/admin/bookings/GS-1020/final-link`:**
  - refused (409) before the 70 %, and refused again after it while the edit job is open;
  - after the SQL edit setup it gets 200, booking `Đã đặt lịch`;
  - the customer gallery shows the link with `canReceive`;
  - `POST …/receive` gets 200 `Hoàn thành`, and a second read shows Hoàn thành with the link;
  - the Admin detail shows `Hoàn thành`, and a later PUT is refused (409).

### K12 browser phase `final-link` (Express, 40/40)

- **Setup:** stage `paid-edited`. The paid remaining row comes from the helper, **not a gateway payment**; the edit job from SQL; no link.
- **Flow:**
  - K12 shows **Studio đã chỉnh xong ảnh**, with no link and no Nhận ảnh;
  - Thảo's real PUT through the preview proxy to Express gets 200;
  - then the paid-link checks run: link card with Nhận ảnh enabled; reload; Tab stops; 360/768/1280 at 16 px and 200 %; Nhận ảnh by Enter (one real POST receive), Hoàn thành after the answer, and a reload.
- **W3C:** Nu HTML Checker 26.12.9 on 3 rendered documents: 0 errors, 0 warnings.
- **Artifacts:** `checks/f9-payment-ui/acceptance-final-link/`. The build is the merged client, built to a temp folder.

### Legacy extras: Yến's finding, not fixed here

`checks/po36-legacy-extras-probe.mjs`: proposal agreed through the endpoints, then one SQL-inserted request that never passed PO 36, then `POST /api/admin/bookings`:

| Case | Proposal | Legacy request extras | Booking (201) |
| --- | --- | --- | --- |
| Premium, make-up agreed | extras `[Trang điểm, Thuê áo cử nhân]`, `makeupRequired: true` | `[Thuê áo dài]` | extras `[Thuê áo dài]`, `makeupRequired: true`, items still `Trang điểm, Chụp ảnh` |
| CV, shoot only | extras `[]`, `makeupRequired: false` | `[Trang điểm, Thuê áo cử nhân]` | extras `[Trang điểm, Thuê áo cử nhân]`, `makeupRequired: false` |

- **Finding:** `create()` uses `latestRequestExtras(...) ?? proposal.extras` wholesale, without the shared `COSTUME_EXTRAS` (`server/src/services/costume-extras.js`). So non-costume extras of a request that bypassed PO 36 reach the booking, and the booking then disagrees with its own make-up snapshot.
- **What this confirms:** these are the same two failures Yến's uncommitted draft records (`2026-12-09T22-46-yen-bookings-admin-vy-review.md`).
- **Owner:** Yến. Her draft was not copied.
- **What it does not prove:** the costume controls above do not show that the legacy path is safe.

## Gates (merged tree plus the new files)

- **Repo checks:**
  - `npm run check` passed;
  - `git diff --check` (unstaged) gave no output;
  - `git diff --cached --check` reports two lines in Yến's brief files brought in by #77 (trailing whitespace in `2026-12-09T20-12-yen-bookings-admin-fx9.md:24`, blank line at EOF in `2026-12-09T22-38-yen-bookings-admin-vy-review.md`). Not edited.
- **Runner and client tests:**
  - `node --test checks/*.test.mjs`: 6/7. The failure is the known Windows SIGTERM case, the same as on `2edd278` in the last turn.
  - Root `npm test`: 224/224. `client/test`: 2/2.
- **PA3** on a fresh mock: 162/162 examples, 45/45 endpoints.
- **New targeted files:** PO36 integration 9/9, selection/payment/final-link 4/4, both run alone before the suite.
- **Full server suite:** 619/619, 0 skipped or cancelled. It includes the two new files, the 47 PO36 customer regressions and Yến's #77 tests.
- **Migrations:** after a reset, the first run applied 13 files and the second applied 0. #77 adds none.
- **PA4 on Express** (`UPLOAD_DIR` in a temp folder): **13/14 files pass**.
  - `bookings-admin.md` 12/12 and `staff-jobs.md` 52/52 now pass with #77.
  - The only failure is `gallery.md:442`, the known checker limit: the example shows no body for a binary image.
- **CI workflow:** it sets no `UPLOAD_DIR` for the PA4 step (`config.uploadDir` is then `null`). The effect in CI was not checked here. Owner: Vy. Not changed.

## Not established

- No real gateway payment. The 70 % in the browser phase is helper setup; in the server tests it is a signed test confirmation.
- The edit job's completion is SQL setup, not the staff endpoint, in both the server test and the browser phase.
- The legacy-extras fix and its regressions are Yến's. The probe only records today's behaviour.
- #77 is merged locally only. The GitHub PR is unchanged; no push.
