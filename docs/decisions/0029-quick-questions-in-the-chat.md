---
status: accepted
date: 2026-12-04
decision-makers: the maintainer
---

# Quick questions in the chat, product decisions on the board

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Since [decision 0026](0026-doodle-asks-the-goal-the-expert-punches-holes.md)
Doodle asks for the goal first, with two or three tap answers when they
help. It wrote those answers as plain text in its message ("A few possible
answers: …"), and the person had to type one back. Some small questions
also ended up as choice cards on the board, where they stayed in view long
after they mattered. At the same time the chats were home-made, each a
little different, and an Expert point came as one long block that was hard
to read in a narrow column. How should a question that only moves the
conversation along be asked, and how should the chats be built?

## Considered Options

- Keep answers as text, the person types one back.
- Every question as a choice card on the board.
- A quick question in the chat for what only moves the conversation along,
  a choice on the board for what shapes the product; the chats on shadcn's
  AI Elements patterns.

## Decision Outcome

Chosen: quick questions in the chat, decisions on the board, built on AI
Elements.

- **The rule.** An answer that only moves the conversation along is a
  widget in the chat: goal questions, "is this right as written?", one
  detail ("15 or 30 minutes?"), which of a few short readings was meant.
  An answer that shapes the product and should stay visible and
  comparable is a card on the board: choices between ways the product
  could go with their trade-offs, decisions worth seeing again at
  hand-off, what the Expert checks against, prototypes, diagrams, the
  plan, and product numbers on a slider.
- **Doodle's `ask` tool**, two kinds: `answers` (a question and two to four
  short answers, at most 40 letters each, one picked unless `several`,
  always with "Own words…") and `confirm` (a statement, "Yes, that's
  right" or "Change it"). The server refuses a question that does not fit,
  so Doodle says it again. Doodle never writes answers to pick as text,
  and never makes a choice card for a goal or a one-detail question.
- **A tap is the person's own message**, so the transcript,
  `conversation.md`, Doodle's memory and the usage log stay plain words.
  The question folds to what was picked and cannot be answered twice; when
  the person writes something else it folds as answered in their own
  words. It is kept on Doodle's message in `conversation.md`, so a reload
  shows it. A confirm on the goal agrees it, as agreeing on the Goal card
  does; it is how Doodle asks "is this right?" once it wrote the goal.
- **Kobble's chats are built on shadcn's AI Elements patterns** (Chat with
  the Message Scroller, Message, Prompt Input, Task for the folded steps,
  Suggestion and Confirmation for the quick questions): Doodle's group
  chat, Sprocket's window and the setup coach. They are copied as source
  into `components/ai-elements/` (MIT, from shadcn/ui), take plain props
  and need no Vercel AI SDK; the react-web-app kit names them for every
  product's AI chat.
- **An Expert point is read at a glance**: its area, the hole in one bold
  line (at most 90 letters), why folded under it (at most 160), and the
  fix as the Fix it button's words (at most 90). A longer point is sent
  back to the Expert once, to say it shorter.
- **No reading card over the board.** The chat already shows Doodle's
  steps; an empty board has one quiet line ("Doodle draws here once it
  understands your idea"), and Try again sits in the chat.
- **For the study**, the usage log records each quick question shown and
  how it was answered.

### Consequences

- Good, because answering a small question is one tap, and the board
  keeps only what is worth seeing again.
- Good, because every chat scrolls, folds and answers the same way, on
  patterns maintained by others.
- Bad, because Doodle has one more tool to choose well; its guide and the
  tool's words say when to use it, and the server refuses what does not
  fit.
- Neutral: older conversations have no quick questions and older Expert
  points are one text; both still show (an old point's first sentence as
  its hole, the rest folded).

## More Information

[Explorations](../reference/features/explorations.md#quick-questions-in-the-chat),
[decision 0026](0026-doodle-asks-the-goal-the-expert-punches-holes.md).
