# #694 One session at a time in a working copy

Card: https://github.com/danielplan/software-factory-core/issues/694

## The agreed plan

- Starting Kobble a second time on a project says it is already running, and where.
- A working copy takes one session at a time, even if an old Kobble is still closing. The next one waits.
- A card built before, whose work is all on main and has no new request, goes to Done without a session.
- Cards taken again also get the short "does main already fix it?" look, including at work merged from
  older pull requests. This look still uses a short session.

## Plan and checks

| Promise                                           | Check                                                        |
| ------------------------------------------------- | ------------------------------------------------------------ |
| second Kobble declines, says where                | `server/test/second-kobble.test.ts`                          |
| one session a copy and a card, across two Kobbles | `server/test/one-session.test.ts`                            |
| finished card goes to Done, no session            | `server/test/take-step.test.ts`, `core/test/on-main.test.ts` |
| retaken card gets the look                        | `server/test/main-check-step.test.ts`                        |

## Reach

- `keepRunning` / `running.json`: read by the `kobble` command and the hub's tidying (unchanged for them).
- Copies another Kobble claims are not emptied (`idle-copies.ts`); trying a bug out claims its copy.
- `BuildCopy` gained `workOnMain`.

## Done

- `app/start.ts`, `bin/run-factory.ts`, `owner/running.ts`: the startup guard.
- `builder/claims.ts`: claims on card and copy, taken by `jobs.ts` for the whole job.
- `builder/take-guards.ts` with `core/src/copies/on-main.ts`; `builder/main-check.ts` for retaken cards.
- Docs: `docs/reference/features/one-session.md`, main-check, the command, the blueprint, `check-main`.

## Notes

- A branch with no own commits never counts as "on main" (this card's own stuck first run is such a branch).
- Activity lines are only collected when `BoardWork` is given `onActivity` (tests must pass it).
- Not tried live: a second start from a terminal (auto mode refused to start one). The test starts two in
  one process.
- A Kobble older than this change takes no claims, so it is not held back.

## Refactor review

Read the diff against the card and the claim's callers. Three small changes, no new behaviour:

- The main-check cache (`builder/main-result.ts`) had a claim file of its own; it now uses `claims.ts`.
- `claimAll` and `claimForJob` give their claims back when they throw, instead of holding them while
  Kobble runs.
- `keptBeside` moved to `jobs-options.ts`, beside what else the jobs are given.

Type check, lint and size clean; the claim, main-check, idle-copy and builder tests pass (47 of 47).
