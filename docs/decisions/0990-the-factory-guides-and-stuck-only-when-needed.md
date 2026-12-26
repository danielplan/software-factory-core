---
status: partly superseded by 1041
date: 2026-12-25
decision-makers: the maintainer
---

# Short pages, one page per card, and stuck only when a person is needed

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The builder's agents followed about 16,000 words of guides and ended every
step by filling in a form. Kobble read the form and stopped a card when a
field, a proof or a folder was wrong. Cards waited for a person although
nothing needed one. How much should Kobble ask of an agent, and when should it
ask a person?

## Considered Options

- Keep the forms and checks, and make them more forgiving.
- Give the agent one short page, read one word, the ticks and a question, and
  stop only when a person is needed.

## Decision Outcome

Chosen: the second. The steps and their order stay
([decision 0115](0115-build-all-tests-try-it-merge.md)).

- Each agent step reads one short page: `build` or `try-it`. They replace the
  skills of the build line. A project adds its own in `factory/build/` or
  `factory/try-it/`.
- Kobble reads three things from an agent: the word a step ends with, the
  ticks (`- [x]`, `- [ ]`) on the card's page, and a question asked with
  `ask`. It never judges or corrects the rest.
- Every card gets one page, written by whoever tried it, in free text with
  pictures. It shows in Review and opens the pull request.
- A card merges by itself only when Try it says `works`, every line is ticked
  and Auto-merge is on. An open line is no fault: the card waits in Review.
  [Decision 1041](1041-try-its-word-decides-a-merge.md) replaces this: the
  word decides, and open lines stop nothing.
- Something that went wrong is tried again, after one and after five minutes.
  A person is asked when there is something to decide or to grant, the same
  thing failed three times, or the builder used its sessions up.
- No page or first message limits an agent's time or effort. The limits in the
  code (ten minutes for one command, three hours for a session, the rounds)
  only catch something that hangs or goes round in circles; they are not a
  budget, and no page mentions them as one.
- The step "Check if main fixes it" is gone; Build looks first.

This replaces [decision 0105](0105-the-builder-ends-with-a-typed-finish.md)
and [decision 0107](0107-every-step-ends-with-a-typed-finish.md) (typed
finishes). It narrows [decision 0113](0113-the-drawn-line-is-the-whole-logic.md):
"everything proven" now means the ticks and the word, not a checked proof; and
[decision 0106](0106-a-card-that-cannot-be-checked-goes-to-review.md): a card
that cannot be tried goes to Review because Try it says `needs you`.

### Consequences

- Good: far fewer stops, and a first message of a few hundred words.
- Good: the owner reads what was seen in the words of who saw it.
- Bad: a tick is taken at its word; nothing checks what stands under it.

### Confirmation

`packages/server/test/card-page.test.ts`, `step-tools.test.ts`,
`retries.test.ts` and `four-steps.test.ts`.
