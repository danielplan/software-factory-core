---
status: accepted
date: 2026-12-14
decision-makers: the maintainer
---

# Explorations open up, then narrow down: ways in one row, the others removed on a pick

[Knowledge base](../index.md) · [Decisions](index.md)

Partly superseded by [0084: Sketches have no word limits, the ways are stacked prototypes, and there is no caption](0084-sketches-have-no-word-limits-and-ways-are-prototypes.md).

Refines [0068: Doodle draws first](0068-doodle-draws-first.md) and
[0081: Doodle's ways are sketches you can understand at a glance, with a short caption](0081-ways-are-understandable-sketches-with-a-caption.md).

## Context and Problem Statement

Doodle recommended one way from the first turn, the ways were scattered over
the board wherever the layout put them, and a way not picked stayed folded
under the picked one. The team wanted the board to be for brainstorming and
aligning first, and for the board to stay simple once they agreed. How does
an exploration open up, and then narrow down?

## Considered Options

- Keep the ways as they were: recommend from the start, ways wherever they
  land, the others folded away.
- Open up first (two to four ways, no recommendation), narrow down on a pick
  (the others removed), and let the board place the ways itself.

## Decision Outcome

Chosen: the second.

- **Open up, then narrow down.** At the start Doodle brainstorms two to four
  really different ways (what is there today is always one), and the team adds,
  combines or crosses out ways. Once a direction stands out, Doodle says so in
  one line and asks. It recommends only when it narrows down, not while it
  brainstorms. After the pick it works on that way only.
- **The board lays the ways out.** The ways of one choice (drawings with a
  `way`, A to D) stand next to each other in one row, or under each other in
  one column when the row is wider than the board can show (the board's width,
  zoomed out to half). It never depends on where Doodle draws them. A way a
  person dragged stays where they put it (`group-layout.ts`).
- **A pick removes the others.** The others leave the board with their
  arrows and marks (no fold, no "Considered" row); the picked one stays in
  place as the new baseline.

### Consequences

- Good: one clear row to compare, and a board that gets smaller as the team
  agrees.
- Bad: a way removed by a pick is gone; the team can ask Doodle to draw it
  again.
- A `choice` (ways that are no picture) is unchanged: two or three options,
  kept on the board once chosen.
- A company has to do nothing: the guide, the tool and the board ship
  together. A board from before that folded ways away no longer draws them.
