# Review of Yến's legacy extras fix (#77) and Admin focus patch (#86): harness and evidence

Evidence for the review brief `docs/brief/entries/pa4/2026-12-10T21-12-hang-review-yen-legacy-extras-admin-focus.md`. Findings and limits: [the report](../yen-legacy-extras-admin-focus-review-20261210.md).

Everything here ran on the **combined review tree** `60906d6b26d69b92d34578446375388cdf126998` (HEAD `70afdbc` + #77 `7503ebf` + #86 `c0a1364`, computed with `git merge-tree`, exported outside the repo). No merge was made in the repository.

## Folders

- `baseline-harness/`: the existing harness `../pr86-accessibility/admin-po36-a11y.browser.mjs`, unchanged, run with `--out` here. Its committed results in `../pr86-accessibility/results/` were not touched.
- `results/main/`: `admin-focus-review.browser.mjs --run main` (Chrome font size 16 px).
- `results/text-200/`: `--run text-200` (Chrome font size 32 px, set in the profile's `Preferences`).
- `results/extra/`: `--run extra` (customer costume-only change in her UI, refused create, held and failed requests).

Each run folder has `results.json`, `probes/*.json` (focused element, five hit-test points, newest proposal card, notice and alerts), `ax/*.json` (Chrome's AX node of the focused element), `shots/*.png`, `html/*.html.txt` (rendered documents, byte for byte; line 12 of each has the app's own trailing spaces), `network.json` and `w3c.json` (local Nu).

## Run

One run per fresh seed, Express stopped before each reset, one scenario at a time.

```sh
# 1. temp build of the tree under review, outside the repo
cd client && npx vite build --outDir <abs temp build> --emptyOutDir && cd ..
# 2. Express stopped, no other session on the test database
node --env-file=server/.env checks/pr86-accessibility/setup.mjs <abs temp upload dir>
# 3. Express on :3001 as in ../pr86-accessibility/README.md (random JWT secret, no gateway or SMTP,
#    APP_NOW=2026-10-23T14:00, temp UPLOAD_DIR)
# 4. one run
node checks/yen-legacy-focus-review/admin-focus-review.browser.mjs --run main \
  --build <abs temp build> --out checks/yen-legacy-focus-review/results/main \
  --vnu <abs vnu.jar> --java <java 17 or later>
npx prettier --write "checks/yen-legacy-focus-review/**/*.json"
# 5. stop Express; repeat 2–5 for --run text-200 and --run extra
```

## What the harness does

- Node built-ins only; headless Chrome over CDP; the build served by `vite preview` with its `/api` proxy. Tokens stay in memory; a saved document is checked to contain none.
- Customer steps marked "API" in the check names use the customer endpoints directly; they are not the customer's UI. Only `extra-o1` drives the customer's form (keys only).
- Admin actions are keyboard presses. To start a sequence the harness focuses the A1 tab button or the first combobox with `element.focus()`, then uses Tab, Enter, Space and arrows.
- `extra` holds the `POST …/proposals` request over CDP `Fetch` and then continues it unchanged, or fails it with `ConnectionFailed`. No body is changed.
- AX names come from Chrome's accessibility tree over CDP. That is not a screen reader and not a person reading the Accessibility pane.
- The harness file was formatted with Prettier after the runs, and one `== null` became `(… ?? null) === null` for ESLint; no check changed meaning.
