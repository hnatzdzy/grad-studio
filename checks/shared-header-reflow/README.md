# Shared header reflow — 30 November 2026

Base main 66b0ceb contains #17. Implementation branch yen/shared-header-reflow changes only client/src/components/studio-chrome.css. No API or mock changes. The delivered commits stay local for Yến's acceptance. #30 remains a separate task.

The header flex row and control groups may wrap within the available width. A narrow container query removes the account trigger's horizontal padding and reduces the controls' gap only when scaled text leaves at most 12rem for the header. The three Admin controls then fit on one row below the brand. Mobile popovers align to the header instead of a wrapped trigger; their minimum width respects the viewport. Desktop positioning is retained. No overflow clipping or scrolling wrapper was added.

## Reproduction and outcome

Chrome headless, viewport 360 × 800, initial browser defaultFontSize 32 px; real scrollbars enabled. Root/body are 32 px. Before main: Customer /khach-hang has clientWidth 345 and scrollWidth 529, header-actions right 528.78. Admin /quan-tri has 345/633 and actions right 632.78. This matches the cause reported on #22, where Vy measured 534/345: #22's typography makes the logo slightly wider. Both unchanged #22 and main were already measured in the preceding R22 review.

After the CSS fix, both main pages have clientWidth/scrollWidth 345/345 and controls right 313. The large-text header is 241 px high, using two rows. The screenshot captures are at actual 360 CSS px. Text is enlarged through Chrome's startup font setting, not CSS zoom.

## Scope checked

- Built preview at 360/768/1280, browser font 16/32, Customer/Admin/Staff/Superadmin plus signed-out login.
- 274 assertions passed: document/header fit, account/menu/notification popovers inside viewport, Enter/Escape, focus restoration, correct link list and active state, Admin navigation, menu closing on navigation, logout token clearing and footer home/fit.
- Six additional actual Tab paths passed, covering the header controls in all width/font configurations.
- The immutable #22 build at 8363906 was checked with the exact new CSS applied as a style overlay. Both superadminLinks entries remained present, S1 to S2 navigation and active state passed. This is a CSS compatibility check, not a merged F11 build. No file on Vy's branch was modified.
- A temporary build of A2 source e925f2d with only this stylesheet substituted passed 30 assertions across the same matrix. The actual adminLinks list retained Trang quản trị, Hội thoại and Booking; Booking navigates to /admin/booking and the menu closes. No other A2 behavior was accepted by this check.
- npm test passed 116/116 on this branch. Production build passed. Local Nu validation of rendered Admin pages at all three widths/font 32 returned empty message arrays. w3c.json stores the original rendered HTML hashes and validator version; full source documents remain in D:/Temp/header-reflow-20261130.
- npm run check is required before every commit. No new package was added. Tests used existing installed Playwright/Chrome; browser resource requests were restricted to the local preview.

## Separate A1 tab finding

The tab strip CSS and markup were inspected at conversations.css:246–276 and the Figma source pages/admin/hoi-thoai/Inbox.tsx:395–422. The published prototype was additionally opened at https://zebra-snail-31177136.figma.site/#/admin/hoi-thoai?state=khach-dong-y, at 360 × 800 with browser default fonts 16/32.

At normal text, A1 uses 16 px, roughly 98.33 px per button and one line. The prototype uses 14 px and 101 px per button. At browser font 32, A1 uses 32 px, roughly 82.33 px per button, with overflow-wrap:anywhere inherited from .a1-page. Chat and Lịch have three character lines, Booking six; the entire strip is 288 px high. These exact values are unchanged after the header fix.

The prototype uses 28 px at this setting, around 87.66 px per button, height 88 px and overflow-wrap:normal. It preserves words but the Booking label extends beyond its cell and is cut in the captured group. Copying only its smaller font would not resolve the enlarged-text case. A separate A1 change should let the tab buttons reflow while preserving whole labels, full text, minimum hit areas, pressed state and keyboard access. This delivery records that finding and keeps the code change within the shared header.

## Remaining acceptance

Yến has not yet accepted the local layout. Full contrast/screen-reader/device audits have not been performed. #22 was tested through a stylesheet overlay and A2 through a temporary build; neither feature branch was merged or edited. The tab strip still requires its own scoped correction.
