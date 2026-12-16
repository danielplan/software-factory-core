# Card #671: A prototype's states are the moments of the feature, not sets of sample data

Card: https://github.com/danielplan/software-factory-core/issues/671

## Plan and checks

Design (decided here, the card leaves the shape open):

- A prototype gets `moments`: `{ name, opens }` entries, `opens` an address in
  the running prototype (`/?as=draft&state=dark`). Kept on the prototype and in
  each version (going back brings them back). Doodle sets them with a new
  `prototype` tool action `states` (`moments`, and `data`: the keys of the
  made-up data sets worth showing for this feature, kept in `states`).
- The frame has one row, **State**: the moments (the first is how the prototype
  opens), then the data sets Doodle named. A pick opens an address in the
  running prototype: no restart. Old `states` names that are not situations
  stay as moments at `?state=<name>`, so boards made before keep working.
- A data set is offered only when its key is in the prototype's `states`
  (plus the first, the page's own start), for `kind === "own"` too; `reads` no
  longer offers all.
- Doodle's guides say how to list moments, build the way in, open every
  moment before it is ready and keep them right on a change.
- Decision 0101 replaces the parts of 0090 and 0095 that treat states as data.

Checks (cheapest first):

1. `packages/dashboard/test/situation-view.test.ts` and a new
   `state-row.test.ts`: what the row offers.
2. Server: `prototype-moments.test.ts`: the tool action sets, validates and
   keeps moments; history and going back keep them.
3. Guide tests: Doodle's guides name the rules.
4. Browser: seeded board, click every moment, screenshots on the card.

## Reach

- `states` is read by the frame (`prototype-node.tsx`), history snapshots
  (`history.ts`), `markedIn` (`versions.ts`) and `newQuestion`.
- The situation switch's server side (`situation-route.ts`) is unchanged.
- Guides are installed copies the core overwrites at upgrade: no migration.

## Done

All the plan's steps are built:

1. Core: `moments` on the prototype and on each version (`prototype-fields.ts`).
2. Server: `moments.ts`, the `prototype` tool's `states` action, versions keep
   them, a new question forgets them; `situationsNote` follows.
3. Frame: one **State** row (`prototype-state-row.tsx`, `state-row.ts`,
   `shown-url.ts`); the Sample data row and the all-situations rule are gone.
4. Guides: `exploration-states.md` (new), `exploration-prototype.md` and
   `exploration-world.md`, the builder's `from-a-prototype.md` and
   `check-feature` (and their installed copies).
5. Decision 0101, docs (`prototype-moments.md`, `prototype-states.md`,
   `prototypes.md`) and a lesson.

## Seen

A seeded Acme board (X-1, prototype A with six moments like X-21's table):
one "State" row with the six moments and no sample data.

![the State row with six moments](issue-671-row-moments.png)

## Not proven

- A real Doodle listing, building and opening the states: it needs a live AI
  key and a running prototype, neither is in a build copy.
- Clicking each moment and seeing a different screen in the frame: the
  prototype of a seeded board does not run in a copy (a prototype copy is
  made from the repository). Covered by `shown-url.test.ts` (a moment's
  address replaces the page it opens on, nothing restarts).
- The 2-second and "no restart" figures: no restart is by construction (a
  pick only changes the frame's address), not timed.
- Screenshots of every state of a real prototype: not made, for the same
  reason.

## Refactor review

Reviewed the diff against its callers: the frame (`prototype-node.tsx`) reads
one list of entries and one `openedAt`; `shownUrl` is the only place the
address is built; `withMoments` is the only writer of moments; history and
`asAt` carry them with `states`. One change: a data entry carries its
situation key (`situation`) instead of the frame cutting it out of the entry's
`data:` key. Behaviour is the same; the row's tests, type check and lint pass.

Later (not this card):
- `situations.reads` and the server's note of a world read are no longer used
  by the frame to offer anything; they can go in their own change.
- The address rule (`/^[/#?][^\s]*$/`) is written in `prototype-fields.ts`
  and `moments.ts`; the core could export it if a third place needs it.
