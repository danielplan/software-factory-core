# Drawings

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what are the drawings Doodle puts on an exploration's board, and how does the team answer them?

## What it does

A **drawing** is the open question drawn on the
[exploration's](explorations.md) whiteboard in a few seconds, in the form
that settles it, instead of a prototype of the whole idea
([decision 0067](../../decisions/0067-doodle-draws-first.md)). Doodle adds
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

A drawing with invented names, amounts or figures is marked **Made-up
names and figures**.

## Answering a drawing

Under each drawing: **Yes**, **Change** and **No**. Yes and No are said in
the conversation at once ("Yes to “When reminders go”."); Change opens a
line for the team's words and says them ("Change “When reminders go”: a
second one after 14 days"). Doodle goes on at once: a yes becomes an agreed
line on the plan card, a change is redrawn in place, a no is taken off or
drawn another way. A redrawn drawing is answered again.

## Where it lives

- The record: `drawing` in the board's things (`packages/core/src/kobble/drawing.ts`, `schemas.ts`).
- Doodle's tools and the answers: `packages/server/src/extensions/explorations/drawings.ts`, its line on the board Doodle reads in `drawing-words.ts`.
- The card: `packages/dashboard/src/extensions/explorations/board/drawing-node.tsx` and `drawing-forms.tsx`.
- When Doodle draws: the guide's **Draw first, on the board** (`packages/skills/guides/exploration-coach.md`).
