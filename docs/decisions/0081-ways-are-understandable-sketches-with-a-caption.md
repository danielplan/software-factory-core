---
status: accepted
date: 2026-12-14
decision-makers: the maintainer
---

# Doodle's ways are sketches you can understand at a glance, with a short caption

[Knowledge base](../index.md) · [Decisions](index.md)

Partly superseded by [0084: Sketches have no word limits, the ways are stacked prototypes, and there is no caption](0084-sketches-have-no-word-limits-and-ways-are-prototypes.md).

Refines [0068: Doodle draws first](0068-doodle-draws-first.md) and
[0077: Doodle decides the rest, draws in HTML, and has a slim set of tools](0077-doodle-decides-the-rest-and-draws-in-html.md).

## Context and Problem Statement

Decision 0068 made the ways pictogram sketches with a short title and one
line. Since 0077 Doodle draws HTML or SVG, but the ways stayed small
pictograms. The team found them barely understandable, and the three ways of
one question were hard to tell apart without reading the chat. How does
someone who has not followed the chat understand each way?

## Considered Options

- Keep the pictograms and add more words to each.
- Draw each way as what it is about, understandable on its own, with a
  short caption.

## Decision Outcome

Chosen: the second.

- **Draw what the choice is about.** A **screen** when the ways differ in
  what a person sees: the product's real layout and labels, the one thing
  that differs marked. A **logic sketch** when they differ in how it works:
  a small flow, the order of steps, or what happens when (three short
  timelines). Both may be in one exploration.
- **The bar:** someone who has not followed the chat understands each sketch
  at a glance. A sketch that needs explaining does not pass. It is said in
  Doodle's guide where it draws ways, replacing the pictogram wording.
- **A caption under each way:** two or three short lines, what happens and
  the trade-off (`caption` on the `draw` tool, kept on the drawing and shown
  under it). Each line is at most 80 letters; the tool refuses a way without
  its caption, or a line too long, with why. As everywhere, the limit is kept
  where Doodle writes the words, and the board never cuts one with "…".

### Consequences

- Good: a way can be told from the others, and chosen, on the board alone.
- Good: the caption is outside the drawing, so the drawing keeps its limit of
  short labels.
- Bad: a screen of the real product is a bigger drawing than a pictogram, and
  nothing yet measures whether Doodle's sketches meet the bar; it is looked at
  in the first real explorations.
- A company has to do nothing: the guide, the tool and the board ship
  together; boards with earlier ways show them as before, with no caption.
