# FRONTEND.md — PA#3

> Skeleton, 2026-11-21. Sections are the seven the PA#3 rubric asks for. Each owner fills the rows of their own routes by 1/12.

## 1. Team

| Student ID | Name | Owns |
| --- | --- | --- |
| 23120192 | Nguyễn Nhật Vy | F2 sign-in and roles, F5 clash logic, F7 payment and reminders, harness |
| 23120193 | Trần Kim Yến | F4, F5 admin screen, F6 create booking, F10, F11 |
| 23120201 | Nguyễn Thị Trúc Hằng | F1, F3, F6 customer agreement, F7 screen, F8, F9 |

## 2. How to run it

Requires Node.js 22 or later.

```bash
node mock/server.mjs                 # mock API on http://localhost:3001; MOCK_MODE=normal|slow|error|empty
cd client
npm ci
npm run dev                          # http://localhost:5173, /api forwarded to :3001
npm run build && npx vite preview    # serve client/dist, /api forwarded to :3001
```

## 3. Demo accounts

The *Name* column is the name used in `{{token:<name>}}` in the examples of `docs/api/`. Password for all: `demo1234`.

| Name | Role | E-mail | Password | Person in the story |
| --- | --- | --- | --- | --- |
| linh | customer | `linh@gradstudio.test` | `demo1234` | Nguyễn Thùy Linh |
| thao | admin | `thao@gradstudio.test` | `demo1234` | Thảo |
| mai | staff | `mai@gradstudio.test` | `demo1234` | Mai, make-up artist |
| tuan | staff | `tuan@gradstudio.test` | `demo1234` | Tuấn, photographer |
| superadmin | superadmin | `superadmin@gradstudio.test` | `demo1234` | Quản trị hệ thống |

## 4. Routes

One row per route, as the browser shows it (`BrowserRouter`). Ids are ones the mock starts with. A route that exists only after a step says so (*after G7*) and, opened earlier, shows a message.

| Path | Role | Steps | Endpoints it calls |
| --- | --- | --- | --- |
| `/admin/hoi-thoai` (optional `?conversationId=…`) | admin | A1, G4–G6 | `GET /api/admin/conversations`, `GET /api/admin/conversations/{conversationId}`, `POST /api/admin/conversations/{conversationId}/messages` and `/proposals`, `POST /api/availability/check`, `POST /api/admin/bookings` |
| `/he-thong` | superadmin | G11 | none (goes on to `/he-thong/tai-khoan`, the home of the Superadmin) |
| `/he-thong/tai-khoan` | superadmin | S1, G11 | `GET /api/admin/accounts`, `POST /api/admin/accounts` |
| `/he-thong/cai-dat` | superadmin | S2, G11 | `GET /api/admin/settings`, `PUT /api/admin/settings` |

**A1 walkthrough.** Sign in as Thảo and open **Hội thoại**. Use `conv-linh-pending` to check the requested 09:00 shoot on 24 October, read the clash, and send the suggested afternoon milestones into that thread. **Cập nhật phản hồi** reads the current proposal decision from the API. On a fresh mock, open `conv-linh-1024` for Linh’s accepted offer. Enter `u-mai` for makeup and `u-tuan` for both shoot and edit. Creation displays the booking code returned by the server.

**Temporary staff assignment entry (27 November).** Yến approved typing the three staff account IDs while Vy’s resource list is pending. When Vy publishes the resource contract and its staff-account mapping, replace these inputs with selectors populated from that API. Existing offers provide package IDs, resource keys and milestone durations for availability checks. Customer acceptance and refusal belong to the customer chat.

**F11 walkthrough.** Sign in as `superadmin@gradstudio.test`: you land on **Tài khoản Admin** (S1), which lists the Admin accounts, Thảo first. **Tạo Admin** opens a dialog (Esc or Hủy closes it, focus goes back to the button). Try `thao@gradstudio.test` to see the API's duplicate e-mail message on the e-mail field, then `phuong@gradstudio.test` with `demo1234`: the dialog closes, the list is read again, and Phương can then sign in as an Admin. **Cài đặt** (S2) shows the opening hours and the reminder lead time in two cards; change a value and the bar **Có thay đổi chưa lưu** appears with **Hủy** and **Lưu**; save, then reload the page to see the value kept (the mock keeps it in memory until it restarts). An Admin, a staff member or a customer who opens these routes sees the no-access screen, and the API itself answers `403`. In mock `empty` mode S1 says there is no Admin account and keeps its **Tạo Admin** button; a single object such as the settings is not emptied by the mock, so S2 still shows its form.

## 5. Product owner decisions

Decisions posted under *"GradStudio — questions for the product owners"* (#WAD2431) that the front end relies on; full log in `docs/team/PO-DECISIONS.md`.

| Decision | Link |
| --- | --- |
| The Superadmin must be able to list and create Admin accounts. Locking is optional and not graded; there is no edit and no delete. S1 has a list and a create dialog only (PO 1). | [PO-DECISIONS.md, row 1](docs/team/PO-DECISIONS.md) · [answer](https://www.facebook.com/groups/wad.fit.hcmus/posts/28572365245795609/?comment_id=28787637377601727&reply_comment_id=28808596665505798) |
| The Superadmin sets the opening hours for weekdays and for the weekend. Proposals, bookings and time changes outside them are refused, and existing bookings stay as they are when the hours change. S2 says so in the note of its first card (PO 22). | [PO-DECISIONS.md, row 22](docs/team/PO-DECISIONS.md) |
| A change of the reminder lead time applies only to reminders created after it; reminders already created keep their time. S2 says so under the field (PO 31). | [PO-DECISIONS.md, row 31](docs/team/PO-DECISIONS.md) |

## 6. Libraries

| Library | Why |
| --- | --- |
| React 19 + Vite | Required by the rubric |
| React Router | Routing with `BrowserRouter`; required by the rubric |
| Plain CSS with custom properties | No CSS framework: the team kept the PA#2 tokens and breakpoints |

## 7. Not done

- **F11, S1:** the Figma file also shows status badges, job title and phone number, last sign-in, search and filters, paging, edit, lock, a reset-password link, and an invitation by e-mail instead of a password. None of it is in `docs/api/admin.md`, and PO decision 1 says there is no edit and no delete and that locking is optional and not graded. S1 shows the name, the e-mail and the creation date, and creates an Admin with a password, as the contract says.
- **F11, S2:** the Figma file also sets opening hours for each day of the week, a time window and the channels of the reminder, picks the lead time from a list, shows an example reminder for GS-1024 and who last changed the settings. The contract has one pair of times for weekdays, one for the weekend, and one lead time of 1 to 168 hours (PO decisions 22 and 31). The example would need booking data, which the Superadmin cannot read.
- **F11, both:** no icons, and the confirmation of a save is a message in the page, not a toast. The time fields follow the language of the browser: an English browser shows 12-hour times, the value sent is always 24-hour `HH:MM`.


## 8. Shared Select

Use `client/src/components/Select.jsx` for single-choice dropdowns on every screen.
Keep a visible `label htmlFor` paired with its `id`, pass `value`, `onChange` and `option` children just as for a native select. The callback exposes `event.target.value`. Pass `disabled`, `aria-invalid` and `aria-describedby` for form feedback. The shared CSS owns both the trigger and option menu, arrow inset, hover, selection, focus and disabled styling. Arrow keys, Home/End and typing navigate; Enter/Space select, Escape closes and Tab continues through the form. A1 uses this component. A2 integrates the same files on its feature branch.

## 9. Screen conventions

How to build the **content of a page** so that the screens of the three of us look and behave alike. It does not cover the shared frame (`Layout`, `StudioHeader`, `StudioFooter`, navigation): that belongs to PR #17.

Order of authority when two sources disagree: `AGENTS.md`, then the contract and the PO decisions, then the Figma prototype, then what the code does today. Where the Figma file shows something the first two do not allow, it is not built.

### 9.1 Sources and what exists today

Read on 2026-11-28. Every row says where a thing lives, because three of them are not on `main` yet.

| Source | State |
| --- | --- |
| `origin/main` (`caab020`): `tokens.css`, `base.css`, `components.css`, `layout.css`, `AsyncView.jsx`, the `.button`, `.field`, `.form-error` and `.auth-card` classes | merged |
| PR #22 `vy/f11-superadmin` (`758880a`): `Field.jsx`, `Avatar.jsx`, `Modal.jsx`, `.page-head`, `.modal`, `.save-bar`, the account table and cards, the tokens `--overlay` and `--shadow-pop`, `.field-hint`, `.form-success`, `.visually-hidden` | open, **not on `main`** |
| PR #17 `yen/a1-hoi-thoai` (`80b81c8`): `Select.jsx`, `StudioHeader`, `StudioFooter`, the new `Layout` | open, **not on `main`** |
| Figma Make export: `src/styles/theme.css` (the real theme; `src/index.css` only imports it), `src/components/ui/*`, `guidelines/Guidelines.md` | reference only, written in Tailwind, never copied into `client/` |

Until #22 and #17 are merged, a screen on another branch cannot import their files. Do not import `superadmin.css` from another screen: the classes in it belong to the Superadmin screens, and moving the shared ones (`.page-head`, `.avatar`, `.modal`) into `components.css` is a separate change to a shared stylesheet (see 9.4).

### 9.2 Tokens

Layout code uses the custom properties of `client/src/styles/tokens.css` only: no hex values, no other spacing, no `!important`. The table compares them with `theme.css` of the Figma export. **The differences are recorded, not decided**: changing a token changes every screen, so it needs a PR agreed by all three of us (9.4).

| Figma token (value) | Repo token (value) | Same? |
| --- | --- | --- |
| `bg` `#faf6f0` | `--paper` `#faf6f0` | yes |
| `surface-2` `#f1e8dc` | `--sand` `#f1e8dc` | yes |
| `ink` `#2b2118` | `--ink` `#2b2118` | yes |
| `surface` `#ffffff` | `--surface` `#fffdfa` | no |
| `line` `#e2d3bf` | `--line` `#d8cbbc` | no |
| `muted` `#6b5e52` | `--muted` `#6d6054` | slightly |
| `primary` `#8e6126` | `--brand` `#83551f` | no |
| `brown` `#7d5420` | `--brand-dark` `#744d1b` | no |
| `danger` `#a8432f`, `danger-bg` `#f6e3de` | `--danger` `#963c2c`, `--danger-bg` `#faeee8` | no |
| `success` `#4f6b3a`, `success-bg` `#e7ede0` | `--success` `#365b3c`, `--success-bg` `#e9efdf` | no |
| `warn` `#7a5410`, `warn-bg` `#f8ebcf` | none | Figma only |
| h1 2rem/2.5rem, h2 1.5rem/2rem, body 1rem/1.5rem | `--text-2xl`, `--text-xl`, `--text-base` with `--leading` 1.5; headings use line height 1.2 | sizes yes, h1/h2 line height differs |
| small 0.875rem/1.25rem, cell 0.8125rem | none | see below |
| label: 14 px, 600, 0.12em, uppercase | none; `superadmin.css` (#22) uses 16 px, 600, 0.08em | no |
| spacing 4, 8, 12, 16, 24, 32, 48 px | `--space-1` to `--space-7` (0.25 to 3 rem); `--space-8` (4 rem) has no Figma step | yes |
| radius: input 12 px, card 16 px, buttons pill | `--radius` 0.75 rem (12 px) for inputs, cards and buttons | input only |
| shadow card `0 1px 2px …, 0 8px 24px …` | none | Figma only |
| shadow pop `0 16px 48px / 0.16` | `--shadow-pop` `0 8px 32px / 0.2` (#22) | no |
| overlay `rgb(43 33 24 / 0.4)` | `--overlay` `/ 0.5` (#22) | no |
| focus: 2 px `primary`, offset 2 px | `--focus-ring`: 3 px `--focus` (ink), offset `--space-1` | no |
| content width 1232 px (admin pages: no limit) | `--content-max` 72 rem (1152 px) | no |
| tap size `min-h-11` (44 px) | `--tap-size` 2.75 rem | yes |
| Playfair Display and Be Vietnam Pro, loaded from Google Fonts | the same two families, bundled in `client/src/assets/fonts/` | families yes |

- Font files stay bundled: `AGENTS.md` §2 forbids a font service.
- Text size: Figma is the typography standard, including its 12 to 14 px for secondary text and dense screens. The team sets no minimum size (Vy's decision of 29/11/2026, which replaces the earlier rule that all text a user must read is at least 16 px; recorded in `AI-LOG.md`). Every text must still be easy to read, have a contrast of at least 4.5:1, never be cut off or overlap, and work when the browser text is enlarged to 200 %. There is no token for sizes below `--text-base`; adding one is a separate change agreed by the three of us (9.4).
- Colour contrast: every Figma text and background pair I computed (primary, brown, muted, danger, success and warn on their backgrounds) is at least 4.83:1, and the repo pairs I computed are at least 5.02:1. Computed by a script on 2026-11-28, not measured in a browser. Measure any new pair.

### 9.3 Building a screen

Use a pattern when its "use when" is true; none is required on every screen.

| Part | Use when | How, and what exists |
| --- | --- | --- |
| Heading and description | every screen | One `<h1>` (Playfair, `--text-2xl`), then one `--muted` paragraph and, if the screen has a main action, the button at the right. Markup and CSS exist as `.page-head` only inside `superadmin.css` (#22). |
| List of records | the rows have three or more comparable fields | A real `<table>` with a `<caption>` and `<th scope="col">` from 48 rem, a list of cards (`<ul>` with a `<dl>`) below it. Never scroll sideways to fit a table. Figma also pages the table by 8 rows; the contract has no paging, so do not add it. The pattern exists only in `AdminAccountsPage` (#22); there is no shared table component. |
| List of one or two fields, or rich rows (a conversation) | the row is mostly one text | Cards or a plain list; no table. |
| Form | the user types values | `Field` for text-like inputs (label above, hint, error under the input, `aria-describedby`); `Select` for choices after #17. Check in the browser first, then show the API's `message` next to its field. A message that belongs to no field goes in `.form-error` at the top of the form. The submit button is disabled while the request runs. |
| Success after saving | a form was saved | An inline `.form-success` (#22) that takes focus, so a screen reader hears it. Figma uses toasts that disappear after 5 s; there is no toast component, and a message that vanishes is hard to read with a keyboard or a screen reader, so we do not build one. |
| Disabled action | the rule says an action is not yet allowed (for example **Tạo booking**) | Say why in text next to the button and tie it with `aria-describedby`. Do not rely on `disabled` and a grey button alone. Figma's `Button` has a `disabledReason` prop for this; the repo has no such component. |
| Dialog | a short form or a confirmation (about four fields at most) | `Modal` (#22): native `<dialog>`, Esc and **Đóng** close it, focus returns to the opening button, and it cannot close while a request runs. Use a route, not a dialog, for a long flow. Figma has two widths (560 px and 760 px, full screen below 768 px), a sticky footer and a click on the backdrop to close; `Modal` has one narrow width (`--form-max`) and no backdrop click. |
| Save bar | a settings form changes saved values (S2) | A bar **Có thay đổi chưa lưu** with **Hủy** and **Lưu**, shown only while there is a change. `.save-bar` exists in `superadmin.css` (#22). Do not use it for a form that creates something. |
| Loading, error, empty | every screen that loads data | `AsyncView` (main): loading text with `role="status"`, an error with **Thử lại**, empty text. Figma shows skeletons, an error with a title and an empty state with an icon and an action; `AsyncView` does not. If an empty screen needs a button, keep the button next to `AsyncView`, as S1 does, and do not change `AsyncView`. |
| Status of a conversation or booking | a record shows its status | Write the exact status string as text (`AGENTS.md` §1). A colour or a dot may support it, never replace it. Figma maps conversation statuses to ink, warn, success and brown, and booking statuses to warn, success, brown and danger. No shared badge exists (the `.a1-badge` in `conversations.css` is Yến's own) and `warn` has no token. A shared badge needs the agreement in 9.4. |

### 9.4 Shared components and who to tell

| Component | Where | Use for | Do not |
| --- | --- | --- | --- |
| `AsyncView` | main | the three data states of every data screen | change it for one screen |
| `Field` | #22 | a text-like `<input>` with a visible label | use it for textarea, checkbox or select; write those with the same `.field` markup |
| `Select` | #17 (§8 of `FRONTEND.md` on that branch) | single-choice dropdowns | use a bare `<select>` |
| `Avatar` | #22 | a round badge with the first letter of the given name, decoration beside the written name | use a photo of a person |
| `Modal` | #22 | the dialog in the table above | build a second dialog |
| `.button`, `.button-secondary` | main | `<button>` and `<Link>` that look like buttons | make a `div` clickable |

There is no shared `Button`, `Badge`, `Table`, `Card`, `Toast`, `Textarea`, `Checkbox` or `Switch` component. Do not copy the Figma Tailwind markup.

- Need a new shared component or class: tell Vy first.
- Before changing `Layout`, `StudioHeader`, `tokens.css`, any `styles/*.css`, `auth/roles.js`, `AsyncView`, `Field`, `Modal` or anything else other screens use: tell Yến and Hằng first.
- A change to a token value (9.2), moving `.page-head`, `.avatar` or `.modal` into a shared stylesheet, or adding a badge, is its own PR with the three of us agreeing.
- No new dependency, and no dependency in the same change as a feature (`AGENTS.md` §2).

### 9.5 Words on the screen

- Screen text is Vietnamese and follows the Figma wording where the contract and the PO decisions allow it. Status names are exactly the strings in `AGENTS.md` §1.
- The Figma guidelines forbid joining pieces of text on one line with `·`, `•`, `|`, `/` or `–` (for example "Kỷ yếu · 2026"). Use two lines (main text, then a smaller line), `Label: value`, separate chips, or a sentence with commas. Time ranges (13:00–14:00) and dates are not affected. This is the Figma file's own rule; follow it on new screens.
- Do not build what the Figma file shows and the contract or the PO decisions do not allow (for F11: status, edit, lock, invitation, day-by-day hours, reminder channels). Add a line to §7 *Not done* that names the Figma element and the reason.
- Things in the Figma export that only serve the prototype are not copied: `?state=` URLs, the internal `__trang-thai` page and hash routes (the app uses `BrowserRouter` and the mock modes), and the Google Fonts import.

### 9.6 Checking a screen before the PR

Done means `AGENTS.md` §10, which asks for these checks in Chrome. Write in the PR and in `AI-LOG.md` which of them a person did and which the assistant ran.

1. 360, 768 and 1280 px: no sideways scroll, nothing cut off on the right, no fixed width on a layout box, nothing hidden with `overflow` on `html`, `body` or a wrapper.
2. Mock modes `slow`, `error` and `empty` (`?mode=` or `MOCK_MODE`): the right state each time, and **Thử lại** works after the error.
3. Keyboard only: Tab order follows the reading order; every button, link and field can be reached and used; Esc closes a dialog and focus goes back to the button that opened it; the focus ring is visible.
4. Accessibility pane: one `<h1>`, no skipped level, `header`, `nav`, `main` and `footer` landmarks, a label for every input, `alt` on every image.
5. Forms: an empty submit shows one message per field, the API message appears next to its field, the submit button is disabled while the request runs, and a second click sends nothing.
6. Contrast of any new text and button colour is at least 4.5:1; targets are at least 44 px; text is easy to read, not cut off or overlapping, also with the browser text enlarged to 200 %.
7. The wrong role sees the no-access screen and no request is sent; a signed-out user goes to `/dang-nhap?next=<path>` and comes back.


## A1 integration review — 29 November 2026

Built preview route: `/admin/hoi-thoai?conversationId=conv-linh-1024`. Use Thảo (`thao@gradstudio.test`, `demo1234`). Fresh mock plus the accepted thread creates GS-1024 once. The pending thread starts with the 09:00 clash and locks booking creation.

Verification is recorded in `checks/a1-integration/README.md`; matching-state prototype comparisons are in `screenshots/a1-integration/`. A1 still uses the existing Admin API contracts and the approved temporary staff account ID fields.

PR #22 integration requires Vy to merge main after #17 and transfer both Superadmin links into StudioHeader. Set ROLE_HOME to /he-thong/tai-khoan, remove the extra Superadmin home menu item and keep Tài khoản Admin and Cài đặt. Check brand and footer destinations, active links, direct routes, signing out and keyboard/mobile navigation at 360/768/1280. Verify that the S2 save bar and its html/body bottom spacing leave StudioFooter and focused fields visible, including at 200% text size.

A2 currently supplies the same Layout with one additional Admin link, /admin/booking. Retain that link when integrating A2 and keep the StudioHeader key, Outlet, sign-out handler and StudioFooter. The A2 route is pending on its own branch and is absent from this build.
