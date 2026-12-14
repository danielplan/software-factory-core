# The Expert no longer looks after a hand-off (card #531)

## Request

[Card #531](https://github.com/danielplan/software-factory-core/issues/531):
handing off starts no Expert look; a look or a point that would come after
the exploration left "exploring" is dropped, so a closed exploration never
shows "Expert is thinking…".

## Done

- `handOffNow` in `routes.ts` calls the hand-off runner directly; the
  `handoff` Moment kind and its prompt words are gone.
- `ExpertInChat.exploring` is checked when a look starts and before its
  point is posted, besides when the moment is triggered.
- The expert guide and decision 0025 no longer say the Expert checks at
  hand-off.
- Tests (`expert.test.ts`): handing off through the real route starts no
  look; a moment queued while Doodle works does not run after a hand-off; a
  point arriving after a hand-off is dropped. All three fail on the old code.

## Seen on the way

- `explorations.test.ts` "people agree, choose, add pictures and remove their
  own" fails on main too (`'X-6' !== 'X-4'`); not touched here.
- `npm run lint` fails on `packages/core/src/index.ts` (300-line limit) and
  `knip` reports the unused type `RunState` (`packages/server/src/prototypes/mode.ts`);
  both are older than this card.

## Later

- Nothing for the factory core beyond the lesson written in
  [steering a kobold](../docs/reference/lessons/steering-a-kobold.md).

Knowledge base: the lesson above; the guide and decision 0025 were corrected
with the code.
