# The push does not run the checks again, and the run ends with the pull request (card #432)

## Request

[Card #432](https://github.com/danielplan/software-factory-core/issues/432)
(fixes #416 and #420): once the checks step passed, the card reaches Review
within a minute or two, and the run closes right after. Seen on two Coval
cards on 0.15.30: work and checks about four minutes, then the pull-request
step 13 to 16 minutes with no agent session, and the run open 12 to 17 more.
Product: Kobble's server. No prototype, no screens.

## Where the time goes (found first, as the card asks)

- Kobble's own `build-runs.json` (cards #425 and #431): the checks step
  includes the push; the pull-request step takes 8 to 10 seconds; the run's
  end is written in the same moment the last step ends (`Jobs.build` calls
  `finish()` straight after the walk). So in the factory's own code nothing
  keeps a run open after the pull-request step, and the pull-request step
  itself only talks to GitHub a few times.
- The push is in the checks step (`checkOnce` publishes), not in the
  pull-request step, and since 0.15.1 it names the commit the checks passed
  (`SOFTWARE_FACTORY_CHECKED`) so that the factory's own pre-push `verify`
  skips it. That only skips the core's job in `lefthook.yml`: any other
  pre-push hook (a team's, in `factory/hooks.yml`) still ran, and a branch
  changed after the checks (a commit hook's change) made `verify --pushed`
  check every product any commit of the branch touched, the whole branch
  again, not only what changed since.
- I could not see Coval's run file, so the 13 to 16 minutes are not measured
  here; the fix below removes every way the push can run the checks again.

## Plan

- Push with the hooks skipped (`--no-verify`) only when HEAD is the commit
  the checks passed on (the commit hooks did not change the work).
- When the commit hooks did change the work, the hooks run, but
  `verify --pushed` now checks only the products changed since the checked
  commit (`SOFTWARE_FACTORY_CHECKED` names the commit the checks ran on).
- The run's end is set when the pull-request step passes: a test says so.

## Decisions

- The push stays in the checks step (a refused push counts as red there and
  gets the fixer's rounds); the checks step names the commit, the push uses
  it. Moving the push into the pull-request step would split "red" in two.
- Skipping the pre-push hooks for a commit the factory has just checked also
  skips a team's own pre-push hooks; they ran on every commit (pre-commit),
  and what they check on a push is what the factory's checks just checked.
  The card asks for it.
- No migration: nothing a company has to do by hand.

## Refactor review

Reviewed the diff against its callers: `publishBranch` (the checks step's
publish) and `pushBranch` (also the revert push in merge on green, which
passes no checked commit, so it still runs the hooks as before), and
`verifyPushed` (the pre-push hook). Findings, both small and kept:

- `verifyPushed` asked git twice whether the checked commit exists and is an
  ancestor; `merge-base --is-ancestor` already fails for a commit the copy
  lacks, so the first helper is gone (`verify-command.ts`).
- A comment in `branches.ts` was wrapped badly; fixed.

Nothing else worth changing: the push stays in the checks step (decision
above), and no library covers this. Checks rerun: `verify-pushed` and
`branches` tests, type check, lint.

Later: none.

## Result (check-feature)

Checked by a colleague who did not build it. The card has no screens and no
prototype, so nothing was opened in a browser; the check is the code, the
tests and how the push and the run's end behave.

**Built:** the builder's push (in the checks step, `publishBranch`) skips the
git hooks (`--no-verify`) when the copy is on the commit the checks passed on;
when a commit hook changed the work, the hooks run and `verify --pushed`
checks only what changed since the checked commit. The run's end is written
right after the pull-request step; a test says so.

**Checked:**

- Read the card, the run file and the two commits (`60d8c780..HEAD`).
- Ran `branches`, `verify-pushed` and `builder-ends` tests: 15 of 15 pass
  (skipped push for the checked commit, hooks run for a copy that moved on,
  run ends within a second of the pull-request step, `verify --pushed`
  looks only at what came after the checked commit).
- Followed the callers: the revert push in merge on green passes no checked
  commit, so it still runs the hooks as before.

**Not checked / limits:**

- The 13 to 16 minutes on the two Coval cards are still not measured: the
  push has always been in the checks step in the walk, and the
  pull-request step in this code is a few GitHub calls (8 to 10 seconds in
  Kobble's own runs). So the fix removes every way the push can run the
  checks again (a team's own pre-push hook was the one left), which is the
  likely cause, but it is not proven. How the owner tries it: on a product
  with its own pre-push hook, run a card and look at `build-runs.json`:
  the checks step should end about when the checks do, and the run's
  `ended` within a second of the pull-request step. If a Coval card is
  slow again, the steps' times in its `build-runs.json` say which step it is.
- No end-to-end run against GitHub.

**Later:**

- `docs/reference/features/setup.md` has reworded paragraphs unrelated to
  this card (the setup page's look, the husky paragraph); only the pre-push
  bullet belongs to it. One sentence there lost its detail ("the step shown
  lit"). Worth a look in the pull request.

## Knowledge base

- Lesson added to `docs/reference/lessons/working-on-the-core.md` (the push
  ran the checks again; likely cause, not measured). Decision 0007 says the
  push of a just-checked commit goes without the hooks before the push.
- Later (a suggestion for the core, already general): measure the gap by
  logging, per step, what ran inside it; the run file records only step
  starts and ends, so a wait inside the checks step (the push) shows as
  "checks", and a digest read it as "pull-request".
