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
