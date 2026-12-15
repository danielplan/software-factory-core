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
