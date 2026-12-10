# #86 focus guard (4d2495d): harness and evidence

Evidence for the brief `docs/brief/entries/pa4/2026-12-10T22-18-hang-review-admin-focus-guard-pr86.md`. Report: [`../pr86-focus-guard-review-20261210.md`](../pr86-focus-guard-review-20261210.md).

Every run used the **trial tree** `91f37b7c03beccaa58af0f90232caddc2f35bad8`: HEAD `4867f11` (with #77 merged) plus #86 at `4d2495d`. The tree was computed with `git merge-tree` and exported outside the repo. Nothing was merged in the repository.

## Files

- `focus-guard-review.browser.mjs`: a copy of `../yen-legacy-focus-review/admin-focus-review.browser.mjs` (SHA-256 `141fef8b…`). It adds the run `guard`, which covers the eight required cases.
  - Its runs `main`, `text-200` and `extra` and their checks are unchanged.
  - The diff against the copied file is +228 −4. The 4 changed lines are the header, the usage line, `RUNS` and the run dispatch.
  - SHA-256 at the final runs: `052c1ecf2ca404d5eb40cb05edd771eaa561b7a833974bf8d3a920e402152b33`. It was formatted with Prettier and linted before any run, and not edited after.
- `results/guard/`, `results/main/`, `results/text-200/`, `results/extra/`: one fresh seed each.
- `baseline-harness/`: `../pr86-accessibility/admin-po36-a11y.browser.mjs`, unchanged, run with `--out` here.

The earlier evidence in `../yen-legacy-focus-review/` and `../pr86-accessibility/results/` was not touched.

Each folder has `results.json`, `probes/`, `ax/`, `shots/`, `html/*.html.txt`, `network.json` and `w3c.json`. The `html/*.html.txt` documents are byte for byte. Their only trailing whitespace is the app's own, on line 12. `guard` also writes `probes/<case>-hold.json`, which holds the hold stage, Express's status, the release call and the focus during the hold.

## Run

As in `../yen-legacy-focus-review/README.md`: build the tree under review to a temp folder, then do these steps for each run, one at a time:

1. Stop Express and seed afresh with `checks/pr86-accessibility/setup.mjs`.
2. Start Express on :3001 with a random secret, no gateway or SMTP, `APP_NOW=2026-10-23T14:00` and a temp `UPLOAD_DIR`.
3. Run:

```sh
node checks/pr86-focus-guard-review/focus-guard-review.browser.mjs --run guard \
  --build <abs temp build> --out checks/pr86-focus-guard-review/results/guard \
  --vnu <abs vnu.jar> --java <java 17 or later>
```

Repeat with `--run main`, `--run text-200` and `--run extra`. Then run `npx prettier --write "checks/pr86-focus-guard-review/**/*.json"`.

## `guard`

The run covers 360 and 1280 px, Chrome font size 16 px, for **Gửi đề xuất vào chat** and **Tạo booking**:

- **wait:** Enter, then nothing.
- **moved:** Enter, then a mouse click in **Tìm khách hàng** and "Li" typed. At 360 px, **Chọn hội thoại** is clicked first to open the list. After the answer arrives, "nh" is typed without another click.

How the POST is held:

- It is held with CDP `Fetch` at the **response** stage, so Express has already answered. Its status is recorded: 201 in every case.
- The answer is then released unchanged with `Fetch.continueResponse`.

Customer steps use the customer API, not the customer UI: Hoa's invalidating request and the acceptances of Hoa, Linh, Bảo and Phúc. The two extra proposals on `conv-first-reply` and `conv-reschedule-offer` are Thảo's API calls.
