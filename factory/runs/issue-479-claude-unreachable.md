# Card #479: A build stopped for good on a network lookup error after the computer had slept

Card: https://github.com/danielplan/software-factory-core/issues/479

## Plan (from the card)

When Claude cannot be reached (address lookup fails, connection drops), the
build waits a little and goes on in the same conversation, a few times. If the
network is still gone, the card pauses with a note saying it carries on by
itself, like a slow GitHub; the work done so far is kept. Real errors still
stop the build.

## Done

- `builder/usage-limit.ts`: `unreachable` (Claude's and Node's words for the way
  to Claude being gone), `unreachablePause` (only this card, 10 minutes, reason
  `claude-unreachable`); `pauseOn` throws it too, after the turn committed.
- `builder/retry-unreachable.ts`: `retryingUnreachable` wraps one run: waits
  30 s, 2 min, 5 min and runs again. Once Claude has answered in the
  conversation, the retry resumes it with a line first ("the connection was
  lost, carry on"); a first run that never answered is run again as a new
  conversation (so `--session-id` is not reused after a resume that would
  fail). Used by every run of `builderTurn` (nudges and clash go included).
- Reason `claude-unreachable` in `PAUSE_REASONS`, the sign's types, the
  dashboard schema, and words in en/it/de (`factory.pause.reason`).
- Docs: `docs/reference/features/stuck-and-paused-cards.md`.
- Test: `packages/server/test/claude-unreachable.test.ts`.

## Decisions

- Waits are in the turn (so the conversation stays warm), the pause after
  them is 10 minutes, like a slow GitHub.
- No migration: nothing a company writes or relies on changes.

## Noticed

- `eslint` reports `max-lines` (301 > 300) in `builder/jobs.ts`, a file this
  card does not touch.

## Refactor review

Reviewed `turn.ts`, `retry-unreachable.ts`, `usage-limit.ts` against their
callers (`builderTurn` runs; `build-line.ts` marks a conversation resumable
only after a successful turn, so a paused turn leaves it as it was).

- Taken out `EPIPE` from the words for Claude out of reach: it is a local pipe
  error (a tool or browser of the copy), not the way to Claude being gone.
- Left as it is: the retry is one small module used by one caller, the
  `unreachableWaitsMs` option is the same kind as `timeLimitMs` (a test sets it
  to no wait). No new behaviour.

## Result

### What was built

When Claude cannot be reached (address lookup, dropped connection), the build
turn waits 30 s, 2 min and 5 min and goes on in the same conversation; when
the way is still gone, the card pauses for 10 minutes ("Paused: Claude could
not be reached · carries on by itself at about …"), work kept. Any other
error still ends the build as before. It is server logic of the builder; the
page only gains the words of the new pause reason (en, it, de).

### How to try it

Through the tests (the builder's run needs a network that is gone):
`node --experimental-strip-types --test-isolation=none --test packages/server/test/claude-unreachable.test.ts`
(a lookup error then success finishes in the same conversation; a network gone
for good pauses with reason `claude-unreachable`; a real error fails at once).
On the page: Factory board, a card in Building paused for this reason (the
stand-in board has one now: "Send a mail when an order ships").

### Journeys

1. **A person wants the build to survive a short network loss.** Steps: ran
   `claude-unreachable.test.ts` (first run `ENOTFOUND`, second succeeds).
   Happened: 2 runs, same conversation id with `resume`, second run's prompt
   starts with the "connection was lost" line, status `done`. Tests only; the
   real build needs a Claude run, not clicked (no stand-in for a failing
   Claude).
2. **The network stays gone.** Steps: the same test with 10 lookup errors.
   Happened: 4 runs (1 + 3 waits), then a `Paused` with reason
   `claude-unreachable`, only this card, 10 minutes. Tests only.
3. **A real error.** Steps: `API Error: 400 invalid request`. Happened: 1 run,
   status `failed`, no wait. Tests only.
4. **A person looks at a paused card on the board.** Steps: Factory page,
   Building column. Happened: the three existing reasons and the one without
   a reason show as before, no failed requests; the only console errors are a
   button-in-button hydration warning in the Sprocket dock, which this branch
   does not touch. The new reason's sign could not be clicked in the running
   product (its board was seeded before the stand-in board got the card); its
   words are checked by `sign-look.test.ts` in all three languages (8 pass).
   ![the board's paused cards](factory/runs/issue-479-paused-cards.png)

### Fixed while checking

- `scripts/kobble-demo-board.ts`: the stand-in board had no card paused for
  the new reason; added one (words + card), so the next check can see it.

### Not checked

- The new reason's sign in the running page (see journey 4).
- A real sleep/wake of a computer with a real Claude run.

### Later

- None.

## Knowledge base

- Lesson added to `docs/reference/lessons/resuming-a-stuck-card.md` (Claude out of reach: when a retry can resume, a pause never marks a conversation resumable, where a new pause reason goes). The feature page was updated in the build.
