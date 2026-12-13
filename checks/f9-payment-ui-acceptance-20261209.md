# F9 payment UI: layout fix and browser checks, 9 December 2026

Branch `hang/pa4-staff-gallery-api`, from `1f4ece4` (brief `docs/brief/entries/pa4/2026-12-09T17-53-hang-f9-acceptance-followup.md`). F9 source and Vy's hook were already committed (`a7e20bc`, `79903bc`). This turn changes one stylesheet and adds the harness, its Express setup script, the results below and their screenshots. The assistant (Claude Code, Claude Opus 5.5) ran every check here, except the Codex results quoted under *Earlier evidence*.

## The 768 px overflow

**What wins.** Measured with the DevTools protocol (`CSS.getMatchedStylesForNode`) at 768 px:

- On `.cu`, `customer.css` sets `padding-inline: var(--space-6)` from 48rem, but `page-frame.css` (Vy, shared frame) sets `.pub-main > :is(.f1-page, .cu) { padding-inline: var(--page-gutter) }`. That rule wins, so the gutter is `--page-gutter`: `space-4`, `space-5` from 48rem, `space-6` from 80rem.
- `.cu-g-bar` still bled by `space-6` from 48rem. At 768 px that is 32 px of bleed against a 24 px gutter, which is 8 px too wide. The same happens on any width from 48rem up to 80rem (769 and 1279 too).

The same 8 px was measured on a build of `a9bab7a`, before the payment UI, so it was there before that change.

**Fix (`client/src/components/customer/gallery/gallery.css`, F9 only).**

- `.cu-g` defines `--cu-g-gutter`, the inline padding of the page it sits in: `.cu`'s own `space-4` (`space-6` from 48rem).
- `.pub-main > .cu > .cu-g` sets it to `var(--page-gutter)`, mirroring the selector that wins on `.cu`.
- The bar's negative margin and padding use that variable, and the old 48rem override of the bar is gone.

Nothing else was touched: no `overflow` hiding, no pixel offset, no `!important`, no breakpoint change, no edit to `page-frame.css`, `customer.css` or F7's CSS. The bar keeps `position: sticky`, and `is-static` from `useBarSticks`.

## Harness

- `checks/f9-payment-ui.browser.mjs`:
  - Node built-ins only. It drives headless Chrome over the DevTools protocol and serves a given build with the repo's `vite preview`.
  - Ports and Chrome are given by arguments or env (`--port`, `--cdp-port`, `--chrome`), and the ports are checked free first. It removes only the Chrome profile it created.
  - Every request to a host other than the preview (the VNPay and ZaloPay sandbox hosts included) is answered with a blank "blocked" page and logged.
- `checks/f9-payment-ui.express-setup.mjs`:
  - resets the test database with the guard of `server/test/helpers/db.js`, then runs the shared seed (previews copied to a given `UPLOAD_DIR`);
  - makes GS-1020 ready with the existing test helpers, as `R6-remaining-payment.test.js` does: `saveSelectionRows` with photos 1–3 and a note on photo 1, and `setBookingState(GS-1020, Đã đặt lịch)`.
  - The production seed and helpers are not changed.

The two scripts carry a `/* global */` comment because `eslint.config.js` gives Node globals only to root, mock and server files. The config was not changed.

## Commands and results

The build is `vite build --outDir <abs temp>`, outside the repo. `client/dist/` was not written. The source revision is `1f4ece4` plus the CSS change above.

```sh
node checks/f9-payment-ui.browser.mjs --build <abs build>                   # simulated
node --env-file=server/.env checks/f9-payment-ui.express-setup.mjs <abs upload dir>
# Express on :3001 with the test DATABASE_URL from server/.env, overridden:
#   PORT=3001, a random JWT_SECRET and VNP_HASH_SECRET, VNP_TMN_CODE=F9SMOKE,
#   VNP_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html,
#   VNP_RETURN_URL=http://127.0.0.1:5199/ket-qua-thanh-toan, ZALOPAY_APP_ID= ZALOPAY_KEY_ONE=,
#   UPLOAD_DIR=<abs upload dir>, APP_NOW=2026-10-23T14:00
node checks/f9-payment-ui.browser.mjs --mode express --build <abs build>
```

Database: `127.0.0.1:55437/gradstudio_test` (container `gradstudio-hang-pg17-test`). Before the reset, no other session used it, and ports 3001, 5199 and 9333 were free. Setup, server and harness ran one after the other, and the server was stopped before each reset. Chrome 158.0.8127.108, Node 22.20.0, Windows. `results.json` is formatted by Prettier after a run, as the repo check requires.

| Mode | What answers `/api` | Result | Output |
| --- | --- | --- | --- |
| simulated | contract-shaped fixtures inside the browser, **not Express** | **102/102** | `checks/f9-payment-ui/simulated/` |
| express | the real Express server through `vite preview`'s proxy, on the test database | **55/55** | `checks/f9-payment-ui/express/` |
| control: simulated on the build **before** the CSS fix | fixtures | 93/102. The 9 failures are horizontal overflow, the bar outside the page and the 409 overflow, each at 768, 769 and 1279 px (8 px, from `.cu-g-bar`) | not kept (temp folder) |

The control shows that the layout assertions catch the old fault. Nothing was relaxed to get the 102.

### Simulated checks (fixtures, not studio data)

- **Dialog:** direct route; one booking GET; the dialog shows GET booking's code, shoot type, date and 483.000đ. Focus is inside and Tab stays inside. ESC and the close button send no POST, and focus returns to the pay button.
- **One POST and the 409:** a double click on VNPay sends one POST. The PO 37 409 stays on the page, shows the exact message and links to `/thanh-toan-thu/pay-7`. The saved choice is unchanged, and no retry is sent.
- **Unsaved edits during a pending POST.** The flow:
  1. start from the saved choice and open the payment;
  2. hold the POST and close the dialog;
  3. tick photo 4 and type a note into photo 1's field;
  4. answer the POST with 409.

  The tick (4/10), the typed note and **Chưa lưu** are all still there, and no PUT was sent.
- **Invalid 409 details:** the message only, no link.
- **Live attempt (`pay-5`):** at 360 and 1280 the screen shows **Tiếp tục thanh toán** and no POST button. An unsaved tick disables the resume and gives its reason. **Lưu lựa chọn** still saves (one PUT, no POST), and the link comes back. The resume reads `GET /api/payments/pay-5` only: no POST, no gateway.
- **Booking load:**
  - A 500 shows the alert with Thử lại and disables pay with its reason.
  - An unsaved tick and note made during the error survive Thử lại. A double Thử lại sends one request, and the gallery is not reloaded.
  - While the booking loads, pay is disabled with `Đang tải thông tin booking…`, then enabled.
- **Stale answers:** a held 201 with a sandbox URL after leaving the page gives no navigation. A held booking answer after moving to GS-1024 is not shown. A held 409 after **Đăng xuất** is dropped.
- **F7 default:** K8's deposit on GS-1024 still navigates to `/thanh-toan-thu/pay-9` on the 409.
- **Layout:**
  - widths 360, 767, 768, 769, 1279 and 1280, each at the default text size and at **200 % browser text** (Chrome's default font size 16 → 32 px, `Page.setFontSizes`);
  - at each one: no horizontal overflow, visible actions ≥ 44 px, the bar inside the page (hidden from 80rem), the dialog inside the viewport with targets ≥ 44 px, and the 409 link ≥ 44 px with no overflow.
- **No page exceptions.**

### Express checks (real API, test database)

Two tabs of Linh's session, signed in with `POST /api/auth/login` (demo account). The token is not printed.

- **Tab B:**
  - the real gallery and `GET /api/bookings/GS-1020`, then the real provider list in the dialog;
  - VNPay → one real `POST /api/payments` → 201. The browser then went to `sandbox.vnpayment.vn/paymentv2/vpcpay.html`, which the harness blocked. That URL was generated by the server with the fake merchant `F9SMOKE`. No gateway was contacted, and **no payment was made**.
- **Tab A**, whose gallery was read before B's attempt existed:
  - a real POST answered **409 PO 37**: `Bạn đang có một giao dịch chờ thanh toán đến 18:24.` (the attempt's real gateway deadline);
  - the page stays, with one POST, a link to `/thanh-toan-thu/pay-1` from `details.paymentId`, and the saved choice and note unchanged;
  - an unsaved tick and note after the 409 stay;
  - saving them is accepted while the attempt is live, and Express's answer then offers **Tiếp tục thanh toán** instead of the POST.
- **Tab B reloaded at 360 px:** **Tiếp tục thanh toán**, no POST button. The resume opens `/thanh-toan-thu/pay-1` with `GET /api/payments/pay-1`: no POST, no gateway.
- **Layout on the real data:** the same widths and 200 % text as above, without the dialog step (the live attempt replaces the POST button). No overflow, actions ≥ 44 px, the bar inside the page.
- **No page exceptions.**

**Limits of the Express run:**

- An unsaved edit made **while** a POST is out cannot be held on a real server; that case is covered only by the simulated run.
- The harness does not assert that preview images finish loading and decoding. Express served their requests (144 preview GETs logged), but screenshots were not gated on image readiness; some previews are visibly rendered in the 360 px resume screenshot while many are still loading in the 1280 px conflict screenshot.
- The count in `express-conflict-1280.png` is caught mid-animation (`RollingNumber`).

### Screenshots

- `checks/f9-payment-ui/simulated/`: `dialog-{360,768,1280}.png`, `conflict-{360,768,1280}.png` and `conflict-{360,768,1280}-text200.png`. **Fixture data:** plain 1×1 preview tiles and made-up times.
- `checks/f9-payment-ui/express/`: `express-conflict-1280.png` and `express-resume-360.png`. **Studio data from the seed** on the test database, with the fake merchant.

## Earlier evidence (not run in this turn)

- Claude's previous run of the scratchpad harness, 47/49, is in the 17:49 AI-LOG entry.
- Codex's own run, also 47/49, and its measurement of `.cu` 24 px against the bar's 32 px, are in its folder `C:/Users/DELL/AppData/Local/Temp/gradstudio-f9-review-dc60759fb86d49aeac36e26b1eaae6e5/`.

Neither artifact was changed. Twelve `f9-chrome-*` profile folders from those earlier scratchpad runs (17:46–18:00) are still in the temp folder. Some may be Codex's, so they were left alone. The repo harness removed its own.

## Pending

- W3C checker on the rendered HTML and the DevTools Accessibility pane.
- A real gateway payment, and ZaloPay (not configured here).
- Screens other than K11 after the CSS change. The new variable is scoped to `.cu-g` and only `.cu-g-bar` uses it, so K12's `.cu-g` has no bar, but K12 was not opened.
- The full server suite and the PA4 runner: no server change. The PO 36 suite still has 24 failures (request side not wired), unrelated to F9.
