# PR #108 — V6 API replay, 17 December 2026

OpenAI Codex (gpt-6.3-astra) ran these checks for Trần Kim Yến. No manual walk in this replay. The [review](https://github.com/hnatzdzy/grad-studio/pull/108#pullrequestreview-6391941759) covers the original head `0ce2f83d`. The [new script](g-api.mjs) and [captured output](g1-g11-api-checks.txt) are from **`0edb9b59cf1d23fdc554c66d81bc9ba9b5173e94`**. The application, seed and API contract match `main` after #107 (`686d4eb9`).

## What changed in the evidence

On a separate seed (`legacy_test`, port 4108), the [old script](../pa4-v6-final-20261216/g-api.mjs) printed 29/29 with `limit ""` again. Its G9 checked HTTP 200 and printed three unrelated fields. The [contract](../../docs/api/gallery.md#the-money-and-the-limit) and [server](../../server/src/services/gallery.js) use `gallery.photoLimit` from the [booking snapshot](../../server/src/services/gallery-state.js). Both historical logs remain unchanged.

| Step | Checks in the new run |
| --- | --- |
| G1–G2 | Premium ID, name, price, edited count, samples and extras, empty reviews, eight sign-ins with matching identities and roles on login and `/me`, wrong-password error |
| G3–G4 | Three conversations owned by Linh, the pending proposal and the three distinct statuses in the seeded Admin list. This does not exercise four UI filters. |
| G5–G6 | Mai's full busy interval and message, suggested resources and times checked again for availability, `409 NOT_AGREED`, acceptance of that proposal and the link in both directions for GS-1025 |
| G7–G8 | GS-1024 amounts, both providers disabled in this environment, the **seeded GS-1020** reminder and email status, Tuấn's job IDs and staff3's refusal |
| G9 | Linh gets HTTP 200 and numeric 10 for GS-1020, 30 for GS-1024. The same GS-1020 assertion fails on in-memory copies missing the field or carrying 30 or the string `"10"`. No response or database row was altered. Customer2 and Tuấn get 403 on the customer gallery, no token gets 401. |
| G10–G11 | Six bookings, both seeded GS-1022 payment types, amounts and statuses, no GS-1025 payments, active and locked Admin accounts, weekday and weekend hours, reminder lead and Thảo's refusal |

A read-only join of `bookings.code` to `previews.booking_code` in `replay_test` gave `edited_photos` and preview counts of **10 and 12** for GS-1020 and **30 and 0** for GS-1024. The [browser walk on 2bb28171](../pa4-v6-final-20261216/README.md) tested choosing 30 of 31 after payment. This replay reads limits only.

For `GET /api/previews/ph-GS-1020-001`, Linh and Tuấn got 200, `image/jpeg`, `private, no-store`, `nosniff` and 51,139 bytes identical to the [seed JPEG](../../mock/data/previews/ph-GS-1020-001.jpg). The output records both hashes, 404 for Mai, staff3 and customer2, 403 for Thảo and superadmin, and 401 without a token.

After the script, a separate API probe used the same Linh token for `GET /api/bookings/GS-1025`. It got 200 before and after restarting Express without seeding, then 401 `UNAUTHENTICATED` after another restart with a new `JWT_SECRET`. No browser, payment, upload, reminder delivery or real external service was exercised by this walk.

## How to repeat

The replay used Node 22.24.0 (`node:22-slim`), Express, PostgreSQL 17.11 and Mailpit on a private Docker network without published ports. Use a clean checkout without `server/.env`, a new disposable PostgreSQL database and an unused port. Install with `npm ci --ignore-scripts --prefix server` before disconnecting external access. In the Node container at the repository root, set `DATABASE_URL` to that database. Leave gateway credentials unset. The following shell commands seed the database and G6 writes a booking. Start from a fresh seed each time.

```sh
set -eu
: "${DATABASE_URL:?Set a disposable database URL first}"
export DATABASE_URL PORT=4111 APP_NOW=2026-10-23T14:00
export UPLOAD_DIR="$(mktemp -d)" SMTP_HOST=yen108mail SMTP_PORT=1025
export MAIL_FROM='GradStudio <no-reply@gradstudio.test>'
export JWT_SECRET="$(node -p 'crypto.randomBytes(32).toString("hex")')"
cd server
npm run seed
node src/index.js
```

Once Express is listening, run in a second shell in the same container from the repository root. The first failed assertion exits nonzero.

```sh
node checks/pa4-v6-pr108-20261217/g-api.mjs http://127.0.0.1:4111
```

## Separate regression checks

Codex used a clean archive of `a653e397` (brief only over `0ce2f83d`) and separate databases. These results precede the supplemental script.

- Empty `suite_test`, internal network, 1 CPU, 1 GiB, 256 processes. Server `npm test` passed 795/795 with zero failed, cancelled, skipped or todo. Node reported 252497.163193 ms, about 254 s wall time. The marking machine may differ.
- Original checker on `plain_test`, reseeding and starting a new Express process for each file in each mode. Default passed 19/19 files (215/215 examples). Strict **failed** at 18/19 (214/215). The CI runner on `contracts_test` also **failed** at 18/19. Only `gallery.md:443` above differed, expected 200 and actual 200, `value: the example shows no body, the answer has …` for the JPEG. The HTTP evidence has to be checked again at the reviewed head under [AGENTS §7](../../AGENTS.md#7-git).
- Root `npm test` 224/224, `node --test checks/*.test.mjs` 7/7, client `node --test test/*.test.mjs` 11/11. Client build passed with a chunk-size warning.
