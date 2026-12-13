# Admin PO 36: rendered HTML, accessibility tree and keyboard (harness)

Checks the A1 screen `/admin/hoi-thoai?conversationId=conv-offer-accepted` through the PO 36 flow on Express. Results of the run of 10 December 2026: [the report](../pr86-admin-po36-accessibility-20261210.md).

## Files

- `setup.mjs` erases the test database and loads the shared seed. It refuses to run while another session is connected.
- `admin-po36-a11y.browser.mjs` is the browser harness. It uses Node built-ins only and drives headless Chrome over the DevTools protocol.
- `results/` holds the output of the last run. Every run replaces it.
  - `results.json`: checks, observations and environment.
  - `html/*.html.txt`: the rendered documents, byte for byte.
  - `ax/*.json`: accessibility-tree summaries.
  - `keyboard/*.json`: Tab stops with geometry, and combobox states.
  - `shots/*.png` and `keyboard/*.png`: screenshots.
  - `w3c.json`: the Nu result.

## Run

Each run changes the database: the proposal is invalidated, a new one is sent, accepted and booked. Reseed before every run and keep the steps in this order, one at a time.

```sh
# 1. temp build outside the repo (client/dist/ is not touched)
cd client && npx vite build --outDir <abs temp build> --emptyOutDir && cd ..

# 2. Express stopped, no other session on the test database, then:
node --env-file=server/.env checks/pr86-accessibility/setup.mjs <abs temp upload dir>

# 3. Express on :3001 against that database. --env-file does not override variables that are
#    already set, so these replace the .env values: random JWT secret, no gateway, no SMTP.
cd server && JWT_SECRET=<random> VNP_TMN_CODE= VNP_HASH_SECRET= VNP_URL= ZALOPAY_APP_ID= \
  ZALOPAY_KEY1= ZALOPAY_KEY2= SMTP_HOST= SMTP_USER= SMTP_PASS= APP_NOW=2026-10-23T14:00 \
  PORT=3001 UPLOAD_DIR=<abs temp upload dir> node --env-file=.env src/index.js

# 4. the harness (another shell), then format its JSON as the repo check requires
node checks/pr86-accessibility/admin-po36-a11y.browser.mjs --build <abs temp build> \
  --vnu <abs vnu.jar> --java <java 17 or later>
npx prettier --write "checks/pr86-accessibility/results/**/*.json"

# 5. stop Express
```

## Options

- `--out <dir>`: where the output goes. The default is `checks/pr86-accessibility/results`.
- `--port <n>`: the vite preview port, 5199 by default. Also read from `A11Y_PREVIEW_PORT`.
- `--cdp-port <n>`: the DevTools port, 9333 by default. Also read from `A11Y_CDP_PORT`. The harness also uses the next port.
- `--chrome <path>`: the Chrome or Edge executable. Also read from `CHROME_PATH`.
- `--vnu <jar> --java <exe>`: runs the Nu HTML Checker on the local jar. The harness never calls the online service. Without `--vnu`, Nu is recorded as not run.

## What it assumes and does

- **Ports.** The harness starts `vite preview` and two Chrome processes, each with its own temporary profile. It refuses ports that are in use, and it removes only the profiles it created.
- **Text size.** The second profile has Chrome's font-size setting at 32 px, written in its `Preferences` file. The harness checks that the setting took effect. It never sets a root font size, a page zoom or a CDP font override.
- **Accounts.** Thảo and Hoa sign in with the demo passwords listed in `FRONTEND.md`. Their tokens stay in memory, and a document that contains one is not saved.
- **Network.** Any request to a host other than the preview fails a check.
- **Exit code.** `0` when every check passes. `1` when any check fails; a database that was not freshly seeded also gives `1`, as the failed checks `setup` and `run completed`. `2` when a port is in use. A missing or wrong `--build`, or no Chrome found, stops the harness before any check, with Node's own error.
