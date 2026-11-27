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

Catalogue photos are the one exception to the `routes` table: `GET /catalogue/<name>.jpg` answers a JPEG from `public/catalogue/` (see the README there), with no mode and no delay, because it is a static file and not an API answer. Any other name answers like an unknown path.

## Changes

- 2026-11-27: the four customer endpoints of `docs/api/conversations-customer.md` (`mock/conversations-customer.mjs`), on the shared `data.conversations` and the catalogue packages. `conversations-admin.mjs` now exports its existing `summary`, `detail` and `append` for them; Admin behaviour unchanged. Tests in `test/conversations-customer.test.mjs`.
