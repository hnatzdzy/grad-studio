# Customer final verification (harness)

The cases that the earlier customer reports left open (brief `docs/brief/entries/pa4/2026-12-10T23-09-hang-customer-final-verification-gaps.md`, commit `6b573f0`). Results of the runs of 10 December 2026: [the report](../customer-final-verification-20261210.md).

## Files

- `customer-final-verification.browser.mjs` is the browser harness. It uses Node built-ins only and drives headless Chrome over the DevTools protocol. The Chrome driver, sign-in, keyboard, capture and Nu code are copied from [`../customer-po36-ui/customer-po36-ui.browser.mjs`](../customer-po36-ui/customer-po36-ui.browser.mjs), which is not changed. The copy differs in these ways:
  - a held request keeps its method, stage and server status;
  - the Admin profile's requests are logged with method, path and status only;
  - rendered HTML is saved from both customer profiles;
  - `tabTo` can take a screenshot of a stop that is off screen or covered.
- `catalogue-fixture.mjs` is the fixture of `catalogue-32`. It changes the catalogue of the test database in three steps:
  - `add-test-packages` adds two copies of `pkg-ky-yeu`;
  - `drop-first` captures the rows of `Trang điểm`, then removes them and the first copy;
  - `restore-extra` inserts the captured rows again, then removes the second copy.

  Each step runs in one transaction and refuses a database whose name does not end in `_test`.
- `results/<scenario>/` holds the output of the last run of that scenario:
  - `results.json`: the checks, each tagged `ui`, `api-inspect`, `setup`, `cdp` or `env`, and the observations;
  - `network.json`: the customers' `/api` requests, with no header, no sign-in body and no token;
  - `network-admin.json`: Thảo's requests (method, path and status only);
  - the folders `api/`, `ui/`, `keyboard/`, `html/` (raw rendered documents for Nu) and `ax/`, `shots/`, and the file `w3c.json`.

## Scenarios

Each scenario needs its own fresh seed.

- `decline`: Phúc, `conv-reschedule-offer`. For each of 360, 768 and 1280 px, at Chrome text 16 and 32 px (6 rounds):
  1. Thảo sends a new proposal from A1 (Admin UI, setup).
  2. Phúc reaches **Từ chối** with Tab and presses Enter.
- `pending-leave`: Linh, `conv-linh-pending` and `conv-linh-1024`, at 1280 px. The answer of the real `POST …/proposal-answers` is held at the response stage over CDP (`Fetch`) and released unchanged after Linh leaves in one of three ways:
  - `route`: Đồng ý, then the header link **Thông báo**; she comes back with browser Back.
  - `thread`: Từ chối, then the row of `conv-linh-1024` in the list; she comes back with the row of `conv-linh-pending`.
  - `sign-out`: Đồng ý, then **Đăng xuất**; she comes back by signing in again through the route guard.

  Thảo sends the proposals of the second and third rounds from A1.
- `catalogue-32`: Bảo, `conv-first-reply`, the form open in the profile with Chrome text at 32 px.
  1. Round 1: `drop-first`, the server's 400, then **Tải lại danh sách gói**. The removed-extra notice is checked at 360, 768 and 1280 px, with Tab and Shift+Tab, and a refused send at each width.
  2. Bảo takes the extra out himself.
  3. Round 2: `restore-extra`, the server's 400 again, and a second reload on the same document.

## Run

```sh
cd client && npx vite build --outDir <abs temp build> --emptyOutDir && cd ..
# Express stopped, no other session on the test database:
node --env-file=server/.env checks/customer-po36-ui/setup.mjs <abs temp upload dir>
cd server && JWT_SECRET=<random> VNP_TMN_CODE= VNP_HASH_SECRET= VNP_URL= ZALOPAY_APP_ID= \
  ZALOPAY_KEY_ONE= SMTP_HOST= SMTP_USER= SMTP_PASS= APP_NOW=2026-10-23T14:00 \
  PORT=3001 UPLOAD_DIR=<abs temp upload dir> node --env-file=.env src/index.js
# another shell:
node checks/customer-final-verification/customer-final-verification.browser.mjs \
  --scenario decline|pending-leave|catalogue-32 --build <abs temp build> \
  --fixture-env server/.env --vnu <abs vnu.jar> --java <java 17 or later>
npx prettier --write "checks/customer-final-verification/**/*.json"
# stop Express, then the next scenario from setup.mjs again
```

Options: `--out <dir>`; `--port` (preview, default 5311); `--cdp-port` (default 9453, the harness also uses the next two); `--chrome <path>`. The exit code is 0 when every check passes, 1 when one fails, and 2 when a port is in use.

## What it does not do

- The harness sends no customer write: every POST comes from Enter on a page control.
- The harness's own requests are GETs, made with the token that the UI sign-in stored. The token is kept in memory only.
- A1 proposals and the catalogue fixture are setup (`setup`), not customer UI.
- A held answer is released with `Fetch.continueResponse` and no override.
- No `history.pushState`, no call into a hook, no page reload in the middle of a form.

## Update (2026-12-10, CSS fix of the request form)

For the brief `docs/brief/entries/pa4/2026-12-10T23-38-hang-customer-request-large-text-css-fix.md` (commit `6de78fa`), see [the report](../customer-request-large-text-css-fix-20261210.md).

- **New scenario `catalogue-16`:** the steps of `catalogue-32` with the form in the 16 px profile, as a control. With 32 px, every check name, file name and step of `catalogue-32` is unchanged.
- **Added checks, each named `(added)`:**
  - a Tab or Shift+Tab stop outside the site header must start below the header's bottom;
  - so must the focused button after a refused send;
  - the first line of the focused left-out note must be below the header and on top at its middle.
- **`FOCUS` also records:**
  - whether a stop is inside the header (`inHeader`);
  - the viewport height (`vh`).
- **Output:** `results-after-form-css/`, with `before-css/` for the build before the fix. `results/` is kept as it was.
