---
status: accepted
date: 2026-12-15
decision-makers: the maintainer
---

# Doodle walks the journeys, digs from each step, and checks the plan before hand-off

[Knowledge base](../index.md) · [Decisions](index.md)

Builds on [0085: Doodle finds the holes and asks, instead of filling them as Proposed](0085-doodle-finds-the-holes-and-asks.md).

## Context and Problem Statement

Doodle thought a feature through against a general list (other data, other
people, other moments). A feature that needs a tool or model the person's
install does not have, such as speech interviews on an install made before the
model existed, was only found in the built result, and a plan could reach
hand-off with a Tech line like "an established service" or an Expert point
still open. How does Doodle find what a step needs, and what happens when it
is missing?

## Considered Options

- A longer fixed list of problems to check.
- Code that checks the plan before hand-off.
- Doodle walks each journey and checks the plan itself, in its guide, with
  Hand off sent to Doodle as a turn.

## Decision Outcome

Chosen: the last one, in a guide of its own
(`packages/skills/guides/exploration-journeys.md`), read at every turn with the
main one, which is past its word limit and may not grow. No new service. Code
is only what carries the click to Doodle (below) and draws the summary.

- **Walk the journeys.** Doodle draws the feature as journeys on the board:
  each step as a real person on today's install, with what it needs (tools,
  models, data, permissions). In the chat it leads one step at a time and
  digs from the step itself, asking what if it is not there. Each problem is a
  red card beside its step; the team taps what to do.
- **An Install offer.** A tool a feature needs that an existing install lacks
  is planned as an Install offer (the factory's setup installable), with the
  steps to fix it by hand when the install fails. Nothing new is built for
  this here.
- **A readiness check before hand-off.** Every journey step is covered in
  UI/UX and in Tech, every Tech line names a real tool, and no Expert point is
  open. Hand off, in the top bar, the wrap-up and Sprocket's window, no longer
  hands off at once: it sends Doodle a turn (`explorations/hand-off-check`),
  which runs the check first. Gaps are asked in the chat, and only a plan that
  passes shows the summary of what they will get; the team's yes to that
  summary hands it off (Doodle's `hand_off`, as it already did). The owner
  asked for this after seeing that a prompt alone could not reach a button that
  never called Doodle.
- **The summary is short.** The `ready` card holds at most four short lines of
  what they get, and Doodle checks it against the latest decisions before
  showing it. At first it also drew the journeys (each step with what it
  needs) and every settled point; that was too long to read before pressing
  Hand off, and once contradicted a decision. Journeys, needs, settled points
  and checks stay in the plan now, for the builder and Doodle.
- The new guide stays short (a test holds it under 400 words).

## Consequences

A company has to do nothing: the guide and the page ship with the core.
The old route `explorations/hand-off` stays for scripts. Explorations have
more questions before hand-off and fewer surprises after it. Whether Doodle
follows the guide on a past feature is tried by hand, not by a test.
