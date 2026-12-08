# Payments — deposit, remaining and the test gateway

Owner: Vy. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts).

In PA#3 the payment goes through a **test gateway** inside the app: the server answers a payment request with the path of a page of the app, labelled plainly as a test payment, where the customer presses **Thành công** or **Thất bại**; the page then sends that outcome to the server. In PA#4 the real gateway's sandbox replaces the page and its result goes back to the server signed; `redirectUrl` then holds the sandbox URL. The flow is the same, so only the target changes.

The **server decides the money** (rule R3): the amount is never sent by the client. The deposit is 30% of the package price rounded to the nearest 1.000đ, the remaining is the price minus the deposit. For `GS-1024` (1.800.000đ) the deposit is `540000` and the remaining is `1260000`.

A booking in `Chờ cọc 30%` does not hold its people and room. Only a **successful deposit followed by a fresh re-check** moves it to `Đã đặt lịch` (rule R4). A failed payment changes nothing, and the customer may try again as often as they like. If the re-check finds the people or the room taken in the meantime, the booking stays in `Chờ cọc 30%` and says why; nothing is refunded automatically.

Payment statuses: `Chờ thanh toán`, `Đã thanh toán`, `Thất bại`.

**Each payment has 15 minutes** (PO decision 20). A payment still `Chờ thanh toán` at its `expiresAt` counts as `Thất bại` from then on, with `settledAt` equal to `expiresAt`, and an outcome sent for it afterwards is refused. In PA#4 the same limit is sent to the gateway, so the gateway stops taking money when the payment runs out of time. While a deposit or a remaining payment of a booking is `Chờ thanh toán` and has not run out of time, the Admin can neither change the booking's time nor cancel it ([bookings-admin.md](bookings-admin.md)).

A payment object has these fields:

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | `pay-<n>`. On a freshly started mock the first payment is `pay-1`, the next `pay-2` |
| `bookingCode` | string | The booking it pays, for example `GS-1024` |
| `type` | string | `deposit` or `remaining` |
| `amount` | integer | Đồng, decided by the server |
| `status` | string | One of the three statuses above |
| `createdAt` | string | ISO 8601 with `+07:00` |
| `expiresAt` | string | ISO 8601 with `+07:00`: `createdAt` plus 15 minutes. After it the payment can no longer settle |
| `settledAt` | string or `null` | When the outcome arrived, or `expiresAt` if the payment ran out of time; `null` while the status is `Chờ thanh toán` |


This is the PA#3 mock contract overlay. The runner copies every current shared contract unchanged and replaces only the payment contract and its endpoint-table row. The PA#4 signed VNPay contract remains in [payments.md](../payments.md) and must be checked against Express separately. Unsigned outcomes in this file are local simulation only.

## POST /api/payments

Who may call it: `customer`, for the customer's own booking. `admin`, `staff` and `superadmin` get `403`, and so does a customer who asks for someone else's booking.

Request body (JSON):

| Field | Type | Required | Limits |
| --- | --- | --- | --- |
| `bookingCode` | string | yes | Matches `^GS-[0-9]{4,}$` |
| `type` | string | yes | `deposit` or `remaining` |

A field that is not in this table, `amount` included, is refused with `400`: `details.fields` has the name of that field as its key and the message `Trường này không được hỗ trợ.`.

Which type is allowed:

- `deposit`: the booking is in `Chờ cọc 30%` and no deposit of it is `Đã thanh toán`. A deposit taken when the slot was lost (see `SLOT_CLASH` below) is kept for the booking (PO decision 19): when the Admin moves the booking to a free time, it becomes `Đã đặt lịch` with that deposit ([bookings-admin.md](bookings-admin.md)), so the customer never pays the deposit twice.
- `remaining`: the booking is in `Đã đặt lịch`, the deposit is paid, the remaining is not paid, and the shoot and the customer's photo choice are done (rule R6, see `gallery.md`). Otherwise `409 INVALID_STATUS`.

Creating a payment does not change the booking. Several payments may exist for one booking, for example after a failed one; paying the same part twice is stopped later, when the second outcome arrives (see the result endpoint).

Success `201`:

| Field | Type | Meaning |
| --- | --- | --- |
| `payment` | object | The new payment, status `Chờ thanh toán` |
| `redirectUrl` | string | Where the front end sends the customer. In PA#3 a path of the app, `/thanh-toan-thu/<payment id>`; in PA#4 the sandbox gateway's URL |

Errors, checked in this order:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `customer` | `Bạn không có quyền thực hiện thao tác này.` |
| 400 | `VALIDATION_FAILED` | A field is missing, has the wrong type or breaks its limits, a field is not in the contract, or the body is not valid JSON. `details.fields` has one message per field | `Dữ liệu chưa hợp lệ.` (for broken JSON: `Nội dung gửi lên không phải JSON hợp lệ.`) |
| 404 | `NOT_FOUND` | No booking has this code | `Không tìm thấy booking này.` |
| 403 | `FORBIDDEN` | The booking belongs to another customer | `Bạn không có quyền thực hiện thao tác này.` |
| 409 | `INVALID_STATUS` | `deposit` and the booking is not in `Chờ cọc 30%` | `Booking này không còn ở trạng thái chờ cọc.` |
| 409 | `INVALID_STATUS` | `deposit`, the booking is in `Chờ cọc 30%` and a deposit of it is already `Đã thanh toán` | `Booking đã nhận tiền cọc. Không cần thanh toán lại.` |
| 409 | `INVALID_STATUS` | `remaining` and the booking is not ready for it | `Chưa thể thanh toán phần còn lại ở bước này.` |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Field messages used in `details.fields`:

| Field | Case | Message |
| --- | --- | --- |
| `bookingCode` | missing | `Chọn booking cần thanh toán.` |
| `bookingCode` | wrong form | `Mã booking không đúng định dạng.` |
| `type` | missing or not one of the two values | `Chọn loại thanh toán: cọc hoặc phần còn lại.` |
| any other field | not in the contract | `Trường này không được hỗ trợ.` |

Data the examples need, so the starting data of the mock (and of the PA#4 seed) has to provide it: booking `GS-1024` of `linh` in `Chờ cọc 30%`, package `Gói Tốt nghiệp Premium` at `1800000`, its people and room free on 24/10/2026. This booking is created by the example in `bookings-admin.md`, which is sent before this file because `bookings-admin.md` comes first in the alphabet.

Examples. `GS-1024` has just been created, so the remaining cannot be paid yet:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "remaining" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Chưa thể thanh toán phần còn lại ở bước này." } }
```

A request that names an amount is refused, because the server decides the money:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit", "amount": 100000 }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "amount": "Trường này không được hỗ trợ." } } } }
```

An Admin may not pay for a customer:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit" }
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Linh presses **Trả cọc**. The server computes 30% of 1.800.000đ:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "payment": { "id": "pay-1", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "createdAt": "…", "expiresAt": "…", "settledAt": null }, "redirectUrl": "/thanh-toan-thu/pay-1" }
```

## GET /api/payments/{id}

Who may call it: `customer`, for the customer's own payment. The test payment page calls it to show the booking and the amount, and the result page calls it to show the outcome.

Success `200`:

| Field | Type | Meaning |
| --- | --- | --- |
| `payment` | object | The payment, as above |
| `booking` | object | `{ "code": "GS-1024", "status": "Chờ cọc 30%" }`: the booking's code and its current status |
| `provider` | string | Always `mock`; only this provider permits the local simulation controls |
| `redirectUrl` | string or null | `/thanh-toan-thu/<id>` while pending; null after settlement or expiry |

Errors, checked in this order:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `customer` | `Bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No payment has this id | `Không tìm thấy khoản thanh toán này.` |
| 403 | `FORBIDDEN` | The payment belongs to another customer | `Bạn không có quyền thực hiện thao tác này.` |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Examples. The test payment page opens for the payment Linh just created:

```http
GET /api/payments/pay-1 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "payment": { "id": "pay-1", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "createdAt": "…", "expiresAt": "…", "settledAt": null }, "booking": { "code": "GS-1024", "status": "Chờ cọc 30%" }, "provider": "mock", "redirectUrl": "/thanh-toan-thu/pay-1" }
```

```http
GET /api/payments/pay-99 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy khoản thanh toán này." } }
```

## POST /api/payments/{id}/result

Who may call it: `customer`, for the customer's own payment. This endpoint exists **only for the test gateway**: the test payment page sends the outcome the customer pressed. In PA#4 it is replaced by the confirmation of the real gateway's signed result, and this file changes in its own commit, with a line in `## Changes`, before the code that uses it.

Request body (JSON):

| Field | Type | Required | Limits |
| --- | --- | --- | --- |
| `outcome` | string | yes | `success` or `failure` |

A field that is not in this table is refused with `400`, as for `POST /api/payments`.

What happens:

- `success` on a deposit: the server re-checks the people and the room of the booking. If they are free, the payment becomes `Đã thanh toán` and the booking becomes `Đã đặt lịch`, with its staff assigned and its reminder set (rule R4, see `reminders.md`). Answer `200` with the payment and the booking.
- `success` on a deposit when the people or the room are taken in the meantime: the payment becomes `Đã thanh toán` (the money was taken), the booking stays in `Chờ cọc 30%`, and the answer is `409 SLOT_CLASH` whose `details` name the busy resource and the booking's status. Nothing is refunded automatically.
- `success` on a remaining payment: the payment becomes `Đã thanh toán` and the booking records that the remaining is paid; its status does not change here. `Nhận ảnh` (see `gallery.md`) is what moves it to `Hoàn thành`. Answer `200`.
- `failure`: the payment becomes `Thất bại`, the booking does not change, and the answer is `402 PAYMENT_FAILED`. The customer may create a new payment with `POST /api/payments`, without a limit on attempts.
- A payment that has run out of time (`expiresAt` has passed) cannot receive an outcome: the answer is `409 INVALID_STATUS` and nothing changes. The customer creates a new payment.
- A booking cancelled while the gateway still had the customer's money (PA#4: the gateway confirms the payment late), and the part this payment is for (the deposit or the remaining) has **not been paid by another payment**: the payment becomes `Đã thanh toán`, the booking stays `Đã hủy`, and the answer is `409 INVALID_STATUS` whose `details` name the payment and both statuses. The studio refunds the money outside GradStudio (PO decisions 3 and 20).
- If that part has already been paid by another payment of the booking (for example a second deposit attempt after the first one succeeded, or after a deposit kept from `SLOT_CLASH`), the payment stays `Chờ thanh toán` and nothing in the booking changes, even after the booking is cancelled: the answer is `409 INVALID_STATUS` with `Khoản thanh toán này đã được xử lý.`
- A payment that already has an outcome cannot receive another: the same result sent twice is applied once, and the second answer is `409 INVALID_STATUS` with nothing changed.

Success `200`: `{ "payment": {…}, "booking": { "code": "…", "status": "…" } }`.

Errors, checked in this order:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `customer` | `Bạn không có quyền thực hiện thao tác này.` |
| 400 | `VALIDATION_FAILED` | `outcome` is missing or not one of the two values, a field is not in the contract, or the body is not valid JSON | `Dữ liệu chưa hợp lệ.` (for broken JSON: `Nội dung gửi lên không phải JSON hợp lệ.`) |
| 404 | `NOT_FOUND` | No payment has this id | `Không tìm thấy khoản thanh toán này.` |
| 403 | `FORBIDDEN` | The payment belongs to another customer | `Bạn không có quyền thực hiện thao tác này.` |
| 409 | `INVALID_STATUS` | The payment ran out of time (`expiresAt` has passed) | `Khoản thanh toán này đã hết hạn. Vui lòng tạo khoản thanh toán mới.` |
| 409 | `INVALID_STATUS` | `outcome` is `success`, the booking is `Đã hủy`, and the part this payment is for has not been paid by another payment. The payment becomes `Đã thanh toán`; `details` has `paymentId`, `paymentStatus` (`Đã thanh toán`) and `bookingStatus` (`Đã hủy`) | `Booking đã bị hủy. Khoản tiền đã được ghi nhận, studio sẽ liên hệ để hoàn tiền.` |
| 409 | `INVALID_STATUS` | The payment already has an outcome, the part it is for has been paid by another payment (also when the booking is `Đã hủy`; nothing changes), or the booking is no longer in the status this payment needs | `Khoản thanh toán này đã được xử lý.` |
| 402 | `PAYMENT_FAILED` | `outcome` is `failure`. `details` has `paymentId`, `paymentStatus` (`Thất bại`) and `bookingStatus` | `Thanh toán không thành công. Booking vẫn ở trạng thái chờ cọc, bạn có thể thử lại.` |
| 409 | `SLOT_CLASH` | `outcome` is `success` on a deposit and the people or the room are now busy. `details` has `paymentId`, `paymentStatus` (`Đã thanh toán`), `bookingStatus` (`Chờ cọc 30%`), `resource`, `busyFrom` and `busyTo` | `Đã nhận tiền cọc nhưng lịch này vừa có người khác đặt, booking chưa được giữ chỗ. Studio sẽ liên hệ với bạn.` |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Field messages used in `details.fields`:

| Field | Case | Message |
| --- | --- | --- |
| `outcome` | missing or not one of the two values | `Chọn kết quả thanh toán: thành công hoặc thất bại.` |
| any other field | not in the contract | `Trường này không được hỗ trợ.` |

Examples. On the test payment page Linh presses **Thất bại**: the booking stays in `Chờ cọc 30%`.

```http
POST /api/payments/pay-1/result HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "outcome": "failure" }
```

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{ "error": { "code": "PAYMENT_FAILED", "message": "Thanh toán không thành công. Booking vẫn ở trạng thái chờ cọc, bạn có thể thử lại.", "details": { "paymentId": "pay-1", "paymentStatus": "Thất bại", "bookingStatus": "Chờ cọc 30%" } } }
```

Linh tries again. This is `POST /api/payments` once more, shown here because it only works after the failure above; the new payment has the next id:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "payment": { "id": "pay-2", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "createdAt": "…", "expiresAt": "…", "settledAt": null }, "redirectUrl": "/thanh-toan-thu/pay-2" }
```

This time she presses **Thành công**. The people and the room are still free, so the booking becomes `Đã đặt lịch`:

```http
POST /api/payments/pay-2/result HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "outcome": "success" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "payment": { "id": "pay-2", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Đã thanh toán", "createdAt": "…", "expiresAt": "…", "settledAt": "…" }, "booking": { "code": "GS-1024", "status": "Đã đặt lịch" } }
```

An outcome that is neither of the two is refused:

```http
POST /api/payments/pay-2/result HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "outcome": "maybe" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "outcome": "Chọn kết quả thanh toán: thành công hoặc thất bại." } } } }
```

The same result sent twice is applied once; the second answer changes nothing:

```http
POST /api/payments/pay-2/result HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "outcome": "success" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Khoản thanh toán này đã được xử lý." } }
```

Once the booking is `Đã đặt lịch`, a second deposit is refused:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Booking này không còn ở trạng thái chờ cọc." } }
```

Not shown by an example, because a fresh mock cannot produce them in this order: a payment that runs out of time (it needs 15 minutes), the deposit refused because one is already paid, the late success on a cancelled booking, paying the remaining (it needs a booking whose shoot is done and whose photos are chosen, which `gallery.md` defines), and the `SLOT_CLASH` answer after a deposit.

## GET /api/payments/providers

Who: customer. No request body. Returns 200 with `{ providers: [{ id, available }, …] }`. Express lists `vnpay` and `zalopay`; `available` means the server has that sandbox configured. The mock lists only `mock`, available. Opening the provider picker never creates a payment.

```http
GET /api/payments/providers HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "providers": […] }
```

## POST /api/payments/zalopay/confirm

Who: customer. The PA#3 mock has no ZaloPay order and never settles one. Returns 400 VALIDATION_FAILED with fields.reference `Mã giao dịch ZaloPay không hợp lệ.`. Unknown body fields use the shared validation message.

```http
POST /api/payments/zalopay/confirm HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "reference": "forged" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "reference": "Mã giao dịch ZaloPay không hợp lệ." } } } }
```

## Changes

- 2026-12-07: Publish the simulated provider and refuse ZaloPay confirmation in the mock.

- 2026-11-29: The 70% eligibility rule now reads the actual saved gallery selection. A fixture flag can no longer unlock payment without a choice made by the customer (`70fcf96`, `68fe5de`).
- 2026-11-29: Set the sample payment deadlines to 15 minutes and retain the live GS-1021 fixture at startup so issue #15 can be reproduced against the same expiry rule as other payments (`034b23c`, `40fb52f`).
- 2026-11-25: Define deposit and remaining payment creation, payment lookup and test-gateway results so GS-1024 uses the shared 30%/70% payment flow (`c8c8bb0`).

- 2026-11-27: a late success on a cancelled booking is recorded only when its part (deposit or remaining) has not been paid by another payment; otherwise the answer is `409 INVALID_STATUS` `Khoản thanh toán này đã được xử lý.` and nothing changes. Removed the sentence that this case cannot happen with the PA#3 test gateway (Hằng's review of pull request #14).
- 2026-11-27: `expiresAt` (15 minutes) on every payment, a payment that runs out of time counts as `Thất bại` and refuses an outcome, and the Admin cannot change or cancel a booking while one of its payments is live (PO decision 20). A deposit taken when the slot was lost is kept for the booking and a second deposit is refused (PO decision 19). A late success on a cancelled booking is recorded and the booking stays `Đã hủy`.

- 2026-12-06: Preserve the PA#3 payment sequence from 21f97be separately from signed PA#4 confirmation. Document the existing provider and resume URL returned by the mock. No original example is removed.
