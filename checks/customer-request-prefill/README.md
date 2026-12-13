# Request form from a thread: start from the latest stored request (O1)

Evidence of the O1 change (brief `docs/brief/entries/pa4/2026-12-10T18-45-hang-customer-request-prefill.md`). Results and limits: [the report](../customer-request-prefill-20261210.md).

The scenarios live in the customer harness, [`../customer-po36-ui/customer-po36-ui.browser.mjs`](../customer-po36-ui/customer-po36-ui.browser.mjs), so they share its Chrome driver, sign-in, keyboard, capture and Nu code. Run them as in [its README](../customer-po36-ui/README.md#run): Express stopped, fresh seed with `setup.mjs`, Express, then one scenario with `--out`.

## Folders

- `results-before/prefill-before/`: the build **before** the change. It only reads: the chat link, a reload, the direct URL and the URL with both `packageId` and `conversationId`, each compared with the latest stored request (`api/0-latest-request.json`). It fails by design: that is O1.
- `results/prefill/`, `results/prefill-race/`, `results/prefill-gone/`: the build after the change.
- `regression/change/`, `regression/costume/`, `regression/text-size/`: the earlier customer scenarios on the build after the change.
- `results-after-refresh/` (brief `docs/brief/entries/pa4/2026-12-10T20-04-hang-request-prefill-catalogue-refresh.md`, [follow-up report](../customer-request-prefill-refresh-20261210.md)): `before-fix/prefill-refresh/` on the O1 build, `prefill-refresh/` after the fix, and `regression/` (`prefill`, `prefill-race`, `prefill-gone`, `change`, `costume`, `text-size`) after the fix. The folders above are kept as they were.
- `catalogue-refresh.mjs`: the fixture of `prefill-refresh`, in three steps (`add-test-package`, `drop-ky-yeu`, `drop-test-package`). It adds a copy of `pkg-ky-yeu` as `pkg-thu-nghiem`, then removes `pkg-ky-yeu`, then removes `pkg-thu-nghiem` and the extra `Trang điểm`, while the form stays open. Same guard and same rules as the other fixture.
- `catalogue-gone.mjs`: the fixture of `prefill-gone`. It deletes `pkg-ky-yeu` and the extra `Thuê áo dài` from the catalogue of the test database after Bảo's request. It uses the shared test helper, which refuses a database that is not a test database. The shared seed is not changed; the next scenario starts from `setup.mjs` again.

Each folder has the files the harness README lists (`results.json`, `network.json`, `api/`, `ui/`, `keyboard/`, `html/`, `ax/`, `shots/`, `w3c.json` when a document was saved). `ui/form-*.json` holds what the form showed, what the stored request gives, and their differences.

## Scenarios

- `prefill` (Hoa, `conv-offer-accepted`: latest request without a package, accepted proposal with Premium):
  - The four ways into the form, as in `prefill-before`.
  - Three costume-only requests. Each is opened from the chat with Tab and Enter, and only the costume boxes and the message are changed: add `Thuê áo cử nhân` (360 px), add `Thuê áo dài` (768 px), remove both (1280 px).
  - A change of the day only (1280 px).
  - Reload, Back, Forward and the direct URL.
  - The prefilled form at 360/768/1280 px with Chrome text at 16 and 32 px: layout, AX, Tab to **Gửi yêu cầu**, and the empty-message error at 360 px.
  - The thread at 403 (Linh's thread) and at 404, each with **Thử lại**.
  - A network failure (one GET failed by CDP), then **Thử lại**.
  - The browser time zone set to Los Angeles, Kiritimati (UTC+14) and UTC.
- `prefill-race` (Linh, two threads with different requests). The answers of real GET requests are held at the response stage over CDP (`Fetch`) and then released unchanged:
  - Back and Forward between the two threads on the same mounted form.
  - A late 404 after moving to `/yeu-cau` with the app's own link.
  - Back to the chat before the form's answer came.
  - **Đăng xuất** before the answer came.

  One history entry (the second thread's form) is added with `history.pushState`, because no link goes from one thread's form to another's. The moves between entries are browser Back/Forward. The names of the checks whose answer was held say "(held answer)".
- `prefill-gone` (Bảo, `conv-first-reply`: no request):
  - The form from the chat, and with a package in the query; `/yeu-cau?packageId=pkg-ky-yeu`; `/yeu-cau`.
  - Bảo sends `Gói Kỷ yếu lớp` for 12 people, 28/10 06:30, `Trang điểm` and `Thuê áo dài`. The form is read with the browser time zone set to UTC and to Los Angeles.
  - The fixture removes the package and the extra. The form names both, selects no package and refuses to send.
  - Bảo chooses **Chưa chọn gói**, and the body sent is checked.

- `prefill-refresh` (Bảo, `conv-first-reply`, brief of 20:04):
  - Bảo sends `Gói Kỷ yếu lớp` for 12 people, 28/10 06:30, with all three extras. The form opens from that request with the whole catalogue.
  - With keys, he moves the day to 29/10, takes `Thuê áo cử nhân` out and writes a message.
  - Round A: the fixture removes `pkg-ky-yeu`; **Gửi yêu cầu** gets the server's 400; **Tải lại danh sách gói** reloads the catalogue on the same document (marker checked, no new read of the thread). The extras are unchanged. He then chooses the test package.
  - Round B: the fixture removes that package and `Trang điểm`, then the same 400 and reload. `Trang điểm` is still chosen and now gone.
  - The checks after each reload: the draft, no extra brought back, the notices, sending refused until he takes `Trang điểm` out himself, then the exact body.

## Run

```sh
# after setup.mjs and Express as in ../customer-po36-ui/README.md
node checks/customer-po36-ui/customer-po36-ui.browser.mjs --scenario prefill \
  --build <abs temp build> --out checks/customer-request-prefill/results/prefill \
  --vnu <abs vnu.jar> --java <java 17 or later>
# prefill-gone also needs the env file of the fixture (DATABASE_URL of the test database):
#   --scenario prefill-gone --fixture-env server/.env  (prefill-refresh too)
npx prettier --write "checks/customer-request-prefill/**/*.json"
```
