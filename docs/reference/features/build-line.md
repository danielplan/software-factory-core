# The build line

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: which steps does a card go through from To do to Review or Done, when are the tests run and the feature tried, and what can a team change?

## Four steps

**Build → All tests → Try it → Merge**: what a machine can settle comes
first, and the agent, then the owner, only see what is left
([decision 0115](../../decisions/0115-build-all-tests-try-it-merge.md)).

1. **Take the card** (In progress, "started") and **sync with main**: the
   latest main is merged into its branch, `factory/issue-<number>`, before
   any work; a clash goes to **Resolve conflicts** (`resolve-conflicts`),
   which gets one more go at what still clashes, and what it cannot settle
   goes back to the team (a run that failed before trying is a failure, not
   a question). Main may move again while a clash is settled: a second
   clash gets a second round before the card stops. A lessons page that
   clashes (a page of a `lessons/` folder or a `lessons.md`) keeps both
   sides: only the other files go to Resolve conflicts
   (`packages/core/src/copies/main-merge.ts`). A merge left open, or
   conflict markers the branch committed, clash too. Before taking a card from
   To do (`builder/take-guards.ts`): one whose pull request is merged
   already, with nothing asked since, goes to Done ("nothing-to-change")
   instead of being built again; one the owner's last comment says was
   merged into another card ("merged into #12", "duplicate of #12") is not
   taken, and waits in Backlog, stuck, with a question. A card that is built
   already and only needs the newest main (since it was handed over the owner
   said only Resolve's or Merge's words) walks just the runner's steps, their
   fixers and Try it (`catchUpFlow`, `onlyCatchesUp`,
   `builder/only-pull-request.ts`). The copy's packages follow
   main's lock file, cloned or installed
   ([the builder's working copies](build-copies.md)). An install that stops on
   links leading round in a circle (`ELOOP`) removes the copy's
   `node_modules` folders and installs once. An upgrade card from an
   earlier Kobble ("Upgrade Kobble to 0.15.0") whose release main already
   pins, or a newer one, is said done ("nothing-to-change") and goes to Done
   without a conversation (`builder/upgrade-card.ts`). Then
   [**Check if main fixes it**](main-check.md).
2. **Build** (`implement`), test-first, running only the tests near the change.
   The card's text is the plan
   ([decision 0004](../../decisions/0004-hand-off-card-is-the-plan.md)); a
   card with a prototype starts from the prototype's code and look
   ([decision 0003](../../decisions/0003-build-from-the-agreed-prototype.md)).
   The builder builds the whole plan in one go. A session that ends
   unfinished with nothing wrong is followed by the next, in the same
   conversation with a short message to go on, and a short note on the card;
   up to five in a row, and two in a row that add no commit end it. It ends by tidying up what it built
   (`refactor`) and writing down what it learned (`record-learnings`), with one
   more round when the branch still owes the knowledge base
   (`builder/knowledge-kept.ts`). What it says when it is done becomes the
   pull request's description ([typed finish](stuck-cards.md)). It first looks
   whether the card's problem still happens; when not, it builds nothing
   (`already_done`) and the card goes to Done ("nothing-to-change") with what
   it saw.
3. **All tests**, always: main again if it moved (`builder/newest-main.ts`),
   each changed product's checks, the knowledge base's and a team
   extension's checks, then a commit and push through the repository's own
   git hooks ([the builder's checks](factory-checks.md)). Red goes to **Fix
   the checks** (`fix-checks`), up to three rounds, then all tests again. Only
   work whose checks pass is pushed; there are no draft pull requests
   ([decision 0007](../../decisions/0007-push-only-passing-work.md)).
4. **Try it** (`check-feature`): a checker that did not build it, in its own
   conversation, checks what tests cannot show
   ([the feature check](feature-check.md)): the running product for up to 15
   minutes where there is something to see, the change and its tests where
   there is not. What needs changes goes back to Build as a change list
   (`back`), up to two rounds.
5. **Merge**: **Open the pull request**, **Everything proven?**, **Merge**
   ([merging](merging.md)). A branch with no change from main has no pull
   request: the card goes to Done.

## The same code is never tested twice

What passed the tests is kept with the card's run as a fingerprint of the
code, without the runs folder (`builder/kept.ts`): the run file and pictures
are not code. **Open the pull request** and **Merge** ask whether all tests
passed on exactly this code (Merge also: with the newest main in it); if not,
the card goes back to **All tests**, three times at most. A word Try it fixed
in the product is tested again; what it wrote in the run file is only pushed.

**Try it** is not made again when the card only goes back for the tests,
unless the product was changed for the card since it was tried (Fix the
checks, a clash with main): then it looks again at what that change touches
(`builder/try-step.ts`). The owner's **Merge** and **Resolve** never try it
again, nor does a card merging by itself whose main moved: they run on the
spot, outside this line ([merging](merging.md)).

The run also keeps that Build finished, so it is not run again after the
factory closed (`builder/only-pull-request.ts`).
Cut off while changing the product, it is tried again; a card from before
0.16.6 stopped at the feature check is tested first.

## An unreliable test

A product that names `testFile` under `commands` in its `product.json` (a
command for one test file, `{file}` for its full path) has a test that fails
in a file the card did not change run again alone
(`builder/unreliable.ts`). Passing, the card goes on, and the test gets one
card in the Backlog; failing again, the check is red. Only a test runner's own
marks count as a failing test, five files at most. A product's `verify` should
run its tests last, since a check after a failed test never ran.

## The team's own lines

A team can keep other lines beside it, in `factory/lines.json` (core
`lines.ts`, read by the server's `lines.ts`): each has an id, a name, a line
saying what it is for, and the agent steps of the default line it leaves out.

```json
{
  "lines": [
    {
      "id": "short",
      "name": "Short line",
      "about": "Small changes, built and merged quickly.",
      "leaveOut": ["check-main"]
    }
  ]
}
```

A card labelled `line: short` walks that line, every other card the default
one. The runner's steps (take the card, sync, the checks,
the pull request) are never left out, so every card is still checked and
goes through a pull request; neither is a step another kept step goes back
to (Try it goes back to Build), and a fixer goes with the step
it fixes. A line that breaks these is left out and said among the factory's
problems. A team's line may also leave out Try it itself (nothing goes back
to it): its cards then reach Review without that check, so the example above
keeps it. A line that still names Refactor or Record learnings, steps no
more, loads all the same, and the upgrade to 0.16.6 takes the names out.
"How it builds" offers **Every card** and each line, and an opened card names
its own.

## Checked

`packages/server/test/four-steps.test.ts`, `unreliable.test.ts`,
`flow-drawing.test.ts`, `builder-lines.test.ts`.
