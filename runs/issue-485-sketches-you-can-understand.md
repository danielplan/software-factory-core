# Sketches you can understand, with a short caption (card #485)

## Request

[Card #485](https://github.com/danielplan/software-factory-core/issues/485):
the ways Doodle draws on the board are understandable at a glance, as screens
of the real product or as logic sketches, each with a two or three line
caption (what happens, the trade-off). The agreed plan is on the card.

## First look

The problem is there: the guide asks for "pictures" and a way carries no
words besides its title; decision 0068 still says pictograms.

## Plan and checks

1. Guide: replace the pictogram wording (screen of the real product / logic
   sketch, the "understood at a glance" bar, the `caption`), without growing
   the file (size check: 1,409 → 1,392 words). Test: `exploration-guide.test.ts`.
2. `caption` stored on a drawing (`drawingThingFields`), set by `draw`
   (new or redrawn), read by Doodle on the board (`drawing-words.ts`).
   Tests: `drawing-captions.test.ts`.
3. Limits kept where Doodle writes: `drawing-caption.ts` (two or three
   lines, at most 80 letters each; a way without its caption is refused).
4. Board: the caption shows under the drawing (`Caption` in `drawing-way.tsx`).
5. Docs: decision 0081 (refines 0068, which now points to it), `drawings.md`.

## Decisions

- Caption stored beside the drawing (`caption`, a list of lines), not in
  `data-choices` or in the drawing's HTML: the drawing keeps its own limit of
  short labels, and the board shows the lines in its own type.
- The caption is optional on a drawing that is not a way (allowed, shown);
  required on a way. A redraw keeps the old caption unless a new one comes.
- 80 letters a line (about a short sentence in the card's width).
- The guide has no example drawings (it must stay slim); the `draw` tool's
  description says what a screen and a logic sketch are.
- No migration: the guide, tool and board ship together.

## Checked

Unit and server tests above, the type check and the lint for the changed
folders. By eye in the browser: the board of a made-up exploration
(`runs/issue-485-ways-captions.png`) with three ways, two as timelines and one
as a screen, each with its caption.

![Three ways with captions](factory/runs/issue-485-ways-captions.png)

## Not checked

Whether Doodle really draws sketches that meet the bar (needs a real Claude
key); decision 0081 says it is looked at on the first real explorations.

## Refactor review

Reviewed the diff against the card and the callers of the caption (the `draw`
tool, `newDrawing`/`drawingActed`, the board line Doodle reads, the node that
draws it). The rule (two or three lines, 80 letters) sits once, in
`drawing-caption.ts`; the guide does not repeat it; the board only shows the
lines. `drawAct` was split (`htmlAct`) to stay under the complexity limit. The
only gap was a redraw: it keeps its caption or takes a new, checked one, and
no test showed it, so `drawing-captions.test.ts` now does. No further change:
the schema's 2 to 3 lines in core and the tool's limits in the server are two
statements of one shape (the stored thing and what Doodle may write), kept
apart on purpose so an old board never fails to read.
