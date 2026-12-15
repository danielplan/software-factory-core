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
