# Auth — sign-in and the current user

Owner: Vy. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts).

Signing out has no endpoint: the front end forgets the token.

## POST /api/auth/login

Who may call it: anyone, with no token.

Request body (JSON):

| Field | Type | Required | Limits |
| --- | --- | --- | --- |
| `email` | string | yes | Not empty. Form `name@domain.tld` with no spaces (matches `^[^\s@]+@[^\s@]+\.[^\s@]+$`). At most 254 characters |
| `password` | string | yes | 1 to 100 characters |

A field that is not in this table is refused with `400`: `details.fields` has the name of that field as its key and the message `Trường này không được hỗ trợ.`.

Success `200`:

| Field | Type | Meaning |
| --- | --- | --- |
| `token` | string | Opaque. The front end keeps it and sends it as `Authorization: Bearer <token>`; it never reads what is inside |
| `user.id` | string | The user's id, for example `u-linh` |
| `user.name` | string | The name to show |
| `user.role` | string | One of `customer`, `staff`, `admin`, `superadmin` |

Errors:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 400 | `VALIDATION_FAILED` | A field is missing, has the wrong type or breaks its limits, a field is not in the contract, or the body is not valid JSON. For a field error, `details.fields` has one message per field | `Dữ liệu chưa hợp lệ.` (for broken JSON: `Nội dung gửi lên không phải JSON hợp lệ.`) |
| 401 | `UNAUTHENTICATED` | Wrong password **or** an e-mail that does not exist. The two cases give the **same** answer, so the API does not reveal which e-mails exist | `Email hoặc mật khẩu không đúng.` |
| 500 | `INTERNAL` | Unexpected error. In mock `error` mode sign-in is the one request that does not answer `500` | `Có lỗi xảy ra, vui lòng thử lại.` |

Field messages used in `details.fields`:

| Field | Case | Message |
| --- | --- | --- |
| `email` | missing or empty | `Nhập e-mail.` |
| `email` | wrong form | `E-mail không đúng định dạng.` |
| `email` | longer than 254 | `E-mail tối đa 254 ký tự.` |
| `password` | missing or empty | `Nhập mật khẩu.` |
| `password` | longer than 100 | `Mật khẩu tối đa 100 ký tự.` |
| any other field | not in the contract | `Trường này không được hỗ trợ.` |

Examples:

```http
POST /api/auth/login HTTP/1.1
Content-Type: application/json

{ "email": "linh@gradstudio.test", "password": "demo1234" }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "token": "…", "user": { "id": "u-linh", "name": "Nguyễn Thùy Linh", "role": "customer" } }
```

A body that breaks the limits gets one message per field:

```http
POST /api/auth/login HTTP/1.1
Content-Type: application/json

{ "email": "khong-phai-email", "password": "" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "email": "E-mail không đúng định dạng.", "password": "Nhập mật khẩu." } } } }
```

A wrong password:

```http
POST /api/auth/login HTTP/1.1
Content-Type: application/json

{ "email": "linh@gradstudio.test", "password": "wrong-password" }
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Email hoặc mật khẩu không đúng." } }
```

An e-mail that does not exist gets exactly the same answer:

```http
POST /api/auth/login HTTP/1.1
Content-Type: application/json

{ "email": "nobody@gradstudio.test", "password": "demo1234" }
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Email hoặc mật khẩu không đúng." } }
```

## GET /api/auth/me

Who may call it: any signed-in role (`customer`, `staff`, `admin`, `superadmin`). It tells the front end who the token belongs to, for example after a page reload.

Request: the `Authorization: Bearer <token>` header; no body, no query.

Success `200`:

| Field | Type | Meaning |
| --- | --- | --- |
| `user.id` | string | The user's id |
| `user.name` | string | The name to show |
| `user.role` | string | One of `customer`, `staff`, `admin`, `superadmin` |

Errors:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No `Authorization` header, a header that is not `Bearer <token>`, or a token that is unknown or expired. All give the same answer | `Bạn cần đăng nhập.` |
| 500 | `INTERNAL` | Unexpected error. In mock `error` mode this endpoint answers `500` too: only sign-in is exempt | `Có lỗi xảy ra, vui lòng thử lại.` |

There is no `403` or `404`: every role may call it, and it answers only about the caller.

Examples:

```http
GET /api/auth/me HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "user": { "id": "u-linh", "name": "Nguyễn Thùy Linh", "role": "customer" } }
```

No token:

```http
GET /api/auth/me HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

A token the server does not know:

```http
GET /api/auth/me HTTP/1.1
Authorization: Bearer not-a-real-token
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

## Changes

