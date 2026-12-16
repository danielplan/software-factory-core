---
status: accepted
date: 2026-12-16
decision-makers: the maintainer
---

# Doodle's question stands alone, and technical ideas are taken seriously

[Knowledge base](../index.md) · [Decisions](index.md)

Builds on [0029: Quick questions in the chat](0029-quick-questions-in-the-chat.md)
and [0094: Explorations open up technical ways too, and can try them](0094-explorations-open-up-technical-ways-and-try-them.md).

## Context and Problem Statement

In one exploration Doodle's quick question was drawn as "Asked you a quick
question", then the question with its taps, then Doodle's own words "Question's
shown above. Tap one …". The team saw the machinery, not the question. In the
same chat a person asked "can't we just use react state for this?" because
something was buggy; Doodle answered "yes, in spirit", offered a setting of its
own to choose between, and never asked or looked up what was going wrong.

## Considered Options

- Tell Doodle in its guide to write nothing after a question.
- Also drop what it writes after a shown question, in code.

## Decision Outcome

Chosen: both. A guide alone is what failed to hold.

- **The question is the last thing in the chat.** `KeptSteps`
  (`packages/server/src/coach/kept-steps.ts`) drops the words Doodle writes
  after a quick question that was shown, live and in the kept conversation;
  the steps it takes after it (board, plan) are still kept. A question the box
  refused is not "shown", so the words that follow it stay.
- **Nothing says that it asked.** The page never draws the step `ask`
  (`said-pieces.ts`), also in conversations from before that still hold the
  mark; its line is gone from the three languages.
- **A technical idea is a clue to a problem.** A guide of its own
  (`exploration-technical-ideas.md`, the main one is over its size limit and may
  not grow): Doodle looks in the code for what is going wrong or asks what the
  person sees, then says what the idea would fix and wouldn't and whether
  something works better. It asks about the how only when the answer changes
  something the person would notice, and settles the rest on the plan.

## Consequences

A company has to do nothing: the guides and the page ship with the core. How
well Doodle follows the two guide rules in a real chat is not a test; it is
watched in the chats the team has.
