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
