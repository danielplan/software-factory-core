---
status: accepted
date: 2026-12-23
decision-makers: the maintainer
---

# Every step of the build ends with a typed finish

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A build ended with a typed finish
([0105](0105-the-builder-ends-with-a-typed-finish.md)), the other steps with a
`STATUS` line, and the feature check's result was read out of the Markdown it
wrote. Cards with proven work stopped for their form: a missing heading, "pass"
for "Proven", a sentence under "Not proven". Each fix made the reading more
complicated.

## Considered Options

- Read more shapes of the Markdown, and ask the agent to correct the text.
- A second agent that reads the text and says what it means.
- The same `finish` tool for every step, with the check's promises as fields.

## Decision Outcome

Chosen: the tool for every step. Each step may give only the results that fit
it. The feature check reports each promise with a verdict of two words and its
evidence. The factory decides from those fields alone and writes the readable
Proof itself.

### Consequences

- Good, because a slip in form is refused while the agent can still correct it,
  and no longer stops a card.
- Good, because the reading of `STATUS` lines, Proof blocks and section headings
  is gone.
- Bad, because an agent that cannot reach the tool cannot end a step at all.
- A check still stops the card when a promise is really not proven.

## More Information

[How a step ends](../reference/features/stuck-cards.md#how-a-step-ends),
[the feature check's proof](../reference/features/feature-check-proof.md).
