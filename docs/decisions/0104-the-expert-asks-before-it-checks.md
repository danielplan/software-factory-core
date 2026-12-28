---
status: superseded by 1177
date: 2026-12-17
decision-makers: the maintainer
---

# The Expert asks before it checks

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The Expert checks the plan well but never asked the team about their own
business, so the questions they did not think to ask stayed unasked. Tried on
frozen situations on one model: the checking Expert never asked about a real
situation (0 of 11 replays); letting it ask in its own guide asked in 2 of 5
replays of one situation and 0 of 3 of another; a separate step that only asks, run
before anything is drawn, asked a useful question in 5 of 5 and 3 of 3 and
stayed quiet on a trivial visual change in 3 of 3. Its question changed two
of Doodle's three options when run live. And "Why?" only repeated the
point's own line. Where does asking happen, and what does Why? give?

## Considered Options

- Let the checking Expert ask too, in its guide.
- A separate step that only asks, run after Doodle's drawing.
- A separate step that only asks, before anything is drawn.

## Decision Outcome

Chosen: the third.

- **A step of its own** with its own guide (`expert-asks.md`): one question
  about what really happens, or `null`. The checking guide keeps its job
  and only points to it.
- **Before the drawing, not after**: it is asked when Doodle first calls a
  tool to draw, make a choice or start a prototype, and Doodle is refused
  until the team's next words (or "skip") answer it. Once more before
  Doodle's hand-off, when something important is still assumed.
- **A question, not a point**: a chat message with no buttons, answered by
  writing in the chat.
- **Nothing company-specific in a guide** ([0049](0049-the-expert-rests-every-point-on-known-knowledge.md)):
  the question comes from the exploration's own idea, board and chat.
- **Why? explains**: a short Expert turn with a worked example and the
  principle, six lines at most.

### Consequences

- A tool call of Doodle's may wait for the Expert's turn (up to four
  minutes) the first time it draws.
- The usage log records each question with the model that asked it.
