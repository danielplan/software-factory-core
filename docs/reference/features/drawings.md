# Drawings

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what are the drawings Doodle puts on an exploration's board, and how does the team answer them?

## What it does

A **drawing** is the open question drawn on the
[exploration's](explorations.md) whiteboard in a few seconds, in the form
that settles it, instead of a prototype of the whole idea
([decision 0068](../../decisions/0068-doodle-draws-first.md)). Doodle adds
one with `draw` and changes it in place with `redraw`; it sends a few short
words and the board draws them, in calm greys and one blue, so it reads as a
sketch, not the finished thing.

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

Drawings are pictures first: each storyboard panel has a scene, two or
three pictograms (who, where or with what, what happens: a person, a phone,
a tick), and timeline points have icons, from a fixed set of Kobble's icons
(`SCENE_ICONS`). Doodle never passes an invented figure off as a fact; when
a price, a limit or a count matters it says in the chat where it comes from.

## Answering a drawing

The board is only clicked, never typed on; words go in the chat. In the
drawing's bar, **Looks right**: said at once ("“When reminders go” looks
right."), then a quiet green **Agreed**. Where something is still the
team's to decide, Doodle gives that panel, point, rules row or screen part
an **open**, its question in a few words: the board marks the spot
quietly (a dashed slot with the question), and Doodle asks the same
question in the chat's question box, one at a time. Doodle redraws with
the answer. Diagram boxes tagged `:::open` or `:::decided` get the same
dashed or green look. The drawings use Kobble's own colours and soft panels.
Doodle is also told the product's design pages and tokens (colours, fonts,
corners) at every turn, so a drawing of a screen looks like the product
([the factory folder](../factory-folder.md#the-design-pages)); showing the
tokens to a drawing's frame waits for the frame itself (card #466).

## Where it lives

- The record: `drawing` in the board's things (`packages/core/src/kobble/drawing.ts`, `schemas.ts`).
- Doodle's tools and the answers: `packages/server/src/extensions/explorations/drawings.ts`, its line on the board Doodle reads in `drawing-words.ts`.
- The card: `packages/dashboard/src/extensions/explorations/board/drawing-node.tsx` and `drawing-forms.tsx`.
- When Doodle draws: the guide's **Draw first, on the board** (`packages/skills/guides/exploration-coach.md`).
