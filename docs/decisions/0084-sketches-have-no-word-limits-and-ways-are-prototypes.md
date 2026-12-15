---
status: accepted
date: 2026-12-14
decision-makers: the maintainer
---

# Sketches have no word limits, the ways are stacked prototypes, and there is no caption

[Knowledge base](../index.md) · [Decisions](index.md)

Supersedes [0081: Doodle's ways are sketches you can understand at a glance, with a short caption](0081-ways-are-understandable-sketches-with-a-caption.md)
where it gives each way a caption and limits what a drawing's words, and
[0082: Explorations open up, then narrow down](0082-explorations-open-up-then-narrow-down.md)
where it lays the ways out in a row. Changes the limits of
[0077: Doodle decides the rest, draws in HTML, and has a slim set of tools](0077-doodle-decides-the-rest-and-draws-in-html.md)
and of the question box.

Partly superseded by [0087: Doodle explores with sketches first](0087-doodle-explores-with-sketches-first.md)
where it makes the ways prototypes.

## Context and Problem Statement

Doodle's tools refused a sketch for its words: a label of nine words, more
than ninety words in all, a caption line of eighty-one letters, an answer to
tap of forty-one. Doodle then shortened a sentence the team needed, and the
refusals cost turns without making a sketch any safer. The ways were also
drawn only as sketches, in a row that did not fit a narrow board, and each had
a caption outside the sketch. Which checks protect people, and which only
police content?

## Considered Options

- Keep the limits and raise them (more words, longer captions).
- Keep the safety checks only, and leave length to the guide's advice.

## Decision Outcome

Chosen: the second.

- **Only safety is refused.** A sketch holds no script, event handler, frame,
  form or network address, and the frame has no script and no network either.
  Its words are never counted or cut: no limit on a label's words or letters,
  on the total, on an open spot's name or its `data-choices`. Short labels are
  advice in Doodle's guide. The size cap stays only as a bound on what the
  board keeps (60,000 letters), never on what is said.
- **The question box and the choices likewise.** The length of a tap's label
  and line, of the ready lines, of a way's name and its line is advice; the
  structure rules stay (one open choice at a time, two or three answers or
  ways, each way with its line).
- **No caption.** The `caption` field goes from the `draw` tool and the board.
  Words that explain a sketch go inside it. Boards that hold a caption still
  open; it is no longer shown.
- **Icons are inline SVG.** Doodle draws small icons as SVG shapes in the
  product's own icon style; no icon font and no linked file (both need a
  network address, which stays refused).
- **Ways are prototypes.** Doodle proposes prototypes, not only sketches: the
  ways of an exploration are variants of a prototype (`prototype` `start`, then
  `variant`), and a pick keeps one. Sketches stay for logic and flows beside
  them (a drawing with a `way` is still picked with **Pick this way**).
- **One column.** The board stacks the ways of a choice and the variants of a
  prototype under each other, never in a row.
- The board shows every label and choice fully: it wraps, it never cuts one
  with "…".

### Consequences

- Good: a sketch is as long as the idea needs, and the team reads it whole.
- Good: the team compares real, openable prototypes from the first answer.
- Bad: nothing now stops a sketch from becoming a wall of text; the guide's
  advice and the team's reading are the only guard.
- A company has to do nothing: the guide, the tools and the board ship
  together. A prototype a person placed by hand keeps its variants in a row
  from where it was put.
