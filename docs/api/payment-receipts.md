# Payment receipts (B5)

Owner: Vy. See [verified payments](payments.md), [customer bookings](bookings-customer.md) and [Admin bookings](bookings-admin.md). This Express resource is independent of Calendar. PA#3 retains its original mock and examples.

## GET /api/bookings/{code}/receipts

An active customer who owns this booking or an active Admin may call this endpoint. A signed-in Superadmin or staff member has no access. A booking code matches `^GS-[0-9]{4,}$`. No body, query or selected payment ID. Return private, non-cacheable JSON. One read covers both parts of a booking, ordered by settlement time then payment ID. Never expire, create, confirm or change any payment, booking or related data.

Success 200 with `{"receipts":[…]}`. Each entry contains exactly:

- `receiptId` (stable `BN-` followed by the unique payment ID), `paymentId`, `bookingCode`, `customerName` (current display name), `packageName` (booked package snapshot).
- `type` (`deposit` or `remaining`), `amount` (integer VND), `provider` (`vnpay` or `zalopay`), `transactionId` (gateway transaction number as text), `settledAt` (recorded payment time with Vietnam offset).
- `notice` is `cancelled` for a cancelled booking, `retained` for a paid deposit awaiting rescheduling in Chờ cọc 30%, otherwise null. It follows the current booking. A retained deposit is acknowledged without promising a reservation or requesting another payment. For cancellation show the amount received and cancellation without asserting a refund.

Include only settlements marked Đã thanh toán with a settlement time, gateway reference, verified success fields and matching amount from the stored VNPay or ZaloPay result. Exclude failed, pending, late reconciliation and unverifiable historical rows. A valid empty list is normal on the fresh seed. The originally seeded paid examples have no provider confirmation. Never expose the raw gateway response, checkout URL, signature, credentials, account ID, contact information or links to photos. The browser previews and prints the same data, with the notice “Biên nhận thanh toán, không phải hóa đơn VAT.” No PDF is stored.

Errors follow [README.md](README.md). Missing or invalid session returns 401 UNAUTHENTICATED. Wrong role or owner returns 403 FORBIDDEN. Invalid code, body or query returns 400 VALIDATION_FAILED. Missing booking returns 404 NOT_FOUND. Unexpected database error returns 500 INTERNAL.

```http
GET /api/bookings/GS-1022/receipts HTTP/1.1
Authorization: Bearer {{token:an}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "receipts": [] }
```

```http
GET /api/bookings/GS-1022/receipts HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "receipts": [] }
```

```http
GET /api/bookings/GS-1022/receipts HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
GET /api/bookings/GS-1022/receipts HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

## Changes

- 2026-12-13: Define verified receipt reads, PO 35/38/39 distinctions and browser printing.
