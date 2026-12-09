# F9 browser acceptance: K12, previews, accessibility, keyboard and W3C, 9 December 2026

Branch `hang/pa4-staff-gallery-api`, from `9a251cf`. Brief: `docs/brief/entries/pa4/2026-12-09T18-18-hang-f9-final-browser-acceptance.md`, committed in `7e68350`. The assistant (Claude Code, Claude Opus 5.5) ran every check in this file. The earlier F9 results (`checks/f9-payment-ui-acceptance-20261209.md`, `simulated/`, `express/`) are not changed.

## What changed

- **`checks/f9-payment-ui.browser.mjs`.** New `--mode acceptance` with `--phase unpaid|paid-link` (Express on the test database), plus `--vnu <jar> --java <exe>`.
  - `/api` goes to Express. The exceptions are the requests a check names as injected by the harness: one held gallery GET (loading) and one gallery GET answered `500` (error). These are logged as `INJECTED`.
  - In acceptance mode only, the tab in use is brought to the front (`Page.bringToFront`). The run uses two tabs, and Chrome does not render a background tab, so IntersectionObserver never fires there. The first run showed this: all 12 frames stayed `idle`.
  - `Input.dispatchKeyEvent` now also sends Enter, Space, the arrow keys and Shift+Tab.
  - The simulated and express modes run unchanged.
- **`checks/f9-payment-ui.express-setup.mjs`.** New optional stage `paid-link`. It uses the existing test helper `setBookingState(GS-1020, { status: 'Đã đặt lịch', remainingPaid: true, finalLink: true })`, which adds a paid remaining payment row and `https://example.com/anh-cuoi/GS-1020`.
  - This is **SQL/helper setup**. It is not a gateway payment and not the staff/Admin final-link endpoint.
- **`client/src/components/customer/gallery/gallery.css` (F9, Hằng): a real fault the checks found.**
  - **Before:** at 200 % browser text, K11's grid kept 3 columns of about 83 px. The `48rem` breakpoint is 1536 px at a 32 px default font, so every width uses the narrow layout. The photo number and the 2.75rem Xem lớn button grew with the text: the number was cut by the tile and covered by Xem lớn on all 12 tiles (screenshot of the first run, not kept).
  - **Fix:**
    - the grid uses `--cu-g-cols` (3, then 4 from 48rem, then 6 from 80rem);
    - the tracks are `repeat(auto-fill, minmax(max(6rem, <one column of cols>), 1fr))`, so a tile is never narrower than 6rem;
    - the skeleton uses the same tracks.
  - **Result:** at the default text size the counts are still 3, 4 and 6, with tiles of 99, 170 and 135 px. At 360 px with 200 % text the grid has 1 column of 281 px.
  - Nothing else changed: no overflow hiding, no `!important`, no breakpoint change, no other owner's file.

## Commands

```sh
vite build --outDir <abs temp>                         # client/dist/ untouched
node --env-file=server/.env checks/f9-payment-ui.express-setup.mjs <abs upload dir> unpaid
# Express :3001, test DATABASE_URL from server/.env, overridden: random JWT_SECRET and
# VNP_HASH_SECRET, VNP_TMN_CODE=F9SMOKE, sandbox VNP_URL, ZALOPAY_* empty, SMTP_HOST empty,
# UPLOAD_DIR=<abs upload dir>, APP_NOW=2026-10-23T14:00
node checks/f9-payment-ui.browser.mjs --mode acceptance --phase unpaid --build <abs build> \
  --vnu <abs vnu.jar> --java <java 17+>
# stop Express, then the same with `paid-link` for the setup and the phase
```

- **Database:** `127.0.0.1:55437/gradstudio_test`. Before the first reset no other session used it; port 3001 was free.
- **Order:** every reset ran with Express stopped. Setup, Express and harness ran one after the other.
- **Environment:** Chrome 158.0.8127.108 headless, Node 22.20.0, Windows.
- **Checker:** Nu HTML Checker `vnu.jar` 26.12.9 (e927f78), downloaded from validator/validator's `latest` release into the session's temp folder, sha256 `92b0cb708e011d7e3267f53746291a56149b1b355d6eca209b5252fdae534191`, run with OpenJDK 21. It is not added to the repo and is not a dependency.

## Results (fixed build)

| Run | What answers `/api` | Result | Output |
| --- | --- | --- | --- |
| acceptance `unpaid` | Express, test DB (one held and one injected `500` gallery GET, named) | **80/80** | `checks/f9-payment-ui/acceptance-unpaid/` |
| acceptance `paid-link` | Express, test DB after the helper setup | **38/38** | `checks/f9-payment-ui/acceptance-paid-link/` |
| simulated (rerun, CSS changed) | fixtures in the browser, **not Express** | 102/102 | temp only |
| express (rerun, CSS changed) | Express, test DB | 55/55. The VNPay URL was blocked by the harness; no gateway was contacted | temp only |
| control: acceptance `unpaid` on the build **before** the CSS fix | Express | 79/80. The one failure is `K11 grid 360px text 200%`: all 12 numbers cut or covered | temp only |

### K12 `/nhan-anh/:code`

- **Direct open and reload (GS-1020, before the 70 %, from the seed and the setup):**
  - one gallery GET per load, answered by Express;
  - status `Đã đặt lịch`, card **Chưa tới bước nhận ảnh** with the server's `receiveNotice`;
  - no final link and no Nhận ảnh. After reload, the same card.
- **Loading:** the harness holds the gallery GET. `Đang tải…` is a `role=status`, and the card follows the answer.
- **Error:** the first GET is answered `500` by the harness. An alert with Thử lại appears. Enter on Thử lại sends a second GET to Express and the card shows, without a page reload.
- **Paid, no final link:** An's GS-1022 from the **production seed**, signed in as An. The card shows the edit status and waits for the final link; no Nhận ảnh.
- **Final link (helper setup):**
  - **Ảnh của bạn đã sẵn sàng**, with `https://example.com/anh-cuoi/GS-1020` opening in a new tab, and Nhận ảnh enabled;
  - same after reload;
  - Enter on Nhận ảnh sends **one real `POST /api/bookings/GS-1020/receive`**. **Hoàn thành** appears only after the answer, as a status;
  - after reload, Hoàn thành is read again from the API.
- **Layout:**
  - 360/768/1280 at 16 px and 200 % text, for the unpaid, link and done (360/1280) states;
  - no horizontal overflow, and every visible action ≥ 44 px;
  - screenshots `k12-*.png`.

### Previews (Express, real bytes)

- **Procedure:** K11 grid at 360, 768 and 1280, and 360 at 200 % text. The harness scrolls the page through in 0.7-viewport steps and waits until no frame is `idle` or `loading`. Then, for each `<img>`, it awaits `img.decode()` and asserts `complete && naturalWidth > 0`.
- **Each width:**
  - 12/12 frames `ready`, 12 `<img>` loaded and decoded;
  - each one 800×800, from a `blob:` URL, with non-empty alt;
  - 0 error placeholders;
  - the frames on screen after scrolling back to the first preview are decoded images.
- **Screenshots after readiness:** `k11-previews-{360,768,1280}.png`, `k11-previews-360-text200.png`.
- **One-photo view:** the top preview is decoded. ArrowRight three times gives `Ảnh 002/003/004`, each decoded, and ArrowLeft goes back. See `k11-stack-360.png`, with no overflow.
- **Tiles:** each number stays inside its tile, clear of the tick and of the visible circle of Xem lớn. The button stays ≥ 44 px. Its 44 px hit area at 360 px still touches the number badge, while the visible circle does not; this was judged acceptable and is noted here.
- **Requests:** the unpaid run sent 84 `GET /api/previews/…`, one per frame and scope; reloads and new tabs start a new scope.

### Accessibility and keyboard

- **AX tree.** Read with **CDP `Accessibility.getFullAXTree`** in headless Chrome. Not the DevTools Accessibility pane by hand; that is still pending for a person. Summaries are in `ax/*.json`, for:
  - K12 unpaid 1280 and error 360, GS-1022, link 1280 and done 1280;
  - K11 grid 1280, the stack view, and the open dialog.
- **Landmarks:** one `main`, a `banner` and a `contentinfo`. The navigation is `Điều hướng chính` at 1280. At 360 it is in the drawer behind **Mở menu** (`aria-expanded`), the shared header.
- **Headings:** exactly one h1 (`Nhận ảnh`, `Chọn ảnh cần chỉnh`). The DOM order is `[1, 2, …]` with no skipped level. CDP's flat node list is not in document order, so the order was checked on the DOM.
- **Names:** no unnamed button, link, checkbox, field or dialog. Live regions are as expected: K12's error `alert`, the loading `status`, and Hoàn thành as a `status`.
- **Dialog (modal):**
  - the tree holds only the named dialog `Chọn phương thức thanh toán`, with its provider buttons;
  - Enter opens it and focus moves inside;
  - 8 Tab and 8 Shift+Tab presses stay inside;
  - ESC closes it, focus returns to Thanh toán 70 %, and no POST is sent.
- **Tab walk:** every stop has a nonzero layout box (or uses the hidden photo-checkbox control) and a focus indicator (outline or shadow, on the element or on its label for the photo checkboxes). This automated check does not establish that each focused control is unobscured by the shared header or verify indicator contrast. There are 46 stops on K11 and the full set on K12 (`ax/*-tab.json`).
  - K11: Tất cả, Lưới, Từng ảnh, photo checkboxes, notes and Thanh toán 70 % are all reachable. Space ticks and unticks a photo without a request.
  - K12: the booking backlink, Chọn ảnh cần chỉnh (Enter opens K11), Mở link ảnh, Sao chép link and Nhận ảnh are all reachable.

### W3C

- **Checker:** Nu HTML Checker 26.12.9, local.
- **Input:** the **rendered DOM** captured after the checks: `<!DOCTYPE html>` + `document.documentElement.outerHTML`, with previews decoded where shown. This is not the source `index.html`.
- **Documents:** 8 in the `unpaid` run, 3 in the `paid-link` run.
  - K12: unpaid 360/1280, error 360, GS-1022 1280, link 360/1280, done 1280;
  - K11: grid 360/1280, dialog open 1280, stack 360.
- **Result: 0 errors, 0 warnings** in both runs. See `w3c.json`, which has the checker version, sha256 and the document hashes, and `rendered/*.html.txt`.
- **No secrets:** the harness asserts that no token is in a captured document. The files hold `blob:` preview URLs only.

## Not established, or left to others

- **Gateway:** no real gateway payment (VNPay or ZaloPay). Vy's sandbox completion is outside this evidence. The paid state comes from the test helper.
- **Final link:** made by the helper, not by the staff/Admin final-link endpoint (Yến) end to end.
- **DevTools pane by hand:** the Accessibility pane was not opened by a person; the AX tree was read through CDP.
- **Shared header, an observation for Vy:** at 200 % text the sticky public header is about 210 px tall on a 900 px viewport. It is outside F9 and was not changed.
- **Live POST:** unsaved edits during a live POST remain simulated-only, as in the earlier report.
- **Server suites:** the server and PA4 suites were not rerun, because no server code changed.
