# Made-up worlds and the data of a prototype

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: what data do an exploration's prototypes run on, where does the world of a product with none come from, and how does the team see a prototype's empty, busy, long, failing and slow data?

## The states of the prototype

What a prototype's frame lists as its states (moments of the feature, one
click each, and the data sets worth showing) is on
[the states of a prototype](prototype-moments.md). This page is about the
made-up world those data sets come from.

## The made-up world

Every exploration has a made-up world: the product's own tables as JSON rows,
shared by all its prototypes and kept in the exploration (`world.json` and
`states.json` beside it), never handed to the builder or kept for later
explorations. The data sets Doodle named for the feature show in the frame's
**State** row, by name; one tap swaps the data and every open prototype
follows. Doodle decides which data sets exist: it makes the ones it finds
while thinking the idea through that the change handles, without the team
picking each one.

**A situation reaches the page** from the world (it fetches
`FACTORY_WORLD_URL`; the prototypes poll it every few seconds) or from
`?state=` (the situation's key); picking one also opens the page at
`?state=<key>` when the prototype names it. The frame offers a situation only
when Doodle named it for the feature (above).

A prototype shows the **whole page** the change sits on, not only the changed
part, and the builder takes its states as the full list, not a start.
Doodle's guides (`exploration-prototype.md`, `exploration-states.md`) say so;
no check enforces it. The guides are installed copies the core overwrites at
every upgrade, so no migration is needed.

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
row: `packages/dashboard/src/extensions/explorations/board/prototype-state-row.tsx`,
`state-row.ts` (what it offers) and `situation-view.ts`; the moments:
`packages/server/src/extensions/explorations/moments.ts`;
Doodle's guides: `packages/skills/guides/exploration-states.md` and
`exploration-world.md`.

## Checked and not checked

Checked by tests: the general states and their flags (`general-world.test.ts`),
the world and its situations (`kobble-world.test.ts`), the world's address,
Doodle's tools and the state row (`worlds.test.ts`, `general-states.test.ts`,
`situation-switch.test.ts`), the kits' pretend backends on a failing or slow
state, the situation a prototype is in (`situation-view.test.ts`), and what the State row offers
(`state-row.test.ts` in the dashboard), the moments Doodle sets and the
versions that keep them (`prototype-moments.test.ts`). Not checked by a test:
how a prototype looks in each state, that each moment opens its screen, and
that Doodle looks at each one; the team tries it.
