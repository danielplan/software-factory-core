# The real environment

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what is a factory's real environment, how is it kept working, and how does a test use it?

## What it does

Every factory keeps one real environment of its product: a running copy with
realistic data, the same one the prototype setup's demo starting point is
([decision 0055](../../decisions/0055-the-factory-keeps-a-prototype-setup.md),
[0083](../../decisions/0083-every-factory-tests-in-a-real-environment-it-keeps-working.md)).
Tests that cross parts run in it. No team asks for it: setting up the factory
makes it (the summary names it next to the prototype setup) and the factory
keeps it.

## Kobble's own: `examples/acme`

| Part            | What is there                                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Shop, Orders    | Real products: the kit's starter laid under the files the demo has of its own (`product.json`, the Shop's theme with quoted fonts, the world). |
| Board           | On this computer: Backlog (4), To do (2), Building (2), Review (2), Done (3).                                                                  |
| Signals         | From every source: app, usage, errors, test, feedback and the board's Backlog.                                                                 |
| Explorations    | Exploring and done (a drawing and a prototype on X-4), the **Board gallery** (X-6, below), personas, persona tests, runs.                      |
| Prototype setup | `prototype-start.mjs`: the Shop's live prototype on a free port.                                                                               |

The **Board gallery** (`explorations/X-6`) is one exploration holding every
kind of board card in its hard states, so a check can see them all at once and
reach them without making data: a choice with a trade-off table (long option
names and lines, Expert notes, Recommended, a picked option), a plain list
choice, choices answered as several, scope, order and amount, a sketch with
open spots and tappable answers, stacked ways (product and technical), a prototype card, a Mermaid
diagram, and a long plan. A change to board cards or to what they may hold is
checked on it, on main and in the copy, and a new kind of card or a new limit
adds its hard case to it (`packages/server/test/demo-board-gallery.test.ts`
keeps it whole). A card's Try it does this through "What else it
reaches" ([card 567](../../../factory/runs/issue-567-the-check-looks-at-what-a-change-reaches.md)).

`npm run acme` starts Kobble on it (a fresh project made from it, next to the
copy; the builder is off, so nothing builds its made-up cards unless the owner
switches it on). On the System page Orders starts with no Docker and no
database: its `start` is `orders/pretend-orders.mjs`, which answers `/health`
and the made-up world's tables, so the Shop behind it starts too.

Its made-up cards have no code. `npm run demo:case -- <name>` adds a real one
while it runs: ready to merge, main moved on, clashes, red tests or
unfinished work, or a card interrupted in the middle (with no name it lists
them). Each has its own files in the
made-up product `till`, which `scripts/make-environment.ts` adds, and Merge
and the builder treat it as any card. It works only in a project that script
marked as a demo, with its code host inside it, and takes back all it made
when a step fails (`scripts/demo-case/`,
`packages/server/test/demo-case.test.ts`,
[card 991](../../../factory/runs/issue-991-demo-cases.md)).

The same command makes things fail, so whoever tries a card can see what
Kobble does then: `no-internet` (Claude can't be reached), `full-disk` and
`failing-step` (every step fails). They are pretended in the demo only, never
on the computer (`scripts/demo-case/pretend.ts`), and `npm run demo:case --
end` ends them all. A card waiting for the full disk carries on at the time it
names.

`npm run demo:case -- real-github` connects the demo to a real GitHub project,
for what a made-up board can't show. It works with one project only, private
and kept for this, which the computer names in
`~/.software-factory/real-github.json`:
`{"repository": "owner/name", "board": 3}`. Every other one is refused, and
`end` takes away only what that run made (`scripts/demo-case/real-github.ts`).
Without that file the case says so. Everything else in the demo never reaches
GitHub.

## How it is made and checked

- `makeEnvironment(demo, into)` copies the demo and lays each product's kit
  starter under it; `openEnvironment(project)` makes it a git project with its
  board on this computer (`packages/server/src/environment/`). The project
  `scripts/make-environment.ts` makes for the demo server also has the
  factory's skills and guides (`installSkills`, before the first commit), so a
  card built there can follow its pages to Review, not to Stuck.
- `checkEnvironment(demo)` fails when a demo file copies one of the starter's
  (except the theme, blueprint and world), the theme lacks a token of the kit's,
  the records do not hold, a stage of the board has no card, or the prototype
  setup is missing. It runs in the tests, so `verify` fails.

## Using it in a test

`inEnvironment(claude?)` (`packages/server/test/environment.ts`) makes a fresh
copy, starts the real server on it (builder off) and gives the routes and the
store. Only the AI and GitHub are faked. A recording of a real run is played by
`replay("<name>")`. The tests of today: a sketch from the Shop's theme to the
board, signals through Sieve to a card, an exploration handed off to a card,
a recorded Doodle turn, the Shop starting as a prototype, every page on Acme.

A card that changes what the product keeps updates the environment's data in
the same card.

## Recording a run

Start Kobble's own factory with `FACTORY_RECORD=<folder>`, let an agent do its
turn, then `npm run record -- <folder> <name>`. It writes
`packages/server/test/recorded/<name>.json` and refuses anything private. The
recording in the repository today (`doodle-draws-the-basket`) is written from
the tool's shape, marked `"origin": "shape"`, until a real one replaces it.

## What was checked, and what not

Checked by tests: everything above, Orders' start (the launcher, as the System
page does, with its packages step left out), and the Shop's start (it installs
its packages from the kit's lock file, so it is skipped, and said so, where
packages cannot be installed). Not checked: the builder in the environment.
