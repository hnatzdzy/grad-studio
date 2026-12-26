# Staff jobs — Assigned work, job status and preview upload (F8)

Owner: Hằng (contract and mock). Vy builds the staff screens N1–N3 on it. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts): `mai` (make-up) and `tuan` (photographer and editor).

A staff member sees the jobs assigned to them (when, where, what), changes a job's status, and, for a shoot job, adds preview photos to the booking. The jobs are the ones Admin creates in [bookings-admin.md](bookings-admin.md): when a booking becomes `Đã đặt lịch`, one job per entry of its `assignments` (`makeup`, `shoot`, `edit`) is created for that person (PO 29). This file reads and updates those same records; it keeps no copy of the jobs, the booking or the payments.

| Method and path | Screen | What it does |
| --- | --- | --- |
| `GET /api/staff/jobs` | N1 Việc của tôi | The caller's jobs |
| `GET /api/staff/jobs/{jobId}` | N2 Chi tiết việc | One job with `previews`, `selection` and `selectedPhotos` as in *The job object*: the booking's previews for a shoot job, the customer's saved choice and its photos for an edit job, `null` where they do not apply |
| `PATCH /api/staff/jobs/{jobId}` | N2 | Change the job's status |
| `POST /api/staff/jobs/{jobId}/photos` | N3 Đăng ảnh xem trước | Add one preview photo to the booking of a shoot job |
| `PATCH /api/staff/jobs/{jobId}/editing` | N2, edit job | Change the editing state of the chosen photos and the due date (*Detailed photo editing*) |
| `POST /api/staff/jobs/{jobId}/editing/report` | N2, edit job | Report the editing done, with the optional hand-off link (*Detailed photo editing*) |

No paging, filter or calendar endpoint: none is decided, and a staff member's list is short.

Sources: PO 2, 3, 11, 26, 28, 29, 34, 35 in [`docs/team/PO-DECISIONS.md`](../team/PO-DECISIONS.md); [bookings-admin.md](bookings-admin.md) for jobs, cancellation and the final link; [payments.md](payments.md) for payment statuses and deadlines. Confirmations passed on by Hằng on 27/11/2026 and not yet written in those files are marked *(confirmed by Vy)*: the job ID format, the pending-payment shoot lock and when it ends, and uploads during a pending payment. The `jobId` field is Yến's handover, merged into this branch in `5527f13`. Design choices that no PO decision or teammate makes were decided by Hằng for this contract on 27/11/2026 and are marked *(Hằng's decision)*; they are not PO decisions.

## Remaining payments: live, expired and paid (PO 34, 35)

Every lock of this file that depends on the remaining 70% reads the booking's remaining payments ([payments.md](payments.md)) with these three definitions. [gallery.md](gallery.md) uses the same ones.

- **Deadlines.** Only the server decides them, never the client's clock. [payments.md](payments.md) gives each attempt one of two deadlines:
  - an attempt with no real gateway link (the seed's attempts and legacy ones): its business deadline, `expiresAt`, compared with the business clock (`APP_NOW` when it is set, otherwise the real time, [AGENTS.md](../../AGENTS.md) §6);
  - an attempt opened at a real sandbox gateway: the gateway deadline stored when it was created, which is the `expiresAt` it is served with (actual time, not a time on the `APP_NOW` clock), compared with the actual current time.
- **Live.** A remaining payment is live while its status is `Chờ thanh toán` and no expiry condition of [payments.md](payments.md) has been reached. At its deadline exactly, and after it, a payment that is still `Chờ thanh toán` counts as `Thất bại` (PO 20, [payments.md](payments.md)): it no longer locks anything. No gateway callback or outcome is waited for.
- **Decided at every read and check.** Every job read and every check of a status change decides expiry by itself at that moment. It does not need a confirmation, `GET /api/payments/{id}` or a booking read to run first. Reading or checking never records a late receipt; only the confirmation endpoints of [payments.md](payments.md) handle a verified result and its receipt.
- **Actual-time capture and legacy VNPay (Vy's clarification, 10 December 2026).** A locking operation captures actual time after acquiring the booking lock, before checking a pending payment and changing the job; a read-only operation captures it when checking the data. Business deadlines still use the business clock. A VNPay attempt without a persisted gateway-deadline column but with a trusted checkout URL previously stored by the server uses the URL deadline through the same validation and expiry rules as [payments.md](payments.md). It is not an attempt without a gateway link. Malformed or untrusted URLs supply no gateway deadline. Reads do not backfill or rewrite the payment. This is compatibility with a historical data shape, not a claim that such rows have been found in a deployed database. Settlement still uses the verified receipt time captured before its transaction and locks.
- **Effective live deadline.** The deadline named by rule 7 is each live attempt's gateway deadline (persisted or recovered from a trusted stored VNPay URL), falling back to its stored `expiresAt` when no gateway deadline exists. The hold names the latest of these deadlines, in `+07:00`, matching the pending-attempt refusal in [payments.md](payments.md). For current gateway attempts it equals the payment's served `expiresAt`. For an unbackfilled legacy VNPay attempt the URL deadline can differ from that stored field: the rule 7 message and `details.expiresAt` name the effective deadline, while payment objects keep their stored `expiresAt`. No response field is added.
- **Paid.** The remaining counts as paid when one remaining payment of the booking is `Đã thanh toán` **and** the server received its verified result before that payment's `expiresAt` (PO 35). The moment it is recorded is the moment the locks of PO 34 start.
- **Received after the deadline (PO 35).** A verified success that reaches the server at or after the payment's `expiresAt` does not count as paid for any rule here or in [gallery.md](gallery.md). It does not lock the shoot or make-up job, does not let the edit job start, does not stop uploads and does not lock the photo choice. The money and the `nhận sau hạn` label are kept for the Admin's reconciliation by [payments.md](payments.md) (Vy) and refunded outside GradStudio. How that payment is stored is not decided by this file.

In the tables below, "the remaining is paid" and "`Đã thanh toán`" for the remaining always mean **paid** as defined here.

## Optional makeup (PO 32)

A confirmed booking has one job per accepted assignment. A booking without included or selected makeup has only shoot and edit; there is no placeholder makeup job, assignment or makeup calendar clash. A booking with makeup keeps all three jobs. Existing job IDs, status and payment locks are unchanged.

## Job IDs

`jobId` is `job-<booking code>-<type>`, for example `job-GS-1024-shoot`. A booking has at most one job of each type, so the ID is unique and stable, also after a schedule change or a cancellation. It matches `^job-GS-[0-9]{4,}-(makeup|shoot|edit)$`; any other value is an unknown job.

The format was agreed by Vy *(confirmed by Vy)*. The field `jobId` is set by Yến's code *(handed over by Yến, `5527f13`)*: `assignJobs` in `mock/bookings-admin.mjs` creates every job with it, both when the loader reads a seeded booking that is `Đã đặt lịch` (GS-1020, GS-1022) and when a booking becomes `Đã đặt lịch` through a deposit or a retained deposit. A schedule change only moves `start` and `end`, and a cancellation only locks the jobs, so neither changes the ID. Admin answers do not show jobs (`publicBooking` leaves `jobs` out), so only this file exposes `jobId`.

## The job object

Fields marked *existing* are already in the mock's job records (`mock/bookings-admin.mjs`); the others are new in this contract and are read from the booking when answering. Customer contact details and payment records are not part of it.

| Field | Type | Origin | Meaning |
| --- | --- | --- | --- |
| `jobId` | string | existing | See *Job IDs* |
| `bookingCode` | string | existing | For example `GS-1024` |
| `type` | string | existing | `makeup`, `shoot` or `edit` |
| `status` | string | existing | `Chưa bắt đầu`, `Đang làm` or `Hoàn thành` (PO 2) |
| `start`, `end` | string or `null` | existing | The milestone of this person in the booking, ISO 8601 with `+07:00`. `null` for `edit`, which has no appointment |
| `rooms` | list | new | The rooms of that milestone: `{ "resource": "room:phong-b", "name": "Phòng B" }`. `[]` for `edit` and for a milestone without a room |
| `bookingStatus` | string | new | `Đã đặt lịch`, `Hoàn thành` or `Đã hủy` |
| `customerName` | string | new | The customer's display name, so the staff member knows whom they work for. No e-mail or phone |
| `shootType`, `package` | string | new | Copied from the booking |
| `extras` | list of strings | new | The booking's extras, for example `["Trang điểm"]` |
| `readOnly` | boolean | existing | `true` when the job is locked as a whole (rules 5, 6 and 8 of *Changing the status*): no request may set its status, not even to the current one |
| `notice` | string or `null` | existing | Why the job, or some change of it, is refused now, in Vietnamese: the sentence of the matching `409` below. `null` when every other status is allowed |
| `allowedStatuses` | list of strings | new | The other statuses this job may be set to now. Always `[]` when `readOnly`; it can also be `[]` when the job is not locked as a whole but rule 7 or 9 refuses every change (for example a shoot or make-up job `Hoàn thành` while a remaining payment is live: `readOnly` `false`, `notice` the rule 7 sentence, `allowedStatuses` `[]`) |

`readOnly`, `notice` and `allowedStatuses` are worked out from the rules of *Changing the status* each time the job is read; they are not stored decisions.

The detail adds three fields; each is `null` for the job types it does not concern:

| Field | Type | Meaning |
| --- | --- | --- |
| `previews` | object for `shoot`, else `null` | `canUpload` (boolean), `notice` (string or `null`: why an upload is refused now, the same sentence as the matching error of the upload) and `photos` (list of Preview photo, oldest first) |
| `selection` | object for `edit`, else `null` | The customer's saved photo choice: **the same object and the same record** as `selection` in [gallery.md](gallery.md), with `photoIds`, `savedAt` and `locked` *(Hằng's decision)* |
| `selectedPhotos` | list for `edit`, else `null` | The Preview photo of each ID in `selection.photoIds`, in the saved order, so the editor can open them with `GET /api/previews/{photoId}` *(Hằng's decision)* |

### What the editor sees *(Hằng's decision)*

The edit job needs to know which photos to edit (PO 29: editing starts once the choice is saved and the remaining is paid). The edit job's detail gives exactly that, read from the same saved choice as the customer's gallery: no copy of the choice, no second photo endpoint, and no new endpoint, because `GET /api/staff/jobs/{jobId}` already answers the edit job. The editor does not get the customer's gallery endpoint, the booking's payments, the amounts or any contact detail; `locked` is the only thing it tells about payment.

| State of the choice | `selection` | `selectedPhotos` | `notice` of the edit job, when nothing else applies |
| --- | --- | --- | --- |
| Not saved | `photoIds: []`, `savedAt: null`, `locked: false` | `[]` | `Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.` |
| Saved, still changeable (remaining not paid) | the saved IDs, `savedAt`, `locked: false` | those photos | the same sentence |
| Locked (the remaining is paid, PO 28, 34) | the locked IDs, `savedAt`, `locked: true` | those photos | `null`, until the final link locks the job (rule 8) |

The editor sees the saved choice from the moment the edit job exists (the booking is `Đã đặt lịch`), also before it is locked, and, read-only, after the booking is cancelled or completed. Showing a choice that may still change lets the editor prepare; they still cannot start (rule 9) until the choice is saved and the remaining is paid.

In mock `empty` mode `selection.photoIds` and `selectedPhotos` are `[]` while `savedAt` and `locked` keep their real values (README).

### Preview photo

| Field | Type | Meaning |
| --- | --- | --- |
| `photoId` | string | Assigned by the server: `ph-<booking code>-<nnn>`, a three-digit number counted per booking from `001` *(Hằng's decision)* |
| `bookingCode` | string | The booking the photo belongs to |
| `url` | string | `/api/previews/<photoId>`, see *Photo bytes* |
| `alt` | string | Written by the server: `Ảnh xem trước <nnn> của booking <code>` *(Hằng's decision)*. The upload has no `alt` field, so no free text is stored with the file |
| `uploadedAt` | string | ISO 8601 with `+07:00` |

### Photo bytes

The bytes of a preview are served only by `GET /api/previews/{photoId}` in [gallery.md](gallery.md#get-apipreviewsphotoid), for the customer's gallery and for these staff screens; there is no second bytes endpoint. The token goes in `Authorization: Bearer`, never in the URL, and previews are never public like the `/catalogue/…` photos: the screen fetches the URL with the header and shows the result as an object URL.

Who may read a photo is decided there, by the caller's assignment on **that** booking, not by the `staff` role alone *(Hằng's decision)*: the owning customer; the staff of the booking's `shoot` job (they upload and check previews on N3) and of its `edit` job (they open the chosen photos, see *What the editor sees*). Not the staff of the `makeup` job only, not other staff (`404`, like a missing photo), and not Admin or superadmin (`403`) in the current scope. The same people keep access after the booking is cancelled or completed.

## Common rules

- Who may call: `staff` only. No token or a bad token: `401 UNAUTHENTICATED` `Bạn cần đăng nhập.`. Another role, Admin included: `403 FORBIDDEN` `Bạn không có quyền thực hiện thao tác này.`.
- A job is the caller's only when its `assigneeId` is the caller. Being a `staff` user is not enough. A job of someone else: `403 FORBIDDEN` `Bạn không có quyền thực hiện thao tác này.` (as `payments.md` does for another customer's booking). An unknown `jobId`: `404 NOT_FOUND` `Không tìm thấy việc này.`.
- Query parameters other than the mock-only `?mode=` are refused with `400 VALIDATION_FAILED`.
- A failed request changes nothing: no status, no photo, no file kept.
- `500 INTERNAL` `Có lỗi xảy ra, vui lòng thử lại.` for an unexpected error and in mock `error` mode. Mock `slow` answers after 2 s. In mock `empty` mode every list becomes `[]` (README): the list answers `{ "jobs": [] }`, and a detail keeps its object with `rooms`, `extras`, `allowedStatuses` and `previews.photos` empty, so the screen offers no status change in that mode.

## GET /api/staff/jobs

Who may call it: `staff`. The caller's jobs, cancelled bookings included (PO 26), none of anyone else.

Success `200`: `{ "jobs": [ … ] }`, job objects without the detail fields `previews`, `selection` and `selectedPhotos`. Jobs with a `start` come first, earliest first; then the `edit` jobs by booking code; ties by `jobId`. `[]` when there are none.

## GET /api/staff/jobs/{jobId}

Who may call it: `staff`, the job's assignee.

Success `200`: `{ "job": { … } }`, the job object with the detail fields `previews`, `selection` and `selectedPhotos` as defined in *The job object*; each is `null` for the job types it does not concern.

## PATCH /api/staff/jobs/{jobId}

Who may call it: `staff`, the job's assignee.

Request body (JSON), exactly `{ "status": "…" }` with one of the three statuses. Any order of statuses is allowed, also `Chưa bắt đầu` straight to `Hoàn thành` and back from `Hoàn thành` (PO 26), unless a rule below stops it.

**Naming the current status.** Rules 1 to 6 and 8 apply to every request, also one that names the status the job already has: a missing token, another role, a bad body, an unknown or foreign job, a cancelled booking and a job locked as a whole are refused as usual. Rules 7 and 9 only stop a **change** of status, so they do not apply when the named status is the current one. A request that passes rules 1 to 6 and 8 and names the current status answers `200` with the job unchanged *(Hằng's decision)*. For example, while a remaining payment is pending, `Hoàn thành` on a shoot job that is already `Hoàn thành` answers `200`; the same request on GS-1022's shoot job, locked because the remaining is paid, answers `409`.

A job's status never changes the booking's status (PO 2). A shoot job moved away from `Hoàn thành` while the remaining is unpaid makes the remaining payment unavailable again (PO 11, 26, 34), because [payments.md](payments.md) reads the shoot job when the customer asks to pay.

### Changing the status: checked in this order

| # | Status | `code` | When | `message` |
| --- | --- | --- | --- | --- |
| 1 | 401, 403 | | Token and role | As in *Common rules* |
| 2 | 400 | `VALIDATION_FAILED` | `status` missing or not one of the three (`details.fields.status`: `Chọn một trong ba trạng thái: Chưa bắt đầu, Đang làm, Hoàn thành.`), another field (`Trường này không được hỗ trợ.`), or broken JSON | `Dữ liệu chưa hợp lệ.` |
| 3 | 404 | `NOT_FOUND` | No such job | `Không tìm thấy việc này.` |
| 4 | 403 | `FORBIDDEN` | The job is someone else's | `Bạn không có quyền thực hiện thao tác này.` |
| 5 | 409 | `INVALID_STATUS` | The booking is `Đã hủy` (PO 26). The job still shows in the list | `Booking đã hủy, không cập nhật được việc này.` |
| 6 | 409 | `INVALID_STATUS` | `makeup` or `shoot`, and the remaining (70%) is paid (PO 26, 34; *Remaining payments: live, expired and paid*) | `Khách đã trả đủ 70%, việc này đã khóa.` |
| 7 | 409 | `INVALID_STATUS` | `makeup` or `shoot` changed away from `Hoàn thành` while at least one remaining payment is live (PO 34). See *The shoot and make-up lock and remaining payments*. The time in the message, and `details.expiresAt`, is the latest effective live deadline defined above, written in `+07:00`. `details`: `{ "expiresAt": "<ISO 8601 +07:00>" }` | Shoot job: `Khách đang thanh toán 70%. Bạn có thể cập nhật việc chụp sau <HH:MM> ngày <DD/MM/YYYY>.` Make-up job: `Khách đang thanh toán 70%. Bạn có thể cập nhật việc trang điểm sau <HH:MM> ngày <DD/MM/YYYY>.` |
| 8 | 409 | `INVALID_STATUS` | `edit`, and Admin has set the final file link (PO 26) | `Admin đã gắn link ảnh cuối, việc chỉnh ảnh đã khóa.` |
| 9 | 409 | `INVALID_STATUS` | `edit` changed to `Đang làm` **or** `Hoàn thành` while the customer has no saved photo choice or the remaining is not paid (PO 29, 34). A live payment is not paid yet, and neither is a success received after its deadline (PO 35). Going straight to `Hoàn thành` does not skip this check. Moving `edit` back to `Chưa bắt đầu` is not blocked by it | `Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.` |

Rule 7 applies to the shoot job and the make-up job (PO 34). This replaces Vy's earlier confirmation of 27/11/2026 that only the shoot job was locked by a pending payment. A live payment does not lock the customer's photo choice: she may still save a new choice, and the choice locked is the last one saved successfully before the remaining is paid (PO 28, 34, see `gallery.md`).

The rule 7 answer, for a make-up job whose latest live payment expires at 14:15 on 25/10/2026 (an illustration, not an example sent by the contract-check):

```json
{ "error": { "code": "INVALID_STATUS", "message": "Khách đang thanh toán 70%. Bạn có thể cập nhật việc trang điểm sau 14:15 ngày 25/10/2026.", "details": { "expiresAt": "2026-10-25T14:15:00+07:00" } } }
```

### The shoot and make-up lock and remaining payments

First confirmed by Vy for the shoot job (27/11/2026), extended to the make-up job by PO 34. A booking may have several remaining payments: an attempt that failed or ran out of time can be followed by a new one, and older data may hold more than one `Chờ thanh toán`. Under PO 37, Express refuses a new remaining attempt for the same booking while one is live, whatever the provider ([payments.md](payments.md), Vy's contract commit `eb6aa4d` on `vy/f7-po37-payment-guard`, not yet merged into this branch). That refusal does not change this lock, which never assumes there is at most one pending payment. Moving the shoot job or the make-up job away from `Hoàn thành` is decided from all of them, as in the table below. "Live" and "paid" are defined in *Remaining payments: live, expired and paid*.

The table only decides the locks that come from payments (rules 6 and 7). It applies after rules 1 to 5 of *Changing the status* (token, role, body, job, owner, cancelled booking) have passed, and never overrides them: a job of a booking that is `Đã hủy` stays locked by rule 5, `readOnly` `true` with the rule 5 sentence as `notice` and `allowedStatuses` `[]`, also when its remaining payments have failed or run out of time. The third row never makes such a job `readOnly` `false`.

| Remaining payments of the booking | Moving the shoot or make-up job away from `Hoàn thành` | A `Hoàn thành` shoot or make-up job shows |
| --- | --- | --- |
| The remaining is paid | Refused by rule 6, the lock after the remaining is paid. It locks the job as a whole, so naming the current status is refused too | `readOnly` `true`, `notice` `Khách đã trả đủ 70%, việc này đã khóa.`, `allowedStatuses` `[]` |
| Not paid, at least one live | Refused by rule 7, whatever the status of the others: a `Thất bại` one does not unlock while another is still live. Naming the current status (`Hoàn thành` to `Hoàn thành`) answers `200` unchanged | `readOnly` `false`, `notice` the rule 7 sentence of its job type with the latest effective live deadline, `allowedStatuses` `[]` |
| Not paid and none live: no remaining payment, only `Thất bại` ones, ones that ran out of time, or a success received after its deadline (PO 35) | Allowed: the temporary lock is lifted (PO 34). If the shoot job leaves `Hoàn thành`, the remaining can then not be paid until it is `Hoàn thành` again | `readOnly` `false`, `notice` `null`, `allowedStatuses` `["Chưa bắt đầu", "Đang làm"]` |

A payment still `Chờ thanh toán` when an expiry condition is reached counts as `Thất bại` from then on, as [payments.md](payments.md) says. The lock uses the business and actual clocks and the trusted legacy URL rule in *Remaining payments: live, expired and paid*, so with no outcome it ends by itself at the latest effective live deadline. `notice` and `allowedStatuses` are worked out on every read, so they change at that moment without any write. A job that is not `Hoàn thành` is not held by rule 7: it can be set to any status, `Hoàn thành` included, while a payment is live.

Success `200`: `{ "job": { … } }`, the job detail after the request, with `previews`, `selection` and `selectedPhotos` as in *The job object*.

## POST /api/staff/jobs/{jobId}/photos

Who may call it: `staff`, the assignee of the job, and the job must be the booking's `shoot` job.

Request: `multipart/form-data` with exactly one part, a file in the field `photo`. The part's file name and declared content type are ignored; the server decides the type from the first bytes of the file and stores it under a name it generates (S5).

The `photo` part must carry a `filename` parameter in its `Content-Disposition` header; this endpoint refuses a `photo` part without one with `400` (*Hằng's decision*, decided on 28/11/2026 after the mock implemented it). This is this endpoint's own rule, not a requirement of RFC 7578: there, § 4.2 says a file part SHOULD carry a `filename` and that it is not mandatory when the name is unavailable, meaningless or private. Requiring the parameter is not the same as using its value: the value is never read, may be anything, is not checked for an extension or for being empty, and never becomes a stored name, a path or displayed text. `filename*` does not replace `filename` (RFC 7578 § 4.2 says it must not be used).

| Limit | Value |
| --- | --- |
| Type | JPEG (file starts with `FF D8 FF`) or PNG (starts with `89 50 4E 47 0D 0A 1A 0A`) |
| Size of the file | 1 byte to 2 MiB = 2 × 1024 × 1024 = 2 097 152 bytes. Exactly 2 097 152 bytes is accepted |
| Files per request | One |

The check of the first bytes is the check this contract requires. It does not prove that the rest of the file is a whole image; see *Stand-in files and real images*.

Checked in this order:

| # | Status | `code` | When | `message` |
| --- | --- | --- | --- | --- |
| 1 | 401, 403 | | Token and role | As in *Common rules* |
| 2 | 404 | `NOT_FOUND` | No such job | `Không tìm thấy việc này.` |
| 3 | 403 | `FORBIDDEN` | The job is someone else's | `Bạn không có quyền thực hiện thao tác này.` |
| 4 | 403 | `FORBIDDEN` | The job is not a `shoot` job *(Hằng's decision: 403 rather than 409, because only the shoot assignee may upload)* | `Chỉ người được giao việc chụp ảnh mới đăng được ảnh xem trước.` |
| 5 | 409 | `INVALID_STATUS` | The booking is not `Đã đặt lịch` (cancelled or completed) | `Chỉ đăng ảnh xem trước khi booking đang ở trạng thái Đã đặt lịch.` |
| 6 | 409 | `INVALID_STATUS` | The remaining (70%) is paid (*Remaining payments: live, expired and paid*). A live payment or a success received after its deadline does not stop uploads | `Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa.` |
| 7 | 413 | `FILE_TOO_LARGE` | The `photo` file is larger than 2 097 152 bytes. `details`: `{ "field": "photo", "maxBytes": 2097152 }` | `Ảnh tối đa 2 MB.` |
| 8 | 400 | `VALIDATION_FAILED` | Not `multipart/form-data`; no `photo` part; a `photo` part without a `filename` parameter; an empty file; more than one file; another field; or the first bytes are neither JPEG nor PNG. `details.fields` as below | `Dữ liệu chưa hợp lệ.` |

Field messages:

| Field | Case | Message |
| --- | --- | --- |
| `photo` | missing, without a `filename` parameter, empty, or the request is not `multipart/form-data` | `Chọn một ảnh JPEG hoặc PNG.` |
| `photo` | more than one file | `Mỗi lần chỉ đăng một ảnh.` |
| `photo` | first bytes are neither JPEG nor PNG | `Ảnh phải là JPEG hoặc PNG.` |
| any other field | not in the contract | `Trường này không được hỗ trợ.` |

The shoot job does not have to be `Hoàn thành` to upload; no source asks for that. A pending remaining payment does not stop uploads *(confirmed by Vy)*: the conditions stay the ones above (the caller's shoot job, booking `Đã đặt lịch`, remaining not `Đã thanh toán`), so `previews.canUpload` stays `true` while a payment is `Chờ thanh toán`. Uploads stop once the remaining is paid (row 6).

Success `201`: `{ "photo": { … } }`, the new Preview photo. It is part of the booking's previews at once: the shoot job detail lists it, and the customer's photo choice in `gallery.md` will offer it.

## Stand-in files and real images

The contract-check of the assignment sends generated files for upload examples: `{{file:<name>.png:<size>}}` is a file of that size that starts with the PNG signature and is otherwise spaces, and `{{file:<name>.txt:<size>}}` has no signature. The server accepts the first kind by its first bytes, as this contract says, but it is not a picture a browser can draw. The examples use them only to check status codes, limits and field errors; they do not stand for preview content.

Real previews, when the mock is written, are real JPEG or PNG files kept in the repository and served offline. A separate HTTP test (not the contract-check) uploads a real JPEG and a real PNG, reads the photo back through `GET /api/previews/{photoId}` with the right token, and compares the bytes and the `Content-Type`; it also checks that another customer, another staff member and a request without a token cannot read it. The contract-check tool is not changed and is not asked to make valid images.

## Examples

**Order and data (PA#4).** The PA#4 runner resets and seeds the test database and starts a fresh Express before this file, so these examples see only the seed (`server/db/seed/`) and the requests above them in this file. They do not rely on a change made by another contract file. The PA#3 mock sequence, in which `bookings-admin.md`, `gallery.md` and `payments.md` change bookings before this file, is preserved unchanged in [mock/pa3/staff-jobs.md](mock/pa3/staff-jobs.md). At the start of this file:

- `GS-1020` (Linh): `Đã đặt lịch`, snapshot `Chân dung CV`, 690.000đ, deposit `pay-9005` `Đã thanh toán`, remaining 483.000đ not paid and no remaining payment. Make-up 08:30–09:00 with Mai and shoot 09:00–10:00 with Tuấn in Phòng B on 17/10/2026. Jobs `job-GS-1020-makeup` (Mai) and `job-GS-1020-shoot` (Tuấn) `Hoàn thành`, `job-GS-1020-edit` (Tuấn) `Chưa bắt đầu`. 12 previews `ph-GS-1020-001` to `-012`, no saved choice, `editing.version` 1.
- `GS-1022` (fixture customer An): `Đã đặt lịch`, deposit and remaining paid, choice `ph-GS-1022-003`, `ph-GS-1022-001` saved and locked. All three jobs `Hoàn thành`, `editing.version` 1, both photos `Đã xong`, no report and **no final link**.
- `GS-1021`, `GS-1023` and `GS-1024` are `Chờ cọc 30%` and have no jobs. GS-1024's jobs exist only after a verified deposit; that is checked by the payment tests with a signed gateway result (`server/test/R8-*.test.js`), not by a static example.

The examples below use GS-1020 for the list, detail and permissions, the PO 26 transitions, the uploads, the saved choice and the PO 34 hold, and GS-1022 for the paid lock and the editing report. In order, they change GS-1020's shoot job (`Chưa bắt đầu`, `Hoàn thành`, `Đang làm`, `Hoàn thành`, the same again) and its make-up job (`Đang làm`, `Hoàn thành`); add previews `ph-GS-1020-013` (PNG stand-in), `-014` (a real JPEG), `-015` (2 MiB) and, while the payment is pending, `-016`; save Linh's choice of three photos; and create one remaining payment for GS-1020, left `Chờ thanh toán`. *Executable editing examples* then report GS-1022's edit job, and the last examples need Yến's Admin endpoints.

**Not in the examples, for HTTP tests that read state or IDs from answers** (`server/test/staff-jobs.test.js`):

- a real gateway attempt whose stored gateway deadline has passed while the business clock has not: a job read and a shoot or make-up `PATCH` treat it as expired without any payments or bookings request first (`server/test/gallery-staff-payment-expiry.test.js`); lock-wait and trusted legacy URL cases are in `gallery-expiry-clock-regression.test.js` and `gallery-expiry-clock-controls.test.js`;
- several remaining payments: the latest effective live deadline counts and a failed one does not unlock while another is live (*PO34 several payments*);
- the end of the hold by itself at the deadline, by the clocks of *Remaining payments: live, expired and paid* with no write, and a success received after the deadline (PO 35), which holds nothing (*PO34 the hold ends by itself*, *PO34 PO35 only failed payments*). A static example cannot move the clock;
- the exact rule 7 sentences with the deadline (*PO34 moving either job back is 409 with its own sentence*): the deadline is the gateway's real deadline, which the examples write as `…`;
- rule 6 replacing rule 7 once the remaining is paid with a signed result, and the edit job started once the choice is saved and the remaining paid (rule 9 lifted);
- reading an uploaded photo back with `GET /api/previews/{photoId}` and comparing bytes (`server/test/S5-upload.test.js`);
- a job list in `empty` mode, and `?mode=error` (mock only).

Tuấn's jobs, earliest start first, then his edit jobs by booking code. GS-1019 is completed, so both its jobs are read-only; in their detail the shoot job lists its four previews and the edit job its locked choice of three, all `Đã xong` ([gallery.md](gallery.md#examples)), which this list does not carry. GS-1020's shoot is done and nothing locks it, because no remaining payment exists; GS-1022's shoot is locked because the remaining is paid:

```http
GET /api/staff/jobs HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "jobs": [
  { "jobId": "job-GS-1019-shoot", "bookingCode": "GS-1019", "type": "shoot", "status": "Hoàn thành", "start": "2026-10-10T09:00:00+07:00", "end": "2026-10-10T10:00:00+07:00", "rooms": [ { "resource": "room:phong-b", "name": "Phòng B" } ], "bookingStatus": "Hoàn thành", "customerName": "Phúc", "shootType": "Chân dung CV", "package": "Chân dung CV", "extras": ["Trang điểm"], "readOnly": true, "notice": "Khách đã trả đủ 70%, việc này đã khóa.", "allowedStatuses": [] },
  { "jobId": "job-GS-1020-shoot", "bookingCode": "GS-1020", "type": "shoot", "status": "Hoàn thành", "start": "2026-10-17T09:00:00+07:00", "end": "2026-10-17T10:00:00+07:00", "rooms": [ { "resource": "room:phong-b", "name": "Phòng B" } ], "bookingStatus": "Đã đặt lịch", "customerName": "Nguyễn Thùy Linh", "shootType": "Chân dung CV", "package": "Chân dung CV", "extras": ["Trang điểm"], "readOnly": false, "notice": null, "allowedStatuses": ["Chưa bắt đầu", "Đang làm"] },
  { "jobId": "job-GS-1022-shoot", "bookingCode": "GS-1022", "type": "shoot", "status": "Hoàn thành", "start": "2026-10-22T14:00:00+07:00", "end": "2026-10-22T16:00:00+07:00", "rooms": [ { "resource": "room:phong-b", "name": "Phòng B" } ], "bookingStatus": "Đã đặt lịch", "customerName": "An", "shootType": "Tốt nghiệp cá nhân", "package": "Gói Tốt nghiệp Premium", "extras": ["Trang điểm"], "readOnly": true, "notice": "Khách đã trả đủ 70%, việc này đã khóa.", "allowedStatuses": [] },
  { "jobId": "job-GS-1019-edit", "bookingCode": "GS-1019", "type": "edit", "status": "Hoàn thành", "start": null, "end": null, "rooms": [], "bookingStatus": "Hoàn thành", "customerName": "Phúc", "shootType": "Chân dung CV", "package": "Chân dung CV", "extras": ["Trang điểm"], "readOnly": true, "notice": "Admin đã gắn link ảnh cuối, việc chỉnh ảnh đã khóa.", "allowedStatuses": [] },
  { "jobId": "job-GS-1020-edit", "bookingCode": "GS-1020", "type": "edit", "status": "Chưa bắt đầu", "start": null, "end": null, "rooms": [], "readOnly": false, "notice": "Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.", "allowedStatuses": [], … },
  { "jobId": "job-GS-1022-edit", "bookingCode": "GS-1022", "type": "edit", "status": "Hoàn thành", "start": null, "end": null, "rooms": [], "readOnly": false, "notice": null, "allowedStatuses": ["Chưa bắt đầu", "Đang làm"], … }
] }
```

No token:

```http
GET /api/staff/jobs HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

An Admin has no jobs of their own here:

```http
GET /api/staff/jobs HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Tuấn opens GS-1020's shoot job. It is done, he may still change it, and it lists the booking's 12 previews, oldest first:

```http
GET /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-shoot", "bookingCode": "GS-1020", "type": "shoot", "status": "Hoàn thành", "start": "2026-10-17T09:00:00+07:00", "end": "2026-10-17T10:00:00+07:00", "rooms": [ { "resource": "room:phong-b", "name": "Phòng B" } ], "bookingStatus": "Đã đặt lịch", "customerName": "Nguyễn Thùy Linh", "shootType": "Chân dung CV", "package": "Chân dung CV", "extras": ["Trang điểm"], "readOnly": false, "notice": null, "allowedStatuses": ["Chưa bắt đầu", "Đang làm"],
  "previews": { "canUpload": true, "notice": null, "photos": [
    { "photoId": "ph-GS-1020-001", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-001", "alt": "Ảnh xem trước 001 của booking GS-1020", "uploadedAt": "…" },
    { "photoId": "ph-GS-1020-002", … }, { "photoId": "ph-GS-1020-003", … }, { "photoId": "ph-GS-1020-004", … }, { "photoId": "ph-GS-1020-005", … }, { "photoId": "ph-GS-1020-006", … },
    { "photoId": "ph-GS-1020-007", … }, { "photoId": "ph-GS-1020-008", … }, { "photoId": "ph-GS-1020-009", … }, { "photoId": "ph-GS-1020-010", … }, { "photoId": "ph-GS-1020-011", … },
    { "photoId": "ph-GS-1020-012", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-012", "alt": "Ảnh xem trước 012 của booking GS-1020", "uploadedAt": "…" }
  ] }, "selection": null, "selectedPhotos": null, "editing": null } }
```

Mai's make-up job is not Tuấn's:

```http
GET /api/staff/jobs/job-GS-1020-makeup HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

A job that does not exist:

```http
GET /api/staff/jobs/job-GS-9999-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy việc này." } }
```

GS-1022's remaining is paid, so its shoot job stays `Hoàn thành`:

```http
PATCH /api/staff/jobs/job-GS-1022-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Khách đã trả đủ 70%, việc này đã khóa." } }
```

The same lock holds for the make-up job:

```http
PATCH /api/staff/jobs/job-GS-1022-makeup HTTP/1.1
Authorization: Bearer {{token:mai}}
Content-Type: application/json

{ "status": "Chưa bắt đầu" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Khách đã trả đủ 70%, việc này đã khóa." } }
```

Linh has not chosen photos nor paid 70%, so GS-1020's edit job cannot jump to `Hoàn thành`:

```http
PATCH /api/staff/jobs/job-GS-1020-edit HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%." } }
```

A status that does not exist:

```http
PATCH /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Xong" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "status": "Chọn một trong ba trạng thái: Chưa bắt đầu, Đang làm, Hoàn thành." } } } }
```

Any order of statuses is allowed while the remaining is unpaid and no remaining payment is live (PO 26). Tuấn first sets the shoot back to `Chưa bắt đầu`:

```http
PATCH /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Chưa bắt đầu" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-shoot", "status": "Chưa bắt đầu", "bookingStatus": "Đã đặt lịch", "readOnly": false, "notice": null, "allowedStatuses": ["Đang làm", "Hoàn thành"], … } }
```

…then marks it done straight from `Chưa bắt đầu`:

```http
PATCH /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-shoot", "status": "Hoàn thành", "bookingStatus": "Đã đặt lịch", "readOnly": false, "notice": null, "allowedStatuses": ["Chưa bắt đầu", "Đang làm"], … } }
```

He moves it back to `Đang làm`, and to `Hoàn thành` again:

```http
PATCH /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-shoot", "status": "Đang làm", "allowedStatuses": ["Chưa bắt đầu", "Hoàn thành"], … } }
```

```http
PATCH /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-shoot", "status": "Hoàn thành", "allowedStatuses": ["Chưa bắt đầu", "Đang làm"], … } }
```

Naming the status it already has changes nothing and answers `200`, because nothing locks this job:

```http
PATCH /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-shoot", "status": "Hoàn thành", "readOnly": false, "notice": null, "allowedStatuses": ["Chưa bắt đầu", "Đang làm"], … } }
```

The same request on GS-1022's shoot job is refused: a job locked as a whole stays locked even when the status would not change:

```http
PATCH /api/staff/jobs/job-GS-1022-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Khách đã trả đủ 70%, việc này đã khóa." } }
```

Mai reopens the make-up and finishes it again. The booking's status does not change:

```http
PATCH /api/staff/jobs/job-GS-1020-makeup HTTP/1.1
Authorization: Bearer {{token:mai}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-makeup", "type": "makeup", "status": "Đang làm", "bookingStatus": "Đã đặt lịch", "start": "2026-10-17T08:30:00+07:00", "end": "2026-10-17T09:00:00+07:00", "rooms": [], "allowedStatuses": ["Chưa bắt đầu", "Hoàn thành"], "previews": null, "selection": null, "selectedPhotos": null, "editing": null, … } }
```

```http
PATCH /api/staff/jobs/job-GS-1020-makeup HTTP/1.1
Authorization: Bearer {{token:mai}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-makeup", "type": "makeup", "status": "Hoàn thành", "bookingStatus": "Đã đặt lịch", "allowedStatuses": ["Chưa bắt đầu", "Đang làm"], … } }
```

Tuấn uploads a preview. The file is a 1 KB stand-in that starts with the PNG signature. GS-1020 already has 12 previews, so its ID is `ph-GS-1020-013`:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photo=@{{file:anh-001.png:1KB}};type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "photo": { "photoId": "ph-GS-1020-013", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-013", "alt": "Ảnh xem trước 013 của booking GS-1020", "uploadedAt": "…" } }
```

A real JPEG from the repository (51 139 bytes, starts with `FF D8 FF`) is accepted by its first bytes:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photo=@mock/data/previews/ph-GS-1020-001.jpg;type=image/jpeg"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "photo": { "photoId": "ph-GS-1020-014", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-014", "alt": "Ảnh xem trước 014 của booking GS-1020", "uploadedAt": "…" } }
```

A file of exactly 2 MiB is accepted:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photo=@{{file:anh-002.png:2MB}};type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "photo": { "photoId": "ph-GS-1020-015", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-015", "alt": "Ảnh xem trước 015 của booking GS-1020", "uploadedAt": "…" } }
```

A larger file is refused and nothing is kept:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photo=@{{file:anh-lon.png:2.1MB}};type=image/png"
```

```http
HTTP/1.1 413 Payload Too Large
Content-Type: application/json

{ "error": { "code": "FILE_TOO_LARGE", "message": "Ảnh tối đa 2 MB.", "details": { "field": "photo", "maxBytes": 2097152 } } }
```

A text file declared as an image is refused by its first bytes:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photo=@{{file:ghi-chu.txt:1KB}};type=image/jpeg"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "photo": "Ảnh phải là JPEG hoặc PNG." } } } }
```

A file in another field:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "anh=@{{file:anh-003.png:1KB}};type=image/png"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "photo": "Chọn một ảnh JPEG hoặc PNG.", "anh": "Trường này không được hỗ trợ." } } } }
```

Mai is not the photographer of GS-1020:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos \
  -H "Authorization: Bearer {{token:mai}}" \
  -F "photo=@{{file:anh-004.png:1KB}};type=image/png"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Tuấn's edit job cannot take previews:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-edit/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photo=@{{file:anh-005.png:1KB}};type=image/png"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Chỉ người được giao việc chụp ảnh mới đăng được ảnh xem trước." } }
```

GS-1022's remaining is paid, so no more previews:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1022-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photo=@{{file:anh-006.png:1KB}};type=image/png"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa." } }
```

The shoot job now lists 15 previews: the 12 of the seed, then the three accepted uploads. The refused uploads left nothing:

```http
GET /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-shoot", "status": "Hoàn thành", "previews": { "canUpload": true, "notice": null, "photos": [
  { "photoId": "ph-GS-1020-001", … }, { "photoId": "ph-GS-1020-002", … }, { "photoId": "ph-GS-1020-003", … }, { "photoId": "ph-GS-1020-004", … }, { "photoId": "ph-GS-1020-005", … }, { "photoId": "ph-GS-1020-006", … },
  { "photoId": "ph-GS-1020-007", … }, { "photoId": "ph-GS-1020-008", … }, { "photoId": "ph-GS-1020-009", … }, { "photoId": "ph-GS-1020-010", … }, { "photoId": "ph-GS-1020-011", … }, { "photoId": "ph-GS-1020-012", … },
  { "photoId": "ph-GS-1020-013", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-013", "alt": "Ảnh xem trước 013 của booking GS-1020", "uploadedAt": "…" },
  { "photoId": "ph-GS-1020-014", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-014", "alt": "Ảnh xem trước 014 của booking GS-1020", "uploadedAt": "…" },
  { "photoId": "ph-GS-1020-015", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-015", "alt": "Ảnh xem trước 015 của booking GS-1020", "uploadedAt": "…" }
] }, … } }
```

Tuấn opens GS-1020's edit job. Linh has saved no choice yet, so the editor sees an empty, unlocked choice and cannot start:

```http
GET /api/staff/jobs/job-GS-1020-edit HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-edit", "bookingCode": "GS-1020", "type": "edit", "status": "Chưa bắt đầu", "start": null, "end": null, "rooms": [], "bookingStatus": "Đã đặt lịch", "readOnly": false, "notice": "Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.", "allowedStatuses": [], "previews": null,
  "selection": { "photoIds": [], "savedAt": null, "locked": false }, "selectedPhotos": [],
  "editing": { "version": 1, "photos": [], "counts": { "total": 0, "pending": 0, "inProgress": 0, "done": 0 }, "dueDate": null, "reportedAt": null, "reportedBy": null, "handoff": null, "canUpdate": false, "canReport": false, "photoLimit": 10, … }, … } }
```

Linh saves three photos with one editing request, through the customer endpoint of [gallery.md](gallery.md). The shoot job is `Hoàn thành` and the deposit paid, so the 70% can now be paid:

```http
PUT /api/bookings/GS-1020/selection HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "photoIds": ["ph-GS-1020-012", "ph-GS-1020-004", "ph-GS-1020-007"], "notes": { "ph-GS-1020-012": "Làm mịn da nhẹ, giữ tông tự nhiên." } }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1020", "selection": { "photoIds": ["ph-GS-1020-012", "ph-GS-1020-004", "ph-GS-1020-007"], "savedAt": "…", "locked": false, "notes": { "ph-GS-1020-012": "Làm mịn da nhẹ, giữ tông tự nhiên." } }, "canPayRemaining": true, … } }
```

Tuấn opens the edit job again. He sees the three photos in her order with her note, before the choice is locked; the remaining is not paid, so he still cannot start:

```http
GET /api/staff/jobs/job-GS-1020-edit HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-edit", "bookingCode": "GS-1020", "type": "edit", "status": "Chưa bắt đầu", "start": null, "end": null, "rooms": [], "bookingStatus": "Đã đặt lịch", "readOnly": false, "notice": "Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.", "allowedStatuses": [], "previews": null,
  "selection": { "photoIds": ["ph-GS-1020-012", "ph-GS-1020-004", "ph-GS-1020-007"], "savedAt": "…", "locked": false, "notes": { "ph-GS-1020-012": "Làm mịn da nhẹ, giữ tông tự nhiên." } },
  "selectedPhotos": [
    { "photoId": "ph-GS-1020-012", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-012", "alt": "…", "uploadedAt": "…" },
    { "photoId": "ph-GS-1020-004", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-004", "alt": "…", "uploadedAt": "…" },
    { "photoId": "ph-GS-1020-007", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-007", "alt": "…", "uploadedAt": "…" }
  ],
  "editing": { "version": 1, "photos": [
    { "photoId": "ph-GS-1020-012", "status": "Chưa chỉnh", "note": "Làm mịn da nhẹ, giữ tông tự nhiên." },
    { "photoId": "ph-GS-1020-004", "status": "Chưa chỉnh", "note": "" },
    { "photoId": "ph-GS-1020-007", "status": "Chưa chỉnh", "note": "" }
  ], "counts": { "total": 3, "pending": 3, "inProgress": 0, "done": 0 }, "canUpdate": false, "canReport": false, … }, … } }
```

**The PO 34 hold.** Linh starts paying the 70% with the payment endpoint of [payments.md](payments.md). The server creates the gateway order and the payment stays `Chờ thanh toán`; no gateway result is sent here. Its `id`, `createdAt` and `expiresAt` come from the server and the gateway's real clock, so they are written `…`:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1020", "type": "remaining" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "payment": { "id": "…", "bookingCode": "GS-1020", "type": "remaining", "amount": 483000, "status": "Chờ thanh toán", "createdAt": "…", "expiresAt": "…", "settledAt": null }, … }
```

While that payment is live, the shoot job cannot leave `Hoàn thành` (rule 7). The message is the shoot sentence with the payment's deadline, `Khách đang thanh toán 70%. Bạn có thể cập nhật việc chụp sau <HH:MM> ngày <DD/MM/YYYY>.`, and `details.expiresAt` is that deadline. Both depend on the gateway clock, so they are written `…`; the exact sentence is checked by `server/test/staff-jobs.test.js`:

```http
PATCH /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "…", "details": { "expiresAt": "…" } } }
```

The make-up job is held the same way, with the make-up sentence:

```http
PATCH /api/staff/jobs/job-GS-1020-makeup HTTP/1.1
Authorization: Bearer {{token:mai}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "…", "details": { "expiresAt": "…" } } }
```

Naming `Hoàn thành` again is not a change, so rule 7 does not apply and it answers `200` unchanged. The detail shows the hold: not `readOnly`, no other status allowed, and the rule 7 sentence as `notice`:

```http
PATCH /api/staff/jobs/job-GS-1020-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1020-shoot", "status": "Hoàn thành", "readOnly": false, "notice": "…", "allowedStatuses": [], "previews": { "canUpload": true, "notice": null, … }, … } }
```

A live payment does not stop uploads:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1020-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photo=@{{file:anh-007.png:1KB}};type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "photo": { "photoId": "ph-GS-1020-016", "bookingCode": "GS-1020", "url": "/api/previews/ph-GS-1020-016", "alt": "Ảnh xem trước 016 của booking GS-1020", "uploadedAt": "…" } }
```

A live payment is not paid, so the edit job still cannot start (rule 9):

```http
PATCH /api/staff/jobs/job-GS-1020-edit HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%." } }
```

## Detailed photo editing (approved by Vy, 2 December 2026)

These additions implement the approved Figma editing workspace. The shared customer's saved selection remains authoritative. Vy's 2 December correction adds customer-entered notes through the existing gallery selection API; staff only read them.

An edit job detail adds `editing`; other job types answer `editing: null`:

| Field of `editing` | Type and meaning |
| --- | --- |
| `version` | Positive integer, changes when the saved selection or editing data changes. Send the displayed version with mutations. |
| `photos` | Saved-order list of `{ photoId, status, note }` for current selected IDs only. `status` is `Chưa chỉnh`, `Đang chỉnh` or `Đã xong`; `note` is the customer's saved editing request from `selection.notes`, a read-only string or empty when absent. Staff cannot create/change it. Photo bytes still use `selectedPhotos` and the existing protected preview endpoint. |
| `counts` | `{ total, pending, inProgress, done }`, derived from the current selected photos. No package-sized placeholder photos. |
| `dueDate` | Optional internal date entered by the assigned editor, `YYYY-MM-DD` or `null`. Initially `null`; overdue dates warn without locking work. Historical dates are allowed. |
| `reportedAt`, `reportedBy` | Server time in ISO 8601 `+07:00` and staff user ID, or `null`. Legacy completed seed jobs have completed photo states, without an invented report time. |
| `handoff` | Internal delivery candidate: `{ "url": <HTTPS URL>, "at": <server +07:00 time>, "by": <assigned editor ID> }` or `null`. Saved on the same editing record by reporting with `handoffUrl`; never a customer-facing final link. |
| `canUpdate`, `updateNotice` | Boolean and Vietnamese reason or `null`. Updating requires the owning edit assignee, booked status, a saved selection and the remaining paid as defined in *Remaining payments: live, expired and paid* (PO 34, 35), with no final link. A cancelled/completed booking or final link locks mutations. |
| `canReport`, `reportNotice` | Report is available when updating is allowed, at least one selected photo exists and every selected photo is `Đã xong`; reason or `null`. |
| `photoLimit`, `shootStart` | Booking's edited-photo snapshot (integer or `null`) and the shoot job's start (ISO string or `null`), read from the shared booking. Neither is an editable deadline or the number of previews staff may upload. |

Selection changes reconcile by ID. Retained photos retain their detail, newly selected photos start `Chưa chỉnh`, removed photos are excluded from progress. A changed selection invalidates its previous completion report and increments the version. Before the selection is locked by payment, the editor can read it but cannot mutate editing data. Empty mock mode clears photo lists while preserving scalar metadata and counts computed from real data, matching the existing response-only empty-mode convention.

Successful detailed mutations and actual PO26 job transitions also synchronize the shared booking's existing `progress.editing` counts to `{ done, total }` from these selected photos. Admin reads the same counts, including after reopening; reading an untouched legacy job alone does not replace its existing historical count snapshot.

### PATCH /api/staff/jobs/{jobId}/editing

Role: assigned `staff`, edit job only. JSON body has exactly `version` and at least one of `changes` or `dueDate`. `changes` is a nonempty array of distinct `{ photoId, status }`. Only current selected photo IDs are accepted. `note` is not writable by staff and is an unknown-field error. No partial batch writes: validate the entire body, ownership, eligibility, version and all IDs before changing any record. An unknown field is a 400 field error. A no-op succeeds without changing version.

Success `200 { "job": { … } }` is the canonical detail. Changing a photo's status after reporting clears the report and reopens the job as `Đang làm`; starting detailed work from `Chưa bắt đầu` sets the job to `Đang làm`. All photos done does not itself report or complete the job. Editing only the due date keeps a valid report.

Common JSON errors use `{ "error": { "code": "…", "message": "…", "details": { … } } }`:

| HTTP/code | Condition and message |
| --- | --- |
| 400 `VALIDATION_FAILED` | Missing/invalid version, fields, date, status, duplicate IDs or nonselected photo. A submitted note is an unsupported field. `Dữ liệu chưa hợp lệ.`, with `details.fields` keyed by body field. Date validation rejects impossible dates. |
| 401 `UNAUTHENTICATED` | Missing/bad token, `Bạn cần đăng nhập.` |
| 403 `FORBIDDEN` | Wrong role/assignee, `Bạn không có quyền thực hiện thao tác này.` |
| 404 `NOT_FOUND` | Unknown job, `Không tìm thấy việc này.` |
| 409 `INVALID_STATUS` | Wrong job type, `Chỉ cập nhật tiến độ ảnh của việc chỉnh ảnh.`; otherwise the existing cancellation/final-link/payment notice. |
| 409 `INVALID_STATUS` | Version conflict, `Tiến độ đã thay đổi. Vui lòng tải lại trước khi lưu.` No record changes. |
| 500 `INTERNAL` | Unexpected failure or mock error mode, `Có lỗi xảy ra, vui lòng thử lại.` |

### POST /api/staff/jobs/{jobId}/editing/report

Role: assigned `staff`, edit job only. Body has required `version` (positive integer) and optional `handoffUrl` (string, trimmed absolute HTTPS URL with a host, 1–2048 characters). It must start with `https://` in any letter case; that prefix is stored and returned in lower case and the rest of the URL is kept as sent. Unknown fields are refused. The staff handoff form requires the URL; legacy callers sending only `version` remain valid, preserving existing reports and PO26 whole-job transitions. A supplied invalid/empty URL returns `400 VALIDATION_FAILED`, `Dữ liệu chưa hợp lệ.`, with `details.fields.handoffUrl`: `Hãy nhập link ảnh đã chỉnh bắt đầu bằng https://, tối đa 2048 ký tự.`. The same locks and errors above apply. A valid current version with unfinished/no selected photos returns `409 INVALID_STATUS`, `Còn ảnh chưa chỉnh xong.`.

On success, atomically set the job `Hoàn thành` and record server `reportedAt`/`reportedBy`, increment version and answer `200 { "job": { … } }`. Repeating a report of the same unchanged completion returns the same report/time, without another version or notification. A retry carrying the immediately preceding report's input version also succeeds if no later mutation occurred. Other stale versions return the conflict above.

When `handoffUrl` is supplied, save `editing.handoff` atomically with that report. An already completed/reported job with no handoff can use this endpoint at its current version to add the link. A different URL at the current version replaces the candidate and refreshes the report time; a stale retry succeeds only for the same stored URL. Version-only retries preserve any existing candidate. Changing selected photo statuses, changing the customer's saved selection or reopening the whole job clears both the report and handoff; a due-date-only edit preserves them. Cancelled bookings and bookings with a final link remain locked. This endpoint never sets `booking.finalFileUrl`, fetches the submitted URL or sends it to customers. The assigned editor and Admin may read the candidate; customer booking/gallery responses omit it. Admin must explicitly save a final link through its existing endpoint after normal eligibility checks.

PO26 compatibility for existing `PATCH /api/staff/jobs/{jobId}`: transitions remain valid in any order. A real transition to `Hoàn thành` marks all current selected photos `Đã xong` and records the completion report atomically. Moving to `Chưa bắt đầu` resets photo states and clears the report; moving to `Đang làm` preserves photo states and clears the report. Existing same-status no-ops remain unchanged. Reporting does not lock editing; the existing final-link/cancellation locks do. The Admin adds the final file link through the existing Admin API, after normal eligibility checks.

### Executable editing examples

The PA#3 mock sequence on GS-1020 (its simulated payment result `POST /api/payments/{id}/result`, then the editing and report examples) is kept, unchanged, in [mock/pa3/staff-jobs.md](mock/pa3/staff-jobs.md). Express has no simulated payment result: a payment is confirmed only by a signed gateway result ([payments.md](payments.md)), which a static example cannot sign. The PA#4 sequence below checks the same editing and report rules on GS-1022, which the seed already has paid.

**PA#4 sequence on GS-1022.** GS-1022 is paid in the seed, its choice `ph-GS-1022-003`, `ph-GS-1022-001` is locked, both photos are `Đã xong`, its edit job is `Hoàn thành` with no report and no final link, and `editing.version` is 1. The examples above did not change GS-1022 (each refused request changed nothing). The contract-check cannot read a value from one answer into the next request, so each `version` sent below is the one the previous answer of this sequence shows: every successful change adds 1, a report at the current version adds 1, and a repeated report, a refused request or a no-op adds nothing. Times the server writes are `…`; that a retry keeps the **same** `reportedAt` is compared by `server/test/staff-jobs.test.js` (*F8 report retry: after a due-date-only edit, the preceding input version is stale*), because the contract-check cannot compare two answers.

Tuấn opens GS-1022's edit job:

```http
GET /api/staff/jobs/job-GS-1022-edit HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1022-edit", "bookingCode": "GS-1022", "type": "edit", "status": "Hoàn thành", "readOnly": false, "notice": null, "allowedStatuses": ["Chưa bắt đầu", "Đang làm"],
  "selection": { "photoIds": ["ph-GS-1022-003", "ph-GS-1022-001"], "savedAt": "…", "locked": true, … },
  "editing": { "version": 1, "photos": [ { "photoId": "ph-GS-1022-003", "status": "Đã xong", "note": "" }, { "photoId": "ph-GS-1022-001", "status": "Đã xong", "note": "" } ], "counts": { "total": 2, "pending": 0, "inProgress": 0, "done": 2 }, "dueDate": null, "reportedAt": null, "reportedBy": null, "handoff": null, "canUpdate": true, "canReport": true, "photoLimit": 30, … }, … } }
```

He reopens one photo. A photo status change reopens the job as `Đang làm` and the report is no longer available (version 1 → 2):

```http
PATCH /api/staff/jobs/job-GS-1022-edit/editing HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "version": 1, "changes": [ { "photoId": "ph-GS-1022-003", "status": "Đang chỉnh" } ] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1022-edit", "status": "Đang làm", "editing": { "version": 2, "photos": [ { "photoId": "ph-GS-1022-003", "status": "Đang chỉnh", "note": "" }, { "photoId": "ph-GS-1022-001", "status": "Đã xong", "note": "" } ], "counts": { "total": 2, "pending": 0, "inProgress": 1, "done": 1 }, "reportedAt": null, "handoff": null, "canReport": false, "reportNotice": "Còn ảnh chưa chỉnh xong.", … }, … } }
```

He finishes it. All photos are done, which does not itself report or complete the job (version 2 → 3):

```http
PATCH /api/staff/jobs/job-GS-1022-edit/editing HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "version": 2, "changes": [ { "photoId": "ph-GS-1022-003", "status": "Đã xong" } ] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1022-edit", "status": "Đang làm", "editing": { "version": 3, "counts": { "total": 2, "pending": 0, "inProgress": 0, "done": 2 }, "reportedAt": null, "handoff": null, "canReport": true, "reportNotice": null, … }, … } }
```

He reports at the current version with the HTTPS hand-off link. The job is `Hoàn thành`, the report and the hand-off are recorded (version 3 → 4):

```http
POST /api/staff/jobs/job-GS-1022-edit/editing/report HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "version": 3, "handoffUrl": "https://files.example.org/GS-1022-edited" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1022-edit", "status": "Hoàn thành", "editing": { "version": 4, "counts": { "total": 2, "pending": 0, "inProgress": 0, "done": 2 }, "dueDate": null, "reportedAt": "…", "reportedBy": "u-tuan", "handoff": { "url": "https://files.example.org/GS-1022-edited", "at": "…", "by": "u-tuan" }, … }, … } }
```

A retry with exactly the same input right after the report, with no change in between, answers the same report: version 4, same link, no new version:

```http
POST /api/staff/jobs/job-GS-1022-edit/editing/report HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "version": 3, "handoffUrl": "https://files.example.org/GS-1022-edited" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1022-edit", "status": "Hoàn thành", "editing": { "version": 4, "reportedAt": "…", "reportedBy": "u-tuan", "handoff": { "url": "https://files.example.org/GS-1022-edited", "at": "…", "by": "u-tuan" }, … }, … } }
```

He changes only the due date. That is a change (version 4 → 5), but it keeps the report and the hand-off:

```http
PATCH /api/staff/jobs/job-GS-1022-edit/editing HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "version": 4, "dueDate": "2026-10-28" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1022-edit", "status": "Hoàn thành", "editing": { "version": 5, "dueDate": "2026-10-28", "reportedAt": "…", "reportedBy": "u-tuan", "handoff": { "url": "https://files.example.org/GS-1022-edited", "at": "…", "by": "u-tuan" }, … }, … } }
```

After the due-date change, a report at the version before it (4) is stale:

```http
POST /api/staff/jobs/job-GS-1022-edit/editing/report HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "version": 4, "handoffUrl": "https://files.example.org/GS-1022-edited" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Tiến độ đã thay đổi. Vui lòng tải lại trước khi lưu." } }
```

…and so is the old report's input (3): a later change happened, so it is no longer a retry:

```http
POST /api/staff/jobs/job-GS-1022-edit/editing/report HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "version": 3, "handoffUrl": "https://files.example.org/GS-1022-edited" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Tiến độ đã thay đổi. Vui lòng tải lại trước khi lưu." } }
```

At the current version with the same link, the report is still idempotent: version 5, the same report and hand-off, due date kept:

```http
POST /api/staff/jobs/job-GS-1022-edit/editing/report HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "version": 5, "handoffUrl": "https://files.example.org/GS-1022-edited" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1022-edit", "status": "Hoàn thành", "editing": { "version": 5, "dueDate": "2026-10-28", "reportedAt": "…", "reportedBy": "u-tuan", "handoff": { "url": "https://files.example.org/GS-1022-edited", "at": "…", "by": "u-tuan" }, … }, … } }
```

### Examples that need Yến's Admin endpoints

The last examples need endpoints of [bookings-admin.md](bookings-admin.md) (Yến) as their prerequisites, with the requests and answers of that contract. They come last, so that while an Admin endpoint is missing the unexpected answers that follow cannot change the examples above. Until those endpoints exist in Express they fail; that is a missing dependency, not a staff API defect, and no seed or answer is changed to hide it.

The hand-off is visible to Admin before publication; it has not become the customer's final link:

```http
GET /api/admin/bookings/GS-1022 HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1022", "editingHandoff": { "url": "https://files.example.org/GS-1022-edited", "at": "…", "by": "u-tuan" }, "finalFileUrl": null, … } }
```

Thảo saves the final link, as in [bookings-admin.md](bookings-admin.md):

```http
PUT /api/admin/bookings/GS-1022/final-link HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "finalFileUrl": "https://files.example.org/GS-1022" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1022", "status": "Đã đặt lịch", "finalFileUrl": "https://files.example.org/GS-1022", … } }
```

GS-1022 now has its final link, so its edit job is locked (rule 8):

```http
PATCH /api/staff/jobs/job-GS-1022-edit HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Admin đã gắn link ảnh cuối, việc chỉnh ảnh đã khóa." } }
```

A cancelled booking's jobs. GS-1023 has a paid deposit and no jobs in the seed. Thảo moves it to 25/10/2026, which confirms it and creates its jobs, then cancels it, as in [bookings-admin.md](bookings-admin.md):

```http
PATCH /api/admin/bookings/GS-1023/schedule HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [ { "resources": ["staff:mai"], "start": "2026-10-25T13:00:00+07:00", "end": "2026-10-25T14:00:00+07:00" }, { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-25T14:00:00+07:00", "end": "2026-10-25T16:00:00+07:00" } ] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "status": "Đã đặt lịch", … } }
```

```http
POST /api/admin/bookings/GS-1023/cancel HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "status": "Đã hủy", … } }
```

A job of the cancelled GS-1023 cannot be updated (rule 5):

```http
PATCH /api/staff/jobs/job-GS-1023-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Booking đã hủy, không cập nhật được việc này." } }
```

## Decisions and what is still to implement

No rule of this contract is waiting for a decision. Where each one comes from:

| Source | What |
| --- | --- |
| PO 2, 3, 11, 26, 28, 29 | Job statuses, cancelled jobs, the 70% lock, the edit start condition, the final link lock |
| PO 34 (recorded 07/12/2026) | The shoot **and make-up** jobs held at `Hoàn thành` while a remaining payment is live, with the deadline in the `409`; free again after it fails or runs out of time; both locked once the remaining is paid; the edit job starts only after the remaining is paid; the choice locked is the last one saved before that |
| PO 35 (recorded 07/12/2026) | A success received after the payment's deadline is not paid for these rules; deadlines are decided by the server with the clocks of *Remaining payments: live, expired and paid* |
| PO 37 (recorded 08/12/2026) | Express refuses a second live remaining attempt for the same booking, whatever the provider. Source: Vy's payment contract `eb6aa4d`, not yet merged into this branch. The locks here still read every remaining payment |
| Vy *(confirmed by Vy)* | The job ID format; the lock while a remaining payment is pending, over all remaining payments, and when it ends (for the shoot job; PO 34 adds the make-up job); uploads during a pending payment |
| Yến *(handed over, `5527f13`)* | The `jobId` field, set by `assignJobs` for seeded and newly confirmed bookings |
| Hằng *(Hằng's decision, 27/11/2026)* | Preview access by assignment, the same after cancellation or completion, `404` for staff who may not read; the editor sees the saved choice and `selectedPhotos` before the lock, from the one choice record of `gallery.md`; a same-status request answers `200` after every permission, validation and whole-job lock; `403` for an upload to a non-shoot job; server-made `photoId` and `alt`. On 28/11/2026, after the mock implemented it: the upload's `photo` part must have a `filename` parameter, whose value is ignored (an endpoint rule, not an RFC 7578 requirement) |

Still to implement, none of it done by this contract: the four staff handlers and the multipart upload (Hằng; the mock's body limit must allow 2 MiB); the preview store and the 12 real previews of GS-1020 (Hằng); the choice record shared with `gallery.md` (Hằng); `readyForRemaining` reading that record instead of `photosChosen` (Vy, see `gallery.md`).

## Changes

- 2026-12-19: Seed data only. The detail of `job-GS-1019-edit`, `Hoàn thành` since the seed added GS-1019 on 2026-12-18, had no saved choice, so it showed a finished edit of 0 photos, and `job-GS-1019-shoot` had no previews. The seed now gives GS-1019 four previews and a locked choice of three, all `Đã xong`, with `editing.counts` `{ "total": 3, "pending": 0, "inProgress": 0, "done": 3 }` and no report or hand-off ([gallery.md](gallery.md#examples)). The example of Tuấn's job list is unchanged, because a list item carries no previews, choice or counts. No rule, field, permission, error, schema or `http` example changes.

- 2026-12-18: The seed adds GS-1019, Phúc's CV shoot of 10/10/2026 (make-up Mai, shoot Tuấn in Phòng B), `Hoàn thành` with both payments, the final link and one booking review, so the public reviews of G1 are not empty on a fresh seed (Vy, PA#4 rubric criterion 3). Tuấn's list starts with the two read-only jobs of GS-1019, and Mai's make-up jobs include `job-GS-1019-makeup`. No rule, field or error changes.

- 2026-12-10: Clarify Vy's approved actual-time capture after the booking lock, read-only capture and trusted stored VNPay URL fallback. Rule 7 names the latest effective live deadline, which can differ from the stored payment `expiresAt` for an unbackfilled legacy row. Payment DTO fields, settlement receipt-time semantics and executable HTTP examples are unchanged. No claim is made that such legacy rows exist in a deployed database.

- 2026-12-09: Payment deadlines and PO 37. *Remaining payments: live, expired and paid* no longer says that every deadline is on the `APP_NOW` clock. A seed or legacy attempt is checked against its business deadline on the business clock. A real gateway attempt is checked against its stored gateway deadline on the actual time. Every job read and status check decides expiry by itself, without a payments or bookings request first. A payment is expired at its deadline exactly, and a read never records a late receipt. The lock section replaces "payments lets the customer start another attempt while one is pending" with PO 37 (Vy's `eb6aa4d`, not yet merged) and still reads every remaining payment. The PO 37 row, the PO 35 wording and one test-plan line for the gateway deadline are added. Rules, order, messages, `details`, fields, values and `http` examples unchanged. The PA#3 snapshot is unchanged.

- 2026-12-09: Examples follow a fresh seed and a fresh Express per file (PA#4), not changes made by other contract files. No rule, field, status, message or endpoint changes. GS-1024, GS-1023 and GS-1022's final link are not in that state on the seed: GS-1024 has no jobs until a signed deposit, GS-1023 is not cancelled and GS-1022 has no link. So the list, detail, permission, PO 26, upload and rule 9 examples use GS-1020 and the paid-lock examples GS-1022. The PO 26 jump from `Chưa bắt đầu` to `Hoàn thành` first sets that state with a real `PATCH`. Uploads continue from `ph-GS-1020-013`, with a real JPEG added beside the PNG stand-ins, and every refused case is kept. Linh's choice is saved in this file through `gallery.md` before the editor reads it. The PO 34 hold is now an example: a real remaining payment is created and left `Chờ thanh toán`, both jobs answer `409`, the same status `200` and uploads `201`. The gateway-clock message and deadline are written `…`, the exact sentence and the expiry stay in `server/test/staff-jobs.test.js`. The mock-only `POST /api/payments/pay-3/result` sequence is marked PA#3 (it remains in the preserved set), and the editing report is checked on the seeded paid GS-1022: real photo changes, report with the hand-off, an immediate retry, a due-date-only change keeping the report, both stale versions `409`, then the current version idempotent. The final-link, Admin hand-off read and cancellation examples now come last with Yến's `bookings-admin.md` requests as prerequisites; they fail until those endpoints exist in Express. GS-1023's cancelled job is reached through its real reschedule and cancellation, not assumed from the seed.

- 2026-12-08: PO 34 and 35. New section *Remaining payments: live, expired and paid*: deadlines are compared with the server's clock (`APP_NOW` when set); a success received after its deadline is not paid for any lock here. Rule 7 now holds the make-up job as well as the shoot job while a remaining payment is live (replacing the earlier shoot-only confirmation), with a make-up sentence and `details.expiresAt` in the `409`; the lock table is renamed *The shoot and make-up lock and remaining payments*. Rules 6 and 9, upload row 6 and the editing `canUpdate` read "paid" from the new section. The endpoint table now lists the two editing endpoints approved on 02/12/2026. Test plan extended to the make-up lock, a controlled clock and a late result. Endpoints, fields and `http` examples unchanged, so the contract-check against the current mock is not affected. The mock still answers the shoot-only lock and no `details` for rule 7; it is updated in its own commit, and `FRONTEND.md` §5 (shoot rollback only) is left to its owner. No server code yet.
- 2026-12-02: Synchronize the shared booking's completed and total edit counts after editing changes so Admin sees the same progress. Expose the customer's saved per-photo notes read only to the assigned editor and show them in the selection example (`d419da1`, `e738875`, `920e34b`, `a6b5e28`, `5813d16`).
- 2026-11-28: Require a valid multipart closing delimiter so malformed uploads cannot be treated as valid file parts. The upload keeps its documented JSON validation response (`a55ee90`, `5e8b006`).

- 2026-12-02: add optional internal HTTPS link handoff to the existing editing report, with versioned retries and reopening invalidation. The new staff form requires it, completed legacy jobs can add it, and Admin publication remains separate; no new endpoint or customer delivery shortcut.

- 2026-12-02: Vy approved detailed photo states/internal notes/optional editor deadline, atomic versioned batch changes and real Admin completion reports. Add the editing detail and two endpoints; preserve PO26 transitions and shared customer selection. Contract committed before mock/client implementation.

- 2026-11-27: first version, four endpoints, and `413 FILE_TOO_LARGE` for the upload. No mock handler or front-end code calls them yet.
- 2026-11-27: review with `gallery.md`. The edit job's detail adds the customer's saved choice (`selection`, `selectedPhotos`, proposed); preview bytes point to the one endpoint and access table of `gallery.md`; a request naming the current status still goes through token, role, owner, body, cancellation and the whole-job locks, and only then answers `200` unchanged, with `readOnly` and `allowedStatuses` redefined to match and two examples added; rule 7 reads `expiresAt` from `payments.md`; the job ID format is credited to Vy and the `jobId` field marked as pending Yến. Endpoints unchanged. No mock handler or front-end code calls them yet.
- 2026-11-27: Vy's confirmation of the shoot lock with several remaining payments (passed on by Hằng): rule 7 holds while at least one remaining payment is pending within its deadline, a failed one does not unlock while another is live, an expired one follows `payments.md`, a paid one hands over to rule 6; new table *The shoot lock and remaining payments* with `readOnly`, `notice` and `allowedStatuses`. Uploads stay allowed while a remaining payment is pending and stop once one is paid. Open decisions 1 and 2 removed. The `GET /api/staff/jobs/{jobId}` row and its success line now name `previews`, `selection` and `selectedPhotos` as in *The job object*. Test plan extended to several remaining payments. Endpoints, fields and examples unchanged. No mock handler or front-end code calls them yet.
- 2026-11-27: *The shoot lock and remaining payments* now says it only decides the payment locks (rules 6 and 7) after rules 1 to 5 have passed; a job of a cancelled booking stays locked by rule 5 (`readOnly` `true`) also when its remaining payments failed or expired. Rules, endpoints and examples unchanged.
- 2026-11-27: final review after the GS-1020 and job ID merges (`0ca5392`, `5527f13`). *Job IDs* describes Yến's handed-over `jobId` from `assignJobs` for seeded and newly confirmed bookings, stable across schedule changes and cancellation; its origin is now *existing*. Preview access, what the editor sees before the lock, the same-status `200`, `403` for a non-shoot upload and server-made `photoId`/`alt` are marked *(Hằng's decision)*; *Open decisions* became *Decisions and what is still to implement*. *Order and data* adds GS-1020 and the choice saved by `gallery.md`; Tuấn's list example now starts with GS-1020's shoot, as the sort puts it before GS-1022's; one example added, GS-1020's edit job showing that saved choice. GS-1024's examples unchanged. No mock handler or front-end code calls them yet.
- 2026-11-28: the upload's `photo` part must carry a `filename` parameter; without one the endpoint answers `400` with `photo` `Chọn một ảnh JPEG hoặc PNG.`. Hằng decided this after the mock had started refusing such a part (`a55ee90`), to keep that behaviour; earlier versions of this file did not say it. It is this endpoint's rule, not an RFC 7578 requirement (§ 4.2 makes `filename` a SHOULD). The value is still ignored; no check of an empty name, of an extension or of `filename*` is added. Request description, row 8, the field message table and *Decisions* updated; schema, messages, other rules and examples unchanged. No front-end code calls the endpoint yet.
- 2026-11-29: Documented two jobs for bookings without makeup and three when makeup is required (PO 32).
- 2026-12-26: `handoffUrl` must start with `https://` in any letter case, and that prefix is stored and returned in lower case. A URL without both slashes (`https:host/…`) is refused with the existing `400`. Endpoint, fields, statuses, messages and examples unchanged.
- 2026-12-16: Moved the six-request PA#3 mock sequence on GS-1020 (`POST /api/payments`, `POST /api/payments/pay-3/result`, editing and report) out of this file; it stays verbatim in `mock/pa3/staff-jobs.md`. The course checker reads every example here and has no milestone markers, so this file now holds only what Express answers. No endpoint, status or field changed.
