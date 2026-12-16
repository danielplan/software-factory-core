---
status: accepted
date: 2026-12-15
decision-makers: the maintainer
---

# Explorations open up technical ways too, and can try them

[Knowledge base](../index.md) · [Decisions](index.md)

Builds on [0082: Explorations open up, then narrow down](0082-explorations-open-up-then-narrow-down.md).

## Context and Problem Statement

Explorations open up what a person sees (two to four ways, then a pick), but
the technical how was left out of the plan, and showed up only as a tool
choice. For a feature whose result depends on the how (an AI pipeline, a data
model, what builds up over time) the team could not compare technical ways, nor
try them before picking. In one case a manual trial of four approaches outside
Kobble changed the direction. How do technical ways get the same open-up and
narrow-down, and a try?

## Considered Options

- Leave it to the builder, as before.
- A new kind of board card or a new tool for technical ways.
- The same ways Doodle already draws, marked technical, with a guide for when
  and how, and tries built by Doodle in the exploration's copy.

## Decision Outcome

Chosen: the last one.

- **A way may be `technical`** (`draw`'s `technical: true`, the drawing's
  `technical` field). It is a logic sketch (pipeline, data model, where the AI
  sits) tagged "Technical way" on the board. Picking a way removes only the
  other ways of its own set, so product and technical ways stand side by side
  and each set is picked on its own; the question box waits for either set.
- **A guide of its own** (`exploration-technical-ways.md`, read at every
  turn; the main guide is past its limit and does not grow): only when the how
  changes the result, never on a plain screen feature; two to four ways, the
  Expert called once to weigh them (its tool allows that one unasked call);
  narrow down like product ways; the code inside stays the builder's.
- **A try is built by Doodle, not by new code:** one small script or prompt per
  way in the exploration's copy, never touching the live product's data, run on
  the same input (the product's real material only where the team agrees,
  otherwise the made-up world), shown side by side with a few numbers on top.
  A mix is tried as a new way.
- The picked way and its try result go on the plan's Tech line as proof.

## Consequences

A company has to do nothing: the guide and the field ship with the core, and an
old board reads as before. Whether Doodle opens technical ways where it should,
and runs the tries well, is tried by hand on a feature like it, not by a test;
tests hold the guide's words, the separate picks and the gallery's card. Tries
use the copy's own tools, so a hosted model's cost is said before a run.
