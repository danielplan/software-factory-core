---
status: Expert parts superseded by 1177
date: 2026-12-27
decision-makers: the maintainer
---

# An exploration is a short talk: one question at a time, the rest when asked

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

An exploration had grown long to read: headers over the chat, long answers,
helpers under every question, notes about the memory, and Expert points with
steps, a rule, a preview and a source, all open at once. Cards on the board
looked different from each other and often stood unconnected.

## Considered Options

- Shorten answers in code: hold back, refuse or cut what is too long.
- Keep two kinds of change apart: how things look in Kobble's code, when
  something happens and how much is said in Doodle's and the Expert's files.

## Decision Outcome

Chosen: the second. No code holds a message back, refuses one or cuts it.
This changes parts of [0985](0985-explore-is-one-open-talk.md) (the head and
the card), of [1028](1028-one-shared-memory.md) (how the chat shows the
memory) and of card 1024's shorter Expert points.

- Nothing stands over the chat. Who speaks is said at the message, and what is
  folded or quiet can always be opened.
- The Expert's point is a title, two sentences and a why in its own words,
  with links. It needs no rule or source. Do it does what the second sentence
  says.
- What Doodle remembered is one small note with Forget it. Only a rule for
  everybody is asked.
- Every card has one frame and is joined to the one it came from, unless
  Doodle says otherwise. The board moves to each new card.

### Consequences

- Good: a person reads less and can still open everything.
- Good: a team changes when the Expert is called and how much is said in its
  own files.
- Bad: how short Doodle is rests on its files and is checked by trying it, not
  by a test.
- Bad: a line another computer wrote while Doodle answered can show as
  remembered.

## More Information

[Explorations](../reference/features/planning/explorations.md),
[Doodle and the Expert](../reference/features/planning/doodle-and-expert.md).
