---
status: accepted
date: 2026-12-14
decision-makers: the maintainer
---

# Doodle finds the holes and asks, instead of filling them as Proposed

[Knowledge base](../index.md) · [Decisions](index.md)

Supersedes the part of
[0077: Doodle decides the rest, draws in HTML, and has a slim set of tools](0077-doodle-decides-the-rest-and-draws-in-html.md)
where Doodle decides what is not the team's and writes it as proposed, and
the rule in [0075](0075-you-decide-still-shows-what-will-be-built.md) and
[0004](0004-hand-off-card-is-the-plan.md) that what nobody discussed is
filled in as _Proposed_.

## Context and Problem Statement

After the guide was rewritten slim, Doodle stopped thinking of other data and
other situations, and left what it did not ask as "Proposed": an audio
exploration said "an established speech-to-text service" and never asked which
one, its cost or where the audio goes. The team saw the choice first in the
built result. How does Doodle find the holes before the hand-off?

## Considered Options

- Ask about every proposed line before a hand-off.
- Keep Doodle filling holes, with a longer list of what to cover.
- Doodle fills a hole only when the team hands it over ("you decide"); it
  otherwise finds the holes and asks them, one at a time.

## Decision Outcome

Chosen: the last one, in the guide only.

- After a way is picked, Doodle **thinks it through** against other data,
  other people, other moments and what the product already has, and brings the
  cases that change the design to the board, one at a time. Obvious ones it
  decides and writes on the plan. The prototype shows the cases as states.
- **Tooling is the team's**: which service or model does each job, local or
  hosted, its cost, where the data goes, what the owner sets up. Doodle looks
  up two or three named tools and asks with their trade-offs; only a tool
  with no real trade-off it names itself. A plan line says the named tool.
- Plan lines are **decided** (by the team) or **left to Doodle** (the team
  said so, as the reason). A hole still open at hand-off is asked in the
  chat first. The spec writer for explorations without a plan card does the
  same: what was not settled goes under Open points.
- How it is built inside the code stays the builder's and is not planned.
- Pacing is unchanged: one question at a time.

## Consequences

A company has to do nothing: the guide ships with the core. Plans have fewer
_Proposed_ lines and more questions before hand-off.
