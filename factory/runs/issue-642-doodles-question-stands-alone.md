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
4. Docs: `exploration-questions.md`, decision 0098.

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

## Later

- `docs/decisions/index.md` is a file every card adds to. Merging main pushed it
  over the size limit, so decisions 0001 to 0050 moved to
  `docs/decisions/first-fifty/index.md`. Candidate to split further by topic.

## Result (feature check)

Checked by a checker that did not build it, in the running page (copy's
page at its own port) on a made-up exploration "X-37" put into the copy's demo
project, with Doodle's messages in both forms (old: the `ask` step line and
words after the question; new: explanation, then the question). There is no
stand-in for the AI, so a live Doodle turn was not run (see the limited
check below).

### What was built

Doodle's question is the last thing in the chat: no "Asked you a quick
question" line (also in old conversations), words after a shown question are
dropped on the server (live and kept), and two guide changes (a turn ends
with words or a question; a technical idea is a clue, no technical quiz).

### How to try it

Open an exploration whose conversation holds a question: the question is
under Doodle's explanation with nothing under it and no line saying it asked.

### Proof

Not proven: promise 5 (needs a live Doodle), and the live half of promise 3
(the screen while Doodle writes). Promises 1, 2 and 4's file wording are
below.

1. **Promise:** The question is the last thing in the chat; what needs
   explaining comes before it.
   - **Did:** Opened X-37 (new-form turn: explanation, question with taps).
   - **Saw:** The explanation, then the question and its two taps and
     "Own words…", nothing under it.
     ![new form](factory/runs/issue-642-x37-question-only.png)
   - **Verdict:** Proven for a kept turn, after a reload. (Live: Not proven,
     see 3.)
2. **Promise:** Nothing says that Doodle asked; a turn with only a question
   shows alone, with no empty message around it.
   - **Did:** Opened X-37 with an old turn (`<!-- step: ask -->` mark) and a
     turn of only a question. Before the fix below, the question showed twice
     (its words as the message, then the box's heading).
   - **Saw:** No "Asked you a quick question" anywhere. The question-only
     turn shows the question once, with its taps, and no empty bubble.
     ![before: shown twice](factory/runs/issue-642-x37-chat-asks.png)
     ![after](factory/runs/issue-642-x37-question-only.png)
     ![old turn](factory/runs/issue-642-x37-old-turn.png)
   - **Verdict:** Proven.
3. **Promise:** Words after a shown question are dropped, live and kept; a
   refused question followed by plain words keeps the words.
   - **Did:** Ran `talk-steps.test.ts` (12 pass) and `exploration-ask.test.ts`
     (6 pass): words after the question dropped live and kept, steps after
     it kept, refused one keeps the words. A live turn could not be run.
   - **Saw:** Tests pass; no screen of a live turn.
   - **Verdict:** Not proven on screen (needs a live Doodle); the tests cover
     the server side.
4. **Promise:** X-37 opened again: no "Asked you a quick question", and in new
   turns nothing under the question.
   - **Did:** Opened the made-up X-37 with old and new turns (screenshots above).
   - **Saw:** No line in the old turn (its stored words after the question
     still show: they are saved text, which the card does not ask to rewrite);
     nothing under the question in the new turn.
   - **Verdict:** Proven.
5. **Promise:** Doodle on X-37's situation names the cause in the code, says
   what React state would and wouldn't fix, and asks nothing about settings.
   - **Did:** Read the new guide `exploration-technical-ideas.md` and the
     guide tests (pass).
   - **Saw:** The wording is there; how Doodle behaves is a model's
     behaviour and no live AI runs in this copy.
   - **Verdict:** Not proven: needs a live Doodle.

### Journeys

1. **A person wants to read a conversation with a question.** Steps: open
   Explorations, X-37, scroll the chat. Happened: old and new turns as above;
   no console errors, all `/api` requests 200.
2. **A person wants a question that has nothing else around it.** Steps: the
   question-only turn in X-37. Happened: shown twice before the fix, once
   after.
3. **Screens in reach, not in the card:** the voice call and `lineOf` read a
   message's words; they were read in the diff, not tried (no microphone, no
   live turn).

Console: two errors on Home about a button inside a button in Sprocket's
dock: not part of this branch.

### Fixed while checking

- A turn of only a question showed its question twice (the message's words,
  then the box's heading); the page no longer draws words that only say the
  question (`withoutQuestion` in `said-pieces.ts`, used in
  `talk-messages.tsx`, with a test).

### Feature check limited

Needs a live AI service (no stand-in for Doodle). Not tried live, with how
the owner tries each by hand:

- Words after a question dropped while Doodle writes (nothing flashes up and
  disappears): in an exploration, ask Doodle something that makes it ask a
  question, and watch the chat while it writes.
- X-37's situation ("Cant we just use react state for this"): ask it and read
  whether Doodle names the cause, says what React state would and wouldn't
  fix, and asks nothing about settings.
- The question words in a voice call.

### Later

- `Writing` while the turn is live shows the doing line until something is
  drawn; not seen live.

## Learnings

`docs/reference/lessons/doodles-question-and-steps.md` (new, in the lessons
index): the words after a question are dropped where they are kept, a step is
matched by its name (the real line carries the question), a step the page does
not draw stays in the words, the cut lives in a `.ts` file, a guide at its limit
gets one of its own.
