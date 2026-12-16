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
