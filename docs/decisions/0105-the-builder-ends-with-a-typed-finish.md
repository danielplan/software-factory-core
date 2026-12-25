---
status: superseded by 0990
date: 2026-12-21
decision-makers: the maintainer
---

# The builder ends a build with a typed finish

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A build session ended with a `STATUS` word and free text. A stop could have an
empty or generic reason, and the Factory page could not tell a question from a
broken tool or a real give-up.

## Considered Options

- Keep the `STATUS` line and ask for more in the prompt.
- A tool with typed fields, refused until they are complete.

## Decision Outcome

Chosen: the tool, served over MCP for one session. The page reads the kind of
stop and its fields from the finish itself, never from words in a comment.

### Consequences

- Good, because every stop says what happened and what the owner does next.
- Bad, because the other steps still end with a `STATUS` line: two ways to end.

## More Information

[Stuck cards](../reference/features/stuck-cards.md#how-a-step-ends).
