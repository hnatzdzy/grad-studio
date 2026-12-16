### 2026-12-16 18:04 — Hằng — Focus ring and error border of the sign-in and sign-up fields on PR #98

- **Who / Tool:** Nguyễn Thị Trúc Hằng / Claude Code, Claude Opus 5.5.
- **Request:** [brief](../../../brief/entries/pa4/2026-12-16T17-34-hang-pr98-auth-focus.md), committed in `31f4f268d46f9ebe09bdc6b9c88668ff6a96cbb7` on `vy/ui-polish`, after [Hằng's review at `d357083e`](https://github.com/hnatzdzy/grad-studio/pull/98#pullrequestreview-6369342386) and [its comment on the CSS line](https://github.com/hnatzdzy/grad-studio/pull/98#discussion_r4944387266). Hằng [told Vy](https://github.com/hnatzdzy/grad-studio/pull/98#issuecomment-7767543799) she would take this part.
- **Changed:** `client/src/components/auth/auth.css`, `d79df23bbec864d58decf5b2bf3d13132d6e36cf`:
  - the invalid-field rule no longer sets `outline-color`, so the `:focus-visible` ring stays `3px solid var(--paper)` with the `--space-1` offset, as on `main`;
  - the invalid border is now `var(--auth-error-text)` (`#ffe0dc`, the error text colour, unchanged);
  - the unused local `--auth-error: #ffaaa3` is removed and the comment rewritten.

  No shared token, layout, normal state, form behaviour or sign-in flow changed.

- **Rejected:** keeping `#ffaaa3` for the border, which the assistant had suggested in the previous review (below). A darker pink such as `#ffc4bd` (about 3.22:1 at the lightest point) was not used, because reusing `--auth-error-text` gave more margin and one colour less, as the brief preferred.
- **Went wrong → caught by → told it:**
  - **The wrong suggestion.** In Hằng's review at `49e2ed76` (16 December, drafted by Claude Code, reviewed and approved by Hằng, and posted under Hằng’s GitHub account), the assistant suggested a lighter colour for the error text and said the field border could keep `#ffaaa3`, without measuring the border. Vy followed the suggestion in `61df2f48`.
  - **How it was caught.** The assistant's independent review of `d357083e` measured the border and the focus ring against the real background. On `/dang-ky` at 1280 px with 32 px root text, the Họ và tên field got:
    - border against the 3 px just outside it: 2.68–2.76:1;
    - focus ring (also `#ffaaa3`): 2.92–3.01:1.

    The re-measurement during this implementation simulated the Google load error by blocking GIS instead of the local API, and found a lowest focus ring of 2.91:1 before the fix (Checks).

    The same review found why its numbers differed from the 4.81:1 Vy reported for the error text. The spotlight gradient takes its size from the whole scene, so a taller page brightens the field: 4.81 holds with the Google block off (the PA#3 mock answers 404), and the text drops to 4.54–4.61:1 with the block shown.

  - **What was decided.** Hằng decided to take the fix and approved the commits. Codex posted the review, then wrote and committed the brief as Hằng decided. The fix keeps the `--paper` ring and gives the border the error text colour.
  - **Second wrong turn, in the review's probe.** Its `*google*` block list also blocked the local `/api/auth/google`, so its first runs were all in a "server unreachable" state. Caught by reading the DOM. Fixed by blocking only Google hosts outside the machine and naming each simulated state.
- **Checks:** the assistant (Claude Code) made the change and ran everything below. Evidence outside the repo is in `../pr98-auth-focus-evidence/` (`RESULTS.md`, scripts, logs, PNGs). Codex compared the diff and the evidence, then made the CSS commit `d79df23b` after Hằng approved it. The diff of `d79df23b` is identical to the reviewed `auth-css.diff`.
  - `npm run check` passes. The client build passes, built outside the repo for both before and after; only the old chunk-size warning.
  - `npm run logs:check` reports only `Out of date: AI-LOG.md, brief.md`, the two built files waiting for V7. No entry error.
  - Headless Chrome through CDP covered `/dang-nhap` and `/dang-ky` at 360, 768 and 1280 px, with 16 and 32 px root text set by a stylesheet. Three simulated Google states were each confirmed in the DOM before measuring:
    - off: the PA#3 mock answers 404;
    - ready: a local `{ enabled: true }` answer and a stub GIS drawing a 44 px box;
    - load error: `accounts.google.com` is blocked, so "Không tải được Google… Thử lại với Google" shows.
  - Keyboard behaviour, after the fix: **132/132** checks per state, against 108/132 before; the 24 failures before are the `#ffaaa3` ring.
    - Enter on the empty form: the first invalid field gets `:focus-visible` with the 3 px `--paper` ring, not clipped by any ancestor.
    - Tab: that field loses the ring, keeps its error border, and the next control is focus-visible.
    - Shift+Tab: the ring comes back.
    - A valid value submitted again: the field drops its error styling.
    - No horizontal overflow, no cut text.
  - Untouched form and a valid field focused by keyboard: 24/24 screenshots identical pixel for pixel before and after.
  - Contrast was measured on the real background: the measured part was made transparent, then compared with every captured pixel, keeping the lowest. The lowest case is always Họ và tên on `/dang-ky` at 1280/32. Figures are lowest single pixels, not a verdict on the page.
    - Error text: 4.54–4.70:1 (4.81 by line box with Google off), unchanged by this commit.
    - Border against the 3 px outside, with the 1 px anti-aliased band at the curved ends / without it:
      - before: 2.68–2.76 / 2.92–3.04;
      - after: 3.93–4.05 / 4.29–4.47.
    - Border against the fill inside, after: at least 3.52.
    - Focus ring against its outside and the gap: before 2.91–3.04, after 4.92–5.15.
    - The rendered border is exactly `#ffe0dc` and the ring exactly `#faf6f0`.
  - No database access, and nothing sent to Google, OAuth, a gateway or SMTP. The only request not to 127.0.0.1 was the deliberately blocked `accounts.google.com`.
  - Hằng checked by hand: nothing yet.
- **Not checked yet:**
  - real GIS and real Google sign-in;
  - real browser zoom, a real phone, a screen reader and Windows high contrast (`forced-colors`);
  - the W3C validator;
  - CI, independent review and the §7 HTTP JPEG check on the pushed SHA, before Approve and merge.
