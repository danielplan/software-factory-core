# Quick questions in an exploration

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Explorations](explorations.md)

**Type:** Reference · Answers: how does Doodle ask the team a quick question in an exploration's chat, how is it answered with a tap, and why does only one question wait at a time?

## What it does

The chat's question box checks that the team and Doodle are on the same
page, and asks the open question of a drawing on the board; decisions are
drawn on the board first, the open spot marked
([decision 0029](../../decisions/0029-quick-questions-in-the-chat.md),
narrowed by [decision 0068](../../decisions/0068-doodle-draws-first.md)).

- **In the chat** (Doodle's `ask` tool, `asks.ts`): "did I get you
  right?", which of two or three readings of their own words they meant,
  a fact only they know, whether to go on, or a drawing's open question
  (several to tick when more than one can go in). Two kinds: **answers**, a question
  with two to four short answers to tap (each at most 40 letters, an
  optional short line under it and an icon for each from a short list of
  plain words, `ASK_ICONS`; one is picked, several only when the question
  asks for more), the question shown above them (Doodle does not repeat
  it in its message), the answers one per row in one quiet group, 1 to 4 picking a
  row while nobody writes, with one to pick **Own words…** as the last row,
  written right there and sent as a message; with several, the ticked
  ones are sent together, or **None of these**; and **confirm**, a statement on a light
  tint under "Is this right?", with **Yes, that's it** and **Change
  it** (the cursor goes to the chat's box); once confirmed, the statement
  stays quietly above "Answered"
  ([decision 0044](../../decisions/0044-one-set-of-chat-parts.md)). A question longer
  or with more answers than that is refused, so Doodle says it again.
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
  the question. A turn that fails drops it.
- **For the study**, the usage log records each question shown
  (`ask-shown`) and how it was answered (`ask-answered`: what was picked,
  or own words).
