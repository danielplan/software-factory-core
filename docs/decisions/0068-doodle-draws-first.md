---
status: accepted
date: 2026-12-10
decision-makers: the maintainer
---

# Doodle draws first, on the board

[Knowledge base](../index.md) · [Decisions](index.md)

Refined by [0082: Explorations open up, then narrow down](0082-explorations-open-up-then-narrow-down.md) and by [0081: Doodle's ways are sketches you can understand at a glance, with a short caption](0081-ways-are-understandable-sketches-with-a-caption.md):
the pictogram sketches became understandable ones, as a screen or a logic sketch.

## Context and Problem Statement

An exploration leaned on prototypes: most answers ended in Tinker making or
changing one, a few minutes each, sometimes failing. Most open questions
are not about a screen at all (when something happens, what happens in
which case, what a customer reads), and the team decides by seeing and
reacting. The chat carried questions that shaped the product, and they
scrolled away. How does the team see the open question quickly, and keep
what matters in view?

## Considered Options

- Keep prototypes as the main picture, and make Tinker faster.
- Doodle changes a ready copy of the app itself, with no Tinker.
- Doodle draws the open question on the board in one of a few forms, in
  seconds; the real app only when the team asks.

## Decision Outcome

Chosen: Doodle draws first, on the board.

- A new kind of thing on the board, a **drawing** (`draw`, `redraw`), in
  one of nine forms: storyboard, timeline, rules, message, screen (a UI
  sketch in a phone or browser frame), screens (a flow of two to four),
  before and after, the data kept, a play-through. Doodle sends a few short words;
  the board draws them (changed 14 Dec 2026: Doodle draws what the choice is
  about, as an understandable sketch, a screen or a logic sketch, with a
  short caption; the pictograms are gone, see 0081).
- The board is only clicked; words go in the chat. **Every question is
  asked in one place, never both** (changed 11 Dec 2026: the team saw the
  same question on the board and in the chat): a choice between ways is
  picked on the board and not asked in the chat; anything else is asked in
  the chat's question box, while its drawing only names what is still open
  in a few words, never the question. **Looks right** in the drawing's bar agrees with it as
  drawn.
- What Doodle does shows step by step in the chat, each step with what it
  was about (the drawing's title, the file read), open while it works.
- A decision that is really the team's is an open row or a choice on the
  board, not only a question in the chat; the chat keeps quick questions.
- A prototype is made only when the team asks to try it in the app, or
  when how it feels is the one thing left.

### Consequences

- Good: a picture in seconds, not minutes, and nothing to fail.
- Good: what shapes the product stays on the board, where it is answered.
- Bad: the real app is seen later, at a prototype or at the pull request.
- Open: Doodle changing a ready copy itself (no Tinker) is the next step
  for "try it in the app".
