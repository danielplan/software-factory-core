---
status: accepted
date: 2026-12-04
decision-makers: the maintainer
---

# A prototype starts on the newest main

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A prototype's branch is cut from main when it is first made, and stays as
it was while the product moves on. A fix on main (a product's own start
script, say) never reached a prototype cut before it: the prototype kept
running the old code, and the board showed what the old code did. The
builder already brings in the newest main before its checks; prototypes
did not.

## Considered Options

- Leave the branch as it was cut; the team merges main by hand.
- Rebase the prototype's branch on the newest main when it starts.
- Merge the newest main into the branch when it starts or starts again.

## Decision Outcome

Chosen: merge the newest main into the prototype's branch when it starts
or starts again and main moved on since it was cut.

- A merge, never a rebase: every version already shown keeps its commit,
  so the history, its pictures and going back stay as they were. The
  merge is pushed like a version.
- Not while Tinker changes the prototype or a persona tests it: it waits
  in their line as a turn of its own, and once merged the prototype is
  started again on it.
- A merge that clashes is given up (aborted): the prototype starts on its
  branch as it is, and Doodle hears in one line that main could not be
  brought in, kept in the usage log. That main is not tried again until
  it moves on.

### Consequences

- Good, because a prototype runs on the product as it is now, as the
  builder's copy does.
- Good, because nothing the team saw changes: versions stay where they
  were.
- Bad, because the branch gets merge commits the team never asked for.
- Bad, because going back to a version from before a merge brings back
  that version's code without main's newer changes, until main moves on
  again.

## More Information

[Prototypes](../reference/features/prototypes.md); the builder's newest
main: `packages/server/src/extensions/factory/builder/newest-main.ts`.
