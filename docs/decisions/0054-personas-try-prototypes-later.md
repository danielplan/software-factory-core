---
status: accepted
date: 2026-12-07
decision-makers: the maintainer
---

# Personas trying a prototype waits for later

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A prototype's card on the exploration board had **Let Mia try it**: the
exploration's first persona used the prototype for a day and told Doodle
where it got stuck. Personas do test the live app (Testing), and that
works. Letting them try prototypes from the board is not where the team's
attention is now, and the button invited a step nobody takes yet.

## Considered Options

- Keep the button on every prototype card.
- Take the button off the board; keep the path in the server for later.

## Decision Outcome

Chosen: take the button off the board, keep the path.

- The prototype card has no **Let … try it** any more.
- The server's `test` board action, the waiting of Tinker behind a test
  (`test-wait.ts`) and the notes to Doodle (`test-notes.ts`) stay, so the
  button can come back without new work.
- A test already run still shows on its card.
- Testing the live app with personas does not change.

### Consequences

- Good, because the prototype card is quieter and shows only what the
  team uses.
- Bad, because the server keeps code no screen reaches until the button
  comes back.

## More Information

[Explorations](../reference/features/explorations.md),
[Testing](../reference/features/testing.md).
