---
status: accepted
date: 2026-12-15
decision-makers: the maintainer
---

# Every exploration has a made-up world, made from the product's data and general states

[Knowledge base](../index.md) · [Decisions](index.md)

> Partly superseded by
> [decision 0102](0102-a-prototypes-states-are-the-moments-of-the-feature.md):
> a prototype's states are the moments of the feature, and sets of data are
> offered only when Doodle names them. The world and how it is made still hold.

Builds on [0085: Doodle finds the holes and asks](0085-doodle-finds-the-holes-and-asks.md),
whose prototypes show the cases found as states.

## Context and Problem Statement

A prototype could show other states (empty, busy, a problem) only when its
product named a made-up world, or its project named situations for its own
demo. Every other product showed one state, or states from fixed text. How
does every prototype show as many states as possible, from data?

## Considered Options

- Every product writes its own situations before a prototype is made.
- The factory has one fixed set of rows for all products.
- Doodle makes the world from the product's own data, and the factory makes
  the general states from it.

## Decision Outcome

Chosen: the last one.

- Every exploration has a world, kept beside it (`world.json`) with its states
  (`states.json`); the builder never gets them, and no later exploration does.
- A product with situations of its own starts from them; a product with none
  has a blank world (only the states that differ) until Doodle makes it with
  `make_world`: rows in the product's tables, who is signed in, what grows. The
  factory makes empty, first visit, busy, very long values, service failing,
  slow load and old record from them; a state that shows the same as an earlier
  one is left out. Doodle adds every state it finds with `add_state`.
- A state may carry `failing` or `slow_ms`; the kits' pretend backends answer
  503 or late, so the app's problem and loading screens show.
- The frame's row is called State and shows for every product with a choice.
  A project that names `prototype.situations` keeps its own switch.

## Consequences

A company has to do nothing: the core ships it. A product made from a starter
before this keeps its copy and does not act on the flags until the team copies
the change.
