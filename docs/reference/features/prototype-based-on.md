# A prototype joined to what it is built from

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: when does a prototype get its arrows on the board, from which things, and what happens to them when the build fails?

## From the moment it starts

Doodle's `prototype` tool names what a prototype is built from in `basedOn`:
the ids of things on the board (a drawing, an idea, a choice). The arrows are
drawn when the prototype goes on the board, not after the build: its card
shows "being built" with an arrow from each of those things, so the team sees
what it was meant to be.

- **`start`** (a new prototype, from a choice's ways or from one way, or work
  on one again): one arrow from each thing in `basedOn`.
- **`variant`**: one arrow from each thing the new variant comes from.
- **A choice's ways** keep their arrow from the choice, labelled with the
  ways' letters (A · B), as before; the choice need not be in `basedOn`. An
  arrow that is there is never drawn again, so its label stays. The other
  arrows have no label.
- **A build that fails or is stopped** keeps the card and its arrows, with
  what went wrong on the card: nothing takes them away.
- **A thing that is not on the board** refuses the start, with its id, and
  nothing is put on the board.

## What is not drawn yet

The team's own sketch cards sit on the board's own layer, not as cards the
layout places, so an arrow from one is kept in the board but not drawn yet.

The code: `withBasis` (`versions.ts`) over `linkedFromAll` (`board-things.ts`),
called from `ExplorationPrototypes.start` and `VersionKeeping.another`; the
guide Doodle reads is `exploration-prototype.md`.
