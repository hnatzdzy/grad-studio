# AI-LOG and brief entries: one file per entry (from PA#4)

From PA#4 an entry of `AI-LOG.md` or `brief.md` is **a file of its own**. Two branches that each add an entry add two different files, so Git and GitHub never report a conflict, and nobody has to merge `main` into a branch only because of a log. `AI-LOG.md` and `brief.md` at the root are built from these files and **are only rebuilt when we hand in** (see the checklist below).

The rule is in `AGENTS.md` §8. The decision and its reason are in `HARNESS.md` §1.

## Where the files go

| What | Folder |
| --- | --- |
| AI-LOG entry of PA#4 or PA#5 | `docs/ai-log/entries/pa4/` or `docs/ai-log/entries/pa5/` |
| Brief entry of PA#4 or PA#5 | `docs/brief/entries/pa4/` or `docs/brief/entries/pa5/` |
| Entries of PA#1, PA#2, PA#3 | stay where they are, inside `AI-LOG.md` and `brief.md`. Do not move or edit them |

Only entries written **after** the pull request that introduced this folder was merged use the folders.

## Writing an entry

1. Take the time from the clock, never from memory.
   - Git Bash: `date +"%Y-%m-%dT%H-%M"`
   - PowerShell: `Get-Date -Format "yyyy-MM-ddTHH-mm"`
2. Create the file: `<that time>-<your first name>-<short-task>.md`, lower case, letters, digits and `-` only. Example: `2026-12-05T09-30-vy-server-skeleton.md`.
3. The first line is the heading, with the same date and time as the file name, and **no entry number**:
   `### 2026-12-05 09:30 — Vy — Server skeleton`
4. The rest is the entry, with the lines in the template at the top of `AI-LOG.md`. A brief entry is the heading, the `Tool:` line and the quoted prompt, as before.
5. Commit the file **in the same branch as the work, the same day**. For a brief entry, commit it before the work it orders.

## What we never do

- Never edit `AI-LOG.md` or `brief.md` in a feature pull request. The reviewer looks at the list of changed files: if either file is there and the pull request is not the rebuild pull request, ask for it to be removed.
- Never type anything between the two marker lines (`<!-- ai-log:pa4:start -->` … `<!-- ai-log:pa4:end -->`). The next build replaces it.
- Never edit another member's entry file. To correct it, add a line `- **Update (<date>):** …` to that file, as for any entry. The entry's own text stays as it was.
- Never delete an entry file to hide a mistake. A mistake is corrected by a dated line.
- Never rename a file after it was merged; the time in its name is part of the evidence.

## Mistakes this setup can cause, and what prevents each

| Mistake | Why it can happen | What prevents it |
| --- | --- | --- |
| `AI-LOG.md` is out of date or has no PA#4 entries on the day we hand in | the rebuild is done once, at the end | The checklist below, and `npm run logs:check` must pass. Put the rebuild on the submission checklist of `docs/team/KE-HOACH.md` |
| Someone writes straight into `AI-LOG.md`, so there are two places and conflicts return | old habit, or an assistant that read an old rule | `AGENTS.md` §8 says so; the reviewer checks the changed files; every task prompt names the folder |
| An entry is only in `AI-LOG.md` outside the markers | typed after the cut-over | The build leaves text outside the markers alone, so such an entry is not lost; move it into a file before the rebuild |
| Wrong time in a file name, so the order is wrong | typed by hand | Take it from the clock (step 1). The script refuses a heading whose date and time differ from the file name. The commit date remains the evidence |
| Two entries with the same heading, or a conflict marker left in a file | careless merge | The script refuses both and writes nothing |
| The build drops or reorders an entry | a bug in the script | `docs/ai-log/build.test.mjs` (15 tests, run by `npm test`). It replaces only the text between the markers and refuses to write if anything is wrong |
| A big commit at the end makes the log look written late | the rebuild is one commit | Every entry file has its own commit and date. The rebuild commit says "built from the entries, no new text". `HARNESS.md` explains this |
| Windows line endings corrupt the build | `core.autocrlf` on a Windows machine | The script reads both line endings and writes `\n`, like the rest of the repository |
| An open pull request of the old kind adds to `AI-LOG.md` after the cut-over | it was started before this rule | Its author merges `main`, moves the new entry into a file, and removes the lines from `AI-LOG.md`, in one commit |

## Before we hand in (the rebuild)

Do this on `main`, after the last feature pull request is merged, in a branch `<name>/rebuild-logs`:

1. `git switch main` and `git pull`; make sure no task is still open.
2. `npm run logs:build`.
3. `npm run logs:check` must print "match the entry files".
4. Count: the number of files in `docs/ai-log/entries/pa4/` and `pa5/` equals the number of `###` headings between the markers of `AI-LOG.md` (the same for `brief.md`).
5. Open `AI-LOG.md` and read the PA#4 and PA#5 parts; check the order and that three entries you pick name commits that exist.
6. `git diff` shows only the lines between the markers. Commit: "Rebuild AI-LOG.md and brief.md from the entries (no new text)".
7. Another member reviews the pull request; merge with a merge commit; tag; run `npm run logs:check` once more on the tag.

The command `npm run logs:build` changes nothing outside the markers, and `npm run logs:check` changes nothing at all.

## Rules moved from AGENTS.md: AI-LOG.md and brief.md

Moved here word for word from `AGENTS.md` on 20 December 2026, when the rules file was cut to a two-minute read for PA#5 (see `HARNESS.md`, *Rules file timeline*). A reference to "AGENTS.md §n" in an older document means the section of the same number below.

### Former AGENTS.md §8. AI-LOG.md

One `AI-LOG.md` for the whole project, with a `## PA#n` heading per milestone. Add an entry **the same day** the work is done, in the same branch as the code. From PA#4 the entry is **a file of its own** (see below). Template at the top of `AI-LOG.md`. Each entry has:

- **Who / Tool**: the team member and the exact tool and model (`Claude Code, Claude Opus 5.5`), or `Tool: none`.
- **Request**: what was asked, verbatim or a pointer into `brief.md`.
- **Changed**: files and commit ids. Specific: never "fixed some CSS".
- **Rejected**: what the assistant proposed that we did not keep, and why.
- **Checks**: what the assistant ran vs. what a human checked (widths, W3C, Accessibility pane, test names, mock modes, curl).
- When the assistant got something wrong: **what was wrong, which check caught it, what we told it.**

**One file per entry (from PA#4).** Three people add entries on separate branches, and a line added to the end of one shared file conflicts on every merge. So an entry of `AI-LOG.md` is its own file in `docs/ai-log/entries/pa4/` (`pa5/` for PA#5), and an entry of `brief.md` is its own file in `docs/brief/entries/pa4/`. The name is `<YYYY-MM-DD>T<HH>-<MM>-<first name>-<task>.md`, with the time **read from the clock**, never typed from memory. Two branches then add two different files and never conflict.

- Do not edit `AI-LOG.md` or `brief.md` in a feature branch. A pull request that changes either file, other than the rebuild below, is sent back by its reviewer.
- `AI-LOG.md` and `brief.md` at the root are built from the files with `npm run logs:build` **only when we hand in**; `npm run logs:check` must then pass. Never type between the `<!-- … -->` marker lines; the build replaces it. The steps, the mistakes to avoid and the hand-in checklist are in `docs/ai-log/README.md`.
- Entries of PA#1 to PA#3 stay in `AI-LOG.md` and `brief.md`; do not move or retitle them.
- Fill only the `pending` lines of your own entry. To correct an entry, add a dated line `- **Update (<date>):** …` to its file; never rewrite or delete the entry.

**Entry headings carry no number and have the time.** Head every new entry `### <YYYY-MM-DD HH:MM> — <name> — <task>`, for example `### 2026-12-05 09:30 — Vy — Server skeleton`, with the same date and time as the file name. Entries already merged into `main` keep their numbers; do not renumber or retitle them. Point to an entry by its date and task, or by a commit id, never by a number alone.

Never invent an entry, an error, or a check. An entry that contradicts the code or history scores 0.

When you are an assistant finishing a task, **end your reply with a draft AI-LOG entry**, written as the text of its entry file (heading with the time, file name from the clock), for the human to correct and commit. Never append it to `AI-LOG.md`.
