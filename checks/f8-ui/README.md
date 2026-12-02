# F8 staff screen checks — 1 December 2026

Current customer-authored photo notes and Figma card corrections are documented in [customer-notes](customer-notes/README.md). The earlier per-photo editing/report extension is in [detailed-editing](detailed-editing/README.md). The results below describe the original implementation, not those later extensions.

These are assistant-run checks, not manual acceptance by Vy, Hằng or Yến. The browser checks use a production build and independent normal mocks on port 0. No client test runner or application dependency was added. The original dirty checkout was kept on F11; implementation uses the separate `vy/f8-staff-ui` worktree.

## Browser and workflow checks

- `browser.json`: 504 assertions passed on the integrated F7/F8 build. Mai and Tuấn open N1/N2/N3 directly at 360/768/1280 CSS px with browser default fonts 16/32 px (text 100%/200%, not CSS zoom). This covers layout bounds, 44 px targets, heading order, labels/image alt and Chrome accessibility trees. The mobile header navigation is checked with its menu open, then closed with Escape.
- The matrix covers `slow`, `error` with Retry recovering to normal, and `empty`. Empty clears lists, room/extras data, permissions and photos; single job detail objects remain as the contract specifies. Wrong roles send no staff job/preview request. Foreign jobs show 403, unknown jobs 404, malformed IDs send no staff request, the old staff home redirects and a real sign-in returns to `next`.
- Test setup uses only existing HTTP APIs: create and pay the GS-1024 deposit; create, accept and pay a separate CV booking without makeup. The latter has exactly shoot/edit jobs for Tuấn and none for Mai. No fixture, contract or mock code was changed.
- `actions.json`: 80 assertions passed on the integrated build. Open detail/upload through real links, reject an empty status, select using the shared combobox with actual keyboard events, save Mai's status and prevent a duplicate PATCH while sending. The file control rejects an empty file, a non-image signature and 2 MiB + 1 byte without any upload POST. A real JPEG is uploaded once under double click, read back byte for byte and decoded in Chrome. A real PNG with a `.jpg` name is accepted by its signature and read back as PNG with unchanged bytes. An exactly 2 MiB JPEG is accepted.
- A live remaining payment blocks shoot rollback but allows previews. A payment succeeding after N3 loaded causes a real server 409 on upload; the API message remains visible, no photo is added, the selected file is kept and the refreshed UI locks. The editor sees only the actual saved selection in order, can complete the edit after payment, and is locked after the final link. Staff completion alone leaves the booking `Đã đặt lịch`. Cancelled jobs remain readable and locked.
- Extra checks cover a long file name and a visible size error at 360/text 200%, the associated `aria-describedby`, and an upload answer arriving after leaving the page. No success is written into the later page. Actual Tab paths inspect focus outlines on all three screen types. Visible enabled-text colour pairs have minimum measured contrast 5.65:1; this does not audit disabled controls' opacity or every possible API message/image state.
- `screenshots/f8-*.png` contains all six Mai/Tuấn route examples at each width, narrow examples at 200% and the actual file-error/long-filename area. The native file-picker button follows the browser language; its selected filename is also written in full below the input.

The local Figma staff source was read for layout and typography; no running prototype side-by-side comparison is claimed. The shared shell and tokens remain unchanged. Unsupported prototype fields/actions are listed in `FRONTEND.md` §7.

## CLI and HTML checks

Run from the repository root:

```bash
npm run check
npm test
npm run build --prefix client
```

Check and build pass; all 153 server tests pass. Contract-check runs use separate freshly started normal mocks: 144/144 normally; 143/144 with `--strict-values`, only the known binary preview example `gallery.md:416`. The checker and API/mock files are unchanged. Gate outputs are retained here as UTF-8 text; diagnostic NUL bytes from the binary image are represented as literal `\u0000`, without altering any outcome.

`html-validation.json` records local Nu HTML Checker output for 36 rendered HTML snapshots, source hashes, checker version and checksum. This is the official validator/validator standalone Java checker downloaded outside the repo, not a new app dependency or a request to the online service. No filter or error suppression is used. The screenshots and snapshots come from the final integrated build, not from the Figma prototype.

## Remaining acceptance

No human manual run, live Figma comparison, human screen-reader check, graphical Accessibility pane, Firefox/Safari or real operating-system file-picker interaction was performed. Chrome tests use the real native file input via DevTools to attach files; the real File/Blob bytes and multipart request are then used by the application. Browser accessibility-tree checks are recorded separately from a human Accessibility-pane review. CI results and Hằng's review request are recorded on PR #43. Do not auto-merge this task.
