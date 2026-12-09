---
status: accepted
date: 2026-12-09
decision-makers: the maintainer
---

# A prototype without a choice

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Doodle could make a prototype only from a choice on the board: its options
became the prototype's variants, an arrow led from the choice to them. When
there was one obvious way, the guide had Doodle draw a choice with that one
option, recommended, just to start the prototype. Every prototype came with
a choice, also where nothing was chosen, and the team saw a question with
one answer. How does a prototype of one way come on the board?

## Considered Options

- A choice of one option, as before.
- A prototype of one way, without a choice; a choice only when there are
  two ways or more.
- No choices for prototypes at all: every way a new idea beside the first.

## Decision Outcome

Chosen: a prototype of one way, without a choice.

- `make_prototype` takes either a choice (its options as variants, as
  before) or one way (`way`: its name and what it is). The prototype of one
  way has that way as its one variant, no choice and no arrow into it.
- An exploration has one prototype: a way given while it has one is
  refused, with what to do instead (change it, or a new idea beside it).
- Another way next to it is a new idea (`change_prototype` with `newIdea`),
  a variant beside the first, compared on the board with **Choose this
  one**, as before; keeping one marks a choice only when the variants
  answer one.
- A choice stays for a real decision between ways, with its trade-offs,
  drawn when there are two ways or more. The guide and the opening turn
  say so; boards that have a choice of one option read as before.

### Consequences

- Good: the board shows a choice only where something is decided.
- Good: nothing changes for prototypes made from a choice or for older
  boards.
- Bad: a one-way prototype has no choice to point back to at hand-off; the
  agreed prototype carries the decision, as an idea without a choice did.
