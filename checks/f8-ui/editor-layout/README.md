# Staff editing workspace, 1 December 2026

Vy supplied `chinh_anh_figma.png` and requested the staff editing view, reached by the *Chỉnh ảnh* card in N1 and shown under the Photos tab. Brief `1e002ae` precedes implementation `1aa5a08`. The shared-header change was announced to Yến/Hằng on PR #43 before editing.

The same assigned-job route now renders edit-specific title/metadata, large selected-photo cards in saved order on the left, and a summary/status form on the right. Photos navigation is active for edit job IDs. The completion shortcut uses the actual status PATCH, permission checks, pending lock and canonical refresh. Makeup/shoot jobs retain their ordinary detail view.

The staff contract supplies the customer's saved selection and an overall job status, without per-photo editing states, notes, completion counts, deadlines, shoot date on edit jobs or package quota in this detail. Accordingly the prototype's per-photo filters/buttons/checkbox workflow, progress percentage and deadline are absent. The UI shows actual selected-photo count, saved date and permission/lock messages. Customer pages, API/mock, tokens and dependencies remain unchanged.

## Verification

`browser.json` records **92/92** assertions on the final production build using a fresh private mock and real role accounts. The suite clicks N1's actual edit link, verifies the active Photos tab and saved photo order, empty/unpaid selection restrictions, actual customer selection/remaining-payment setup through HTTP, status validation, real start/completion/reversal, duplicate-click prevention, and the lock after Admin adds a final link. It verifies photos remain readable under that lock, rejects foreign and wrong-role requests, exercises slow/error/Retry/empty, and checks the ordinary shoot detail/navigation remains intact.

The editor matrix runs at 360/768/1280 with actual browser font 16/32 px. It checks bounds, 44px controls, headings, labels and Chrome accessibility trees, and waits for a private image to decode before capturing each page. The assistant visually inspected desktop selected-photo cards and narrow enlarged-text rendering. Four screenshots are retained under `screenshots/f8-editor-*.png`.

All 153 existing server tests pass, the production build passes with its existing bundle-size warning, and npm run check passes. `html-validation.json` records official local Nu validation of six rendered documents with zero messages and exit 0. No prior 814/79 batch matrix is claimed rerun for this editing-only change.

An early external probe incorrectly assumed a paid/locked customer selection also locked the edit job, and contained an incorrectly quoted button selector. The real contract locks editing after the final link. The probe was corrected and expanded to exercise that real Admin API transition. No application behavior was changed for the mistaken assumption. Final screenshots wait for decoded private images rather than treating initial lazy placeholders as finished images.

No human acceptance, graphical Accessibility-pane/screen-reader, other-browser or OS-picker check is claimed. Contract-check was not rerun locally for unchanged endpoints/mock; CI runs its normal contract gate, and the documented strict binary-image limitation remains. This task keeps PR #43 open for Yến's review.
