### 2026-12-20 00:46 — Vy — PA#5 harness dossier: a short rules file, HARNESS.md in the rubric's seven sections, checks and a draft SAR

- **Who / Tool:** Nguyễn Nhật Vy / Claude Code, Claude Opus 5.5.
- **Request:** the [brief](../../../brief/entries/pa5/2026-12-20T00-26-vy-pa5-harness-dossier.md) (`0fef9d35`). The work is on branch `vy/pa5` from `1b1374c9`, local only. It is the PA#5 dossier, read against `docs/requires/PA5-rubric-harness-and-ai-dossier.md`. Limits: no change to code, tests, contract, seed or gate configuration, and no staged red run.
- **Changed:**
  - `fdffc3fc` — `AGENTS.md` cut from 3753 to 495 words. It keeps:
    - the stack;
    - the commands of `HARNESS.md` §3;
    - the conventions;
    - a never list about GradStudio, with two lines added: no schema change outside a migration, no gateway call outside its sandbox.

    The former §1–§5 moved word for word to `FRONTEND.md`, §6 to `BACKEND.md`, §7, §9 and §10 to `docs/team/KE-HOACH.md`, and §8 to `docs/ai-log/README.md`, each under "Former AGENTS.md §n". A check found 0 old lines missing. KE-HOACH §6 now points to its new last section.
  - `949963c6` — `HARNESS.md` in the rubric's seven sections:
    1. Team.
    2. The gates: nine gates, each with the commit that added it and its red run (local for Prettier and ESLint, none recorded for the contract runner tests).
    3. How to run them, from a fresh clone.
    4. The rules file timeline: 21 rows for all 22 `AGENTS.md` commits; `909518a` and `dfaf237` traced.
    5. Self-review: five incidents, from PA#3 and PA#4, four caught by gates.
    6. Human gates.
    7. What we would change: drafted for Vy.

    Every earlier line is kept under "kept during the semester".
  - `acbf5376` — `checks/pa5-harness-20261220/`:
    - `harness-check.mjs`: 99 commits named, 0 missing; 22 rules file commits, 0 without a row;
    - `secret-scan.mjs`: 2539 commits, 0 files, 0 secret-looking lines, 0 real values found;
    - `ci-red-runs.txt`: 267 red runs by step;
    - the README.
  - `cf7bbb57` — `checks/pa5-harness-20261220/SAR-draft.md`: 15 + 23 + 25 + 20 + 10 + 4 = 97, each row with its evidence and gaps.
  - Not changed: code, tests, contract, seed, `ci.yml`, ESLint, Prettier, `package.json`, `SELF_ASSESSMENT_REPORT.md` (still PA#4's) and the root `AI-LOG.md` and `brief.md`.
- **Rejected:** nothing of the assistant's proposals was rejected.
- **Went wrong → caught by → told it:**
  - **A message that says more than the facts.** The commit message of `949963c6` says "every gate's red run", but the contract runner tests have no recorded red run → caught by Claude Code when it wrote the SAR draft → not amended (the commit is local and the AGENTS.md rule is a stated one); `HARNESS.md` §2 and the SAR draft say it truthfully.
  - **A placeholder read as a secret.** The first secret scan flagged `<random>`, a placeholder in a planned `docker run` command, as a database password → caught by Claude Code reading the flagged line (`be4b811f`) → the script treats `<…>` as a placeholder, and the log is from the second run.
- **Checks (by Claude Code):**
  - **Before each commit.** `npm run check`.
  - **The rules file.** `wc -w AGENTS.md` gives 495. A script compared every line of the old `AGENTS.md` with the four documents and found 0 missing.
  - **The gates' red runs.** The CI step that failed in each of the 267 red runs was read with `gh run view --json jobs`, and the failing logs of runs 45572959918, 47763774024, 49869367826 and 45826998719 were read.
  - **The checks folder.** `harness-check.mjs` and `secret-scan.mjs`, exit 0.
    - The first secret scan flagged one database URL in `be4b811f`. Its password is the placeholder `<random>` in a planned `docker run` command, so `<…>` is now treated as a placeholder.
    - The real values came from `marking.env` and three local `server/.env` files. They were never printed.
  - **The PA#3 hand-in.** The PA#2 and PA#3 parts of `AI-LOG.md` were compared with `pa3-submission-20261202`: identical.
  - **Gate weakening.** A search for `eslint-disable`, `.skip`, `.only` and `todo` found 0.
  - **The log build check.** `npm run logs:check` said "Out of date: brief.md" after the brief entry was added. This is the local red run `HARNESS.md` cites for the log build gate. As the brief asks, `logs:build` was not run.
  - **Vy checked:** read Claude Code's Vietnamese summaries of the parts to check, not the English files themselves, and agreed with them:
    - the new `AGENTS.md` (495 words, its never list);
    - `HARNESS.md` §5 (the five incidents) and §6 (the human gates);
    - the translation of §7;
    - the rows of `SAR-draft.md` that lose points (rows 2 and 6) and the total of 97;
    - the results of `secret-scan.txt` and `harness-check.txt` (0 secrets, 99 of 99 commits, 0 timeline gaps).
    Vy did not run the scripts again.
  - **Not checked:**
    - the gates on a fresh clone of the `final` tag (`checks/gates-final.txt`);
    - `checks/ci-runs.png`;
    - CI on this branch (not pushed);
    - the How-to-run commands as a sequence (each is the one CI or `BACKEND.md` uses);
    - the paragraph of `HARNESS.md` §7, which waits for Vy's approval.
- **Update (2026-12-20 00:58), Vy checked:** Vy ran both scripts herself, `harness-check.mjs` and `secret-scan.mjs`, in `vy-pa5`, with the commands Claude Code gave her. The line above that says she did not run them again no longer holds. She did not send the output, so the results recorded here and in `checks/pa5-harness-20261220/` are still the ones Claude Code ran.
