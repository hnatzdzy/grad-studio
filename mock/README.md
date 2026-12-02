# mock/

The PA#3 mock API: `server.mjs`, **Node built-in modules only** (no npm packages), listening on the port in `PORT` (3001 by default). Data in `data/*.json` tells the GS-1024 story. It keeps every change in memory, so a restart starts over.

```bash
npm run mock                     # normal
MOCK_MODE=slow npm run mock      # or ?mode=slow on a single request
```

| Mode | Behaviour |
| --- | --- |
| `normal` | Answers after about 150 ms |
| `slow` | Answers after 2 s |
| `error` | Every request except `POST /api/auth/login` answers `500 INTERNAL` |
| `empty` | Every list in an answer is `[]`, also lists inside objects; single objects still answer |

Each request prints one line: method, path, status.

Which endpoints it answers: the `routes` table in `server.mjs`. An endpoint is added there only after its contract in `docs/api/` is merged, and it answers every example of that contract. A path that is not in the table answers `404 NOT_FOUND`.

The mock's token is `token-<user id>`, so it still works after a restart.

Two answers are not JSON. `POST /api/staff/jobs/{jobId}/photos` reads `multipart/form-data` (`multipart.mjs`, a body of up to 2 MiB plus 1 MiB for the multipart overhead is kept; a larger one answers `413` after the job checks), and `GET /api/previews/{photoId}` answers the photo's bytes with a Bearer token, `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`. Its errors stay JSON; `slow` delays it, `error` answers the JSON `500`, `empty` leaves the bytes as they are.

Catalogue photos are the one exception to the `routes` table: `GET /catalogue/<name>.jpg` answers a JPEG from `public/catalogue/` (see the README there), with no mode and no delay, because it is a static file and not an API answer. Any other name answers like an unknown path.

## Preview store (`previews.mjs`)

One in-memory store of preview photos and of each booking's saved photo choice. It is used by the staff endpoints of `docs/api/staff-jobs.md` (upload, the shoot and edit job details), by `GET /api/previews/{photoId}` (`staff-jobs.mjs`) and by the three other endpoints of `docs/api/gallery.md` (`gallery.mjs`: `GET …/gallery`, `PUT …/selection`, `POST …/receive`). It imports only `schedule.mjs` and `bookings-admin.mjs`, so `payment-rules.mjs` may import it.

- Seed: `data/previews.json` (`previews`: `photoId`, `bookingCode`, `uploadedAt`; `selections`: `bookingCode`, `photoIds` in the customer's order, `savedAt`) and the bytes in `data/previews/` (sources in the README there). It holds the 12 previews of GS-1020 (no saved choice) and the three previews of GS-1022 with its saved choice. Uploads are kept in memory only; a restart goes back to the seed.
- `schedule.mjs` parses `data/previews.json` at start with the other JSON files. `server.mjs` imports the store (directly and through `staff-jobs.mjs`), so starting the mock validates the preview seed and loads its image bytes; a wrong entry stops the start with a message naming it: exact fields, no ID twice, the booking exists, the photo ID belongs to its booking, the bytes are a JPEG or PNG of at most 2 MiB, a choice is non-empty, lists only that booking's previews, and its `savedAt` is a valid time not before any of those photos was uploaded. The booking's current status and its payments are not checked against a saved choice (a choice may be saved again after a failed payment, and a cancelled booking keeps its last choice); whether a customer may save is for the handler. The package photo limit is not checked here.
- `selectionOf(booking)` answers `{ photoIds, savedAt, locked }` as fresh copies; `locked` is read from the payments (a remaining payment `Đã thanh toán`). `hasSavedSelection(booking)` is true only for a saved choice, never because of `photosChosen`.
- `saveSelection(booking, photoIds)` and `addPreview(bookingCode, bytes, type)` are internal primitives that check nothing: the handler calling them must check the caller, the booking's status and payments, the photo limit and the IDs first.

Tests: `test/previews.test.mjs` (the store and its seed), `test/staff-jobs.test.mjs` and `test/gallery.test.mjs` (the endpoints that use it).

## Gallery (`gallery.mjs`)

`GET /api/bookings/{code}/gallery`, `PUT /api/bookings/{code}/selection` and `POST /api/bookings/{code}/receive` of `docs/api/gallery.md`, for the customer who owns the booking. They read the shared booking, its jobs and payments (`bookings-admin.mjs`) and the preview store; `photoLimit` is the booking's own `editedPhotos` snapshot, never the catalogue. A booking without a positive integer snapshot answers `500 INTERNAL` to its owner, after the token, role, code, booking and owner checks and before anything is written. `canPayRemaining` is `readyForRemaining` of `payment-rules.mjs` (Vy), the rule `POST /api/payments` uses; since #29 it reads the saved choice of the store (`hasSavedSelection`), so a choice saved over HTTP opens the 70%. A save runs every check before the store's `saveSelection`; `Nhận ảnh` moves the booking and its conversation to `Hoàn thành` together. Every handler is synchronous, so a save and a payment result for the same booking are never interleaved. Modes as for every JSON route: `empty` only empties the lists of the answer, it never stores an empty choice.

## Changes

- 2026-12-02: Support customer registration in the common user store and consistently reject all unsupported fields. New registrations stay in the customer role (`85af7eb`, `c70296d`).
- 2026-12-02: Add weekly opening hours and refuse locked Admin logins/tokens, recording successful Admin sign-in times for S1. Use the day-specific hours to validate schedules. Apply the reminder sending window only to new reminders, so saved reminders retain their time (`822ba6b`, `07d78c5`).
- 2026-12-02: Project names for Admin proposal resources so A1 can show people and rooms by their display names (`7fa0ef0`).
- 2026-12-02: Store versioned per-photo editing progress, update the shared booking counters, and expose saved customer notes read only to the assigned editor. Derive one Admin notification from a completion report and expose the internal HTTPS handoff only in Admin booking responses when a candidate exists (`71d6875`, `e738875`, `a6b5e28`, `55ee4f1`, `42ad90a`).
- 2026-12-01: Reuse the opening-hours helper in the Admin schedule check so proposal, creation and reschedule use the same opening-hour bounds while retaining the Admin check's milestone order (`faeebea`).
- 2026-11-30: Derive the Admin notification feed from conversation, payment and preview records for issue #30 (`4f6c937`).
- 2026-11-30: Treat nonempty whitespace-only bodies as invalid JSON on the shared parser, retaining no-body requests and authentication/role priority. The F7 tests exercise both read routes (`cf81f19`, `dd58597`).
- 2026-11-30: Derive booking preview progress from the seed and uploads, with seed validation still owned by the preview store, so booking reads show actual progress. Filter suggested slots against current opening hours so an off-hours alternative is withheld (PO 22) (`68e89f3`, `29f0df1`, `f2236b5`).
- 2026-11-29: Use the saved photo selection to unlock the remaining payment rather than a fixture flag, and give seeded attempts the same 15-minute deadline as new ones while preserving the live GS-1021 demo (`70fcf96`, `034b23c`).
- 2026-11-28: Require a file part and an actual multipart closing delimiter, so incomplete uploads answer the existing validation error instead of storing a preview (`a55ee90`, `5e8b006`).
- 2026-11-28: Use the catalogue illustrations selected for the prototype in the seed, so catalogue URLs return the intended assets (`4b45c15`).
- 2026-11-27: Serve the Admin resources list and flag schedules outside opening hours for PO 22. Hydrate GS-1020 and stable staff job IDs for the Admin and staff workflows. Preserve accepted package totals and photo limits as booking snapshots (`93d77b6`, `77eef65`, `b90a637`, `45309f8`).
- 2026-11-27: Serve the public catalogue from the shared studio seed and its static JPEGs. Use the explicit pricing model for class vs. fixed-price offers (`4ac039d`, `0ccde29`, `3c7e029`).
- 2026-11-27: Retain paid deposits on a lost slot or eligible late success but refuse a second result for an already paid part. Ignore pending attempts that can no longer settle so they do not lock Admin schedule/cancel actions. Extract the remaining-payment rule for gallery reuse (`6ddfe33`, `2547a55`, `ae798cb`, `a2bb736`).
- 2026-11-26: Implement shared Admin conversation and booking actions so agreement, the deposit and the booking lifecycle use common records (`735c19b`).
- 2026-11-25: Implement the test gateway, customer reminder list and Superadmin account/settings routes for the contracted workflows (`5439b9a`, `354c94f`, `6614499`).
- 2026-11-22: Start the Node mock with the four contract modes, request logging and the shared demo accounts. Add authentication and clash checking so contract examples can read the common seed (`f66f9b4`, `bb02167`, `66fbb22`).

- 2026-11-29: PO 32 adds package seed metadata `includesMakeup` and an accepted `makeupRequired` snapshot on proposals/bookings. Makeup is required by an included service or selected `Trang điểm`, never by the extras menu. Without it, only shoot/edit assignments and jobs exist; reminders use the actual earliest milestone. Seeded makeup histories and GS-1024 keep all three jobs. Helpers are in `makeup.mjs`; catalogue response fields are unchanged.

- 2026-11-29: Added the customer booking list and detail (`bookings-customer.mjs`) using the existing Admin `publicBooking` projection and records. Customer ownership is checked on each read. Payment and reminder APIs are unchanged; no frontend gateway page is added.
- 2026-11-27: the four customer endpoints of `docs/api/conversations-customer.md` (`mock/conversations-customer.mjs`), on the shared `data.conversations` and the catalogue packages. `conversations-admin.mjs` now exports its existing `summary`, `detail` and `append` for them; Admin behaviour unchanged. Tests in `test/conversations-customer.test.mjs`.
- 2026-11-28: the four staff endpoints of `docs/api/staff-jobs.md` and `GET /api/previews/{photoId}` of `docs/api/gallery.md` (`staff-jobs.mjs`), on the bookings' own `jobs`, the shared payments and a new store of previews and saved choices (`previews.mjs`) that the gallery handlers will use. `readOnly`, `notice` and `allowedStatuses` are worked out on every read from the same rules as `PATCH`. `server.mjs` reads bodies as bytes with a limit per route, hands the upload route its raw body, and writes binary answers; JSON routes, auth and modes unchanged. Seed: 12 JPEG previews of GS-1020 (`data/previews/`, `data/previews.json`), no saved choice for any booking. The three other gallery endpoints are not implemented. Tests in `test/staff-jobs.test.mjs`.
- 2026-11-29: merged `main` (#16, #25 and later). The store is now the one of #25 (seed loader with checks, saved choices in the seed); its seed holds both the 12 GS-1020 previews of this branch and the three GS-1022 previews with their saved choice from #25, IDs, bytes and times unchanged. Because `server.mjs` imports it, the seed is now checked and the bytes loaded when the mock starts.
- 2026-11-29: the three other gallery endpoints of `docs/api/gallery.md` (`gallery.mjs`), on the shared bookings, jobs, payments, conversations and preview store; `server.mjs` adds their routes and nothing else. Tests in `test/gallery.test.mjs`. Written before #29 was merged here (`442a640`); four of them failed until then and pass since.
