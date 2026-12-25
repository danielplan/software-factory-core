---
status: partly superseded by 0043
date: 2026-12-04
decision-makers: the maintainer
---

# The board shows ideas, not every change

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A prototype's lane ([decision 0036](0036-a-prototype-is-one-lane.md))
drew every version as a box and every Explore from here as a row of its
own. A morning of small fixes filled the lane with boxes that differed by
a word or a colour, and explored rows stayed on the board as loose
branches. The team wants to see the ideas they are weighing, not the
log of every change.

## Considered Options

- Keep a box per version; fold small ones by size of change.
- Ideas: a small change updates the idea in place; a new box only for a
  new idea to compare; going back to an older idea drops the ones after.
- Ideas, with Explore from here kept as a way to branch.

## Decision Outcome

Chosen: ideas, without Explore from here.

- A small change (a fix, a tweak, Fix it from the Expert, wording, a
  colour, a threshold) makes no new box: it updates the idea the team is
  on. Its box shows a quiet "3 changes"; opening it lists them, newest
  first, each with Go back to this (as before: a commit on top).
- A new box only for a new idea: a different answer to the question,
  something the team would want to compare. Two ways to do it are two
  ideas side by side, both running live: variants and versions fold into
  the one idea.
- Keeping one idea drops the others with their code, as before (Keep A,
  drop B). When the one kept is new, the idea it was compared with stays
  left of it on the path.
- Going back to an older idea is undo: every idea after it goes from the
  board (git keeps everything). The board only ever shows the path the
  team is on and the ideas compared now. Explore from here and its extra
  rows are gone.
- Doodle decides by itself whether a change is a new idea, by one test:
  would the team ever want to compare it with what is there now? It says
  so in one line ("I'll try this as a new idea next to A").
  `change_prototype` takes `newIdea` and a short name; the default is a
  change in place. The separate `another_way` tool is folded into it.
- Old histories, where every version was a box, read as ideas:
  consecutive versions with the same variants are one idea. The board's
  record is unchanged (`startsFrom` and `on` are still read, no longer
  written).
- Doodle and the Expert read the ideas and their change counts.

This supersedes decision 0031 (Explore from here) and the parts of
decision 0036 that draw a box per version and a row per explored branch.
The lane itself (one framed thing, moved as one, forking for ideas
compared, the choice's arrow at the fork, folding) holds.

### Consequences

- Good, because the board shows what the team is deciding between, and a
  long session of fixes stays one box.
- Good, because no loose branches stay on the board.
- Bad, because a change that later turns out to be worth comparing was
  made in place; going back to it and asking for a new idea brings it back.
- Bad, because branching from an older version without undoing what came
  after is no longer possible on the board.

## More Information

[Prototypes](../reference/features/prototypes.md).
