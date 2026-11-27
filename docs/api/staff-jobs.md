# Staff jobs — Assigned work, job status and preview upload (F8)

Owner: Hằng (contract and mock). Vy builds the staff screens N1–N3 on it. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts): `mai` (make-up) and `tuan` (photographer and editor).

A staff member sees the jobs assigned to them (when, where, what), changes a job's status, and, for a shoot job, adds preview photos to the booking. The jobs are the ones Admin creates in [bookings-admin.md](bookings-admin.md): when a booking becomes `Đã đặt lịch`, one job per entry of its `assignments` (`makeup`, `shoot`, `edit`) is created for that person (PO 29). This file reads and updates those same records; it keeps no copy of the jobs, the booking or the payments.

| Method and path | Screen | What it does |
| --- | --- | --- |
| `GET /api/staff/jobs` | N1 Việc của tôi | The caller's jobs |
| `GET /api/staff/jobs/{jobId}` | N2 Chi tiết việc | One job, with the previews of the booking for a shoot job |
| `PATCH /api/staff/jobs/{jobId}` | N2 | Change the job's status |
| `POST /api/staff/jobs/{jobId}/photos` | N3 Đăng ảnh xem trước | Add one preview photo to the booking of a shoot job |

No paging, filter or calendar endpoint: none is decided, and a staff member's list is short.

Sources: PO 2, 3, 11, 26, 28, 29 in [`docs/team/PO-DECISIONS.md`](../team/PO-DECISIONS.md); [bookings-admin.md](bookings-admin.md) for jobs, cancellation and the final link; [payments.md](payments.md) for payment statuses. Confirmations passed on by Hằng on 27/11/2026 and not yet written in those files are marked *(confirmed by Vy)* or *(agreed with Yến)*.

## Job IDs

`jobId` is `job-<booking code>-<type>`, for example `job-GS-1024-shoot`. A booking has at most one job of each type, so the ID is unique and stable, also after a cancellation. It matches `^job-GS-[0-9]{4,}-(makeup|shoot|edit)$`; any other value is an unknown job.

*(Agreed with Yến.)* Yến adds `jobId` where the jobs are created, in the seed and loader and in the Admin examples. Today the mock's job records have `bookingCode`, `type`, `assigneeId`, `status`, `start`, `end`, `readOnly` and `notice`, without `jobId`; this contract does not assume that change is already on this branch.

## The job object

Fields marked *existing* are already in the mock's job records (`mock/bookings-admin.mjs`); the others are new in this contract and are read from the booking when answering. Customer contact details and payment records are not part of it.

| Field | Type | Origin | Meaning |
| --- | --- | --- | --- |
| `jobId` | string | agreed with Yến | See *Job IDs* |
| `bookingCode` | string | existing | For example `GS-1024` |
| `type` | string | existing | `makeup`, `shoot` or `edit` |
| `status` | string | existing | `Chưa bắt đầu`, `Đang làm` or `Hoàn thành` (PO 2) |
| `start`, `end` | string or `null` | existing | The milestone of this person in the booking, ISO 8601 with `+07:00`. `null` for `edit`, which has no appointment |
| `rooms` | list | new | The rooms of that milestone: `{ "resource": "room:phong-b", "name": "Phòng B" }`. `[]` for `edit` and for a milestone without a room |
| `bookingStatus` | string | new | `Đã đặt lịch`, `Hoàn thành` or `Đã hủy` |
| `customerName` | string | new | The customer's display name, so the staff member knows whom they work for. No e-mail or phone |
| `shootType`, `package` | string | new | Copied from the booking |
| `extras` | list of strings | new | The booking's extras, for example `["Trang điểm"]` |
| `readOnly` | boolean | existing | `true` when no status change is allowed now |
| `notice` | string or `null` | existing | Why the job cannot be changed, in Vietnamese; `null` when nothing is locked. The same sentence as the matching `409` below |
| `allowedStatuses` | list of strings | new | The statuses this job may be set to now, not including the current one. `[]` when `readOnly` |

`readOnly`, `notice` and `allowedStatuses` are worked out from the rules of *Changing the status* each time the job is read; they are not stored decisions.

The detail adds, for a `shoot` job only:

| Field | Type | Meaning |
| --- | --- | --- |
| `previews` | object, or `null` for `makeup` and `edit` | `canUpload` (boolean), `notice` (string or `null`: why an upload is refused now, the same sentence as the matching error of the upload) and `photos` (list of Preview photo, oldest first) |

### Preview photo

| Field | Type | Meaning |
| --- | --- | --- |
| `photoId` | string | Assigned by the server: `ph-<booking code>-<nnn>`, a three-digit number counted per booking from `001` *(new choice)* |
| `bookingCode` | string | The booking the photo belongs to |
| `url` | string | `/api/previews/<photoId>`, see *Photo bytes* |
| `alt` | string | Written by the server: `Ảnh xem trước <nnn> của booking <code>` *(new choice)*. The upload has no `alt` field, so no free text is stored with the file |
| `uploadedAt` | string | ISO 8601 with `+07:00` |

### Photo bytes

The bytes of a preview are served by `GET /api/previews/{photoId}`, with `Authorization: Bearer`, by [`gallery.md`](gallery.md), which Hằng owns and has not written yet. It is the only endpoint that returns preview bytes, for the customer's photo choice and for this file's staff screens, so there are not two. Its contract will say who may read a photo; the intended rule is the customer who owns the booking and the assigned shoot staff member *(new choice, to be written in gallery.md)*. The token is never put in the URL and the photos are never public: the screen fetches the URL with the header and shows the result (for example as an object URL). Until `gallery.md` exists, N3 can show the uploaded `alt` and count but not the image.

## Common rules

- Who may call: `staff` only. No token or a bad token: `401 UNAUTHENTICATED` `Bạn cần đăng nhập.`. Another role, Admin included: `403 FORBIDDEN` `Bạn không có quyền thực hiện thao tác này.`.
- A job is the caller's only when its `assigneeId` is the caller. Being a `staff` user is not enough. A job of someone else: `403 FORBIDDEN` `Bạn không có quyền thực hiện thao tác này.` (as `payments.md` does for another customer's booking). An unknown `jobId`: `404 NOT_FOUND` `Không tìm thấy việc này.`.
- Query parameters other than the mock-only `?mode=` are refused with `400 VALIDATION_FAILED`.
- A failed request changes nothing: no status, no photo, no file kept.
- `500 INTERNAL` `Có lỗi xảy ra, vui lòng thử lại.` for an unexpected error and in mock `error` mode. Mock `slow` answers after 2 s. In mock `empty` mode every list becomes `[]` (README): the list answers `{ "jobs": [] }`, and a detail keeps its object with `rooms`, `extras`, `allowedStatuses` and `previews.photos` empty, so the screen offers no status change in that mode.

## GET /api/staff/jobs

Who may call it: `staff`. The caller's jobs, cancelled bookings included (PO 26), none of anyone else.

Success `200`: `{ "jobs": [ … ] }`, job objects without `previews`. Jobs with a `start` come first, earliest first; then the `edit` jobs by booking code; ties by `jobId`. `[]` when there are none.

## GET /api/staff/jobs/{jobId}

Who may call it: `staff`, the job's assignee.

Success `200`: `{ "job": { … } }`, the job object with `previews`.

## PATCH /api/staff/jobs/{jobId}

Who may call it: `staff`, the job's assignee.

Request body (JSON), exactly `{ "status": "…" }` with one of the three statuses. Any order of statuses is allowed, also `Chưa bắt đầu` straight to `Hoàn thành` and back from `Hoàn thành` (PO 26), unless a rule below stops it. Setting the status it already has answers `200` and changes nothing *(new choice)*.

A job's status never changes the booking's status (PO 2). A shoot job moved away from `Hoàn thành` while the remaining is unpaid makes the remaining payment unavailable again (PO 11, 26), because [payments.md](payments.md) reads the shoot job when the customer asks to pay.

### Changing the status: checked in this order

| # | Status | `code` | When | `message` |
| --- | --- | --- | --- | --- |
| 1 | 401, 403 | | Token and role | As in *Common rules* |
| 2 | 400 | `VALIDATION_FAILED` | `status` missing or not one of the three (`details.fields.status`: `Chọn một trong ba trạng thái: Chưa bắt đầu, Đang làm, Hoàn thành.`), another field (`Trường này không được hỗ trợ.`), or broken JSON | `Dữ liệu chưa hợp lệ.` |
| 3 | 404 | `NOT_FOUND` | No such job | `Không tìm thấy việc này.` |
| 4 | 403 | `FORBIDDEN` | The job is someone else's | `Bạn không có quyền thực hiện thao tác này.` |
| 5 | 409 | `INVALID_STATUS` | The booking is `Đã hủy` (PO 26). The job still shows in the list | `Booking đã hủy, không cập nhật được việc này.` |
| 6 | 409 | `INVALID_STATUS` | `makeup` or `shoot`, and the remaining (70%) is `Đã thanh toán` (PO 26) | `Khách đã trả đủ 70%, việc này đã khóa.` |
| 7 | 409 | `INVALID_STATUS` | `shoot` moved away from `Hoàn thành` while a remaining payment is `Chờ thanh toán` and not past its deadline *(confirmed by Vy)* | `Khách đang thanh toán 70%. Bạn có thể cập nhật việc chụp sau <HH:MM> ngày <DD/MM/YYYY>.` |
| 8 | 409 | `INVALID_STATUS` | `edit`, and Admin has set the final file link (PO 26) | `Admin đã gắn link ảnh cuối, việc chỉnh ảnh đã khóa.` |
| 9 | 409 | `INVALID_STATUS` | `edit` set to `Đang làm` **or** `Hoàn thành` while the customer has no saved photo choice or the remaining is not `Đã thanh toán` (PO 29). Going straight to `Hoàn thành` does not skip this check. Moving `edit` back to `Chưa bắt đầu` is not blocked by it | `Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.` |

Rule 7 applies to the shoot job only; the make-up job is not locked by a pending payment *(confirmed by Vy)*. A pending payment does not lock the customer's photo choice either: the choice is locked only once the remaining is paid (PO 28, see `gallery.md`).

Success `200`: `{ "job": { … } }`, the updated job object with `previews` for a shoot job.

## POST /api/staff/jobs/{jobId}/photos

Who may call it: `staff`, the assignee of the job, and the job must be the booking's `shoot` job.

Request: `multipart/form-data` with exactly one part, a file in the field `photo`. The part's file name and declared content type are ignored; the server decides the type from the first bytes of the file and stores it under a name it generates (S5).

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
| 4 | 403 | `FORBIDDEN` | The job is not a `shoot` job *(new choice: 403 rather than 409, because only the shoot assignee may upload)* | `Chỉ người được giao việc chụp ảnh mới đăng được ảnh xem trước.` |
| 5 | 409 | `INVALID_STATUS` | The booking is not `Đã đặt lịch` (cancelled or completed) | `Chỉ đăng ảnh xem trước khi booking đang ở trạng thái Đã đặt lịch.` |
| 6 | 409 | `INVALID_STATUS` | The remaining (70%) is `Đã thanh toán` | `Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa.` |
| 7 | 413 | `FILE_TOO_LARGE` | The `photo` file is larger than 2 097 152 bytes. `details`: `{ "field": "photo", "maxBytes": 2097152 }` | `Ảnh tối đa 2 MB.` |
| 8 | 400 | `VALIDATION_FAILED` | Not `multipart/form-data`; no `photo` part; an empty file; more than one file; another field; or the first bytes are neither JPEG nor PNG. `details.fields` as below | `Dữ liệu chưa hợp lệ.` |

Field messages:

| Field | Case | Message |
| --- | --- | --- |
| `photo` | missing, empty, or the request is not `multipart/form-data` | `Chọn một ảnh JPEG hoặc PNG.` |
| `photo` | more than one file | `Mỗi lần chỉ đăng một ảnh.` |
| `photo` | first bytes are neither JPEG nor PNG | `Ảnh phải là JPEG hoặc PNG.` |
| any other field | not in the contract | `Trường này không được hỗ trợ.` |

The shoot job does not have to be `Hoàn thành` to upload; no source asks for that. Upload while a remaining payment is pending: see *Open decisions*.

Success `201`: `{ "photo": { … } }`, the new Preview photo. It is part of the booking's previews at once: the shoot job detail lists it, and the customer's photo choice in `gallery.md` will offer it.

## Stand-in files and real images

The contract-check of the assignment sends generated files for upload examples: `{{file:<name>.png:<size>}}` is a file of that size that starts with the PNG signature and is otherwise spaces, and `{{file:<name>.txt:<size>}}` has no signature. The server accepts the first kind by its first bytes, as this contract says, but it is not a picture a browser can draw. The examples use them only to check status codes, limits and field errors; they do not stand for preview content.

Real previews, when the mock is written, are real JPEG or PNG files kept in the repository and served offline. A separate HTTP test (not the contract-check) uploads a real JPEG and a real PNG, reads the photo back through `GET /api/previews/{photoId}` with the right token, and compares the bytes and the `Content-Type`; it also checks that another customer, another staff member and a request without a token cannot read it. The contract-check tool is not changed and is not asked to make valid images.

## Examples

**Order and data.** `staff-jobs.md` is the last file the contract-check sends, after `payments.md` and `reminders.md`, on one freshly started mock. From the examples of the earlier files, at that point:

- `GS-1022` (fixture customer An): `Đã đặt lịch`, deposit and remaining `Đã thanh toán`, photos chosen, all three jobs `Hoàn thành`, final link set by `bookings-admin.md`. Mai has its make-up job; Tuấn its shoot and edit jobs, all locked.
- `GS-1023`: moved to 25/10/2026 (which confirmed it and created its jobs) and then cancelled by `bookings-admin.md`. Its jobs remain, `Chưa bắt đầu`, with `Booking đã hủy`.
- `GS-1024` (Linh): `Đã đặt lịch` after the successful deposit `pay-2` in `payments.md`, remaining not paid, no photo choice; jobs `job-GS-1024-makeup` (Mai), `job-GS-1024-shoot` and `job-GS-1024-edit` (Tuấn), all `Chưa bắt đầu`.
- `GS-1021` is still `Chờ cọc 30%` and has no jobs.

These examples change GS-1024's shoot job (to `Hoàn thành`, back to `Đang làm`, then `Hoàn thành`) and its make-up job (to `Hoàn thành`), and add two stand-in previews to GS-1024. They create no payment and change no booking status. No fixture is added; GS-1020 is not used.

**Not in the examples, for HTTP tests that read state or IDs from answers:**

- the shoot job locked by a pending remaining payment (rule 7): it needs a booking whose shoot is done and whose photos are chosen, so that `POST /api/payments` with `remaining` succeeds; the test reads the payment `id` and deadline from that answer, then tries to move the shoot job back and expects the time in the message;
- the edit job started once the photo choice is saved and the remaining paid (rule 9 lifted);
- reading an uploaded photo back with `GET /api/previews/{photoId}` (in `gallery.md`), with real files;
- a job list in `empty` mode, and `?mode=error`.

Tuấn's jobs. The first one is GS-1022's shoot, locked because the remaining is paid:

```http
GET /api/staff/jobs HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "jobs": [
  { "jobId": "job-GS-1022-shoot", "bookingCode": "GS-1022", "type": "shoot", "status": "Hoàn thành", "start": "2026-10-22T14:00:00+07:00", "end": "2026-10-22T16:00:00+07:00", "rooms": [ { "resource": "room:phong-b", "name": "Phòng B" } ], "bookingStatus": "Đã đặt lịch", "customerName": "An", "shootType": "Tốt nghiệp cá nhân", "package": "Gói Tốt nghiệp Premium", "extras": ["Trang điểm"], "readOnly": true, "notice": "Khách đã trả đủ 70%, việc này đã khóa.", "allowedStatuses": [] },
  …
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

Tuấn opens GS-1024's shoot job. He may change it and upload previews:

```http
GET /api/staff/jobs/job-GS-1024-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1024-shoot", "bookingCode": "GS-1024", "type": "shoot", "status": "Chưa bắt đầu", "start": "2026-10-24T14:00:00+07:00", "end": "2026-10-24T16:00:00+07:00", "rooms": [ { "resource": "room:phong-b", "name": "Phòng B" } ], "bookingStatus": "Đã đặt lịch", "customerName": "Nguyễn Thùy Linh", "shootType": "Tốt nghiệp cá nhân", "package": "Gói Tốt nghiệp Premium", "extras": ["Trang điểm"], "readOnly": false, "notice": null, "allowedStatuses": ["Đang làm", "Hoàn thành"], "previews": { "canUpload": true, "notice": null, "photos": [] } } }
```

Mai's make-up job is not Tuấn's:

```http
GET /api/staff/jobs/job-GS-1024-makeup HTTP/1.1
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

A job of the cancelled GS-1023 cannot be updated:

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

GS-1022 has its final link, so its edit job is locked:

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

Linh has not chosen photos nor paid 70%, so GS-1024's edit job cannot jump to `Hoàn thành`:

```http
PATCH /api/staff/jobs/job-GS-1024-edit HTTP/1.1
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
PATCH /api/staff/jobs/job-GS-1024-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Xong" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "status": "Chọn một trong ba trạng thái: Chưa bắt đầu, Đang làm, Hoàn thành." } } } }
```

Tuấn marks the shoot done straight from `Chưa bắt đầu` (PO 26):

```http
PATCH /api/staff/jobs/job-GS-1024-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1024-shoot", "status": "Hoàn thành", "bookingStatus": "Đã đặt lịch", "readOnly": false, "notice": null, "allowedStatuses": ["Chưa bắt đầu", "Đang làm"], "previews": { "canUpload": true, "notice": null, "photos": [] }, … } }
```

He moves it back, which is allowed while the remaining is unpaid and no remaining payment is pending:

```http
PATCH /api/staff/jobs/job-GS-1024-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Đang làm" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1024-shoot", "status": "Đang làm", "allowedStatuses": ["Chưa bắt đầu", "Hoàn thành"], … } }
```

```http
PATCH /api/staff/jobs/job-GS-1024-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1024-shoot", "status": "Hoàn thành", … } }
```

Mai finishes the make-up. The booking's status does not change:

```http
PATCH /api/staff/jobs/job-GS-1024-makeup HTTP/1.1
Authorization: Bearer {{token:mai}}
Content-Type: application/json

{ "status": "Hoàn thành" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1024-makeup", "type": "makeup", "status": "Hoàn thành", "bookingStatus": "Đã đặt lịch", "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T14:00:00+07:00", "rooms": [], … } }
```

Tuấn uploads a preview. The file is a 1 KB stand-in that starts with the PNG signature:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1024-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photo=@{{file:anh-001.png:1KB}};type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "photo": { "photoId": "ph-GS-1024-001", "bookingCode": "GS-1024", "url": "/api/previews/ph-GS-1024-001", "alt": "Ảnh xem trước 001 của booking GS-1024", "uploadedAt": "…" } }
```

A file of exactly 2 MiB is accepted:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1024-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photo=@{{file:anh-002.png:2MB}};type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "photo": { "photoId": "ph-GS-1024-002", "bookingCode": "GS-1024", "url": "/api/previews/ph-GS-1024-002", "alt": "Ảnh xem trước 002 của booking GS-1024", "uploadedAt": "…" } }
```

A larger file is refused and nothing is kept:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1024-shoot/photos \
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
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1024-shoot/photos \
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
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1024-shoot/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "anh=@{{file:anh-003.png:1KB}};type=image/png"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "photo": "Chọn một ảnh JPEG hoặc PNG.", "anh": "Trường này không được hỗ trợ." } } } }
```

Mai is not the photographer of GS-1024:

```sh
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1024-shoot/photos \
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
curl -X POST http://localhost:3001/api/staff/jobs/job-GS-1024-edit/photos \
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

The shoot job now lists the two previews:

```http
GET /api/staff/jobs/job-GS-1024-shoot HTTP/1.1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "job": { "jobId": "job-GS-1024-shoot", "status": "Hoàn thành", "previews": { "canUpload": true, "notice": null, "photos": [
  { "photoId": "ph-GS-1024-001", "bookingCode": "GS-1024", "url": "/api/previews/ph-GS-1024-001", "alt": "Ảnh xem trước 001 của booking GS-1024", "uploadedAt": "…" },
  { "photoId": "ph-GS-1024-002", "bookingCode": "GS-1024", "url": "/api/previews/ph-GS-1024-002", "alt": "Ảnh xem trước 002 của booking GS-1024", "uploadedAt": "…" }
] }, … } }
```

## Open decisions

Not settled by a PO decision or a confirmation; this contract does not choose them:

1. **When the pending-payment lock of rule 7 ends.** Vy confirmed the lock while a remaining payment is `Chờ thanh toán` and not past its deadline. Still to confirm with Vy: whether a payment past its deadline without an outcome, or `Thất bại`, unlocks the shoot job at once; and which deadline field the server reads (`payments.md` does not list `expiresAt` yet). Until then the message of rule 7 needs that deadline.
2. **Upload while a remaining payment is pending.** The agreed rule refuses uploads only once the remaining is paid. Whether an upload is also refused while it is `Chờ thanh toán` is not decided.
3. **The bytes endpoint.** `GET /api/previews/{photoId}` and who may read it are to be written in `gallery.md`.
4. **Where the edit job gets its photo count.** The edit job may need the number of chosen photos; that comes with `gallery.md`, so it is not a field here yet.

## Changes

- 2026-11-27: first version, four endpoints, and `413 FILE_TOO_LARGE` for the upload. No mock handler or front-end code calls them yet.
