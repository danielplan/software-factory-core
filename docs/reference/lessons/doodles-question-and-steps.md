# Lessons from Doodle's question and the steps in its words

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit in how Doodle's quick question and its steps are kept and drawn in the chat, and what do we keep doing because of them?

- **A guide line did not keep Doodle from writing after its question; the
  place that keeps its words does.** "Think and explain first, ask last"
  was in the guide, and Doodle still wrote "Question's shown above. Tap one …"
  after the box. Keep: `KeptSteps` (`packages/server/src/coach/kept-steps.ts`)
  drops the words written after a question that was shown, live and kept; the
  steps after it (board, plan) stay. A refused question clears that, so the
  plain words that follow it stay. The guide says the same, but nothing relies
  on it ([card 642](../../../factory/runs/issue-642-doodles-question-stands-alone.md)).
- **A tool's step carries what it was about, so match the step by its name
  and not its whole text.** The `ask` call is reported as
  `Using ask (setup): <the question>`, kept as `<!-- step: ask | the question -->`.
  Matching `<!-- step: ask -->` only missed every question with words, in the
  refused check as well as the new one. Keep: `isAsk` in `kept-steps.ts` takes
  both forms, and the tests feed the line with its question.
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
  The server (`withWords` in `explorations/asks.ts`) adds the question's words
  to any turn that said nothing but steps, so the message is often steps then
  the question, and the words stayed above the box. Keep: `withoutQuestion`
  leaves out the last paragraph when it is the box's question, after steps and
  words too, and its tests feed steps then question, the `ask` mark then
  question, words then question, and a last paragraph that is only alike. The
  page changes, not what is kept, so old conversations read right
  ([card 669](../../../factory/runs/issue-669-question-shows-once.md)).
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
  ([card 690](../../../factory/runs/issue-690-chat-first.md)).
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
  ([card 690](../../../factory/runs/issue-690-chat-first.md)).
- **An answer Doodle offers needs a tool behind it.** It offered "Drop it", had
  only `remove`, and wrote "Dropped". Keep: what a person can do by a button and
  may ask Doodle for gets a tool running the same function, and the tool's
  answer is what Doodle says
  ([card 878](../../../factory/runs/issue-890-first-build-under-878.md)).
