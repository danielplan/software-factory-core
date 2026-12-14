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
  install. Orders needs its own packages and a database: it is started only by
  `npm run environment:start`, never in verify (said in the docs).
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

Nothing built yet.
