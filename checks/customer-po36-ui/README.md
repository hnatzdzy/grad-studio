# Customer PO 36 through the real F3/F6 screens (harness)

Hoa (`conv-offer-accepted`, an accepted proposal and no booking on the fresh seed) uses the real `/yeu-cau` form and `/chat` on Express; Thảo uses A1 in a browser profile of her own. Results of the runs of 10 December 2026: [the report](../customer-po36-ui-acceptance-20261210.md).

## Files

- `setup.mjs` erases the test database and loads the shared seed. It refuses to run while another session is connected.
- `customer-po36-ui.browser.mjs` is the browser harness. Node built-ins only; headless Chrome over the DevTools protocol.
- `results/<scenario>/` holds the output of the last run of that scenario. Every run replaces it.
- `results/` is the baseline (red) run of the brief of 11:49. `results-after-fix/` is the run after the customer-chat fix of the brief of 13:41 ([report](../customer-po36-ui-fix-20261210.md)), written with `--out`; the harness then had 8 more checks (marked *Added after the baseline* in the code).
- `../customer-request-prefill/regression/` holds `change`, `costume` and `text-size` run again after the O1 change (brief of 18:45, [report](../customer-request-prefill-20261210.md)). The form now starts from the latest stored request: the keyboard helper sets each value whatever the form starts with, each scenario first checks the prefill, and the `change` check of Back expects the request just sent instead of an empty form.
- `results-after-layout/` is the run after the chat layout fix for enlarged browser text (F5, brief of 16:15, [report](../customer-chat-text-size-layout-20261210.md)), written with `--out`: `change` and `costume` with their checks unchanged, and the new `text-size` scenario.
  - `results.json`: checks (each tagged `ui`, `api-inspect`, `setup` or `env`), observations, environment.
  - `network.json`: every `/api` request of the two customer profiles, in order, with status. Only the conversation writes keep their body and a summary of their answer. No header, no sign-in body, no token.
  - `api/*.json`: the request the form sent and its answer, the answer of **Đồng ý**, and the thread as read by the harness's own GETs (for the history comparison).
  - `ui/*.json`: what the chat showed (cards, labels, buttons, notice, list row, focus).
  - `html/*.html.txt`: rendered customer documents, byte for byte, for Nu. `ax/*.json`, `keyboard/*.json`, `shots/*.png`, `w3c.json`.

## Scenarios

Each needs its own fresh seed; the harness refuses to start otherwise.

- `change`: Hoa opens **Gửi yêu cầu đặt lịch** from her chat and, with keys only at 1280 px, sends her latest request again with only the day changed (26/10 → 27/10, 09:00). Then: the chat after the app's own navigation, reload, Back, Forward and direct visits at 360 and 768 px, the 32 px text profile at 360/768/1280. Thảo sends a new proposal on A1; Hoa's open chat is checked before and after **Tải tin mới** (Tab + Enter). At 360 px Hoa reaches **Đồng ý** with Tab and presses Enter twice. A second tab of Hoa, opened before the answer, presses **Đồng ý** on its stale view (the server's `409`). Thảo creates the booking on A1; Hoa reloads and opens **Chi tiết**.
- `costume`: with keys only, Hoa sends the same request with `Thuê áo cử nhân` added (360 px), then without it (1280 px). No booking is created.
- `prefill-before`, `prefill`, `prefill-race`, `prefill-gone` (O1, brief of 18:45) and `prefill-refresh` (catalogue reloaded on the open form, brief of 20:04): the request form opened from a thread starts from the customer's latest stored request. Fixtures, output folders and what each covers: [`../customer-request-prefill/README.md`](../customer-request-prefill/README.md).
- `text-size`: the same change of request and new proposal as `change`. At each state (invalidated, pending, accepted, booked) the chat at 360, 768 and 1280 px with Chrome text at 16 and 32 px, each as a new history entry: layout and AX, the message box on screen at the newest message, Tab from the top to the box and Shift+Tab back to the pane header with every stop on screen and not covered. At 32 px: Hoa accepts with Tab and Enter (360 px) and focus must be on that card's heading, uncovered; PageDown from the top to the end (360/768/1280), each step no longer than the screen below the site header; a message sent with keys; a reload; **Chi tiết** opened and closed with keys.

## Run

One scenario at a time, each from a fresh seed, Express stopped before the reset.

```sh
# 1. temp build outside the repo (client/dist/ is not touched)
cd client && npx vite build --outDir <abs temp build> --emptyOutDir && cd ..

# 2. Express stopped, no other session on the test database, then:
node --env-file=server/.env checks/customer-po36-ui/setup.mjs <abs temp upload dir>

# 3. Express on :3001 against that database. --env-file does not override variables that are
#    already set, so these replace the .env values: random JWT secret, no gateway, no SMTP.
cd server && JWT_SECRET=<random> VNP_TMN_CODE= VNP_HASH_SECRET= VNP_URL= ZALOPAY_APP_ID= \
  ZALOPAY_KEY_ONE= SMTP_HOST= SMTP_USER= SMTP_PASS= APP_NOW=2026-10-23T14:00 \
  PORT=3001 UPLOAD_DIR=<abs temp upload dir> node --env-file=.env src/index.js

# 4. the harness (another shell), then format its JSON as the repo check requires
node checks/customer-po36-ui/customer-po36-ui.browser.mjs --scenario change \
  --build <abs temp build> --vnu <abs vnu.jar> --java <java 17 or later>
npx prettier --write "checks/customer-po36-ui/**/*.json"

# 5. stop Express; repeat 2–5 with --scenario costume, then with --scenario text-size
```

## Options

- `--out <dir>`: where the output goes. Default `checks/customer-po36-ui/results/<scenario>`.
- `--port <n>`: the vite preview port, 5299 by default (`CU_PREVIEW_PORT`).
- `--cdp-port <n>`: the first DevTools port, 9433 by default (`CU_CDP_PORT`). The harness also uses the next two.
- `--chrome <path>`: Chrome or Edge (`CHROME_PATH`).
- `--vnu <jar> --java <exe>`: the local Nu HTML Checker. Without `--vnu`, Nu is recorded as not run.
- `--fixture-env <file>`: `prefill-gone` and `prefill-refresh` only, the env file from which their fixtures in `../customer-request-prefill/` read `DATABASE_URL` (`server/.env`).

## What it assumes and does

- **Fixture.** The shared seed's `conv-offer-accepted`: Hoa's request without a package, `Tốt nghiệp cá nhân`, 26/10/2026 09:00, `Trang điểm`; `prop-offer-accepted` accepted; no booking; 3 messages. Hoa has no other thread. The harness checks this before any action.
- **Sign-in.** Each profile opens a protected route signed out, is sent to `/dang-nhap?next=…`, and the form is filled with key events (the demo password of `FRONTEND.md`) and sent with Enter. The token the app stores is read back from `localStorage`, kept in memory only, used for the harness's GETs, and checked to be absent from every saved HTML and from `network.json`.
- **Input.** UI actions are CDP input events: Tab, arrow keys, Space and Enter; digits typed into the native date and time fields (headless Chrome runs `en-US`, so `10272026` and `0900A`); Vietnamese text through `Input.insertText`; real mouse events for a few buttons (the chat's request link at 1280 px, A1's **Kiểm tra lịch**, **Gửi đề xuất vào chat**, **Tạo booking**, **Chi tiết**, the stale tab's **Đồng ý**).
- **Not done by the harness.** No request is mocked, blocked or sent for the customer: the only customer writes are those the pages send. The harness sends GET requests only.
- **Text size.** The `customer-text-200` profile has Chrome's font-size setting at 32 px in its `Preferences` file; the harness checks the root font size. No page zoom, no CDP font override.
- **Ports.** It refuses ports in use and removes only the Chrome profiles it created.
- **Exit code.** `0` when every check passes, `1` when one fails (including a database that is not freshly seeded), `2` when a port is in use.
