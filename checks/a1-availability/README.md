# A1 with the availability reasons and resources — 1 December 2026

Branch `yen/a1-availability`, from `yen/a1-planner-no-makeup` `36fdd07` (which contains `origin/main` `6eae555` with PR #20). Run by the assistant (Claude Code, Claude Sonnet 5.5). **No human has checked this yet.**

Route: `/admin/hoi-thoai` (optional `?conversationId=…`), account Thảo (`FRONTEND.md` §3).

## Set-up

`npm run build`, then `vite preview` on :4173 with the real mock on :3001, driven by a Python Playwright script in headless Edge (the script is kept outside the repository, in `review-a1-availability-2026-12-01/`). Every request that left `localhost:4173` was set to be aborted; none was attempted (`blockedExternalRequests` is empty). The machine itself stayed online. Each group started a fresh mock.

## Results

| Check | Result | File |
| --- | --- | --- |
| Browser checks at 360, 768 and 1280 px | 255 passed, 0 failed on 2 December 2026 (214 on 1 December, plus the group of the fixes below) | `results.json` |
| Edge default text size 32 px (200 %) at 360 px | 27 passed, 0 failed on 2 December 2026 (8 before) | `results-200.json` |
| `npm test` | 162 passed on 2 December 2026 (161 before; the new test of `resourceDetails` is in `mock/test/admin-workflow.test.mjs`) | |
| `contract-check`, fresh mock | 144/144 | `contract.txt` |
| `contract-check --strict-values`, fresh mock | 143/144; the one failure is the binary preview example `gallery.md:416`, also recorded for `main` in PR #20 | `contract-strict.txt` |
| Nu HTML Checker 26.11.26, run locally on 11 rendered documents | 0 messages | `w3c.json`, `html/` |
| Accessibility tree (CDP `getFullAXTree`), 6 states | see below | `accessibility-tree.json` |
| Request log of the mock in the four modes (it includes the script's own set-up calls) | paths of `docs/api/` only | `mock-requests.txt` |
| Request bodies sent by the screen | `userId` in `assignments` | `request-bodies.json` |

`npm run check` passed before each commit.

## Fixes of 2 December 2026 (branch `yen/a1-integration-fixes`)

The group `fixes` of the script (45 checks, 3 widths; at 360 px with 200 % text too) covers the findings L2 to L6 of the integration run, and adds one check that no resource key appears on screen:

- **L3**: no `staff:` or `room:` in the text, titles or labels (hidden tabs included) of the pending thread, the clash and its suggestion, the offer that can be sent, after sending, the agreed thread with the assignment form, and with the resource list failing. The pickers and the suggestion read names from the resources list, the offer cards and the timeline from `resourceDetails`, and a missing name shows *Nhân viên chưa rõ tên* or *Phòng chưa rõ tên*.
- **L2**: after creating, the link *Xem booking* points at `/admin/booking/GS-1024`. The route comes with the A3 pull request, so the link works once A2 and A3 are merged.
- **L4**: a second creation from an old tab shows the refusal (`role="alert"`) and *Booking hiện có: GS-1024*, with no success status.
- **L5**: at 360 px the Chat tab opens after sending and `role="status"` says *Đã gửi đề xuất vào chat.*; at 768 and 1280 px nothing changes.
- **L6**: *Ngày chụp* and *Giờ bắt đầu* are stacked in one column at every width, and the date field shows its whole value.

At 200 % text the layout is the narrow one at every window width, so the fixes group runs at 360 px only there.

## What the browser checks cover

- **Routes and roles** (each width): signed-out direct open goes to `/dang-nhap?next=…` and returns to the same path and query; reload; *Đăng xuất* goes to `/dang-nhap` without `next` and the next sign-in lands on `/quan-tri` (the app's design), from where **Hội thoại** opens A1; a removed token signs back in to the exact route; Linh, Mai and the Superadmin get the no-access screen and send no Admin conversation, booking or availability request.
- **Lock**: `conv-linh-pending` keeps **Tạo booking** disabled with its reason, and a forced click sends nothing. Since 2 December the screen reads `GET /api/availability/resources` once for each load, for the names, so the old check *no resources request* became *one request*.
- **Reasons**: clash only (09:00, *Mai bận 08:00–12:00*), outside hours only, both on one milestone, both on two milestones, a clash whose alternative falls after closing (no suggestion), a failed check, a check in `empty` mode, 18:00–20:00 (valid) and 18:01 (outside). A send button exists only when the answer is available or has a suggestion. A `409` at send time keeps the input. Two quick clicks send one proposal.
- **Panel heading**: the day of the current offer at the start, the checked or typed day (25/10, 26/10), *Xếp lịch cho …* when the day field is empty, the day of the offer just sent, while the catalogue loads or fails, and on a booked thread.
- **People list**: loading, `500`, offline and empty, *Thử lại* by keyboard without a page reload, one request per load, choices by job and agreed milestone, the room name.
- **Booking form**: empty submit (one message per field, tied by `aria-describedby`, focus on the first), `500`, offline, `400` field message, `404`, `409`; choices kept after each; three quick submits send one request; GS-1024 with `u-mai`, `u-tuan`, `u-tuan`, 1.800.000đ, deposit 540.000đ; one booking only, a repeat answers `409`; a booking without make-up sends `shoot` and `edit` only.
- **Mock modes**: `slow`, `error` and `empty` for the whole mock; *Thử lại* recovers after the mock restarts in `normal`; a failed session check recovers on the same route.
- **Keyboard**: Tab order of the booking form, visible focus outline on those stops, Enter, Space, arrows, End, typing and Escape in the lists, GS-1024 created without a pointer, check and send by keyboard, the Booking tab at 360 px.

The `400` and `404` answers of the booking form cannot be produced from the screen, so the script altered the request body on its way to the mock. A single endpoint was switched to `slow`, `error` or `empty` by adding `?mode=` on the way. Both are test set-ups.

## Accessibility tree

In the six saved states: `banner`, `navigation`, `main`, `contentinfo`; exactly one level-1 heading and no skipped level; every button, list, text box, check box and link has a name. The three assignment lists are named *Trang điểm*, *Chụp ảnh*, *Chỉnh ảnh*, are required, and when invalid carry their message as the description. A disabled **Tạo booking** carries the reason as its description.

## Prototype comparison

`screenshots/a1-availability/compare/` puts the built screen (left) next to the published Figma Make prototype (right) for seven states at 360, 768 and 1280 px. The remaining differences are listed in `FRONTEND.md` §7. The pictures were kept uncommitted until the screen was final (`AGENTS.md` §3 and `screenshots/README.md`) and were committed on 2 December 2026 at Yến's request. They were taken on 1 December, before `main` with PR #42 was merged into the branch.

## Found and fixed during the checks

- Hour labels of the timeline overlapped at 360 px (already so before this branch) and more with a range reaching 06:00 or 20:00: `abf85fe`.
- Loading, error and empty texts of the page touched the screen edge (already so before this branch): `59ee4ee`.
- The heading of the resource panel kept the day of the current offer while another day was being checked (already so before this branch; fixed at Yến's request): `02b6c8f`.

## Known limits, not fixed here

- Timeline bars cut the customer name to *L…* or *Li…* when a milestone is short or the screen narrow (as before this branch).

## Not checked

DevTools Accessibility pane by a person, a screen reader, colour contrast measurement, browsers other than headless Edge, a real phone, the preview with the machine's network off, and CI (nothing was pushed).
