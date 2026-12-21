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

## Check: could not run

The copy's server had started before the copy switched to this branch and
still ran card #794's code, so the page could not read its answer. The
restart control refused to restart it; the owner stopped it.

## Check: round 3 (the server runs this card's code)

The History tab loads. Checked with seeded runs and a real builder run in the demo project.

## Result

A History tab under Factory, How it builds: the last 30 days of builder runs, filters, counts per reason that open their runs, linked retries that say what let them go on, and `software-factory kobble history` for the same as JSON.

### Proof

It works as intended: all 10 promises proven.

1. **Promise:** History lists runs newest first and filters by card, step, reason and date range.
   - **Did:** Opened Factory, How it builds, History; filtered by card 723, step refactor, 16 to 19 December, and card 723 with Verification tooling.
   - **Mocked:** Earlier runs written into the demo project's run file with the product's own run recorder (made-up cards and notes, modelled on #723 and #672); the real builder made card #908.
   - **Saw:** Card 723 showed its 3 attempts; step refactor only the two runs with that step; the dates only 16 to 18 December ("Before" is exclusive); the last pair "No runs match these filters."
     ![History](factory/runs/issue-755-check3-history.png)
   - **Verdict:** Proven: each filter gave exactly the matching runs.
2. **Promise:** A summary counts affected runs and distinct cards per reason and opens the matching runs.
   - **Did:** Pressed "Tool or environment · 2 runs · 1 card".
   - **Mocked:** Earlier runs written into the demo project's run file with the product's own run recorder (made-up cards and notes, modelled on #723 and #672); the real builder made card #908.
   - **Saw:** The reason filter filled in and only #723's two stopped runs stayed.
     ![One reason](factory/runs/issue-755-check3-reason.png)
   - **Verdict:** Proven: the count matches the runs shown.
3. **Promise:** Runs and steps show their start, outcome and a short note; the card, attempt and worker can be traced.
   - **Did:** Read the runs on screen and the command's answer.
   - **Mocked:** Earlier runs written into the demo project's run file with the product's own run recorder (made-up cards and notes, modelled on #723 and #672); the real builder made card #908.
   - **Saw:** Each run shows card, attempt, start time and worker, each step its outcome and note. The command also gives run and step start and end, the run id, the earlier run's id and the project. The AI service's name is not kept, only the worker.
     ![History](factory/runs/issue-755-check3-history.png)
   - **Verdict:** Proven: all of it is readable; "worker/provider" is kept as the worker.
4. **Promise:** A retry shows why the earlier attempt waited or stopped, what let it go on, and which step recovered.
   - **Did:** Let the real builder take card #908, which had to ask for a wording; answered on the Factory page. Read the other retries.
   - **Mocked:** Earlier runs written into the demo project's run file with the product's own run recorder (made-up cards and notes, modelled on #723 and #672); the real builder made card #908.
   - **Saw:** #908 attempt 1 "Waiting for you", "Owner answered at …"; attempt 2 "Went on after the owner's answer", "Recovered: implement". The others read "when the pause ended", "once the missing tool worked again", "with an automatic retry", "Interrupted". The link jumps to the earlier attempt.
     ![The question](factory/runs/issue-755-check3-question.png)
     ![Interrupted then retried](factory/runs/issue-755-check3-interrupted.png)
   - **Verdict:** Proven: seen with a real answer and real retry, and with the seeded ones.
5. **Promise:** The stops modelled on #723 and #672 are two different reasons, and a repeated reason counts runs and cards differently.
   - **Did:** Read the summary and the two cards.
   - **Mocked:** Earlier runs written into the demo project's run file with the product's own run recorder (made-up cards and notes, modelled on #723 and #672); the real builder made card #908.
   - **Saw:** #723 "Tool or environment · 2 runs · 1 card", #672 "Verification tooling · 1 run · 1 card", with their notes, times and linked retries; #723 attempt 3 "Recovered: check-feature".
     ![Two reasons](factory/runs/issue-755-check3-after-restart.png)
   - **Verdict:** Proven: the two are told apart and the recurrence shows.
6. **Promise:** Owner decision, environment, proof tooling, missing proof, failed check, temporary wait, attempts exhausted, interrupted and unknown are told apart; only a real owner decision reads "Waiting for you".
   - **Did:** Read the summary and each stopped run.
   - **Mocked:** Earlier runs written into the demo project's run file with the product's own run recorder (made-up cards and notes, modelled on #723 and #672); the real builder made card #908.
   - **Saw:** Each had its own label. Only #908's question read "Waiting for you"; the pause read "Temporary wait", the failed check "Check failed", the older run "Unknown". #908's later real stop read "Proof missing".
     ![History](factory/runs/issue-755-check3-history.png)
   - **Verdict:** Proven: one "Waiting for you", the genuine question.
7. **Promise:** The history survives a restart, older runs included, and resume still works.
   - **Did:** Restarted the server with the restart control and compared the command's answer before and after; opened History again. #908 resumed after the answer.
   - **Mocked:** Earlier runs written into the demo project's run file with the product's own run recorder (made-up cards and notes, modelled on #723 and #672); the real builder made card #908.
   - **Saw:** The two answers were identical; the old-style run #640 still shows. #908's second attempt went on without repeating check-main.
     ![After restarts](factory/runs/issue-755-check3-after-restart.png)
     ![Older run](factory/runs/issue-755-check3-legacy.png)
   - **Verdict:** Proven: nothing changed across the restart.
8. **Promise:** Concurrent writers lose nothing, runs older than 30 days go, and records stay in their project.
   - **Did:** Ran 4 processes writing 5 runs each at once into the demo's run file; included a run from 1 October; switched to the Portal project.
   - **Mocked:** The writers are the test's own writer script, not four real builders.
   - **Saw:** All 20 runs were there; the October run (#41) was gone; Portal's History said "No runs match these filters."
     ![Other project](factory/runs/issue-755-check3-other-project.png)
   - **Verdict:** Proven: 20 of 20 kept, expiry and separation held.
9. **Promise:** Credential-shaped text is redacted on screen and in the command's answer, and the owner's answer text is not kept.
   - **Did:** Wrote notes holding a token, a password in an address, a GitHub key and a Bearer header; answered #908.
   - **Mocked:** Made-up secrets.
   - **Saw:** Screen and command show "[redacted]" for each; neither the secrets nor the answer's words are in the command's answer.
     ![Redacted](factory/runs/issue-755-check3-after-restart.png)
   - **Verdict:** Proven: none came through.
10. **Promise:** `software-factory kobble history` gives the same filtered history and counts as structured output.

- **Did:** Ran it in the demo project (with `--port`, as the copy needs), plain and with `--reason environment --since 2026-12-16 --limit 1`.
- **Saw:** JSON with the project, counts per reason and the runs; the filtered call gave #723 attempt 2 only.
- **Verdict:** Proven: it matches the screen.

### Fixed while checking

- The counts read "1 runs · 1 cards"; now "1 run · 1 card" (English, German, Italian).
- A retry after an interrupted run did not say the earlier attempt was interrupted; now it does (with a test).

### Journeys

1. **A card that asks the owner.** Made #908 in the demo project, moved #48 and #49 to Backlog, switched the builder on, answered the question on the Factory page, watched the retry in History, switched the builder off. #908 then stopped at its own feature check ("Proof missing") and is left so in the demo.
2. **Looking back.** Opened History, filtered, pressed a reason, followed "See the earlier attempt", checked a narrow screen (nothing overflows) and another project.
   ![Narrow screen](factory/runs/issue-755-check3-narrow.png)
3. **Restart.** Restarted the server and read the history again. The console had a few 500s from the project list while the server restarted, nothing else from History.

The History screens are not in the agreed prototype (there is none) and main had the tab already; they were not compared with main side by side.

### Later

- Step start and end times are in the command's answer but not on screen.
- Which AI service ran a step is not recorded.
- A redacted note reads `token==[redacted]` (doubled `=`), in code this card did not change.
- An interrupted step still says "Running" before "Interrupted" (as before this card).

### Try it

- **Open:** /build/flow

### Next step

- **Answer:** Ready to merge
- **Say:** The history, its filters, retries, restart and the history command were all seen working. It records which builder ran a card, not which AI service.

## Learnings

- A file several processes write: the server's conventions.
- A server older than the branch switch: the lessons page on servers in a reused copy.
- Suggestion for the factory core: before a check, restart (or say it cannot use) any server in the copy that started before the branch switch.
