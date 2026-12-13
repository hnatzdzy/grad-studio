### 2026-12-08 15:31 — Hằng — Write failing HTTP tests for the catalogue API

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-08T15-21-hang-catalogue-red-tests.md`.
- **Changed:** `server/test/catalogue.test.js` (new, 15 tests in two groups). They send real HTTP requests through `startTestServer`, opened once for the file on `seededTestDb()`, and reseed with `seed(db)` before each test.
  - `GET /api/catalogue`: answers without a token, as JSON; services in contract order with `fromPrice` and its pricing model; packages in service order with the values of *The catalogue data*, including fixed and per-person pricing and `headcountLimits`; extras in catalogue order; every review; root-relative photo URLs with alt text. A valid, expired, wrong-key, broken or non-Bearer `Authorization` header gives the same 200 answer. `?mode=empty` is ignored by the real server. After parameterised `UPDATE`s and an `INSERT` of a cheaper package, the answers show the new prices and the lowest `fromPrice`.
  - `GET /api/catalogue/packages/{packageId}`: each of the three packages with exactly the contract fields, `serviceName`, its extras in catalogue order, its samples and the reviews of its service only; the detail matches the list. `pkg-khong-co` gives 404 `Không tìm thấy gói chụp này.`, checked after a known package answers 200 in the same test. A package the test adds answers 200, then 404 once it is deleted. A token and `?mode=empty` do not change the detail.
  - The exact field lists also check that the internal `includesMakeup` is not shown.
  - No source, route, stub, helper, contract, seed, mock or UI file was changed, and no dependency was added. Commit: pending.
- **Rejected:** No assertion for a `400` on query, path or body: `catalogue.md` defines none. The order of `reviews` and of `samples` is compared as a set, because the contract does not set it (*The catalogue data* lists no review order). Hằng may decide whether the contract should state these.
- **Went wrong → caught by → follow-up:**
  - The first run had a setup error of the test itself, not a business failure: deleting the seeded `pkg-chan-dung-cv` broke the foreign key `proposals_package_id_fkey`. The test output caught it. The test now adds its own package and deletes that one.
  - In the same run, three tests failed with a `TypeError` on the missing body instead of an assertion. They now check the status first.
- **Checks:**
  - Database target confirmed before the run: `gradstudio_test`, PostgreSQL 17.11 (container `gradstudio-hang-pg17-test`).
  - `node --env-file-if-exists=.env --test --test-concurrency=1 test/catalogue.test.js` in `server/`: 15 tests, 0 pass, 15 fail, 0 cancelled, 0 skipped. Every failure is `expected 200, actual 404`: the app has no catalogue route, so its catch-all 404 answers. None is a setup, import or connection error.
  - `npm run check`: passed.
  - Not run: the full server suite (its 149/149 baseline is from the previous turn); the tests against an implementation (none exists).
- **Remaining:** Hằng commits the red tests, then the catalogue endpoint is written in a separate request and commit, without changing this file.
