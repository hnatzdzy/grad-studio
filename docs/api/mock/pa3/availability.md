# Availability — people, rooms and the clash check

Owner: Vy. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts).

The check only **answers**; it never books or holds a slot. A booking in `Chờ cọc 30%` does not hold a slot either, so only bookings in `Đã đặt lịch` and the busy blocks of people and rooms count as busy. Ranges are half-open `[start, end)`: 12:00–13:00 does not clash with 08:00–12:00.

The check also says when an item lies outside the **opening hours** (PO decision 22). The opening hours are the current `openingHours` setting of the superadmin ([admin.md](admin.md)): `weekday` for Monday to Friday, `weekend` for Saturday and Sunday. A date in the past is not refused: 24/10/2026 is checked like any other day.

## GET /api/availability/resources

Who may call it: `admin` only. `superadmin`, `staff` and `customer` get `403`.

The people and rooms the Admin can put on a schedule, with the names to show. The `resource` keys are the ones `POST /api/availability/check` takes in `items[].resources`; `userId` is the account the Admin assigns to a job when creating a booking ([bookings-admin.md](bookings-admin.md)).

No request body. A query parameter other than `mode` is refused with `400`.

Success `200`:

| Field | Type | Meaning |
| --- | --- | --- |
| `staff` | array | The staff who can be scheduled, in the order of the starting data |
| `staff[].resource` | string | `staff:<name>`, for example `staff:mai` |
| `staff[].name` | string | The name to show, the same as in clash messages, for example `Mai` |
| `staff[].userId` | string | The staff account, for example `u-mai` |
| `staff[].jobs` | array of string | The kinds of job this person does: `makeup` (trang điểm), `shoot` (chụp ảnh), `edit` (chỉnh ảnh) |
| `rooms` | array | The rooms |
| `rooms[].resource` | string | `room:<name>`, for example `room:phong-b` |
| `rooms[].name` | string | The name to show, for example `Phòng B` |

Errors:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 400 | `VALIDATION_FAILED` | A query parameter other than `mode`; `details.fields` has its name as the key and `Trường này không được hỗ trợ.` | `Dữ liệu chưa hợp lệ.` |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `admin` | `Bạn không có quyền thực hiện thao tác này.` |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Data the examples need: the staff Mai (`staff:mai`, `u-mai`, make-up) and Tuấn (`staff:tuan`, `u-tuan`, shoot and edit), and the room Phòng B (`room:phong-b`).

Examples. Thảo opens the scheduling screen:

```http
GET /api/availability/resources HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "staff": [
    { "resource": "staff:mai", "name": "Mai", "userId": "u-mai", "jobs": ["makeup"] },
    { "resource": "staff:tuan", "name": "Tuấn", "userId": "u-tuan", "jobs": ["shoot", "edit"] }
  ],
  "rooms": [
    { "resource": "room:phong-b", "name": "Phòng B" }
  ] }
```

Without a token:

```http
GET /api/availability/resources HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

A customer may not read the list:

```http
GET /api/availability/resources HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

## POST /api/availability/check

Who may call it: `admin` only. `superadmin`, `staff` and `customer` get `403`.

Request body (JSON):

| Field | Type | Required | Limits |
| --- | --- | --- | --- |
| `items` | array | yes | 1 to 10 items |
| `items[].resources` | array of string | yes | 1 to 5 distinct entries, each `staff:<name>` or `room:<name>` (matches `^(staff\|room):[a-z0-9-]+$`), for example `staff:mai`, `staff:tuan`, `room:phong-b` |
| `items[].start` | string | yes | ISO 8601 with the `+07:00` offset |
| `items[].end` | string | yes | ISO 8601 with the `+07:00` offset, later than `start` |

A field that is not in this table is refused with `400`: `details.fields` has the name of that field as its key and the message `Trường này không được hỗ trợ.`. Each item is checked against the existing bookings and busy blocks, and against the opening hours. The items of one request are also checked against each other: the same resource in two items whose ranges overlap is a clash, even when the stored schedule is free.

Success `200`:

| Field | Type | Meaning |
| --- | --- | --- |
| `available` | boolean | `true` only when `clashes` and `outsideHours` are both empty |
| `clashes` | array | Empty when `available` is `true` |
| `clashes[].itemIndex` | integer | Position of the item in the request, from 0 |
| `clashes[].resource` | string | The resource that is busy, as written in the request |
| `clashes[].busyFrom`, `clashes[].busyTo` | string | The whole busy block that overlaps the item, ISO 8601 with `+07:00`. For a clash between two items, the range of the earlier item |
| `clashes[].otherItemIndex` | integer or `null` | `null` when the item clashes with a stored booking or busy block. When it clashes with another item of the same request, the position of the earlier item; the clash is then reported once, on the later item (`itemIndex`) |
| `clashes[].message` | string | Vietnamese, says in words who or what is busy and from when to when, for example `Mai bận 08:00–12:00 ngày 24/10/2026.` |
| `outsideHours` | array | Always present; empty when every item lies inside the opening hours. One entry per item outside them, in the order of the items |
| `outsideHours[].itemIndex` | integer | Position of the item in the request, from 0, as in `clashes[].itemIndex` |
| `outsideHours[].open`, `outsideHours[].close` | string | The opening hours of that day, `HH:MM` on a 24-hour clock, from the current setting (`weekday` or `weekend`) |
| `outsideHours[].message` | string | Vietnamese, says the item's time and the opening hours in words, for example `Lịch 06:00–07:00 ngày 24/10/2026 nằm ngoài giờ mở cửa 07:30–20:00.` |
| `suggestion` | object or `null` | A free alternative, see below |
| `suggestion.items` | array | Same shape as the request's `items`, at times when every resource is free and every item lies within that day's current opening hours. Item *n* keeps the `resources` and the length (`end` − `start`) of request item *n*, in the same order; only `start` and `end` move |
| `suggestion.note` | string | Vietnamese, says the free times in words |

An item lies inside the opening hours when it starts at or after `open` and ends at or before `close` on the day it starts, in Vietnam time: the end is half-open too, so an item ending exactly at `close` is inside. Whether the day is `weekday` or `weekend` is decided by the day the item starts. An item that ends on a later day is outside. The current setting is read at each check, so a change by the superadmin applies to the next check.

`suggestion` is `null` when nothing clashes, and also `null` when something clashes but no free alternative was found, or when an item lies outside the opening hours. When every clash is between items of the request (`otherItemIndex` is not `null`), `suggestion` is `null` too: the request contradicts itself, and the admin chooses which item to move. A clash is still answered with `200` and `available: false`: this is a question, not a write. `409 SLOT_CLASH` belongs to the endpoints that write, such as creating a booking.

Check the alternative against both resource occupancy and the current opening hours before returning it. If no alternative satisfies both, return `suggestion: null` and preserve the original request's `clashes` and `outsideHours`. For example, if Saturday closes at 12:00, the GS-1024 morning clash must not offer the usual 13:00–16:00 alternative. Ending exactly at closing time remains valid.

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
  "outsideHours": [],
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

{ "available": true, "clashes": [], "outsideHours": [], "suggestion": null }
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

{ "available": true, "clashes": [], "outsideHours": [], "suggestion": null }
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
  "outsideHours": [],
  "suggestion": null }
```

On a fresh seed the weekend opening hours are 07:30–20:00, so on Saturday 24/10/2026 the studio is open 07:30–20:00. Make-up at 06:00 is before opening. Nothing clashes, but the item is outside the opening hours:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["staff:mai"], "start": "2026-10-24T06:00:00+07:00", "end": "2026-10-24T07:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": false,
  "clashes": [],
  "outsideHours": [
    { "itemIndex": 0, "open": "07:30", "close": "20:00", "message": "Lịch 06:00–07:00 ngày 24/10/2026 nằm ngoài giờ mở cửa 07:30–20:00." }
  ],
  "suggestion": null }
```

An item that ends exactly at closing time is inside the opening hours:

```http
POST /api/availability/check HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "items": [
  { "resources": ["room:phong-b"], "start": "2026-10-24T19:00:00+07:00", "end": "2026-10-24T20:00:00+07:00" }
] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "available": true, "clashes": [], "outsideHours": [], "suggestion": null }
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

- 2026-12-05: The opening-hours examples use the weekend hours of a fresh seed, 07:30–20:00, instead of the 20:30 closing that the examples of admin.md used to leave behind: when the server is marked, each contract file runs on its own fresh seed. The rule is unchanged: an item ending exactly at closing time is inside.
- 2026-11-22: Define the clash-check endpoint and detect overlapping items in one request, even when the stored schedule is free. Add `otherItemIndex`, omit a suggestion for only self-clashes, and specify unknown-field errors and how suggestions preserve resources, lengths and order (`e9eadc2`, `e890402`, `2f3232a`, `66fbb22`).

- 2026-12-02: use the selected day's seven-day setting when saved, otherwise the legacy weekday/weekend range. A closed day returns `available: false`, no suggestion and an `outsideHours` entry with the retained open/close times and message `Studio đóng cửa ngày <dd/mm/yyyy>. Vui lòng chọn ngày khác.`. Existing response fields, half-open ranges and past-date access remain unchanged.

- 2026-11-30: Clarified that suggested alternatives must satisfy current opening hours as well as resource availability (PO 22); an invalid alternative is omitted without changing the original reasons or response shape.

- 2026-11-27: `GET /api/availability/resources` (people with their kinds of job, rooms, names to show). The check also answers `outsideHours` when an item lies outside the current opening hours (PO decision 22); `available` is `true` only when `clashes` and `outsideHours` are both empty; the four existing success examples carry `"outsideHours": []`.
