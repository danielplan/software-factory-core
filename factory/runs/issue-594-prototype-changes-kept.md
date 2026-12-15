# Card #594: Prototype changes made in the chat reach the builder

Card: https://github.com/danielplan/software-factory-core/issues/594

## Plan and checks

1. **Every turn keeps the copies' changes** (`explorations/keeping.ts`,
   `finishing.ts`): a turn's end commits and pushes every prototype copy that
   holds changes, not only the ones Doodle started this turn. Before, only
   prototypes in the `building` map (started by the `prototype` tool this turn)
   were kept, so a chat turn that edited a copy it already knew was never
   committed. Check: `prototype-changes-kept.test.ts` (first test).
2. **A hand-off keeps first** (`ExplorationPrototypes.keepAll`): commit what is
   left, push; a push that fails stops the hand-off with a plain line. Check:
   same file (second test).
3. **A copy with changes is never removed** (`removeIdeaCopies`, now async and
   returning the copies it left). Check: same file (third test).
4. **The card follows** (`card-update.ts`): the card is rewritten at every
   hand-off (after keeping), and in a turn that changed the prototype when
   Doodle did not write the card itself.
5. Guides and docs say it.

## Reach

- `removeIdeaCopies` users: `ExplorationPrototypes.removeAll` (hand-off, drop,
  the settle on page read) and `tidyCopies` (finished explorations).
- `Makers.finish` now answers the keys of the prototypes kept.
- `finishTurn` users: `ExplorationPrototypes.finish` (every turn's end, and
  `pickUpCutOff` after a restart).

## Done

- Steps 1–5 are built and tested (`prototype-changes-kept`,
  `card-follows-prototype`, `card-update`, `copy-uncommitted` tests pass; the
  prototype and exploration tests around them pass: 245 of 246).
- Docs: decision 0091, the explorations and prototype-versions feature pages,
  the coach guide (`exploration-coach.md`) and `card-update.md`.
- Lint's `max-lines` made two moves: `start-plan.ts` (what a start is about,
  out of `ExplorationPrototypes.start`) and `followsTurn` in `card-update.ts`.

## Traps

- `explorations.test.ts` "people agree, choose, add pictures and remove their
  own" fails on main too (X-7 instead of X-6): not this card's.
- `npm run check:borders:server` has 5 violations in `environment/` on main
  too: not this card's.
- Decision numbers: the code once cited 0052 (Sieve) for this; it is 0091.

## Refactor review

Reviewed the whole diff against main: `keeping.ts`, `finishing.ts`,
`card-update.ts`, `hand-off-now.ts`, `prototypes.ts`, `start-plan.ts`,
`copies.ts` and the core's `changedFiles` / `Workspace.uncommitted()`, with
their callers (`ExplorationPrototypes.finish`, `keepAll`, `removeAll`, the
talk's `turnOver`, `pickUpCutOff`). Nothing was changed: no behaviour is
duplicated, the keeping has one place (`keeping.ts`) used by the turn's end
and the hand-off, and the card writing has one place (`cardUpdater`) used by
both the hand-off and the turn. No library covers any of it (git calls
through the core's own `Workspace`).

Later (optional, not needed now):
- The core has two ways in to the same check: `changedFiles(folder)` (used by
  `removeIdeaCopies`, which only has a folder) and `Workspace.uncommitted()`.
  Both are one line apart; if a third caller appears, keep only one.
- `explorations.md` and `exploration-coach.md` are past the size limits (they
  did not grow); splitting them by question would help parallel work.
