# Binary preview example `gallery.md:443` under the strict checker: decision packet (11 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-11T10-26-hang-complete-remaining-pa4-verification.md` (commit `01944cf`), §4. Prepared by Claude Code (Claude Opus 5.5) for Hằng. **Nothing here is a decision.** The checker, the runner, the API, the contract and the strict option are unchanged. No exception was granted, no message was sent. As of 11 December 2026 10:34 +07, no new decision from the team or the course was found in the PR threads read for this turn (#77, #84, #88, #89, #90).

## The example

`docs/api/gallery.md` (blob `3a60fa2d1e02cfb13d50fb2221794c1e3ee73798` at `01944cf`; file SHA-256 `f4c1070941c9f6feec3cc3e28dccd3fa95e78cdbc7da0ddfcc7ecaa0c223c978`), lines 441–453:

````
Linh's own preview. The status is checked; the bytes and headers are checked by the HTTP test:

```http
GET /api/previews/ph-GS-1020-001 HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/jpeg
Cache-Control: private, no-store
```
````

The sentence and the bodyless answer block date from `99049bd` (2026-11-27, *Draft gallery selection and photo receipt API contract*). The fence opens at line 443 (the request is line 444); older reports called it `:416`, `:442`. The line moves when the file grows.

## What checks the bytes and headers

| Check | Where | What it asserts |
| --- | --- | --- |
| `S5 the owner and the shoot or edit assignee read it; others get 404, Admin 403, no token 401` | `server/test/S5-upload.test.js:385` | for Linh and Tuấn: status 200, bytes `deepEqual` the seeded real JPEG, `content-type` `image/jpeg`; Mai 404, Admin 403, no token 401 |
| upload-then-read case | `server/test/S5-upload.test.js:154–159` | the bytes read back equal the upload, and `cache-control` is `private, no-store` |
| `S5 a token in the query string is not accepted` | `server/test/S5-upload.test.js` (same describe) | not served as an image without the header token |
| GS-1024 walk-through (this turn, offline) | `checks/pa4-remaining-verification-20261211/walkthrough/flow.json` | Linh's uploaded preview answers 200, an `image/` type and the same byte length; no token 401, customer2 404; still served after a restart without seed (`after-restart.json`) |

These ran in the full local suite on tree `6b80fd3` (`checks/pa4-integration-20261211/server-full.tap`; that run is FAIL 679/680 for an unrelated R7 Admin case) and in CI on `7d945ff` (server 652/652).

## The strict result

- Local, tree `6b80fd3`: `node checks/run-server-contract.mjs` → `checks/pa4-integration-20261211/pa4-contract.txt` lines 181–182 and 290: `FAIL gallery.md:443 GET /api/previews/ph-GS-1020-001 200`, `value: the example shows no body, the answer has <JPEG bytes>`, `PA#4 ALL FILES: 13/14 files passed; 1 failing example(s)`. JSON: `pa4-contract-results.json` (`ok: false`, `problems: []`, one note).
- CI on published `7d945ff`: runs `48585957060` and `48585949551`, job *backend*, step *PA4 Express contracts with fresh seed and server per file*, 174/175 examples, 13/14 files, only this example (as recorded in `BACKEND.md` and the integration report; the run logs were not re-read in this turn).
- The status (200) matches; **the only failing item is the note** that the answer has a body.

## The two texts that disagree

The course checker is `docs/requires/contract-check.mjs` (SHA-256 `e50c242f1f99c6547d46adc4eee08f39c27d26f7bf3244a5cdfa032a2b441a34`, blob `803f58abdf04ede92f99e18641ecb3816690a004`) with `docs/requires/contract-check-README.md` (SHA-256 `cb2edbfa510abe303e69e9113531af8024a2e8b4001e4884a06331b2c3ea45a3`), both added unchanged in `84b9c79` (*Add the teacher's contract-check tool and its README as received*).

1. **README, line 54:** “The answer block: `HTTP/1.1 <status> <text>`, the headers, a blank line, then the JSON body — **or no body at all, for an answer that is not JSON (a PDF, a CSV); then only the status is compared.**”
2. **Code, lines 563 and 566–567:** when the answer block has no body and the answer has text, it pushes the **note** `the example shows no body, the answer has …`; with `--strict-values`, every note except those matching `/stand-in/` becomes a value failure, and the example fails. So under strict values a binary answer with a bodyless example cannot pass, which the README says should compare the status only.

Our runner (`checks/run-server-contract.mjs:88–96`) passes `--strict-values` for every PA#4 file; that was the team's choice for the gate, not a course instruction. The rubric's criterion 1 asks that “every example gets the answer it shows: status code and field names”; it does not say whether markers use `--strict-values`.

## Reproduce (test database only)

```sh
# Express stopped; DATABASE_URL = the disposable *_test database; random JWT_SECRET and VNP_HASH_SECRET,
# VNP_TMN_CODE=CONTRACTCHECK, APP_NOW=2026-10-23T14:00, absolute temporary UPLOAD_DIR (as CI does)
node checks/run-server-contract.mjs --only gallery.md --output <tmp>/gallery.json
# expected (README): PASS, status 200 compared only
# actual (code):     FAIL gallery.md:443 … value: the example shows no body, the answer has <bytes>
# same command without --strict-values (the course tool alone, fresh seed and Express):
node docs/requires/contract-check.mjs --base http://localhost:3001 --only gallery.md
# → PASS with a note line (values are notes by default)
```

The second command was not run in this turn; it follows from lines 566–567 (without `STRICT`, notes never fail).

## Options for the team (not chosen here)

1. Ask the course which behaviour the marking run uses for a non-JSON answer with a bodyless example under `--strict-values`, and keep the gate red until there is an answer. (The draft below.)
2. Keep `--strict-values` and record the known red example in `BACKEND.md` *Not done* with this explanation, so the self-assessment does not claim criterion 1 at full marks on this point until the answer arrives.

Not proposed, per the brief: turning the gate off, changing the image to JSON, editing the checker or the runner, or granting ourselves an exception.

## Draft to the course (for Hằng or Vy to send; not sent)

> Kính gửi thầy/cô và trợ giảng môn CSC13008,
>
> Nhóm GradStudio (23120192, 23120193, 23120201) xin hỏi về `contract-check.mjs` khi chạy với `--strict-values` cho một câu trả lời không phải JSON.
>
> - Công cụ: `contract-check.mjs` nhận từ lớp (SHA-256 `e50c242f…a34`), README kèm theo (SHA-256 `cb2edbfa…5a3`).
> - Ví dụ: `docs/api/gallery.md` dòng 443, `GET /api/previews/ph-GS-1020-001`, khối trả lời chỉ có `HTTP/1.1 200 OK` và header `Content-Type: image/jpeg`, không có body. Server trả 200, `image/jpeg`, đúng các byte của ảnh (đã có test HTTP kiểm byte và header).
> - README dòng 54 ghi: khối trả lời không có body cho câu trả lời không phải JSON (PDF, CSV) thì *chỉ so status*.
> - Mã nguồn dòng 563 ghi chú “the example shows no body, the answer has …”, và dòng 566 biến mọi ghi chú thành lỗi khi có `--strict-values`, nên ví dụ này FAIL (`value: the example shows no body, the answer has <bytes ảnh>`), dù status khớp.
> - Tái hiện: seed mới, Express mới, `node contract-check.mjs --only gallery.md --strict-values` → FAIL; bỏ `--strict-values` → PASS kèm một dòng note.
>
> Nhóm xin thầy/cô xác nhận giúp: khi chấm PA#4, ví dụ trả ảnh nhị phân có khối trả lời không body sẽ được so như README (chỉ status) hay như mã nguồn ở chế độ strict? Nếu cần, nhóm nên viết ví dụ ảnh theo cách nào để đúng ý công cụ? Nhóm chưa sửa công cụ, contract hay API.
>
> Nhóm xin cảm ơn thầy/cô.
