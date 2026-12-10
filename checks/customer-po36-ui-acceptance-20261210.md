# Customer PO 36 through the real F3/F6 screens — 10 December 2026

Brief: `docs/brief/entries/pa4/2026-12-10T11-49-hang-customer-po36-ui-acceptance.md`, committed in `e4dae7d`. Harness and raw output: [checks/customer-po36-ui/](customer-po36-ui/README.md). Owner of this report: Hằng. Everything below was run by the assistant (Claude Code) in headless Chrome; no person and no screen reader checked it.

## Result

| Scenario | Checks | Failed |
| --- | --- | --- |
| `change` (date change, new proposal, Đồng ý, booking) | 85 | 10 |
| `costume` (add, then remove `Thuê áo cử nhân`) | 31 | 0 |

The 10 failures are four findings in the customer chat (F1–F4 below), all in Hằng's code. The server side behaved as the contract says in every step, and A1 worked with the state the customer UI produced. No step was blocked: every planned UI step ran, and no API call replaced a customer action.

## Environment

- Branch `hang/pa4-staff-gallery-api`, HEAD `e4dae7d` (tracked tree and index clean, no `MERGE_HEAD`). Client tree `238ec04`; temp build outside the repo, `index.html` SHA-256 `7f3be183…a26ff` (the same build hash as the Admin run of this morning). `client/dist/` not touched.
- DB `127.0.0.1:55437/gradstudio_test` (container `gradstudio-hang-pg17-test`), reset and seeded by `checks/customer-po36-ui/setup.mjs` before each run, with Express stopped and 0 other sessions (the script refuses otherwise).
- Express on :3001 with a random JWT secret, gateway and SMTP variables empty, `APP_NOW=2026-10-23T14:00`. `vite preview` of the temp build on :5299, `/api` through its proxy.
- Chrome 158.0.8127.108 headless, three temporary profiles: `customer`, `customer-text-200` (Chrome font-size setting 32 px; root font measured 32px), `admin`. Locale `en-US`.
- Nu 26.12.9 (local `vnu.jar` SHA-256 `92b0cb70…34191`, the jar of the earlier runs), OpenJDK 21.0.8.
- Harness files as run for `results/`: `customer-po36-ui.browser.mjs` SHA-256 `47783fcb…0fcb0`, `setup.mjs` `3c1f895a…fd03`. Final runs started 13:29:15 (`costume`) and 13:29:38 (`change`), Asia/Saigon.

## How each step was done

**UI actions (CDP input events on the real pages):** sign-in on `/dang-nhap` (reached through the route guard, keys + Enter) for all three profiles; the chat's own **Gửi yêu cầu đặt lịch** link; the whole `/yeu-cau` form with keys only (Tab, arrow keys on the package radios, digits in the native date/time fields, Space on the extras, text through `Input.insertText`, Enter on **Gửi yêu cầu**); the app's own navigation to `/chat`; browser reload, Back, Forward and typed URLs; **Tải tin mới** with Tab + Enter; **Đồng ý** with Tab + Enter; a mouse click on **Đồng ý** in a stale tab; on A1, the package combobox with keys and **Kiểm tra lịch**, **Gửi đề xuất vào chat**, the three assignment comboboxes with keys and **Tạo booking**; **Chi tiết** and Esc.

**API, by the harness, read only:** `GET /api/conversations/conv-offer-accepted` with Hoa's token (taken from `localStorage` after her UI sign-in): 4 reads in `change`, 2 in `costume`, to check the fresh seed and to compare the stored messages before and after. Tagged `api-inspect` in `results.json`. No POST, mock, block or interception by the harness.

**Network evidence:** the customer profiles' own requests are in `results/<scenario>/network.json` (no header, no sign-in body, no token; checked). In `change`: one `POST /api/conversations/messages` (201), two `POST …/proposal-answers` (201 from the answer, 409 from the stale tab), one `POST /api/auth/login` per customer profile, otherwise GETs.

## Scenario `change`

Fixture: Hoa's latest request has no package, `Tốt nghiệp cá nhân`, 26/10/2026 09:00, `Trang điểm`; `prop-offer-accepted` accepted (26/10 13:00–14:00 and 14:00–16:00); no booking.

1. **Start.** The chat shows the proposal as *Bạn đã đồng ý*, the agreed note, `Đã chốt lịch`, no answer button (1280 and 360).
2. **Form.** The chat link opens `/yeu-cau?packageId=pkg-tot-nghiep-premium&conversationId=conv-offer-accepted`, so **Gói Tốt nghiệp Premium is preselected** although Hoa's request had no package, and the date is empty (the form does not start from her latest request; see *Observations*). With keys Hoa chose *Chưa chọn gói*, typed the shoot type, 27/10/2026 09:00, checked *Trang điểm* and wrote the text. 13 Tab stops, all on screen and not covered.
3. **Send.** Enter pressed twice with no pause: the button read *Đang gửi yêu cầu…* and **one** `POST /api/conversations/messages` was sent. Request body (`api/1-request-ui-post.json`): `kind bookingRequest`, `conversationId conv-offer-accepted`, `packageId null`, `shootType Tốt nghiệp cá nhân`, `preferredStart 2026-10-27T09:00:00+07:00`, `extras [Trang điểm]`. Answer 201: `conversationId conv-offer-accepted` (the receiving thread is the one sent), `Đang tư vấn`, `prop-offer-accepted` `invalidated` with `invalidationReason` `Khách đã gửi yêu cầu đổi giờ`, snapshot unchanged. The app moved to `/chat?conversationId=conv-offer-accepted` (a pushed history entry) with the notice *Đã gửi yêu cầu đặt lịch. Studio sẽ trả lời trong cuộc trò chuyện này.* focused.
4. **Chat after the change** (1280 after the move; 360 and 768 by typed URL; 360/768/1280 at 32 px text): no blank screen, no page exception. Passed: the old proposal has no **Đồng ý**/**Từ chối**, no card says *Bạn đã đồng ý*, the agreed note is gone, the status chip is `Đang tư vấn`, and the history is intact (the 26/10 09:00 request, the 26/10 proposal, *Dạ em chốt lịch 14:00 ạ.*, then the 27/10 request). The harness's GET confirmed the first three messages byte-equal to before. **Failed: F1, F2, F3** below.
5. **Reload, Back, Forward, typed URLs.** Reload kept the thread and state; Back showed `/yeu-cau?…` again with an empty form; Forward returned to the thread; no request was sent again in any of them.
6. **New proposal.** Thảo (own profile) saw on A1 *Đề xuất đã vô hiệu*, **Tạo booking** disabled with *Khách đã gửi yêu cầu đổi giờ*, the form at 27/10 09:00; she chose the package, checked (free) and sent. Hoa's open chat still showed one proposal and no button (the app is not realtime). **Tải tin mới** (Tab + Enter) sent one GET; then the new card read *Chờ bạn trả lời* with **Đồng ý** and **Từ chối**, the old one *Đã có đề xuất mới* without buttons. New ID `prop-1`, pending, no `invalidationReason` (API read).
7. **Đồng ý** at 360 px: Tab reached it in 7 stops, none covered. Enter twice: both buttons disabled (*Đang gửi…*), **one** `POST …/proposal-answers` with `{ proposalId: "prop-1", decision: "accepted" }`, 201, `prop-1` accepted, `Đã chốt lịch`. The new card reads *Bạn đã đồng ý*, the old one is unchanged, the agreed note is back, no answer button anywhere. **Failed: F4** (focus).
8. **Stale tab.** A second tab, opened after Thảo's proposal and not refreshed, clicked **Đồng ý** after the answer: 409, *Bạn đã trả lời đề xuất này.* on the card as an alert, the thread read again (*Bạn đã đồng ý*, no button). Focus after it: not on an element (`document.activeElement` was `body` or `html`); recorded as an observation, not a check.
9. **Booking.** A1 after a reload: *Khách đã đồng ý*, **Tạo booking** enabled; Thảo created **GS-1025**. Hoa's chat after a reload: header *Booking: GS-1025* linking `/lich-chup/GS-1025`, the list row *Booking GS-1025 đã được tạo*, no button, no agreed note; **Chi tiết** names *Booking GS-1025* with *Xem chi tiết booking*, Esc closes it and focus returns to **Chi tiết**. API: `bookingCode GS-1025`, current proposal `prop-1`, the first four messages unchanged.

## Scenario `costume`

From a fresh seed, keys only. 360 px: *Chưa chọn gói*, `Tốt nghiệp cá nhân`, 26/10/2026 09:00, `Trang điểm` + `Thuê áo cử nhân`. Then 1280 px: the same with `Trang điểm` only. Each: one POST for two Enter presses, 201 to `conv-offer-accepted`, `Đã chốt lịch`, `prop-offer-accepted` still `accepted` with a `currentProposal` byte-equal to before; the chat keeps *Bạn đã đồng ý*, the agreed note, no answer button, and shows the new request card with its extras. API after both: 5 messages, the first 3 unchanged, no booking. 32 px text at 360: no horizontal scroll.

**Not exercised:** `Thuê áo dài` (the second costume of the server list); a booking after a costume-only change (the legacy-extras question is with Yến). The form *can* produce an exact costume-only payload, but only because the harness re-entered every field; see O1.

## Findings (all owner Hằng, customer chat)

- **F1. The reason is never shown.** `invalidationReason` (*Khách đã gửi yêu cầu đổi giờ*) appears nowhere in the customer chat, at any width. No file under `client/src/components/customer/` or `pages/customer/` reads `invalidationReason` or `invalidated`. Reproduce: run `change`, open `shots/invalidated-1280.png`. The contract gives the field so both sides can say why the agreement ended.
- **F2. The ended proposal says *Đã có đề xuất mới* when there is none.** `MessageItem.jsx:82` maps every status outside `pending/accepted/declined` to `REPLACED` (`:20`). With `invalidated` and no new proposal the card claims a new proposal exists. Reproduce: as F1, the pill of the proposal card.
- **F3. The list row says *Chưa có đề xuất lịch*.** `ThreadList.jsx:44` is the default branch of `stateLine`, reached by `invalidated`. The thread has a proposal; it ended.
- **F4. Focus is lost after Đồng ý.** `ThreadWorkspace.jsx:458–475`: the accepted answer removes the two buttons and nothing receives focus (`document.activeElement` was `body`/`html` at 360 px). A keyboard user then starts again from the top of the page. Same after the stale tab's 409, although the alert `<p>` has `tabIndex={-1}`.

F1–F3 together mean the customer sees `Đang tư vấn` with a card that suggests a replacement exists and a list row that suggests nothing was ever proposed; she is not told that her own request ended the agreement. What does work is the part the contract makes critical: the ended proposal cannot be answered, nothing says it is still agreed, and history is not rewritten.

**Proposed follow-up (separate, after review; nothing changed here):** a customer-chat change that adds an `invalidated` entry to `STATE` in `MessageItem.jsx` (label in words, e.g. *Đề xuất không còn hiệu lực*, with the reason shown on the card), an `invalidated` line in `ThreadList.jsx` `stateLine`, and a focus target after an answer (the card's heading or the new status, and the alert after a refusal). Then rerun this harness: F1–F4 become the regression checks, unchanged. These are Hằng's own files, so no message to Yến or Vy is needed.

## Observations (not failed checks)

- **O1. The form does not start from the latest request.** From the chat it preselects the proposal's package (Premium) and leaves day, time and extras empty. To change only the day, or only a costume, the customer must re-enter everything exactly as before; a slip (keeping the preselected package) silently ends an agreement. The contract compares with the latest stored request, so this is a UX risk for PO 36 rather than a bug. For the owner to decide.
- **O2.** At 32 px text and 360 px the chat header truncates the thread title and *Studio GradStudio* with an ellipsis (`shots/invalidated-text-200-360.png`) and the sticky header takes about a third of the screen. This markup is not new in PO 36 and the full text matrix was not repeated; noted for the existing 200 % review.
- **O3.** At 1280 px, just after the move to the chat, the focused notice is drawn over the top of the message log (`shots/invalidated-1280.png`). Not measured as a failure.
- **O4.** Back from the chat returns to the request form, empty. Nothing is resent; a user may wonder whether the request went.

## Accessibility and HTML

- Each captured view (16 in `change`, 4 in `costume`, both text sizes): one `main`, one `h1` *Tin nhắn với studio*, no skipped heading level, every button, link and field named in Chrome's AX tree; no horizontal scroll; no card, pane header or notice wider than its box.
- Nu on the customer documents saved from the default profile: `change` 11 documents, `costume` 3; **0 errors, 0 warnings** each. Documents and hashes are listed in each `w3c.json` and `results.json`. Several documents have the same hash (the same DOM at another width). No Admin HTML was used.
- Keyboard: the form (13 stops, at 1280 and 360), **Tải tin mới** (1280) and **Đồng ý** (360): every stop on screen and not covered by the sticky header or composer. Not run with keys at 32 px text.

## Not done

Screen reader, the DevTools Accessibility pane, contrast, a person judging focus visibility, touch, other browsers, page zoom. Error and Retry of a failed load (it would need a mocked or stopped API; only the real 409 path was run). `Thuê áo dài`. Admin and F9 acceptance and the full server/PA3/PA4 suites were not rerun (outside this brief). Express output was kept in a temp log, not here.

## Harness errors found while running (fixed, rerun from a fresh seed)

1. The first `change` run read card titles with `innerText`, which the CSS upper-cases, so no proposal card was found and the run stopped at *Tải tin mới*. Changed to `textContent`; also made `observe` print `undefined`.
2. The first `costume` run stopped at the first Tab walk: a condition returned an element instead of a boolean. `tabTo` now wraps it in `Boolean()`.

After the fixes, `costume` ran 31/31 and `change` 75/85 (the same 10 failures as the second trial). Prettier then reformatted the harness, so both were run once more with the formatted file, from a fresh seed each: the same 31/31 and 75/85. The results in `results/` are from these last two runs.

## Changed after the runs

`npx prettier --write` on the result JSON only (the harness was not changed after the last runs). `npm run check` and the whitespace check are in the AI-LOG entry of this run.
