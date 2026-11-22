# Availability — the clash check

Owner: Vy. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts).

The check only **answers**; it never books or holds a slot. A booking in `Chờ cọc 30%` does not hold a slot either, so only bookings in `Đã đặt lịch` and the busy blocks of people and rooms count as busy. Ranges are half-open `[start, end)`: 12:00–13:00 does not clash with 08:00–12:00.

## POST /api/availability/check

Who may call it: `admin` only. `superadmin`, `staff` and `customer` get `403`.

Request body (JSON):

| Field | Type | Required | Limits |
| --- | --- | --- | --- |
| `items` | array | yes | 1 to 10 items |
| `items[].resources` | array of string | yes | 1 to 5 distinct entries, each `staff:<name>` or `room:<name>` (matches `^(staff\|room):[a-z0-9-]+$`), for example `staff:mai`, `staff:tuan`, `room:phong-b` |
| `items[].start` | string | yes | ISO 8601 with the `+07:00` offset |
| `items[].end` | string | yes | ISO 8601 with the `+07:00` offset, later than `start` |

A field that is not in this table is refused with `400`: `details.fields` has the name of that field as its key and the message `Trường này không được hỗ trợ.`. Each item is checked against the existing bookings and busy blocks. The items of one request are also checked against each other: the same resource in two items whose ranges overlap is a clash, even when the stored schedule is free.

Success `200`:

| Field | Type | Meaning |
| --- | --- | --- |
| `available` | boolean | `true` when no item clashes |
| `clashes` | array | Empty when `available` is `true` |
| `clashes[].itemIndex` | integer | Position of the item in the request, from 0 |
| `clashes[].resource` | string | The resource that is busy, as written in the request |
| `clashes[].busyFrom`, `clashes[].busyTo` | string | The whole busy block that overlaps the item, ISO 8601 with `+07:00`. For a clash between two items, the range of the earlier item |
| `clashes[].otherItemIndex` | integer or `null` | `null` when the item clashes with a stored booking or busy block. When it clashes with another item of the same request, the position of the earlier item; the clash is then reported once, on the later item (`itemIndex`) |
| `clashes[].message` | string | Vietnamese, says in words who or what is busy and from when to when, for example `Mai bận 08:00–12:00 ngày 24/10/2026.` |
| `suggestion` | object or `null` | A free alternative, see below |
| `suggestion.items` | array | Same shape as the request's `items`, at times when every resource is free. Item *n* keeps the `resources` and the length (`end` − `start`) of request item *n*, in the same order; only `start` and `end` move |
| `suggestion.note` | string | Vietnamese, says the free times in words |

`suggestion` is `null` when nothing clashes, and also `null` when something clashes but no free alternative was found. When every clash is between items of the request (`otherItemIndex` is not `null`), `suggestion` is `null` too: the request contradicts itself, and the admin chooses which item to move. A clash is still answered with `200` and `available: false`: this is a question, not a write. `409 SLOT_CLASH` belongs to the endpoints that write, such as creating a booking.

Errors:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 400 | `VALIDATION_FAILED` | A field is missing, has the wrong type or breaks its limits, a field is not in the contract, or the body is not valid JSON. `details.fields` has one message per field, keyed like `items[0].end` | `Dữ liệu chưa hợp lệ.` (for broken JSON: `Nội dung gửi lên không phải JSON hợp lệ.`) |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `admin` | `Bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | A resource in the request does not exist; `details.resource` names it | `Không tìm thấy người hoặc phòng này.` |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Field messages used in `details.fields`:

| Field | Case | Message |
| --- | --- | --- |
| `items` | missing, empty or not an array | `Nhập ít nhất một khung giờ.` |
| `items` | more than 10 | `Tối đa 10 khung giờ.` |
| `items[n].resources` | missing or empty | `Chọn ít nhất một người hoặc phòng.` |
| `items[n].resources` | more than 5, repeated, or an entry in the wrong form | `Danh sách người và phòng không hợp lệ.` |
| `items[n].start`, `items[n].end` | missing or wrong form | `Giờ không đúng định dạng.` |
| `items[n].end` | not later than `start` | `Giờ kết thúc phải sau giờ bắt đầu.` |
| any other field | not in the contract | `Trường này không được hỗ trợ.` |

Data the examples need, so the starting data of the mock (and of the PA#4 seed) has to provide it. On 24/10/2026: `staff:mai` is busy 08:00–12:00 and free 12:00–14:00; `staff:tuan` is free 09:00–11:00 and 14:00–17:00; `room:phong-b` is free 09:00–11:00 and 14:00–16:00.

Examples. Linh asked for a graduation shoot at 09:00, with make-up before it. Make-up 08:00–09:00 with Mai clashes with her busy block, so the studio gets a free alternative:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-24T08:00:00+07:00", "end": "2026-10-24T09:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T09:00:00+07:00", "end": "2026-10-24T11:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": false,
  "clashes": [
    { "itemIndex": 0, "resource": "staff:mai", "busyFrom": "2026-10-24T08:00:00+07:00", "busyTo": "2026-10-24T12:00:00+07:00", "otherItemIndex": null, "message": "Mai bận 08:00–12:00 ngày 24/10/2026." }
  ],
  "suggestion": {
    "items": [
      { "resources": ["staff:mai"], "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T14:00:00+07:00" },
      { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T14:00:00+07:00", "end": "2026-10-24T16:00:00+07:00" }
    ],
    "note": "Mai bận đến 12:00. Giờ trống cho cả ba: trang điểm 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn ở Phòng B."
  } }
```

The suggested times are free, so a second check answers `available: true`, with no clashes and no suggestion:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T14:00:00+07:00" },
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T14:00:00+07:00", "end": "2026-10-24T16:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": true, "clashes": [], "suggestion": null }
```

A range that starts exactly when the busy block ends does not clash:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-24T12:00:00+07:00", "end": "2026-10-24T13:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": true, "clashes": [], "suggestion": null }
```

An item that overlaps another item of the same request clashes with it, even though the stored schedule is free. Tuấn cannot do 14:00–16:00 and 15:00–17:00 at once; the clash is reported once, on the later item, and there is no suggestion:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T14:00:00+07:00", "end": "2026-10-24T16:00:00+07:00" },
  { "resources": ["staff:tuan"], "start": "2026-10-24T15:00:00+07:00", "end": "2026-10-24T17:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": false,
  "clashes": [
    { "itemIndex": 1, "resource": "staff:tuan", "busyFrom": "2026-10-24T14:00:00+07:00", "busyTo": "2026-10-24T16:00:00+07:00", "otherItemIndex": 0, "message": "Tuấn được xếp hai việc trùng nhau: 14:00–16:00 và 15:00–17:00 ngày 24/10/2026." }
  ],
  "suggestion": null }
```

An item whose end is not later than its start gets one message for that field:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T13:00:00+07:00" }
] }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "items[0].end": "Giờ kết thúc phải sau giờ bắt đầu." } } } }
```

A customer may not run the check:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T14:00:00+07:00" }
] }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

## Changes
