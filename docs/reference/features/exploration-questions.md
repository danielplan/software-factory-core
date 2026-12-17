# Quick questions in an exploration

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Explorations](explorations.md)

**Type:** Reference · Answers: how does Doodle ask the team a quick question in an exploration's chat, how is it answered with a tap, and why does only one question wait at a time?

## What it does

The chat's question box checks that the team and Doodle are on the same
page, and asks the open question of a drawing on the board; decisions are
drawn on the board first, the open spot marked
([decision 0029](../../decisions/0029-quick-questions-in-the-chat.md),
narrowed by [decision 0068](../../decisions/0068-doodle-draws-first.md)).

- **In the chat** (Doodle's `ask` tool, `asks.ts`): which of two or three
  readings of their own words they meant, a fact only they know, a drawing's
  open question, or that it is ready. One question per answer, asked last
  in the turn (after the board and the plan). Two kinds: **answers**, two or
  three short answers to tap (each at most 40 letters, an optional short
  line under it and an icon from a short list of plain words, `ASK_ICONS`),
  the question shown above them, and **Own words…** as the last row, written
  right there and sent as a message; and **ready**, two to four lines of
  what they will get with **Hand off** and **Change something** (refused
  while a choice is open;
  [what you'll get](what-you-will-get.md)). Boards from before may hold
  **confirm** and **result** cards; they show as they were
  ([decision 0044](../../decisions/0044-one-set-of-chat-parts.md)). A
  question longer or with more answers than that is refused, so Doodle says
  it again.
- **The question stands alone**: it is the last thing in the chat. What
  needs explaining comes before it; the chat draws no line saying Doodle asked
  (the step `ask`, which `said-pieces.ts` leaves out, also in older
  conversations), and the words Doodle writes after a question that was shown
  ("Question's shown above…") are dropped, live and kept (`kept-steps.ts`);
  its steps after it (board, plan) are kept
  ([decision 0098](../../decisions/0098-doodles-question-stands-alone-and-technical-ideas-are-clues.md)).
- **No technical quiz**: Doodle asks about the how only when the answer changes
  something the person would notice, and describes that difference, not the
  code; a technical idea from the team is taken as a clue to a problem it looks
  for in the code (`exploration-technical-ideas.md`).
- **One question at a time**: while ways or a choice wait on the board to
  be picked, `ask` is refused; while a question waits in the chat, a new
  choice is refused. Ways the team never tapped, because it went on past
  them (a prototype is built on one, or it keeps working in one), are not
  asked about: Doodle settles them itself with `pick_way`, says so in one
  line ("We're working in B, so I took B"), and the refusal says so; hand-off
  never waits on such a pick. A refused `ask` is not shown, so Doodle asks
  the question in words instead. Doodle thinks and explains first and asks
  last, and a question about how something behaves over time is drawn on the
  board first (states and moves, or a flow) with the open spot marked. An open spot of a drawing whose answers are clear
  carries them (`data-choices`), tapped under the drawing and said to
  Doodle at once, so it is not asked in the chat too. A real question to the
  team drawn in the picture with `data-say="…"` says those words as the team's
  message when clicked, but not inside a way still waiting for its pick
  ([drawings](drawings.md)).
- **On the board**: choices between ways the product could go, with
  their trade-offs; decisions worth seeing again at hand-off; what the
  Expert checks against; prototypes, diagrams, the plan; numbers that
  belong to the product (a slider).
- **A tap is the person's own message** ("Who it's for: When to refill",
  "Yes, that's it", in their language), so the chat, `conversation.md`,
  Doodle's memory and the usage log stay plain words
  (`POST /api/kobble/explorations/answer`). The question then folds to a
  quiet "Answered" (what was picked is their message under it) and cannot
  be answered twice, also when the person writes something else instead.
  A tap shows loading at once: the tapped answer a spinner, the others
  disabled, and Doodle as working, until the question folds to the pick
  (`choices-sending.ts`, `ask-widget.tsx`).
- **In a voice call** the same question is answered by voice
  (`lib/voice/heard-choice.ts`, `voice-answer.ts`): Doodle says its words,
  then the answers short at the end ("Fuel soon, Next refill or Something
  wrong?"; a statement with "Is this right?"); the numbers always show;
  while the person speaks, the answer whose words they say lights up (else
  the place they name, "the second", "die dritte"); when they stop, a
  clear answer is sent as the tap, a yes confirms, and anything else goes
  as their own words. Tapping still works during a call
  ([decision 0046](../../decisions/0046-quick-questions-by-voice.md)).
- **Kept with the conversation**: the question rides on Doodle's message
  in `conversation.md` (`<!-- ask: {…} -->`), so it is there after a
  reload, open or folded. It is put under the answer of the turn that
  asked it once the turn is over; an answer that said nothing else says
  the question. A turn that fails drops it. The page draws the question
  once, in the box: when a message ends with its box's question, said the same or loosely
  (case, punctuation, bold), that last paragraph is left out (`withoutQuestion` in
  `said-pieces.ts`), after steps as well; the steps and other words stay,
  and what is kept does not change.
- **For the study**, the usage log records each question shown
  (`ask-shown`) and how it was answered (`ask-answered`: what was picked,
  or own words).
