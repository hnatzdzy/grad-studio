# mock/

The PA#3 mock API: `server.mjs`, **Node built-in modules only** (no npm packages), listening on the port in `PORT` (3001 by default). Data in `data/*.json` tells the GS-1024 story.

```bash
npm run mock                     # normal
MOCK_MODE=slow npm run mock      # or ?mode=slow on a single request
```

Modes: `normal`, `slow`, `error`, `empty` — see `docs/api/README.md`.
