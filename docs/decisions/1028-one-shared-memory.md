---
status: accepted
date: 2026-12-26
decision-makers: the maintainer
---

# One shared memory, written while people talk

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

What people say they like and what is true about their product was lost, or
kept in several places: the Expert's house rules, Sieve's own page, and design
pages that learned only when a card was built.

## Considered Options

- Keep each agent's own place, and keep learning design rules from the plan.
- A store of Kobble's own with tools to write it.
- Small Markdown files in the project that agents write with their file tools,
  shared on a branch of their own.

## Decision Outcome

Chosen: the third. It takes the place of learning design rules through the
plan ([decision 0109](0109-design-rules-only-from-the-team.md)): a correction
is written while people talk, so it is not lost when an idea is never built.
Rules still come only from what the team said or picked.

### Consequences

- Good: one place a person can read and correct; every agent works by it.
- Good: nothing has to be built or pressed for it to be shared.
- Bad: a file can be written that nobody reviews; names, addresses and keys
  are held back, the rest is as good as the agent's care.

## More Information

[The shared memory](../reference/features/shared-memory.md).
