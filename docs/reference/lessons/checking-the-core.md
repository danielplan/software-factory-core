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
  line in the demo (a delivery line with one of its words) failed it on a
  word it keeps out of the core. Keep: after adding data to `examples/acme/`, run
  `packages/core/test/no-company.test.ts` and
  `npm run check:records`; pick plain words ("courier"). It reads only the
  files git tracks and new ones git does not ignore, so a leftover in a
  copy's git-ignored `factory/scratch/` cannot fail it; a new file you have
  not yet added does count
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
- **Kobble's own checks used to run nothing, and a card still said they
  passed.** Neither of Kobble's products had a `verify` command and the shared
  packages were in no product, so a card that changed them was never checked.
  Keep: a change to a shared package is checked by the server's `verify`
  through `alsoChecks`; and the tests on main can be red for a while, so run
  the whole suite once on a card that adds a check, to see what it newly
  finds ([card 667](../../../factory/runs/issue-667-kobbles-own-checks-really-run.md)).
- **A word on a note by its kind alone cannot say a check passed.** The
  card's history line and the card panel's headline said "Checks passed" from
  the kind of the note, so a card with no check still showed it. Keep: say
  what happened ("Ready for review", "Merged by itself"); what the checks did
  is in the note's text. After changing a sentence the builder writes, look at
  where the page shows it (card 667).
- **A test that scripts a conversation pins the order of its turns.** A turn
  that changes the prototype without writing the card now gets a card-update
  turn of its own ([decision 0091](../../decisions/0091-prototype-changes-are-kept-every-turn-and-the-card-follows.md)), so six Expert tests
  read one reply too late. Keep: let the scripted change turn write the card,
  as its guide asks, rather than adding a reply that races for the next one
  (card 667).
- **A whole run of the server's tests can pass the 10-minute limit.** On a
  slow run the server alone took 9 minutes, and three tests (`builder-lanes`,
  `card-controls`, `kobble-command`) failed under that load and passed alone.
  Keep: run the server's tests and the rest as two commands, and rerun a
  failing file alone before calling it a fault (card 667).
- **A test that runs checks waits for the check it is part of.** A card's
  checks run inside the computer's one-at-a-time turn
  (`builder/checks-turn.ts`); once the factory ran Kobble's own tests as a
  card's check, a test that ran real checks asked for the turn its own run
  held, and timed out at 120 seconds, twice, while passing alone in 19 ms.
  Keep: `scripts/test-setup.mjs` points `KOBBLE_CHECKS_TURN` at a file of
  the run's own, like the other places the tests keep to themselves; a
  timeout that passes alone is not always load, so look for what it waits on
  (card 667).
