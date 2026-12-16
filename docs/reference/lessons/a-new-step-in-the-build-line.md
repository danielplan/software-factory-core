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
- **A step that may stop a card must not stop it again.** The check of main
  runs for a card's first start only: the take step has written "started"
  before it, so a thread with a "started" note, or a card In progress, means
  an earlier job passed here, and the owner's "build it anyway" goes
  straight on. Without that, every move back to To do would spend another
  agent turn and stop again.
- **A card has no creation date on the line.** `BoardCard` carries none, but
  pull requests and issues are numbered in one order, so "made after the card"
  is "numbered above the card's" (`mergedSinceOf`). A card numbered below
  that merged later is not looked at.
- **A stop that leaves the card open is `blocked`, not `nothing-to-change`.**
  The `nothing-to-change` note moves the card to Done; `blocked` puts it in
  Backlog, stuck, naming what the team can do
  ([card 464](../../../factory/runs/issue-464-check-main-already-fixes-it.md),
  [the page](../features/main-check.md)).
