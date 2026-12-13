# #77 legacy extras integration: evidence

Evidence for the brief `docs/brief/entries/pa4/2026-12-10T21-59-hang-integrate-admin-legacy-extras-pr77.md`, on the working tree of the uncommitted merge of `7503ebf` (#77) into `hang/pa4-staff-gallery-api`. Report: [`../pr77-legacy-extras-integration-20261210.md`](../pr77-legacy-extras-integration-20261210.md).

- `o1-costume-booking.browser.mjs`: a narrow scenario. Hoa adds only `Thuê áo dài` and a message in her own request form (keys only). Thảo then creates the booking on A1 with keys, and the booking is compared with the accepted proposal and the latest stored request. Admin focus after **Tạo booking** is only recorded, because the focus patch (#86) is not in this tree.
- `results/`: its run.
  - `results.json`, `network.json`, `w3c.json`;
  - `api/` (the proposal and the request before and after, the request body the form sent, the booking);
  - `html/*.html.txt`: rendered documents, byte for byte, with the app's own trailing spaces on line 12;
  - `shots/`.
- `contracts/`:
  - `pa4-strict.json`: the report of `checks/run-server-contract.mjs` (full PA4 set, strict, fresh seed and Express per file);
  - `pa4-summary.txt` and `pa3-summary.txt`: the result lines of the PA4 runner and of `checks/run-mock-contract.mjs` on one fresh mock.

## Run

```sh
# Express stopped, no other session on the test database
node --env-file=server/.env checks/pr86-accessibility/setup.mjs <abs temp upload dir>
# Express on :3001 as in checks/pr86-accessibility/README.md (random JWT secret, no gateway or SMTP,
# APP_NOW=2026-10-23T14:00, temp UPLOAD_DIR)
node checks/pr77-legacy-integration/o1-costume-booking.browser.mjs --build <abs temp build> \
  --out checks/pr77-legacy-integration/results --vnu <abs vnu.jar> --java <java 17 or later>
npx prettier --write "checks/pr77-legacy-integration/**/*.json"
```

It needs a fresh seed each time: it refuses to start when `conv-offer-accepted` already has a booking.
