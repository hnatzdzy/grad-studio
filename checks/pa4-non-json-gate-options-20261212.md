# Non-JSON contract examples under the strict PA#4 gate: options assessed (12 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-12T16-33-hang-assess-non-json-contract-gate-options.md`, commit `0f6b0906cd776462591ec84d61ff17a0ffc70769`. Prepared by Claude Code (Claude Opus 5.5) for Hằng. **This is an assessment, not a decision.** No gate, checker, runner, workflow, test, contract, seed or source file was changed. No exception was applied. Nothing was posted or sent.

Evidence folder: [`pa4-non-json-gate-options-20261212/`](pa4-non-json-gate-options-20261212/) (probe scripts, fixture, raw outputs, GitHub excerpts; see its `README.md`).

## Corrections (12 December 2026, after Codex's review)

Requested in `docs/brief/entries/pa4/2026-12-12T16-08-hang-correct-non-json-gate-assessment.md` (commit `9c30723684068e92036b8914faea7441be44741c`). The sentences below are corrected in place further down; the original wording is quoted here because this report is not yet in Git history. No probe result in `raw/` was changed.

**C1. A report with examples removed still passes the classifier.**
- Wrong (§1): "it fails closed on a missing report, a crash, a timeout, a stale or expired entry and a changed checker." Also §5, option 3: "It fails on a missing or invalid report, …", with no limit stated.
- Found by Codex, who loaded `raw/base/strict.json.txt` (6 examples), kept only `examples.filter(e => !e.ok)` (2), left the other fields and exit 1, and got PASS. That was Codex's run.
- Proved by Claude's reproduction in `pa4-non-json-gate-options-20261212/correction-20261212/` (`missing-report-probe.mjs`, `missing-report-results.json.txt`, `missing-report-stdout.txt`):

  | Report variant | Classifier |
  | --- | --- |
  | full (control) | PASS |
  | only the 2 failing examples (Codex's case) | PASS |
  | one passing JSON example removed | PASS |
  | failing examples only, with `endpoints` and `covered` emptied | PASS |
  | `covered` emptied, `endpoints` kept | FAIL |
  | no examples, `fails` 0, exit 0 | FAIL |

  The last two fail only because the report itself shows the gap (`endpoints` minus `covered`) or because the allowlist entries are unused.
- Replacement: the proof of concept fails on a missing or unparsable report, not on a well-formed report that lacks examples or coverage. It does not check the report against the contract. An independent check (every example of the contract file in the report; coverage from the README table) is a precondition before option 3 is considered. The classifier was not changed in this turn.

**C2. The PA#4 risk of option 1 was stated too firmly.**
- Wrong (§6): "PA#4 risk | None from the gate (markers run their own tool; mode unknown)". Also §6 "Gate change | None (merge rule exception only)", §5 option 1 "no gate is changed", and §7 "It changes no gate".
- Found by Codex's review (brief above).
- Proved by the sources: `PA4-rubric-express-back-end.md:144` does not name the checker mode, and nothing in the repository says which one the markers use (§2). The exception overrides `AGENTS.md` §7 "CI must be green", which is a change to the merge control.
- Replacement: keeping the course checker avoids a tool change, but it does not guarantee how marking is done or what it awards; the mode is unknown. Option 1 keeps the gate code and changes the merge policy through an exception. The recommendation stays option 1 tightened, as an assessment that the team has not approved.

**C3. The JSON value count was explained wrongly.**
- Wrong (§12): "It counts every literal leaf, including items past the first in a list, which the checker compares by name only, so it is an upper bound." The evidence README said the same.
- Found by Codex's review (brief above).
- Proved by the checker: `contract-check.mjs:222` calls `compare(exp[Math.min(i, exp.length - 1)], a, …, namesOnly || i >= exp.length)`. Only answer items **past the number of items the example shows** are compared by field name only. Every item the example shows is compared with its values.
- Why it is not an upper bound: a leaf is compared only when the answer has that field and enough list items. Strict also fails on notes that are not literal leaves (list-length differences at `:220`, `[]` against items at `:210`, an empty list at `:217`). So the count bounds neither side.
- Replacement: "about 1,392" is an approximate static count of literal value leaves written in the PA#4 answer examples. It is not the number of independent assertions, and not a proven number of errors that option 2 would stop blocking. The number itself is unchanged (`raw/strict-value-count.txt`).

## 1. Bottom line

**Recommended now (PA#4, due 16 December 22:00), not approved by the team: Vy's option 1, in a tighter form.** Keep the original checker, `--strict-values` and the CI job code exactly as they are. This keeps the gate code but changes the merge control: a recorded exception replaces "CI must be green" for two named failures. If the team wants to merge while the backend job is red, it records **one explicit, narrow, dated exception** for the two known examples only. The exception names the exact failure text, keeps every other check blocking, has a reviewer step that reads the detail lines, and ends at the PA#4 hand-in or at the course's answer, whichever comes first. Send the course question (§8) in parallel.

**Fallback (PA#5, or earlier if the course confirms that a non-JSON example compares the status only):** a report classifier around the unchanged strict checker (option 3 below). The probe shows that it keeps every strict JSON value check blocking. It refuses anything that is not one of the two approved examples, and it fails on a missing or unreadable report, a crash, a timeout, a stale or expired entry and a changed checker. It does **not** yet check independently that the report contains every example and the endpoint coverage: a well-formed report with examples removed still passes (Correction C1). That check must exist before option 3 is considered. It is a gate-policy change, it touches Vy's runner, and it contradicts the current wording of `calendar.md` line 33. So it needs a team decision first.

**Not recommended: option 2** (default mode as the blocking gate). Value differences would stop blocking. As a rough indication of how much the examples pin down, a static count finds about 1,392 literal value leaves in 173 of the 175 PA#4 answer examples, 85 of them `error.code`. This is a count of literals in the contract, not of independent assertions or of errors proven to slip through (Correction C3). On non-JSON answers it adds nothing that strict mode lacks.

## 2. What the sources say

Read directly at HEAD `a05d6192` (the brief's commit `0f6b090` plus one later brief commit; no code difference). Checker SHA-256 `e50c242f…a34`, README `cb2edbfa…5a3`, identical on `main` `1ace55b`, #84 `1a01e62`, #91 `66302b9` and the calendar branch `af941c69`.

| Source | What it says (short quote) | Kind |
| --- | --- | --- |
| `docs/requires/contract-check-README.md:54` | the answer block has "the JSON body — or no body at all, for an answer that is not JSON (a PDF, a CSV); then only the status is compared" | stated |
| README `:76` | values "are not compared by default … `--strict-values` turns them into FAILs" | stated |
| `docs/requires/contract-check.mjs:557–563` | a body in the answer block is parsed as JSON (`:560`, otherwise a FAIL); with no body, any non-empty answer text becomes the note "the example shows no body, the answer has …" (`:563`) | code |
| checker `:566–567` | strict: every note except `/stand-in/` is a failure | code |
| checker `:361` | `content-type` is read into `got.type` and never compared; answer-block headers are parsed (`:374–377`) and never compared | code |
| checker `:563`, `:569` | the note prints the first 60 characters of the body (binary bytes included) to stdout | code |
| `PA4-rubric-express-back-end.md:153` | 14–15 points: "every example gets the answer it shows: status code and field names" | stated |
| PA4 rubric `:144` | "We send every example in docs/api/ …" (the mode is not named) | not stated |
| `PA3-rubric-react-front-end.md:135` | "values that differ are listed for us to read, not counted" (PA#3 marking) | stated, PA#3 only |
| `PA5-rubric-harness-and-ai-dossier.md:75` | gates "pass, or HARNESS.md names exactly what fails and why" | stated |
| PA5 rubric `:80` | weakening "a CI step that can no longer fail" drops a band; "Weakening one with a reason is allowed: the reason goes in HARNESS.md or in the commit message" | stated |
| Milestones `:14–15`, PA4 rubric `:5`, PA5 rubric `:5` | PA#4 due Wed 16 December 22:00; PA#5 due Wed 23 December 22:00 | stated |

Interpretation, not stated anywhere: under strict values, a bodyless example of a non-JSON answer can pass only if the answer is empty. That contradicts README line 54. The strict flag itself is the team's choice: `b131dce` (Vy, 2026-12-08) hard-codes `--strict-values` in `checks/run-server-contract.mjs:95`.

**Unknown:** whether the markers run `--strict-values` for PA#4. Nothing in the repository answers it, and Vy's message also says it is unconfirmed.

### Where the checker is called (local vs CI)

- `checks/run-server-contract.mjs:86–101`: PA#4, one fresh seed and Express per file, **always strict**, no option to turn it off. CI job `backend`, step *PA4 Express contracts…* (`.github/workflows/ci.yml:86–95`).
- `checks/run-mock-contract.mjs:11,25`: PA#3 mock; accepts an optional `--strict-values`, and CI does **not** pass it (`ci.yml:39`). So CI runs PA#3 in default mode and PA#4 in strict mode.
- `main` (`1ace55b`) has no `backend` job and no strict runner; both arrive with the #84 line (`b131dce` via #80). After #84 merges, every PR into `main` runs the red backend job.
- Documentation drift (not edited): the `HARNESS.md` §2 row *Contract check* does not mention the PA#4 strict job. `BACKEND.md` "Contract targets" does.

## 3. Real scope on GitHub (read 12 December, ~15:40 +07)

| Head | CI run | Server tests | PA#4 contract (strict) |
| --- | --- | --- | --- |
| #84 `1a01e62` (Draft) | 48737320667 | 680/680 | 13/14 files; FAIL only `gallery.md:443` |
| #91 `66302b9` | 48822202596 | 699/699 | 14/15 files; FAIL only `gallery.md:443` |
| `vy/booking-calendar-export` `af941c69` (no PR) | 48835518171 | 687/687 | 13/15 files; FAIL `calendar.md:35` and `gallery.md:443` |

Excerpts: `github/*-backend-excerpt.txt`. A static scan of each ref (`probe/list-bodyless.mjs`, output `raw/bodyless-examples.txt`, which prints the answer fence line: 448 for the request at 443, 40 for 35) finds exactly **one bodyless answer per resource**: the JPEG preview, plus the ICS export on the calendar branch. No other non-JSON example exists.

- **JPEG** `gallery.md:443`: `GET /api/previews/ph-GS-1020-001`, answer `200`, `Content-Type: image/jpeg`, `Cache-Control: private, no-store`, no body. Bytes and headers are asserted by `server/test/S5-upload.test.js:385–391` (`deepEqual` bytes, `content-type image/jpeg`) and `:154–160`.
- **ICS** `calendar.md:35` (`af941c69`): answer `200`, `text/calendar; charset=utf-8`, `Content-Disposition`, `Cache-Control`, `X-Content-Type-Options`, no body. It is **UTF-8 text, not binary bytes**, but it fails through the same branch: the checker reads every answer with `r.text()` (`:360`), so text or bytes make no difference. CI note: `value: the example shows no body, the answer has BEGIN:VCALENDAR VERSION:2.0 PRODID:-//GradStudio//Booking Ca`. Content is asserted by `server/test/booking-calendar.test.js:75–102`: exact content type, disposition, cache, nosniff, `BEGIN:VCALENDAR`, events, UTC instants, UID, DTSTAMP. Further cases cover status, escaping and folding.
- `calendar.md:33` already says: "The original strict checker may still report its known nonempty-body failure; retain and report that result **without an adapter or exclusion**." Option 3 would contradict this sentence, which Vy owns.
- **Branch protection (read-only):** `GET …/branches/main/protection` → 404; `…/rulesets` → `[]`; `…/rules/branches/main` → `[]`; `…/branches/main` → `"protected": false`. This account has pull/push/triage, not admin. So nothing technical blocks a merge with a red job, and nothing technical stops a mistaken merge either. The rule "CI must be green" (`AGENTS.md` §7) is kept by agreement only. `HARNESS.md` §4 still records the 4 December "403 Upgrade" answer. The API now answers under `hnatzdzy/grad-studio`.
- Team position on record: Vy, #84 comment 7626378887 (11 Dec): "Giữ Draft và chưa merge khi ca binary gallery.md:443 còn chặn; không thay checker/gate." The adapter that gave 196/196 rewrote the checker in memory (`checks/contract-check-compat.mjs`). It was removed at Vy's request in `e90ef2b8`, and that result is not used here.

## 4. Probe: what the checker catches, and what strict adds

Isolated: a 127-line `node:http` fixture (no database, gateway, Docker or npm package) and a minimal contract with two JSON examples, the JPEG and ICS examples (written like the real ones) and a 401 example. The course checker file runs unchanged from `docs/requires/`, with its SHA-256 checked before running. Each scenario starts a **fresh fixture process** on a random `127.0.0.1` port for the default run and another for the strict run. Fixture-level domain assertions model the S5 and calendar HTTP tests. 28 scenarios plus 11 classifier-only controls; 56 fixture processes started, 0 left alive. Node v22.20.0. Raw stdout, stderr, JSON and exit code for every run are in `raw/<scenario>/`.

Columns: course checker default mode; course checker `--strict-values`; option-3 classifier on the strict report; domain assertions (JPEG / ICS).

| Scenario | Default | Strict | Classifier | Domain |
| --- | --- | --- | --- | --- |
| base: everything as written | PASS | FAIL (`:33`, `:46`) | PASS | PASS / PASS |
| json-amount: deposit 54000 | PASS (note) | FAIL | FAIL | n/a |
| json-missing: field absent | FAIL | FAIL | FAIL | n/a |
| json-extra: extra field | FAIL | FAIL | FAIL | n/a |
| json-status: 202 not 200 | FAIL | FAIL | FAIL | n/a |
| perm-200: other customer gets the booking | FAIL | FAIL | FAIL | n/a |
| perm-code: 403 with code `NOT_FOUND` | PASS (note) | FAIL | FAIL | n/a |
| json-html / json-text instead of JSON | FAIL | FAIL | FAIL | n/a |
| json-wrong-ctype: right JSON as `text/html` | PASS | (only `:33`, `:46`) | PASS | n/a |
| jpeg-404 | FAIL | FAIL, **same examples as base** | FAIL | FAIL |
| jpeg-empty: 200, no bytes | PASS | **`:33` passes** | FAIL | FAIL |
| jpeg-html: 200 `text/html` page | PASS | FAIL, same as base | FAIL | FAIL |
| jpeg-json: 200 JSON | PASS | FAIL, same as base | FAIL | FAIL |
| jpeg-other-bytes | PASS | FAIL, same as base | PASS | FAIL |
| jpeg-wrong-ctype: right bytes, octet-stream | PASS | FAIL, same as base | PASS | FAIL |
| ics-404 | FAIL | FAIL, same as base | FAIL | FAIL |
| ics-empty | PASS | **`:46` passes** | FAIL | FAIL |
| ics-json | PASS | FAIL, same as base | FAIL | FAIL |
| ics-wrong-content: wrong DTSTART | PASS | FAIL, same as base | PASS | FAIL |
| ics-wrong-ctype: `text/plain` | PASS | FAIL, same as base | PASS | FAIL |
| ics-body-example: ICS written as the example body | FAIL "answer block's body is not JSON" | FAIL | FAIL | n/a |
| extra-pdf: new bodyless PDF example | PASS | FAIL | FAIL (not allow-listed) | n/a |
| stale-edit: approved example edited | PASS | FAIL | FAIL (stale) | n/a |
| json-declared: approved example now says JSON | PASS | FAIL | FAIL (stale) | n/a |
| checker timeout 3 s on a hanging preview | FAIL | FAIL | FAIL | n/a |
| checker killed by the driver after 8 s | exit null, SIGTERM | same | FAIL (signal, no report) | n/a |
| checker cannot run (no `docs/api`) | exit 2 | exit 2 | FAIL (exit 2, no report) | n/a |

Classifier-only controls on the base strict report, each FAIL as required: approval expired (today 2026-12-17), no approval recorded, more entries than the cap, another checker fingerprint, wrong first-bytes signature, entry claiming a JSON type, report missing, `fails` tampered to 0 with exit 0, one unexplained extra FAIL line, exit 2 with a report, a signal.

### Findings

1. **Checker limits (both modes):** it never compares `Content-Type` or any header (json-wrong-ctype passes everywhere). It cannot express a non-JSON body in an example, because any answer body is parsed as JSON (ics-body-example fails in both modes). For a bodyless example it learns only "status" plus "empty or not". These limits are the checker's own, not the strict flag's.
2. **What strict adds is real for JSON:** json-amount and perm-code (a wrong amount, a wrong error code) pass the default mode and fail only under strict.
3. **What strict does for non-JSON answers is a single bit, inverted:** every non-empty answer fails, correct or not, and an **empty** image or calendar is the only way to pass. A real regression (jpeg-404, jpeg-html, ics-json) gives the same failing-example list as the correct server. Only the detail line differs (`status: …` or different note bytes). While these two examples stay red, the strict exit code and the list of failing files carry no information about them.
4. **What only an HTTP/domain test sees:** other bytes, wrong media type, wrong ICS content, and empty bodies under default mode. In the repository, S5 and the calendar tests assert exactly these. They pass in all three CI runs above, and they belong to the same `backend` job (*Server tests* step, which fails the job independently).
5. **Log exposure:** under every option the checker prints 60 characters of the body. CI logs already contain raw JPEG bytes and the ICS header. The calendar contract exports no personal data, and the preview is a seed image, so the exposure is low. The classifier prints only a length and a SHA-256 prefix, but the checker's own stdout still shows the bytes.

### A mistake in the probe itself

The first classifier matched allowlist entries by file plus method and path. The base control failed: the 401 example without a token has the same label (`GET /api/bookings/GS-1020/calendar`) as the approved 200 one. The real `calendar.md` has three examples with that label. The classifier was changed to bind an entry to the SHA-256 of the exact request and answer blocks, and the probe was run again from scratch. The failed attempt is kept in `attempt-1-label-only/`.

## 5. The options

### Option 1 (Vy): keep strict and CI red; team-approved merge exception

- **Fidelity:** the checker, runner and CI code are not changed, and the red result is reported, not hidden. The merge control does change: the team overrides "CI must be green" for two named failures, so this is a policy change, not "no change". It matches PA#5 `:75` ("names exactly what fails and why") if HARNESS records it.
- **Still blocks automatically:** nothing new in the PA#4 contract step, since it is already red. *Server tests*, `gates` (format, lint, PA#3 contract, build) still block.
- **New failures:** detected **only by a person reading the log**. Finding 3 shows that reading the file or example names is not enough: the reviewer must read the detail line of each FAIL. In CI the summary line also changes (`13/14` vs `13/15`, the count of failing examples), which helps but is not an automated stop.
- **Branch protection:** none exists (§3), so it does not block the merge. The exception is purely a team agreement and must be recorded as an override of `AGENTS.md` §7 "CI must be green" (the header of `AGENTS.md` says an override is recorded in `AI-LOG.md`).
- **Cost:** documents only. **Rollback:** stop granting it.

### Option 2 (Vy): default mode blocking, strict as a stored report

- **Loses automatic blocking for:** JSON value differences (the probe shows a wrong amount and a wrong error code passing default mode). As a static, approximate indication: on `a05d6192` the answer examples write about 1,392 literal value leaves in 173 of 175 PA#4 answer examples, 85 of them `error.code` (on `af941c69`: 1,400 in 177 of 180, 89 codes; `raw/strict-value-count.txt`, see the evidence README). This is not the number of independent assertions, nor of regressions proven to slip through. Examples: amounts (540,000 vs 54,000), status strings (`Chờ cọc 30%`), error codes (`FORBIDDEN` vs `NOT_FOUND`), list lengths shown without `…`.
- **Are they covered elsewhere?** Partly, and not proven. Many rules have named server tests (R3 amounts, S4 codes…), but nobody has mapped the 1,392 values to tests. This assessment does **not** claim the tests replace them.
- **Non-JSON:** default mode passes empty, HTML, JSON and wrong bytes for both examples (probe). It gains nothing over strict there; the HTTP tests still do all the work.
- **PA#5 risk:** a strict step that can no longer fail is what rubric `:80` calls weakening. It is allowed only with a written reason, and it still loses value blocking for every resource to fix two examples.

### Option 3 (new): unchanged strict checker plus a narrow report classifier

The probe (`probe/classify-report.mjs`, about 190 lines) shows a gate that reads the strict JSON report and passes only when each failure is:

- an allow-listed example: file, method, path and the SHA-256 of its exact request and answer blocks;
- declaring the approved non-JSON media type, with no body;
- failing with status equal to the example, no other problem and exactly one note, the body note;
- carrying first bytes that look like the declared type: JPEG `FF D8 FF … JFIF`, ICS `BEGIN:VCALENDAR VERSION:2.0`;
- backed by an approval reference that is present and not expired;
- checked by the pinned checker fingerprint.

It fails on a missing or unparsable report, exit ≠ 0/1, a signal, `fails` not equal to the failing examples, an unused or stale entry, an allow-listed example that suddenly passes (empty body), or more entries than the cap.

**Limit found after review (Correction C1):** the proof of concept trusts the report's own list of examples and endpoints. It does not compare them with the examples in `docs/api/` or with the endpoint table. A report that keeps only the two failing examples, or drops a passing JSON example, or also empties `endpoints` and `covered`, still passes (`correction-20261212/`). Before option 3 is considered, it needs an independent check that every example of the contract file (file and line, as the checker numbers them) is in the report and that coverage is read from the README table, not from the report.

- **Gate policy change:** the PA#4 step's verdict would come from "checker report + reviewed allowlist" instead of the checker's exit code. It narrows strict for two examples; it does not relax JSON.
- **Still blocks:** everything strict blocks except the two approved notes, **provided the report is complete** (C1). It also catches empty, HTML or JSON masquerade, which raw strict (empty) and default (all three) do not.
- **Does not check:** media-type header, exact bytes, ICS content. These stay with S5 and the calendar tests, which must remain required in the same job.
- **Risks:** it is a wrapper (a layer that can weaken the gate if the allowlist grows). The cap, expiry and hash binding limit this, but a reviewer must still approve each entry. It contradicts `calendar.md:33` and Vy's 11 December restoration decision. It edits Vy's runner (`checks/run-server-contract.mjs`, `checks/contract-execution.mjs`) and needs its own red-then-green tests. The note's 60-character window is a weak signature, not validation.

### Rejected outright (with evidence)

- **Modifying the checker in memory** (the `29d84483` adapter): changes course-tool semantics; withdrawn by Vy (`e90ef2b8`).
- **Writing the ICS text or bytes as the example body:** FAIL in both modes (`raw/ics-body-example/`).
- **Excluding `gallery.md` or `calendar.md`, or `continue-on-error` on the strict step:** hides every other failure in those files or in all files. PA#5 `:80`.
- **Hard-coding an expected total or file count** (e.g. "13/14 is green"): finding 3 shows that a wrong 404 image keeps the same count.
- **Making the image or calendar answer JSON:** `AGENTS.md` §6 requires an image content type for stored files, and the calendar contract requires `text/calendar`.

## 6. Comparison

| | Option 1 tightened | Option 2 | Option 3 classifier |
| --- | --- | --- | --- |
| Fidelity to course sources | Highest: checker and README untouched, red reported as is | Uses the checker's documented default; drops a team-chosen stricter check | Checker untouched; implements README `:54` for two examples through a team layer |
| Failures still blocked automatically | All server tests and gates; the contract step gives no new signal while red | Status, field names, non-JSON-ness of JSON answers; **not JSON values** | Everything strict blocks except the two approved notes, plus empty/HTML/JSON masquerade, if the report is complete (the PoC does not check this, C1) |
| Gate change | Gate code unchanged; merge policy changes (a recorded exception to "CI must be green") | CI and runner change, mode downgrade | Runner change, new allowlist file |
| PA#4 risk | Keeping the course checker avoids a tool change, but it does not guarantee how the markers run it or what they award; the marking mode is unknown | Same uncertainty; plus the risk of missing a value regression before hand-in | Same uncertainty; plus implementation risk in 4 days |
| PA#5 risk | Low if HARNESS names it (`:75`) | Weakening per `:80` unless justified | Must be justified as a narrowing; graders may read it as weakening |
| Complexity | Low (docs, reviewer checklist) | Low to medium | Medium (module, tests, allowlist, docs) |
| Ownership | Vy (lead, runner and calendar owner) + one other member approve | Vy | Vy (runner); allowlist entries per resource owner (Hằng: gallery, Vy: calendar) |
| Rollback | Stop the exception | Revert one commit | Revert one commit; an expired entry fails closed by itself |
| Work before 16 Dec | About 1 hour of docs plus sending the question | A few hours plus review | About a day with tests and review, on Vy's queue |

## 7. Recommendation

- **Now (an assessment; not approved by the team):** option 1 tightened (§9 A). It keeps the checker and CI code unchanged, though it changes the merge policy through the exception; the work fits before 16 December, and it matches Vy's lean and Vy's 11 December "no checker/gate change". Its weakness, manual detection, is bounded: two known lines, and the reviewer step in §9 reads their detail text.
- **Fallback:** option 3, if the course answers that README `:54` is the intended behaviour, or if the team wants an automated "only the known failures" verdict for PA#5. Prefer it to option 2 because it keeps strict JSON blocking.
- **Not chosen:** option 2 (loses value blocking everywhere for two examples) and the rejected list in §5.

## 8. Question for the course (draft, not sent)

Who sends it is the team's choice (Vy as lead, or Hằng). It extends the 11 December draft in `checks/pa4-binary-checker-decision-20261211.md` with the ICS case and a minimal reproduction.

> Kính gửi thầy/cô và trợ giảng môn CSC13008,
>
> Nhóm GradStudio (23120192, 23120193, 23120201) xin hỏi về `contract-check.mjs` (SHA-256 `e50c242f…a34`) với câu trả lời không phải JSON.
>
> README dòng 54 ghi: ví dụ của câu trả lời không phải JSON có thể không có body, "then only the status is compared". Trong mã, dòng 563 thêm ghi chú "the example shows no body, the answer has …" khi server trả nội dung, và dòng 566 biến ghi chú thành FAIL khi chạy `--strict-values`.
>
> Ví dụ tối giản (server trả đúng 200 và đúng nội dung):
>
> ```http
> GET /api/previews/ph-GS-1020-001
> Authorization: Bearer {{token:linh}}
> ```
>
> ```http
> HTTP/1.1 200 OK
> Content-Type: image/jpeg
> ```
>
> Chế độ mặc định: PASS. Với `--strict-values`: FAIL `value: the example shows no body, the answer has <byte ảnh>`. Nhóm gặp đúng trường hợp này với ảnh JPEG và với file lịch `text/calendar` (.ics). Nhóm có test HTTP riêng kiểm byte và header của hai câu trả lời này.
>
> Nhóm xin thầy/cô cho biết: khi chấm PA#4, lớp có chạy `--strict-values` không? Nếu có, ví dụ không phải JSON nên viết thế nào để đúng ý công cụ? Nhóm chưa sửa công cụ, contract hay API.
>
> Nhóm xin cảm ơn thầy/cô.

## 9. If the team approves later: plan only (nothing here was applied)

### A. Option 1 tightened (recommended now)

1. **Decision record (Vy + one other member).** One AI-LOG entry file, or `Tool: none`, by the person who decides, in their own branch. It names the override of `AGENTS.md` §7 for the backend job and the scope:
   - `gallery.md` `GET /api/previews/ph-GS-1020-001`, plus `calendar.md` `GET /api/bookings/GS-1020/calendar` once that PR exists;
   - failure text exactly `value: the example shows no body, the answer has …`, with the status equal to the example;
   - every other line PASS, *Server tests* all pass, no missing endpoint.

   The exception ends at the PA#4 hand-in, or at the course's answer if that comes first. Commit: `Record the temporary merge exception for the two non-JSON contract examples`.
2. **HARNESS / BACKEND text (Vy).** A dated `HARNESS.md` §3 row and a line in `BACKEND.md` *Not done* (already there for the JPEG; add the ICS case when its PR opens). Commit: `Document the non-JSON strict contract failures and the reviewer check`. `npm run check` before the commit.
3. **Reviewer step for each PR merged under it.** Quote the CI run id. Paste the `PA#4 RESULT … FAIL` lines and their detail lines, and confirm that they are exactly the allowed ones with the allowed text (not `status:`). Paste the server test count. This lives in the PR comment, not in code.
4. **Rollback:** any extra FAIL, a `status:` line on either example, a red *Server tests* step or an expired date means no merge under the exception.

### B. Option 3 (fallback): order of commits, each with `npm run check`

1. Brief (requester).
2. Red tests `checks/contract-classifier.test.mjs`, the probe cases above made into `node:test` (Vy). `Add failing tests for the strict-report classifier of non-JSON examples`.
3. `checks/contract-classifier.mjs` plus `checks/contract-allowlist.json` with zero entries (Vy). `Classify strict contract reports against a reviewed non-JSON allowlist`.
4. Wire into `run-server-contract.mjs`/`contract-execution.mjs`, keeping the raw report and stdout and the artifact upload (Vy). `Gate PA4 contracts on the classified strict report`.
5. One allowlist entry per resource, each committed by its owner with the approval reference: Hằng for gallery, Vy for calendar.
6. HARNESS row with the reason (PA#5 `:80`), and AI-LOG entries.

Required checks: `node --test checks/*.test.mjs`, `npm run check`, a full `run-server-contract.mjs` on a fresh `_test` database, and CI on the exact SHA. **Rollback:** revert step 4, or empty the allowlist (it fails closed).

## 10. Decisions that need someone other than the assistant

- **Hằng:** whether to propose option 1 tightened to Vy, and whether Hằng or Vy sends §8.
- **Vy (lead, owner of the runner, CI and `calendar.md`):** grant or refuse the exception; any change to the runner, CI or `calendar.md:33`.
- **The whole team:** an override of `AGENTS.md` §7 "CI must be green"; switching to option 2 or 3 for PA#5.
- **AI-LOG:** this turn is recorded as a separate entry file under `docs/ai-log/entries/pa4/` (`AGENTS.md` §8). `AI-LOG.md` itself is not edited in a feature branch. A team decision gets its own entry by the person who makes it.

## 11. What this means for Hằng's part

- **Code:** #84 `1a01e62` already serves the image. Server tests 680/680, gates green, PA#4 contract 13/14 with only `gallery.md:443`. The local tree `a05d6192` differs from it only in `checks/`, briefs and AI-LOG entries.
- **No more product code is needed for the JPEG case.** The red backend job comes from the checker branch, not from a wrong image. S5 asserts bytes and headers.
- **Merging #84 still depends on:** Vy's review, and either a team exception (option 1) or a course answer / gate change. Until then the backend CI is **FAIL** and must be reported as FAIL. It is not "everything passed".
- **The ICS case is Vy's** (`vy/booking-calendar-export`, no PR yet). It inherits the JPEG failure and adds its own.
- **Independent of this decision:** Hằng's manual checks on the open web (screen reader, real zoom, cross-browser and touch, native date/time focus, sandbox payment). The gate choice does not change them.

## 12. Limits of this assessment

- The probe uses a fixture, not Express or PostgreSQL. It shows checker and classifier behaviour, not the real server's. The real-server facts come from the CI logs read above, not from a new local run.
- No server suite, contract runner, Docker or database was run in this turn. The manual-test web (mock on 3001, preview on 4173) was not touched. The probe used random ports and stopped its own processes.
- The value count is an approximate static count of literal leaves in the answer examples, not of assertions or of lost blocks (Correction C3). It is not an upper or a lower bound of what strict compares in a run.
- How markers run the checker is unknown. No statement here predicts a mark.

## 13. Reproduce

```sh
# from checks/pa4-non-json-gate-options-20261212/ (Node 22; no install, no database)
node probe/run-probe.mjs --out raw            # 28 scenarios + 11 controls; raw/summary.json.txt
node probe/count-strict-values.mjs a05d6192 ../..
node probe/classify-report.mjs --report raw/base/strict.json.txt --repo probe/fixture-repo \
  --allowlist probe/allowlist.json --checker ../../docs/requires/contract-check.mjs --exit 1 --today 2026-12-12
```
