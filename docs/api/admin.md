# Admin — Admin accounts and system settings

Owner: Vy. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts).

Only the `superadmin` uses this file. The superadmin lists and creates Admin accounts and sets the system settings: the opening hours and how many hours before a shoot a reminder goes out. The superadmin never handles bookings, and `admin`, `staff` and `customer` get `403` on every endpoint here.

PA#4 request validation: authentication and role precede endpoint validation. Reads accept no body; a body returns 400 VALIDATION_FAILED with `details.fields.body: "Không gửi nội dung cho thao tác này."`. There are no query parameters except the legacy mock-only string `mode`, which Express ignores. Other query keys return 400 VALIDATION_FAILED with `details.fields.<key>: "Trường này không được hỗ trợ."`; a non-string mode is refused likewise. These use the common message `Dữ liệu chưa hợp lệ.`. Settings writes are atomic and preserve an omitted reminderSendWindow. This does not enable mock error simulation on Express.

The superadmin can list and create Admin accounts. Accounts are not edited or deleted. Optional account locking/unlocking is implemented at Vy's request on 7 December 2026, using the status endpoint below.

## PATCH /api/admin/accounts/status

Superadmin only. JSON body has exactly `ids` and `status`. `ids` is a nonempty array of at most 100 distinct strings matching `^u-[a-z0-9-]+$`. `status` is `active` or `locked`. A single-row action uses a one-element ids array. No role, password or other account property is changed.

Success 200: `{ "accounts": [ … ] }`, the affected public accounts in the same shape as GET accounts. Repeating a status is safe. The operation is atomic: every ID must exist and have role admin; missing/non-Admin IDs return 404 NOT_FOUND, `Không tìm thấy đầy đủ tài khoản Admin đã chọn.`, and nothing is changed. This also prevents targeting customers, Staff, Superadmin or the caller's own Superadmin account.

Authentication/role errors and query validation are as above. Invalid/missing ids returns 400 VALIDATION_FAILED with fields.ids `Chọn từ 1 đến 100 tài khoản Admin hợp lệ, không trùng nhau.`. Invalid/missing status uses fields.status `Chọn trạng thái active hoặc locked.`. Unknown body fields use the shared unknown-field message. Locked accounts cannot sign in or use an already issued JWT: requireAuth reads the current database status on every request. Unlocking restores access subject to token validity; it does not extend expired tokens or change passwords. Unexpected errors return the common 500 shape.

Examples temporarily lock Thảo, then restore her before later contract resources run:

```http
PATCH /api/admin/accounts/status HTTP/1.1
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{ "ids": ["u-thao"], "status": "locked" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "accounts": [ { "id": "u-thao", "name": "Thảo", "email": "thao@gradstudio.test", "role": "admin", "createdAt": "…", "status": "locked", "jobTitle": "Quản lý studio", "lastLoginAt": "…" } ] }
```

```http
PATCH /api/admin/accounts/status HTTP/1.1
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{ "ids": ["u-thao"], "status": "active" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "accounts": [ { "id": "u-thao", "name": "Thảo", "email": "thao@gradstudio.test", "role": "admin", "createdAt": "…", "status": "active", "jobTitle": "Quản lý studio", "lastLoginAt": "…" } ] }
```

## GET /api/admin/accounts

Who may call it: `superadmin` only.

There are no parameters. The list is ordered by `createdAt`, oldest first.

Success `200`: `{ "accounts": [ … ] }`. Each account:

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | The account's id, for example `u-thao` |
| `name` | string | The Admin's name |
| `email` | string | The e-mail they sign in with |
| `role` | string | Always `admin` |
| `createdAt` | string | ISO 8601 with `+07:00` |
| `status` | string | `active` or `locked`; shown as Hoạt động or Đã khóa. There is no invited status or invitation workflow. |
| `jobTitle` | string | Display title, initially Quản lý studio. It does not grant additional permissions. |
| `lastLoginAt` | string or null | Actual last successful sign-in, ISO 8601 `+07:00`; null until one is recorded. |

Errors:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `superadmin` | `Bạn không có quyền thực hiện thao tác này.` |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Data the examples need, so the starting data of the mock (and of the PA#4 seed) has to provide it: the Admin `thao` (`u-thao`, `thao@gradstudio.test`) is the first account of the list, and no account with the e-mail `phuong@gradstudio.test` exists.

Example. The superadmin opens the Admin accounts:

```http
GET /api/admin/accounts HTTP/1.1
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "accounts": [ { "id": "u-thao", "name": "Thảo", "email": "thao@gradstudio.test", "role": "admin", "createdAt": "…", "status": "active", "jobTitle": "Quản lý studio", "lastLoginAt": "…" }, … ] }
```

## POST /api/admin/accounts

Who may call it: `superadmin` only. The new account has the role `admin` and can sign in at once with the e-mail and the password sent here.

Request body (JSON):

| Field | Type | Required | Limits |
| --- | --- | --- | --- |
| `name` | string | yes | Not empty, at most 100 characters |
| `email` | string | yes | Not empty. Form `name@domain.tld` with no spaces (matches `^[^\s@]+@[^\s@]+\.[^\s@]+$`). At most 254 characters. Not used by another account, whatever the case of the letters |
| `password` | string | yes | 8 to 100 characters |

A field that is not in this table, `role` included, is refused with `400`: `details.fields` has the name of that field as its key and the message `Trường này không được hỗ trợ.`.

Success `201`: `{ "account": { … } }`, the new account with the fields above. The password is never returned.

Errors, checked in this order:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `superadmin` | `Bạn không có quyền thực hiện thao tác này.` |
| 400 | `VALIDATION_FAILED` | A field is missing, has the wrong type or breaks its limits, the e-mail is already used, a field is not in the contract, or the body is not valid JSON. `details.fields` has one message per field | `Dữ liệu chưa hợp lệ.` (for broken JSON: `Nội dung gửi lên không phải JSON hợp lệ.`) |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Field messages used in `details.fields`:

| Field | Case | Message |
| --- | --- | --- |
| `name` | missing or empty | `Nhập tên.` |
| `name` | longer than 100 | `Tên tối đa 100 ký tự.` |
| `email` | missing or empty | `Nhập e-mail.` |
| `email` | wrong form | `E-mail không đúng định dạng.` |
| `email` | longer than 254 | `E-mail tối đa 254 ký tự.` |
| `email` | already used by an account | `E-mail này đã được dùng.` |
| `password` | missing or empty | `Nhập mật khẩu.` |
| `password` | shorter than 8 or longer than 100 | `Mật khẩu phải từ 8 đến 100 ký tự.` |
| any other field | not in the contract | `Trường này không được hỗ trợ.` |

Examples. The superadmin creates another Admin:

```http
POST /api/admin/accounts HTTP/1.1
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{ "name": "Phương", "email": "phuong@gradstudio.test", "password": "demo1234" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "account": { "id": "…", "name": "Phương", "email": "phuong@gradstudio.test", "role": "admin", "createdAt": "…", "status": "active", "jobTitle": "Quản lý studio", "lastLoginAt": null } }
```

An e-mail that an account already uses is refused on that field:

```http
POST /api/admin/accounts HTTP/1.1
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{ "name": "Thảo hai", "email": "thao@gradstudio.test", "password": "demo1234" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "email": "E-mail này đã được dùng." } } } }
```

A form with several mistakes gets one message for each field:

```http
POST /api/admin/accounts HTTP/1.1
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{ "name": "", "email": "khong-phai-email", "password": "123" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "name": "Nhập tên.", "email": "E-mail không đúng định dạng.", "password": "Mật khẩu phải từ 8 đến 100 ký tự." } } } }
```

An Admin may not create accounts:

```http
POST /api/admin/accounts HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "name": "Khôi", "email": "khoi@gradstudio.test", "password": "demo1234" }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

## GET /api/admin/settings

Who may call it: `superadmin` only.

Success `200`: `{ "settings": { … } }`:

| Field | Type | Meaning |
| --- | --- | --- |
| `openingHours` | object | Seven daily ranges `{ "open": "HH:MM", "close": "HH:MM", "closed": <boolean> }` after a weekly save, or the initial/legacy `weekday` and `weekend` ranges without `closed`. See PUT below for both complete shapes. |
| `reminderLeadHours` | integer | How many hours before the earliest milestone of a booking its reminder goes out (rule R4). 24 unless changed |
| `reminderSendWindow` | optional object | Daily sending interval in Vietnam time: `start`, `end` as 24-hour `HH:MM`. The legacy response omits it until explicitly saved; absence means the default 07:00–21:00 window. Both endpoints are inclusive. |

Errors are the same as for `GET /api/admin/accounts`.

Data the examples need: the starting settings are weekday 08:00–20:00, weekend 07:30–20:00 and `reminderLeadHours` 24.

Example:

```http
GET /api/admin/settings HTTP/1.1
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "settings": { "openingHours": { "weekday": { "open": "08:00", "close": "20:00" }, "weekend": { "open": "07:30", "close": "20:00" } }, "reminderLeadHours": 24 } }
```

## PUT /api/admin/settings

The preferred `openingHours` shape has exactly seven keys: `monday`, `tuesday`, `wednesday`, `thursday`, `friday`, `saturday`, `sunday`. Each has required `open`, `close` (valid 24-hour HH:MM, close later than open) and `closed` (boolean). A closed day accepts no new proposal, booking, reschedule or availability suggestion, even inside its retained clock range. Checks use Vietnam time and half-open intervals; an end exactly at closing remains valid. Existing bookings are not cancelled or moved by this setting.

For compatibility, the existing two-key `weekday`/`weekend` body remains accepted unchanged. A request must use exactly one complete shape, never mix them. GET and successful PUT return the shape last saved; the initial seed keeps the legacy shape. The new S2 UI expands that initial API schedule to seven daily rows, then saves all seven. A legacy PUT deliberately replaces any per-day overrides. `reminderLeadHours` keeps its existing 1–168-hour rule. Both email and account channels remain mandatory and cannot be disabled.

Errors in the weekly shape use paths such as `openingHours.monday.closed`, `openingHours.monday.open` and `openingHours.monday.close`. A missing/nonboolean closed flag has the field message `Chọn trạng thái mở cửa hợp lệ.`. Unknown keys and invalid/missing times use the existing validation messages. No partial write is performed. Account creation still creates an active Admin using a password; account status fields are read-only here. Locked Admins cannot sign in or use their mock token (see auth.md).

Who may call it: `superadmin` only. It replaces both settings, so the body has every field of the table below.

Request body (JSON):

| Field | Type | Required | Limits |
| --- | --- | --- | --- |
| `openingHours.weekday.open`, `.close` | string | yes | `HH:MM` on a 24-hour clock (matches `^([01][0-9]\|2[0-3]):[0-5][0-9]$`); `close` is later than `open` |
| `openingHours.weekend.open`, `.close` | string | yes | The same |
| `reminderLeadHours` | integer | yes | 1 to 168 |
| `reminderSendWindow` | object | no | Exactly `start` and `end`, valid 24-hour `HH:MM`, with `start < end`; overnight windows are refused. Omission preserves the saved window, or the implicit default 07:00–21:00 on a legacy instance. |

A field that is not in this table is refused with `400`, as for `POST /api/admin/accounts`.

Success `200`: `{ "settings": { … } }`, the settings as saved. A change of `reminderLeadHours` applies to reminders created after it.

Sending-window decisions confirmed by Vy on 2 December 2026: first subtract `reminderLeadHours` from the earliest milestone. Keep a nominal time inside the inclusive sending interval. If it is earlier than `start`, use `end` on the preceding Vietnam calendar day; if later than `end`, use `end` on the same day. Never move it later than the nominal time. This interval controls notifications, independently of studio opening hours. Changes affect newly created/recalculated reminders only; existing reminders and historical timestamps are retained (PO 31). The UI shows these actual rules rather than Figma's fixed "20:00 hôm trước" wording.

Window validation is atomic, using the shared 400 envelope and `details.fields`: a non-object uses `reminderSendWindow: "Nhập khung giờ gửi nhắc."`; a missing or malformed clock uses `reminderSendWindow.start` or `.end: "Giờ không đúng định dạng."`; an end not later than start uses `.end: "Giờ kết thúc phải sau giờ bắt đầu."`. Unknown window keys use the shared unknown-field message. The same role, mode and other errors of this PUT still apply. The S2 UI provides the window and both fixed channels; it does not expose a new channel-setting API.

Errors, checked in this order:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `superadmin` | `Bạn không có quyền thực hiện thao tác này.` |
| 400 | `VALIDATION_FAILED` | A field is missing, has the wrong type or breaks its limits, a field is not in the contract, or the body is not valid JSON. `details.fields` has one message per field, keyed like `openingHours.weekday.close` | `Dữ liệu chưa hợp lệ.` (for broken JSON: `Nội dung gửi lên không phải JSON hợp lệ.`) |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Field messages used in `details.fields`:

| Field | Case | Message |
| --- | --- | --- |
| `openingHours` | missing or not an object | `Nhập giờ mở cửa.` |
| `openingHours.weekday.open`, `.close`, `openingHours.weekend.open`, `.close` | missing or wrong form | `Giờ không đúng định dạng.` |
| `openingHours.weekday.close`, `openingHours.weekend.close` | not later than `open` | `Giờ đóng cửa phải sau giờ mở cửa.` |
| `reminderLeadHours` | missing, not an integer, or outside 1 to 168 | `Số giờ nhắc trước phải là số nguyên từ 1 đến 168.` |
| any other field | not in the contract | `Trường này không được hỗ trợ.` |

Examples. The studio closes at 20:30 at the weekend. The examples keep `reminderLeadHours` at 24, because the examples of `reminders.md`, sent later, compute `sendAt` from it:

```http
PUT /api/admin/settings HTTP/1.1
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{ "openingHours": { "weekday": { "open": "08:00", "close": "20:00" }, "weekend": { "open": "07:30", "close": "20:30" } }, "reminderLeadHours": 24 }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "settings": { "openingHours": { "weekday": { "open": "08:00", "close": "20:00" }, "weekend": { "open": "07:30", "close": "20:30" } }, "reminderLeadHours": 24 } }
```

Closing before opening, and a reminder set 500 hours ahead, are refused field by field:

```http
PUT /api/admin/settings HTTP/1.1
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{ "openingHours": { "weekday": { "open": "20:00", "close": "08:00" }, "weekend": { "open": "07:30", "close": "20:30" } }, "reminderLeadHours": 500 }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "openingHours.weekday.close": "Giờ đóng cửa phải sau giờ mở cửa.", "reminderLeadHours": "Số giờ nhắc trước phải là số nguyên từ 1 đến 168." } } } }
```

An Admin may not read the settings:

```http
GET /api/admin/settings HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

## Seven-day settings example

This retains the earlier example's 20:30 weekend closing so later examples on the same mock keep their times. Other weekdays can subsequently be edited independently.

```http
PUT /api/admin/settings HTTP/1.1
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{
  "openingHours": {
    "monday": {
      "open": "08:00",
      "close": "20:00",
      "closed": false
    },
    "tuesday": {
      "open": "08:00",
      "close": "20:00",
      "closed": false
    },
    "wednesday": {
      "open": "08:00",
      "close": "20:00",
      "closed": false
    },
    "thursday": {
      "open": "08:00",
      "close": "20:00",
      "closed": false
    },
    "friday": {
      "open": "08:00",
      "close": "20:00",
      "closed": false
    },
    "saturday": {
      "open": "07:30",
      "close": "20:30",
      "closed": false
    },
    "sunday": {
      "open": "07:30",
      "close": "20:30",
      "closed": false
    }
  },
  "reminderLeadHours": 24
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "settings": {
  "openingHours": {
    "monday": {
      "open": "08:00",
      "close": "20:00",
      "closed": false
    },
    "tuesday": {
      "open": "08:00",
      "close": "20:00",
      "closed": false
    },
    "wednesday": {
      "open": "08:00",
      "close": "20:00",
      "closed": false
    },
    "thursday": {
      "open": "08:00",
      "close": "20:00",
      "closed": false
    },
    "friday": {
      "open": "08:00",
      "close": "20:00",
      "closed": false
    },
    "saturday": {
      "open": "07:30",
      "close": "20:30",
      "closed": false
    },
    "sunday": {
      "open": "07:30",
      "close": "20:30",
      "closed": false
    }
  },
  "reminderLeadHours": 24
} }
```

### Sending-window examples

The legacy opening-hours body stays valid; explicitly saving a window adds it to the answer. The weekend close remains 20:30 for the later availability examples.

```http
PUT /api/admin/settings HTTP/1.1
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{ "openingHours": { "weekday": { "open": "08:00", "close": "20:00" }, "weekend": { "open": "07:30", "close": "20:30" } }, "reminderLeadHours": 24, "reminderSendWindow": { "start": "07:00", "end": "21:00" } }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "settings": { "openingHours": { "weekday": { "open": "08:00", "close": "20:00" }, "weekend": { "open": "07:30", "close": "20:30" } }, "reminderLeadHours": 24, "reminderSendWindow": { "start": "07:00", "end": "21:00" } } }
```

```http
PUT /api/admin/settings HTTP/1.1
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{ "openingHours": { "weekday": { "open": "08:00", "close": "20:00" }, "weekend": { "open": "07:30", "close": "20:30" } }, "reminderLeadHours": 24, "reminderSendWindow": { "start": "21:00", "end": "07:00" } }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "reminderSendWindow.end": "Giờ kết thúc phải sau giờ bắt đầu." } } } }
```

## Changes

- 2026-12-07: Add Superadmin-only atomic single/bulk Admin locking and unlocking, approved by Vy; existing accounts/settings shapes and role boundaries are retained.

- 2026-12-07: Specify PA#4 read-body and query validation before implementing the four existing F11 endpoints; retain the account/settings shapes and R9 setting names.

- 2026-12-02: Clarify that reads may return the initial/legacy weekday and weekend ranges or seven daily rows after a weekly save, so callers handle both supported response shapes. Align the example heading with account creation by Superadmin (`2db96ab`, `1e70452`).
- 2026-11-25: Define Superadmin-only Admin account creation/listing and studio settings reads/writes for F11 (`2ea7fe0`).

- 2026-12-02: add the optional, backward-compatible reminder sending window and nearest-earlier allowed send time, confirmed by Vy while aligning S2 with Figma. Keep both channels mandatory and existing reminders unchanged.

- 2026-12-02: expose active/locked account status, display title and actual last sign-in for S1 search/filter. No invited status, invitation, account edit/delete or lock-management action is added. Extend settings with seven daily open/closed ranges while retaining the complete legacy body; scheduling uses the saved day in Vietnam time.
