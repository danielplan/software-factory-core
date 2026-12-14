# The situation switch shows only when the product changes with it (card #500)

## Request

[Card #500](https://github.com/danielplan/software-factory-core/issues/500).
The situation switch on a prototype (an ordinary day, a first visit, a busy
week) shows only when the product really changes with it, and switching then
shows the prototype in that situation. A product that uses no situations
shows no switch, and Doodle does not offer them.

The agreed plan, in short: (1) the board shows the switch only for a product
with a `world` in its `product.json`, or whose factory names situations for
its prototype; (2) Doodle's turn prompt says whether the product has
situations, and its guide's "The made-up world" applies only then; (3)
`prototype.situations` (key + name) in `factory/factory.json`: switching runs
`prototype.reset` with `FACTORY_SITUATION=<key>`, then the frame reloads on its
page, the first situation being the default; (4) the prototype setup
reference says how a product offers situations.

## What was built

- **Company file** (`packages/core/src/company/company.ts`):
  `prototype.situations`, a list of `{key, name}` (key: lower case, digits
  and dashes, so a command can take it; at least one; no key twice). It needs
  `prototype.reset`: the schema says so.
- **Which kind of switch** (`ExplorationWorlds.kind()` in
  `extensions/explorations/worlds.ts`): `"own"` when the project names
  situations for its prototype, `"world"` when a product has a `world`
  folder, none otherwise. A decision the plan left open: a factory that has
  both gets the project's own (it said what its prototype reads); the world is
  still passed to the prototype. The page's `situations` carries `kind`.
- **Own situations** (`prototypes/own-situations.ts`, `PrototypeMode`):
  `switchTo` sets the run's `situation` and runs the reset command in the
  place of start, as Start over does (a prototype that is starting is started
  again too); `launch` tells every start or reset command `FACTORY_SITUATION`
  (the one picked, else the first), so Start over keeps the situation and a
  prototype opened again starts in it. Nothing is stored: after a restart a
  prototype is in the first situation again, like its data.
- **Route** (`extensions/explorations/situation-route.ts`): the existing
  `POST /api/kobble/explorations/situation` now takes the prototype's `key`
  too; for "own" it calls `switchTo`, for a world it starts the world as before.
- **The board** (`prototype-node.tsx`, `situation-view.ts`): no switch when
  `kind` is null or there is one situation; with "own" the highlighted
  situation is the prototype's own (`run.situation`). The frame is shown again
  on its page when the run is up again, as with Start over.
- **Doodle**: its turn prompt starts with a "Situations:" note (a world, its
  own demo, or none: `situationsNote` in `making-words.ts`); the coach guide's
  "The made-up world" section applies only when the note says so, and says
  what to do otherwise (`?state=`); the prototype guide's world sentence is
  conditional. Guide sizes: coach 1,445 words (limit 1,500), prototype 479
  (limit 480).
- **Docs**: `docs/reference/features/prototype-start-over.md` (how a product
  offers situations) and `prototypes.md` (the switch only when used); the
  explore skill's world section says the same.
- Tests: `worlds.test.ts` (no switch without situations, Doodle's note, "own"
  situations on the page, switching through the route runs reset with the
  situation, an unnamed situation refused), `prototype-start-over.test.ts`
  (the commands are told the situation, Start over keeps it),
  `company-situations.test.ts` (the schema), `situation-view.test.ts` (the
  page's rules).
- No migration: the new key is optional, nothing a company has to do by hand.
  A product that has no `world` loses a switch that did nothing.

## Checked

- The tests above pass, with the other explorations, prototype, dashboard and
  skills tests (403); type check and lint of what changed are clean.

## Refactor

Reviewed the diff against its callers: `ExplorationWorlds.kind()` is the one
place that decides which switch a product has (page, route, Doodle's note);
`own-situations.ts` holds the reading of `prototype.situations` for the mode
and the worlds; the route moved to its own file and the shared world test
setup to `world-factory.ts`, so `routes.ts`, `worlds.test.ts` and the
other files stay under their size limits. Nothing else worth changing; only a
comment on `spawnIn` now names the extra environment. No behaviour changed.

Later: Doodle's `world` and `change_world` tools are still offered for a
product without a world (they answer that there is none); they could be left
out of its tools then.
