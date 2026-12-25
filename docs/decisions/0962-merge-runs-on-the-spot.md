---
status: accepted
date: 2026-12-25
decision-makers: the maintainer
---

# Merge does it on the spot

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The owner's **Merge** on a card that main had moved past put the card back in
To do. It waited for a free place and for Bolt, walked the runner's steps and
Try it again, and could come back to Review instead of merging. The owner had
already said yes. What should Merge do?

## Considered Options

- Keep sending the card back through the line, and make that walk faster.
- A merge job that starts at once, outside the line's places.

## Decision Outcome

Chosen: **Merge means merged.** This changes
[decision 0058](0058-resolve-only-brings-main-in.md) and, for Merge and
Resolve, [decision 0115](0115-build-all-tests-try-it-merge.md).

- The job uses the steps that exist: bring main in, `resolve-conflicts` for
  the files that clash, all tests (the agent fixes red ones, one round),
  merge. No check of main, no Build, **no Try it**, also when settling the
  clash changed the product: the card says what the agent changed.
- It takes no place of "Cards at once", runs while Bolt is off or waits to
  restart, and a restart of Kobble waits for it.
- One merge at a time, in the order pressed. It is kept beside the card runs,
  so it goes on after a restart.
- It stops only with a question: a clash that keeps both sides cannot be
  found, or tests still red. The card stays in Review.
- Still merged is exactly the code that passed all tests; main moving on
  meanwhile starts it again, three times at most.
- A card that merges by itself and finds main moved uses the same job.
- Resolve is the same job without the merge.

### Consequences

- Good: a merge takes the tests' time and a few minutes, not a build.
- Good: it waits for nothing but the merges before it.
- Bad: what a settled clash changes in the product is not tried in the
  running app; the tests and the owner's later look are what catch it.
- Bad: Stop while the agent settles keeps only what it committed, and Stop
  during the tests takes effect when the check finishes.

### Confirmation

`packages/server/test/merge-job.test.ts` and `merge-job-stop.test.ts`.
