---
status: accepted
date: 2026-12-05
decision-makers: the maintainer
---

# Quick questions answered by voice

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

In a voice call with Doodle, a quick question's answers were only on the
screen: the voice said Doodle's words but not the answers, and what the
person said always went as their own words, so the question folded as
answered in their own words even when they named one of the answers.

## Considered Options

- Leave voice as own words only.
- Let Doodle read the answer from the words itself, in its next turn.
- Read the answer on the page: say the answers, light the one heard, and
  send a clear answer as the tap.

## Decision Outcome

Chosen: read it on the page, as the mockup of the chat parts shows.

- Doodle's message is said with the open question's answers short at the
  end ("A, B or C?", the word for "or" in the page's language); a statement
  to confirm is said with "Is this right?". The lines under the answers
  are for reading, not said.
- During a call the numbers always show. While the person speaks, the
  answer whose words they say lights up; when no answer's words are said,
  the place they name ("the second", "die dritte", "il primo"). Articles
  that are also "one" (un, una, uno) don't count.
- When they stop, a clear answer is sent as the tap would be; with
  several, every answer whose words were said; a yes without a "not"
  confirms. Anything else is sent as their own words, as before.
- Tapping still works during the call.

### Consequences

- Good, because a question can be answered without looking or touching.
- Good, because the chat and Doodle's memory stay the same plain words as
  for a tap.
- Bad, because a sentence naming two answers picks none (one to pick), so
  it goes as their own words.

## More Information

[Explorations](../reference/features/explorations.md),
[Voice](../reference/features/voice.md),
[decision 0044](0044-one-set-of-chat-parts.md).
