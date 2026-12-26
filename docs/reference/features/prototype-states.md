# The made-up data of a running app

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: what data does an exploration's running app use, and where does it come from for a product with none?

## What it does

Every exploration has one made-up world: the product's own tables as JSON rows,
shared by its running apps and kept in the exploration (`world.json`), never
handed to the builder or kept for later explorations. How the moments of a
feature show is on [the addresses](prototype-moments.md).

A product may name a folder of situations as its `world` in `product.json`
(`<key>.json`: `name`, `about`, `clock`, `signed_in`, `tables`), and a
`checkWorld` command that checks them against its own schema
(`software-factory check` runs it). The world then starts from the first of
them, or a persona's, with every time moved to now.

A product with none gets one when Doodle needs it: `run_app`, data, writes a
few rows in the product's own tables, who is signed in and which tables fill up
with use (`grows`), or changes rows that are there. Doodle reads what is there in
`world.json`.

The app reads the world at `FACTORY_WORLD_URL` and looks for changes every few
seconds. A product whose factory names `prototype.situations` for its own demo
keeps that switch instead ([how a product offers them](prototype-start-over.md)).

## Rules

- The world is versioned: a change made on an older version is refused, and the
  version only counts up. The app asks for it every few seconds.
- Why: [decision 0090](../../decisions/0090-every-exploration-has-a-world-made-from-general-states.md);
  its general states (empty, busy, failing …) are offered only on boards made
  before.

## Where it lives

`packages/server/src/extensions/explorations/`: `worlds.ts`, `run-app-data.ts`,
`world-route.ts`, `situation-route.ts`; `packages/core/src/kobble/`: `world.ts`,
`general-world.ts`, `states-file.ts`, `situations.ts`.

## Checked and not checked

Checked by tests: the world and its situations (`kobble-world.test.ts`,
`worlds.test.ts`, `general-world.test.ts`) and Doodle writing the data
(`running-app-card.test.ts`). Not checked by a test: how the app looks with the
data; the team tries it.
