# Customer Google sign-in and registration (B5)

Owner: Vy. These public Express endpoints extend [authentication](auth.md). They accept no query parameters and use private, non-cacheable responses. The preserved PA#3 mock has no Google client. Password sign-in must work even when Google is unavailable.

## GET /api/auth/google

Anyone, no body. With no `GOOGLE_LOGIN_CLIENT_ID`, return 200 with `{"enabled":false}` and make no request to Google. When configured return 200 with `{"enabled":true,"clientId":"…","nonce":"…"}` and set an HttpOnly, SameSite=Lax browser challenge cookie restricted to /api/auth/google (Secure on HTTPS). The one-use challenge expires after ten minutes of real time. Starting again replaces the cookie. Neither a Google client secret nor Calendar authorization is used.

A body or query returns 400 VALIDATION_FAILED. Unexpected failures use the common 500 INTERNAL response.

```http
GET /api/auth/google HTTP/1.1
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "enabled": false }
```

## POST /api/auth/google

Anyone using the browser that started the challenge. JSON with one of these exact field sets, no role, email or subject from the request.

- `credential` only. Send the Google Identity Services ID token as a nonempty string up to 8192 characters. A linked active customer gets the ordinary 200 login response. Otherwise 202 with `{"step":"profile"}` for a new customer or `{"step":"link"}` for an active password customer with matching email. Neither step issues a session or commits an account.
- `credential`, `name` and `phone` for a new account. Use trimmed registration rules (name 1–100 characters, phone ten digits starting with 0). Create only a customer. Store an unusable random password hash. No password is returned.
- `credential` and `password` for a matching unlinked customer. Check the original password (1–100 characters, untrimmed) before linking. Preserve the account, bookings and password.

Resubmit the credential in memory for completion. Validate Google's RS256 signature against Google's rotating public keys, issuer, exact Login client audience, expiry, verified email, subject and browser nonce at each call. Use real time regardless of APP_NOW. The unique Google subject identifies a linked customer even if Google changes their email. Never silently reassign an existing link or change a stored address. A successful transaction consumes the challenge, records sign-in and commits any new customer and unique binding together. Return 200 with `{"token":"…","user":{"id":"…","name":"…","role":"customer"}}` using the ordinary GradStudio session lifetime. Never persist or log credentials. Cancelling the chooser creates no session.

Errors follow [README.md](README.md). Invalid shape, unknown fields or invalid profile return 400 VALIDATION_FAILED with details.fields. Missing, expired, reused or mismatched browser challenge, invalid token, wrong password, inactive or privileged account and conflicting identity return 401 UNAUTHENTICATED. Only a verified Google challenge matching an active unlinked customer with an incorrect password receives `details.fields.password` and message `Mật khẩu không đúng.`. This 401 keeps the current challenge valid for correction until its original expiry. Other authentication refusals remain generic. Concurrent callers sharing a failed key request all receive 503. A stale completion step or concurrent conflicting link returns 409 INVALID_STATUS. Missing configuration or unavailable verification keys return 503 INTERNAL. Unexpected failures use 500 INTERNAL.

Offline example with no credential. Successful exchanges require signed credentials and are tested via offline HTTP with a test key pair.

```http
POST /api/auth/google HTTP/1.1
Content-Type: application/json

{}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "credential": "Thiếu thông tin đăng nhập Google." } } } }
```

## Changes

- 2026-12-14: Specify safe password correction and shared key lookup failures after Hằng's review of #97.

- 2026-12-13: Specify separate customer identity and browser challenge handling. No Calendar scopes or change to password endpoints.
