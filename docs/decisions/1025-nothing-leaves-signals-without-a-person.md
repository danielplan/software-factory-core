---
status: accepted
date: 2026-12-25
decision-makers: the maintainer
---

# Nothing leaves Signals without a person

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

[Decision 0921](0921-sieve-is-an-open-agent.md) let a clear bug the try-out had
seen move to To do by itself, where Bolt builds it and it can merge. Pressing
**Go through them** is meant to sort. Somebody who only wants to sort does not
expect work to start, and the first such fix had not been seen from start to
finish.

## Considered Options

- Keep it, with a switch to turn it off.
- Sieve sorts and tries out by itself; a bug goes to the factory only when a
  person presses **Hand off**, one press for all that are ready.

## Decision Outcome

Chosen: the second. Which bugs are ready stays in code (`ready.ts`), and Sieve
has no tool to hand off. A switch to send bugs by themselves again is not built.

### Consequences

- Good: sorting never starts work.
- Good: a ticket somebody edited or planned next can be ready too, as a person
  decides now.
- Bad: a clear fix waits until somebody looks.

### Confirmation

`ready.test.ts`: a try-out that ends with "seen" moves no card.
