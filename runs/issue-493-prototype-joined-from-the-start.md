# A prototype is connected to where it comes from, from the start (card #493)

## Request

[Card #493](https://github.com/danielplan/software-factory-core/issues/493):
as soon as Doodle starts a prototype, its card is on the board with arrows
from what it is built from, "being built" until it runs; the arrows no longer
appear only after the build.

## First look

The card was already on the board at once (`ExplorationPrototypes.start` saves
the board before `begin` marks it `making`). A prototype of a choice's ways
had its arrow from the choice (`choicePrototype`). A prototype of one way
(`wayPrototype`, decision 0064), and a variant, had no arrow at all, and the
`prototype` tool had no way to say what it was built from.

## Decisions (the card left them to the builder)

- One place: `withBasis` (`versions.ts`) over `linkedFromAll` (`board-things.ts`),
  called from `ExplorationPrototypes.start` (new from a choice, new from a way
  and again) and from `VersionKeeping.another` (a variant). It runs before
  anything else is saved, so a thing that is not on the board refuses the
  start and leaves the board as it was.
- The tool says it with `basedOn` (ids of things on the board), on `start`
  and on `variant` (as `Way.basedOn`). Several ids: one arrow from each. A
  choice given as `choice` keeps its arrow and its label (the ways' letters);
  an arrow that is there is never redrawn, so labels stay. Other arrows have
  no label.
- A failed or stopped build keeps the card and the arrows: they are on the
  board from the start and nothing removes them (tested).
- No migration: the guide (`exploration-prototype.md`) is overwritten by the
  upgrade, no file a company writes changes.

## Not done

- The team's own sketch cards (kind `sketch`) sit on the board's own layer
  (`mine/`), not as nodes, so an arrow from one is kept in the board but the
  page does not draw it yet. Doodle's drawings, ideas and choices are nodes
  and draw. Drawing arrows from the layer's cards is a card of its own.

## Checks

`prototype-based-on.test.ts` (new), the guide test, type check.
