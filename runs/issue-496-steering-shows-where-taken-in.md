# Steering shows where your words were taken in, for every kobold (card #496)

## Request

[Card #496](https://github.com/danielplan/software-factory-core/issues/496).
Words said in a kobold's chat while it works steer it; the chat should show
where in its answer they were taken in (what it wrote before, the message,
what it wrote after), for every chat kobold, in en, de and it.

## What was built

- **When Claude Code takes words in** (`core/src/agents/warm.ts`, `claude.ts`,
  `events.ts`): `WarmClaude.tell` counts the words told; the turn's next
  `message_start` (after the step it was on) or, when it was writing its last
  words, the `init` of the turn it answers them in, calls the new
  `RunOptions.onTakenIn(count)`. `ClaudeResult.latest` (only when something was
  taken in) is the answer written since, where `text` is the whole turn's.
  `startClaude`, `agentEnv` and `endGroup` moved to `claude-process.ts` (the
  file's size limit); warm.ts re-exports them, nothing changed for users.
- **One place for every chat kobold** (`server/src/coach/talk.ts`, new
  `talk-parts.ts`): `Talk.heard` keeps words said while it works at the end of
  `messages` with `waiting: true` (`CoachMessage.waiting`). `takenIn` closes
  the answer written so far as a coach message, puts the words after it (marks
  off) and starts the next part of the answer afresh (`KeptSteps.start`), so
  the answer is stored as two messages with the person's between. A turn that
  ends first leaves unmarked what Claude Code had been told (it answered it in
  its result), and what could not be told stays marked and is answered right
  after, as before. Stop takes the marks off.
- **The page**: `ChatMine` shows the quiet "waiting" line (`chat.waiting`, en,
  de, it); `sprocket-messages.tsx` (Sprocket's window and the setup/idea
  coach) and `talk-messages.tsx` (explorations) put the answer being written
  above the waiting words (`lib/waiting-words.ts`). Schemas carry `waiting`.
- **Docs**: `docs/reference/features/steering.md` (new), linked from the index
  and the explorations page.

## Decisions

- How the point is found: the next message Claude Code starts after `tell`
  (its next step), as the card proposed; no replay of user messages is used.
- How the split answer is stored: two messages with the person's between
  (nothing new to persist); `waiting` is never saved.
- The Expert has no turn of its own to steer: the person's words in an
  exploration go to Doodle (the Expert's points are posted after Doodle's
  answer, as before).

## Checked and not checked

- Tests: `core/test/warm-taken-in.test.ts` (both ways Claude Code takes words
  in), `server/test/talk-controls.test.ts` (waiting, split, with steps, no
  empty part before, Stop, cannot-tell), `doodle-builds.test.ts`,
  `dashboard/test/waiting-words.test.ts`.
- Not checked: a real Claude Code (no key here): the exact moment it takes
  words in is its next message; and the screens in a browser (no way to start
  the product with a stand-in Claude Code inside this turn).

## Refactor review

Reviewed the diff against the card and its callers: `WarmClaude` (taking in
and `latest`), `Talk` (`heard`, `takenIn`, `ended`, `settleWaiting`), the views
that serve `waiting` (coach, Sprocket, exploration; saved conversations never
carry it) and the two chat renderers. Finding: no change needed. The split
logic lives once on the server (`Talk`, `placed`) and once on the page
(`waitingFrom`, used by both renderers); the files that grew were already
split to stay under the size limits. No new behaviour, no code changed.

## Result (feature check)

Checked by a second conversation that did not build it. Real Claude Code was
there (no stand-in needed); the exact pieces and how far each was clicked:

**How to try it:** open Sprocket (⌘J), ask for a long answer, and while it
writes send another line: it shows with "Waiting: the kobold takes it at its
next step" under the answer being written, then moves into place with the
answer split around it. Same in Doodle's chat of an exploration.

### Journeys

1. **A person steers Sprocket while it thinks.** Steps: in the page, open
   Sprocket, ask "What is a persona?", then "Please answer in one short
   sentence." while it was thinking. Happened: the answer and the new line
   came in the right order: first answer, the message, then the short answer.
   No "waiting" mark was caught (the answer arrived within seconds). Sprocket's
   reply order read correctly.
   ![Sprocket: the answer, the message, the answer after it](factory/runs/issue-496-sprocket-waiting.png)
2. **A person steers Sprocket with a long answer.** Steps: ask for 400 words,
   send "Also keep it friendly." 1.4 s later. Happened: the message sat above
   the answer that was then written (taken in before the first word, so no
   part before it). No empty part before it. See the screenshot.
   ![Sprocket: the line before the answer](factory/runs/issue-496-sprocket-waiting2.png)
3. **The waiting mark, drawn by the page.** The real "waiting" moment was too
   short to catch in the page, so the page was given made-up answers of the
   server (shape from the real server) with one waiting message. Happened:
   the answer being written is above the person's message, whose quiet line
   reads "Waiting: the kobold takes it in at its next step".
   ![Sprocket: waiting mark](factory/runs/issue-496-sprocket-waiting-mark.png)
4. **The same in Doodle's chat.** Made-up exploration page with the answer
   split by two taken-in messages and one waiting. Happened: before, message,
   after, message, answer being written, then the waiting message with its
   line. Layout fits the side panel.
   ![Doodle: waiting mark](factory/runs/issue-496-doodle-waiting-mark.png)
5. **A person steers Doodle and Sprocket through the server's own routes**
   (a copy of the server on a spare port, driven with requests, real Claude
   Code). Happened: the message is `waiting` while the answer is written; once
   taken in it moves between the two parts (Sprocket, twice); in Doodle the
   message stayed waiting while a single long message was written, and
   **Stop** kept the partial answer, then the message, unmarked, with nothing
   answered after it (as the docs say). No crash and no error in the server's
   output.

### Not checked

- **The page against a real Doodle**: the server the factory started for my
  copy stopped answering (every `/api` request returned 500) about 50 s
  into my check, after steering Sprocket in the page twice; I could not
  bring it back (never start it myself). A copy of the server on a spare
  port, doing the same steps with real Claude Code, did not crash in three
  runs, so I could not tie it to this branch; the cause is unknown. Because
  of that, journeys 3 and 4 use made-up answers, and the Doodle and
  Expert parts were checked through the routes only.
- **The Expert** has no chat turn of its own, as the decision above says:
  the page offers nothing to steer there, so there was nothing to click.
- **German and Italian**: the words exist in both catalogues; the page was
  seen in English only.
- A phone's width.

### Fixed while checking

Nothing needed changing.

## Later

- The console shows "`<button>` cannot be a descendant of `<button>`" on every
  page load (the Sprocket dock's "Meet Sprocket and the team" button holds
  another button). Not from this branch's files.

- A chat without kept steps still shows only the last message's words of a
  turn that ends without being steered (Claude Code's result holds only the
  last message); with steering, the words before the taking-in are now kept.

## Knowledge base

Lessons written in `docs/reference/lessons/steering-a-kobold.md` (listed in the
lessons index); the shell-limit lesson names `agents/claude-process.ts`, where
`SHELL_LIMIT_MS` now lives. The feature page `steering.md` came with the build.
Suggestion for the core: none, this is the core.
