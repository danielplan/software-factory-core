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
| Explorations    | Exploring, waiting and done (a drawing and a prototype on X-4), personas, persona tests, runs.                                                 |
| Prototype setup | `prototype-start.mjs`: the Shop's live prototype on a free port.                                                                               |

`npm run acme` starts Kobble on it (a fresh project made from it, next to the
copy; the builder is off, so nothing builds its made-up cards unless the owner
switches it on). On the System page Orders starts with no Docker and no
database: its `start` is `orders/pretend-orders.mjs`, which answers `/health`
and the made-up world's tables, so the Shop behind it starts too.

## How it is made and checked

- `makeEnvironment(demo, into)` copies the demo and lays each product's kit
  starter under it; `openEnvironment(project)` makes it a git project with its
  board on this computer (`packages/server/src/environment/`).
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
