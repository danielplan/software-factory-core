---
status: accepted
date: 2026-12-07
decision-makers: the maintainer
---

# Doodle follows up once Tinker is done: one question, or ready to hand off

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Doodle took no turn when Tinker finished a prototype: it heard what Tinker
did with the team's next words, so the chat stayed short
([0042](0042-a-conversation-one-step-at-a-time.md)). In use, the chat then
went quiet after every prototype, and nobody said what was still missing
or whether it could be built: the team had to work out on their own what to
do next.

## Considered Options

- Keep Doodle quiet after Tinker.
- Doodle follows up with one short turn, judging for itself whether the
  build still needs something.
- The same, with a fixed check (every plan line agreed) before it may say
  ready.

## Decision Outcome

Chosen: Doodle follows up and judges for itself.

- **When.** Tinker is done (made or changed, whether or not the page
  started; not when it failed), and the Expert has looked, if the moment
  was one for it. Not when the Expert raised a point (the team answers
  that first), while the team is talking, or while Tinker is on a
  prototype of the exploration or has a change waiting.
- **What.** One short answer: the one question that matters most when
  something the build needs is missing or unclear, or one line that it is
  ready to hand off, with `wrap_up` (Send it to be built under it). It
  passes nothing to Tinker and does not repeat Tinker's words.
- **No fixed check.** Lines still only proposed do not hold it back:
  Doodle judges whether the build has what it needs.

### Consequences

- Good, because after every prototype the team hears what is next.
- Bad, because the chat has one more message per prototype; it is one
  short answer, and none when the Expert spoke.
