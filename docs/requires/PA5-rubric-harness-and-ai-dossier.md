**PA\#5 — Harness and AI dossier · rubric** 

**CSC13008 · project assignment · teams of up to 3 · 5% of the course · 100 points** 

Due **Wednesday, December 23, 2026, 22:00**, together with your final build: the zip you hand in here is also the build your team demos in PA\#6. Since PA\#2 your team has built GradStudio with an assistant, inside a harness: a rules file the assistant reads, gates that run without you, and an AI-LOG.md . This milestone is the dossier on that harness: what it holds, what it caught, and what you changed after it caught something. The product is in the GradStudio final project brief; the harness is the one from session 2\. 

Most of what this rubric scores was made during the semester: the git history of your rules file, of your gate configuration and of AI-LOG.md . A dossier written in the last week can describe that history. It cannot create it. 

Use your assistant for the dossier too. What we mark is what the repository shows: whether the gates run, whether they can fail, and whether what you say about them can be found in the commits. 

**What you hand in** 

One zip of your team repository folder **including its hidden .git folder**. Leave out node\_modules and .env ; ship .env.example instead. Zip the folder itself: GitHub's Download ZIP and git archive leave .git out. Before you zip, tag the commit you submit: git tag final . At the repository root: 

the final build: front end and back end, as you will run it in PA\#6 

the project rules file your assistant reads: CLAUDE.md , AGENTS.md , .cursor/rules or .github/copilot-instructions.md 

the gate configuration: formatter, linter, test runner, the CI workflow under .github/workflows/ , and a pre-commit hook if you have one 

HARNESS.md — the sections listed below 

AI-LOG.md — one file for the whole project 

checks/gates-final.txt — the output of every gate command in HARNESS.md , run on the final commit in a fresh copy 

checks/ci-runs.png — your repository's Actions page, long enough to show runs from more than one milestone, including a red one 

SELF\_ASSESSMENT\_REPORT.md 

**What HARNESS.md must contain** 

1\. **Team**: full name and student ID of every member, and the parts of GradStudio each one worked on 

2\. **The gates**: one row per gate: what it checks, the tool, the command, where it runs (on save, pre-commit hook, CI), the commit that added it, and one run or commit where it went red 

3\. **How to run them**: from a fresh copy, the setup lines ( npm ci , the database, which variables from .env.example ), then the gate commands. One command per gate from the  
repository root, or one line per folder if the front end and the back end are separate. The link to your Actions page 

4\. **Rules file timeline**: one row per change to the rules file since it was created: date, commit, the line added, changed or removed, and what made you change it (an incident in section 5, an AI-LOG.md entry, or a team decision) 

5\. **Self-review**: at least three incidents where the assistant got something wrong in GradStudio: what it produced, which check caught it, the commit of the fix, and the rule you added afterwards, or why no rule was needed 

6\. **Human gates**: the steps you did not hand to the assistant: actions that cannot be undone with one command, and work you kept because you did not yet understand it. Who ran each, and where that is recorded 

7\. **What we would change**: one paragraph, the gate you would set up first on your next project, and why 

**What is scored** 

| \#  | Criterion  | Points |
| :---- | :---- | :---- |
| 1  | The rules file and how it changed  | 15 |
| 2  | Gates that run and can fail  | 25 |
| 3  | Self-review: what the harness caught  | 25 |
| 4  | AI-LOG.md for the whole project  | 20 |
| 5  | Human gates  | 10 |
| 6  | Commit history of the harness  | 5 |

We check out final in a fresh folder, follow How to run them, and run every gate command; our output is compared with checks/gates-final.txt . We read the history of the rules file, the gate configuration, the tests and AI-LOG.md ( git log \--follow \-p \-- \<file\> ), and we open every commit HARNESS.md names. We also keep the zips you handed in for PA\#2–PA\#4 and compare their AI-LOG.md with this one. Where HARNESS.md and the history disagree, the history counts. 

What your tests cover is scored in PA\#4. Here we score that the gates run, that each one can fail, and what they caught.  
**1\. The rules file and how it changed — 15 points** 

| Points  | What it looks like |
| ----- | :---- |
| 13–15  | Short enough to read in two minutes, and a stranger could follow it: the stack, the commands (the same ones as in HARNESS.md ), your conventions, and a never list about **this** product. For example: never commit .env ; never edit or skip a test to make it pass; never change the database schema outside a migration; never call the payment gateway outside its sandbox. Its history shows it changing during the semester, and at least two lines trace to an incident in Self-review or to an AI LOG.md entry, through the timeline. |
| 8–12  | Specific and current, but it has not changed since PA\#2, or no line can be traced to anything that happened. |
| 3–7  | Generic ("write clean code"), pasted from the slides or a template, or out of date: commands that no longer exist, a stack you no longer use. |
| 0–2  | Missing. |

**2\. Gates that run and can fail — 25 points** 

| Points  | What it looks like |
| ----- | :---- |
| 22–25  | A formatter check, a linter and the tests each run with one documented command, on the final commit, in a fresh copy, and pass, or HARNESS.md names exactly what fails and why. CI runs **the same commands** on every push, and checks/ci runs.png shows runs from more than one milestone, including at least one red run followed by the commit that turned it green. For every gate, The gates names a run or commit where it went red. |
| 15–21  | The local gates are all there and pass, but CI is missing, runs different commands, or never went red. Or CI works and one gate is missing (usually the formatter check). |
| 7–14  | Only one gate works (usually the tests), or the documented commands fail on a fresh copy and HARNESS.md does not say so. |
| 0–6  | No gate runs. |

A gate that cannot fail is not a gate. A gate **weakened to go green** drops this criterion one band: a test deleted or .skip ped, an assertion loosened, a lint rule switched off, an eslint disable comment, a CI step that can no longer fail. Weakening one with a reason is allowed: the reason goes in HARNESS.md or in the commit message of that change. Assistants do this when asked to "make the tests pass", so read the diff of every gate file. 

A type checker (TypeScript, or // @ts-check with tsc \--noEmit ) is welcome as an extra gate. It is not required. 

Check it yourselves before you hand in: clone your repository into a new folder, git checkout final , follow your own How to run them, and paste what the commands print into checks/gates-final.txt .  
**3\. Self-review: what the harness caught — 25 points** 

| Points  | What it looks like |
| ----- | :---- |
| 22–25  | At least three incidents from at least two milestones (PA\#2, PA\#3, PA\#4, the final build). Each says what the assistant produced, which check caught it (a gate, CI, a test, the browser at a width, DevTools, a teammate reading the diff), the commit of the fix, and the rule added afterwards (a row in the rules file timeline), or why no rule was needed. At least one was caught by an automated gate, not by reading. Every commit named exists and shows what the incident says. |
| 15–21  | Three incidents, but one has no commit, or the check that caught it is "we noticed", or all three come from one milestone. |
| 7–14  | One or two incidents, or incidents told in general terms ("the AI made mistakes with React state") that cannot be found in the history. |
| 0–6  | Missing, or contradicted by the history: a fix commit that does not exist, a rule that was never added. |

Good incidents are small and exact: "the assistant computed the deposit with toFixed and the API returned the string '540000.00' ; the booking test failed in CI; fixed in a1b2c3d ; rule added: money is an integer number of đồng". An incident where the assistant edited a check to make it pass, and the gate history caught it, is among the most useful you can report. 

**4\. AI-LOG.md for the whole project — 20 points** 

One file at the root, entries in the format of the template in Course documents. The lines we read first are **Changed** and **Rejected**. 

| Points  | What it looks like |
| ----- | :---- |
| 18–20  | Covers every milestone since PA\#2, entries dated and in order, each with the tool and the request. The entries you handed in with PA\#2–PA\#4 are still there and say the same thing; a correction is a new dated line, not an edit of the old entry. Changed and Rejected name concrete things we can find in the commits. The file's own history shows it growing during the semester, alongside the work. Every member has entries for the parts they worked on. |
| 11–17  | Complete and honest, but Changed/Rejected are thin in many entries ("fixed bugs"), or one milestone is missing. |
| 4–10  | Mostly written at the end (the file's history shows one or two commits in the last week), or several entries cannot be matched to any commit. |
| 0–3  | Missing, or earlier entries rewritten so the log no longer matches what you handed in before. |

We pick three entries and look for the commits they describe. Tool: none is a valid entry for work you did without an assistant. Declaring heavy use costs nothing; a log that does not match the history costs marks here, and questions in PA\#6.  
**5\. Human gates — 10 points** 

| Points  | What it looks like |
| ----- | :---- |
| 9–10  | Human gates lists the steps in GradStudio that cannot be undone with one command: for example resetting or migrating the database, pushing to main , sending a reminder to a real email address, a payment outside the gateway's sandbox. For each it says who ran it and where that is recorded: the commit author, a line in the never list, a hook or CI setting that stops the assistant. It names at least one piece of work the team chose not to delegate, and why, with the matching Tool: none or Rejected entry in AI-LOG.md . No secret has ever been committed, and .env.example lists the variables without values. |
| 5–8  | The list is there, but generic, or nothing in the repository backs it up. |
| 1–4  | The section only says "we reviewed everything"; or a secret is in the history, even if removed later. Change that key or password, say so in AI-LOG.md , and this criterion goes back to the band above. |
| 0  | Missing, or a live secret in the submitted folder. |

A secret is a key or password for a real service: a payment-gateway key, a mail password, a cloud database URL with its password. Values that only work on your own laptop do not count. 

**6\. Commit history of the harness — 5 points** 

| Points  | What it looks like |
| ----- | :---- |
| 5  | One commit per part of the harness: each change to the rules file, a gate or AI LOG.md is its own commit, made during the milestone it belongs to, with a message that says what changed and why. |
| 2–4  | Commits that mix several parts: harness changes buried in feature commits, messages that say only "update", or a milestone's harness changes bunched into its last evening. |
| 0–1  | The harness files appear in one or two commits in the last week, or no .git folder in the zip. |

A history split or rebuilt after the work was finished does not count as one commit per part; it scores at the level for commits that mix several parts. 

Commit dates and AI-LOG.md dates are checked against each other. Commit under the name of whoever did the work: set git config user.name and user.email on each member's machine. When a team asks for marks to be split, the history is the first thing we read. 

**How to submit** 

One zip file per team, submitted by one member, named after the student IDs **and the total you give yourselves**: \<StudentID1\>-\<StudentID2\>-\<StudentID3\>\_\<total\>.zip , IDs in ascending order — for example 24120001-24120042-24120117\_75.zip . A team of two has two IDs; a team of one, one.  
The zip must contain **SELF\_ASSESSMENT\_REPORT.md** : one row per criterion in this rubric, the marks you claim, and evidence pointing at a file, a section of HARNESS.md , a commit or a CI run — plus a short what we did not manage. The total in that table is the number in the file name. Template in Course documents on Classroom. 

A wrong file name costs no marks but delays your result — the grading script matches submissions to the class list by that name. 

Turn in from your \<StudentID\>@student.hcmus.edu.vn Google account. 

Resubmit as often as you like before the deadline; the last version is graded. **Late:** under 2 hours −20% of the total · 2–24 hours −50% · after 24 hours not accepted. The PA\#6 demo runs the commit you hand in here, so a late submission is also a late final build. 

**Honesty adjustment** 

Your self-assessment is compared with the mark you actually earn. The gap is your total − the mark , on the same 100-point scale. 

| Gap  | Adjustment |
| :---- | :---- |
| within ±10  | none — this is normal calibration |
| \+11 to \+20  | −3 |
| \+21 to \+30  | −6 |
| more than \+30  | −10 |
| −21 or worse  | −3 — read the rubric before you score yourselves down |
| no SELF\_ASSESSMENT\_REPORT.md  | −10, and the file-name total is ignored |

A criterion you claim with no evidence line counts as claimed-and-not-done for this comparison. The adjustment never takes a submission below 0\. 

**Converting to the course mark** 

PA\#5 is 5% of the course: mark / 100 × 5 . A team scoring 80 earns 4.0 of the 5 percentage points. Every member of the team receives the same mark, unless the team asks for the marks to be split (criterion 6). 

**Notes** 

Same team as PA\#4. A team that changes members tells the lecturer before it starts, not in the submission. 

Start HARNESS.md now, not in December. The rules file timeline and the incidents are much easier to write the day they happen, and the history this rubric reads is being made during PA\#3 and PA\#4. 

An honest dossier with two gates that bite scores higher than a long one with six gates that cannot fail.  
In PA\#6 each member answers questions on the team's code. Many of them start from this dossier: a commit it names, an incident, a line of the rules file. 

You may be asked to explain any line — including lines your assistant wrote. Explaining what a line does and how you checked it is enough; nobody will ask you to write it from memory.