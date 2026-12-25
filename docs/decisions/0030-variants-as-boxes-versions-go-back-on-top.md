---
status: partly superseded by 0036
date: 2026-12-04
decision-makers: the maintainer
---

# Each variant is a box of its own; going back to a version adds it on top

[Knowledge base](../index.md) · [Decisions](index.md)

> How the board draws a prototype is superseded by
> [decision 0036](0036-a-prototype-is-one-lane.md): one lane, versions left
> to right, variants forking it. The history model here still holds.

## Context and Problem Statement

A prototype holds its variants (up to four) in one copy of the code, and
the board showed them as a row of letters on the prototype's card: one
screen, switched between. Comparing two ways meant clicking back and forth,
and "Choose" only existed as Doodle's `keep_variant`. Once Tinker changed a
prototype a few times there was no way to see what it was before, or to get
an earlier version back when a change made it worse. How does the team
compare variants at a glance, choose one, and go back to an earlier
version without losing what came after?

## Considered Options

- Variants as board things of their own (a new kind), each a card the
  layout places, kept in step with the prototype's variants.
- Variants as boxes inside the prototype's frame, side by side, each with
  its own live screen, drawn from
  the prototype's own variants; versions as the prototype's history on
  the board.
- Versions read from git each time (the branch's log), going back by
  resetting the branch to an old commit.

## Decision Outcome

Chosen: variants as boxes inside the prototype's frame, and a history on
the board whose going back adds a version on top.

- Each variant is drawn as its own box in the prototype's frame: its
  name, one-line difference, its own screen (that variant live at its own
  address, `?variant=B`, or its newest picture), Open, its own phone QR
  code and Choose this one. The variants sit side by side and nothing on
  the board switches between them; nothing has to keep a second record of
  them in step. Choose this one does what `keep_variant` does (the
  choice stays marked decided, the picked variant is the new baseline):
  the others go from the board and the code, and what was chosen over
  what stays as a note in the history, not as boxes.
- The prototype keeps its `history` on the board: each Tinker run (its
  commit, what was asked, Tinker's line), each choice, each going back,
  with what the board said of the prototype then (so going back brings
  its variants back too). Doodle and the Expert read the current version
  in the board text.
- Going back makes the old version's files a new commit on top of the
  branch (`git read-tree` of the old commit, then committed and pushed): no
  history is rewritten, a teammate's copy and origin only move forward,
  and every later version can be gone back to. It waits in Tinker's line
  and for a persona's test like any change.
- Each version's variants are photographed once it runs, on this computer
  only, for the boxes and the history.

### Consequences

- Good, because the variants are compared at a glance, each running on its own screen, and chosen with one
  button, and an earlier version is one button away, with nothing lost.
- Good, because the branch only ever moves forward, so pushing never needs
  force and the builder's prototype branch stays a plain history.
- Bad, because a variant box cannot be moved apart from its prototype on
  the board.
- Bad, because two or more live screens on one card load the prototype
  once per variant, side by side.
- Bad, because the pictures stay on the computer that took them: a
  teammate sees the sketch until their own prototype run photographs it.
- Bad, because the board keeps the newest 60 versions only.

## More Information

[Prototypes](../reference/features/prototypes.md). Separate board things
for variants were left out: two records of the same variants would drift
apart, and the layout would have to keep them together anyway. Resetting
the branch was left out: it rewrites what is pushed and loses the later
versions.
