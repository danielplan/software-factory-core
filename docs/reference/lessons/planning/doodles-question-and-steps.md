# Lessons from Doodle's question and the steps in its words

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Lessons](../index.md)

**Type:** Reference · Answers: which traps have we hit in how Doodle's quick question and its steps are kept and drawn in the chat, and what do we keep doing because of them?

- **An order at the end of every turn shapes every answer.** "Update the board
  and the plan, then answer in two sentences", with words after the question
  dropped, made Doodle answer a question back with silence. Without any order,
  Claude Code still kept the plan and drew, but Codex mostly did neither and
  listed answers in plain text. Keep: the turn's prompt names only what an
  agent cannot know (`KEEP_UP` in `turn-prompt.ts`), nothing about how to
  talk, and a change to it is tried on both
  ([decision 1202](../../../decisions/1202-doodle-talks-like-a-normal-agent.md)).
- **A step stays in the kept words when the page does not draw it.** The
  server needs the mark to tell a refused question from a shown one, and
  conversations from before still hold it. Keep: the page leaves the step out
  (`said-pieces.ts`), so old and new messages read the same; a message of only
  that step draws nothing, and the live chat shows what Doodle is doing until
  there is something to show. Deleting the mark would have meant rewriting
  kept conversations.
- **A fix for a message's shape is tested on the shapes the server really
  keeps, not on the one that was seen.** #642 hid the question's words only
  when they were the whole message, because the test fed "only the question".
  The server then added the question's words
  to any turn that said nothing but steps, so the message is often steps then
  the question, and the words stayed above the box. Keep: `withoutQuestion`
  leaves out the last paragraph when it is the box's question, after steps and
  words too, and its tests feed steps then question, the `ask` mark then
  question, words then question, and a last paragraph that is only alike. The
  page changes, not what is kept, so old conversations read right
  ([card 669](../../../../factory/runs/issue-669-question-shows-once.md)).
  Not seen in a real Doodle: a build copy has no AI key, so the page check
  was left to the owner.
- **Logic the dashboard tests must reach goes in a `.ts` file.** The tests run
  on plain Node, which cannot load a `.tsx` component; the splitting of words
  and steps lives in `said-pieces.ts` for that reason.
- **A guide at its size limit gets a guide of its own.** The main guide was
  over 1,200 words and may not grow, so the rules for a team's technical idea
  went into `exploration-technical-ideas.md` (listed in `doodleGuides()`),
  as #621's did ([card 609's lesson](doodles-guide-and-tools.md)). Tests that
  lock a guide's wording by regex also lock its line breaks in the tests that
  do not squash spaces: rewrap a line and one fails.
- **Not proven by a test: how well Doodle follows the new guide rules** (find
  the cause of what a person calls buggy in the code, say what their idea
  would and wouldn't fix, ask only what they would notice). It is a model's
  behaviour; watch it in real chats.
- **What opens the canvas is a list of kinds, not "anything but the idea".**
  An exploration a page started opens as a chat and jumps to its canvas at the
  first drawing, choice or prototype (`shownOnBoard` in `dock-jump.ts`).
  Counting every board thing but the idea card would jump at once, since
  Doodle's first turn writes what it heard and the plan. Keep: a new kind of
  thing on the board is a choice for that list, not a default
  ([card 690](../../../../factory/runs/issue-690-chat-first.md)).
- **A tapped answer stays "sent" until the question folds.** The tap's request
  returns before the question folds, so clearing the loading state on success
  would show the answers live again for a moment (reasoned from the code, not
  seen). Only a refusal clears it (`useAnswer` in `ask-widget.tsx`). Not
  proven in a browser in this run.
- **A call that starts Doodle's first turn must go out once.** The dock told
  the server an exploration was in the window from an effect; React's
  development double run sent it twice, the second first turn closed the
  first, and the window said "The conversation was closed". A test of the
  route cannot see this, only the page in a browser (seen with Explore on a
  signal). The dock now tells it once for each exploration (`useChatFirst`).
  The server's `begin` guard still has a gap for two calls at once (see the
  run's Later)
  ([card 690](../../../../factory/runs/issue-690-chat-first.md)).
- **An answer Doodle offers needs a tool behind it.** It offered "Drop it", had
  only `remove`, and wrote "Dropped". Keep: what a person can do by a button and
  may ask Doodle for gets a tool running the same function, and the tool's
  answer is what Doodle says
  ([card 878](../../../../factory/runs/issue-890-first-build-under-878.md)).
- **Something Doodle must say in passing is asked for at the moment it happens,
  and it cannot come after a question.** Guide lines alone had Doodle say what
  it had kept in 1 of 6 messages: it wrote and asked in one go, and words after
  the box were then dropped. Keep: a `PostToolUse` hook speaks right after the write
  (`write-guard.ts --after`), `ask` is refused once while the last memory step
  has no words after it (`keptUnsaid`), and the reminder is in the turn's
  prompt (`memory/agents.ts`). Then 6 of 6 said it in a first message and 5 of
  6 in a second (the sixth wrote nothing)
  ([card 1028](../../../../factory/runs/issue-1028-shared-memory.md)).
- **A run that throws left the turn "working" for good.** `ran` in
  `talk-parts.ts` turns it into a failed run, so Stop and the next message work.
- **What the team must read is written by Kobble, not asked of the model.**
  Lines Doodle was to "say once" (a clash, what was carried over) reached the
  team in 1 of 4 turns, dropped, or reworded to an ordinary question, and were
  gone for good; stronger wording did not help. Keep: put such a line into the
  chat as data the page words (`memory-note.ts`), tell the model only what to
  do with the answer, and keep it until it is in the chat
  ([card 1028](../../../../factory/runs/issue-1028-shared-memory.md)).
