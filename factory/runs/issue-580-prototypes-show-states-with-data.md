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

## Result of the feature check

Checked by a second conversation that did not build it. Held up; no change
was needed. Against the card's text (it names no prototype).

What was built: every exploration has a made-up world; a product with none
shows the State row at once with the general states, Doodle fills the world
with `make_world` and `add_state`, and a state can carry a failing or slow
flag that the starters' pretend backends act on.

How to try it: open an exploration with a running prototype, tap Service
failing or Slow load in the State row under the prototype; both prototypes
follow within seconds. (To see a product with no world in the demo, take the
`world` line out of `orders/product.json` in the demo project.)

### Journeys

1. **A person opens a prototype of a product that has its own world.** Steps:
   Explorations, "The basket is empty…", wait for prototype B to start.
   Happened: the row is called State and offers the product's own states (An
   everyday evening, A first visit, Monday for a bakery); tapping each
   restarts the frame and changes the world (`world.json` showed the chosen
   situation). The demo's starter frame itself shows "No items yet" in every
   state, because it asks `/api/items`, which this world has no table for
   (nothing this card changed). No console errors.
   ![a product with its own world](factory/runs/issue-580-x1-running.png)
2. **A person opens a prototype of a product with no world** (the `world` line
   taken out of the demo's orders product). Steps: Explorations, Board
   gallery. Happened: the State row shows at once with "An everyday day,
   Service failing, Slow load".
   ![the State row of a product with no world](factory/runs/issue-580-x6-noworld.png)
3. **A person taps Service failing, then Slow load, then back.** Steps: tap
   each in the row. Happened: Service failing showed "The data could not be
   loaded" with a "Try again" button after 1.6 seconds (`/api/items`
   answered 503; the only console errors are those 503s, as meant); Slow load
   showed "Loading…" for about 6 seconds, then the data; the everyday day
   brought "No items yet" again within 3 seconds.
4. **A person has two prototypes open and taps once.** Steps: Explorations,
   the basket (A and B started), tap Service failing. Happened: both frames
   showed the error screen within 4 seconds.
5. **A person reloads in the middle.** Steps: reload the page while in
   Service failing. Happened: the row still has Service failing chosen, the
   world is still `service-failing` and both frames show the error screen.
   ![after a reload, still failing](factory/runs/issue-580-reload-failing.png)
6. **In reach, not in the card: the states of a product that has a world.**
   Same as journey 1: the product's own states come first, nothing doubled,
   only the row's label changed (Situation → State, also in Italian and
   German). Compared with the card's wording and the diff, not with a picture
   of main (the builder made none).

Also run: `general-world`, `general-states`, `worlds`, `situation-switch`,
`situation-view` tests: 25 of 25 passed.

### Not checked

- The Busy (200 items), Very long values and Old record states in the browser:
  they exist only after Doodle makes the world, and the demo's Doodle cannot
  call tools; the builder's screenshots above show them (written in as
  `make_world` writes them), I only ran the tests behind them.
- The phone app starter, a real Claude calling `make_world` and `add_state`.

### Later

- The console shows "a button cannot be a descendant of a button" (React
  hydration) from Sprocket's dock on every page: `SprocketAsk` holds the
  face's button; not in this card's diff.

## Noticed

- Failing before this card, untouched by it: `no-company.test.ts` (a word
  the test keeps out, in `docs/reference/lessons/checking-the-core.md`), `kits.test.ts` ("the
  example company's factory, with the core's kits": start command), the
  explorations test expecting X-6 as the next id, and the server borders
  check (`environment/` reaching extensions).
- The names of the general states are English whatever language the team
  speaks; the dashboard could translate the general keys.
