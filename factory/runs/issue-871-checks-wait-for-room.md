# Checks and fix attempts wait for room on the disk

Card: https://github.com/danielplan/software-factory-core/issues/871

## The agreed plan

- Before checks and fix attempts, including checks on main and before merging,
  the factory tidies unused copies if space is below the 10 GB limit.
- If space is still short, the card waits and carries on by itself, keeping its
  work.
- If checks fail and the disk has become too full meanwhile, the card waits and
  runs them again; the failure doesn't count or go to an agent.
- The card's message says it is waiting for room to carry on, not only to make
  a copy.

## Reach

- `BuildLine.checks` (`build-line.ts`), `checkOnce` (`checks.ts`), the run on
  main (`main-fails.ts`), merge on green (`merge-on-green.ts`, `hand-over.ts`).
- `diskFullPause` text (`disk-pause.ts`): the card note. The page's
  `disk-full` words are already general, so they stay.
- `stoppedAtStep` and `pullRequestLeftBy` (`build-runs.ts`): where a paused
  card goes on, for every kind of pause.

## Plan and checks

1. `packages/server/test/disk-wait-checks.test.ts`: full before the checks,
   full during them, tidying frees room, before merging, main after merging.
2. `main-fails.test.ts`: main is not run on a full disk, and nothing is kept.
3. `docs/reference/features/disk-room.md`.

## Notes

- A fix attempt follows red checks at once, so the look after a red check is
  also the look before the fix. A wait there is at the `checks` step; a wait at
  a fixer step would have made the next job run Implement again.
- Found while testing: a second wait, at `take`, hid where the card had stopped
  and Implement ran again. Runs that only waited at `take` or `sync` are now
  passed over.
- "Full meanwhile" is the free space at the moment the checks end. Sampling
  during the run would count a real failure as the disk's on any computer
  whose checks themselves dip below the limit.

## Refactor review

Reviewed the diff against the card and the callers of `withRoom`,
`mergeOnGreen` and `stoppedAtStep`, including the owner's Merge ask after a
disk wait (`askedToMerge` skips the factory's notes, so it still holds).

- The check of main after a merge had its own copy of the rerun rule: it now
  uses `withRoom`, with its own way of waiting.
- `hand-over.ts` and `merge-on-green.ts` take the disk fields' types from
  `Disk` instead of declaring them again.

Type check, lint, knip, duplicates and the nearby tests pass.
