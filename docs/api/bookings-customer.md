# Customer bookings — My bookings and appointment details (F7)

Owner: Vy. Shared conventions, token and error envelope: [README.md](README.md).

These two read-only endpoints serve G7. They read the same booking, accepted-proposal snapshots and payment attempts as [bookings-admin.md](bookings-admin.md), not a second customer booking store. All four booking statuses are included: `Chờ cọc 30%`, `Đã đặt lịch`, `Đã hủy`, `Hoàn thành`.

## The booking object

PA#4 adds the derived boolean `progress.canPayRemaining`: true only for an owned Đã đặt lịch booking with a paid deposit, a completed shoot, a nonempty saved selection and no paid remaining payment. It is calculated on every read, never stored as a flag. A shoot rollback after payment failure/expiry makes it false (PO 34). The F7 screen uses this current server decision instead of a stale gallery response; the legacy PA#3 mock may omit this field. Staff rollback/editing guards and photo-selection locking remain with their feature owners.

The object is exactly the public booking object of [bookings-admin.md, Fields shared with the customer flow](bookings-admin.md#fields-shared-with-the-customer-flow). No customer-only copy or calculated payment flag is stored.

| Fields | Type and meaning |
| --- | --- |
| `code`, `conversationId` | Strings: booking code and originating conversation |
| `customerId`, `customerName`, `createdBy` | Strings: booking owner, display name and creating Admin ID |
| `status` | One of the four booking statuses above |
| `shootType`, `packageId`, `package` | Strings: the agreed shoot type and package snapshot |
| `editedPhotos` | Positive integer: the historical booking's photo limit |
| `price`, `deposit`, `remaining` | Integer đồng. The agreed total, its rounded 30% deposit and total minus deposit. These are amounts owed, not flags indicating payment |
| `headcount` | Integer for a per-person booking, omitted for a fixed-price booking |
| `extras` | List of the agreed extra names, with no surcharge |
| `items` | Chronological list of agreed milestones: `label`, `resources` (list of keys), `start`, `end` (ISO 8601 with `+07:00`). Ranges are half-open |
| `assignments` | Object of the booking's assigned staff account IDs, as specified in the Admin contract |
| `payments` | All this booking's payment attempts in creation order, each the complete [payments.md](payments.md) object, including `expiresAt`. Empty when no attempt exists |
| `finalFileUrl` | Absolute HTTPS URL or `null`, as set by Admin |

Internal `jobs` and the legacy `photosChosen` flag are not exposed. The API returns historical package, price, limit and milestones, without repricing or replacing them from today's catalogue. Reading an expired payment applies the existing payment deadline rule; a pending attempt at or past `expiresAt` becomes `Thất bại` with `settledAt` equal to its deadline. It never confirms or cancels a booking.

The customer displays the deposit and remaining payment histories separately; a paid deposit may coexist with `Chờ cọc 30%` after a slot clash. The screen must not infer the payment status from the booking status or the amounts alone.

## Payment and reminder integration

- Start a payment with the existing `POST /api/payments`, then follow its `redirectUrl` (`/thanh-toan-thu/<id>` in PA#3). Read and settle that payment through the existing payment endpoints. There is no new gateway or payment endpoint here.
- After a payment outcome, reload the booking detail and the existing `GET /api/reminders`. Failed payments do not confirm bookings. A successful deposit still rechecks resources before holding the slot. A retained deposit is shown in `payments` even when that recheck returned `SLOT_CLASH`.
- [reminders.md](reminders.md) supplies only the caller's reminders, their earliest real milestone, channels and e-mail status (`Chưa gửi`, `Đã gửi`, `Gửi lỗi`). The mock does not send real e-mail. No second reminder list is stored in a booking.
- PO 33: show the agreed schedule clearly. The reason an earlier 09:00 proposal clashed need not be repeated on this appointment view; it remains in the consultation. These endpoints do not invent an old proposed time or its clash reason.

## Access, validation and mock modes

Only authenticated `customer` users may call either endpoint. The role check precedes validation. There are no query parameters except the mock-only `mode`. No request body is accepted (including `{}`, `null` or a list); broken JSON uses the shared transport error. Validation of a detail code and query comes before looking up the booking, followed by ownership.

| Status | Code | Condition | Vietnamese message |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | Missing, malformed or unknown Bearer token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin; or a detail owned by another customer | `Bạn không có quyền thực hiện thao tác này.` |
| 400 | `VALIDATION_FAILED` | Unknown query key, a body, or malformed detail code | `Dữ liệu chưa hợp lệ.` with `details.fields` below |
| 400 | `VALIDATION_FAILED` | Broken JSON | `Nội dung gửi lên không phải JSON hợp lệ.` |
| 404 | `NOT_FOUND` | A valid detail code does not exist | `Không tìm thấy booking này.` |
| 500 | `INTERNAL` | Unexpected server error or mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Field messages: `code`: `Mã booking không đúng định dạng.`; `body`: `Không gửi nội dung cho thao tác này.`; every unknown query key: `Trường này không được hỗ trợ.`. A URL-decoded code must match `^GS-[0-9]{4,}$`; failed decoding is a malformed code. Validation errors collect the relevant fields. These reads do not create a booking or payment or change its appointment.

`slow` delays the response by 2 seconds. `error` answers 500 as above. `empty` empties every list in a successful response, including a detail's `items`, `extras` and `payments`, but retains its object and scalar fields. This only changes the response, not the stored records. Restarting the mock restores its seed.

## GET /api/bookings

Who: `customer`. Request body: none. Parameters: none except `mode`.

Success `200`: `{ "bookings": [Booking, …] }`, only the caller's bookings, descending by numeric booking code (newest-created code first). `[]` for a customer without bookings. Errors: 401, 403, 400 and 500 from the common table; there is no 404 for an empty list.

Examples run after `bookings-admin.md`, which creates Linh's GS-1024. Her historical GS-1020 is also present. They run before payments.md, so GS-1024 is still waiting for its deposit. The list uses wildcards for different codes and statuses; HTTP tests verify the order and each booking's actual data.

```http
GET /api/bookings HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "bookings": [ { "code": "…", "customerId": "u-linh", "items": [ … ], "payments": [ … ], … }, … ] }
```

```http
GET /api/bookings HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

```http
GET /api/bookings HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
GET /api/bookings?owner=u-an HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "owner": "Trường này không được hỗ trợ." } } } }
```

## GET /api/bookings/{code}

Who: `customer`, owner of the booking. Request body: none. `{code}`: as validated above. Query parameters: none except `mode`.

Success `200`: `{ "booking": Booking }`. The object is the same as the list entry and Admin detail, including its current payment history. Errors: all rows of the common table.

```http
GET /api/bookings/GS-1024 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1024", "conversationId": "conv-linh-1024", "customerId": "u-linh", "status": "Chờ cọc 30%", "packageId": "pkg-tot-nghiep-premium", "package": "Gói Tốt nghiệp Premium", "price": 1800000, "deposit": 540000, "remaining": 1260000, "editedPhotos": 30, "items": [ { "label": "…", "resources": [ … ], "start": "…", "end": "…" }, … ], "payments": [], "finalFileUrl": null, … } }
```

```http
GET /api/bookings/GS-1022 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
GET /api/bookings/GS-9999 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy booking này." } }
```

```http
GET /api/bookings/not-a-code HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "code": "Mã booking không đúng định dạng." } } } }
```

The PA#3 mock's error mode (`?mode=error` on the GS-1020 read, answered `500`) is kept, unchanged, in the preserved PA#3 contract [mock/pa3/bookings-customer.md](mock/pa3/bookings-customer.md), which the mock is checked against.

PA#4 only: a normal read of the historical booking succeeds on its own fresh seed. Express does not simulate mock error modes.

```http
GET /api/bookings/GS-1020 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1020", "customerId": "u-linh", ... } }
```

## Changes

- 2026-12-19: Seed data only. Phúc's GS-1019 now has four previews and a choice of three, all `Đã xong` ([gallery.md](gallery.md#examples)), so his list and `GET /api/bookings/GS-1019` answer `progress.previewsUploaded` `true` and `progress.editing` `{"done":3,"total":3}` instead of `false` and `null`; `canPayRemaining` stays `false`. No rule, field, error or `http` example changes.

- 2026-12-18 (recorded late): on 2026-12-08 (`c0ac8c71`) the GS-1020 read example wrote `?` where the contract's "anything here" marker `...` was meant; it now writes `...`. No endpoint, field or rule changed; this line was missing then.

- 2026-12-08: With Vy's explicit approval, scope the retained mock-error example to PA#3 and add the ordinary fresh-seed read for PA#4. The runners select only the declared target, without changing Express behavior or the original checker.

- 2026-12-07: Add optional PA#4 progress.canPayRemaining derived on reads for live F7 eligibility under PO 34. The PA#3 mock may omit this extension.

- 2026-11-30: Fix malformed-body handling for both reads. A nonempty whitespace-only body is invalid JSON and returns the shared `400 VALIDATION_FAILED` message. A zero-byte body remains valid, and authentication and role checks still come first (`cf81f19`, `dd58597`).

- 2026-11-29: Defined the customer's list and detail for F7 before their mock implementation, using the existing Admin booking object, payment flow and reminder API. No new payment or reminder endpoint.
- 2026-12-16: Moved the PA#3-only mock error-mode example (`?mode=error` → 500) out of this file; it stays verbatim in `mock/pa3/bookings-customer.md`. The course checker reads every example here and has no milestone markers, so this file now holds only what Express answers. No endpoint, status or field changed.
