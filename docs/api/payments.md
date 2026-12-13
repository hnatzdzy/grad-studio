# Payments — VNPay and ZaloPay sandbox

Owner: Vy. Shared authentication, errors and demo accounts: [README.md](README.md). Money is integer đồng from the agreed booking snapshot, never a client amount.

## Payment object and deadlines

`{ id, bookingCode, type, amount, status, createdAt, expiresAt, settledAt }`. IDs match `^pay-[0-9]+$`; type is `deposit|remaining`; status is `Chờ thanh toán`, `Đã thanh toán` or `Thất bại`. Times have `+07:00`; settledAt is null while pending. The selected provider determines the lifetime: `VNP_PAYMENT_TTL_SECONDS` and `ZALOPAY_PAYMENT_TTL_SECONDS` are independent settings, each defaulting to 900 seconds. ZaloPay permits 300–2592000 seconds. There is no additional shared 15-minute cutoff. For a newly created real sandbox attempt, createdAt/expiresAt are exactly the actual provider order timestamps, including when APP_NOW fixes booking dates in October. A pending attempt read at/past its deadline becomes failed, settled at its deadline. Creating a payment neither holds resources nor confirms a booking. Several attempts may exist; the same part is applied at most once.

Express uses VNPay sandbox 2.1.0, HMAC-SHA512, amount multiplied by 100, a random unique merchant reference and the deadline sent as vnp_ExpireDate. APP_NOW controls booking-date comparisons; external orders and newly created real payment timestamps use the actual Vietnam clock so the October story can be tested in December. The return URL is the client page `http://localhost:4173/ket-qua-thanh-toan`; it forwards the raw query to confirmation. Browser fields are not payment truth; no reachable webhook is required.

The PA#3 mock keeps `/thanh-toan-thu/<id>` and its local `POST /api/payments/{id}/result` with `{outcome}`. That simulation is not an Express endpoint or proof of a real payment. The current Express contract follows. Each file runs on a fresh seed, with GS-1024 already in Chờ cọc 30%.

For both real sandbox providers, the server persists the actual gateway deadline as the payment deadline. Migration `010-backfill-gateway-deadlines.sql` normalizes existing pending linked attempts once; old VNPay links recover it from the persisted URL. Terminal outcomes and reconciliation data are not reset. Reads and confirmations do not repair stored deadline metadata. A legacy VNPay URL may still supply a read-only fallback deadline. The original seed attempts with no real gateway link retain their business-clock deadline, as does the separate PA#3 mock. Expiry receives the application clock and actual gateway clock explicitly, with no implicit database wall clock; settlement reuses the captured verified receipt time. Reading the appointment list or payment applies expiry and never returns an expired checkout as resumable. The appointment UI rechecks pending attempts while open and on tab return, then permits a new payment after expiry.

PO 35 applies to both providers and both payment types. Compare the time the server receives the verified result against the stored deadline, never the gateway's claimed payment time. A verified success at/past the deadline records `gateway_response.lateReceipt` once, with provider, integer đồng amount, transactionId, receivedAt and label `nhận sau hạn`. The attempt stays Thất bại; no booking, job, reminder or photo-selection state is changed, even when another attempt has already paid or the booking was cancelled. Replays return 409 without changing the receipt. Invalid signatures, wrong amounts, foreign owners and unverified upstream errors record no receipt. Admin reconciliation is implemented by the owner of F10 using this record; studio refunds remain outside the application.

## Shared errors

All endpoints require customer. Missing/invalid token: 401 UNAUTHENTICATED, `Bạn cần đăng nhập.`; wrong role: 403 FORBIDDEN, `Bạn không có quyền thực hiện thao tác này.`. Role precedes validation. Unknown body/query fields: 400 VALIDATION_FAILED, `Dữ liệu chưa hợp lệ.`, details.fields.<field>: `Trường này không được hỗ trợ.`. Only mock-only query mode is accepted (ignored by Express). Broken JSON: 400 VALIDATION_FAILED, `Nội dung gửi lên không phải JSON hợp lệ.`. Unexpected: 500 INTERNAL, `Có lỗi xảy ra, vui lòng thử lại.`. Reads accept no body (fields.body: `Không gửi nội dung cho thao tác này.`).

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

## POST /api/payments

Who: customer, own booking. JSON: bookingCode (required, `^GS-[0-9]{4,}$`), type (required, deposit|remaining), provider (optional, `vnpay|zalopay`, defaults to `vnpay`). An invalid provider gives 400 VALIDATION_FAILED with fields.provider `Chọn VNPay hoặc ZaloPay.`. Unknown fields, including amount/price, are refused.

Field messages: missing bookingCode: `Chọn booking cần thanh toán.`; malformed: `Mã booking không đúng định dạng.`; invalid/missing type: `Chọn loại thanh toán: cọc hoặc phần còn lại.`.

Success 201: `{ payment: Payment, redirectUrl: string }`. VNPay returns its signed sandbox URL. For ZaloPay the server creates an order at `https://sb-openapi.zalopay.vn/v2/create`, in đồng, with its configured expire_duration_seconds and the wallet QR method. It returns the sandbox checkout URL from that order. A missing provider configuration returns 503 INTERNAL, `Chưa cấu hình cổng thanh toán. Vui lòng liên hệ studio.`. A rejected order, unsafe checkout URL or unavailable ZaloPay upstream returns 503 INTERNAL, `Chưa mở được ZaloPay. Vui lòng thử lại hoặc chọn cổng khác.`. These failures create no local attempt.

After validation: missing booking: 404 NOT_FOUND, `Không tìm thấy booking này.`; other owner: 403 FORBIDDEN. Deposit needs Chờ cọc 30% (otherwise 409 INVALID_STATUS, `Booking này không còn ở trạng thái chờ cọc.`) and no paid deposit (otherwise 409 INVALID_STATUS, `Booking đã nhận tiền cọc. Không cần thanh toán lại.`). Remaining needs Đã đặt lịch, paid deposit, completed shoot, nonempty saved selection and no paid remaining; otherwise 409 INVALID_STATUS, `Chưa thể thanh toán phần còn lại ở bước này.`.

PO 37 (Express): If the same booking and payment type already have a pending attempt before its expiry, return 409 INVALID_STATUS before contacting either provider for a new order. The message is `Bạn đang có một giao dịch chờ thanh toán đến HH:MM.` (Vietnam time). Details contain `{ paymentId, expiresAt }` for the owned attempt. Fetch it through GET /api/payments/{id} to resolve its current status, original gateway and checkout URL. Concurrent requests and provider switches are subject to the same lock. Expiry at the deadline or a verified terminal failure/cancellation releases the attempt; closing a tab or losing the connection leaves it pending.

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

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit", "amount": 1 }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "amount": "Trường này không được hỗ trợ." } } } }
```

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "payment": { "id": "pay-1", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "createdAt": "…", "expiresAt": "…", "settledAt": null }, "redirectUrl": "…" }
```

While that attempt is live, choosing another provider still returns the existing payment ID:

```http
POST /api/payments HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "bookingCode": "GS-1024", "type": "deposit", "provider": "zalopay" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "…", "details": { "paymentId": "pay-1", "expiresAt": "…" } } }
```

## GET /api/payments/{id}

Who: customer, own payment. No body. ID matches `^pay-[0-9]+$`; malformed: 400 VALIDATION_FAILED, fields.id: `Mã khoản thanh toán không đúng định dạng.`. Missing: 404 NOT_FOUND, `Không tìm thấy khoản thanh toán này.`; other owner: 403 FORBIDDEN.

Success 200: `{ payment: Payment, booking: { code, status }, provider: "vnpay" | "zalopay", redirectUrl: string | null }`. Legacy Express rows are VNPay. Only ZaloPay also returns `confirmationUrl`, a local results-page path for manually querying the order. The mock provider is "mock"; the client offers local simulation only with the mock. A live attempt returns its original checkout URL with the original gateway deadline. A settled/expired attempt returns a null redirectUrl. Reads expire attempts and never confirm bookings.

```http
GET /api/payments/pay-1 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "payment": { "id": "pay-1", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Chờ thanh toán", "createdAt": "…", "expiresAt": "…", "settledAt": null }, "booking": { "code": "GS-1024", "status": "Chờ cọc 30%" }, "provider": "…", "redirectUrl": "…" }
```

## POST /api/payments/vnpay/confirm

Who: customer, owner of the referenced payment. JSON has only parameters: the complete raw return query, optionally starting with ?, a nonempty string up to 8192 characters. Reject duplicate keys and keys outside the VNPay return schema. Invalid input/signature, wrong terminal or amount: 400 VALIDATION_FAILED, `Dữ liệu chưa hợp lệ.`, fields.parameters: `Không xác minh được kết quả thanh toán.`; nothing changes. Missing gateway config: the 503 above. Valid signed unknown reference: 404 NOT_FOUND, `Không tìm thấy khoản thanh toán này.`; other owner: 403 FORBIDDEN.

Required signed fields: vnp_TmnCode, vnp_TxnRef, vnp_Amount, vnp_ResponseCode, vnp_TransactionStatus, vnp_TransactionNo, vnp_PayDate, vnp_OrderInfo, vnp_BankCode, vnp_CardType, vnp_SecureHash. Optional: vnp_BankTranNo, vnp_SecureHashType. Verify HMAC over sorted URL-encoded fields, excluding hash/hash-type, with timing-safe comparison. Both response and transaction status must be 00 for success. Amount equals stored amount × 100; reference and terminal must match.

Success 200: `{ payment: Payment, booking: { code, status } }`. A successful deposit is recorded paid before a fresh person/room re-check. Free: Đã đặt lịch, assign staff and schedule reminder. Taken: retain money, keep Chờ cọc 30%, return 409 SLOT_CLASH, `Đã nhận tiền cọc nhưng lịch này vừa có người khác đặt, booking chưa được giữ chỗ. Studio sẽ liên hệ với bạn.`, details `{paymentId, paymentStatus, bookingStatus, resource, busyFrom, busyTo}`. Opening-hours changes alone do not prevent a paid reservation (PO 22). Remaining success records payment and locks the saved selection under gallery.md; only Nhận ảnh completes the booking.

After signature/amount/ownership validation:
- Except for the once-only late receipt rule above: settled already, or this part paid by another attempt: 409 INVALID_STATUS, `Khoản thanh toán này đã được xử lý.`; no further changes, including cancelled bookings.
- Pending at/past deadline: expire it, then 409 INVALID_STATUS, `Khoản thanh toán này đã hết hạn. Vui lòng tạo khoản thanh toán mới.`.
- Gateway failure/cancellation: attempt Thất bại, booking unchanged; 402 PAYMENT_FAILED, `Thanh toán không thành công. Bạn có thể thử lại từ chi tiết booking.`, details with paymentId/paymentStatus/bookingStatus.
- Valid success received before expiry on Đã hủy: record money but keep booking cancelled, no jobs/reminders; 409 INVALID_STATUS, `Booking đã bị hủy. Khoản tiền đã được ghi nhận, studio sẽ liên hệ để hoàn tiền.`, same details.
- Other invalid booking step: 409 INVALID_STATUS, `Khoản thanh toán này đã được xử lý.`; nothing changes.

State/side effects are atomic. Lock booking/payment and relevant resources before checking/reserving, so overlapping concurrent confirmations cannot both reserve. Apply repeated results once only.

Every business-result error (402/409) after finding an owned payment includes `details: {paymentId, paymentStatus, bookingStatus}` so the return page can read the final state after a retry, cancellation or uncertain network response. Slot clashes additionally include the resource/time fields above. Verification/ownership errors do not reveal another customer's payment.

Runnable forged example follows. Successful real confirmation requires the sandbox return; offline tests sign only inside their test boundary. No signing credential belongs in examples.

```http
POST /api/payments/vnpay/confirm HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "parameters": "vnp_TxnRef=forged&vnp_Amount=54000000&vnp_ResponseCode=00" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "parameters": "Không xác minh được kết quả thanh toán." } } } }
```

## POST /api/payments/zalopay/confirm

Who: customer, owner of the referenced ZaloPay payment. JSON has only `reference` (required, a six-digit Vietnam date, an underscore and 32 lowercase hexadecimal characters). Malformed: 400 VALIDATION_FAILED, fields.reference `Mã giao dịch ZaloPay không hợp lệ.`. Unknown or non-ZaloPay reference: 404 NOT_FOUND. A reference belonging to another customer: 403 FORBIDDEN.

The server queries the sandbox order over HTTPS using the stored reference and an authenticated HMAC-SHA256 request. The browser supplies only a lookup reference, never an outcome or amount. Query success requires a paid status, a gateway transaction ID and the exact amount in đồng. Pending returns 409 INVALID_STATUS (`ZaloPay chưa xác nhận thanh toán. Vui lòng kiểm tra lại.`) without closing the attempt. A terminal failure, duplicate, expiry or verified settlement uses the corresponding payment status and the same atomic booking, job and reminder rules as VNPay. A verified successful result received at or after the stored provider deadline is retained in the server's payment record for reconciliation while the attempt stays failed. Upstream errors or amount mismatch return 503 INTERNAL, `Chưa xác minh được giao dịch ZaloPay. Vui lòng thử lại.`. Missing configuration returns the gateway configuration error above. On confirmed success the response is 200 with `{ payment: Payment, booking: { code, status } }`. An owned terminal booking/payment error supplies the payment ID as in VNPay. A reachable callback is unnecessary for this browser-return and explicit retry flow.

The runnable refusal below works without gateway credentials. Successful creation and settlement use sandbox and HTTP tests.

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

- 2026-12-09: PO 37 rejects a second live checkout for the same booking and payment type, including across providers. PO 38 retains the paid deposit when resources clash and keeps duplicate deposits blocked.

- 2026-12-08: Clarify one-time pending deadline backfill and explicit application/receipt clocks following PR80 and PR76 review. API fields, errors and business rules remain unchanged.

- 2026-12-07: Align each real provider's stored deadline with its configured gateway deadline, independent of the booking demo clock. Apply PO 35 verified late receipt reconciliation to both providers, with no booking credit, and document PO 34 live remaining-payment eligibility in the customer booking progress.

- 2026-12-07: Add provider discovery and ZaloPay sandbox selection, checkout and verified status queries. The existing VNPay and mock payment requests remain supported.

- 2026-12-05: Specify resuming an existing pending payment using its original redirect/deadline, and payment identifiers on business errors so the browser can recover from duplicate or uncertain confirmation without inventing success.

- 2026-12-05: Define PA#4 signed browser-return confirmation, provider, VNPay deadlines, errors and atomic resource reservation before implementation. PA#3 outcome simulation remains mock-only. Examples run on fresh per-file seed without exposing a key.
- 2026-11-29: The 70% eligibility rule now reads the actual saved gallery selection. A fixture flag can no longer unlock payment without a choice made by the customer (`70fcf96`, `68fe5de`).
- 2026-11-29: Set the sample payment deadlines to 15 minutes and retain the live GS-1021 fixture at startup so issue #15 can be reproduced against the same expiry rule as other payments (`034b23c`, `40fb52f`).
- 2026-11-25: Define deposit and remaining payment creation, payment lookup and test-gateway results so GS-1024 uses the shared 30%/70% payment flow (`c8c8bb0`).

- 2026-11-27: a late success on a cancelled booking is recorded only when its part (deposit or remaining) has not been paid by another payment; otherwise the answer is `409 INVALID_STATUS` `Khoản thanh toán này đã được xử lý.` and nothing changes. Removed the sentence that this case cannot happen with the PA#3 test gateway (Hằng's review of pull request #14).
- 2026-11-27: `expiresAt` (15 minutes) on every payment, a payment that runs out of time counts as `Thất bại` and refuses an outcome, and the Admin cannot change or cancel a booking while one of its payments is live (PO decision 20). A deposit taken when the slot was lost is kept for the booking and a second deposit is refused (PO decision 19). A late success on a cancelled booking is recorded and the booking stays `Đã hủy`.
