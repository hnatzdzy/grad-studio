# F9 remaining payment and R6: audit, 09/12/2026

Branch `hang/pa4-staff-gallery-api`, HEAD `11823d6`. Request: `docs/brief/entries/pa4/2026-12-09T10-42-hang-f9-payment-handoff.md`. Audit and tests only: no source, contract, seed or helper was changed.

## Sources read

- `origin/main` (`e6deca3`, PR #81): `docs/team/PO-DECISIONS.md` rows 37–39 and the verbatim section. Not merged into this branch; the local copy stops at 36.
- `origin/vy/f7-po37-payment-guard` (`879c92f`), not merged into this branch:
  - `eb6aa4d` adds the PO 37 contract to `docs/api/payments.md`. A second live attempt for the same booking and type gets `409 INVALID_STATUS`, message `Bạn đang có một giao dịch chờ thanh toán đến HH:MM.`, details `{ paymentId, expiresAt }`. This applies to either provider and is checked before any order is opened.
  - Tests: `209ff16`. Service: `e2af9da`, `c427a5b`.
  - Client: `usePaymentStart` navigates to `/thanh-toan-thu/{paymentId}` on that 409.
- `docs/api/payments.md` on this branch, PO 35:
  - A verified success at or past the deadline records `gateway_response.lateReceipt` and the attempt stays `Thất bại`.
  - The confirm answer is `409` with the expired message.
- `docs/api/gallery.md`; client files `ChoosePhotosPage.jsx`, `ChoosePhotosView.jsx`, `usePaymentStart.js`, `PaymentProviderDialog.jsx`, `BookingDetailPage.jsx`, `MyBookingsPage.jsx`, `TestPaymentPage.jsx`, `ReceivePhotosView.jsx`.

`git merge-tree --write-tree HEAD origin/vy/f7-po37-payment-guard` gives tree `80960d6` with no conflicts.

## F9 behaviour by remaining-payment state

| State (from the server) | Expected (PO 34/35/37, contracts) | F9 today (HEAD) | After Vy's branch is merged |
| --- | --- | --- | --- |
| No attempt, eligible | Clicking opens the provider choice. One POST with the chosen provider, then redirect | Express lists vnpay and zalopay, so `start('remaining')` goes to `choosing`. F9 renders no `PaymentProviderDialog`, so **nothing appears** and the 70% cannot be paid from F9. The mock provider still works | Same gap |
| Pending, not expired | Resume the same ID and provider through `GET /api/payments/{id}` (`/thanh-toan-thu/{id}`). No POST, no other provider | No resume link on F9 (only on K8/K7). The button stays enabled because `canPayRemaining` stays `true` (gallery.md line 94). A click opens `choosing` (nothing appears). With a dialog, the POST would create a **second** attempt (HEAD server returns 201, red tests below) | Server answers 409. The hook navigates to `/thanh-toan-thu/{paymentId}`, so the old attempt is resumed. F9 still offers the button and the provider dialog before that. The 409 message is not shown, the page changes instead (see gap 3) |
| Pending, past the server deadline | The server's read expires it. A new attempt is allowed | Gallery reads expire it (`R6 … read at its deadline`, green). No timer on F9. The client does not decide expiry | Same. Expiry releases the lock (Vy's R8 + the new R6 test, green) |
| Failed (verified) | New attempt allowed | Allowed (green) | Allowed (green) |
| Paid | No new attempt. Selection locked. Nhận ảnh once the final link is set | `canPayRemaining=false`, POST 409 `Chưa thể thanh toán…`, `selection.locked` (green) | Same |
| Verified late receipt | Not paid: `canReceive=false`, selection not locked, a new attempt allowed. Never counted as remainingPaid | Server correct over HTTP with a signed VNPay return (green). The client shows the gallery flags; nothing derives "paid" from the payment list | Same |

The draft is kept: `useGallery` owns it, and `usePaymentStart` does not touch it. The selection is never locked by a pending attempt; `lockReason` reads the server's `selection.locked`. Nhận ảnh (`ReceivePhotosView`) is enabled only by the server's `canReceive`.

## Gaps (not fixed in this turn)

1. **F9 provider dialog missing.** `ChoosePhotosPage` must render `PaymentProviderDialog` when `payment.choice` is set, as K7/K8 do. Its `booking` prop reads `code`, `shootType`, `items` and `remaining`. The gallery object has `remaining` and `bookingCode`, but not `code`, `shootType` or `items`. Pick one:
   - (a) load the customer booking (`GET /api/bookings/{code}`, already in `customerBookings.js`);
   - (b) Vy accepts a smaller prop.

   Interface coordination with Vy is needed for (b).
2. **No resume entry on F9.** `gallery.remainingPayments` already lists the live attempt with `expiresAt`. Proposal: when one is `Chờ thanh toán` (as served), show "Tiếp tục thanh toán" linking to `/thanh-toan-thu/{id}` instead of the pay button. No POST, no dialog. No client clock decides that it expired; reload the gallery instead.
3. **409 handling.** Vy's hook turns PO 37's 409 into a navigation and the message is never shown. The brief asks for `error.message`. Options:
   - keep the navigation (PO 37: "tiếp tục giao dịch đó");
   - show the message on F9 with a resume link from `details.paymentId`.

   This needs a decision by Hằng and Vy. The hook does not check that the ID belongs to this booking. The server only returns the same booking and type, and GET enforces ownership.
4. **Contract inconsistency (Hằng's `gallery.md`).**
   - Line 94 says payments.md "allows another attempt" while a remaining payment is pending.
   - Line 76 says `canPayRemaining` is the same check as `POST /api/payments`.
   - After PO 37 the POST answers 409 while `canPayRemaining` is `true`.

   This needs a gallery contract change in its own commit (for example a note, or `canPayRemaining=false` with a notice) before any F9 code. `R6-steps` "a live, failed or late-and-failed payment changes nothing" asserts the current wording. It is not changed here.
5. Double click and stale answers: `usePaymentStart` guards with a ref and drops answers after a route, user or booking change (code review). Not browser-tested this turn.

## Server tests written (HTTP, signed only inside the test, no sandbox)

| File | Case | HEAD `11823d6` | Tree `80960d6` (HEAD + Vy's branch) |
| --- | --- | --- | --- |
| `server/test/R6-remaining-payment.test.js` | Live remaining read back with its own checkout/deadline; Nhận ảnh refused, state unchanged | pass | pass |
| | PO 35 signed VNPay success at the deadline: 409 expired with details, lateReceipt 483000 `nhận sau hạn`, `Thất bại`, gallery `canReceive=false`/not locked with the final link set, receive 409, replay unchanged, new attempt 201 | pass | pass |
| | Verified failure (code 24): 402, new attempt 201 | pass | pass |
| | Read at the deadline: `Thất bại`, null redirect, new attempt 201 | pass | pass |
| | Paid: POST 409 `Chưa thể thanh toán…`, no row added, then receive 200 | pass | pass |
| `server/test/R6-PO37-remaining-checkout.test.js` | Live vnpay, then vnpay / zalopay; live zalopay, then vnpay: 409 PO 37 with `{paymentId, expiresAt}`, no ZaloPay order, rows/booking/conversation/selection/jobs unchanged, resume by GET, receive refused | **fail ×3** (201, guard not merged) | pass |
| | Concurrent vnpay, vnpay, zalopay: one row | **fail** (several 201) | pass |
| | At the deadline a new attempt on the other provider: 201, old `Thất bại` | pass | pass |

Only the ZaloPay sandbox host is stubbed, inside the test. The four red cases are red because PO 37 is not on this branch. They are not a defect of Vy's service: they pass on the merged tree. Do not merge them into `main` before Vy's branch.

Not covered: a ZaloPay late receipt at GS-1020 (Vy's R8 covers ZaloPay at GS-1024), real sandbox, Admin display of late receipts (PO 39, Yến/Vy).

## UI regression checklist for F9 (browser, DevTools Network, no new runner)

Signed in as Linh, GS-1020 eligible (shoot done, choice saved):

1. Click "Thanh toán 70%": the provider dialog opens, and `GET /api/payments/providers` is the only request. Cancel sends nothing.
2. Choose VNPay: exactly one `POST /api/payments` with `provider: "vnpay"`, then redirect.
3. Back on `/chon-anh/GS-1020` with that attempt live: F9 offers "Tiếp tục thanh toán", which goes to `/thanh-toan-thu/{id}` with **no POST**. The draft can still be changed and saved (R5).
4. Force the 409 (second tab, both started): no automatic retry POST, no POST with another provider. The message or resume behaviour matches the decision on gap 3. The draft is kept.
5. Double click on the dialog's provider button: one POST.
6. Start, then switch booking or sign out before the answer: no redirect, no error shown on the new view.
7. Late receipt (from the server test state): Nhận ảnh disabled with `Bạn cần thanh toán 70% trước khi nhận ảnh.`, selection editable.
8. 360, 768 and 1280 px, keyboard focus inside the dialog.

## Proposed next steps (for review, not started)

1. Commit the tests as their own part. Keep the PO 37 file on the branch only after Vy's branch is merged, or as a red test with this note.
2. Gallery contract change (gap 4), in its own commit.
3. Minimal F9 source: `client/src/pages/customer/ChoosePhotosPage.jsx` (render the dialog, provide booking data), `client/src/components/customer/gallery/ChoosePhotosView.jsx` (resume link for a served live attempt, 409 display). Do not edit `usePaymentStart.js`/`PaymentProviderDialog.jsx` (Vy, F7) unless Vy agrees to the prop change in gap 1(b).

## Follow-up 11:04: review decisions and changes

Hằng reviewed the audit and the two tests (brief `docs/brief/entries/pa4/2026-12-09T11-04-hang-f9-audit-review-and-contract.md`, committed by Hằng in `a4469fe`). Codex reran the three R6 files: 19/23, with the 4 PO 37 cases red. The checks above are the 10:58 results. They were not rerun after the changes below, except where this section says so.

### Decisions (Hằng, from Vy's hand-off)

- `canPayRemaining` stays the step condition: booking, deposit, shoot, saved choice and the remaining not yet paid. A live attempt does not change its value, and R5/F8 are unchanged. It no longer claims to be every check of `POST /api/payments`.
- A live attempt served in `remainingPayments` is offered as **Tiếp tục thanh toán**, to `/thanh-toan-thu/{id}`. There is no new POST, no other provider, no browser-clock expiry, and the selection is not locked.
- On a 409 from POST, F9 shows `error.message` as sent and keeps the draft. For the PO 37 conflict with contract `details`, it also offers the resume link. It does not navigate away or retry. This settles gap 3 for F9.
- Gap 1 is settled as (a): the dialog gets its data from the existing customer booking GET. No gallery DTO change, no dialog change, no new screen. The later source turn needs loading/error/Retry, abort on route or session change, and no duplicate request.

### Dependency on Vy (not changed here)

On `879c92f`, `usePaymentStart` navigates on a 409 that has `paymentId` and `expiresAt` and returns without setting `error`. F9's page and view cannot show a message the hook has already consumed. F9 needs an opt-in in the shared hook that lets the caller handle the conflict, with the current behaviour kept for K7/K8. A draft request to Vy is below. It has not been sent, and the hook was not copied or edited.

### Changes in this turn

- `server/test/R6-remaining-payment.test.js`, late-receipt case: the clock is no longer turned back to `START`. The new attempt is created at the deadline and is still 201.
- `server/test/R6-PO37-remaining-checkout.test.js`: the 409 message is compared exactly. `HH:MM` comes from `payment.expiresAt` in Vietnam time, using a formatter written in the test (UTC+7). Before, only a two-digit pattern was checked.
- `docs/api/gallery.md` (Hằng's contract):
  - `canPayRemaining` field and *When the 70% can be paid* reworded;
  - the "payments allows another attempt" sentence replaced by PO 37, with source `eb6aa4d` marked not merged;
  - F9 resume and 409 behaviour added;
  - the clock text no longer says every Express deadline is on `APP_NOW`;
  - one Changes line.

  Fields, values, messages, endpoints and `http` examples are unchanged. No example was added, so the fresh-seed order and the PA3 snapshot are untouched.
- Checklist item 1 is corrected: before a provider is chosen, F9 may send `GET /api/payments/providers` and the customer booking GET used for the dialog data, depending on when they load. What must not happen before the choice is a `POST /api/payments`.

### New finding (Hằng's code, not fixed)

`server/src/services/gallery-state.js` decides "live" with `now < expires_at` on the business clock only. Payment reads also expire an attempt when `gateway_expires_at <= CURRENT_TIMESTAMP` (`repositories/payments.js`). A real sandbox attempt has a December gateway deadline while `APP_NOW` is in October. The gallery and staff locks can therefore treat it as live until a payment or booking read expires it.

The reworded contract states the payments.md clocks, so the code now differs from it. Fix it in a later source turn with its own red test. `staff-jobs.md` *Remaining payments* still says `APP_NOW` and needs the same review. It was not changed in this turn.

### Checks of this turn (assistant, sequential, DB `127.0.0.1:55437/gradstudio_test`, reports outside the repo, no gateway call)

- Three R6 files on the working copy: 23 tests, 19 pass, 4 fail. The same four PO 37 cases fail, `expected 409`, `actual 201`. The HEAD commit was `a4469fe`, the brief only, with server code identical to `11823d6`.
- The same three files on tree `80960d6` (the 10:58 merge of `11823d6` and `879c92f`), extracted outside the repo with the updated tests: 23/23 pass. The exact `HH:MM` and the at-deadline attempt hold against Vy's implementation. `git merge-tree` of `a4469fe` and `879c92f` gives `af1783e`, which differs from `80960d6` only by the 11:04 brief file.
- `checks/contract-targets.test.mjs` 4/4. The PA3 contract view builds, so the checksums match. `npm run check` passed. `git diff --check` is clean, with the new files included.
- Not run: the full server suite, the PA4 contract runner (no `http` example changed), the browser.

### Draft request to Vy (not sent)

> Vy ơi, Hằng chuẩn bị nối F9 (Chọn ảnh) với thanh toán 70% theo PO37. Trên `879c92f`, `usePaymentStart` gặp 409 có `details.paymentId`/`expiresAt` thì tự `navigate('/thanh-toan-thu/{id}')` và không set `error`, nên F9 không hiện được `error.message` và dễ làm khách mất ngữ cảnh draft.
>
> Vy hỗ trợ giúp Hằng một tuỳ chọn ở caller, ví dụ `usePaymentStart(code, { onConflict })` hoặc cờ `navigateOnConflict: false`, để khi tắt thì hook trả `status: 'error'` kèm `error` (giữ `status`, `message`, `details`) cho F9 tự hiện thông báo và link tiếp tục. Mặc định giữ hành vi hiện tại cho K7/K8. Hook vẫn không retry POST, không đổi cổng.
>
> F9 sẽ dùng `PaymentProviderDialog` hiện có với dữ liệu từ `GET /api/bookings/{code}`, không đổi prop dialog. Contract PO37 vẫn nằm ở nhánh `vy/f7-po37-payment-guard`; test R6 PO37 của Hằng đỏ trên nhánh Hằng cho tới khi nhánh đó merge, xanh trên bản gộp thử. Vy chọn interface nào thì báo Hằng để Hằng viết theo nhé.

## Follow-up 11:58: expiry on reads and attribution

Request: `docs/brief/entries/pa4/2026-12-09T11-58-hang-payment-clock-review.md`, committed in `9283532`. The sections above are kept as history.

### Correction of attribution

- The *Follow-up 11:04* section says that Hằng reviewed the audit and the two tests. That is not accurate.
  - The review was done by **Codex**.
  - The 11:04 and 11:58 briefs were also drafted by Codex and committed under Hằng's identity, with Hằng's approval.
  - The decisions recorded there are the ones in those briefs. They were approved by Hằng.
  - There is no evidence that Hằng ran or checked the tests or the contract herself.
- The two test mistakes were found in Codex's review, not by Hằng directly:
  - the clock turned back in the late-receipt case;
  - the loose `HH:MM` pattern.

### Contract change

`docs/api/gallery.md`, *Live, expired and paid*, now says how a read decides expiry:

- **Seed or legacy attempt with no real gateway link:** compared on its business deadline with the business clock.
- **Real gateway attempt:** compared on its stored gateway deadline with the actual time. Each gallery read and each staff lock check decides this itself, without waiting for a confirmation or another payment or booking read.
- **Live and expired:** a pending payment is live only while no payments.md expiry condition is reached, and it is expired at the deadline exactly.
- **Late receipts:** only the confirmation endpoints record a late receipt. A read never records one.

The Changes line of 09/12 is extended. Fields, values, messages and `http` examples are unchanged, and no database column is named.

### Confirmed source defect (recorded only, not fixed)

The code reads that confirm it:

- `server/src/services/gallery-state.js`: `loadState()` keeps pending payments with `now < expires_at`, and `paymentDto()` also uses only the business now.
- `server/src/repositories/payments.js` also expires an attempt when its gateway deadline is past the database's current time.

So a direct gallery read or a staff update can keep a lock while `APP_NOW` is in October and the real gateway deadline has passed.

Order for the next turn:

1. Change the clock text of `staff-jobs.md` first.
2. Write red regressions for the gallery read and the staff hold, with the gateway deadline past and the business now not past. Commit them.
3. Fix the source.

Controls:

- an attempt that has not expired;
- an attempt read at the exact deadline;
- a paid attempt that stays paid.

No payments endpoint is called before the assertions, because it could expire the row and hide the bug. No real waiting, no sandbox. Vy's shared helpers are not edited.

### Checks of this turn (assistant)

- `npm run check` passed.
- `git diff --check` clean, with the untracked files included.
- `checks/contract-targets.test.mjs` 4/4, and the PA3 contract view builds, so the checksums match.
- No database test was rerun (wording only). The results of earlier turns remain historical evidence:
  - 19/23 on the branch, with the 4 PO 37 cases red at 11:13;
  - 23/23 on merged tree `80960d6`.
