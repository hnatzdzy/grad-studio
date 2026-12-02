# PA#3 criterion 6 — Responsive open states and rendered HTML

Browser checks used the production build and fresh local mocks. The source starts from the chat follow-up `6618d16` and includes the payment tap-target fix `651bde9` and the dialog keyboard fix `1dfea82`. The demo on port 5179 was left running separately.

## Reproduced and fixed

- The linked booking code was 24 px high at 360 px on both the test gateway and result. The shared booking link is now 44 px high. Tab and Shift+Tab reached it with a visible outline, and Enter opened GS-1020 from both screens. See [link and pause-button probes](links.json).
- At mobile widths the public navigation drawer and chat details modal could lose their in-document focus after the last Tab stop. The original DOM then reported `BODY` before focus returned. Both now wrap at the first and last controls in both directions. Escape closes each and returns focus to its opener. The desktop chat details panel is non-modal. Tab reaches its actions and Escape returns focus to its opener.

Vy approved these Hằng-owned keyboard changes directly in the [brief](../../brief.md). No team notification was sent for this fix.

## Results

| Suite | Executed | Evidence |
| --- | ---: | --- |
| Public screens and menu | 20 | [Normal text](public-16.json) |
| Customer pages, chat details, menu and photo filter | 38 | [Normal text](customer-16.json) |
| Admin inbox, booking filters, select, notifications, tabs and booking dialogs | 30 | [Normal text](admin-16.json) |
| Staff screens, week view, edit filter and upload dialog | 24 | [Normal text](staff-16.json) |
| Superadmin list, filter, create dialog and settings | 12 | [Normal text](superadmin-16.json) |
| Customer screens and open states at 200% text | 39 | [32 px default text](customer-32.json) |

124 normal-text cases and 39 enlarged-text cases at 360, 768 and 1280 px measured no horizontal page overflow, one visible H1 and no skipped heading levels. No visible enabled stand-alone control measured below 44 px at 360 px in these cases. The carousel pause button is keyboard-only until it receives focus, when it measures 44 px. Layout-specific controls that were absent at a breakpoint are listed as skips. Full chat topic and studio name may be ellipsized in the narrow chat header, and the A1 timeline ellipsizes short resource bars. Those intentional truncations remain in the traces.

The six suites exercised 24 modal scenarios. Tab and Shift+Tab stayed inside their modal, both directions wrapped at the boundaries, and Escape closed and restored focus. Select arrows moved the current option. The interaction evidence records focus rings and the visible control after Tab.

## W3C on rendered HTML

Nu Html Checker 26.11.28 returned **zero errors or warnings** for 53 rendered documents at normal text, including chat and its open detail panel at all three widths and both payment screens at all three widths. [Document list and raw result](w3c.json). The input was the live DOM after the route or open state appeared, rather than `dist/index.html`. Sample inputs: [chat](chat-thread-360.rendered.html.txt) and [open details](chat-details-360.rendered.html.txt).

The tests were assistant-run in Chromium. The client build, `npm run check` and 209 mock tests passed.
