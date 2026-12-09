### 2026-12-10 00:02 — Hằng — Merge Vy's PA4 upload-directory workflow locally

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:**
  - The brief is `docs/brief/entries/pa4/2026-12-09T23-56-hang-ci-upload-integration.md`, committed in `d614155`.
  - Hằng approved a local merge of exactly `2f6631a112d0393ed54eb250e3a0831ffecb1e81` with `--no-ff --no-commit`, keeping `BACKEND.md` and this entry outside the merge index.
  - #86 is not integrated in this turn.
- **Git state:**
  - Before the merge: branch `hang/pa4-staff-gallery-api`, HEAD `d614155`, empty index, no `MERGE_HEAD`, only `client/dist/` untracked.
  - `git fetch`; `git ls-remote` shows `refs/heads/vy/ci-pa4-uploads` at `2f6631a`, the approved target. `9a251cf` is an ancestor of both the target and HEAD.
  - `9a251cf..2f6631a` is two commits (`6eb01ff`, `2f6631a`) and three files: `.github/workflows/ci.yml` and Vy's brief and AI-LOG entries.
  - The merge had no conflicts. `MERGE_HEAD` is `2f6631a`. The index holds exactly those three files, each blob identical to the target.
  - Not committed or pushed. `BACKEND.md` (modified) and this entry (new) are unstaged; `client/dist/` is untouched.
- **Workflow review (read, not run):**
  - The PA4 step sets `UPLOAD_DIR: ${{ runner.temp }}/gradstudio-pa4-uploads` and runs `mkdir -p "$UPLOAD_DIR"` before the runner.
  - `checks/run-server-contract.mjs` reads it through `loadConfig()`, resets and seeds with `uploadDir` for each file, and starts Express with `fork`, which inherits the environment, so the server reads the same folder.
  - Unchanged: fresh seed and Express per file, `--strict-values`, no `--only` filter, the JSON report uploaded when not cancelled. The checker and the gallery binary example are not touched.
- **Changed (`BACKEND.md`, unstaged):** only the `UPLOAD_DIR` in CI row of *Not done*: configured locally by the merge, not verified in CI until the tree is published and run; Vy's check was a narrow diagnostic on `9a251cf`.
- **Checks run by the assistant in this turn:**
  - `npm run check`: passed.
  - `git diff --check` and `git diff --cached --check`: no output.
  - Blob comparison of the three staged files against `2f6631a`: identical.
  - Not run: DB reset, server suite, PA4 runner, browser. No Linux environment was used and no image was pulled.
- **Historical results, not rerun:** 619/619 and PA4 13/14 (Claude, `checks/admin-booking-integration-20261209.md`); Vy's staff-jobs upload diagnostic on Linux (her entry `2026-12-09T23-51-vy-ci-pa4-uploads.md`). No GitHub Actions run covers this tree.
- **Still open:** CI on the integrated tree; `gallery.md:442` binary-body checker limit; legacy extras (Yến); #86.

- **Update (2026-12-10 00:06 Asia/Saigon, Codex review):** Codex verified HEAD d614155, MERGE_HEAD 2f6631a, no unresolved entries, and exactly three staged paths identical to the approved target. The common baseline 9a251cf is an ancestor of both parents. Source review confirms the runner seeds with config.uploadDir and the forked contract host inherits the environment and reloads that same configuration; the full resource loop, strict values and report upload are preserved. Codex independently ran npm run check and staged/unstaged diff checks, all passing. No DB reset, server/contract/browser suite, Linux run, commit or push during review. Integrated GitHub Actions success remains unverified.
- **Update (2026-12-10 00:09 Asia/Saigon, Codex commit):** Following user approval, Codex reran npm run check successfully and committed exactly the three reviewed incoming files as merge 268f26074be9c02f12a442b66e348fe2f8f4426d. Its parents are d614155caf4b43e2c3a3509a480eb9117d997276 and 2f6631a112d0393ed54eb250e3a0831ffecb1e81. Source-blob comparison and staged diff checks passed. Updated the BACKEND.md status from an uncommitted merge to this real merge hash, keeping the statement that integrated CI is unverified. BACKEND.md and this entry stayed outside the merge commit. No push or GitHub PR merge was performed.
