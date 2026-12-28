# Steering a kobold

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md)

**Type:** Reference · Answers: what happens to words said while a kobold works, and how does the chat show where it took them in?

## What it does

While a kobold answers, the person can keep writing in its chat (**Send now**).
The words steer the answer being written, and the chat shows where:

1. **Waiting.** The message sits under the answer so far, with a quiet "waiting"
   line, until the kobold takes it in.
2. **Taken in.** Claude Code takes the words in at its next message, after the step
   it was on, or, when it was writing its last words, in the turn it answers
   them with. At that point the answer is split: what it wrote before, the
   person's message, what it writes after. The mark leaves the message.
3. **Not taken in.** A kobold that cannot take words into a turn answers them
   right after it, as one message, and the mark stays until then. Words
   Claude Code had, but never said it took in, count as answered in the
   turn's result: the mark goes when the turn ends. **Stop** takes the marks
   off and answers nothing said meanwhile.

A turn that is still getting ready (Doodle's waits for its browser) already
counts as answering: words said then are part of that turn, so they never start
a second one, and **Stop** ends it before it starts; what was said stays in the
chat, and is read with the next message. In an exploration's chat, a
second press of Send before the words have arrived is ignored.

The Expert has no turn of its own to steer: words in an exploration's chat go
to Doodle, and what the Expert finds meanwhile still comes.

## Where it lives

| Part                           | Where                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| When Claude Code took words in | `WarmClaude.tell` counts them; its next `message_start` (or the new `init` of its answer) calls `RunOptions.onTakenIn`         |
| The split answer               | `Talk` (`packages/server/src/coach/talk.ts`), one place for every chat kobold: the setup coach, ideas, Sprocket, Doodle        |
| What is stored                 | The answer as two messages with the person's message between them (`CoachMessage`); `waiting` marks a message not taken in yet |
| What the page shows            | `waiting` on a message, drawn by `ChatMine`; the answer being written sits above the waiting ones (`waitingFrom`)              |

## Checked and not checked

Checked: Claude Code's reports of taking words in, for both ways it does
(`warm-taken-in.test.ts`); the split, the marks, the order, with steps and
with none, Stop, and a turn still getting ready (`talk-controls.test.ts`). Not checked against a real
Claude Code: its exact moment of taking words in; the point is the next message
it starts, which is where it sees them.
