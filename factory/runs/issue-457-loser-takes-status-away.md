# Card #457: The factory that loses a claim leaves its "Building on …" line on the card

Card: https://github.com/danielplan/software-factory-core/issues/457

## Plan (from the card)

When `firstToStart` says another factory has the card, the losing factory
deletes its own status comment and its own start comment before it leaves.
The claim rule stays. A failed deletion is noted and the factory still leaves.

## Done

- `Cards.deleteComment` (optional): deletes the last comment this account
  wrote that matches. GitHub: `KeptComments.drop` (`deleteIssueComment`).
- `StatusKeeper.drop`: ends the job's signs of life, waits for writes in
  flight, deletes the status comment.
- `claim.ts` `leaveClaim`: after losing, drops the status and deletes its own
  start (matched by the `started` note and its own name); each failure goes
  to the activity. No retry, so an earlier round's start is never taken.
- `jobs.ts` passes `dropStatus` to the build line.
- Tests: `claim.test.ts` (two factories at once; a failing deletion),
  `github-keep-comment.test.ts`. Docs: `building-status.md`.

## Checked

tsc, eslint, knip, jscpd clean; claim, keep-comment and status tests pass.
Full `npm test`: only the two example-company tests fail, and they fail the
same without this change.

## Refactor review

Reviewed the diff against the card and its callers (`startCard`, `Jobs`,
`StatusKeeper`, `KeptComments`). One responsibility per piece; the claim rule
is untouched; nothing duplicated. No change needed.

## Later

`KeeperTools.onProblem` is never wired in `jobs.ts`, so failed status writes
are silent. `docs/reference/features/factory.md` is over the size limit.
