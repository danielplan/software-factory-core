# Card #642: Doodle's question stands alone, and technical ideas are taken seriously

Card: https://github.com/danielplan/software-factory-core/issues/642

## Plan and checks

1. `kept-steps.ts` (`KeptSteps`): once a quick question (step `ask`, with or
   without its words) was kept in a turn, the words written after it are
   dropped, live (`wrote`) and kept (`took`, `answer`); steps after it are
   still kept. A refused question clears the flag, so the words after it stay.
   The refused check now also matches `ask | the question`, the form a real
   call has (core's `activity.ts` puts the question after the tool).
2. Dashboard: `said-pieces.ts` (cut out of `said.tsx` so it can be tested)
   leaves the `ask` step out, also in old conversations; `said.tsx` draws
   nothing for a message of only that step; `Writing` shows the doing line
   until there is something to show. The `ask` line and icon are gone from
   `steps.json` (en, it, de) and `step-icons.ts`.
3. Guides: `exploration-coach.md` says a turn ends with words or a question
   and nothing is written after it (the guide is over 1,200 words and may not
   grow: 1,281 before, 1,274 now). Technical ideas as clues and no technical
   quiz are in a guide of their own, `exploration-technical-ideas.md` (read at
   every turn, `doodleGuides`), like #621's.
4. Docs: `exploration-questions.md`, decision 0097.

Checks: `talk-steps.test.ts` (words after a shown question dropped live and
kept, steps after it kept, a question only, a refused one keeps the words
after it, the question's words in the step), `exploration-ask.test.ts` (the
message of a turn with a question and words after it), dashboard
`said-pieces.test.ts` (the step is not drawn, old messages, no line in any
language), `exploration-guide-chat.test.ts` and
`exploration-technical-ideas.test.ts` (the guide's wording).

## Reach

- Only Doodle's chat keeps steps (`talks.ts` calls `keepSteps()`); the support
  kobolds, the setup coach and the Expert do not.
- What reads a Doodle message's words: `lineOf` in `views.ts` (the last
  sentence ending in "?": the question itself still is there, from
  `withWords`), the voice call (reads the words, then the answers), the kept
  `conversation.md`. None relied on words after the question.
- `asks.ts` `turnEnded` still puts the question's words into a message that
  said nothing else, so a turn of only a question is never an empty message.
- Old conversations keep the `<!-- step: ask -->` mark in their text; the page
  leaves it out. No migration: nothing a company writes by hand.

## Decisions

- The technical-ideas rules are a guide of their own, not in the coach guide
  as the card proposed: the coach guide is over its size limit and may not
  grow; #621 did the same for technical ways.
- The step is kept in the words (it is how a refused question is told apart)
  and hidden on the page, so old and new conversations read the same.

## Refactor

Reviewed the diff against its callers (`Talk.keepSteps` in Doodle's chat, the
chat's `Said` and `Writing`, the guides Doodle reads). The server's flag
(`asked`) sits in the one class that keeps a turn's words, and the page's cut
sits in one file used by both ways the chat draws words; nothing else reaches
either. The step pattern is written once on the server and once in the page,
as before (the page cannot import the server). One change: a comment in
`kept-steps.ts` still spoke of the line that is gone; it now says what the
code does. Nothing else worth changing.

## Not proven

- How well Doodle follows the two new guide rules in a real chat (naming the
  cause of X-37's react state problem and what React state would and
  wouldn't fix) is a model's behaviour, not a test. No real Doodle run was
  made here.
- The page was not opened in a browser in this session (no addresses for the
  copy's products were in it): the chat's look after a question, live and
  after a reload, is shown by the tests of what it is given, not by eye.

## Noticed

- `packages/server/test/explorations.test.ts` "people agree, choose, add
  pictures and remove their own" fails on main too (`X-7` instead of `X-6`).
