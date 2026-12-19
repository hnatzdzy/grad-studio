# Gallery — Previews, photo choice, the remaining 70% and `Nhận ảnh` (F9)

Owner: Hằng. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts).

The customer sees the preview photos the staff have uploaded for her booking, saves the photos she wants edited (at most the package's number of edited photos), pays the remaining 70% through [payments.md](payments.md), follows the editing, and presses **Nhận ảnh** once the studio has sent the final link. That moves the booking and its conversation to `Hoàn thành`.

| Method and path | Who | What it does |
| --- | --- | --- |
| `GET /api/bookings/{code}/gallery` | customer, owner | Previews, saved choice, whether the 70% can be paid, editing progress, final link, whether `Nhận ảnh` is possible |
| `PUT /api/bookings/{code}/selection` | customer, owner | Replace the saved photo choice |
| `POST /api/bookings/{code}/receive` | customer, owner | `Nhận ảnh` |
| `GET /api/previews/{photoId}` | customer owner, assigned staff | The bytes of one preview photo |

There is no payment endpoint here, no price and no "remaining paid" flag of its own. The gallery reads the same booking, jobs and payments as [bookings-admin.md](bookings-admin.md), [staff-jobs.md](staff-jobs.md) and [payments.md](payments.md). Uploading, deleting or reordering previews is not part of this file: staff upload them through [staff-jobs.md](staff-jobs.md), and nothing deletes them.

Sources: F9, R5, R6 in [`docs/team/YEU-CAU.md`](../team/YEU-CAU.md); PO 4, 9, 11, 26, 27, 28, 29, 34, 35 in [`docs/team/PO-DECISIONS.md`](../team/PO-DECISIONS.md); Yến's confirmation of the `editedPhotos` snapshot, passed on by Hằng on 27/11/2026 and written in Yến's contracts [conversations-admin.md](conversations-admin.md) and [bookings-admin.md](bookings-admin.md) (*The money and the limit*), and her confirmation that the gallery reads `photoLimit` from `booking.editedPhotos` with no catalogue fallback; Vy's confirmations on pending remaining payments and PO 34, written in [staff-jobs.md](staff-jobs.md#the-shoot-and-make-up-lock-and-remaining-payments). Design choices that no PO decision or teammate makes were decided by Hằng for this contract on 27/11/2026; they are marked *(Hằng's decision)* and listed under *Design decisions*. They are not PO decisions.

## The money and the limit

- The remaining amount is the booking's `remaining` (total minus deposit, computed when the booking was created from the agreed proposal, [bookings-admin.md](bookings-admin.md)). It does not depend on how many photos are chosen (PO 28) or on today's catalogue price.
- The photo limit `photoLimit` is the booking's own snapshot `booking.editedPhotos` *(confirmed by Yến)*. When Thảo sends a proposal, the server stores the package's catalogue `editedPhotos` in `proposal.editedPhotos`, next to the package name and total; when Admin creates the booking, the server copies `editedPhotos` from the very proposal the customer accepted. Seeded historical bookings get it in the seed and the loader reads it back: GS-1020 has 10. For the three packages of [catalogue.md](catalogue.md) the snapshot is 10 for `pkg-chan-dung-cv`, 30 for `pkg-tot-nghiep-premium` and 60 for `pkg-ky-yeu` whatever the headcount, but a later catalogue change does not change it.
- The gallery never reads the catalogue for the limit and has no fallback to it. A booking keeps its own `package` name snapshot as well; a historical booking whose snapshot name differs from today's catalogue name (GS-1020 says `Chân dung CV`) still shows its snapshot.
- **Where the snapshot comes from (checked 29/11/2026).** Yến's contracts define it: `editedPhotos` in the proposal and `currentProposal` of [conversations-admin.md](conversations-admin.md) and in the booking of [bookings-admin.md](bookings-admin.md), which also says that handling a booking without it belongs to this file (`86e89e1`). Her proposal and booking code and the seed carry it (`45309f8`): the seeded proposals, `prop-linh-afternoon` included, have 30 (the GS-1020 one 10), GS-1020 has 10, GS-1021, GS-1022 and GS-1023 have 30, and the loader reads it back. Both commits came to `main` through Yến's branch at `a7d9df7` in #16 (`5d178f3`). On `hang/customer-staff-mock` after merging `main` (`47742a5`), a fresh mock answered `editedPhotos` 10 for GS-1020 and 30 for GS-1022, and `POST /api/admin/bookings` from `conv-linh-1024` created GS-1024 with 30.

### A booking without a snapshot

`photoLimit` needs `booking.editedPhotos` to be a positive integer. A booking where it is missing or not a positive integer is a data error; the gallery does not read the catalogue, the package or the proposal instead *(Hằng's decision, within Yến's confirmation)*.

- `GET …/gallery`, `PUT …/selection` and `POST …/receive` all need it: the gallery object carries `photoLimit`, a save is checked against it, and `Nhận ảnh` answers the gallery object. For such a booking each of them answers `500 INTERNAL` with the shared message `Có lỗi xảy ra, vui lòng thử lại.` and no `details`.
- The check comes right after the token and role check, the `{code}` format, the booking lookup and the ownership check (rows 1–3 of each table below), and before every other rule: the booking's status, the payments, the body and the photo IDs. A caller who may not see the booking still gets `401`, `403`, `400` or `404` as before; the owner gets `500` whatever else is wrong with the request.
- Nothing is written: a save keeps the previous choice (or none) and its `savedAt`, `Nhận ảnh` moves neither the booking nor the conversation, and the mock modes change nothing about it (`empty` still answers `500`).
- `GET /api/previews/{photoId}` does not read the snapshot. Its access depends only on the caller and the photo's booking, so a booking without a snapshot keeps its previews readable by the same people.

The answer, for every one of the three endpoints:

```json
{ "error": { "code": "INTERNAL", "message": "Có lỗi xảy ra, vui lòng thử lại." } }
```

The shared seed has no booking without a snapshot, so there is no `http` example for this case; it is tested on a fixture of its own (*Tests that read IDs and bytes*, 7).

## The gallery object

| Field | Type | Meaning |
| --- | --- | --- |
| `bookingCode` | string | For example `GS-1020` |
| `bookingStatus` | string | `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành` or `Đã hủy` |
| `packageId`, `package` | string | The booking's snapshot |
| `photoLimit` | integer | The booking's `editedPhotos` snapshot, see *The money and the limit* |
| `previews` | list of Preview photo | All previews uploaded for the booking, oldest first; `[]` while none has been uploaded, whatever the booking or job status. The object of [staff-jobs.md § Preview photo](staff-jobs.md#preview-photo): `photoId`, `bookingCode`, `url`, `alt`, `uploadedAt` |
| `selection` | object | `photoIds` (list of strings, in the order saved), `savedAt` (string, or `null` if never saved) and `locked` (boolean) |
| `shootStatus`, `editStatus` | string or `null` | The actual `status` of the booking's `shoot` and `edit` jobs ([staff-jobs.md](staff-jobs.md)). `null` only when the booking has no such job: the jobs are created when it becomes `Đã đặt lịch`, so a booking still `Chờ cọc 30%`, or cancelled before that, has none. Once the jobs exist the real status is returned, also after `Đã hủy` or `Hoàn thành`; the time of the shoot does not change it |
| `remaining` | integer | The booking's remaining amount in đồng |
| `remainingPayments` | list | The booking's payments of type `remaining`, oldest first, each the payment object of [payments.md](payments.md) |
| `canPayRemaining` | boolean | Whether the booking is at the step where the remaining can be paid (*When the 70% can be paid*). It does not promise that a new `POST /api/payments` is accepted: while a remaining attempt is live, Express refuses a new one (PO 37) and the customer resumes the live attempt |
| `payRemainingNotice` | string or `null` | Why not, in Vietnamese; `null` when `canPayRemaining` is `true` |
| `finalFileUrl` | string or `null` | The booking's final link, set by Admin |
| `canReceive` | boolean | Whether `Nhận ảnh` would be accepted now |
| `receiveNotice` | string or `null` | Why not; `null` when `canReceive` is `true` |

A choice that was never saved has `savedAt: null` and `photoIds: []`. A saved choice always has 1 to `photoLimit` IDs. `locked` is `true` once the remaining is paid.

### Live, expired and paid (PO 34, 35)

This file reads the remaining payments with the definitions of [staff-jobs.md § Remaining payments: live, expired and paid](staff-jobs.md#remaining-payments-live-expired-and-paid), so the gallery, the staff jobs and their locks never disagree:

- deadlines are decided by the server, never with the client's clock. [payments.md](payments.md) gives each attempt one of two deadlines:
  - an attempt with no real gateway link (the seed's attempts and legacy ones): its business deadline, `expiresAt`, compared with the business clock (`APP_NOW` when it is set);
  - an attempt opened at a real sandbox gateway: the gateway deadline stored when it was created, which is the `expiresAt` it is served with (actual time, not a time on the `APP_NOW` clock), compared with the actual current time;
- expiry on reads: every read of the gallery and every check of the staff lock decides expiry by itself at that moment. It does not wait for a confirmation, for `GET /api/payments/{id}` or for a booking read to run first. A payment `Chờ thanh toán` is **live** only while no expiry condition of [payments.md](payments.md) has been reached. At its deadline exactly, and after it, the payment is expired and counts as `Thất bại`;
- actual-time capture and legacy VNPay (Vy's clarification, 10 December 2026): a read-only gallery check captures actual time when checking the data; an operation that waits for the booking lock captures it after acquiring that lock. Business deadlines remain on the business clock. A VNPay attempt with a trusted server-stored checkout URL but no persisted gateway-deadline column still has a gateway link: its URL deadline is recovered through the same validation and expiry rules as [payments.md](payments.md). Malformed or untrusted URLs supply no gateway deadline. Reads do not backfill, rewrite payment fields or record receipts. Payment objects retain their stored `expiresAt`, which can differ from the recovered URL deadline in that historical shape. This documents compatibility, not evidence of such a row in a deployed database;
- receiving a verified result is a different step, done only by the confirmation endpoints of [payments.md](payments.md): the time the server receives that result is compared with the deadline, and a success at or after it is recorded as a late receipt (PO 35). A gallery read or a staff lock check never records a receipt;
- the remaining is **paid** when a remaining payment is `Đã thanh toán` and the server received its verified result before that payment's `expiresAt`;
- a success received at or after the deadline (PO 35, `nhận sau hạn`) is not paid here: `locked` stays `false`, the customer may still save a new choice, `canReceive` stays `false`, and the remaining can be paid again with a new payment. `remainingPayments` lists it as [payments.md](payments.md) records it (Vy); the refund is made outside GradStudio.

In the tables below, "the remaining is paid" and a remaining payment "`Đã thanh toán`" mean **paid** as defined here.

### When the 70% can be paid

`canPayRemaining` is the step condition that [payments.md](payments.md) also checks when the customer asks to pay the remaining, so the screen and the server agree on the step. It is not the whole check of `POST /api/payments`: that request is also refused while a remaining attempt of the booking is live (PO 37, below). The shared helper exists: `readyForRemaining` in `mock/payment-rules.mjs` (Vy), called by `POST /api/payments`; the gallery calls the same helper and keeps no copy. Since Vy's #29 (merged into `main` in `82535e5`, and into `hang/customer-staff-mock` in `442a640`) its last check reads condition 5 below from the saved choice record (`hasSavedSelection` of the store `mock/previews.mjs`), never the seed flag `booking.photosChosen`. It is true when all hold (PO 11, R6):

1. the booking is `Đã đặt lịch`;
2. the deposit is `Đã thanh toán`;
3. the remaining is not paid (a success received after its deadline does not count, PO 35);
4. the `shoot` job is `Hoàn thành` (the job status, not the clock). If staff move it back, which they may only when no remaining payment is live, the 70% cannot be paid again until it is `Hoàn thành` (PO 34);
5. a choice is saved (`savedAt` not `null`).

`payRemainingNotice`, the first that applies:

| Case | Notice |
| --- | --- |
| Booking `Đã hủy` | `Booking đã hủy.` |
| Remaining already paid (booking `Đã đặt lịch` or `Hoàn thành`) | `Bạn đã thanh toán 70%.` |
| Booking not `Đã đặt lịch` (still waiting for the deposit) | `Booking chưa được xác nhận.` |
| Shoot job not `Hoàn thành` | `Studio chưa cập nhật buổi chụp đã xong.` |
| No saved choice | `Hãy lưu danh sách ảnh chọn trước khi thanh toán 70%.` |

A remaining payment `Chờ thanh toán` does not change `canPayRemaining` or `payRemainingNotice`, and it is not a reason to create another attempt. Under PO 37, Express refuses a new remaining `POST /api/payments` for the same booking while one is live, whatever the provider: `409 INVALID_STATUS` with the message and `details: { paymentId, expiresAt }` of [payments.md](payments.md). The source of this is Vy's payment contract commit `eb6aa4d` on `vy/f7-po37-payment-guard`, not yet merged into this branch. The PA#3 mock does not apply PO 37.

What the customer screen does with it (F9):

- A live attempt listed in `remainingPayments` is offered as **Tiếp tục thanh toán**. It goes to `/thanh-toan-thu/{id}`, which reads the attempt again with `GET /api/payments/{id}` (its status, original provider and checkout). It never sends a new `POST`, never offers another provider, and never decides from the browser's clock that the attempt has expired: it reads the gallery again. A pending attempt never locks the choice.
- When `POST /api/payments` answers `409`, the screen shows `error.message` as sent and keeps the draft. For the PO 37 conflict with the `details` above, it also links to `/thanh-toan-thu/{details.paymentId}`. It does not retry the `POST` and does not switch provider. Other `409` answers (not ready, already paid, cancelled) show their message only.

While at least one remaining payment is live, the shoot job and the make-up job cannot be moved back from `Hoàn thành`, and once the remaining is paid they cannot be moved at all (PO 34); both rules are in [staff-jobs.md](staff-jobs.md#the-shoot-and-make-up-lock-and-remaining-payments), not here. Staff may still upload previews while a remaining payment is live, and the customer may still save a new choice; uploads and saves stop once the remaining is paid.

## Common rules

- Who may call `GET …/gallery`, `PUT …/selection` and `POST …/receive`: `customer` only. No token or a bad token: `401 UNAUTHENTICATED` `Bạn cần đăng nhập.`. Another role: `403 FORBIDDEN` `Bạn không có quyền thực hiện thao tác này.`.
- `{code}` matches `^GS-[0-9]{4,}$`; otherwise `400 VALIDATION_FAILED` with `details.fields.code` `Mã booking không đúng định dạng.`. No booking with that code: `404 NOT_FOUND` `Không tìm thấy booking này.`. Another customer's booking: `403 FORBIDDEN` `Bạn không có quyền thực hiện thao tác này.`, as in [payments.md](payments.md).
- Query parameters other than the mock-only `?mode=` are refused with `400`.
- A failed request changes nothing: no part of a choice is saved, no status moves.
- `500 INTERNAL` `Có lỗi xảy ra, vui lòng thử lại.` on an unexpected error, for the owner of a booking without an `editedPhotos` snapshot (*A booking without a snapshot*), and in mock `error` mode; `slow` answers after 2 s. In `empty` mode every list in a JSON answer is `[]`: the gallery object stays, with `previews`, `selection.photoIds` and `remainingPayments` empty, while `savedAt`, `locked` and the flags keep their real values. `empty` only changes the answer; nothing is saved, and no empty choice is ever stored to show a state.

## GET /api/bookings/{code}/gallery

Who may call it: `customer`, owner of the booking. Checked in the order of *Common rules*: token and role, `{code}`, the booking and its owner; then the snapshot: a booking without `editedPhotos` answers `500 INTERNAL` (*A booking without a snapshot*). Any status of her booking may be read *(Hằng's decision)*. `previews` is `[]` until a preview is uploaded, and `shootStatus`, `editStatus` are `null` only while the booking has no jobs, as in *The gallery object*; neither is decided by the date or time of the shoot. After `Đã hủy` or `Hoàn thành` everything is read-only (`PUT …/selection` and `POST …/receive` answer `409`) and the notices say why.

Success `200`: `{ "gallery": { … } }`.

## PUT /api/bookings/{code}/selection

Who may call it: `customer`, owner of the booking.

Request body (JSON): `{ "photoIds": [ … ], "notes"?: { "<selected photoId>": "<customer request>" } }`. It **replaces** the saved choice as a whole (PO 9). The customer may save again as often as she likes until a remaining payment succeeds. Only these two fields are accepted.

`notes` is optional, belongs to this saved customer selection, and maps selected photo IDs to strings of at most 500 characters. Notes are trimmed; blank notes are removed. When omitted, retain existing notes only for retained photo IDs. When supplied, it replaces all notes; `{}` clears them. A note for a nonselected/foreign ID or a wrong type fails the entire save with `400 VALIDATION_FAILED`; no selection or note is changed. `details.fields` uses `notes` (`Ghi chú chưa hợp lệ.`) or `notes.<photoId>` (`Chỉ ghi chú cho ảnh đang chọn.` or `Ghi chú tối đa 500 ký tự.`). The same ownership, booking-status and paid-remaining lock applies to notes. Do not add a note endpoint that bypasses that lock.

The gallery and assigned staff detail return `selection.notes` only when at least one nonblank note is saved; otherwise the optional field is absent, preserving old responses. It is a copy of the customer's saved notes, not staff-editable metadata. The staff editing detail exposes each selected photo's note as read-only `editing.photos[].note`. No sample note is seeded or invented.

Checked in this order; the first failure answers and nothing is saved:

| # | Status | `code` | When | `message` |
| --- | --- | --- | --- | --- |
| 1 | 401, 403 | | Token and role | As in *Common rules* |
| 2 | 400 | `VALIDATION_FAILED` | `{code}` malformed | `Dữ liệu chưa hợp lệ.` |
| 3 | 404, 403 | | No such booking; another customer's | As in *Common rules* |
| 3a | 500 | `INTERNAL` | The booking has no `editedPhotos` snapshot, or not a positive integer (*A booking without a snapshot*). The previous choice stays as it was | `Có lỗi xảy ra, vui lòng thử lại.` |
| 4 | 409 | `INVALID_STATUS` | The booking is not `Đã đặt lịch` (waiting for the deposit, cancelled or completed) | `Chỉ chọn ảnh khi booking đang ở trạng thái Đã đặt lịch.` |
| 5 | 409 | `INVALID_STATUS` | The remaining is paid (PO 9, 28, 34). A live payment or a success received after its deadline (PO 35) does not lock the choice | `Bạn đã thanh toán 70%, danh sách ảnh đã khóa.` |
| 6 | 400 | `VALIDATION_FAILED` | The body is wrong, see the field messages | `Dữ liệu chưa hợp lệ.` |
| 7 | 422 | `PHOTO_LIMIT_EXCEEDED` | More distinct valid IDs than `photoLimit` (R5). `details`: `{ "limit": <photoLimit>, "chosen": <count> }` | `Gói này cho chọn tối đa <limit> ảnh, bạn đang chọn <count> ảnh.` |

Field messages in `details.fields`:

| Field | Case | Message |
| --- | --- | --- |
| `photoIds` | missing or not a list | `Chọn ảnh cần chỉnh.` |
| `photoIds` | empty list (PO 27) | `Chọn ít nhất 1 ảnh.` |
| `photoIds[n]` | not a string, or no preview of **this** booking has that ID (unknown, or another booking's) | `Ảnh này không thuộc booking của bạn.` |
| `photoIds[n]` | the same ID again, at its second and later places | `Mỗi ảnh chỉ chọn một lần.` |
| any other field | not in the contract | `Trường này không được hỗ trợ.` |

An unknown ID and another booking's ID get the same message, so the answer does not reveal which IDs exist.

Success `200`: `{ "gallery": { … } }` with the new `selection` (`savedAt` set) and, usually, `canPayRemaining` updated.

### Saving and paying at the same moment

The choice that is locked is the one **saved last before the server records the remaining as paid** (PO 28, 34), not the one on screen when the payment was created or opened. The server handles a save and the success of a remaining payment for the same booking one after the other, never interleaved:

- a save handled before the success is the locked choice;
- a save handled after it answers `409` (row 5) and changes nothing;
- a payment that is only `Chờ thanh toán` locks nothing;
- a success received at or after the payment's deadline, by the server's clocks of *Live, expired and paid*, locks nothing (PO 35): the choice stays changeable and no choice is frozen for it.

A remaining payment needs a saved choice to be created, and a later save always has 1 to `photoLimit` photos, so the locked choice is never empty.

## POST /api/bookings/{code}/receive

Who may call it: `customer`, owner of the booking. **Nhận ảnh**. No body (an empty body or `{}`; any field is refused with `Trường này không được hỗ trợ.`).

Checked in this order:

| # | Status | `code` | When | `message` |
| --- | --- | --- | --- | --- |
| 1–3 | | | As for `PUT …/selection` rows 1–3 | |
| 3a | 500 | `INTERNAL` | As for `PUT …/selection` row 3a. The booking and its conversation do not change | `Có lỗi xảy ra, vui lòng thử lại.` |
| 4 | 409 | `INVALID_STATUS` | The booking is `Hoàn thành` already *(Hằng's decision: a second press is refused, not repeated as a success)* | `Bạn đã nhận ảnh cho booking này.` |
| 5 | 409 | `INVALID_STATUS` | The booking is `Đã hủy` or still `Chờ cọc 30%` | `Booking này không thể nhận ảnh.` |
| 6 | 409 | `INVALID_STATUS` | The remaining is not paid (R6, PO 35) | `Bạn cần thanh toán 70% trước khi nhận ảnh.` |
| 7 | 409 | `INVALID_STATUS` | `finalFileUrl` is `null` (R6) | `Studio chưa gửi link ảnh cuối.` |

Admin can only set the final link once the remaining is paid and the edit job is `Hoàn thành` (PO 29, [bookings-admin.md](bookings-admin.md)), so rule 7 also covers an unfinished edit.

On success, in one step: the booking becomes `Hoàn thành` and its conversation becomes `Hoàn thành` (PO 4). Neither changes without the other. Payments, jobs and the locked choice do not change. `receiveNotice` for the same cases uses the same sentences.

Success `200`: `{ "gallery": { … } }` with `bookingStatus: "Hoàn thành"`, `canReceive: false`, `receiveNotice: "Bạn đã nhận ảnh cho booking này."`.

After that the conversation is read-only: a message the customer sends with its ID goes to her open thread or to a new one, as Vy confirmed ([conversations-customer.md](conversations-customer.md), *Messages sent from a `Hoàn thành` thread*).

## GET /api/previews/{photoId}

The only endpoint that returns preview bytes, for the customer's gallery and for the staff screens of [staff-jobs.md](staff-jobs.md). Previews are private photos of a booking. They are not the public `/catalogue/…` photos of [catalogue.md](catalogue.md): they always need `Authorization: Bearer`, never a token in the URL. A screen fetches the URL with the header and shows the result as an object URL.

Who may read a photo *(Hằng's decision)*. The check is the caller's assignment on the photo's booking, by job type; the `staff` role alone is not enough:

| Caller | May read | Why |
| --- | --- | --- |
| `customer` | Photos of her own booking | She chooses from them (F9) |
| `staff` assigned to the booking's `shoot` job | Yes | They uploaded them and check them on N3 (F8) |
| `staff` assigned to the booking's `edit` job | Yes | The edit job works on the chosen photos (PO 29). The editor learns which ones from the edit job's detail in [staff-jobs.md](staff-jobs.md) (`selection`, `selectedPhotos`), not from this customer API. For GS-1020 and GS-1024 this is the photographer anyway |
| `staff` assigned only to the `makeup` job, or not assigned | No | No job needs the photos |
| `admin` | No | No Admin screen in the current scope shows previews |
| `superadmin` | No | Never handles bookings |

Reading does not depend on the booking's status *(Hằng's decision)*: a cancelled or completed booking's previews stay readable by the same people. It does not depend on the booking's `editedPhotos` snapshot either: a booking without one keeps its previews readable (*A booking without a snapshot*).

Success `200`: the bytes of the file, with `Content-Type` `image/jpeg` or `image/png` (the type found from the first bytes at upload), `Content-Length`, `Cache-Control: private, no-store` *(Hằng's decision)* and `X-Content-Type-Options: nosniff`. Never JSON or base64. This is the only answer of the API that is not JSON ([README](README.md#base)).

Errors (JSON, the shared shape):

| Status | `code` | When | `message` |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No token or a bad token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | `admin` or `superadmin` | `Bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No such photo, **or** a customer or staff member who may not read it *(Hằng's decision: 404, not 403, so that photo IDs, which are easy to guess, do not reveal other bookings' photos; README allows this when said per endpoint)* | `Không tìm thấy ảnh này.` |
| 500 | `INTERNAL` | Unexpected error, mock `error` mode (never a missing `editedPhotos` snapshot) | `Có lỗi xảy ra, vui lòng thử lại.` |

Mock modes: `slow` delays the bytes; `error` answers the JSON `500`; `empty` does not change bytes.

### What the contract-check can and cannot check here

For an answer block that has no body, the contract-check compares only the status; a body in the answer becomes a note (a failure only with `--strict-values`). It does not compare headers or bytes. The success example below therefore shows the status and headers with no body, and is a check of the status only. The bytes, `Content-Type` and `Content-Length` of real JPEG and PNG previews, and every row of the access table, are checked by a separate HTTP test (see *Tests that read IDs and bytes*). The tool is not changed and is not asked to read images.

## Examples

**Order and data.** `gallery.md` is sent after `conversations-customer.md` and **before** `payments.md`, `reminders.md` and `staff-jobs.md`. At that point GS-1024 is still `Chờ cọc 30%` (its deposit is paid later, in `payments.md`) and has no jobs or previews. The examples use **GS-1020**, a historical booking of Linh agreed with Yến and Vy:

- `GS-1020` (`conv-linh-1020`): Linh, snapshot `Chân dung CV`, `pkg-chan-dung-cv`, total 690.000đ, deposit `pay-9005` 207.000đ `Đã thanh toán`, remaining 483.000đ not paid, no remaining payment; 17/10/2026; jobs `job-GS-1020-makeup` (Mai) and `job-GS-1020-shoot` (Tuấn) `Hoàn thành`, `job-GS-1020-edit` (Tuấn) `Chưa bắt đầu`; `editedPhotos` 10; **12 real previews `ph-GS-1020-001` to `ph-GS-1020-012`**; no choice saved; no final link.
- `GS-1022` belongs to the fixture customer An.
- `GS-1019` (`conv-phuc-1019`) is in the PA#4 seed (`server/db/seed/`) only, not in the PA#3 mock, and no example below reads it. It is Phúc's completed booking: snapshot `Chân dung CV`, `editedPhotos` 10, shoot 09:00–10:00 on 10/10/2026 with Tuấn; deposit `pay-9006` and remaining `pay-9007` (created 18:00, paid 18:01 on 11/10/2026) `Đã thanh toán`; jobs `Hoàn thành`; final link set; `Nhận ảnh` at 09:00 on 13/10/2026. It has **four previews `ph-GS-1019-001` to `ph-GS-1019-004`**, uploaded by Tuấn at 14:00, 14:01, 14:02 and 14:03 on 10/10/2026, and **one saved choice of three, `ph-GS-1019-002`, `ph-GS-1019-004`, `ph-GS-1019-001` in that order**, saved once at 10:30 on 11/10/2026, before `pay-9007` was created, so it is the locked choice; all three are `Đã xong`, with no report time and no hand-off ([staff-jobs.md](staff-jobs.md#detailed-photo-editing-approved-by-vy-2-december-2026)). Phúc's gallery answers `locked: true`, `payRemainingNotice` `Bạn đã thanh toán 70%.` and `receiveNotice` `Bạn đã nhận ảnh cho booking này.`; `PUT …/selection` answers `409` row 4 (the booking is `Hoàn thành`) and changes nothing. The four files are reused seed illustrations, the bytes of `ph-GS-1020-005` to `ph-GS-1020-008` in `mock/data/previews/`, stored under names of their own; they are not photos of Phúc.

**What is on the branch.** GS-1020, `conv-linh-1020`, `pay-9005`, the job statuses and the sent reminder came with Yến's loader (merged in `0ca5392`), and the job IDs with `5527f13`. The 12 previews of GS-1020 (`1e3979b`) and the shared store with its seed, where GS-1020 has no saved choice and GS-1022 has `ph-GS-1022-003`, `ph-GS-1022-001` locked by its paid remaining (#25, `97ad374`), and GS-1020's `editedPhotos` 10 (#16, `5d178f3`) are on the branch since `47742a5`; `GET /api/previews/{photoId}` is implemented, and the handlers of `GET …/gallery`, `PUT …/selection` and `POST …/receive` are in `mock/gallery.mjs`, with `readyForRemaining` reading the saved choice since #29 (`442a640`).

The examples save a choice for GS-1020 and change nothing else: no payment, no booking status, no job, no reminder. GS-1024 is only read. `payments.md`, `reminders.md` and `staff-jobs.md`, sent later, see GS-1024 as before; for GS-1020 they see a saved choice and still no remaining payment, so its edit job stays locked in `staff-jobs.md` (rule 9) and no reminder changes.

Linh opens the gallery of GS-1020. Twelve previews, no choice yet, so the 70% cannot be paid:

```http
GET /api/bookings/GS-1020/gallery HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1020", "bookingStatus": "Đã đặt lịch", "packageId": "pkg-chan-dung-cv", "package": "Chân dung CV", "photoLimit": 10,
  "previews": [ { "photoId": "ph-GS-1020-001", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-001", "alt": "…", "uploadedAt": "…" }, … ],
  "selection": { "photoIds": [], "savedAt": null, "locked": false },
  "shootStatus": "Hoàn thành", "editStatus": "Chưa bắt đầu", "remaining": 483000, "remainingPayments": [],
  "canPayRemaining": false, "payRemainingNotice": "Hãy lưu danh sách ảnh chọn trước khi thanh toán 70%.",
  "finalFileUrl": null, "canReceive": false, "receiveNotice": "Bạn cần thanh toán 70% trước khi nhận ảnh." } }
```

No token:

```http
GET /api/bookings/GS-1020/gallery HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

Staff use their job screens, not the customer gallery:

```http
GET /api/bookings/GS-1020/gallery HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Another customer's booking:

```http
GET /api/bookings/GS-1022/gallery HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

A booking that does not exist:

```http
GET /api/bookings/GS-9999/gallery HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy booking này." } }
```

GS-1024 is still waiting for its deposit: its gallery is empty and nothing can be done yet:

```http
GET /api/bookings/GS-1024/gallery HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1024", "bookingStatus": "Chờ cọc 30%", "previews": [], "selection": { "photoIds": [], "savedAt": null, "locked": false }, "shootStatus": null, "editStatus": null, "canPayRemaining": false, "payRemainingNotice": "Booking chưa được xác nhận.", "canReceive": false, … } }
```

…and no choice can be saved for it:

```http
PUT /api/bookings/GS-1024/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001"] }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Chỉ chọn ảnh khi booking đang ở trạng thái Đã đặt lịch." } }
```

An empty choice is refused (PO 27):

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": [] }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "photoIds": "Chọn ít nhất 1 ảnh." } } } }
```

A photo twice, an ID that does not exist, and a photo of another booking are refused one by one, and nothing is saved:

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001", "ph-GS-1020-001", "ph-GS-1020-099", "ph-GS-1022-001"] }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "photoIds[1]": "Mỗi ảnh chỉ chọn một lần.", "photoIds[2]": "Ảnh này không thuộc booking của bạn.", "photoIds[3]": "Ảnh này không thuộc booking của bạn." } } } }
```

Eleven photos for a package of ten (R5):

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001", "ph-GS-1020-002", "ph-GS-1020-003", "ph-GS-1020-004", "ph-GS-1020-005", "ph-GS-1020-006", "ph-GS-1020-007", "ph-GS-1020-008", "ph-GS-1020-009", "ph-GS-1020-010", "ph-GS-1020-011"] }
```

```http
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/json

{ "error": { "code": "PHOTO_LIMIT_EXCEEDED", "message": "Gói này cho chọn tối đa 10 ảnh, bạn đang chọn 11 ảnh.", "details": { "limit": 10, "chosen": 11 } } }
```

Exactly ten is accepted. The shoot job is `Hoàn thành` and the deposit paid, so the 70% can now be paid:

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-001", "ph-GS-1020-002", "ph-GS-1020-003", "ph-GS-1020-004", "ph-GS-1020-005", "ph-GS-1020-006", "ph-GS-1020-007", "ph-GS-1020-008", "ph-GS-1020-009", "ph-GS-1020-010"] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1020", "selection": { "photoIds": ["ph-GS-1020-001", "ph-GS-1020-002", "ph-GS-1020-003", "ph-GS-1020-004", "ph-GS-1020-005", "ph-GS-1020-006", "ph-GS-1020-007", "ph-GS-1020-008", "ph-GS-1020-009", "ph-GS-1020-010"], "savedAt": "…", "locked": false }, "canPayRemaining": true, "payRemainingNotice": null, "remaining": 483000, … } }
```

She changes her mind and saves three; the whole choice is replaced:

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-012", "ph-GS-1020-004", "ph-GS-1020-007"] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1020", "selection": { "photoIds": ["ph-GS-1020-012", "ph-GS-1020-004", "ph-GS-1020-007"], "savedAt": "…", "locked": false }, "canPayRemaining": true, … } }
```

`Nhận ảnh` before paying the 70% is refused:

```http
POST /api/bookings/GS-1020/receive HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Bạn cần thanh toán 70% trước khi nhận ảnh." } }
```

Linh's own preview. The status is checked; the bytes and headers are checked by the HTTP test:

```http
GET /api/previews/ph-GS-1020-001 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/jpeg
Cache-Control: private, no-store
```

Without a token the photo is not served:

```http
GET /api/previews/ph-GS-1020-001 HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

Mai only did the make-up of GS-1020, so for her the photo does not exist:

```http
GET /api/previews/ph-GS-1020-001 HTTP/1.1
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy ảnh này." } }
```

An Admin has no preview screen:

```http
GET /api/previews/ph-GS-1020-001 HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

### Tests that read IDs and bytes

Not static examples, because they need a payment ID, a deadline or bytes from an answer, or would change GS-1020 for the files sent later. Each starts its own fresh mock:

1. **Pay and lock.** Save a choice on GS-1020; `POST /api/payments` `remaining` and read `id` and `redirectUrl`; save another choice while it is `Chờ thanh toán` (accepted); start a second remaining payment, let the first fail and save once more (accepted, the second is still pending); send `success` for the second; check `selection.locked` and that the locked choice is the last saved one; a later `PUT` answers `409` and changes nothing.
2. **Save and pay close together.** Send a save and the payment result without waiting for each other, many times; the locked choice is always the one the server handled last before the success, and a refused save left no trace.
3. **Edit, link, `Nhận ảnh`.** After the payment, Tuấn sets the edit job `Đang làm` then `Hoàn thành` ([staff-jobs.md](staff-jobs.md)); Thảo sets the final link ([bookings-admin.md](bookings-admin.md)); `receive` answers `200`; the booking and `conv-linh-1020` are both `Hoàn thành`; a second `receive` answers `409`; setting the final link while the edit job is not `Hoàn thành` answers `409`.
4. **Bytes and access.** For a JPEG and a PNG preview: the bytes equal the stored file and `Content-Type` matches; Linh and Tuấn get `200`; Mai and an unrelated customer get `404`; Thảo `403`; no token `401`; the token in a query string is not accepted.
5. **Limits 10/11, 30/31 and 60/61.** GS-1020 has 12 previews and a limit of 10, so it covers only 10/11. The limits come from each booking's `editedPhotos` snapshot; the test also changes the catalogue's `editedPhotos` after the booking is created and checks that `photoLimit` does not move. The test needs a Premium booking with at least 31 previews and a class booking with at least 61; it creates them in its own mock (for example by uploading through `staff-jobs.md` after confirming a booking, as the Admin tests do), never in the shared seed used by the examples.
6. **Modes.** `empty` keeps the gallery object with empty lists; `error` answers `500` on all four endpoints.
7. **A booking without a snapshot.** In a mock of its own, a booking of Linh with previews and a saved choice has its `editedPhotos` removed (and, separately, set to `0`) in memory, never in the shared seed: `GET …/gallery`, `PUT …/selection` with a valid body and with a wrong one, and `POST …/receive` each answer `500 INTERNAL`; the saved choice, its `savedAt`, the booking status and the conversation are unchanged; another customer still gets `403` and no token `401`; `GET /api/previews/{photoId}` still answers `200` for Linh.
8. **Deadlines and late results (PO 34, 35).** On the server, with the clocks of *Live, expired and paid* moved by the test (the business clock, and the receipt clock of a gateway attempt), never the machine clock or the client's: a remaining payment still `Chờ thanh toán` after its `expiresAt` locks nothing and the customer may save again; a success received after the deadline, once [payments.md](payments.md) records it, leaves `locked` `false`, refuses `Nhận ảnh` (`409`, row 6) and lets a new remaining payment be created; a success received before the deadline locks the choice saved last before it.

## Dependencies

Already on the branch:

- Yến's loader with GS-1020, `conv-linh-1020`, `pay-9005`, job statuses and the sent reminder, and the Admin offer using `pricing` and `price` (merged in `0ca5392`); the `jobId` field ([staff-jobs.md](staff-jobs.md#job-ids), merged in `5527f13`).
- Yến's `editedPhotos` snapshot in the proposal and booking contracts (`86e89e1`), the proposal and booking code and the seed (`45309f8`), from her branch at `a7d9df7` through #16 (`5d178f3`), merged here in `47742a5` (*The money and the limit*). A booking without it is handled by this file (*A booking without a snapshot*), as [bookings-admin.md](bookings-admin.md) says.
- The preview store `mock/previews.mjs` with its seed (#25, `97ad374`): the 12 previews of GS-1020 without a choice (`1e3979b`) and the three of GS-1022 with a saved choice, one choice record read by this gallery and by the edit job's detail in [staff-jobs.md](staff-jobs.md); merged here in `47742a5`. `GET /api/previews/{photoId}` is implemented.
- The shared helper `readyForRemaining` in `mock/payment-rules.mjs` (Vy), reading the saved choice since #29 (`82535e5`, merged here in `442a640`).
- The handlers of `GET …/gallery`, `PUT …/selection` and `POST …/receive` (Hằng, `mock/gallery.mjs`), on the shared store, bookings, jobs and payments.

Still to do:

| Who | What |
| --- | --- |
| Vy | The remaining-payment success and a save are handled one after the other, as in *Saving and paying at the same moment* (in the mock both handlers are synchronous); `bookings-customer.md` will use the same `/api/bookings/{code}` prefix |
| Vy | PO 35 in [payments.md](payments.md) and the schema: how a verified success received after the deadline is stored (amount, `nhận sau hạn`) so that it is never read as paid. Until then the shared `bookingFacts().remainingPaid` (`server/src/services/transitions.js`) reads any `Đã thanh toán` remaining payment as paid; it needs the same "received before `expiresAt`" condition as *Live, expired and paid* |

## Design decisions

Decided by Hằng for this contract on 27/11/2026; not PO decisions and not teammates' confirmations:

1. The customer reads the gallery of her own booking in any status; it is read-only once the booking is `Đã hủy` or `Hoàn thành`.
2. A second `Nhận ảnh` answers `409`, not a repeated success.
3. Preview bytes may be read by the owning customer and by the staff assigned to the booking's `shoot` or `edit` job; not by staff assigned only to `makeup`, other staff, Admin or superadmin, in the current scope.
4. A preview a customer or staff member may not read answers `404`, like a missing one; Admin and superadmin get `403` from the role check.
5. Preview access does not depend on the booking's status; it stays the same after cancellation or completion.
6. Preview bytes need `Authorization: Bearer` and answer `Cache-Control: private, no-store`; there is no second bytes endpoint and no token in a URL.
7. `photoIds[n]` field keys, and one message for unknown and other bookings' IDs.
8. *(29/11/2026)* For the owner, a booking without a valid `editedPhotos` snapshot answers `500 INTERNAL` on `GET …/gallery`, `PUT …/selection` and `POST …/receive`, checked right after the booking and its owner, and changes nothing; preview bytes do not depend on it.

The `editedPhotos` snapshot itself is not one of these: it is Yến's confirmed design (*The money and the limit*). Decision 8 is how this file handles its absence, the part [bookings-admin.md](bookings-admin.md) leaves to it.

## Customer editing notes example

Save a request on one of the same three selected photos. No staff-created note is sent to the customer.

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-012", "ph-GS-1020-004", "ph-GS-1020-007"], "notes": { "ph-GS-1020-012": "Làm mịn da nhẹ, giữ tông tự nhiên." } }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1020", "selection": { "photoIds": ["ph-GS-1020-012", "ph-GS-1020-004", "ph-GS-1020-007"], "notes": { "ph-GS-1020-012": "Làm mịn da nhẹ, giữ tông tự nhiên." }, … }, … } }
```

## Changes

- 2026-12-19: Seed data only. GS-1019, Phúc's completed booking added to the PA#4 seed on 2026-12-18, was paid and received with an empty gallery, and its edit job was `Hoàn thành` with 0 photos. The seed now gives it four previews and one choice of three, saved before `pay-9007` and locked by it, all `Đã xong` (*Examples*, the GS-1019 item). GS-1020 and GS-1022 keep their previews and choices. No rule, field, permission, error, schema or `http` example changes, and the PA#3 mock is unchanged.

- 2026-12-10: Clarify Vy's approved read-time/post-booking-lock actual-time capture and validated server-stored VNPay URL fallback for unbackfilled legacy attempts. Payment DTO fields and executable HTTP examples are unchanged; settlement still uses the verified receipt time captured before its transaction and locks.

- 2026-12-09: PO 37 (Vy's payment contract commit `eb6aa4d`, not yet merged into this branch). The `canPayRemaining` field and *When the 70% can be paid* now say it is the step condition, not every check of `POST /api/payments`. Removed the sentence that a pending remaining payment allows another attempt. A live attempt is resumed by its ID through `/thanh-toan-thu/{id}`, and a `409` shows its message, with a resume link for the PO 37 conflict. *Live, expired and paid*, selection and test plan 8 no longer say that every Express deadline is on the `APP_NOW` clock: a real gateway attempt has its actual gateway deadline and the receipt clock of `payments.md`. *Live, expired and paid* also says how a read decides expiry: a seed or legacy attempt by its business deadline, a real gateway attempt by its stored gateway deadline against the actual time, at every gallery read and staff lock check without waiting for another request, and never by recording a receipt, which only the confirmation endpoints do. Fields, values, messages, endpoints and `http` examples unchanged.

- 2026-12-09: The *Customer editing notes example* request sends `Authorization: Bearer {{token:linh}}` instead of the literal `token-u-linh`, as `AGENTS.md` §4.6 requires; the literal is the PA#3 mock token form and Express answered it `401`. Request body, expected response, endpoint and semantics unchanged.

- 2026-12-08: PO 34 and 35. New *Live, expired and paid*, pointing to the shared definitions of `staff-jobs.md`: deadlines are compared with the server's clock (`APP_NOW` when set), and a success received after its deadline is not paid, so it locks no choice, does not allow `Nhận ảnh` and lets a new remaining payment be created. `locked`, `canPayRemaining` condition 3, selection row 5, *Saving and paying at the same moment* and `Nhận ảnh` row 6 read "paid" from it; condition 4 notes that the 70% locks again if the shoot job leaves `Hoàn thành`; the pending-payment note names the make-up job too, with the renamed `staff-jobs.md` anchor. Test plan 8 and a Vy dependency (PO 35 storage, `bookingFacts().remainingPaid`) added. Endpoints, fields, messages and `http` examples unchanged. No server code yet.
- 2026-12-02: Vy corrected the Figma note meaning to the customer's editing request. Add optional per-selected-photo notes to the existing selection save/read flow, shared with the assigned editor and locked with the paid selection. Staff cannot edit customer notes.

- 2026-11-27: first version, four endpoints. No mock handler or front-end code calls them yet.
- 2026-11-27: review with `staff-jobs.md`. The photo limit read from the catalogue is marked as an unsettled draft with its risk for old and locked bookings, and an `editedPhotos` snapshot is proposed to Yến; the preview access table says the check is per assignment and job type and points the editor to the edit job's detail in `staff-jobs.md`; `expiresAt` dropped from the list of what Vy still has to add, now that `payments.md` has it. Endpoints and examples unchanged. No mock handler or front-end code calls them yet.
- 2026-11-27: the note on pending remaining payments points to the shoot lock confirmed by Vy in `staff-jobs.md` (no open details left there) and says that uploads and saves continue while a payment is pending and stop at its success; the *Pay and lock* test plan covers two remaining payments. Endpoints, rules and examples unchanged. No mock handler or front-end code calls them yet.
- 2026-11-27: final review after the GS-1020 and job ID merges (`0ca5392`, `5527f13`). `photoLimit` is the booking's `editedPhotos` snapshot, taken by the proposal and copied from the accepted proposal as Yến confirmed; the draft that read today's catalogue, its risk note and *Decisions for review* 7 are gone, with no catalogue fallback; what a booking without the snapshot answers is left to agree with Yến. The draft choices Hằng approved (reading in any status, second `Nhận ảnh` `409`, preview access by `shoot`/`edit` assignment and after cancellation or completion, `404` for callers who may not read, `private, no-store`, `photoIds[n]`) are now *Design decisions* marked *(Hằng's decision)*. `readyForRemaining` is named as the existing helper that still reads `photosChosen`; *Dependencies* lists what is on the branch and what is still to implement; the note on later messages points to the confirmed routing of `conversations-customer.md`. Endpoints, fields and examples unchanged. No mock handler or front-end code calls them yet.
- 2026-11-27: `previews` and the job statuses no longer depend on whether the shoot has taken place. `previews` is `[]` until a preview is uploaded; `shootStatus` and `editStatus` are `null` only while the booking has no jobs (still `Chờ cọc 30%`, or cancelled before that) and otherwise the actual job status, also after `Đã hủy` or `Hoàn thành`. The intro and one example sentence say the same. Other rules, endpoints and examples unchanged; the answer for a booking without `editedPhotos` is still to agree with Yến. No mock handler or front-end code calls them yet.
- 2026-11-29: the `editedPhotos` snapshot is implemented by Yến (`86e89e1`, `45309f8`, #16) and merged into this branch with the preview store of #25 (`47742a5`); the "not implemented yet" note is replaced by those sources and what a fresh mock answered. New *A booking without a snapshot*: for the owner, a missing or invalid `editedPhotos` answers `500 INTERNAL` `Có lỗi xảy ra, vui lòng thử lại.` on the gallery, the selection and `Nhận ảnh`, checked after the token, role, code, booking and owner and before every other rule, writing nothing; `GET /api/previews/{photoId}` does not depend on it (design decision 8). Rows 3a in the selection and `Nhận ảnh` tables, the order in the gallery section, the `500` line of *Common rules*, test plan 5 (now 10/11 as well) and 7, *What is on the branch* and *Dependencies* follow. Other rules, fields and `http` examples unchanged. `GET /api/previews/{photoId}` is the only endpoint of this file with a mock handler; no front-end code calls any of them yet.
- 2026-11-29: Vy's #29 is merged (`82535e5`, into this branch in `442a640`): `readyForRemaining` reads the saved choice, so *When the 70% can be paid* no longer says it reads `photosChosen`; *What is on the branch* and *Dependencies* list #29 and the gallery handlers of `mock/gallery.mjs` as done. Rules, fields and `http` examples unchanged. No front-end code calls the endpoints yet.
