# A passing GitHub error no longer ends a run (card #431)

## Request

[Card #431](https://github.com/danielplan/software-factory-core/issues/431),
fixing #417, #418 and #422. A short code-host outage (a TLS handshake
timeout, a 5xx, GitHub silent for a minute, a wake from sleep) costs a short
wait, never a whole run or finished work.

## Agreed plan (from the card)

- Take step: a code-host error is retried a few times with a growing wait;
  still down: the card pauses ten minutes (the existing `slowPause`) and
  carries on by itself.
- The take step's 60-second limit is counted from the call itself.
- Opening the pull request: a generic server error is retried; still failing:
  the card pauses and the next attempt only opens the pull request (no checks,
  no browser tests again).
- A run that ends early is closed at once.
- Tests: take retried then built; deadline from the call under a jumping
  clock; PR creation with one 502 opens without re-running checks; an
  early-stopped run has its end set.

## What was built

- `builder/code-host-calls.ts`: `codeHostCall`, one helper for the build
  line's calls to the code host and the board. A call that fails in passing
  (`Slow`, or a `hiccup` in its words) is asked up to four times, waiting 5,
  15 and 45 s, saying "GitHub did not answer, trying again" in the card's
  activity; still failing, it ends as `Slow`, which the existing `pauseOf`
  turns into the ten-minute pause of that card. Refusals and GitHub's hourly
  limit pass through untouched.
- Time limit from the call (#422): `time-limit.ts` `stopAfter` sets a timer
  and, when it rings, reads the clock: a timer that rings before the limit
  has passed on the clock since the call (set from the loop's earlier moment)
  is set again for the rest. Used by the helper (per call, 60 s; 4 minutes
  for opening the pull request as a whole) and by `realCli` (the `gh` call
  itself).
- Take step (#417, #422): `claim.ts` (`startCard`) and `take-guards.ts`
  (`beforeTaking`) run their board and code-host calls through the helper.
- Opening the pull request (#418): the step moved to `hand-over.ts` (it
  outgrew `build-line.ts`), each ask of GitHub through the helper; opening
  it as a whole is retried (`openOrUpdate` finds a pull request GitHub made
  anyway). `refused.ts` knows more words for a passing error (a TLS
  handshake timeout, "Internal Server Error", a failed lookup, a context
  deadline).
- Only the pull request on the next try: when the step ends in a pause, the
  run records the commit the checks passed on and the description
  (`pullRequestLeft` in `build-runs.ts`). The next job (`earlierRun` in
  `only-pull-request.ts`) takes the card and walks only `take` and
  `pull-request` when the owner wrote nothing since the factory's last note
  and the branch is still that commit; otherwise the whole line, as before.
- Runs closed at once: `BuildRun.finish` can be said twice, and `Jobs.build`
  closes the run on any way out except the owner's Pause (it stays open for
  Resume). The paths that threw before now go through that.

## Decisions the plan did not settle

- **Where an early stop leaves a run open.** I found no path that left a
  run open but the owner's Pause; every other end already called `finish`
  before the slow calls (the pause comment, the stuck note). So the fix is a
  guarantee (`finally`-like in `Jobs.build`, `finish` idempotent) plus a test
  that a take that never gets through ends its run at once, with the take
  step `stopped`.
- **Retry waits 5 / 15 / 45 s, four tries.** The card says "a few times with
  a growing wait"; a minute of waiting rides out a short outage, and after it
  the ten-minute pause takes over.
- **One shared time limit** for the helper and `realCli` instead of two
  copies of the same timer.
- **A retried `say` may post a note twice** when GitHub took the first
  comment and answered late; the first "started" note is the one that counts
  (`claimingStart`), and a second "Built, and every check passes" is
  harmless, so no extra bookkeeping.
- **No migration:** nothing a company writes or runs changes.

## Checked

Type check, lint, `knip`, `jscpd`, the dependency check and the tests near the
change (`passing-github-errors`, `slow-github`, `take-step`, `claim`,
`usage-limit`, `build-runs`, `builder*`, `catch-up-line`, `branches`,
`card-controls`, `merge-button`) pass. The full verify is the factory's.

## Refactor review

Reviewed the whole diff against its callers: `code-host-calls.ts`,
`time-limit.ts`, `hand-over.ts`, `only-pull-request.ts`, the changes in
`build-line.ts`, `jobs.ts`, `claim.ts`, `take-guards.ts`, `build-runs.ts`,
`github-cli.ts` and `refused.ts`.

- **Done:** removed the `clock` option that `JobsOptions` and `LineTools`
  passed down and nothing set (the clock is moved in the helper's own tests).
  No behaviour changed.
- **Kept as it is:** `passing()` repeats part of what `pauseOf` decides, but
  the two answer different questions (retry now, or pause the card), and
  `pauseOf` also covers GitHub's hourly limit, which must not be retried.
  `directly` is used by two callers that run without the helper in tests.
  No library covers a retry with this pause behaviour better than the helper
  (it is about 70 lines).

### Later

- The sync step's `git fetch` (`prepareSharedBranch`) is not retried before
  the pause; a hiccup there still pauses the card.
- A retried comment (`say`) can post twice when GitHub answers late.

Checks: type check, lint, and the tests near the change (38) pass.
