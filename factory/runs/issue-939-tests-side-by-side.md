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
  `freePort` (looked, then used), the closed port in `stale-relays.test.ts`, `world.txt`.
- Waiting only: `stopLeftovers` waited its whole 3 s grace; `top-commands.test.ts` started 14
  programs one after another.

## Measured (12 cores, other cards building, load about 6)

| All tests with coverage | Before | After |
| --- | --- | --- |
| Time | 8 min 28 s | 2 min 32 s (first run) |
| Tests / passed / skipped | 2413 / 2404 / 9 | 2413 / 2404 / 9 |
| Lines / branches / functions | 96.75 / 90.01 / 92.24 | 96.75 / 90.29 / 92.13 |
