# Drawings

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what are the drawings on a board made before cards, and how does the team answer them?

Doodle now draws on [cards](explorations.md#the-whiteboard)
([decision 0985](../../decisions/0985-explore-is-one-open-talk.md)) and no
longer makes drawings: what follows is how the ones on older boards open.

## What it does

A **drawing** is the open question drawn on the
[exploration's](explorations.md) whiteboard in a few seconds, in the form
that settles it, instead of a prototype of the whole idea
([decision 0068](../../decisions/0068-doodle-draws-first.md)). Doodle adds
one with `draw` and changes it in place by drawing again with the same id.
Doodle writes **HTML or SVG** (kind `html`) and the board shows it in a
sandboxed frame, in the product's own colours and type; or it writes a Mermaid diagram (`mermaid`) for how bigger parts
connect, or a web page it reads (`page`). The older forms below still
render on boards that have them.

**Its card is as wide as the sketch needs.** A card starts at 480 pixels and
grows to 600, 720 or 840 until the sketch fits; only a wider one is scaled
down, and it never scrolls. Ways still open all take the widest one's width;
on a narrow screen every card is as wide as the screen. No word is split in
the middle (a box's `min-width:0` is undone, a real smallest width stays; only
a run of 40 letters or more with no space, such as an address, may break). The
hand-off's picture follows the same rule (`drawing-document.ts` in the core,
`sketch-widths.ts` in the page).

A new or still open part is marked by
[Doodle's notes](sketch-notes.md), drawn over the sketch.

A drawing holds no script, event handler, network address, form or embedded
page (an [interactive sketch](interactive-sketches.md) may hold its own
script and handlers); the tool refuses otherwise with a short sentence (`drawing-html.ts`).
The frame runs no script either and its policy blocks the network
(`drawing-document.ts` in the core). Its words are never counted or cut
([decision 0084](../../decisions/0084-sketches-have-no-word-limits-and-ways-are-prototypes.md)):
short labels are advice in Doodle's guide, a long one is wrapped whole on the
board, and only a size of 60,000 letters bounds what the board keeps. Icons are
inline SVG shapes (an icon font or a linked file needs a network address and is
refused). A screen holds no explaining words: they go in its `note`.

| Form         | Settles                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| storyboard   | how it fits into someone's day: a few moments in order                                                                                                                                                                               |
| timeline     | when, how often, when it stops; important points stressed                                                                                                                                                                            |
| rules        | what happens in which case; an empty then shows **Open: your call**                                                                                                                                                                  |
| message      | the words someone else reads: a text in a bubble, an email with its lines                                                                                                                                                            |
| screen       | a UI sketch of one screen, in a phone frame (or a browser frame for a computer): header, tabs, search, heading, text, card, item, list, row, stat, banner, image, input, checkbox, toggle, button, badge, divider, bottom navigation |
| screens      | two to four phones in a row, each arrow saying what takes you on                                                                                                                                                                     |
| before-after | what changes for the person                                                                                                                                                                                                          |
| data         | what the app has to keep, the new fields in blue                                                                                                                                                                                     |
| play         | Doodle acts as the app a step at a time; the team clicks through                                                                                                                                                                     |

Drawings are understood at a glance
([decision 0081](../../decisions/0081-ways-are-understandable-sketches-with-a-caption.md),
without its caption):
Doodle draws what the choice is about, a **screen** built from the
product's real parts as a collage, where the ways differ in what a person sees
([drawing parts](drawing-parts.md)), a **logic sketch** (a flow, its steps in
order) where they differ in how it works; one that needs
explaining does not pass. (The older storyboards and timelines
still show their pictograms, from a fixed set of Kobble's icons,
`SCENE_ICONS`.) Doodle never passes an invented figure off as a fact; when
a price, a limit or a count matters it says in the chat where it comes from.

## Answering a drawing

The board is only clicked: Looks right, open spots, tapped answers and spots that say something ([answering a drawing](drawing-answers.md)).

**Ways, stacked.** Doodle proposes prototypes, not only sketches: the ways of
an exploration are variants of a prototype (`prototype` `start`, then
`variant`), and sketches stay for logic and flows beside them. A few really
different ways that are sketches are each a drawing with its `way` (A to D,
two to four), with no caption. The board lays the ways of a choice, and the
variants of a prototype, out itself, always under each other in one column,
whatever order or place Doodle drew them in; a way a person moved stays where
it was put (`group-layout.ts`). Each bar shows **Pick this way** in place of Looks right; once one is
picked, the others are removed with their arrows, and Doodle goes on with
the picked one, which stays in place
([decision 0082](../../decisions/0082-explorations-open-up-then-narrow-down.md)).
Doodle opens up first, with no recommendation, and offers one direction only
when it narrows down. When the how changes the result (an AI pipeline, a data
model, what builds up), it also opens **technical ways** (`technical` on a way:
logic sketches, tagged "Technical way"), a set picked apart from the product
ways, and can try each on the same input in the copy, side by side
([decision 0094](../../decisions/0094-explorations-open-up-technical-ways-and-try-them.md)). The question which way is asked once, tapped in the chat or on a way. Diagram boxes tagged `:::open` or `:::decided` get the same
dashed or green look. The drawings use Kobble's own colours and soft panels.
Doodle is told the product's design pages, tokens and parts at every turn, so a drawing of a screen looks like the product
([the factory folder](../factory-folder.md#the-design-pages)); showing the
tokens are kept with each drawing in HTML (`tokens`, set by the server
from the same design files) and the drawing's frame shows them beside its own
(`drawing-document.ts`; a value with a quote, a brace or an address is left
out).

## Where it lives

- The record: `drawing` in the board's things (`packages/core/src/kobble/drawing.ts`, `schemas.ts`).
- Doodle's tool and the answers: `packages/server/src/extensions/explorations/draw-tool.ts` and `drawing-html.ts` (the checks), `drawings.ts`, its line on the board Doodle reads in `drawing-words.ts`.
- The card: `packages/dashboard/src/extensions/explorations/board/drawing-node.tsx`, `drawing-html.tsx` (the frame) and `drawing-forms.tsx`. Screens in a drawing use the product's device, in a row too.
- When Doodle draws: the guide (`packages/skills/guides/exploration-coach.md`).
