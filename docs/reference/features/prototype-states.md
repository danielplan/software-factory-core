# Made-up worlds and the states of a prototype

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: what data do an exploration's prototypes run on, where does the world of a product with none come from, and how does the team see a prototype's empty, busy, long, failing and slow states?

## What it does

Every exploration has a made-up world: the product's own tables as JSON rows,
shared by all its prototypes and kept in the exploration (`world.json` and
`states.json` beside it), never handed to the builder or kept for later
explorations. The prototype's frame on the board shows a **State** row
with the situations by name, when the page shows them; one tap swaps the data and
every open prototype follows. Doodle decides which states exist: it makes the
states it finds while thinking the idea through that the change handles,
without the team picking each one.

**A situation is offered only when the page shows it.** A prototype shows one
from the world (it fetches `FACTORY_WORLD_URL`; the factory notes the first
fetch, `reads` on the page's situations, kept in memory until the factory
restarts, and the prototypes poll it every few seconds) or from `?state=` (the
situation's key is one of the `states` Doodle named for the prototype), nothing
else. Picking a situation also opens the page at `?state=<key>` when the page
names it. A prototype that reads the world offers every situation; one that
reads only `?state=` offers the first (the page as it opens) and the ones it
names; one that does neither shows no row. The **Sample data** row keeps the other
states, the ones that are not situations (`situation-view.ts`). Doodle opens
each situation after adding them and compares a screenshot with the everyday
one; a look-alike is fixed or dropped with `drop_state`, never offered.

A prototype shows the **whole page** the change sits on, not only the changed
part, and **every state** found (empty, busy, long values, a problem, slow,
first visit), each opening by its `?state=` address. Doodle's guide
(`exploration-prototype.md`) says so, and the builder's (`factory/board.md`,
`factory/from-a-prototype.md`, `check-feature`) takes the prototype's states as
the full list to build and check, not a start. Guidance only: no check enforces
it. The guides are installed copies the core overwrites at every upgrade, so
no migration is needed.

A product may name a folder of situations as its `world` in `product.json`
(`<key>.json`: `name`, `about`, `clock`, `signed_in`, `tables`), and a
`checkWorld` command that checks them against its own schema
(`software-factory check` runs it). The world then starts from the first of
them, or a persona's, with every time moved to now.

**A product with no world gets one on the fly, always.** Doodle makes it with
`make_world`: a few rows in the product's own tables, who is signed in, and
which tables fill up with use (`grows`), and `offer`: the general states to make
beside the everyday one, only the ones the change handles (none by default). The
factory makes them from the rows (`generalStates` in
`packages/core/src/kobble/general-world.ts`):

| State            | What the screens get                                                                            |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| Everyday         | the rows as Doodle wrote them                                                                   |
| Empty            | no rows at all                                                                                  |
| First visit      | what is there from the start; what grows is empty (left out when it would be the same as empty) |
| Busy             | every growing table repeated to 200 rows, each with an id of its own                            |
| Very long values | names, notes and messages stretched far past a line; ids, times and fixed words stay            |
| Service failing  | the same data, with `failing: true`                                                             |
| Slow load        | the same data, with `slow_ms: 6000`                                                             |
| Old record       | what grows is more than a year old                                                              |

Until Doodle has made it, the world is blank: no tables and only the everyday
state, so no row shows; a state that would show the same as an earlier one is
always left out. `drop_state` takes a state away again (never the everyday one,
nor a product's own); if the world was showing it, it starts from everyday.
`make_world` is refused for a product with situations of its own. `add_state`
adds one more state (its rows, or the world's tables as they are; who is signed
in; `failing`; `slow_ms`; `show` to switch to it now) and replaces a state with
the same key; a key a product's own situation has is refused. Doodle can also
look at the world and change it (`world`, `change_world`, with a `situation`
to start again from).

## Failing and slow

A state can carry `failing` (the service does not answer) or `slow_ms` (it
answers after that many milliseconds) next to its data. The world gives them
with its tables (`GET` of `FACTORY_WORLD_URL`) and the prototype acts on them:
the kits' pretend backends refuse every request with 503 (the app's problem
screen) or answer late (its loading screen). In the web app starter another
state starts the screens from loading again; a change inside one state only
loads the data again.

## Rules

- Why: [decision 0090](../../decisions/0090-every-exploration-has-a-world-made-from-general-states.md).
- The world is versioned: a change made on an older version is refused, and the
  version only counts up, even when it starts again. The prototypes ask for it
  every few seconds, for other devices' changes.
- A pick replaces everything, Doodle's rows too, and the board loads every open
  prototype frame again (`situations.switches` grows;
  `POST /api/kobble/explorations/situation`).
- A project whose factory names `prototype.situations` for its prototype's own
  demo keeps that switch instead ([how a product offers them](prototype-start-over.md)).
- The states' names are written in English by the factory; Doodle writes its
  own in the team's language.

## Where it lives

`packages/server/src/extensions/explorations/`: `worlds.ts`, `world-tools.ts`,
`world-route.ts`, `situation-route.ts`; `packages/core/src/kobble/`:
`world.ts`, `general-world.ts`, `states-file.ts`, `situations.ts`; the frame's
row: `packages/dashboard/src/extensions/explorations/board/prototype-situations.tsx`
and `situation-view.ts` (what it offers);
Doodle's guide: `packages/skills/guides/exploration-world.md`.

## Checked and not checked

Checked by tests: the general states and their flags (`general-world.test.ts`),
the world and its situations (`kobble-world.test.ts`), the world's address,
Doodle's tools and the state row (`worlds.test.ts`, `general-states.test.ts`,
`situation-switch.test.ts`), the kits' pretend backends on a failing or slow
state, and what the row offers for a page that reads the world, only `?state=`,
or neither (`situation-view.test.ts` in the dashboard). Not checked by a test:
how a prototype looks in each state, and that Doodle looks at each one; the
team tries it.
