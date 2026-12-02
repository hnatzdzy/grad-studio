# Select `aria-controls` and header menus: W3C check (2026-12-02)

Plan items B1 and B3 before the PA#3 hand-in.

## B1: `aria-controls` only while the listbox exists

Before `490541e`, every closed `Select` pointed `aria-controls` at `<id>-options`, which is rendered only while the list is open. On `/admin/hoi-thoai` all four comboboxes pointed at a missing ID (`_r_0_-options` … `_r_3_-options`, `document.getElementById` returned `null`).

After `490541e`, `aria-controls` is set only while open:

| Page (account) | Closed | Open |
| --- | --- | --- |
| `/admin/hoi-thoai` (thao) | 4 comboboxes, no `aria-controls` | `aria-controls` names the listbox, which exists |
| `/admin/booking` (thao) | 2 comboboxes, no `aria-controls` | same; ArrowDown opens, `aria-activedescendant` set, Enter picks *Mã booking*, focus stays on the button and `aria-controls` is removed again |

## B3: `details[name]` and `button[role=combobox]`

Nu Html Checker **26.11.26** (local `vnu.jar`, service on 127.0.0.1). Input: the live DOM of the Vite dev build after the route loaded, with the inlined dev `<style>` elements removed (they hold the same CSS the build links as a file). States: closed, the visible header `details[name="studio-header-menu"]` open, and the first combobox open.

| Page (account) | `details[name]` | Comboboxes | Errors / warnings |
| --- | --- | --- | --- |
| `/admin/hoi-thoai` (thao) | 3 | 4 | 0 / 0 in all three states |
| `/admin/booking` (thao) | 3 | 2 | 0 / 0 in all three states |
| `/admin/booking/GS-1022` (thao) | 3 | 0 | 0 / 0 closed and menu open |
| `/he-thong/tai-khoan` (superadmin) | 2 | 0 | 0 / 0 closed and menu open |
| `/he-thong/cai-dat` (superadmin) | 2 | 0 | 0 / 0 closed and menu open |
| `/staff/cong-viec/job-GS-1020-edit` (tuan) | 2 | 0 | 0 / 0 closed and menu open |

The newest release on GitHub is 26.11.28 (published 2026-11-28). Vy's run with 26.11.28 in [`../pa3-responsive-html/w3c.json`](../pa3-responsive-html/w3c.json) already covered the open Admin menu, the booking select menu and the A1 schedule tab with zero messages. 26.11.28 was not rerun on this commit. The online checker at validator.w3.org answered with a bot challenge, so it was not used.

No markup change was needed for B3.
