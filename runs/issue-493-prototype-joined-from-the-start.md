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

## Refactor review

Reviewed the whole diff against the plan and its callers (`start` in its three
paths, `variant`, the tool, the board's arrows). One finding, fixed: `basedOn`
sat on `Way`, which a one-way start also takes, where it would have been
ignored without a word. It now lives on a new `VariantWay` (`deeper.ts`), used
by the variant path only; a one-way start takes its `basedOn` at the top of
the call, as the tool says. A comment said "sketches" where the tool says
drawings. No change in behaviour; the 99 prototype and exploration tests, the
type check and lint on the folder pass. Left alone: the arrows' code is small
and in one place (`withBasis`), nothing else to share.

## Later

- Arrows to and from the team's own sketch cards (on the board's own layer)
  are not drawn yet.

## Result (feature check)

**Built:** a prototype is joined to what it is built from the moment it goes on
the board: `basedOn` on Doodle's `prototype` tool (`start`, `variant`), one
arrow from each thing; a choice's ways keep their arrow and letter label.

**How to try it:** open an exploration with a choice (the demo's X-2), ask
Doodle in the chat to build a prototype of way A based on the idea and the
choice; while it builds, the prototype's card is on the board with arrows from
the idea and from the choice (labelled A). Stop it: card and arrows stay, with
Doodle's message and Try again.

### Journeys

1. **A person wants Doodle to build a prototype of a way and see what it is built from.** Steps: Explorations, X-2, asked Doodle in the chat to build way A from the idea and the choice. Happened: within about 20 seconds the Prototype A card was on the board (Doodle drawing steps in the chat) with an arrow from the idea and an arrow from the choice labelled "A" (board.json: `idea>prototype-a` unlabelled, `choice-1>prototype-a` "A", card `making`). No console errors, no failed requests. ![the card while it builds](factory/runs/issue-493-asked-doodle.png)
2. **A person wants to see what a build that stops was meant to be.** Steps: pressed Stop in the chat during the build. Happened: the card and both arrows stayed; the card shows "Doodle could not get your app to start …" with Try again. ![the stopped prototype](factory/runs/issue-493-stopped.png)
3. **A person comes back to the page in the middle.** Steps: reloaded the exploration after the stop. Happened: card and both arrows still there, no console errors.
4. **A prototype of a choice's ways, as before.** Covered by journey 1: the choice → prototype arrow with its letter label is the same as today's.
5. Plus `prototype-based-on.test.ts`: 5 of 5 pass (one way with sketches, a choice's ways, an unknown id refusing the start, a variant, a failed build).

**Not checked:** a build that runs to the end (the demo project has no app to
build on, so Doodle could not start one), a variant's arrows in the browser
(tested only by the test file), an arrow from a drawing (the demo board has
only an idea and a choice). The team's own sketch cards' arrows are not drawn
yet, as the builder noted.

### Fixed while checking

Nothing to fix.

### Later

- The console shows a React error on every page: `<button>` inside `<button>`
  in Sprocket's closed bar (`SprocketAsk`/ "Meet Sprocket and the team" inside
  "Ask anything"). Not part of this card.

## Knowledge base

Already written in the build: the new page
`docs/reference/features/prototype-based-on.md` (what `basedOn` does, what is
not drawn yet), linked from the features index and from `prototypes.md`; the
guide Doodle reads says to name every `basedOn`. Nothing else to change,
because no look or rule for the design guide came out of it and the core has
no lessons pages.

Traps seen (kept here, with the run):

- `check-size` counts words its own way (a few more than `wc -w`): a page
  already over 1,200 words may not grow at all, so a new fact goes to a page
  of its own with a link of fewer words than it replaces.
- The board draws an arrow only between cards it lays out. The team's sketch
  cards are on the personal layer (`board/mine/`), so an arrow from one is
  saved but not drawn; Doodle's drawings, ideas and choices draw.
- `prototypes.ts` sits at the 300-line lint limit: new start logic goes into
  `plannedFrom` or `keepChangeAsked`, not into `start`.
