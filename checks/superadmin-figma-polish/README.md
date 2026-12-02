# Superadmin Figma polish and reminder sending hours

2 December 2026. OpenAI Codex (GPT-6). Branch vy/superadmin-figma-polish starts with main, then includes #56 via merge ed43063. Owner notifications are in PR #57 before shared mock edits and before the Superadmin-only header-chip change. Contract 705dc76 precedes mock 07d78c5, regressions 7272763 and UI 61aede4.

## Approved scope and visible differences

- S1/S2 fill the available width with normal page gutters, rather than a narrow centred form. Only Superadmin pages widen the header/footer inner containers. The chip says Hệ thống only for Superadmin; other role links, labels and sizes are unchanged.
- S1 search has a placeholder and the status pills align with the input at wide widths, wrapping on narrow screens. Create fields have placeholder examples. The list uses real API identities/status/last-login data, not prototype timestamps. The earlier exclusion of Đã mời and unsupported account-action menus remains in force. Visible field labels are retained.
- S2 retains seven days. Each switch draws a 60 × 32 px track at default 16 px text, inside a target at least 44 px high; both scale with text. The new reminder card has a 1–168 hour select, two window clocks and two checked, disabled mandatory channels. This is not a channel-selection API. The example is clearly an illustrative milestone, not a fabricated customer booking; actual reminders are computed on the server.
- Vy approved the configurable window and nearest earlier allowed time. This deliberately replaces the Figma phrase fixed at 20:00 on the previous day. The daily window has inclusive bounds in Vietnam time; studio appointment intervals remain half-open. No overnight window. Default 07:00–21:00. Before the window, use the preceding day's end; after it, use the same day's end. Never move later than the nominal milestone-minus-lead time. Both channels stay mandatory. Existing and historically seeded reminders remain unchanged; rescheduling applies the newly saved settings to its recalculated reminder.
- Legacy settings requests remain accepted and preserve a saved window. A legacy response may omit the window before first save; the documented default still applies. No dependency, design-token, account-invitation or customer-page feature is introduced.

## Reproduce

Run npm test (including mock/test/reminder-window.test.mjs), npm run check, then npm run build in client/. Start a separate mock with PORT=0 or the normal configured port and serve the build with the existing Vite API proxy. Sign in as superadmin@gradstudio.test, password demo1234.

1. Open /he-thong/tai-khoan directly. Search by name/email, combine with Hoạt động and Đã khóa, check the placeholder and wide-row alignment, and create an Admin. API data must reload after creation.
2. Open /he-thong/cai-dat. Toggle a day, select an arbitrary valid lead such as 37 hours, change the window, and save. Reload and compare GET /api/admin/settings. Both channels remain checked and fixed. Reversed/empty times must be rejected beside the relevant field without a PUT. Cancel restores stored values, removes the save bar and clears its reserved space.
3. Check both routes at 360/768/1280 and the reference image's 1920 px, with actual browser default text 16 and 32 px: no horizontal scroll, labelled inputs, one h1, usable actions, keyboard menus and switches. Test slow/error/empty and Retry. Single-object settings still display in empty mode. Other roles must be denied without calling Superadmin endpoints.
4. The eight HTTP regressions cover nominal times inside/before/after the interval and exactly on both edges, atomic field validation and role protection, legacy compatibility, both channels, GS-1024, historical reminder preservation, and applying the new window on reschedule.

## Evidence

- New regressions before mock implementation: 0/8 (expected rejection of the missing field); after: 8/8. Full suite: 209/209.
- Fresh mock per contract run: normal 158/158, strict 157/158; only the disclosed existing binary preview comparison at gallery.md:420. No checker changes.
- npm run check and client build passed, with the existing large-chunk advisory.
- Final production browser probe after the footer follow-up: 215/215 (183/183 before this CSS-only follow-up). External network requests blocked; fresh isolated mock/profile, not the user's live demo.
- Nu HTML validator 26.11.28 (a0cdb41): 6 rendered snapshots, zero messages. Desktop and phone screenshots inspected; linked below.
- An initial external browser script stopped on malformed quoted JavaScript in its save-lock/wait assertions. Corrected the script, reran the complete suite, and reran after final visual refinements. No application logic was changed for the script fault.

Screenshots: [S1 desktop](../../screenshots/superadmin-polish/s1-1920.png), [S2 desktop](../../screenshots/superadmin-polish/s2-1920.png), [S1 phone](../../screenshots/superadmin-polish/s1-360.png), [S2 phone](../../screenshots/superadmin-polish/s2-360.png), [S1 phone at 200% text](../../screenshots/superadmin-polish/s1-360-200.png), [S2 phone at 200% text](../../screenshots/superadmin-polish/s2-360-200.png).

Compact results are committed in results.json; raw reports and temporary browser scripts are under Windows Temp, named superpolish-{window-before,window-after,tests,contract,browser-verified,build-final}-20261202. Browser scripts are not part of CI. CI, peer approval and human acceptance are reported separately; none is invented here.

## Footer follow-up

Vy requested the footer at the page bottom (brief 1dded50). CSS 1fa4bc4 makes only a Superadmin root a flex column with min-height 100svh and lets main grow in normal flow. On a short page the footer ends at the viewport bottom; on long pages it follows the content. It is not fixed and does not cover the form or the measured save bar. A complete rebuilt browser run passed 215/215, adding checks for no blank below the footer and for footer-after-main at every tested width/text size. Updated six screenshots and rendered HTML validation: zero messages. The running 5177 preview was rebuilt without restarting its mock. The server/contract results above remain valid because this follow-up edits only CSS and records.
