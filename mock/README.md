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

## Preview store (`previews.mjs`)

One in-memory store of preview photos and of each booking's saved photo choice, for the staff upload and gallery handlers that will be added once their contracts are in `docs/api/`. **No route uses it yet**: the mock answers no preview, gallery, selection or `Nhận ảnh` endpoint, and the `url` in a preview's public form points to a route that does not exist yet. It imports only `schedule.mjs` and `bookings-admin.mjs`, so `payment-rules.mjs` may import it.

- Seed: `data/previews.json` (`previews`: `photoId`, `bookingCode`, `uploadedAt`; `selections`: `bookingCode`, `photoIds` in the customer's order, `savedAt`) and the bytes in `data/previews/` (sources in the README there). Today it holds three previews of GS-1022 and its saved choice. A restart goes back to the seed.
- `schedule.mjs` parses `data/previews.json` at start with the other JSON files, but `server.mjs` does not import the store yet, so starting the mock does not validate the preview seed or load its image bytes. Both happen when a module first imports `previews.mjs`; a wrong entry makes that import throw with a message naming it: exact fields, no ID twice, the booking exists, the photo ID belongs to its booking, the bytes are a JPEG or PNG of at most 2 MiB, a choice is non-empty, lists only that booking's previews, and its `savedAt` is a valid time not before any of those photos was uploaded. The booking's current status and its payments are not checked against a saved choice (a choice may be saved again after a failed payment, and a cancelled booking keeps its last choice); whether a customer may save is for the future handler. The package photo limit is not checked here.
- `selectionOf(booking)` answers `{ photoIds, savedAt, locked }` as fresh copies; `locked` is read from the payments (a remaining payment `Đã thanh toán`). `hasSavedSelection(booking)` is true only for a saved choice, never because of `photosChosen`.
- `saveSelection(booking, photoIds)` and `addPreview(bookingCode, bytes, type)` are internal primitives that check nothing: the handler calling them must check the caller, the booking's status and payments, the photo limit and the IDs first.

Tests: `test/previews.test.mjs`.
