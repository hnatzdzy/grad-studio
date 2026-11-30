# A2 booking list: checks of 1 December 2026

Run by the assistant (Claude Code) on `yen/a2-danh-sach-booking` at code commit `cf244be`, which contains `origin/main` `e490d44`. No person has repeated them yet.

## Setup

- `npm run build` (output kept outside the repository), `npx vite preview` on port 4180, the mock on port 3001, restarted before the runs.
- Headless Google Chrome with real scroll bars. Browser font size 16 px and 32 px (200 %), set through the browser's default font size, at 360, 768 and 1280 px.
- Signed in as Thảo. Linh's account made the deposit attempts. Demo accounts: `FRONTEND.md` §3.
- Every request outside `localhost` was blocked during the browser run; none was attempted.

## Results

`results.json` holds 199 checks and 5 recorded data states. All 199 pass. One fault they did not catch is listed under *Failed* below.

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

## Failed

**Text at 360 px with 200 % browser text** (`text-200.json`, `screenshots/a2/fail-360-200-*.png`). The page does not scroll sideways, but:

- the time, the booking codes and the status badges break inside a word (`14:0` / `0`, `GS-` / `1023`, one or two letters per line in `Chờ cọc 30%`);
- the labels of the three summary tiles run outside their tile;
- the search placeholder shows only its first letters, and the two date fields are cut on the left.

At 768 and 1280 px with 200 % text, and at all three widths with normal text, no word is split and no text leaves its box. The same layout existed before this branch merged `main` (`screenshots/a2/before-360-200.png`). It is not fixed yet; it breaks `AGENTS.md` §5.

## W3C

`w3c.json`: Nu Html Checker 26.11.26, run locally on the eight rendered documents kept here as `rendered-*.html.txt` (list at 360 px with the filters closed and open, list at 1280 px, loading, error, empty, no match, A3 placeholder). No message. The 1280 px list and the closed 360 px list are the same markup (only CSS differs), so there are seven distinct documents. The public service `validator.w3.org/nu` answered 403 with a bot-check page to both requests sent to it; it was not bypassed.

## Observed, shared code, not changed

Below 80rem the header keeps its navigation inside the closed menu, so the accessibility tree has no `navigation` landmark until the menu is opened.

## Corrections made to the check script

The first run reported 17 failures that came from the script: a heading read before the screen had changed, the browser's own focus ring on the calendar button of a date field (seen in a screenshot, not in the input's computed style), and the navigation landmark described above. The script was corrected and the whole run repeated.

## Not checked

A screen reader, the Chrome DevTools Accessibility pane by a person, a real phone, other browsers, the web form of the W3C checker, and anything on the A3 screen.
