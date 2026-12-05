---
status: accepted
date: 2026-12-05
decision-makers: the maintainer
---

# One set of chat parts: answers as rows, a tinted confirm

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Doodle's quick answers were big two-line pills that wrapped unevenly in
the narrow chat, with "Own words…" floating beside them. Sprocket's quick
replies were small pills of their own. The same kind of question looked
different in each chat, and a statement to confirm looked like any card.

## Considered Options

- Keep the pills and only add icons.
- One set of parts for every chat: answers as rows in one group, with
  icons, own words written in place, and a confirm on a light tint.

## Decision Outcome

Chosen: one set of parts (`components/ai-elements/choices.tsx`,
`confirmation.tsx`), copied exactly from the agreed mockup
(kept in the maintainer's workspace).

- **Answers** are rows in one quiet group: an icon for each (Doodle
  picks one of a short list of plain words, `ASK_ICONS`), the answer, a
  plain line under it. One is sent with a tap; with several, the ticked
  ones go together, or "None of these".
- With one to pick, **Own words…** is the last row and becomes a box to
  write in, right there; Enter sends it as a normal message.
- Answered, a question folds to a quiet "Answered"; what was picked is
  the person's message under it.
- In Doodle's chat, 1 to 4 pick a row while nobody is writing; the
  numbers show on hover.
- **Confirm** sits on a light tint under "Is this right?". Once confirmed,
  the statement stays quietly in the chat, so what was agreed is still
  read.
- The chat's button back to the newest words sits centred, round.
- Sprocket's quick replies are the same rows. Tinker's progress stays a
  status message, never a question.

The tap still sends the person's own words (decision 0029); nothing about
what is kept changes, beyond an optional icon on an answer.

### Consequences

- Good, because a question reads the same in every chat, and its answers
  are easy to scan and tap.
- Good, because own words no longer send the person away from the
  question.
- Bad, because rows take more height than pills for very short answers.

## More Information

[Explorations](../reference/features/explorations.md). Next: the same parts
in a voice call, the answer heard lighting up while the person speaks.
