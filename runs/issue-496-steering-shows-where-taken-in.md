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

## Later

- A chat without kept steps still shows only the last message's words of a
  turn that ends without being steered (Claude Code's result holds only the
  last message); with steering, the words before the taking-in are now kept.
