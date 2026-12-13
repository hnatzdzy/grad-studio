# Direct star entry and card spacing, 11 December 2026

Follow-up on `vy/booking-reviews`, starting at `cc94aca`. Vy requested consistent spacing and clickable stars that open the existing modal with the selected rating. The contract/API and the rest of booking detail are unchanged.

The review card previously had 32 px top margin in addition to its parent's 24 px grid gap. Removing only that margin makes the gap match the existing card spacing. Five labelled buttons now open the same modal with initial rating 1–5. The chosen value is only a draft until **Gửi đánh giá**. Escape returns focus to the actual star button; the existing **Viết đánh giá** action still opens without a preselected rating.

## Evidence

- `red-results.json`: before production changes, the real built app failed the check for five accessible star buttons. The test and failure were committed in `02b2241`, before the UI fix.
- `browser-results.json`: 69/69 checks at 360/768/1280. Each width exercises all five choices, exact preselection, cancel/focus restoration, the existing write action, equal card gaps, viewport fit and accessible action names. Zero review POSTs and zero JavaScript exceptions.
- `star-entry-card-*.png` / `star-entry-modal-*.png`: card spacing and the modal opened with 3 stars preselected, plus corresponding rendered HTML.
- `w3c.json`: local Nu HTML Checker 26.12.9, six rendered HTML files, exit 0 and no messages. The existing temporary validator jar was reused.
- `root-tests.txt`: root mock/log suite, 224/224, 17 suites, no failures/skips/cancellations/todo, 45.997 seconds, Windows Node v24.12.0.
- `npm run check` and client build passed. The inherited large-chunk build warning remains. No backend/contract rerun is claimed because these are UI-only changes; the prior 692-server-test and 21-example results remain evidence of the earlier implementation.

## Reproduce without changing a review

With the existing built preview on port 5187 and an owned, completed, unreviewed GS-1022 available to the existing An account:

```sh
npm run build --prefix client
node checks/booking-reviews-20261211/browser.mjs --star-entry
```

Unlike the original full acceptance mode, `--star-entry` does not submit or reset the demo. It uses the real GET review and normal sign-in API (which may record last-login metadata). Any unexpected review POST is blocked in the test browser and counted as a failure; production code is unchanged. The old evidence in the parent folder is preserved, not overwritten. No new dependency, public catalogue change, database/seed modification, PR or merge.
