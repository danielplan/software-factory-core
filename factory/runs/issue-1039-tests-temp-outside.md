# Tests never start a real Kobble when their temporary folder is inside the project

Card: [#1039](https://github.com/danielplan/software-factory-core/issues/1039)

## Plan and checks (agreed by danielplan, 2026-12-25)

- A test run whose temporary folder is inside a project with a factory uses
  one outside by itself, says so in one line, and goes on.
- `scripts/test-setup.mjs` takes the computer's normal folder, not the one
  `TMPDIR`, `TEMP` or `TMP` names; everything the tests start gets it.
- No new line in the lessons or in an agent's page.
- Checks: tests for inside / outside; the choice on macOS and Windows;
  `prototypes.test.ts` with `TMPDIR` in `factory/scratch/`.

## Reach

Every test run: `scripts/test.mjs` (full) and `scripts/test-setup.mjs` (each
test process, so `test-file.mjs` too). No product code, no page.

## Done

- `scripts/test-temp.ts`: the choice (`keepTempOutsideFactories`,
  `normalTemps`), used by the setup and by `test.mjs`.
- `test.mjs` chooses too, because every test file's process loads the setup:
  chosen there only, the line would be said once per file.
- A link into a project is followed (real path).
- When every usual folder is inside a project too, the run stops and says to
  set `TMPDIR`, instead of starting anything.
- Tests in `packages/server/test/test-temp-folder.test.ts`; the rule in
  `docs/reference/conventions/repository.md`.

## Checked (Linux)

- `test-temp-folder.test.ts`: 9 pass.
- `prototypes.test.ts` with `TMPDIR=factory/scratch/tmp`: 10 pass in 0.7 s
  (0.8 s without), the line said, nothing left but npm's own
  `node-compile-cache`.
- `test.mjs --test-shard=1/400` with the same `TMPDIR`: passes.
- macOS and Windows: only the test of the choice; not run there.

## Journeys (feature check, Linux, nothing on screen)

- `test-temp-folder.test.ts`: 9 pass.
- `prototypes.test.ts` with the temporary folder in `factory/scratch/tmp`
  (relative, absolute, through a link, a folder not there yet, `TEMP`/`TMP`
  only) and at the copy's top: 10 pass each, about 0.7 s, as without it. No
  new sibling folder, worktree or `kobtest-*` folder; only npm's
  `node-compile-cache` where `TMPDIR` pointed.
- Full-run script, filtered to the card's test, with `TMPDIR` inside: the line
  once, the test passes.
- The cause is corrected: the tests' folder moves, so nothing finds a factory
  above it.
- macOS and Windows: not run; the test of the choice passes, as the plan asks.

## Later

- `packages/dashboard/test/work-dot.test.ts` fails when
  `--test-name-pattern` leaves out all its tests (its `after` closes a server
  never started), with any temporary folder.
