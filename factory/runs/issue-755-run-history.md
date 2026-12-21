# #755 See 30 days of factory stops, retries, and recoveries

Card: https://github.com/danielplan/software-factory-core/issues/755

## Reach

The run record, the History route and tab, and the owner's `kobble` command already existed on main (0.16.1).
This card adds attempts, what let a retry go on, a clickable reason summary, and `kobble history`.

## Done

- `run-history.ts`: `attempt`, `waitedFor`, `proceededBy`, `project`.
- Page: attempt, link to the earlier attempt, reason summary opens its runs, "Waiting for you" only for `owner-decision`.
- `kobble history` (JSON, owner token read).
- Tests: `factory-run-history.test.ts`, `kobble-command.test.ts`.

## Refactor review

Read the diff against its callers (History route, page, `kobble history`). Responsibilities are where they belong (derivation in `run-history.ts`, display in the page, the command only passes filters through). Files are within size limits; no library or duplicated rule to replace. No change made.

## Later

- No provider/agent name is recorded per run (only the worker copy).

## Check: change list (round 1)

The History page, the reason summary, the retry links, the `kobble history` command, restart, retention and redaction all work in the running copy (seeded runs modelled on #723 and #672 in the demo project's `build-runs.json`; screenshots `issue-755-*.png`). One promise fails:

1. **Concurrent workers lose records and crash** (promise: "Preserve history across restart and concurrent workers"; the card's check: "Simulate concurrent completions").
   - Steps: four `node` processes at once, each making 40 `BuildRun`s (begin, end, finish) on different cards in the same runs file (`BuildRun` from `packages/server/src/extensions/factory/builder/build-runs.ts`).
   - Happened: three of the four died with `ENOENT: rename 'conc-test.json.pending' -> 'conc-test.json'` (`saveRuns`, line ~119: every writer uses the same `.pending` name), and the file held 42 of 160 runs, two never finished (read-modify-write with no lock: the last writer's snapshot wins).
   - Change: make the write safe across processes: a lock around read-modify-write in `BuildRun.save` / `recordRunResponse` (for example an exclusive lock file with a short wait and stale-lock cleanup), and a `.pending` name that is unique per writer. Add a test that runs several writers at once (separate processes) and expects every run and no crash.

## Change list round 1: done

- `run-lock.ts`: a lock folder beside the runs file (stale after 10 s), taken around every read-modify-write in `build-runs.ts`; each writer has its own `.pending` name.
- Test `several processes writing at once keep every run` (4 processes, 100 runs): fails without the lock, passes with it.
- "Went on once the missing tool worked again" is now said only when the retry did not stop or fail again.

## Check: round 2

Concurrent writers fixed: four processes, 160 of 160 runs, no crash; a stale lock is taken over. History page rechecked (`issue-755-final-history.png`): #723 attempt 2 now says "automatic retry". All promises proven.

## Result

### Proof

Not proven: promises 1, 2, 3, 4, 5, 6, 7, 8, 9 and 10.

The server this check was given runs another card's older code, so nothing of this card could be seen working on 2026-12-21 (about 21:30 local). The History tab says "The factory answered something this page cannot read" (`factory/runs/issue-755-proof-real-runs.png`): the page is this branch's, the server's answer has no `project`, `attempt`, `waitedFor` or `proceededBy`. The copy was switched from `factory/issue-794-build-2` to this branch at 21:27:26, the server's code predates that, and the restart control answers `503 The requested product is not owned by this check` for `server` (twice) while it restarts `dashboard`. The earlier rounds' screenshots (`issue-755-final-history.png` and others) show the feature on a server running this branch; since then the merge from main changed one unrelated line under `packages/server` (`not-proven.ts`). They are not counted as this check's proof. The two related test files pass (9 of 9).

1. **Promise:** History lists runs in time order and can be filtered by card, step, reason and date range.
   - **Did:** Opened Factory, How it builds, History.
   - **Saw:** The filters, then the error instead of the list.
   - **Verdict:** Not proven: the server is not this card's.
   - **Look at:** The History list and its filters.
   - **Try it:** Open Factory, then How it builds, then History, and filter by one card.
   - **Should see:** Only that card's runs, newest first.
2. **Promise:** A summary counts runs and cards per reason and opens the matching runs.
   - **Did:** The same tab.
   - **Saw:** No summary, only the error.
   - **Verdict:** Not proven: the server is not this card's.
   - **Look at:** The reason counts above the list.
   - **Try it:** Press one of the counts.
   - **Should see:** Only the runs with that reason.
3. **Promise:** Each run shows step start and end, outcome and a short note.
   - **Did:** The same tab.
   - **Saw:** No runs.
   - **Verdict:** Not proven: the server is not this card's.
   - **Look at:** One run in the list.
   - **Try it:** Read its steps.
   - **Should see:** Each step with how it ended and, when it stopped, why.
4. **Promise:** A retry says why the attempt before it stopped, what let it go on, its attempt number and which step recovered.
   - **Did:** The same tab.
   - **Saw:** No runs.
   - **Verdict:** Not proven: the server is not this card's.
   - **Look at:** A card that was tried twice.
   - **Try it:** Open History and find its second attempt.
   - **Should see:** The earlier reason, what let it go on, and a link to the earlier attempt.
5. **Promise:** The stops modelled on #723 and #672 show two different reasons, and a repeated reason counts runs and cards differently.
   - **Did:** Nothing on screen; the server is not this card's.
   - **Saw:** Nothing of it.
   - **Verdict:** Not proven: not seen in this check.
   - **Look at:** The reason counts after two cards stopped differently.
   - **Try it:** Compare the counts for "Tool or environment" and "Verification tooling".
   - **Should see:** Separate counts, each with its own runs and cards.
6. **Promise:** Only a real owner decision reads "Waiting for you"; a pause and a failed check do not.
   - **Did:** The same tab.
   - **Saw:** No runs.
   - **Verdict:** Not proven: the server is not this card's.
   - **Look at:** The reason on each stopped run.
   - **Try it:** Compare a run that asked a question with a paused one.
   - **Should see:** "Waiting for you" only on the question.
7. **Promise:** The history is still readable after a restart, older runs included.
   - **Did:** Asked the restart control to restart the server.
   - **Saw:** `503`, not owned by this check.
   - **Verdict:** Not proven: the server could not be restarted.
   - **Look at:** History after Kobble restarts.
   - **Try it:** Restart Kobble and open History again.
   - **Should see:** The same runs.
8. **Promise:** Concurrent workers lose no records, runs older than 30 days go, and records stay with their project.
   - **Did:** Ran the history tests.
   - **Saw:** They pass; nothing seen on screen.
   - **Verdict:** Not proven: tests are no proof of what a person sees.
   - **Look at:** History while two builders work.
   - **Try it:** Let two cards build at once, then open History.
   - **Should see:** Both cards' runs.
9. **Promise:** Credential-shaped text is redacted on screen and in the command's answer, and the owner's answer text is not kept.
   - **Did:** Nothing on screen; the server is not this card's.
   - **Saw:** Nothing of it.
   - **Verdict:** Not proven: not seen in this check.
   - **Look at:** A failed step's note that held a token.
   - **Try it:** Read it in History.
   - **Should see:** "[redacted]" in place of the token.
10. **Promise:** `software-factory kobble history` gives the same filtered history and counts as structured output.
    - **Did:** Ran it from this branch against the copy's server with `--limit 1`.
    - **Saw:** JSON with counts per reason, answered by the old server without this card's fields.
    - **Verdict:** Not proven: the server is not this card's.
    - **Look at:** The command's answer.
    - **Try it:** Run `npx software-factory kobble history` in the project.
    - **Should see:** The runs and counts the History tab shows.

### Journeys

1. Factory, How it builds, History: the error above; the console showed no errors. The demo's runs (#908 to #910) and the switched-on builder were left by the other card's server; nothing was created or changed there.

### Noticed

- A check's products can keep running an earlier card's code after the copy switches branch, and the restart control then refuses the server.
- A redacted note reads `token==[redacted]`, with the separator doubled (`run-diagnostic.ts`, unchanged by this card).
- Runs record the working copy, not which AI provider ran a step.
