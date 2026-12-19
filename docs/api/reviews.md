# Booking reviews — Trải nghiệm của bạn (B5)

Owner: Vy. Shared conventions, authentication and errors: [README.md](README.md).

**Approved by Vy on 2026-12-11; implemented on `vy/booking-reviews`, not yet merged.** The original contract-only commit is `dbcde73`; implementation was authorised afterwards. The three endpoints pass this file's 21 strict examples on a fresh seed. Evidence is in [the review verification record](../../checks/booking-reviews-20261211/README.md). This is a resource-only result, not a claim that all PA#4 gates pass. The runner, checker and preserved PA#3 set remain unchanged. PR #91 is open for review by Hằng; merging still requires approval and the required checks.

## Scope and interface boundary

- Only the authenticated customer who owns a booking may submit its review, and only when its persisted status is exactly `Hoàn thành`.
- Completion is the existing successful **Nhận ảnh** operation in [gallery.md](gallery.md#post-apibookingscodereceive). Booking creation, deposit, completed shoot, payment of 70%, a final link or opening that link does not itself permit a review. This feature changes no booking/conversation status.
- Exactly one review per booking, stored in PostgreSQL and created atomically. Different bookings of the same customer may each have a review. Concurrent submissions produce one `201` and one `409 REVIEW_EXISTS`, never two rows or an overwrite.
- The server obtains the customer from authentication, confirms ownership and snapshots `authorName` from that customer's stored account name. It derives and stores `serviceId` from the booking's package relationship on the server. No identity, service, status, ID or timestamp is accepted from the client.
- Submission publishes the rating, text and account display name. The booking review modal displays `Đánh giá sẽ hiển thị công khai với tên <authorName>.`, using the actual signed-in account name. No email, phone, customer ID, booking code, schedule, payment or final-file link is public.
- No editing, deletion, uploads, Admin replies, moderation, notifications or new dependency is included.

Keep **Chi tiết booking** unchanged. The UI adds only **Trải nghiệm của bạn** and the approved second-image modal. Load eligibility/saved review independently of gallery loading; after a successful POST show the API's review, and after a reload fetch the stored review again. Preserve typed text on failure and prevent repeated submission while pending.

Public reads use a separate endpoint owned by Vy. The approved public UI integration displays reviews on the home, package list and package detail pages (c7602fa). The catalogue API contract and legacy seed quotes remain unchanged; the public UI scope was handed off to Hằng. The new public list contains only submitted booking reviews, not legacy catalogue quotes without a verified booking/rating.

## Response objects

### PublicReview

All six fields are required. No additional public fields are allowed.

| Field | Type | Meaning |
| --- | --- | --- |
| `reviewId` | string | Server-generated opaque, stable unique ID |
| `serviceId` | string | Stored service ID derived on the server, e.g. `svc-tot-nghiep` |
| `authorName` | string | Immutable account display-name snapshot at submission |
| `rating` | integer | 1–5 inclusive |
| `text` | string | Trimmed plain-text comment, 1–1000 Unicode code points; never interpreted as HTML |
| `createdAt` | string | Server creation time from the business clock (`APP_NOW` when set), ISO 8601 with `+07:00` |

### OwnerReview

Exactly the six public fields plus `bookingCode` (string), returned only to the booking owner. Reads do not regenerate the ID, name snapshot or timestamp. A successful POST returns only committed data; later owner/public reads, including after server restart, must return those stored values.

## Validation and common errors

Protected routes check authentication and the `customer` role, then request validation, booking lookup and ownership. Ownership precedes disclosure of review existence or eligibility. Malformed JSON follows the existing shared transport-error handling. Public reads need no authentication and have no role restriction.

- A decoded booking code matches `^GS-[0-9]{4,}$`; failed decoding is invalid.
- Protected routes accept no query keys, including `mode`. GET accepts no body, including `{}`, `null` or an array. Express does not simulate mock modes for B5.
- POST requires a JSON object containing exactly `rating` and `text`. Both are required. `rating` must be an integer 1–5; numeric strings, fractions, booleans and null are invalid. `text` must be a string: trim leading/trailing whitespace before validation/storage, retain internal whitespace and require 1–1000 Unicode code points after trimming.
- Reject unknown fields, including `customerId`, `authorName`, `serviceId`, `bookingCode`, `createdAt` and `reviewId`. Collect validation errors in `details.fields` with the supplied field names.
- HTML-like input is plain text; later rendering must escape it. Rejections and reads leave booking, conversation, payments, photos, reviews and catalogue quotes unchanged.

| HTTP | Code | Condition | Message |
| --- | --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Invalid path/query/body/field | `Dữ liệu chưa hợp lệ.` with `details.fields` below |
| 400 | `VALIDATION_FAILED` | Broken JSON | `Nội dung gửi lên không phải JSON hợp lệ.` |
| 401 | `UNAUTHENTICATED` | Protected route without a valid, unexpired Bearer token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | Protected route called by staff, Admin or Superadmin, or another customer's booking | `Bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | Valid code with no booking | `Không tìm thấy booking này.` |
| 404 | `NOT_FOUND` | Public filter names no existing service | `Không tìm thấy dịch vụ này.` |
| 409 | `INVALID_STATUS` | POST for an owned booking not `Hoàn thành` | `Chỉ đánh giá sau khi booking Hoàn thành.` |
| 409 | `REVIEW_EXISTS` | POST for an owned booking that already has a review | `Bạn đã đánh giá booking này rồi.` |
| 500 | `INTERNAL` | Unexpected server error, without internal details | `Có lỗi xảy ra, vui lòng thử lại.` |

| `details.fields` key | Condition | Message |
| --- | --- | --- |
| `code` | Bad booking code/decoding | `Mã booking không đúng định dạng.` |
| `body` | A body on GET | `Không gửi nội dung cho thao tác này.` |
| `body` | POST body absent or not a JSON object | `Nội dung phải là một đối tượng JSON.` |
| `rating` | Missing, wrong type or outside integer 1–5 | `Chọn số sao từ 1 đến 5.` |
| `text` | Missing, wrong type, blank or longer than 1000 code points after trimming | `Nhập nhận xét từ 1 đến 1000 ký tự.` |
| `serviceId` | Empty, repeated, not a single string or longer than 100 code points | `Mã dịch vụ chưa hợp lệ.` |
| Unknown body/query key | Not supported by this endpoint | `Trường này không được hỗ trợ.` |

## GET /api/bookings/{code}/review

Who: `customer`, owner. Body: none. Query: none.

Success `200`: exactly `{ "canReview": boolean, "review": OwnerReview | null }`.

- No review: `review: null`; `canReview` is true exactly when the booking is `Hoàn thành`. This is a normal empty state, not a 404.
- Existing review: return it with `canReview: false`.
- Owned bookings in other statuses are readable with `canReview: false`. POST independently checks current eligibility.

Errors: common 400, 401, 403, booking 404 and 500; no 409 for this read. Return `Cache-Control: private, no-store` to keep private eligibility/review data out of shared caches.

These examples start on the unchanged fresh PostgreSQL seed. GS-1024 belongs to Linh and is still `Chờ cọc 30%`.

```http
GET /api/bookings/GS-1024/review HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "canReview": false, "review": null }
```

```http
GET /api/bookings/GS-1024/review HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

```http
GET /api/bookings/GS-1024/review HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
GET /api/bookings/GS-1024/review HTTP/1.1
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
GET /api/bookings/GS-9999/review HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy booking này." } }
```

```http
GET /api/bookings/not-a-code/review HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "code": "Mã booking không đúng định dạng." } } } }
```

## POST /api/bookings/{code}/review

Who: `customer`, owner of a `Hoàn thành` booking. Query: none. Body: exactly `{ "rating": integer, "text": string }` under the common validation rules.

Success `201 Created`: exactly `{ "review": OwnerReview }`. Errors: common 400, 401, 403, booking 404, 409 INVALID_STATUS, 409 REVIEW_EXISTS and 500.

Lock/recheck the booking in the write transaction and enforce one review per booking with a database uniqueness constraint. Name/service derivation and insertion are atomic: a failed transaction publishes nothing. This contract does not allocate a migration number or change the current schema.

If a response is lost, the client reads GET to find whether submission committed. A second POST returns `409 REVIEW_EXISTS`; load and show the original review. Never overwrite it or claim a retry created a second review.

### Refused submissions on the fresh seed

```http
POST /api/bookings/GS-1024/review HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "rating": 5, "text": "Studio tư vấn nhiệt tình." }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Chỉ đánh giá sau khi booking Hoàn thành." } }
```

```http
POST /api/bookings/GS-1024/review HTTP/1.1
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{ "rating": 5, "text": "Studio tư vấn nhiệt tình." }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
POST /api/bookings/GS-1024/review HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "rating": 0, "text": "   " }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "rating": "Chọn số sao từ 1 đến 5.", "text": "Nhập nhận xét từ 1 đến 1000 ký tự." } } } }
```

```http
POST /api/bookings/GS-1024/review HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "rating": 5, "text": "Ảnh đẹp.", "authorName": "Tên tự gửi" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "authorName": "Trường này không được hỗ trợ." } } } }
```

### Complete an existing booking, then submit and reload

The seed's only `Hoàn thành` booking is Phúc's GS-1019, already reviewed. GS-1022 belongs to **An**, not `customer2`; its deposit, balance and editing are already complete. These two existing operations from Yến's/Hằng's contracts prepare this file's fresh seed through HTTP. They are not new endpoints or changes to those resources. An's existing credentials are in BACKEND.md for token resolution.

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

```http
POST /api/bookings/GS-1022/receive HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "gallery": { "bookingCode": "GS-1022", "bookingStatus": "Hoàn thành", "canReceive": false, "receiveNotice": "Bạn đã nhận ảnh cho booking này.", … } }
```

```http
GET /api/bookings/GS-1022/review HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "canReview": true, "review": null }
```

```http
POST /api/bookings/GS-1022/review HTTP/1.1
Authorization: Bearer {{token:an}}
Content-Type: application/json

{ "rating": 5, "text": "  Ảnh đẹp, studio tư vấn nhiệt tình và giao ảnh đúng hẹn.  " }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "review": { "reviewId": "…", "bookingCode": "GS-1022", "serviceId": "svc-tot-nghiep", "authorName": "An", "rating": 5, "text": "Ảnh đẹp, studio tư vấn nhiệt tình và giao ảnh đúng hẹn.", "createdAt": "…" } }
```

```http
GET /api/bookings/GS-1022/review HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "canReview": false, "review": { "reviewId": "…", "bookingCode": "GS-1022", "serviceId": "svc-tot-nghiep", "authorName": "An", "rating": 5, "text": "Ảnh đẹp, studio tư vấn nhiệt tình và giao ảnh đúng hẹn.", "createdAt": "…" } }
```

```http
POST /api/bookings/GS-1022/review HTTP/1.1
Authorization: Bearer {{token:an}}
Content-Type: application/json

{ "rating": 1, "text": "Không được ghi đè đánh giá đã gửi." }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "REVIEW_EXISTS", "message": "Bạn đã đánh giá booking này rồi." } }
```

## GET /api/reviews

Who: public, including signed-out visitors; no token required. Body: none. Query: optional `serviceId`, a single nonempty string of at most 100 Unicode code points, matched exactly without trimming. Repeated values and all other keys, including `mode`, are invalid.

Success `200`: exactly `{ "reviews": [PublicReview, …] }`, filtered by the stored service ID when supplied; otherwise all submitted booking reviews. Sort by `createdAt` descending, then `reviewId` ascending for ties. No reviews for an existing service returns `[]`. An unknown service filter returns 404. Reads never create/modify reviews.

Errors: common 400, service 404 and 500; no 401/403 on this public endpoint. Output only the six allowlisted fields, never an OwnerReview or private fields from joins. The public review sections fetch the current list when the customer revisits the service or package after submission.

This file has now submitted exactly one booking review, An's; with Phúc's seeded review of GS-1019 there are two. Legacy catalogue quotes are excluded.

```http
GET /api/reviews?serviceId=svc-tot-nghiep HTTP/1.1
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reviews": [ { "reviewId": "…", "serviceId": "svc-tot-nghiep", "authorName": "An", "rating": 5, "text": "Ảnh đẹp, studio tư vấn nhiệt tình và giao ảnh đúng hẹn.", "createdAt": "…" } ] }
```

```http
GET /api/reviews HTTP/1.1
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reviews": [
  { "reviewId": "…", "serviceId": "svc-tot-nghiep", "authorName": "An", "rating": 5, "text": "Ảnh đẹp, studio tư vấn nhiệt tình và giao ảnh đúng hẹn.", "createdAt": "…" },
  { "reviewId": "rvw-seed-gs-1019", "serviceId": "svc-chan-dung", "authorName": "Phúc", "rating": 5, "text": "Ảnh CV đẹp, trang điểm nhẹ nhàng và giao ảnh đúng hẹn.", "createdAt": "2026-10-13T09:10:00+07:00" }
] }
```

```http
GET /api/reviews?serviceId=svc-chan-dung HTTP/1.1
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reviews": [ { "reviewId": "rvw-seed-gs-1019", "serviceId": "svc-chan-dung", "authorName": "Phúc", "rating": 5, "text": "Ảnh CV đẹp, trang điểm nhẹ nhàng và giao ảnh đúng hẹn.", "createdAt": "2026-10-13T09:10:00+07:00" } ] }
```

A service with no review answers an empty list:

```http
GET /api/reviews?serviceId=svc-ky-yeu-lop HTTP/1.1
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reviews": [] }
```

```http
GET /api/reviews?serviceId=svc-not-found HTTP/1.1
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy dịch vụ này." } }
```

```http
GET /api/reviews?serviceId= HTTP/1.1
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "serviceId": "Mã dịch vụ chưa hợp lệ." } } } }
```

## Verification requirements

The examples specify behaviour; the linked verification record distinguishes actual execution from these requirements. HTTP/database tests must cover:

1. Owner success, ratings 1 and 5, text length/trim/Unicode boundaries, rejected forged fields and safe rendering of HTML-like plain text.
2. Missing/expired token, every wrong role, another customer, invalid code/body, unknown/repeated query and GET body, with correct-owner success as the control. A missing route is not a successful permission check.
3. Refusal in `Chờ cọc 30%`, `Đã đặt lịch` (even if fully paid) and `Đã hủy`; eligibility only after the existing successful receipt. Review submission must leave booking, conversation, payments, photos and catalogue quotes unchanged.
4. Sequential/concurrent duplicates (one row, one 201 and one 409), rollback and recovery after a lost response. Compare IDs/timestamps between POST/GET and the database, not just statuses.
5. Owner reads after reload/restart, distinct bookings of one customer, public privacy/filter/empty behaviour and deterministic order for equal APP_NOW timestamps.
6. This file from a fresh seed, with no seed edit or forged payment result. Preserve PA#3 examples and existing gates; report missing implementation as failures until it works.

## Changes

- 2026-12-18: The seed adds GS-1019, Phúc's CV shoot of 10/10/2026 (make-up Mai, shoot Tuấn in Phòng B), `Hoàn thành` with both payments, the final link and one booking review, so the public reviews of G1 are not empty on a fresh seed (Vy, PA#4 rubric criterion 3). `GET /api/reviews` and `?serviceId=svc-chan-dung` now list Phúc's review; the empty-list example moves to `svc-ky-yeu-lop`. No rule, field or error changes.

- 2026-12-13: Describe the implemented modal and public review sections after PR #91 review. No endpoint or example changed.

- 2026-12-11: Correct the stale PR authorisation and F1 public-display notes following review of PR #91. Endpoint behaviour and examples are unchanged.

- 2026-12-11: Vy approved implementation after `dbcde73`. Record the implemented branch, strict example result and verification link; endpoint behaviour, validation, errors and scope are unchanged. No catalogue change or PR/merge.

- 2026-12-11: Propose B5 review submission, owner reload/eligibility and a separate public read before tests/API/UI, for Vy's approval. Keep Hằng's catalogue unchanged and prepare success through existing final-link/receipt endpoints instead of changing seed. Implementation and runtime verification are pending.
