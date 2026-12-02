# Preview upload and Photos tab follow-up, 1 December 2026

Vy supplied two N3 screenshots and asked why Photos showed no pictures, then requested the Figma layout and an explanation of rubric-related differences. Brief `60faf0a` precedes implementation. Upload layout `f24c905`, real photo strips `a66e7b5`, difference documentation `40c5628`.

Photos previously listed assignments and required opening a job to see images. It now reads each assigned shoot job through the existing staff detail API and renders up to six authenticated preview thumbnails with a link to all photos. Each booking has loading/error/Retry/empty states. Edit links and the empty makeup-only case remain available. No images or customer identity are invented.

N3 now has the booking code in its title, actual customer/package/date, a one-file drop/picker area, a compact grid and a summary with the actual form submit action. Its wide-screen frame follows the supplied reference. The manual preview and mock had stopped by final handoff after interruptions. They were restarted from seed; earlier in-memory changes were unavailable.

The course's G8 requirement is assigned work, status updates and adding previews. The 2 MiB limit, single-file multipart action and immediate availability after upload come from the staff contract. That response supplies no package photo quota, suggested selection deadline or 80-photo limit, and has no separate publish/delete/rotate endpoint. These explain the remaining differences with the prototype. They are not presented as rubric restrictions on visual layout.

## Verification

- All 153 server tests pass; production build passes with the existing bundle-size warning.
- `browser.json` records 814/814 browser checks at 360/768/1280 and text 100%/200%, including N3, Photos, role ownership, loading/error/empty, navigation, bounds, labels, targets and accessibility trees. This run precedes the final removal of N3's wide-screen width cap; the subsequent workflow run checks the expanded 1920px frame.
- The final workflow result is recorded in `actions.json`, including real picker uploads and signatures/limits, private image bytes, status/payment locks, dropped stale answers, drag/drop selection and actual Photos-tab image decoding. API preparation uses independent mock instances.
- `html-validation.json` records the standalone Nu check of 42 rendered documents with zero messages. The final frame-width CSS does not change the rendered elements.
- Application screenshots are `screenshots/f8-upload-aligned-*.png`. The assistant inspected N3 at 1280/text 100% and 360/text 200%. Images use lazy loading, so initial viewport captures can show tiles awaiting loading. The dedicated Photos check scrolls a tile into view before asserting decoded image bytes.

Earlier workflow scripts assumed a submit button nested inside the form and searched rendered text using the previous heading case. They were updated for the real form-associated sidebar button and DOM heading text. One image probe waited for a lazy offscreen image before scrolling; the probe was corrected. These attempts are not counted as successful runs. A formatting check caught newly copied JSON evidence and passed after formatting. Two implementation/documentation commits were issued before the check process returned its final exit status; its later result was 0. Subsequent commits await explicit successful completion.

No human acceptance, graphical Accessibility-pane/screen-reader run, Firefox/Safari or OS picker run is claimed. Contract-check was not rerun locally for these UI changes. The existing strict binary-preview limitation remains documented in the original evidence. PR #43 stays open for Yến's review.
