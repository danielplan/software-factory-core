---
status: accepted
date: 2026-12-15
decision-makers: the maintainer
---

# Doodle explores with sketches first; prototypes come after a pick or when asked

[Knowledge base](../index.md) · [Decisions](index.md)

Supersedes [0084: Sketches have no word limits, the ways are stacked prototypes, and there is no caption](0084-sketches-have-no-word-limits-and-ways-are-prototypes.md)
where it makes the ways of an exploration prototype variants.

## Context and Problem Statement

Since 0084 Doodle opened every exploration with real prototypes. A prototype
costs time and money (a copy of the product, a server, a build); a drawing
takes seconds. Doodle started prototypes before anything was explored. When
should a way be a prototype?

## Considered Options

- Keep prototypes as the ways, always.
- Draw the ways first; build a prototype once a direction is picked and the
  team wants to try it, or when they ask.

## Decision Outcome

Chosen: the second.

- **The ways are drawings.** Two to four really different `way` drawings,
  stacked under each other and picked with **Pick this way**, whether they
  differ in what a person sees (a screen of the real product, its layout and
  labels) or in how it works (a flow).
- **A prototype follows the pick, or a request.** After the pick Doodle offers
  one line: try the picked way as a prototype? It builds one on yes, and sooner
  only when the team asks.
- **Variants only for a detail** that needs trying in the real product, never
  to compare ways.
- The opening, the coach guide and the `draw` and `prototype` tool
  descriptions say so.

### Consequences

- Good: the first answer is seconds, not a build, and costs no copy or server.
- Bad: a team sees a screen as a drawing, not in the real product, until they
  ask for a prototype.
- A company has to do nothing: the guide and the tools ship together.
