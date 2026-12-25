# Lessons from adding a step to the build line

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what does a new step of the core's build line touch, and which traps came with the first one added after the line was set (`check-main`)?

- **A step is more than its entry in `flow-steps.ts`.** The same change needs:
  the step's work (a method of the line, or a file of its own for a large one);
  its name and one sentence in `factory.stage.names` and `factory.stage.does` in
  English, Italian and German, and its id in `CORE_STEPS`
  (`step-names.ts`); the two tests that list the default line
  (`flow-view.test.ts`, `builder-lines.test.ts`) and the step list a built
  card's run keeps (`builder.test.ts`); a skill when it is an agent step,
  which adds two folders to the count `upgrade.test.ts` expects (each skill
  is refreshed in `.claude` and in `.agents`); and a docs page. A step's icon must be one of `FLOW_ICONS` in the core:
  a new icon changes the core's published step schema, so reuse one.
- **`build-line.ts` sits at the 300-line lint limit.** A new step's work goes
  to a file of its own (`builder/main-check.ts`), and the line only routes to
  it; `outcomeOf` moved to `walk.ts` beside `Outcome` to make the room.
- **A step that may stop a card may stop it again.** The check of main runs
  each time a card is taken from To do (card 694: a later change may have
  fixed it), not on an interrupted build. The agent judges it by what the
  owner asked last.
- **A card has no creation date on the line.** `BoardCard` carries none, but
  pull requests and issues are numbered in one order, so "made after the card"
  is "numbered above the card's" (`mergedSinceOf`). Older ones count only
  for a card taken before, from its first "started" note.
- **A stop that leaves the card open is `blocked`, not `nothing-to-change`.**
  The `nothing-to-change` note moves the card to Done; `blocked` puts it in
  Backlog, stuck, naming what the team can do
  ([card 464](../../../factory/runs/issue-464-check-main-already-fixes-it.md),
  [the page](../features/main-check.md)).
- **A step that asks GitHub tries the call again.** Run the checks asked once,
  and one missed answer paused a finished card. Keep: such calls go through
  `codeHostCall` ([When GitHub hiccups](../features/github-hiccups.md)), and
  only the call that got no answer is repeated. A second pass of
  `publishBranch` would find the tree unchanged after its commit and push work
  the commit hooks had changed without checking it
  ([card 849](../../../factory/runs/issue-849-checks-github-silent.md)).
- **A push GitHub does not answer needs no fake git to test.** A `pre-receive`
  hook in the test's origin repository that prints "Internal Server Error" and
  fails is read as a hiccup (`checks-github-silent.test.ts`).
- **A move of the card is part of the drawing.** A step that ends a card
  says where in its `ends`, and one that goes back says so in `fail`
  (`flow-steps.ts`); its arrow's words go in `WHEN`
  (`packages/dashboard/src/extensions/factory/flow-words.ts`) and the three
  `factory-flow.json`. `flow-drawing.test.ts` walks every ending and fails a
  move nobody drew. A step after the pull request also goes in `HANDING`
  (`only-pull-request.ts`), or a card paused by GitHub skips it
  ([card 883](../../../factory/runs/issue-883-merge-only-when-proven.md)).
- **Code a card moves away misses main's changes to it.** Card 883 split the
  line's last step into new files while main changed the old code; git showed
  a clash on the old file only, or a deleted one, and settling it by taking the
  card's side would have dropped main's work. Keep: read
  `git diff <merge base> MERGE_HEAD -- <old file>` and carry each change to the
  file that does that job now
  ([card 883](../../../factory/runs/issue-883-merge-only-when-proven.md)).
- **A renamed or moved step breaks tests quietly.** The pretend agent of the
  builder's tests picks its answer by the step's name ("Your step: Try it"),
  so an old name is answered with a plain done and the test fails far from the
  cause: search the tests for the name first
  ([card 940](../../../factory/runs/issue-940-four-steps.md)).
- **A job may walk only part of the line.** A Resolve or the owner's Merge
  walks `mergeLine` (`catchUpFlow` without the card's hand-over,
  `builder/merge-line.ts`; no Try it), an older Kobble's ask `catchUpFlow`, and a job that only hands over walks `openingOnly`. A
  rule about a step ("tried again when the product changed") that was built
  and tested on the whole line held on neither, and the card merged untried.
  Keep: for a new step or rule, say what each of the three walks does, and
  test the owner's Merge with a clash and with red tests. A merge job is kept
  apart from the card's build (`CardRun.merge`), or a later build would
  resume at a merge step ([card 962](../../../factory/runs/issue-962-merge-on-the-spot.md)). Nothing is built on
  those walks, so what would go back to Build goes to Review, and what the job
  found is kept with the run for a restart
  ([card 940](../../../factory/runs/issue-940-four-steps.md)).
- **An agent's `back` leaves no check result.** The card's note then fell back
  to the last one kept, from before the product changed: it said "Ready to
  merge" beside the changes asked for. Keep: read what the card shows after
  every ending of a step, not only after `done`
  ([card 940](../../../factory/runs/issue-940-four-steps.md)).
