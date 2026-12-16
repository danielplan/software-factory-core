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
