# Lessons from checking the core

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit running the core's own checks, and what do we keep doing because of them?

- **`npm run verify` here checks almost nothing.** The dashboard's and the
  server's `product.json` name no verify command, so it only runs the
  knowledge base check and says so in two lines; a green verify proves little
  ([run](../../../factory/runs/issue-509-unknown-settings.md)). Keep: run
  each check yourself: `npm run lint`, `typecheck`, `format:check`,
  `deadcode`, `check:borders:server`, `check:borders:dashboard`,
  `check:docs-follow`, and the tests.
- **The whole test run takes longer than ten minutes in an agent's shell**
  and is stopped (exit 143). Keep: run the tests by package
  (`packages/core/test`, `packages/server/test`, `packages/dashboard/test`),
  each in the foreground with a long timeout. The server's 1,000-odd tests
  take a few minutes.
- **A bare `node --test` on one file can hang.** A test that leaves a server
  open (a cleanup that calls a method that does not exist) keeps the run
  going until the shell's limit kills it. Keep: `npm run test:file -- <file>`,
  which has the full run's time limit and ends anyway
  ([card 809](../../../factory/runs/issue-809-one-test-file-cannot-hang.md)).
- **A test on the example company can go stale when the example changes.**
  The example's Orders start command changed and the core's test of the
  example kept the old one, failing on main. Keep: a change to
  `examples/acme/` runs the core's tests too.
- **The lint limits count lines, and a card can tip a file over.** A file at
  the limit fails the lint with one added line; the same goes for a
  function's complexity. Keep: when a screen's frame grows, move the part
  into a component of its own instead of adding to it.
- **The tests run TypeScript with its types only stripped.** A class with a
  parameter property (`constructor(readonly folder: string)`) fails with
  `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`, in the tests and in the factory
  itself. Keep: declare the field and assign it in the constructor; no
  enums or namespaces either
  ([card 561](../../../factory/runs/issue-561-update-page-and-server.md)).
- **The "no company" test reads the example company's data too.** A made-up
  line in the demo ("cash to the driver") failed it on a word it keeps out of
  the core. Keep: after adding data to `examples/acme/`, run
  `packages/core/test/no-company.test.ts` and
  `npm run check:records`; pick plain words ("courier"). A file in a copy's
  git-ignored `factory/scratch/` is read by it too, so remove a script you
  made there
  ([card 567](../../../factory/runs/issue-567-the-check-looks-at-what-a-change-reaches.md)).
- **A new demo exploration changes a list a test pins.** The Explorations
  list in `environment-pages.test.ts` names every demo exploration. Keep: add
  the new one there, in the same change.
- **The skills a project reads are copies.** `.claude/skills` and
  `.agents/skills` are tracked and replaced by `installSkills`; copying a file
  by hand leaves the two out of step. Keep: after editing
  `packages/skills/skills/`, run `installSkills(process.cwd())`
  (`packages/server/src/install-skills.ts`) and keep out the copies of skills
  you did not touch.
- **`prettier --write` on a whole folder touches files the card did not.**
  Main holds files that fail `prettier --check` (card 624 saw
  `docs/reference/lessons/browser-tools-for-agents.md` and
  `packages/dashboard/src/app/project-gate.tsx`), so a folder-wide write put
  unrelated changes in the diff. Keep: write only the files the card changed,
  and restore the rest with `git checkout` before committing.
- **The commit hooks do not check types.** A moved export whose importers
  were not all changed was committed and only the tests showed it. Keep: run
  `npm run typecheck` before committing a move
  ([card 722](../../../factory/runs/issue-722-implement-started-product.md)).
- **An old copy's scratch folder floods the unused-code check.** Demo
  projects left in `factory/scratch/` by earlier cards show as unresolved
  imports in `npm run deadcode`, and as unformatted files. Keep: read the
  lines that name your own files; do not delete what you did not put there.
- **An agent eval that passes with the old instructions proves nothing about
  the new ones.** The replay of a check that marked promises Proven unseen
  passed with the old guides too: a fresh checker on a small page tries
  everything anyway. Keep: run a new case against the old guides first, and
  say so when it passes there; it guards the behaviour, not the fix
  ([card 761](../../../factory/runs/issue-761-proven-needs-own-check.md)).
- **One failed eval trial is not yet a regression.** `checker-empty` judges
  the checker's reason by a list of words, so a correct "Not proven" can fail.
  Keep: run two or more trials, with the old guides too, before blaming a
  change.
- **A type check leaves a tracked file changed.** `tsconfig.tsbuildinfo` is in
  git, so `npx tsc -b` dirties the branch. Keep: restore it with
  `git checkout tsconfig.tsbuildinfo` before committing.
- **A test that runs checks waits for the check it is part of.** A card's
  checks run inside the computer's one-at-a-time turn
  (`packages/server/src/extensions/factory/builder/checks-turn.ts`), so a test
  that ran real checks asked for the turn its own run held, and timed out,
  while passing alone. Keep: `scripts/test-setup.mjs` points
  `KOBBLE_CHECKS_TURN` at a file of the run's own; a timeout that passes alone
  is not always load, so look for what it waits on
  ([card 775](../../../factory/runs/issue-775-waiting-without-sleep.md)).
- **A nearly full disk failed tests that pass alone.** Under 10 GB free,
  Kobble makes no copy of a project's code, so tests of prototypes failed or
  waited out their time, differently on each run. Keep: the test run gives
  its own free space (`KOBBLE_FREE_BYTES` in `scripts/test-setup.mjs`); read
  the first refusal in the output before blaming load
  ([card 802](../../../factory/runs/issue-802-stale-server-in-the-copy.md)).
- **A full `/tmp` can have free space left.** On Linux, `mkdtemp` failed with
  `ENOSPC` with 11 GB free: every inode was used, so tests could not run and a
  copy's server did not start. Tests leaving their temp folders behind is the
  likely cause, not a proven one. Keep: look with `df -i /tmp`, and run tests
  with `TMPDIR` set to a folder in the copy's git-ignored `factory/scratch/`,
  removed afterwards
  ([card 764](../../../factory/runs/issue-764-parked-idea-title.md)).
- **A busy computer passed a test's one-minute wait.** A Doodle turn that
  takes two seconds alone ran past `until`'s minute in the full run, with 22 GB
  free and no sleep; the next full run passed. Keep: that shared wait has 100
  seconds, under the suite's limit (`prototype-helpers.ts`). Load is the likely
  cause, not a proven one
  ([run](../../../factory/runs/issue-688-hand-off-waits-on-the-signal.md)).
- **A closed lid fails tests by their time limit.** Two tests that take under
  a second timed out after the computer slept in the middle of a run, with
  durations as long as the sleeps. Keep: read `pmset -g log` before changing a
  time limit.
- **The type check leaves `scripts/` out.** A missing field in
  `scripts/kobble-demo-board.ts` passed `npm run typecheck` and ran, since the
  types are only stripped (`include` in `tsconfig.json`). Keep: after changing
  a script's data, read its declared type
  ([card 850](../../../factory/runs/issue-850-kobble-learns-design-rules.md)).
- **`/tmp` can run out of files with space to spare.** On Linux it had no free
  inodes at a third full, and a copy's server did not start (`ENOSPC`, at
  `mkdtemp`). Tests' temporary folders are the likely cause, not a proven one.
  Keep: check `df -i /tmp`, and run tests and commits with `TMPDIR` set to a
  folder of your own in the copy's `factory/scratch/`, removed afterwards
  ([card 759](../../../factory/runs/issue-759-search-tool-refuses-copy.md)).
- **A test's fixed port can be taken by chance.** A port made from the process
  id between 40000 and 60000 lies where Linux hands ports out itself, and one
  full run met `EADDRINUSE`. Keep: a test that must name its port first asks
  `ownPorts()` (`packages/server/test/own-ports.ts`) for a free block
  ([card 813](../../../factory/runs/issue-813-explorations-in-the-copy.md)).
