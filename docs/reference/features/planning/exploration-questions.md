# Quick questions in an exploration

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md) · [Explorations](explorations.md)

**Type:** Reference · Answers: how does Doodle ask the team a quick question in an exploration's chat, how is it answered with a tap, and why does only one question wait at a time?

## What it does

Each question is asked once
([decision 0110](../../../decisions/0110-each-question-once-and-controls-made-on-demand.md)):
`ask` makes it. One a tap answers is tapped in the chat, or on a card; one that takes more
is answered only in an interactive sketch.

- **In the chat** (Doodle's `ask` tool, `asks.ts`): which of two or three
  readings of their own words they meant, a fact only they know, a drawing's
  open question, or that it is ready. One question per answer. Three kinds: **sketch** (no
  question box: the board moves to the sketch), **answers**, two or
  three short answers to tap (each at most 40 letters, a short line under it
  only when the name isn't enough, and an icon from a short list of plain words, `ASK_ICONS`),
  the question shown above them, the recommended one framed and marked
  **Suggested**; their own words go in the chat's box; and **ready**, two to four lines of
  what they will get with **Hand off** and **Change something** (refused
  while a choice is open). **Not sure?** under the answers opens **What
  do you mean?** and **What would you do?**: each asks Doodle that, and its answer comes with
  **Do that** (`ask-helps.tsx`). Boards from before may hold
  **confirm** and **result** cards; they show as they were
  ([decision 0044](../../../decisions/0044-one-set-of-chat-parts.md)). A
  question longer or with more answers than that is refused, so Doodle says
  it again.
- **The Expert's question** is the same, one box with what it noticed above
  the question and a quiet **Let Bolt decide** below
  ([Doodle and the Expert](doodle-and-expert.md#the-expert)). **Not sure?**
  also offers **What does the Expert think?**, which only says what it thinks,
  under the answers.
- **It talks first**: the person asks, Doodle answers in words, then goes on.
  Words it writes after asking stay, above the box; when it wrote none, the box
  stands alone, and the chat draws no line saying Doodle asked (the step `ask`,
  which `said-pieces.ts` leaves out)
  ([decision 1202](../../../decisions/1202-doodle-talks-like-a-normal-agent.md)).
- **No technical quiz**: Doodle asks about the how only when the answer changes
  something the person would notice, and describes that difference, not the
  code.
- **One question at a time**: a question nobody has said anything about yet
  holds up the next one and the hand-off.
- **It stays open** while the person asks or says something else, to be
  tapped. It folds on a tap, when Doodle asks another, or when Doodle says
  their words answered it (`ask`, kind `answered`); each turn's prompt names
  it. An unchanged question is not shown twice. What they'll get folds as soon
  as they write, so an outdated **Hand off** never stays. A refused `ask`
  is not shown, so Doodle asks in words. A real question to the team drawn in
  a picture with `data-say="…"` says those words as the team's message when
  clicked ([drawings](drawings.md)).
- **On the board**: a card's taps become words in the talk; choices made
  before are still tapped where they are.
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
  ([decision 0046](../../../decisions/0046-quick-questions-by-voice.md)).
- **Kept with the conversation**: the question rides on Doodle's message
  in `conversation.md` (`<!-- ask: {…} -->`), so it is there after a
  reload, open or folded. It is put under the answer of the turn that
  asked it once the turn is over. A turn that fails drops it. The page draws the question
  once, in the box: when a message ends with its box's question, said the same or loosely
  (case, punctuation, bold), that last paragraph is left out (`withoutQuestion` in
  `said-pieces.ts`), after steps as well; the steps and other words stay,
  and what is kept does not change.
- **For the study**, the usage log records each question shown
  (`ask-shown`) and how it was answered (`ask-answered`: what was picked,
  or own words).
