# Catalogue — Services, packages, extras, sample photos and reviews

Owner: Hằng. Conventions (base path, the one error shape, the mock modes) are in [README.md](README.md).

The catalogue serves F1: a visitor who has not signed in sees the services, the packages and their prices, the extras, sample photos and reviews. It is also the one list of packages that the Admin screens use: a proposal in [conversations-admin.md](conversations-admin.md) sends a `packageId` from here, and the server then stores in the proposal a snapshot of the package name, the **total** price of the booking and the package's `editedPhotos`. When the Admin creates a booking in [bookings-admin.md](bookings-admin.md), the server copies the package, the total and `editedPhotos` from the proposal the customer agreed to; it does not read the catalogue again. There is no second price list. The `editedPhotos` snapshot is Yến's confirmed design and is not in her contracts or code yet ([gallery.md](gallery.md), *The money and the limit*).

The catalogue's `price` is a list price: for a per-person package it is the price for one person. A proposal's and a booking's `price` is always the total of the booking.

Two endpoints are enough for the screens:

- `GET /api/catalogue`: everything the home page (K1), the package list (K2) and the Admin package picker show.
- `GET /api/catalogue/packages/{packageId}`: one package with its description, sample photos, extras and reviews (K3). It also answers a direct link to a package that does not exist.

The catalogue is read only. There is no search, filter, sort or paging (`docs/team/KE-HOACH.md`, first table).

Decisions this file follows: PO 6 (extras have no price), PO 14 (every package has a name, a duration, a number of edited photos and a price; every service has at least one package; the "from" price is the lowest price of the service), PO 16 (per-person pricing for the class package, a whole-number headcount checked by the server). Hằng set the three packages and their limits on 27/11/2026; Yến confirmed that Admin and customer share this catalogue and that a per-person package takes a headcount while a fixed-price package refuses one.

## Who may call it

Anyone. No token is needed. An `Authorization` header, valid or not, is ignored, so an expired session never hides the catalogue.

## Shared objects

### Pricing

Money is an integer number of đồng. Every package has one pricing model:

| `pricing` | Meaning of `price` | Total of a booking |
| --- | --- | --- |
| `fixed` | The price of the whole booking | `price` |
| `perPerson` | The price for **one** person | `price` × `headcount` |

The server computes the total when the Admin sends a proposal and keeps it in the proposal's snapshot; the booking takes that total, and the deposit and the remaining are computed from it (rule R3). A later change of a catalogue price, or of a package's `editedPhotos`, does not change an existing proposal or booking. The client never computes a price to send. A screen that shows a per-person price says so in words, for example `350.000đ/người`.

### Scheduling metadata (PO 32)

PA#4 returns the boolean `includesMakeup` from `packages.includes_makeup` on each summary and detail. The Admin planner checks and locks the makeup milestone when this flag is true or the latest booking request selects Trang điểm. Otherwise it shows a locked, unchecked box. Recompute when the package changes. The server still validates staffing and saves the proposal snapshot (PO 32, 36). Never infer inclusion from a package name, optional extras or a previous proposal. The preserved PA#3 mock omits the flag and retains manual selection when the requirement is unknown.

### Photo

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `url` | string | yes | Root-relative URL of a JPEG, for example `/catalogue/tot-nghiep-1.jpg`. The browser loads it directly: it is not under `/api`, needs no token and is the same for every visitor |
| `alt` | string | yes | Vietnamese text for the `alt` attribute, not empty |

### Service

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `serviceId` | string | yes | `svc-` followed by lower-case letters, digits and hyphens |
| `name` | string | yes | For example `Tốt nghiệp` |
| `description` | string | yes | One sentence |
| `fromPrice` | object | yes | The lowest `price` among the service's packages: `{ "amount": <integer đồng>, "pricing": "fixed" \| "perPerson" }`. `pricing` is the pricing model of that package, so `{ "amount": 350000, "pricing": "perPerson" }` is shown as `Từ 350.000đ/người` and `{ "amount": 1800000, "pricing": "fixed" }` as `Từ 1.800.000đ`. All packages of one service use the same pricing model |
| `cover` | Photo | yes | The service's picture on the home page |

### Package (summary)

The fields that Admin contracts already use keep their names: `packageId`, `name` (copied into a booking or proposal as `package`), `shootType` and `price`.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `packageId` | string | yes | `pkg-` followed by lower-case letters, digits and hyphens. Stable: proposals and bookings keep it |
| `serviceId` | string | yes | The service the package belongs to |
| `name` | string | yes | For example `Gói Tốt nghiệp Premium` |
| `shootType` | string | yes | The shoot type a booking with this package shows, for example `Tốt nghiệp cá nhân` |
| `pricing` | string | yes | `fixed` or `perPerson`, see *Pricing* |
| `price` | integer | yes | Đồng. The whole booking for `fixed`, one person for `perPerson` |
| `headcountLimits` | object or `null` | yes | `null` for `fixed`. For `perPerson`: `{ "min": <integer>, "max": <integer> }`, the inclusive range of a booking's whole-number `headcount` |
| `includesMakeup` | boolean | yes (PA#4) | Whether the package includes makeup before any optional extras |
| `durationMinutes` | integer | yes | Length of the shoot in minutes. It does not include make-up |
| `editedPhotos` | integer | yes | Number of edited photos of the **whole booking**. It does not grow with `headcount`. A proposal stores it as `editedPhotos` and the booking copies it; the booking's copy is the most photos the customer may choose (rule R5, [gallery.md](gallery.md)) |
| `cover` | Photo | yes | The package's picture on the list |

### Extra

Extras describe what the customer needs on the day (make-up, a rented gown). They have no price and do not change the total (PO 6).

A booking request checks its `extras` against this shared `extras` list only, not against the `extras` a package detail shows; Thảo settles the extras in the proposal ([conversations-customer.md](conversations-customer.md), *POST /api/conversations/messages*).

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | string | yes | Unique. It is the exact string a booking request, proposal and booking keep in `extras`, for example `Trang điểm` |
| `description` | string | yes | One sentence |

### Review

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `reviewId` | string | yes | Opaque, unique |
| `serviceId` | string | yes | The service the review is about |
| `authorName` | string | yes | The name shown under the quote |
| `text` | string | yes | The review, in Vietnamese |

## The catalogue data

The three packages, as set by Hằng on 27/11/2026:

| `packageId` | `serviceId` | `name` | `shootType` | `pricing` | `price` | `headcountLimits` | `durationMinutes` | `editedPhotos` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `pkg-ky-yeu` | `svc-ky-yeu-lop` | Gói Kỷ yếu lớp | Kỷ yếu lớp | `perPerson` | 350000 | `{ "min": 1, "max": 100 }` | 240 | 60 |
| `pkg-tot-nghiep-premium` | `svc-tot-nghiep` | Gói Tốt nghiệp Premium | Tốt nghiệp cá nhân | `fixed` | 1800000 | `null` | 120 | 30 |
| `pkg-chan-dung-cv` | `svc-chan-dung` | Gói Chân dung CV | Chân dung CV | `fixed` | 690000 | `null` | 60 | 10 |

The class package always gives 60 edited photos for the whole booking: a class of 40 has a total of 14.000.000đ and still 60 photos.

Services, in this order: `svc-ky-yeu-lop` (Kỷ yếu lớp), `svc-tot-nghiep` (Tốt nghiệp), `svc-chan-dung` (Chân dung). Extras, in this order: `Trang điểm`, `Thuê áo cử nhân`, `Thuê áo dài`. Packages are listed in the order of their service, then in seed order.

### Seed data and the response

The response is built from `mock/data/studio.json` (and the PA#4 seed). `studio.json` holds the catalogue seed below; Hằng owns the catalogue part of that shared seed ([bookings-admin.md](bookings-admin.md)), and Yến's Admin code reads the same `packages`. What the seed holds:

| In the seed | Fields |
| --- | --- |
| `packages[]` (existing) | Existing `packageId`, `name`, `shootType`, `price`. New: `serviceId`, `pricing`, `headcountLimits`, `durationMinutes`, `editedPhotos`, `cover`, `description`, `highlights`, `extras` (names from `extras[]`), `samples`. Two new packages, `pkg-ky-yeu` and `pkg-chan-dung-cv` |
| `services[]` (new) | `serviceId`, `name`, `description`, `cover` |
| `extras[]` (new) | `name`, `description` |
| `reviews[]` (new) | `reviewId`, `serviceId`, `authorName`, `text` |

Computed by the server, never stored: `fromPrice` of each service, the `serviceName` of a package, the extra objects of a package (looked up by name), and the reviews of a package (the reviews of its service).

How Yến's Admin code uses these packages:

1. A proposal for a `perPerson` package takes a whole-number `headcount` and its price is `price` × `headcount`; a `fixed` package refuses `headcount`. Done in Yến's code (merged in `0ca5392`); it checks 1 to 100, which is the `headcountLimits` of `pkg-ky-yeu`.
2. The booking's `price` stays the total; the catalogue's `price` of a `perPerson` package is per person. Done in the same change.
3. The `extras[]` names match the ones the seeded conversations use (`Trang điểm`).
4. The proposal stores `editedPhotos` and the booking copies it from the accepted proposal *(confirmed by Yến)*. Not implemented yet.

## GET /api/catalogue

Who may call it: anyone.

There are no parameters.

Success `200`:

```
{ "services": [Service], "packages": [Package summary], "extras": [Extra], "reviews": [Review], "openingHours": OpeningHours }
```

All four lists are in the order of *The catalogue data*. `reviews` holds every review of every service.

`openingHours` is the studio's current opening hours, read-only, exactly as the Superadmin saved them (`GET /api/admin/settings`, [admin.md](admin.md)): either `weekday` and `weekend` ranges `{ "open": "HH:MM", "close": "HH:MM" }`, as on a fresh seed, or seven daily ranges `monday` … `sunday` with `open`, `close` and `closed`. The public footer shows it, so the hours a visitor reads are the hours the server checks. The PA#3 mock omits it; a screen without it shows no hours.

Errors:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Mock `empty` mode answers the four lists as `[]`. The screen then shows its empty state, for example `Studio chưa có gói chụp nào.`

Data the examples need: the three services, three packages and three extras above, and at least one review.

Example. A visitor opens the home page:

```http
GET /api/catalogue HTTP/1.1
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "services": [
    { "serviceId": "svc-ky-yeu-lop", "name": "Kỷ yếu lớp", "description": "…", "fromPrice": { "amount": 350000, "pricing": "perPerson" }, "cover": { "url": "…", "alt": "…" } },
    { "serviceId": "svc-tot-nghiep", "name": "Tốt nghiệp", "description": "…", "fromPrice": { "amount": 1800000, "pricing": "fixed" }, "cover": { "url": "…", "alt": "…" } },
    { "serviceId": "svc-chan-dung", "name": "Chân dung", "description": "…", "fromPrice": { "amount": 690000, "pricing": "fixed" }, "cover": { "url": "…", "alt": "…" } }
  ],
  "packages": [
    { "packageId": "pkg-ky-yeu", "serviceId": "svc-ky-yeu-lop", "name": "Gói Kỷ yếu lớp", "shootType": "Kỷ yếu lớp", "pricing": "perPerson", "price": 350000, "headcountLimits": { "min": 1, "max": 100 }, "durationMinutes": 240, "includesMakeup": false, "editedPhotos": 60, "cover": { "url": "…", "alt": "…" } },
    { "packageId": "pkg-tot-nghiep-premium", "serviceId": "svc-tot-nghiep", "name": "Gói Tốt nghiệp Premium", "shootType": "Tốt nghiệp cá nhân", "pricing": "fixed", "price": 1800000, "headcountLimits": null, "durationMinutes": 120, "includesMakeup": true, "editedPhotos": 30, "cover": { "url": "…", "alt": "…" } },
    { "packageId": "pkg-chan-dung-cv", "serviceId": "svc-chan-dung", "name": "Gói Chân dung CV", "shootType": "Chân dung CV", "pricing": "fixed", "price": 690000, "headcountLimits": null, "durationMinutes": 60, "includesMakeup": false, "editedPhotos": 10, "cover": { "url": "…", "alt": "…" } }
  ],
  "extras": [
    { "name": "Trang điểm", "description": "…" },
    { "name": "Thuê áo cử nhân", "description": "…" },
    { "name": "Thuê áo dài", "description": "…" }
  ],
  "reviews": [ { "reviewId": "…", "serviceId": "…", "authorName": "…", "text": "…" }, … ],
  "openingHours": { "weekday": { "open": "08:00", "close": "20:00" }, "weekend": { "open": "07:30", "close": "20:00" } }
}
```

An empty catalogue exists only on the PA#3 mock (`?mode=empty`, README, *Mock modes*); the real server ignores the parameter. Its example is kept, unchanged, in [mock/pa3/catalogue.md](mock/pa3/catalogue.md).

## GET /api/catalogue/packages/{packageId}

Who may call it: anyone.

`packageId` is the package's ID, for example `pkg-tot-nghiep-premium`. An ID that no package has answers `404`.

Success `200`: `{ "package": { … } }`, the fields of *Package (summary)* and:

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `serviceName` | string | yes | The `name` of the package's service |
| `description` | string | yes | A short paragraph about the shoot |
| `highlights` | list of strings | yes | What the package includes, one fact per item. May be empty |
| `extras` | list of Extra | yes | The extras shown with this package on K3, in catalogue order. A display list only: it is not a further limit on a booking request (see *Extra*) |
| `samples` | list of Photo | yes | Sample photos of this package. May be empty |
| `reviews` | list of Review | yes | The reviews of the package's service |

Errors:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 404 | `NOT_FOUND` | No package has this ID | `Không tìm thấy gói chụp này.` |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

In mock `empty` mode the package still answers, with `highlights`, `extras`, `samples` and `reviews` as `[]`.

The seed gives each package as many highlights and sample photos as K3 needs to look complete; the contract sets no maximum.

Data the examples need: `pkg-tot-nghiep-premium` with the extras `Trang điểm` and `Thuê áo cử nhân`, at least one sample photo and at least one review of `svc-tot-nghiep`; no package `pkg-khong-co`.

Example. A visitor opens the Premium package from the list, or from a direct link:

```http
GET /api/catalogue/packages/pkg-tot-nghiep-premium HTTP/1.1
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "package": {
    "packageId": "pkg-tot-nghiep-premium", "serviceId": "svc-tot-nghiep", "serviceName": "Tốt nghiệp",
    "name": "Gói Tốt nghiệp Premium", "shootType": "Tốt nghiệp cá nhân",
    "pricing": "fixed", "price": 1800000, "headcountLimits": null, "durationMinutes": 120, "includesMakeup": true, "editedPhotos": 30,
    "cover": { "url": "…", "alt": "…" },
    "description": "…",
    "highlights": [ "…", … ],
    "extras": [ { "name": "Trang điểm", "description": "…" }, { "name": "Thuê áo cử nhân", "description": "…" } ],
    "samples": [ { "url": "…", "alt": "…" }, … ],
    "reviews": [ { "reviewId": "…", "serviceId": "svc-tot-nghiep", "authorName": "…", "text": "…" }, … ]
  }
}
```

The class package is priced per person and carries the headcount limits:

```http
GET /api/catalogue/packages/pkg-ky-yeu HTTP/1.1
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "package": { "packageId": "pkg-ky-yeu", "serviceId": "svc-ky-yeu-lop", "serviceName": "Kỷ yếu lớp", "name": "Gói Kỷ yếu lớp", "shootType": "Kỷ yếu lớp", "pricing": "perPerson", "price": 350000, "headcountLimits": { "min": 1, "max": 100 }, "durationMinutes": 240, "includesMakeup": false, "editedPhotos": 60, "cover": { "url": "…", "alt": "…" }, "description": "…", "highlights": […], "extras": […], "samples": […], "reviews": […] } }
```

In mock `empty` mode the lists inside the package are empty; the real server ignores `?mode=empty`. That example is kept, unchanged, in [mock/pa3/catalogue.md](mock/pa3/catalogue.md).

A link to a package that does not exist:

```http
GET /api/catalogue/packages/pkg-khong-co HTTP/1.1
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy gói chụp này." } }
```

## Changes

- 2026-12-14: Expose includesMakeup on PA#4 package summaries and details for the Admin planner. The preserved PA#3 examples and mock remain unchanged.

- 2026-12-09: Scope the two `?mode=empty` examples (`GET /api/catalogue?mode=empty`, `GET /api/catalogue/packages/pkg-chan-dung-cv?mode=empty`) to PA#3 with the `contract:pa3` markers of [README.md](README.md), *Contract targets*. They describe the mock's `empty` mode, which Express does not simulate; they are a contract-target distinction, not an API change. Endpoints, fields, semantics and the ordinary examples are unchanged and still apply to both targets; the preserved PA#3 set in `mock/pa3/` is unchanged.

- 2026-12-02: Include the catalogue JPEGs at the same `/catalogue/` URLs in the production build so deployment only needs to proxy `/api`. The mock source, endpoint responses and photo URLs stay the same (`4977519`).
- 2026-11-28: Point the catalogue seed to the selected generated illustrations and retain the same URL prefix and fields, so catalogue cards and details use the approved imagery (`4b45c15`).

- 2026-11-27: first version, two endpoints. No mock handler or front-end code calls them yet.
- 2026-11-27: clarified that bookings use the agreed proposal's package and total-price snapshot, and removed unrequested sample-photo exclusivity and highlights/sample-count caps after review. Endpoint paths and HTTP examples are unchanged.
- 2026-11-27: the mock answers both endpoints from `mock/catalogue.mjs`, reading `studio.json` only, and serves the photo URLs `/catalogue/<name>.jpg` from `mock/public/catalogue/` (Vite forwards `/catalogue/` to the mock). Endpoints, fields and examples are unchanged. Until the shared seed has the catalogue fields, `GET /api/catalogue` and a known package answer `500 INTERNAL`. No front-end code calls them yet.
- 2026-11-27: `mock/data/studio.json` now holds the catalogue seed (three packages, `services`, `extras`, `reviews`, photo URLs), so the mock answers both endpoints on the branch's own data. Endpoints, fields and examples are unchanged. No front-end code calls them yet.
- 2026-11-27: the proposal and booking snapshot now names `editedPhotos` with the package name and total (Yến's confirmed design, not implemented yet); *Seed data and the response* describes the seed as it is on the branch, and the points for Yến say which are done in her merged code. Schema, prices, metadata, endpoints and examples unchanged.
- 2026-11-28: the `extras` of a package detail is described as the list shown with the package, not a further limit on a booking request, and *Extra* says that a booking request checks the shared `extras` list and Thảo settles the extras in the proposal, as [conversations-customer.md](conversations-customer.md) (`462d846`) and the mock already do. Wording only: schema, data, order, prices, snapshot, endpoints and examples unchanged. No front-end code calls them yet.
- 2026-11-29: Documented includesMakeup scheduling metadata and its confirmed seed values for PO 32; public catalogue response unchanged.
- 2026-12-16: Moved the two PA#3-only `?mode=empty` examples out of this file; they stay verbatim in `mock/pa3/catalogue.md`. The course checker reads every example here and has no milestone markers, so this file now holds only what Express answers. No endpoint, status or field changed.
- 2026-12-16: Remove the three `contract:pa4` marker pairs added with `includesMakeup` on 14 December. The PA#3 checks read only `mock/pa3/`, so the markers selected nothing, and `README.md` says no resource file uses them. No example, endpoint, field or status changed.
- 2026-12-16: Add the read-only `openingHours` to `GET /api/catalogue`, the hours the Superadmin saved, so the public footer stops claiming 8:00–20:00 every day while the server opens weekends at 07:30 (V6 walk). The package endpoint and the PA#3 mock are unchanged.
