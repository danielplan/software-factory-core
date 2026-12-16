---
# Card #464: A card was taken for a problem that was already fixed on the branch

Card: https://github.com/danielplan/software-factory-core/issues/464

Prototype: none.

## Plan and checks

The card's agreed plan (on the card): after Sync pulls the newest main, a new step of the
build line looks whether a card merged on main since this card was made covers the same
failure. On a match the card goes back to the team with a note naming the fixing card; no
Implement run starts. The AI look runs only when something was merged since (a plain check
of main's history); otherwise the step is skipped.

Build order, each piece tested first:

1. `builder/main-check.ts` (new, pure + one git call): from main's first-parent history, the
   pull requests merged with a number above the card's (made after it), each with its card
   (`factory/issue-N` branch) and title. Test: `main-check.test.ts`.
2. The step `check-main` in `flow-steps.ts` (after Sync, before Implement, agent, skill
   `check-main`), `build-line.ts` `checkMain()`: nothing merged since, or the card was
   started before → passes with no AI turn; otherwise one turn (`mainCheckPrompt`), answer
   `done` (not fixed → Implement) or `already-fixed` (the card stops: note `blocked`, text
   names the fixing card; the card waits in Backlog, stuck, like a card merged into another).
   Test: `main-check-step.test.ts` (no merge since → no AI turn; match → stops with the card
   named, no implement; no match → implement starts).
3. The skill `packages/skills/skills/check-main/SKILL.md`, and the factory skill linking it.
4. The step's name and words in en/it/de, `CORE_STEPS` in `step-names.ts`.
5. Docs: the build line's page, the process/steps list, `AGENTS.md` if it lists steps.

## Reach

- The build line (`FACTORY_FLOW`) is shown in the Factory page's flow, the card's stage line
  (`stage-line.ts`), the process view and `docs`: all read the line from the server, the
  step's words are in `factory.stage.names/does`.
- A team's own line (`lines.json`) names steps by id: one without `check-main` simply skips it.
- The catch-up line (runner steps only) does not get it (it is an agent step).
- `already-done` in Implement stays as the backstop.

## Decisions

- "Since this card was made": the card has no creation date in `BoardCard`, but pull request
  numbers are in time order with issues, so a pull request numbered above the card's was made
  after it. A plain check, no date needed.
- A match stops the card as `blocked` (Backlog, stuck, naming the card), the way a card
  "merged into #N" does, not as `nothing-to-change` (that note moves a card to Done; the plan
  says the card stays open for the team).
- Loop guard: a card that was started before (stage In progress, or a `started` note on it,
  which the take step writes before this step runs) skips the check, so the owner's "build it
  here after all" and every later session go straight to Implement.

## Result

Built (all of the plan): step `check-main` ("Check if main fixes it", after Sync, before
Implement); `builder/main-check.ts` (the plain look: `mergedSince`/`mergedSinceOf`, and
`lookAtMain`, the step's work); `mainCheckPrompt`; skill `check-main`; words in en/it/de;
`outcomeOf` moved to `walk.ts` (build-line.ts was at the 300-line limit). Tests:
`main-check.test.ts` (the plain look), `main-check-step.test.ts` (no merge since → no AI turn;
a match → stops naming the card, no Implement; no match → Implement; a started card skips).
Docs: `features/main-check.md`, one sentence in `features/factory.md`.

Differences from the plan, and why:

- The stop is note `blocked` (Backlog, stuck), not `nothing-to-change`: that note moves a card
  to Done, and the plan says the card stays open for the team.
- The step's icon is the existing `eye` (a new icon would change the core's published step schema).
- No row in `features/index.md` and no link in the `factory` skill: both pages are over the size
  limit and may not grow; the Factory page links the new page, the builder's prompt names the skill.

Not tried in the running product: the check is a build-line step with no screen of its own; the
chip and the stage line name it with the existing step words (tested through `step-names`).

## Later

- A card's creation date is not on `BoardCard`; "made after the card" uses the pull request
  number. A card merged earlier in time but numbered below the card is not looked at.

## Refactor

Reviewed `main-check.ts`, the `check-main` step in `build-line.ts`, `mainCheckPrompt` and the
moved `outcomeOf` against their callers. One small change: the two imports from
`@software-factory/core` in `main-check.ts` are one. Left as they are: `main-check.ts` and
`prompts.ts` import each other (a type one way; the dependency check does not flag it);
`lookAtMain` keeps its own small `Looking` type rather than a wider one. Re-ran the two new
test files, the type check, lint and format on the file: green.
