# Admin PO 36: rendered HTML, accessibility tree and keyboard (10 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-10T11-08-hang-admin-po36-html-accessibility-acceptance.md`, committed in `030bf75`. Assistant: Claude Code, Claude Opus 5.5, for Hằng. Every result below comes from automated checks the assistant ran. No person tested the screen by hand, used a screen reader or opened the DevTools Accessibility pane.

## Tree

- Branch `hang/pa4-staff-gallery-api`, HEAD `030bf7525bb03c84558eb3048516e04ed515f587`. The index was empty and there was no `MERGE_HEAD`.
- Untracked before this turn: `client/dist/` and the five expiry-audit files. Their SHA-256 values were recorded at the start and compared at the end (see the AI-LOG entry). None of them was staged, edited or run in this turn.
- The client was built from the tracked tree: `client` tree `238ec04`, build `index.html` SHA-256 `7f3be183…a26ff`. The build went to a temp folder outside the repo, and `client/dist/` was not touched.
- No production, client, contract, mock, seed or helper source changed in this turn.

## New files (untracked)

| File | SHA-256 |
| --- | --- |
| `checks/pr86-accessibility/admin-po36-a11y.browser.mjs` | `dca0719017209748f3491056e1a0f19f4fed7c298b2b332bf5bb207d0328567b` |
| `checks/pr86-accessibility/setup.mjs` | `a5a08dd3f9f0b3c7e387d68cb0fdca245c156c1c3ffbcd895b8baa63e60ce494` |
| `checks/pr86-accessibility/results/results.json` | `f9a93a9255cf7f34eb9aa5e1c0e50fa6c0c28ff5dfd9a683074e52aeb5a4f243` |
| `checks/pr86-accessibility/results/w3c.json` | `33f5d71e0b685fde1b1f597cbfea9a3a6aba7e76d753e351fa15880e01eaa40b` |

The other new files are this report, `checks/pr86-accessibility/README.md`, the AI-LOG entry and the rest of `results/`:

- 25 `html/*.html.txt` documents;
- 70 more JSON files: 61 in `ax/` and 9 in `keyboard/`;
- 65 PNG screenshots;
- 4.9 MB in all.

The earlier evidence in `checks/pr86-integration/` was not changed.

**Whitespace.** All 102 new text files have LF endings, no CR and a final newline. The only blanks a whitespace check reports are on line 12 of each of the 25 `html/*.html.txt` files: whitespace text inside the rendered `<head>`. Those documents are the DOM byte for byte, as Nu read them, so they are kept as they are, like the F9 rendered files already committed (for example `checks/f9-payment-ui/acceptance-final-link/rendered/k12-done-1280.html.txt:12`). A staged `--check` will name them; the other new files pass.

## Environment and commands

- Database `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`.
- Before each reset:
  - Express was stopped;
  - `pg_stat_activity` showed 0 other sessions;
  - ports 3001, 5199, 9333 and 9334 were free.
- Everything ran one step at a time; the commands are in the [harness README](pr86-accessibility/README.md).
- Express on 3001 with:
  - a random `JWT_SECRET`;
  - VNPay, ZaloPay and SMTP set to empty;
  - `APP_NOW=2026-10-23T14:00`;
  - a temp `UPLOAD_DIR`.
- No gateway or SMTP was contacted, and no secret was printed.
- Software:
  - Chrome 158.0.8127.108, headless (`--headless=new`), two temporary profiles;
  - Node v22.20.0, Windows.
- **Nu HTML Checker 26.12.9 (`e927f78`), local:**
  - `vnu.jar` SHA-256 `92b0cb708e011d7e3267f53746291a56149b1b355d6eca209b5252fdae534191`, the same jar as the F9 run, already in an earlier session's temp folder;
  - run with OpenJDK 21.0.8 from the existing Android Studio install (`C:\Program Files\Android\openjdk`);
  - nothing was downloaded or installed.
  - The first trial with Temurin 11 failed with `UnsupportedClassVersionError`, which is why Java 21 was used.
- The final run is the third run from a fresh seed. The first two went to temp folders, which were deleted, while the harness was being corrected (see *Harness corrections*). Its JSON was then formatted with Prettier; the HTML files are byte for byte.

## States and how each was reached

| State | How | Actor |
| --- | --- | --- |
| invalidated | `POST /api/conversations/messages`, a `bookingRequest` moved to 27/10 09:00. Answer 201, `invalidationReason` `Khách đã gửi yêu cầu đổi giờ` | Hoa, **customer API, not her UI** |
| pending | On A1 at 1280 px, keys only: choose *Gói Tốt nghiệp Premium*, **Kiểm tra lịch** (`Người và phòng đều trống ở giờ đã chọn.`), **Gửi đề xuất vào chat**. The API then returns `prop-1` `pending` | Thảo, **Admin UI, keyboard** |
| accepted | `POST /api/conversations/conv-offer-accepted/proposal-answers` `accepted`, answer 201 | Hoa, **customer API** |
| booked | On A1 at 1280 px, keys only: Mai, Tuấn and Tuấn in the three comboboxes, then **Tạo booking**. A1 shows `Mã booking GS-1025`, and the API returns the same code | Thảo, **Admin UI, keyboard** |

No API answer was simulated. No disabled control was clicked or forced.

## Results: 333 of 335 checks passed

| Group | Passed |
| --- | --- |
| Setup and the four states (API and UI) | 8/8 |
| Text-size preference took effect (16 px default, 32 px profile) | 1/1 |
| Layout: no horizontal scroll; the Tạo booking reason on screen and not cut. 4 states × 360/768/1280 × 2 profiles | 36/36 |
| AX tree, all state views and both profiles | 263/263 |
| Keyboard | **22/24** |
| Nu, 25 rendered documents | 1/1: **0 errors, 0 warnings**, exit 0 |
| No page exception; no request to another host | 2/2 |

### Nu

- The 25 documents were saved after render and after interaction, from the default profile; one listbox document came from the text-200 profile.
- They cover the four states at 1280 and 768 px, plus the 360 px views **Chat**, **Lịch** and **Booking**.
- They also cover these interaction states at 360 px:
  - the header Menu open;
  - the inbox open;
  - the package listbox open, at 360 px with both profiles and at 1280 px.
- HTML that differs only in font size was not validated twice.
- Messages and document hashes are in `w3c.json`.

### Accessibility tree (CDP `Accessibility.getFullAXTree`)

Checked in every state view:

- banner, one main and contentinfo;
- the header navigation `Điều hướng chính` at the desktop layout, or the `Menu` disclosure below 80rem;
- with the Menu open, its navigation landmark `Menu` is in the tree;
- one h1, `Hội thoại & xếp lịch`, and no skipped heading level;
- no unnamed button, link, option or field;
- the chat log is a focusable `log` named `Nội dung hội thoại`.

The history says each state in words:

| State | Words in the history |
| --- | --- |
| invalidated | `Đề xuất đã vô hiệu` and the reason |
| pending | `Đề xuất đã vô hiệu` and `Đang chờ khách trả lời` |
| accepted | `Khách đã đồng ý` |
| booked | `Khách đã đồng ý`; `Mã booking GS-1025` is a `status` and Tạo booking is gone |

**Tạo booking:**
- invalidated: disabled, with description `Khách đã gửi yêu cầu đổi giờ`;
- pending: disabled, with description `Khách chưa đồng ý giờ đề xuất.`;
- accepted: enabled.

**Field names:**
- The custom comboboxes are named from their labels: `Gói chụp`, `Người trang điểm và thời lượng`, `Người chụp và phòng`, `Mốc tính giờ`, `Trang điểm`, `Chụp ảnh`, `Chỉnh ảnh`.
- Their open listboxes have named options.
- The native date and time inputs are named groups, `Ngày chụp` and `Giờ bắt đầu`.

### Keyboard (CDP key events in headless Chrome)

- **360 px, both profiles:**
  - Enter opens the header Menu, and Escape closes it with focus back on its summary;
  - **Chọn hội thoại** opens and closes the list with Enter, and `aria-expanded` follows;
  - Tab reaches the **Lịch** tab; Enter on it sets `aria-pressed`;
  - Tab then reaches the package combobox.
- **Package combobox** (360 px with both profiles, and 1280 px):
  - Enter and Space each open the listbox;
  - ArrowDown moves `aria-activedescendant`;
  - Escape closes it, keeping the value and the focus;
  - at 1280 px, choosing *Gói Tốt nghiệp Premium* with ArrowDown and Enter closes the list and keeps focus on the combobox;
  - Tab with the list open closes it and moves on.
- **1280 px:**
  - Tab from the top reaches the package combobox after 26 stops;
  - Shift+Tab returns to the stop before it (**Gửi**), and Tab comes back;
  - Kiểm tra lịch, Gửi đề xuất vào chat, the three assignment comboboxes and Tạo booking are each reached and operated with keys.
- **Every Tab stop recorded** (the `keyboard/*.json` files) was checked to be:
  - inside the viewport;
  - not under another element at its visible centre (`elementFromPoint`);
  - not under a fixed or sticky header.

  All passed. The geometry of each stop is saved with it.
- **The chat log** is reached by Tab: 23 stops at 1280 px with the default profile, 10 stops at 360 px with the text-200 profile.
  - PageDown scrolls it to the end in steps no larger than its height: one step of 601 px at 1280 px; five steps of 630, 630, 630, 630 and 551 px at 360 px with 200 % text, where the log is 720 px high.
  - So a proposal card taller than the log (863 px) is read by scrolling inside the log.

### Text size

- **Mechanism.** The `text-200` profile sets Chrome's own font-size preference (`webkit.webprefs.default_font_size` = 32) in its `Preferences` file before launch. That is the value of *Settings > Appearance > Customize fonts > Font size*. The root computed font size measured 32 px there and 16 px in the default profile.
- **What it is not.** It is not a root `font-size` written by the page or the harness, not page zoom, and not CDP `Page.setFontSizes`.
- **What it is not either.** No person moved the slider in a visible browser.
- **Effect.** At this size the `48rem` breakpoint is 1536 px, so A1 uses its tabbed narrow layout at 768 and 1280 px too. All layout and AX checks passed there.

## Findings

Both findings are in Yến's A1 code and were not fixed in this turn. They are reproducible with the harness, at 1280 px and the default profile.

1. **Focus lost after Gửi đề xuất vào chat.** The button is pressed with Enter, and the proposal is sent and shown as pending. The harness's `FOCUS` expression then returns `null`: there is no focused content control (it maps both `body` and the document element to `null`). This loses the keyboard user's position in the form; the retained result does not distinguish `body` from `html` or record the next Tab destination.
   - Source: in `client/src/pages/admin/Planner.jsx`, `send` (lines 403–414) calls `apply(conversation)` and `onSent?.()`.
   - The `ProposalForm` key includes `thread.currentProposal.proposalId` (`Planner.jsx:656`); applying the new proposal changes the key and remounts the form, removing the focused button.
   - `onSent` only sets a notice below 48rem (`ConversationsPage.jsx` `sent()`), and it does not move focus.
   - Evidence: `results.json`, check `keyboard invalidated-default-1280: after Gửi đề xuất vào chat …`; `keyboard/send-focused-1280.png` shows the focus before the press.
2. **Focus lost after Tạo booking.** The booking is created with Enter, and the form is replaced by `Mã booking GS-1025` with `role="status"`. The status is present in the DOM/AX evidence; an actual screen-reader announcement was not tested. The harness's `FOCUS` expression returns `null` afterward, showing no focused content control without distinguishing `body` from `html`.
   - Source: `client/src/pages/admin/BookingPanel.jsx`. `submit` (line 101, `apply({ ...thread, bookingCode })`) leads to the `thread.bookingCode ? … : <form>` branch (lines 171–193), which unmounts the focused button.
   - Evidence: check `keyboard booking-1280: after Tạo booking …`; `keyboard/create-focused-1280.png`.

Neither finding blocks the flow, and both outcomes are visible. Screen-reader announcements remain unverified. A keyboard user loses their place; the findings were exercised at desktop width, while the impact at narrow widths with separate tabs still needs checking after an owner fix. A possible fix is for Yến to decide. For example, focus could move to the chat log or the `Đã gửi đề xuất` notice after a send, and to the booking status or **Xem booking** after creation.

Observed, not a defect:

- **Disabled Tạo booking.** The button is disabled and therefore not in the Tab order. Its reason is in the text before it and in its AX description. A Tab-only user meets the reason by reading, not by focusing the button.
- **Date and time format.** Headless Chrome ran in `en-US`, so the native inputs showed `10/27/2026` and `09:00 AM`. That is browser-locale behaviour, not app markup.

The known nits stay as they were: `role="status"` in `Planner.jsx` and the max-width container query. They did not change any result here.

## Harness corrections (script, not product)

Two trial runs, each from a fresh seed, went to temp folders before the final run:

- `save` wrote PNG buffers as JSON;
- Chrome exposes native date and time inputs as named groups of spinbuttons, so the first name check looked at the wrong role;
- the inbox toggle was matched by its text, which includes the `▤` icon; it is now matched by its class;
- Shift+Tab was compared on geometry, which changes as focus scrolls; it is now compared on tag, id and name;
- PageDown was measured while keyboard scrolling still animated; the harness now waits for the position to settle;
- at 768 px the header check passed or failed for the wrong reason. At 360 px it had counted A1's own `Phần hội thoại` tabs as the navigation. It now looks for `Điều hướng chính` or the header's `Menu` disclosure, and checks the `Menu` landmark when it is open;
- Nu with Java 11 failed with `UnsupportedClassVersionError`;
- the HTML is now saved as `.html.txt`, as in F9, and checked to contain no token.

The two focus results were the same in all three runs.

## Gaps still pending (manual or not automatable here)

- **Screen reader.** No NVDA, JAWS, VoiceOver or Narrator test. The AX tree shows names, roles, states and descriptions as Chrome computes them. It does not show what is announced, or when live regions speak.
- **DevTools Accessibility pane.** No person opened it. Only the CDP tree was read.
- **Contrast.** Not measured in this turn.
- **Focus visibility.** Computed outline values are recorded (for example `solid 3px` on the comboboxes). Screenshots show the ring on the stops that have one. A person has not judged it on every stop.
- **Text size.** A visible browser with the font-size slider moved by a person, and the browser's page zoom, were not tested. Only the profile preference above was.
- **Platforms.** No touch device, Firefox or Safari.
- **Owner decisions.** The two focus findings need Yến.

## Earlier evidence, not rerun here

- `checks/pr86-admin-po36-integration-20261210.md` and `checks/pr86-integration/`: 18/18 with a root font size of 200 %, which is a different mechanism from this run's.
- Codex's handover review of #86.
- GitHub CI on the published #84 (`48463760866` and `48463755790`): server 641/641 and backend FAILURE on `gallery.md:442`. That run does not include the five local expiry files, whose working-tree tests have two intended red regressions.
