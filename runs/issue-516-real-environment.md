# Every factory tests in a real environment it keeps working (card #516)

## Request

[Card #516](https://github.com/danielplan/software-factory-core/issues/516).
Bugs slip through because tests run on made-up values in hand-built temporary
folders (#514: sketches refused in every product with a quoted font; each
part's tests passed alone). Every factory keeps one real environment of its
product (the prototype setup's demo, decision 0055), keeps it working, and
tests that cross parts run in it. Kobble's own is `examples/acme`.

The agreed plan is on the card.

## Decisions (made while building, cheap to change)

- **Acme in the repository holds only what is acme's own; the environment is
  made by laying the kits' starters under the products** (`makeEnvironment`,
  `packages/server/src/environment/make.ts`). A product's files are the
  starter's, acme's own files (product.json, theme, BLUEPRINT, world) win.
  So acme follows its kits by construction; a drift check fails when an acme
  file shadows a starter file that is not on its list of own files.
- **Starting the products in tests**: Shop starts with the repository's own
  installed packages (the page follows the same kit), so verify needs no
  install. Orders needs its own packages and a database: it is not started in tests
  (it has no real feature module yet, only the starter and the demo world);
  `check-world.mjs` keeps its world honest. A separate start command was not
  built.
- **Recordings** are JSON in `packages/server/test/recorded/`, with a recorder
  and a privacy check. No real run could be recorded from this session (no AI
  here): the first recording is marked as written from the tool's shape.

## Plan and checks (stages)

1. `makeEnvironment` + products from starters + drift check.
2. `inEnvironment()` test helper.
3. Drawing → board test with acme's quoted fonts.
4. Acme's records made rich (board, signals, explorations, personas, runs).
5. Pages load on acme; Shop answers.
6. Signal → Sieve → card; exploration → hand-off → board; prototype start;
   Doodle replay.
7. Verify fails when acme is broken (test breaking it on purpose).
8. README command, decision record, docs, skills, setup summary.

## Handoff

All eight stages are built and committed. The acme-related tests (128 files,
741 tests) pass.

- Stage 1-2: `makeEnvironment`, `openEnvironment`, `checkEnvironment`, `inEnvironment()`.
- Stage 3: drawing -> board test found two real bugs, both fixed: core
  `designTokens` kept quote marks (board refused the sketch) and the sketch's
  look reader missed the starter's `src/theme.css`.
- Stage 4-5: acme is rich (cards 41-53 in every stage, signals S-0004..S-0011,
  explorations X-4/X-5, runs); every page is read through the server routes.
- Stage 6: signal -> Sieve -> card, exploration -> hand-off -> board,
  prototype start, Doodle replay.
- Stage 7: `environment-check.test.ts` breaks acme on purpose three ways.
- Stage 8: `npm run acme`, decision 0083, features/environment.md, lessons,
  `implement` and `plan` skills, kits' conventions, setup-coach guide.

Not done, said in the pull request: the one recording is written from the
tool's shape (no real AI here); Orders is not started in any test; the setup
summary names the environment only through the setup-coach guide (README and
setup.md are over their size limits); Signals, Explorations, Settings and
System were checked through server routes, not on screen (Home and Factory were).

## Refactor review

Reviewed the environment code (make, open, check), `inEnvironment()`, the
recorder and the scripts against their callers. One duplicate found and fixed:
the demo server (`kobble-demo-server.mjs`) and its stand-in board script made
their own project, git home and board file, which `openEnvironment` does; both
now start from `make-environment.ts`, so the feature check's demo project is
the same environment (products made whole from their starters), and the
stand-in script only adds its four paused cards. No behaviour added.
Checks: stand-in-board, environment and environment-check tests, typecheck,
deadcode (only the old `RunState`).
Later: Orders is still not started in any test; recordings are still only
the one written from the tool's shape.
