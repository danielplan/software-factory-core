# A running app joined to what it is built from

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: when does a prototype get its arrows on the board, from which things, and what happens to them when the build fails?

## From the moment it starts

Doodle's `run_app` tool names what a prototype is built from in `basedOn`:
the ids of things on the board (a drawing, an idea, a choice). The arrows are
drawn when the prototype goes on the board, not after the build: its card
shows "being built" with an arrow from each of those things, so the team sees
what it was meant to be.

- **`start`**: one arrow from each thing in `basedOn`.
- **A build that fails or is stopped** keeps the card and its arrows, with
  what went wrong on the card: nothing takes them away.
- **A thing that is not on the board** refuses the start, with its id, and
  nothing is put on the board.

## What is not drawn yet

The team's own sketch cards sit on the board's own layer, not as cards the
layout places, so an arrow from one is kept in the board but not drawn yet.

The code: `withBasis` (`versions.ts`) over `linkedFromAll` (`board-things.ts`),
called from `ExplorationPrototypes.start`.
