# Quick questions in an exploration

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Explorations](explorations.md)

**Type:** Reference · Answers: how does Doodle ask the team a quick question in an exploration's chat, how is it answered with a tap, and why does only one question wait at a time?

## What it does

Each question is asked once
([decision 0110](../../decisions/0110-each-question-once-and-controls-made-on-demand.md)):
`ask` makes it. One a tap answers is tapped in the chat, or on the sketches or
[comparison table](interactive-sketches.md) it `shows`; one that takes more
is answered only in an interactive sketch.

- **In the chat** (Doodle's `ask` tool, `asks.ts`): which of two or three
  readings of their own words they meant, a fact only they know, a drawing's
  open question, or that it is ready. One question per answer, asked last
  in the turn (after the board and the plan). Three kinds: **sketch** (no
  question box: the board moves to the sketch), **answers**, two or
  three short answers to tap (each at most 40 letters, an optional short
  line under it and an icon from a short list of plain words, `ASK_ICONS`),
  the question shown above them, the recommended one marked, and **Or say it in
  your own words** set apart; and **ready**, two to four lines of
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
- **One question at a time**: while one is open, in the chat or on the board
  (an unsent [interactive sketch](interactive-sketches.md) is one),
  `ask` is refused and so is the hand-off. It is tapped in either place, both
  show the pick and Doodle hears it once; their own words answer it too. Ways
  the team never tapped, because it went on past them, are not asked about:
  Doodle settles them with `pick_way` and says so in one line. A refused `ask`
  is not shown, so Doodle asks in words. A real question to the team drawn in
  a picture with `data-say="…"` says those words as the team's message when
  clicked ([drawings](drawings.md)).
- **On the board**: sketched ways, comparison tables, prototypes, diagrams;
  choice cards made before decision 0110.
- **A tap is the person's own message** ("Who it's for: When to refill",
  "Yes, that's it", in their language), so the chat, `conversation.md`,
  Doodle's memory and the usage log stay plain words
  (`POST /api/kobble/explorations/answer`). The question stays, the pick marked
  green with **Change** on the last one, and the other answers gone.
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
