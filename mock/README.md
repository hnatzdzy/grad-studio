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

Two answers are not JSON. `POST /api/staff/jobs/{jobId}/photos` reads `multipart/form-data` (`multipart.mjs`, a body of up to 2 MiB plus 1 MiB for the multipart overhead is kept; a larger one answers `413` after the job checks), and `GET /api/previews/{photoId}` answers the photo's bytes with a Bearer token, `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`. Its errors stay JSON; `slow` delays it, `error` answers the JSON `500`, `empty` leaves the bytes as they are. Previews and the saved photo choice live in one in-memory store, `previews.mjs`, seeded with the 12 previews of GS-1020 in `data/previews/` (sources in the README there) and their metadata in `data/previews.json`; uploads are kept in memory only, so a restart goes back to those 12.

Catalogue photos are the one exception to the `routes` table: `GET /catalogue/<name>.jpg` answers a JPEG from `public/catalogue/` (see the README there), with no mode and no delay, because it is a static file and not an API answer. Any other name answers like an unknown path.

## Changes

- 2026-11-27: the four customer endpoints of `docs/api/conversations-customer.md` (`mock/conversations-customer.mjs`), on the shared `data.conversations` and the catalogue packages. `conversations-admin.mjs` now exports its existing `summary`, `detail` and `append` for them; Admin behaviour unchanged. Tests in `test/conversations-customer.test.mjs`.
- 2026-11-28: the four staff endpoints of `docs/api/staff-jobs.md` and `GET /api/previews/{photoId}` of `docs/api/gallery.md` (`staff-jobs.mjs`), on the bookings' own `jobs`, the shared payments and a new store of previews and saved choices (`previews.mjs`) that the gallery handlers will use. `readOnly`, `notice` and `allowedStatuses` are worked out on every read from the same rules as `PATCH`. `server.mjs` reads bodies as bytes with a limit per route, hands the upload route its raw body, and writes binary answers; JSON routes, auth and modes unchanged. Seed: 12 JPEG previews of GS-1020 (`data/previews/`, `data/previews.json`), no saved choice for any booking. The three other gallery endpoints are not implemented. Tests in `test/staff-jobs.test.mjs`.
