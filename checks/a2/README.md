# A2 booking list: checks of 1 December 2026

Run by the assistant (Claude Code) on `yen/a2-danh-sach-booking` at merge commit `6db9bf4`, which contains the 200 % text fix `55ac1b0` and `origin/main` `2c5a5cb` (with PR #22). Earlier runs: at `cf244be`, which found the fault below, and at `55ac1b0`. No person has repeated the checks yet.

## Setup

- `npm run build` (output kept outside the repository), `npx vite preview` on port 4180, the mock on port 3001, restarted before the runs.
- Headless Google Chrome with real scroll bars. Browser font size 16 px and 32 px (200 %), set through the browser's default font size, at 360, 768 and 1280 px.
- Signed in as Thảo. Linh's account made the deposit attempts. Demo accounts: `FRONTEND.md` §3.
- Every request outside `localhost` was blocked during the browser run; none was attempted.

## Results

`results.json` holds 199 checks and 5 recorded data states, rerun after the merge. All 199 pass. They did not catch the text fault below; that one has its own measurement.

| Group | Count | What was checked |
| --- | --- | --- |
| data | 33 | Every row against `GET /api/admin/bookings`: order, customer, day, time, milestones, status, resources (from 80rem), both amounts, every deposit and remaining attempt in order, the accessible name. States: fresh mock, GS-1024 with no transaction, deposit failed, retry pending, retry paid |
| navigation | 10 | Click and Enter open the row's own code, reload keeps it. **A3 is not merged: the route shows a placeholder for any code** |
| routes, roles | 15 | Direct open and reload; signed out, then sign-in returns to the route; own sign-out goes to `/dang-nhap` without `next` and the next sign-in opens the role home (shared behaviour); Linh, Mai, Tuấn and the superadmin get the no-access screen, with no Admin request; unknown path |
| modes, requests | 28 | `normal`, `slow`, `error`, `empty` through `?mode=` at all six sizes, and `MOCK_MODE` at start-up; one list request per load; **Thử lại** double-clicked sends one request and does not reload the page |
| filters, keyboard, targets | 37 | Below 48rem the button, `aria-expanded` and the visible block agree (Enter, Space, click, resize); Tab order; focus ring; controls in `main` at least 44 px high |
| a11y-tree | 10 | Chrome's accessibility tree: `banner`, `main`, `contentinfo`, one level-1 heading, level-2 day headings, named controls and row links, filters present only when shown |
| overflow, offline, console | 66 | No horizontal page overflow at any size; no outside request; no console error apart from the intended 500 answers |

Also: `npm run check` and `npm test` (128/128) passed; contract check on a fresh mock 127/127.

## Text at 200 %: found, then fixed in `55ac1b0`

Before (`text-200-before-fix.json`, `screenshots/a2/fail-360-200-*.png`): at 360 px with 200 % browser text the time, booking codes and status badges broke inside a word, the summary tile labels ran outside their tiles, and the search placeholder and date fields were cut. The same layout existed before this branch merged `main` (`screenshots/a2/before-360-200.png`).

Fix: when the list itself is at most 16rem wide it uses one column with smaller insets; the search icon is hidden there; time ranges no longer break at the dash; the search placeholder is shorter (*Mã, tên khách*, all sizes) so that it fits.

After (`text-sizes-after-fix.json`, `screenshots/a2/fixed-360-200-*.png`): browser text 16, 20, 24, 28 and 32 px at 320, 360, 768 and 1280 px, filters open, plus the no-match state. In all cases at 360, 768 and 1280 px no word or time range is split, no text leaves its box, the page does not scroll sideways and the placeholder fits. The script cannot see inside the native date fields; at 360 px / 200 % they were checked in screenshots, empty and filled, and are whole. The two dropdown menus stay inside the window there. At 100 % the 360, 768 and 1280 px screens differ from the screenshots taken before the fix only inside the search box (pixel comparison).

**Still failing, outside the three required widths:** at 320 px with 200 % text the day in each group heading runs past its box and the search placeholder is cut.

## After the merge of PR #22

The merge adds the Superadmin screens and links; no A2 file changed in it. `roles-after-pr22.json`: 32 cases at 360/768/1280 (and 360 at 200 %): Thảo's header keeps *Trang quản trị*, *Hội thoại*, *Booking*; the superadmin's has *Tài khoản Admin* and *Cài đặt* and no Booking link; each gets the no-access screen on the other's route, with no request for the other's data; no horizontal overflow. The text measurement was repeated with the same result, and the A2 screens at 360, 768 and 1280 px are pixel for pixel those in `screenshots/a2/`.

## W3C

`w3c.json`: Nu Html Checker 26.11.26, run locally on the eight rendered documents kept here as `rendered-*.html.txt` (list at 360 px with the filters closed and open, list at 1280 px, loading, error, empty, no match, A3 placeholder). No message. The 1280 px list and the closed 360 px list are the same markup (only CSS differs), so there are seven distinct documents. The public service `validator.w3.org/nu` answered 403 with a bot-check page to both requests sent to it; it was not bypassed.

## Observed, shared code, not changed

Below 80rem the header keeps its navigation inside the closed menu, so the accessibility tree has no `navigation` landmark until the menu is opened.

## Corrections made to the check script

The first run reported 17 failures that came from the script: a heading read before the screen had changed, the browser's own focus ring on the calendar button of a date field (seen in a screenshot, not in the input's computed style), and the navigation landmark described above. The script was corrected and the whole run repeated.

## Not checked

A screen reader, the Chrome DevTools Accessibility pane by a person, a real phone, other browsers, the web form of the W3C checker, and anything on the A3 screen.

# A2 booking list: review and fixes of 2 December 2026

Run by the assistant on the built preview with its own mock (ports 3101 and 4201; step 2 on 3102 and 4202), signed in as Thảo through the sign-in screen, at 360, 768 and 1280 px. Data: `review-2026-12-02.json`. No person has repeated it.

## Eleven steps at `4162cd5`

Steps 1 to 3 and 5 to 10 passed: seed rows, a real 15 minute payment expiry (GS-1021 `Chờ thanh toán` at 00:45, `Thất bại` at 00:51, settled 00:50:56), search, the filter button, 200 % text at 360 px, click and Enter, creating GS-1024 in A1, a failed then paid deposit through Linh's screens, and the `slow`, `error` and `empty` modes. Step 4 failed when filters were combined: the status buttons counted the whole list. Step 11 failed: the screen differs from the Figma export beyond what the contract lacks. A search for a name starting with Đ, outside the listed strings, found nothing (the seed has no such name, so the answer was altered in the browser).

## After the fixes, at `3682b28`

- `403f067` lower-cases before folding đ. `5a0d5eb`, the commit before it, added only the comment.
- `3682b28` counts the status buttons within the search, payment and date filters.
- 33 checks: under ten filter combinations at each width, every status button's number equals the rows it shows (`screenshots/a2/fixed-counts-*.png`).
- 24 checks: *Đỗ*, *đỗ*, *Do*, *DO*, *do quynh*, *đỗ quỳnh*, *Quỳnh* and the code find the altered name (`screenshots/a2/fixed-search-d-1280.png`).
- Steps 1, 3 to 10 rerun and pass. Step 2 was not rerun (no payment code changed). `npm run check` and `npm test` (153/153) passed.

## Still open

Step 11. Sorted by code, the rows show no shoot date and the heading is capitalised word by word. The tile *Đã chụp, đang xử lý ảnh* counted by date when this run was made; since 2/12/2026 it counts by `progress.shootStatus` (see `FRONTEND.md`). The detail route is the A3 placeholder on this branch. The 199 checks above were not rerun on this commit, and the W3C check was not repeated.
