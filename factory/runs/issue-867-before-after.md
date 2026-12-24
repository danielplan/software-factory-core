# Card #867: pull requests show before and after, not a pile of screenshots

Card: https://github.com/danielplan/software-factory-core/issues/867

## Request

A pull request says what was built and shows what changed on screen: before
and after, new screens, flows, the proof, the rest folded. #864 was opened
with no text.

## Plan and checks

The card's agreed plan. Checks: `pull-request-description.test.ts` (the
layout), `finish.test.ts` (refusals), `builder-description.test.ts` (a job that
goes on later; no pictures data).

**The cause of #864:** its card (#775) stopped at the feature check. The job
that went on resumed at that step, which skips Implement, and the description
was only in the first job's memory. Found in the card's history and the code.

## Reach

- `openOrUpdate` (new pull request and the comment on a rebuild), `handOver`.
- The files beside a run file: `earlierWork` and `learnedIn` skip the new
  `issue-<card>-built.md`.
- A branch that changes nothing keeps no such file, so it still gets no pull
  request.
- Keeping the file commits; it moves `builtFrom`, so a check that passed before
  a restart is not run again.

## Status

done: built, tests near the change and type check pass. Not yet: the feature
check, and a real pull request on GitHub.

## Refactor

Read the diff and its callers (`build-line.ts`, `hand-over.ts`, the code
host's `fileLink`). One change: the pull request now asks one question of
whether a picture is in the commit, for the leftovers too. No library is
added or replaced.

## Result

No earlier work of this card reached this computer, so it was built from the
start. A sample of the new layout, rendered here (not GitHub):
`issue-867-sample-wide.png`, `issue-867-sample-phone.png`.

## Later

- What a pull request says is described in
  `docs/reference/features/feature-check-proof.md`, because the features index
  is at its page limit; a page of its own needs the index split first.
- An Implement that runs again after a restart writes the kept pictures anew:
  it relies on the builder giving every picture, as its `finish` asks.
- `.claude/skills/factory/board.md` here is the installed release, not the
  source in `packages/skills/`.
