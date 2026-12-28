---
status: Expert parts superseded by 1177
date: 2026-12-25
decision-makers: the maintainer
---

# Explore is one open talk: cards, a plan as one text, and a read as it is sent

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

An exploration had grown many kinds of things on its board (sketches, choices,
tables, ways side by side), a plan kept as lines to agree one by one, and rules
in code that held the hand-off until every line was settled. A team that wanted
Doodle to work differently had no place to say so, and each new kind of thing
needed its own screen, tool and rule. How does one talk stay open, and how can
a team change how it goes?

## Considered Options

- Keep the kinds and add more settings.
- One kind of thing (a card), a plan as one text, and instructions in files a
  team can replace; Kobble keeps only the promises.

## Decision Outcome

Chosen: the second. There are no stages. Doodle coaches (draws early, one
question at a time) and the Expert argues against (warns, never blocks). Both
work from their own folder of texts (`skills/doodle/`, `skills/expert/`), and
a project's own `factory/doodle/` or `factory/expert/` wins. A card has no
type. The plan is one Markdown text per exploration with three parts. Sending
it is read once by the Expert; what it finds is said once, and sending the
same plan again leaves the points to the builder.

Kobble holds only the promises: what a person wrote, drew or added is never
changed or removed by an agent; no version is lost; a card cannot reach the
page, the sign-in or the network; only a person sends or drops.

This replaces:

- [0082](0082-explorations-open-up-then-narrow-down.md): ways are cards, and
  the ones not taken are put away, never removed; the board no longer has its
  own layout for ways.
- [0088](0088-doodle-explores-with-sketches-first.md): Doodle still draws
  early, on a card with no type instead of a drawing.
- [0090](0090-every-exploration-has-a-world-made-from-general-states.md): the
  made-up world stays, for the running app only; its general states are no
  longer offered.
- [0102](0102-a-prototypes-states-are-the-moments-of-the-feature.md) and
  [0037](0037-the-board-shows-ideas.md): the running app is a card with
  addresses, one per moment; there are no states rows, lanes or variants.
- [0094](0094-explorations-open-up-technical-ways-and-try-them.md): technical
  questions are cards like any other, with no sets of their own.
- [0096](0096-doodles-assumptions-hold-the-hand-off.md): the hand-off is no
  longer held in code. There are no lines to agree; code cannot tell from a
  text whether something was said, so the Expert reads the talk next to it.
- [0110](0110-each-question-once-and-controls-made-on-demand.md): a control
  made on demand is a card, run in the same sealed frame.

### Consequences

- Good, because a team changes how Doodle works with a line in a file, and an
  upgrade leaves it alone.
- Good, because one kind of thing needs one screen, tool and rule.
- Bad, because the hand-off no longer refuses anything Doodle proposed alone:
  it relies on the read, and a team may send anyway.
- Boards made before open as they are; their old kinds are only read by the
  agents.

## More Information

[1125](1125-an-exploration-is-a-short-talk.md) changes the head and how a card
looks and is joined.

[Explorations](../reference/features/planning/explorations.md) says how it works.
