# GradStudio API — conventions

> Draft, 2026-11-18, revised 2026-11-21 for the PA#3 rubric. Sprint 1 (by 25/11) fills in one file per resource. Every endpoint is documented here **before** the code that calls it is committed (`AGENTS.md` §4).

## Contract targets

The flat resource contracts target PA#4 Express on a fresh seed and fresh server per file. Every example in these files is one Express answers, so the course checker can run them as they are. Examples that only the PA#3 mock can answer (its `?mode=` examples and its simulated payment result) are kept only in the preserved PA#3 set below. The runner still accepts the PA#3/PA#4 milestone markers described in checks/contract-view.mjs; no file uses them now.

PA#3 uses the complete preserved contract view in [mock/pa3/](mock/pa3/README.md), recorded from commit `4d96fb5` with the previously approved mock payment substitution and checksums in `manifest.json`. Run `node checks/run-mock-contract.mjs --base http://localhost:3001` against one freshly started mock. Every preserved resource and example runs in its original sequence; later PA#4 example changes do not change this set.

Run `node --env-file-if-exists=server/.env checks/run-server-contract.mjs` for PA#4 against a disposable test database. It restarts Express and resets/seeds before each file, reports missing endpoints as failures and checks aggregate endpoint coverage. `--only file.md` is diagnostic partial verification, never the full CI gate. The original course checker remains unchanged for both targets.

The B5 [booking-review contract](reviews.md) was approved by Vy on 2026-12-11 and is implemented on `vy/booking-reviews`, not yet merged. Its 21 strict examples pass as a resource-only diagnostic, not the full PA#4 gate. The current runner includes this flat resource file; no gate or checker is disabled. The preserved PA#3 set and Hằng's catalogue contract are unchanged.

## Base

- Base path: `/api`. The mock (`mock/server.mjs`) and later the Express server both listen on the port in `PORT`, `http://localhost:3001` by default. The front end calls relative paths only (`/api/bookings`).
- Requests and responses are JSON (`Content-Type: application/json; charset=utf-8`), with two exceptions: the preview upload `POST /api/staff/jobs/{jobId}/photos` sends `multipart/form-data` ([staff-jobs.md](staff-jobs.md)), and a successful `GET /api/previews/{photoId}` answers the photo's bytes as `image/jpeg` or `image/png` ([gallery.md](gallery.md)). That is the only endpoint that serves preview bytes, and its errors are JSON in the shape below. The public catalogue photos under `/catalogue/…` are static files, not part of `/api`.
- Times are ISO 8601 with the Vietnam offset: `2026-10-24T13:00:00+07:00`. Ranges are half-open `[start, end)`.
- Money is an integer number of đồng: `1800000`.
- IDs are strings. Booking codes look like `GS-1024`.

## Authentication

`POST /api/auth/login` returns a token. Every other protected call sends:

```
Authorization: Bearer <token>
```

A missing or invalid token → `401 UNAUTHENTICATED`. A valid token of the wrong role, or a resource that belongs to someone else → `403 FORBIDDEN`.

## Error shape — the only one

```json
{
  "error": {
    "code": "SLOT_CLASH",
    "message": "Mai bận 08:00–12:00 ngày 24/10/2026.",
    "details": { "resource": "staff:mai", "busyFrom": "2026-10-24T08:00:00+07:00", "busyTo": "2026-10-24T12:00:00+07:00" }
  }
}
```

- `code`: UPPER_SNAKE_CASE, from the table below.
- `message`: Vietnamese, safe to show to the user as is.
- `details`: optional, machine-readable. For validation errors: `{ "fields": { "<field>": "<message>" } }`.
- Text sent to any endpoint, in the body or the path, cannot hold the NUL character (U+0000), which PostgreSQL cannot store. When such a text reaches the database, the answer is `400 VALIDATION_FAILED`, `Nội dung gửi lên chứa ký tự không hợp lệ.`, with empty `fields`, and nothing is saved. The token, role and field checks of the endpoint come first and keep their own answers.

| HTTP | `code` | When |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Body or query does not match the contract |
| 401 | `UNAUTHENTICATED` | No token, bad token, expired token, wrong password |
| 403 | `FORBIDDEN` | Wrong role, or not the owner |
| 404 | `NOT_FOUND` | No such resource (also used instead of 403 where existence must not leak — say so per endpoint) |
| 409 | `SLOT_CLASH` | A person or room is busy for part of the range |
| 409 | `NOT_AGREED` | Booking created before the customer agreed the proposed time |
| 409 | `INVALID_STATUS` | Action not allowed in the booking's or conversation's current status |
| 409 | `REVIEW_EXISTS` | A completed owned booking already has a submitted review |
| 422 | `PHOTO_LIMIT_EXCEEDED` | More photos chosen than the booking allows (its `editedPhotos` snapshot, `details.limit`, `details.chosen`) |
| 413 | `FILE_TOO_LARGE` | An uploaded file is larger than the limit of its endpoint (`details.field`, `details.maxBytes`) |
| 402 | `PAYMENT_FAILED` | The test gateway declined the payment |
| 500 | `INTERNAL` | Unexpected server error (message is generic) |
| 503 | `INTERNAL` | Payment gateway or Google identity verification unavailable |

Add a code here in the same commit that first uses it.

## Example format

Every endpoint section ends with at least one request and one response, fenced as `http`. Rules the contract-check relies on:

- A request that needs a token writes `Authorization: Bearer {{token:linh}}`, with a name from the *Demo accounts* table in [`FRONTEND.md`](../../FRONTEND.md#3-demo-accounts).
- `…` stands for anything: a value (`"token": "…"`), an object (`{…}`), a list (`[…]`), or more items or fields at the end (`, …`).
- The examples are sent to **one freshly started mock** in this order: this file, then the other files of `docs/api/` alphabetically, each top to bottom. Write them so they work in that order; number the files (`01-auth.md`) if the flow needs another order.
- An upload may be written as a `curl` line in a ` ```sh ` block instead.
- A binary answer (preview bytes) is written with its status line and headers and no body; the contract-check then compares the status only, and the bytes are checked by an HTTP test ([gallery.md](gallery.md)).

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

Failure cases get their own examples:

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

## Mock modes

`MOCK_MODE` (environment) or `?mode=` (per request) on the mock only:

| Mode | Behaviour |
| --- | --- |
| `normal` | Answers every example as written, with the GS-1024 data, after about 150 ms |
| `slow` | Same answers after 2 s, so the loading state is visible |
| `error` | Every request **except sign-in** answers `500 INTERNAL` with the error shape, so the error state and Retry are visible |
| `empty` | Every list in an answer is `[]`, including lists inside objects; a single object (one booking, one package) still answers; sign-in still works |

## Demo accounts

In [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts): `linh`, `thao`, `mai`, `tuan`, `superadmin`, password `demo1234`. The mock's token is `token-<user id>`, so it still works after a restart.

## Endpoints

Every endpoint the app calls, filled in as each resource file is committed (sprint 1, by 25/11).

| Method | Path | Roles | File |
| --- | --- | --- | --- |
| GET | `/api/auth/google` | public | [google-login.md](google-login.md) |
| POST | `/api/auth/google` | public (customer sessions only) | [google-login.md](google-login.md) |
| POST | `/api/auth/login` | public | [auth.md](auth.md) |
| POST | `/api/auth/register` | public (creates customer only) | [auth.md](auth.md) |
| GET | `/api/auth/me` | customer, staff, admin, superadmin | [auth.md](auth.md) |
| GET | `/api/availability/resources` | admin | [availability.md](availability.md) |
| POST | `/api/availability/check` | admin | [availability.md](availability.md) |
| POST | `/api/admin/bookings` | admin | [bookings-admin.md](bookings-admin.md) |
| GET | `/api/admin/bookings` | admin | [bookings-admin.md](bookings-admin.md) |
| GET | `/api/admin/bookings/{code}` | admin | [bookings-admin.md](bookings-admin.md) |
| PATCH | `/api/admin/bookings/{code}/schedule` | admin | [bookings-admin.md](bookings-admin.md) |
| POST | `/api/admin/bookings/{code}/cancel` | admin | [bookings-admin.md](bookings-admin.md) |
| PUT | `/api/admin/bookings/{code}/final-link` | admin | [bookings-admin.md](bookings-admin.md) |
| GET | `/api/bookings` | customer | [bookings-customer.md](bookings-customer.md) |
| GET | `/api/bookings/{code}` | customer | [bookings-customer.md](bookings-customer.md) |
| GET | `/api/catalogue` | public | [catalogue.md](catalogue.md) |
| GET | `/api/catalogue/packages/{packageId}` | public | [catalogue.md](catalogue.md) |
| GET | `/api/admin/conversations` | admin | [conversations-admin.md](conversations-admin.md) |
| GET | `/api/admin/conversations/{conversationId}` | admin | [conversations-admin.md](conversations-admin.md) |
| POST | `/api/admin/conversations/{conversationId}/messages` | admin | [conversations-admin.md](conversations-admin.md) |
| POST | `/api/admin/conversations/{conversationId}/proposals` | admin | [conversations-admin.md](conversations-admin.md) |
| GET | `/api/conversations` | customer | [conversations-customer.md](conversations-customer.md) |
| GET | `/api/conversations/{conversationId}` | customer | [conversations-customer.md](conversations-customer.md) |
| POST | `/api/conversations/messages` | customer | [conversations-customer.md](conversations-customer.md) |
| POST | `/api/conversations/{conversationId}/proposal-answers` | customer | [conversations-customer.md](conversations-customer.md) |
| GET | `/api/admin/accounts` | superadmin | [admin.md](admin.md) |
| POST | `/api/admin/accounts` | superadmin | [admin.md](admin.md) |
| PATCH | `/api/admin/accounts/status` | superadmin | [admin.md](admin.md) |
| GET | `/api/admin/settings` | superadmin | [admin.md](admin.md) |
| PUT | `/api/admin/settings` | superadmin | [admin.md](admin.md) |
| GET | `/api/bookings/{code}/gallery` | customer | [gallery.md](gallery.md) |
| GET | `/api/bookings/{code}/review` | customer, owner | [reviews.md](reviews.md) |
| POST | `/api/bookings/{code}/review` | customer, owner | [reviews.md](reviews.md) |
| PUT | `/api/bookings/{code}/selection` | customer | [gallery.md](gallery.md) |
| POST | `/api/bookings/{code}/receive` | customer | [gallery.md](gallery.md) |
| GET | `/api/previews/{photoId}` | customer, staff | [gallery.md](gallery.md) |
| PUT | `/api/admin/notifications/{id}/read` | admin | [notifications-admin.md](notifications-admin.md) |
| GET | `/api/calendar/connection` | customer | [calendar-sync.md](calendar-sync.md) |
| POST | `/api/calendar/connection` | customer | [calendar-sync.md](calendar-sync.md) |
| GET | `/api/calendar/callback` | OAuth state | [calendar-sync.md](calendar-sync.md) |
| POST | `/api/calendar/connection/confirm` | customer | [calendar-sync.md](calendar-sync.md) |
| DELETE | `/api/calendar/connection` | customer | [calendar-sync.md](calendar-sync.md) |
| GET | `/api/bookings/{code}/calendar-sync` | customer | [calendar-sync.md](calendar-sync.md) |
| POST | `/api/bookings/{code}/calendar-sync/retry` | customer | [calendar-sync.md](calendar-sync.md) |
| GET | `/api/admin/notifications` | admin | [notifications-admin.md](notifications-admin.md) |
| POST | `/api/payments` | customer | [payments.md](payments.md) |
| GET | `/api/bookings/{code}/receipts` | customer owner, admin | [payment-receipts.md](payment-receipts.md) |
| GET | `/api/payments/providers` | customer | [payments.md](payments.md) |
| GET | `/api/payments/{id}` | customer | [payments.md](payments.md) |
| POST | `/api/payments/vnpay/confirm` | customer | [payments.md](payments.md) |
| POST | `/api/payments/zalopay/confirm` | customer | [payments.md](payments.md) |
| GET | `/api/customer/notifications` | customer | [notifications-customer.md](notifications-customer.md) |
| PUT | `/api/customer/notifications/{id}/read` | customer | [notifications-customer.md](notifications-customer.md) |
| PUT | `/api/customer/notifications/read` | customer | [notifications-customer.md](notifications-customer.md) |
| GET | `/api/reminders` | customer | [reminders.md](reminders.md) |
| GET | `/api/reviews` | public | [reviews.md](reviews.md) |
| GET | `/api/staff/jobs` | staff | [staff-jobs.md](staff-jobs.md) |
| GET | `/api/staff/jobs/{jobId}` | staff | [staff-jobs.md](staff-jobs.md) |
| PATCH | `/api/staff/jobs/{jobId}` | staff | [staff-jobs.md](staff-jobs.md) |
| PATCH | `/api/staff/jobs/{jobId}/editing` | staff | [staff-jobs.md](staff-jobs.md) |
| POST | `/api/staff/jobs/{jobId}/editing/report` | staff | [staff-jobs.md](staff-jobs.md) |
| POST | `/api/staff/jobs/{jobId}/photos` | staff | [staff-jobs.md](staff-jobs.md) |

## Resources

One owner per file, so two people never edit the same file. The files are listed in the alphabetical order in which the examples are sent, after this README: the `-admin` file of a pair runs before its `-customer` file, so the admin examples must work on the data a freshly started mock already has.

| File | Covers | Owner |
| --- | --- | --- |
| `admin.md` | admin accounts and system settings (superadmin) | Vy |
| `auth.md` | sign-in, current user | Vy |
| `availability.md` | clash check and suggested free times | Vy |
| `bookings-admin.md` | create, list, detail, change, cancel, final file link | Yến |
| `bookings-customer.md` | a customer's own bookings: list and detail | Vy |
| `calendar-sync.md` | B5: a customer's Google Calendar connection and the sync status of each booking | Vy |
| `catalogue.md` | services, packages, extras, sample photos, reviews (public) | Hằng |
| `conversations-admin.md` | conversation list with status, reply, time proposals | Yến |
| `conversations-customer.md` | a customer's own conversation: messages, booking requests, the answer to a proposed time | Hằng |
| `gallery.md` | previews, photo choice, `Nhận ảnh` | Hằng |
| `notifications-admin.md` | the Admin notification bell, computed from conversations, bookings, payments and previews | Vy |
| `payments.md` | deposit 30%, remaining 70%, test gateway result | Vy |
| `reminders.md` | reminders and their e-mail status | Vy |
| `reviews.md` | B5: submit/reload one review per completed owned booking and read submitted reviews publicly | Vy |
| `staff-jobs.md` | a staff member's assigned work, its status and the preview upload | Hằng |

## Changes in each resource file

Each resource file ends with a `## Changes` section. Once front-end code calls an endpoint, every later change to it gets a line there: the date, what changed, and why. A contract change is its own commit, before the code that uses it.

## Changes

- 2026-12-26: a text with the NUL character answers `400 VALIDATION_FAILED` on every endpoint and saves nothing; Express answered `500` because only the database refused it. No endpoint, field, code or example changes.

- 2026-12-18 (recorded late): three additions to the endpoint table had no line here, although each resource file says what changed: on 2026-12-09 (`1d35cec5`) `PUT /api/admin/notifications/{id}/read` of `notifications-admin.md`; on 2026-12-11 (`339bee9d`) `GET /api/customer/notifications`, `PUT /api/customer/notifications/{id}/read` and `PUT /api/customer/notifications/read` of `notifications-customer.md`; on 2026-12-13 (`69a5ec7c`) the four studio Calendar routes of `calendar-invitations.md`, replaced on 2026-12-14 as the line below says. No endpoint changes now.

- 2026-12-14: Replace the studio Google Calendar invitation routes with customer-owned calendar sync (`calendar-sync.md`).
- 2026-12-15: Add `POST /api/calendar/connection/confirm`; the Calendar callback no longer connects by itself (`calendar-sync.md`).

- 2026-12-13: Document read-only payment receipts for the owner and Admin.

- 2026-12-13: Add Google sign-in and registration for customer accounts.

- 2026-12-11: Record Vy's subsequent approval/implementation on the review branch and remove obsolete planned-only labels. No endpoint behaviour changed; full integration/merge remains separate from the passing review-only diagnostic.

- 2026-12-11: Index the three proposed B5 review endpoints and `REVIEW_EXISTS` before implementation, at Vy's request. Keep the catalogue and preserved PA#3 set unchanged; runtime verification awaits approval and implementation.

- 2026-12-08: With Vy's approval, separate PA#3 preserved mock examples from current fresh-seed PA#4 examples. Explicit milestone scopes preserve the mock-only 500 example and add the ordinary Express 200 read; every endpoint and every target-specific example remains checked.

- 2026-12-05: Replace the PA#3 outcome simulation in the Express endpoint table with VNPay signed browser-return confirmation, and document missing-gateway configuration (503). The mock retains its historical simulation for the PA#3 client.

- 2026-12-04: the owner of `notifications-admin.md` moved from Yến to Vy for the PA#4 server, because the bell reads the data of all three members (`docs/team/KE-HOACH.md` §10.1). No endpoint or example changed.
- 2026-12-02: Index customer-only registration so the request used by the sign-up screen is listed with its public access rule (`da22fbb`).
- 2026-11-27: Index `GET /api/availability/resources` so Admin can discover staff and rooms without hard-coded names (`daa807b`).
- 2026-11-26: Index the Admin booking lifecycle and conversation routes for the A1–A4 workflow (`924f3c9`, `21f2501`).
- 2026-11-25: Index the payment and test-gateway routes, customer reminder list, and Superadmin account and settings routes so each resource's examples have a matching entry (`c8c8bb0`, `1cf71c4`, `2ea7fe0`).
- 2026-11-22: Index sign-in, the current-user endpoint and availability check, and list resource owners in example execution order after the contract split. Limit `SLOT_CLASH` wording to the people and rooms the check covers (`ee59349`, `e9eadc2`, `6edfa80`, `7eaf958`).

- 2026-12-02: add the versioned detailed-editing and completion-report endpoints approved by Vy; existing error codes and ownership rules apply.

- 2026-11-29: Added the two customer booking read endpoints for F7 to the endpoint table, before mock code. Existing payment and reminder endpoints are reused.
- 2026-11-21: port 3001 instead of 4000, the `{{token:…}}` and `…` conventions, the example order, the endpoint table, the rubric's definitions of the four mock modes; demo accounts moved to `FRONTEND.md`. No front-end code calls the API yet.
- 2026-11-22: added the request preceding the failed sign-in response so every example has a request/response pair in execution order. No endpoint implementation exists yet.
- 2026-11-25: the owner of `admin.md` moved from Yến to Vy, who now also builds the superadmin screens. No front-end code calls the API yet.
- 2026-11-27: added the two public catalogue endpoints of `catalogue.md` to the endpoint table. No front-end code or mock handler calls them yet.
- 2026-11-27: added the four customer conversation endpoints of `conversations-customer.md` to the endpoint table. No front-end code or mock handler calls them yet.
- 2026-11-27: added `413 FILE_TOO_LARGE` to the error codes, first used by the preview upload of `staff-jobs.md`.
- 2026-11-27: added the four staff job endpoints of `staff-jobs.md` to the endpoint table. No front-end code or mock handler calls them yet.
- 2026-11-27: added the four gallery endpoints of `gallery.md` to the endpoint table. No front-end code or mock handler calls them yet.
- 2026-11-27: *Base* names both non-JSON exceptions, the multipart preview upload and the binary answer of `GET /api/previews/{photoId}`, and that the catalogue photos are static files outside `/api`; *Example format* says how a binary answer is written; `PHOTO_LIMIT_EXCEEDED` refers to the booking's `editedPhotos` snapshot; the `staff-jobs.md` row mentions the upload. Endpoints, roles and codes unchanged. No front-end code or mock handler calls these endpoints yet.
- 2026-11-30: added `GET /api/admin/notifications` of `notifications-admin.md` (issue #30) to the endpoint and resource tables. No front-end code or mock handler calls it yet.
- 2026-12-16: The resource files hold only examples Express answers; the nine PA#3-only examples (one in `bookings-customer.md`, two in `catalogue.md`, six in `staff-jobs.md`) are kept only in `mock/pa3/`, because the course checker reads every example of `docs/api/*.md` and has no milestone markers (V6 run, `checks/pa4-v6-20261215/`).
