# #939 All tests run side by side

Card: https://github.com/danielplan/software-factory-core/issues/939

## The agreed plan

`test` and `test:coverage` run the test files side by side (at most 4, never more than half the
cores); `test:file` stays. Every test still runs, same coverage limits. Fix the `worlds.test.ts` and
`start-problems.test.ts` failures at their cause, and other shared things the same way. Shorten tests
that only wait. Docs. Proof: five full passes in a row, two more beside a second run, under 3 minutes
on 12 idle cores, times before and after.

## Plan and checks

- The full run itself, repeated, and twice beside a second one.
- The tests near each change.

## Reach

`npm test`, `npm run test:coverage`, `npm run test:file`, `verify:all` and the hooks that run it.
`stopLeftovers` (every build and check turn). No screen.

## Done

- `scripts/test.mjs` (full run), `scripts/test-flags.mjs` (shared with `test:file`).
- `scripts/test-ports.ts`: a process holds its port block and its copy places.
- Shared things found: copy places (every process would have started at place 1), `ownPorts` and
  `freePort` (looked, then used), the closed port in `stale-relays.test.ts`, `world.txt`, and
  `localhost` reaching another program on `::1` (seen once, with two runs side by side).
- Waiting only: `stopLeftovers` waited its whole 3 s grace; `top-commands.test.ts` started 14
  programs one after another.

## Measured (12 cores, other cards building)

| All tests with coverage | Before | After, alone | After, two runs side by side |
| --- | --- | --- | --- |
| Time | 8 min 28 s | 2 min 34 s to 3 min 2 s | 3 min 29 s and 4 min 20 s |
| Load average | about 6 | 9 to 15 | 16 to 21 |

- Tests: 2413 before and after (2404 passed, 9 skipped).
- Lines 96.75% both; branches 90.01 to 90.28; functions 92.24 to 92.12. The functions lost were
  covered only by work a test left running in the one long process (`tidy` in `try-copy.ts`, say).
- Five passes in a row alone, on the final code; two pairs of side-by-side runs, all four green.
- `npm test` without coverage: 2 min 26 s.

## Not proven

The time on 12 cores with nothing else running: other cards were always building. With them, four
of five runs took under 3 minutes and one took 3 min 2 s.

## Refactor

Reviewed the diff against the plan and the callers of what changed.

- `own-ports.ts` only passed on an export: removed, its three tests import `test-ports.ts`.
- `test-ports.ts` repeats the copy places' port numbers from `copy-env.ts`: `copy-env.test.ts` now
  fails if they drift apart. Importing the server's code into the test setup was left out: it would
  load the core in every test process.
- Comment and import order tidied.
- Checked after: type check, lint, unused code, copy-paste, the tests of the files touched (31
  passed). The full run is the factory's.
