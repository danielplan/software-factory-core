# Card #580: Prototypes show their states with data

Card: https://github.com/danielplan/software-factory-core/issues/580

## Plan (from the card)

Every exploration prototype shows as many states as possible (empty, first
visit, busy, long values, a problem, an old record), each driven by made-up
data. A product with no world gets one on the fly, always: Doodle makes it
from the factory's general states shaped to the product's data, and adds every
state it finds while thinking the idea through. A state can carry a failing or
slow flag next to its data, and the prototype acts on it. The frame always
shows the state row; one tap swaps the data and open prototypes follow. The
world stays in the exploration (`world.json` beside it), never handed to the
builder.

## Plan and checks

1. General states (core, pure): `generalStates` makes everyday, empty, first
   visit, busy (200 rows), very long values, service failing, slow load, old
   record from rows in the product's own tables; a state that looks the same as
   an earlier one is left out. Test: `general-world.test.ts`.
2. Flags: `failing` and `slow_ms` on a situation and the world
   (`world.ts`), copied when a world starts. Test: `general-world.test.ts`.
3. A world always: `ExplorationWorlds` keeps the states in `states.json`
   (`states-file.ts`), blank until Doodle makes the world; `make_world` and
   `add_state` tools; `situationsNote` tells Doodle. Tests: `worlds.test.ts`,
   `situation-switch.test.ts`, `general-states.test.ts`.
4. The frame: the row is called State, shown for every product with a choice
   (`situation-view.ts`, the three languages). Test: `situation-view.test.ts`.
5. The kits act on the flags: the web app and phone app starters' pretend
   backends answer 503 or late; the web starter also resets the screens when
   the state changes. Tests: starters' `world.test.ts`, `prototype.test.ts`.
6. Docs and guide: `docs/reference/features/prototype-states.md` (new),
   `prototypes.md`, `prototype-start-over.md`, the kits' READMEs, Doodle's
   guide (`exploration-world.md`), the explore skill (and its installed copies).

## Reach

- The exploration page's `situations.kind` is never null now; the dashboard
  schema and `switchShown` follow. No other reader.
- `ExplorationWorlds.names()` takes the exploration id (its kept states);
  callers: the world tools, `situationsOf`, `startFor`.
- `FACTORY_WORLD_URL` is now given to every prototype whose project names no
  own situations (`shared()`); starters ignore it when unused.
- A persona's situation key is found among the kept states too.
- The Board gallery and board cards are not touched.
- Existing products keep the starter copy they were made with: they do not
  act on the flags until the team copies the change. No migration: nothing a
  company writes changes.

## Done

All six steps above.

## Checked

Core: `general-world.test.ts`, `kobble-world.test.ts`, the whole core, kits and
dashboard test folders. Server: worlds, situation-switch, general-states,
exploration-guide, doodle-_, test-runs, test-repro, embedded-start, testing,
prototype-start-_, talk-*. Starters: vitest (web) and jest (phone) on the
world and prototype tests, tsc, eslint. tsc (root and dashboard), eslint on the
changed files, knip, docs check, size check.

In the browser (copy's own server, demo project with the orders product's
world taken away, so a product with no world), prototype B running its web
app:

- the State row shows under both prototypes with "An everyday day, Service
  failing, Slow load": ![state row](factory/runs/issue-580-state-row.png)
- Service failing: the frame asked `/api/items`, got 503 and showed "The data
  could not be loaded" within 3 seconds; back to the everyday day it showed
  "No items yet": ![service failing](factory/runs/issue-580-failing.png)
- Slow load: "Loading the data…" at 1.8 seconds, the data after 6 seconds:
  ![slow load](factory/runs/issue-580-slow.png)
- With states made as `make_world` makes them (written into `states.json`):
  Busy shows 200 items, Very long values wraps without scrolling sideways, Old
  record shows dates in November 2025:
  ![very long values](factory/runs/issue-580-long.png)

## Refactor review

Followed the states from `make_world`/`add_state` (world-tools.ts) through
`ExplorationWorlds` (worlds.ts, states-file.ts) to the page's `situations`
and the kits' pretend backends. One small change: the "is this a key of the
product's own situations" test was written twice in worlds.ts; it is one
private `isProductKey`. No behaviour change (worlds, situation-switch and
general-states tests, tsc, eslint). Left as they are: `serviceOf` exists in
both starters on purpose (each starter is a product of its own, with no shared
code); reading `kept()` writes the blank states the first time, a side effect
of a read that keeps the row there for every product from the first look.

## Not checked

- Doodle really calling `make_world` and `add_state` with a real Claude: the
  tests use the stand-in; the demo's Doodle cannot call tools.
- The failing and slow states in the phone app starter in a phone or in Expo
  Go (only its unit tests).
- The full `verify` (the factory runs it).

## Noticed

- Failing before this card, untouched by it: `no-company.test.ts` (a "driver"
  in `docs/reference/lessons/checking-the-core.md`), `kits.test.ts` ("the
  example company's factory, with the core's kits": start command), the
  explorations test expecting X-6 as the next id, and the server borders
  check (`environment/` reaching extensions).
- The names of the general states are English whatever language the team
  speaks; the dashboard could translate the general keys.
