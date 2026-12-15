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

## Result (feature check)

### What was built

A factory that loses the claim on a card (`firstToStart` says another start
was first) now deletes its own "Building on …" status comment and its own
"started" comment before it leaves with "Another factory started this card
first." Cards got an optional `deleteComment`; GitHub's `KeptComments.drop`
deletes through `deleteIssueComment`. A failed deletion goes to the
factory's activity and the factory still leaves. The claim rule is untouched.

### How to try it

The race needs two factories on one real GitHub board, which the demo
server does not have. It is replayed by
`node --experimental-strip-types --test-isolation=none --test packages/server/test/claim.test.ts`:
two factories (a `StatusKeeper` and the real `BuildLine` each) take card 7 at
once.

### Journeys

1. **Two factories take one card at the same moment.** Steps: ran the claim
   test that starts both through `BuildLine`. Happened: the card keeps two
   comments, the winner's start and status; `claimOf` names the winner; the
   loser's sign of life writes nothing after. Not clicked in the product:
   the demo has no second computer and no GitHub.
2. **The deletion fails.** Steps: the claim test with a `deleteComment` that
   rejects. Happened: the activity has "Could not take away its status" and
   "… its start", the loser still leaves, and the winner still wins.
3. **The screens around it still work.** Steps: opened Home, then Factory
   from the sidebar (the board whose cards carry the building sign).
   Happened: both load with every request answering 200, the board shows
   To do, Building, Review and Done. No change to the page in this branch.
   ![the Factory board](factory/runs/issue-457-factory.png)
   ![Home](factory/runs/issue-457-home.png)

Also run: claim, keep-comment and status tests (10 pass), `tsc --noEmit`
(clean).

### Not checked

- A real two-computer race on GitHub (`deleteIssueComment` against the real
  API, and that GitHub's `issue view` comments carry `id`): only the test's
  stand-in board and the GraphQL call's arguments were checked. The owner
  can try it by starting two factories on one board with a card in To do.

### Noticed

- The console shows two React errors on every page ("<button> cannot be a
  descendant of <button>", Sprocket's "Meet Sprocket and the team" inside the
  Ask button). Not from this branch.

### Later

(see the builder's notes above)

## Knowledge base

The feature page (`docs/reference/features/building-status.md`) was updated
in the build. Added a lesson to `docs/reference/lessons/reading-the-board.md`:
a factory writes to the card before it knows it won, so the loser deletes its
own two comments, once only. Suggestion for the factory core: none (this is
the core's own builder).
