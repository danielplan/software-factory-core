---
status: accepted
date: 2026-12-14
decision-makers: the maintainer
---

# Every factory tests in a real environment it keeps working

[Knowledge base](../index.md) · [Decisions](index.md)

Builds on [0055: The factory makes and keeps a prototype setup for each product](0055-the-factory-keeps-a-prototype-setup.md).

## Context and Problem Statement

Bugs slipped through because tests ran on made-up values in hand-built
temporary folders. Sketches were refused in every product with a quoted font
name: the reader of the product's look let the quote marks through and the
board's drawing rule refused them. Each part's tests passed alone, and no test
went from a real theme file to the board. The fix then covered one reader; a
second one (the tokens a drawing borrows) had the same fault, and nothing
showed it until a real product was used. How does a factory find what
crosses parts before a team does?

## Considered Options

- Keep tests in hand-built folders and ask for more of them.
- A second, test-only fixture next to the demo.
- One real environment per factory: the demo of the prototype setup, made
  whole and kept working; tests that cross parts run in it.

## Decision Outcome

Chosen: one real environment per factory, the same one as the prototype
setup's demo starting point (0055), not a second. Standard: no team asks for
it. Factory setup makes it, the factory keeps it.

- **What it is.** A running copy of the product with realistic data. Kobble's
  own is `examples/acme`: its Shop and Orders are real products, made from
  their kits' starters (`makeEnvironment`), with their own theme (quoted font
  names included), `product.json` and made-up world; its factory has a board
  with a card in every stage, signals from every source, explorations (open
  and done, with a drawing and a prototype), personas, tests and runs; it
  names its prototype setup. Acme stays made up: nothing of any real company.
- **It follows its kits.** The demo keeps only its own files in a product; the
  starter fills in the rest, so a kit change reaches the environment at once.
  `checkEnvironment` fails when a demo file copies one the starter has (but
  its theme, blueprint and world), when its theme lacks a token the kit's has,
  when its records do not hold, when a stage of the board has no card, or when
  its prototype setup is missing.
- **Tests that cross parts use it.** A change that hands a value from one part
  to another (an agent's tool, the server's route, a board file, the page)
  gets one test that goes all the way through in a fresh copy: `inEnvironment()`
  copies the environment into a temporary folder, makes it a project with its
  board on this computer, and starts the real server on it with real routes
  and saves. Only the outside world is faked: the AI's replies and GitHub.
  The builder is off in it, so it takes no card and no reply.
- **The AI's replies are recorded, not invented.** With `FACTORY_RECORD` set,
  the factory writes the tool calls an agent really makes; `npm run record`
  turns them into `packages/server/test/recorded/<name>.json`, refusing
  anything private (an address, a key, a folder in a home). The tests replay
  them.
- **Kept working.** A change that breaks the environment fails the product's
  `verify` (the check runs among its tests). A card that changes what the
  product keeps (data shapes, files, settings) updates the environment's data
  in the same card; the `implement` and `plan` skills say so.
- **Older tests** move over when a card touches them; none is rewritten for
  this.
- **Other factories.** Their environment is the prototype setup's demo data,
  extended where needed; the factory's guide names it, and the product's
  `verify` runs its cross-part tests in it.

### Consequences

- Good, because a value that crosses parts is tested as it really crosses
  them. The first run found two faults the part tests could not: the tokens
  a drawing borrows kept quote marks, and the sketch look was not read from
  the kit starter's theme file.
- Good, because Kobble starts on Acme with one command (`npm run acme`) and
  every page has data.
- Bad, because acme's data must follow the code: a card that changes a record
  shape updates it, and some older tests that counted its records moved with
  it.
- Bad, because the first recording in the repository is written from the
  tool's shape, not recorded; the first real run of Kobble's own factory with
  `FACTORY_RECORD` set replaces it.

## More Information

- Code: `packages/server/src/environment/` (`make.ts`, `open.ts`,
  `check.ts`), tests `packages/server/test/environment*.test.ts`, the helper
  `environment.ts`, recordings in `packages/server/test/recorded/`.
- The page of the feature: [the real environment](../reference/features/environment.md).
- No company has to do anything: the skills and guides arrive with the
  upgrade; a factory's own environment is its prototype setup's demo.
