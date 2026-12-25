---
status: accepted
date: 2026-12-25
decision-makers: the maintainer
---

# Sieve gives goals and Bolt plans while building

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A handed-off bug got Bolt's plan from a quick look at the code, before
anything was run. The guess counted as agreed, and nothing asked whether the
fix corrected the cause.

## Considered Options

- Keep the quick plan and mark it as a guess.
- No plan at hand-off: the card says what should be true, Bolt finds the way
  and proves the cause, and the feature check asks whether it was corrected.

## Decision Outcome

Chosen: no plan at hand-off. Sieve says what should be true and why, never how
to build it; the try-out says only what was seen. Bolt plans when building
(`implement`, its page for bugs); only an explored card keeps its agreed
plan. A bug fix that covers up goes back once, then to Review. When the goal
itself is the question, the card goes to Explore and the same card goes on
once agreed.

A clear bug the try-out has seen goes to To do by itself, unless a person has
had a hand in it; the rule is code, not Sieve's files.

### Consequences

- Good: no guess is built as if it were agreed.
- Bad: building takes longer to start than from a ready plan.

### Confirmation

`bug-check.test.ts`, `goal-question.test.ts`, `by-itself.test.ts`.
