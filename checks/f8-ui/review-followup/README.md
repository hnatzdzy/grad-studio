# F8 review follow-up — 1 December 2026

Kim Yến requested changes in [review 6126902429](https://github.com/NhatVy177/grad-studio/pull/43#pullrequestreview-6126902429) of `d737c90`. This folder records the assistant's follow-up checks; the parent folder's 504/80 results remain evidence for the earlier implementation rather than new runs.

## Review points addressed

- Remove the blank line splitting FRONTEND §5. An ad hoc source check confirmed all 12 decision rows form one uninterrupted table, including the previous F11 rows.
- N1 uses the nearest upcoming unfinished assigned appointment, in Vietnam's calendar date. If such work is only in the past, use its latest day so GS-1024 is immediately reachable; with no unfinished work, prefer non-cancelled history, then any history, then today for undated-only/empty data. This chooses an initial date without altering jobs, their API ordering or permissions.
- Keep the mandatory Retry behavior of AGENTS §5 and the shared AsyncView. A foreign-job 403 additionally explains the restriction and links directly to the caller's own work. The non-blocking observation is addressed without silently changing the project-wide error convention.
- Change upload text to say that the image appears when upload succeeds, without implying manual studio approval. Multipart, validation, permissions and payment locks are unchanged.

## Reproduction and verification

`browser-before.json`: production build from `d737c90`, private mock on port 0. Of 10 assertions, 8 setup/runtime checks pass and the two intended regression checks fail: N1 opens 17 October and the calendar does not directly show GS-1024. This is expected negative-control evidence, not a passing gate.

`browser-after.json`: 260/260 on the new production build. The same two regression cases pass. Existing Admin APIs then reschedule GS-1024 and a separate CV booking to different future days; N1 chooses the nearer unfinished job, then the next unfinished one after the nearer shoot is completed. No fixture or mock file is edited. N1 for Mai/Tuấn, foreign-job N2/N3 and the upload copy are checked at 360/768/1280 CSS px with browser default text 16/32 px. The checks include element bounds, target heights, labels, headings, accessibility trees, the retained API error/Retry, recovery to the owned list and 500/Retry recovery without a false assignment notice. No uncaught browser exception.

Run the existing-Node, dependency-free date assertions from the repo root:

```bash
node checks/f8-ui/review-followup/check-date-selection.mjs
```

`date-selection.json`: 11/11, covering unsorted upcoming work, today, cancelled/completed bookings, historical work, empty/undated lists, input immutability and the Vietnam/UTC date boundary. This is a manual assertion script using `node:assert`, not a new client test framework or CI script change.

`html-validation.json`: official local Nu HTML Checker validates all 30 rendered follow-up matrix pages with zero messages; checker and HTML hashes are recorded. Screenshots in `screenshots/f8-review-*.png` show the before/after calendar and representative changed screens. The future dates are HTTP test setup, not edited seed data. The manual mock on port 3001 was kept running separately.

`npm run check`, all 153 existing server tests and the production build pass. The build retains the existing warning about a minified chunk larger than 500 kB; it is not a failed build. API/mock, shared AsyncView, token and dependency files are unchanged. Contract-check was not rerun locally for these UI/documentation changes; final-head CI runs its normal contract gate. The earlier strict binary-image limitation is not represented as fixed.

The first follow-up browser probe had a quoted-selector syntax error; it was corrected before the successful negative control. One later browser attempt timed out through DevTools before the matrix completed; its incomplete results were discarded, and a fresh-browser rerun completed 260/260 without another application change. No cause for the isolated timeout is claimed. The brief commit was issued before the previous check's final exit status was confirmed by the tool; that check and the following checks returned 0. Subsequent commits waited for explicit successful completion.

Human acceptance, graphical Accessibility-pane/screen-reader tests, other browsers, the native OS picker and live Figma comparison remain as in the parent checklist. No new 80-case upload/status workflow run is claimed for this wording/date follow-up.
