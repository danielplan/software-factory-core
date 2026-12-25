---
status: accepted
date: 2026-12-24
decision-makers: the maintainer
---

# Build, all tests, try it, merge: the same code is never tested twice

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The agent tried a card in the browser first and all tests ran last. For eight
cards of one day, building took about 12% of the time, the tests with their
waiting and the check of main about 45%, and trying out about 34%. A card was
tried, then found red, and tested again after every change of anything, a run
file too. Which order, and what is run again?

## Considered Options

- Keep the order and make each step faster.
- Run all tests before the feature is tried, keep which code passed them, and
  run again only what a change calls for.

## Decision Outcome

Chosen: four steps, **Build → All tests → Try it → Merge**.

- Refactor and Record learnings are not steps: Build ends with them.
- All tests run for every card, before it is tried.
- The code that passed is kept, without the runs folder. The same code is
  never tested twice. This replaces "main moved" of
  [decision 0113](0113-the-drawn-line-is-the-whole-logic.md), whose limit on
  the rounds stays.
- Try it is not made again unless the product changed for the card since.
  That holds for Resolve and the owner's Merge too, which walk the runner's
  steps and then look again
  ([decision 0058](0058-resolve-only-brings-main-in.md) walked none). Changes
  it asks for there, or something newly open, bring the card back to Review.
- A test that fails in an untouched file and passes alone does not stop a
  card; it gets a card of its own.

### Consequences

- Good: what a machine finds is found before the agent spends time.
- Good: a run file or a picture costs no test run.
- Bad: a fix made while trying costs one more test run.
- Bad: a check that a product's `verify` runs after its tests is not run when
  a test is then passed alone, so tests go last.

### Confirmation

`packages/server/test/four-steps.test.ts` counts the test runs and the tries,
and `flow-drawing.test.ts` walks every arrow of the line.
