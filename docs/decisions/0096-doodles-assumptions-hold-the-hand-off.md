---
status: accepted
date: 2026-12-15
decision-makers: the maintainer
---

# Doodle's assumptions hold the hand-off until the team answers them

[Knowledge base](../index.md) · [Decisions](index.md)

Builds on [0085: Doodle finds the holes and asks, instead of filling them as Proposed](0085-doodle-finds-the-holes-and-asks.md)
and [0093: Doodle walks the journeys and checks the plan before hand-off](0093-doodle-walks-the-journeys-and-checks-before-hand-off.md).
Changes the rule that the plan alone never holds a hand-off back.

## Context and Problem Statement

In one exploration Doodle wrote nine plan lines as its own idea (nearly the
whole Tech part, plus states and testing) without asking the team, said "the
plan passes the check" and offered the hand-off. The builder would have built
those assumptions as agreed. A plan line carried only agreed or not, so "left
to Doodle by the team" and "Doodle thought of it" looked the same, and nothing
but the guide kept Doodle from handing off.

## Considered Options

- Keep it in the guide only.
- Hold the hand-off in code while a line is Doodle's idea, and tell the team.

## Decision Outcome

Chosen: the second.

- A plan line is **agreed** (the team), **left to Doodle** (`handedOver`: the
  team said "you decide", their words as why) or **Doodle's idea**: neither.
  Doodle sets `youDecide` on a line only for that reason.
- While any line, testing's too, is Doodle's idea, Doodle's `ask` with kind
  `ready` and its `hand_off` are refused with "I assumed N things; let's go
  through them". Hand off pressed is still a turn for Doodle; it goes through
  the lines one at a time with its pick, each Yes, Change or "you decide".
- The plan marks such lines (amber "Doodle's idea") and the Plan button counts
  them, so the team sees them before the hand-off, not after.
- The routes for scripts (`explorations/hand-off`) and the owner's assistant
  are unchanged.

## Consequences

A company has to do nothing: the guide and the page ship with the core. Lines
in plans made before this have no mark of being handed over, so those still
unagreed show as Doodle's idea and are gone through once.
