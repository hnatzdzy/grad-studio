# A1 word reflow — 30 November 2026

Branch `yen/a1-word-reflow`, on top of `yen/a1-tab-reflow` (`b7ced25`, not merged yet; main is `e490d44`). Only `client/src/pages/admin/conversations.css` changes. No markup, API, mock, shared style or shared header change.

## Cause

`.a1-desk` sets `overflow-wrap: anywhere`. With a 32 px font on a phone, the page, panel, card and bubble paddings (all in `rem`) leave a line narrower than a single word, so the browser breaks inside it. In the chat history at 360 px a bubble had about 90 px for text.

`overflow-wrap: anywhere` stays, so that a long unbroken string still fits. The change gives the words more room instead:

- `.a1` becomes a size container. Below `16rem` (up to about 520 px at a 32 px font; at 16 px only on a screen narrower than about 280 px) A1 uses the smaller steps of the spacing scale and stacks the timeline lanes, the time rows, the date and time fields and the reply button.
- The time axis shows every other hour there, and the date separators lose their side lines.
- The search placeholder takes the 14/20 form size there, because the search field keeps room for its clear button.

## Second fault found by the same checks

With the conversation list open below 768 px, the page scrolled sideways: 4 px at 16 px text and 8 px at 32 px. The rows cancelled `--inbox-inset` (20 px) while the list sat in a `--space-4` (16 px) padding. This also happens at normal text size, and has its own commit.

## Method

Python Playwright 1.63.0 driving the installed Chrome 158, headless, with real scrollbars, viewport height 800, the font size set in a new profile (`webkit.webprefs.default_font_size`). Both builds are production builds served by `vite preview` against their own freshly started mock in `normal` mode, signed in as the demo admin.

Each width opens all nine sample conversations in Chat, Lịch and Booking, the availability check, the template list, the empty booking form errors, the empty reply error and the open conversation list. A word counts as broken when its letters lie on two lines. Then long unbroken strings are written into the text of three conversations in the page (nothing is sent to the mock). Counts are in `scan.json`.

## Results

Different broken words found across all states of one width:

| Viewport / font | Before | After |
| --- | --- | --- |
| 320, 360, 768, 1280 / 16 | 0 | 0 |
| 360 / 32 | 35 | 0 |
| 768 / 32 | 0 | 0 |
| 1280 / 32 | 0 | 0 |
| 320 / 32 (extra) | 67 | 0 |
| 412 / 32 (extra) | 9 | 0 |
| 480 / 32 (extra) | 3 | 0 |
| 560 / 32 (extra) | 1 | 1 (`phong` in a timeline lane label) |

After the change no state at any of these widths scrolls horizontally, no checked text or box leaves its panel, and the long strings stay inside. Before it, the open list scrolled sideways below 768 px, and at 320 / 32 bubbles, proposal cards and the send button also left their panels.

At 16 px text, the position, size, padding, font size and display of every element in A1 were compared between the two builds at 320, 360, 768 and 1280 px in seven states (`normal-geometry.json`). The only differences are in the open conversation list at 320 and 360 px, from the sideways scroll fix.

## Keyboard

At 360, 768 and 1280 px with 32 px text: Tab goes from the message field to “Gửi”, Enter shows the field error, the select opens and chooses by keyboard, and Tab continues to the date field. The recorded path is the same before and after (`keyboard.json`). The reading order in the markup is unchanged.

## Still cut off, not changed

These are not words broken over two lines:

- Customer name and package in the conversation list rows end in “…” at 320, 360 and 412 px with 32 px text, as before. At 480 px the package was cut before and now fits.
- Short labels inside the timeline bars (for example “Linh”) end in “…” where the bar is narrow, at normal text size too, as before.
- At 320 px with 32 px text the search placeholder is still cut, and at 560 px (above the threshold) the message placeholder is cut. Placeholders were measured on the new build only. Both fields have a visible label.
- At 768 px with 32 px text the hour labels on the time axis sit almost against each other; this width is not changed.

## Not covered

No screen reader, real phone, Safari or Firefox. W3C was not rerun because the markup did not change. The `slow`, `error` and `empty` mock modes were not rerun. Yến has not yet accepted the local result.
