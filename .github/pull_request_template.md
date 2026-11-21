## What changed

<!-- One task per PR. Feature (F1–F11) and what it does now. -->

## Checklist

- [ ] Branch is `<name>/<task>`; commits are under my own name, one part per commit, messages say what changed
- [ ] `docs/api/` updated **in an earlier commit** if this PR adds or changes an endpoint
- [ ] `npm run check` passes locally; CI is green
- [ ] Front end: tried at 360 / 768 / 1280 px and with mock modes `slow`, `error`, `empty`
- [ ] Back end: contract examples pass; failure case of each rule touched is tested
- [ ] `AI-LOG.md` entry added (Changed, Rejected, what went wrong → which check caught it)
- [ ] `brief.md` has the prompt I gave the assistant, if I used one
- [ ] If CI went red on this branch, a row was added to `HARNESS.md` §3

## How the reviewer can check it

<!-- Account to sign in with, route to open, mock mode, curl command, test name. -->
