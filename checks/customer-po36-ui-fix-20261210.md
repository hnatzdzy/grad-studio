# Customer PO 36: status, reason, list line and answer focus — fix check, 10 December 2026

Brief: `docs/brief/entries/pa4/2026-12-10T13-41-hang-customer-po36-status-focus-fix.md`, committed in `df8178e`. Baseline (red) evidence: [customer-po36-ui-acceptance-20261210.md](customer-po36-ui-acceptance-20261210.md) and `checks/customer-po36-ui/results/`, both unchanged. Output of this run: `checks/customer-po36-ui/results-after-fix/`. Everything below was run by the assistant (Claude Code) in headless Chrome; no person and no screen reader checked it.

## Result

| Scenario | Baseline (`results/`) | After the fix (`results-after-fix/`) |
| --- | --- | --- |
| `change` | 75/85, 10 failed | **91/93**, 2 failed |
| `costume` | 31/31 | 31/31 |

- The 10 failed assertions of the baseline (F1–F4) pass, unchanged in wording and logic. All 85 baseline assertions are still in the harness (compared by name: none missing).
- The total grew by 8 assertions added in this run (list below). 6 pass. The 2 that fail are a layout problem that was there before this change, at 32 px text and 360 px (F5). The fix does not cause it and the brief keeps it out of scope.
- Nu on the after-fix customer documents: `change` 11, `costume` 3, **0 errors, 0 warnings**.

## Source change (Hằng's customer chat only)

- `client/src/components/customer/MessageItem.jsx`
  - `STATE` gains `invalidated`: *Đề xuất không còn hiệu lực*. Only the current proposal can show it; a card whose `proposalId` is not current still reads *Đã có đề xuất mới*, as before.
  - On the current invalidated card the reason from `currentProposal.invalidationReason` is shown as *Lý do: …*. The text comes from the API; it is not hard-coded, and an older card never borrows it.
  - The card heading has `tabIndex={-1}` and `aria-describedby` pointing at the state (and the reason), so it can take focus with a readable description. The `<article>` carries `data-proposal-id`, so the thread can find the right card.
  - Answer buttons are unchanged: only a current `pending` proposal of an open, unbooked thread has them.
- `client/src/components/customer/ThreadList.jsx`: `stateLine` gains `invalidated` → *Đề xuất không còn hiệu lực*. Completed and booked threads still come first, the waiting dot is still for `pending` only, and no data is loaded per row.
- `client/src/components/customer/ThreadWorkspace.jsx`
  - New state `answerFocus`. A successful answer sets it in the same update as the server's answer, with target the card heading. A refusal sets it after the existing reread (409/404), with target the card's alert. An effect runs after that DOM commit and focuses the target. If the card is missing it falls back to the thread heading.
  - The effect acts only if focus is on the document or inside that card, so focus the user moved elsewhere stays where it is. The request is state of the workspace: leaving the thread, the page or the session unmounts the workspace and drops it. No timer.
  - The busy flag, double-submit guard and versioned answers are untouched.
  - The target is focused with `preventScroll` and then scrolled to the centre of its scroller (`scrollIntoView({ block: 'center' })`). Without that, the first fixed build left the focused heading under the sticky pane header at 360 px (`coveredBy: h2`), which the stricter check below caught. No CSS change, no shared hook or shared component changed.

Server, contract, mock, seed, migrations, shared helpers, Yến's and Vy's source, and the request form (O1) are unchanged.

## Harness change

`checks/customer-po36-ui/customer-po36-ui.browser.mjs`: +96 lines, 0 removed (`git diff --numstat`). SHA-256 `4c8bb542…31241` as run (baseline `47783fcb…0fcb0`). No baseline assertion, selector or expectation changed. Added, each marked *Added after the baseline* in the code:

1. `invalidated 1280`, `360`, `768`: the reason is on the current (invalidated) proposal card itself (3 checks, pass).
2. After the replacement, neither card carries the old reason (pass).
3. After **Đồng ý** at 360 px: focus is on the heading of the card just accepted, on screen and not covered (pass).
4. Stale tab, 409 (mouse, 1280): focus is on that card's alert with its message, on screen and not covered. In the baseline this was an observation only (pass).
5. 32 px text, 360 px, keys only: a third tab still showing the pending proposal reaches **Đồng ý** with Tab, with every stop on screen and not covered (**fail**, F5).
6. Same tab: Enter sends one answer, 409, focus on that card's alert, on screen and not covered (**fail**, F5). The parts this fix owns pass: one POST, 409, focus on the alert of the right card (`role=alert`, the last proposal card). The failing part is `coveredBy: button.cu-button`: the sticky composer's **Gửi** covers the alert's centre.

A new helper `FOCUS_CARD` reads the focused element and the card that holds it.

## Run

- HEAD `df8178e`, index clean, no `MERGE_HEAD`. Client tree with the working-tree change (not committed). Temp build outside the repo, `index.html` SHA-256 `4f53a12b…`. `client/dist/` not touched.
- DB `127.0.0.1:55437/gradstudio_test`, reset and seeded by `checks/customer-po36-ui/setup.mjs` before each scenario, Express stopped first, 0 other sessions. Express on :3001 with a random JWT secret, gateway and SMTP empty, `APP_NOW=2026-10-23T14:00`. Chrome 158.0.8127.108 headless, temporary profiles. Nu 26.12.9 (jar `92b0cb70…`), OpenJDK 21.0.8.
- Commands as in [the README](customer-po36-ui/README.md), with `--out checks/customer-po36-ui/results-after-fix/<scenario>`. Final runs started 14:01:56 (`costume`) and 14:02:28 (`change`), Asia/Saigon.
- Hoa still changed her request on `/yeu-cau` and answered with **Đồng ý** through the UI; the harness sent GET requests only.
- Earlier run in this session: the first fixed build gave `change` 91/93 with the 360 px heading under the sticky header. The check that caught it was the one-line non-null focus check of the baseline: it passed, but `coveredBy: h2` showed up in its detail. Checks 3 and 4 above were then made to require "on screen and not covered", the source got the `scrollIntoView` line, and both scenarios were run again from a fresh seed. The results in `results-after-fix/` are from that second run.

## What is now shown

- Invalidated, before Thảo answers: pill *Đề xuất không còn hiệu lực*, then *Lý do: Khách đã gửi yêu cầu đổi giờ*, then the unchanged snapshot. Status `Đang tư vấn`, no answer button, no agreed note. List row: *Đề xuất không còn hiệu lực*.
- After the new proposal: the old card reads *Đã có đề xuất mới* without the reason. The new card reads *Chờ bạn trả lời*, then *Bạn đã đồng ý* with focus on its heading.
- Stale answer: the 409 message on the card, focus on it.

## Open

- **F5 (new evidence of O2, owner Hằng, `customer.css`):** at Chrome text 32 px and 360 px the sticky pane header (`.cu-pane-head`) and the sticky composer (`.cu-composer`) cover almost the whole viewport, with the site header above them. Messages and their buttons have no visible area: **Đồng ý** is reached by Tab under the header, and a focused alert sits under **Gửi** (`results-after-fix/change/keyboard/stale-text-200-360-409-focus.png`). Not changed here, as the brief asks. Proposed separate fix: under 48rem, or when the text is enlarged, do not make the pane header and the composer sticky, or limit their height. The two red checks then serve as its regression. The site header (`studio-chrome.css`, shared) was not examined for ownership.
- **Not run:**
  - focus after **Từ chối**: same code path; a decline would end the flow before the booking;
  - a thread or route switched while an answer is out: no way to hold the request without mocking or throttling the API;
  - a successful answer with keys at 32 px: only one acceptance exists per run;
  - `Thuê áo dài`;
  - screen reader, Accessibility pane, contrast, touch, other browsers.
- A focused heading with `aria-describedby` and an alert are what Chrome exposes in its AX tree; that does not show what a screen reader announces.
- O1 (the form from the chat should start from the latest request, `packageId: null` kept) is decided and left for its own change.
- Admin/F9 acceptance and the full server, PA3 and PA4 suites were not rerun (UI-only change). The published CI 641/641 at `a8f6a80` does not include this change.

## Codex review — 10 December 2026, 14:16

Codex inspected the three source diffs, freshness and workspace/session keys, harness diff and reports. It independently compared the recorded result names: all85 baseline change assertions remain, none of the ten old failures stays red, the new output is91/93 with exactly the two reported text200/360 checks failing, and costume remains31/31. The harness diff adds96lines without removing baseline code. The14 after-fix HTML hashes match their Nu manifests (0errors/0warnings), and the harness SHA-256 is `4c8bb542d831866495fa5b20ba9ce93fdffeb993bb5ba94749c2fd5cbd231241`. Baseline `results/` has no Git diff. Syntax and tracked whitespace checks passed. Codex viewed `results-after-fix/change/keyboard/stale-text-200-360-409-focus.png`; the sticky chat chrome visibly obscures the content there.

No new blocking issue was found for the bounded F1–F4 fix in this source/artifact review. F5 remains open and this is not an all-green customer acceptance result. Decline focus and thread/route switches during an in-flight answer are still untested; unmount/version protections were inspected, not demonstrated by a new runtime check. Codex did not rerun browser, Nu, DB or server tests; their execution counts above remain Claude's results. O1 is still a separate form change. Expiry source work must follow Vy's subsequently confirmed policy in a separate turn, with the reviewed red tests committed first.
