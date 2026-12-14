# Card #458: An unfinished hand-off whose cards reach To do another way still offers Hand off again

Card: https://github.com/danielplan/software-factory-core/issues/458

## Plan (from the card)

When the cards of an unfinished hand-off all reach To do or further (or are
closed) some other way, the exploration counts as handed off. Hand off again
never rewrites or closes a card In progress, in Review or Done; it names it.

## Done

- `explorations/hand-off-seen.ts`: `settleExplorations` (looks at the board
  when the exploration page or list is read, for explorations with remembered
  `partCards`, skipping one whose hand-off runs, and any board problem),
  `settleOnBoard` (status handed-off, `work` the first card, `handoff.md`, the
  "not finished" mark off each card; its prototypes removed by the caller),
  `alreadyHandedOff` (the same, asked first by `handOff`: writes nothing,
  returns `already` and `leftAlone`).
- `hand-off-cards.ts`: a remembered card the builder has (`doing`, `review`,
  `done`, or closed) is not written again nor given the unfinished mark;
  `replacedLeftovers` does not close such a card: it is forgotten as a part,
  its unfinished mark taken off, and returned. A closed card that lost its
  hand-off marks is still taken as "replaced halfway", not as built.
- `HandedOff.leftAlone` / `already`, worded for Doodle in `hand-off-result.ts`.
- Routes: `GET /api/kobble/exploration(s)` look at the board first (async).
- Docs: `docs/reference/features/explorations.md`.
- Test: `packages/server/test/hand-off-on-board.test.ts`.

## Decisions

- A single remembered card in To do whose hand-off failed before its owner
  check also reads as handed off (the plan says To do counts).
- The dashboard needs no change: its "Hand off again" follows the status.
- The button's answer for the all-past-Backlog retry is a success naming the
  cards (the page then shows handed off); only Doodle reads that text.

## Checked

New test file (7 tests), the explorations and hand-off server tests (98
pass), tsc, eslint, prettier, knip, jscpd, check-size. Full verify is the
factory's.

## Later

`npm run check:borders:server` reports five `server-core-not-to-extensions`
violations in `environment/` (not touched here).

## Refactor review

Reviewed the diff against the card and its callers (page and list routes,
`handOff`, split, `replacedLeftovers`). Two small changes: `LeftAlone` moved
into `hand-off-result.ts` (it was an import cycle with `hand-off-seen.ts`),
and two helpers only used in `hand-off-seen.ts` are no longer exported.
No new behaviour; tests (55), tsc, eslint and knip pass. Nothing else worth
splitting: each new function has one caller and one job.
