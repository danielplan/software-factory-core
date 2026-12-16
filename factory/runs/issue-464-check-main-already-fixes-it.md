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

## Result (feature check)

### Feature check limited

Reason: the step runs inside the builder (a live AI turn on a card's branch); the demo shows no builder, so the step's outcome (pass, skip, stop with a note) cannot be clicked through on screen. What a person can see of it, the step in the line, was proven. The rest was run for real in the builder's own tests (the real build line, real git repositories, only the agent's answer pretended) and on this repository's real history. Not tried by hand (how the owner tries each):

- A card taken with nothing merged since: in a project whose main has no pull request numbered above a card's, put the card in To do; its Activity goes from Sync straight to Implement, with no "Check if main fixes it" turn.
- A match stops the card: put a card in To do whose failure a pull request merged after it already fixed (e.g. a copy of this card's story, with #643 merged since); it lands in Backlog, stuck, with a note naming the fixing card and "move it to To do" if it still happens, and no Implement run starts.
- No match: a card in To do with newer pull requests that do not touch it: the step passes and Implement starts.

### What was built

The build line gets a step "Check if main fixes it" (`check-main`) between Sync with main and Implement. A plain look at main's first-parent history finds the pull requests merged after the card (numbered above it); with none, the step passes with no AI turn; otherwise one short agent turn reads them, and a match stops the card (Backlog, stuck) naming the fixing card, while no match goes on to Implement. A card started before skips it. Words in en/it/de; skill `check-main`; docs page `main-check.md`.

### Proof

Not proven: promises 2, 3 and 4 (limited check, see above).

1. **Promise:** The check is its own named step in the build line, after Sync and before Implement; the process view lists it and a building card shows it.
   - **Did:** On the Factory page opened "How it builds" and clicked the new step; opened building card #46 and read its stage line.
   - **Saw:** The line reads Take the card → Sync with main → Check if main fixes it → Implement → Refactor …; the step's panel says what it does and where it goes ("passes → Implement", "already fixed → stops and asks you on the card"), with the skill `check-main`. Card #46's stage line has the step between "Sync with main" and "Implement". Console: only the two hydration errors on Sprocket's closed bar (a button in a button, code this branch does not touch) and React Flow's attribution warning.
     ![the line](factory/runs/issue-464-process-view.png)
     ![the step's panel](factory/runs/issue-464-step-detail.png)
   - **Verdict:** Proven: both views show the step in its place with its own words. (The name is the imperative "Check if main fixes it", like the other steps, not the plan's "Checking whether …".)
2. **Promise:** When nothing was merged on main since the card was made, the step is skipped and no AI turn is spent.
   - **Did:** Ran the step's tests (the real build line on real git repositories, the agent pretended); ran the plain look on this repository's real main for card #700 (no newer pull request).
   - **Mocked:** the agent's answers.
   - **Saw:** Test "nothing merged on main since…: no look, Implement starts" passes (no look prompt, Implement prompt, pull request made); the look for #700 returned 0.
   - **Verdict:** Not proven: seen in tests and output only, nothing a person sees on a screen (limited check).
3. **Promise:** A match stops the card with a note naming the fixing card, and it stays open for the team; no Implement starts.
   - **Did:** Ran the test "a card merged on main fixed it…"; ran the plain look for card #464 on this repository's real main.
   - **Mocked:** the agent's answer `already-fixed`.
   - **Saw:** Test passes: card in Backlog, stuck label, note `blocked`, text names #30 and tells the team to close it or move it to To do, no pull request, no Implement prompt. The plain look on real history for #464 listed #651 (card #648), #647 (#642), #646 (#643) … (30, the newest kept).
   - **Verdict:** Not proven: the card's note was not seen on a screen (limited check).
4. **Promise:** When the look finds no match, Implement starts as before.
   - **Did:** Ran the test "merged cards that do not cover it…" and "a card started before goes straight to Implement".
   - **Mocked:** the agent's answer `done`.
   - **Saw:** Both pass: Implement runs and the card reaches Review.
   - **Verdict:** Not proven: seen in tests only (limited check).

### Journeys

1. **A person wants to see how the builder builds a card.** Steps: Factory → "How it builds" → click "Check if main fixes it". Happened: the line shows the step, the panel opens with its text, skill and two exits. No new console errors.
   ![the step's panel](factory/runs/issue-464-step-detail.png)
2. **A person wants to see where a building card is.** Steps: Factory → card #46. Happened: the stage line has the new step between Sync and Implement (read from the page's step list; the circles show their names on hover). No new console errors.
   ![card #46](factory/runs/issue-464-card-46.png)
3. **Screens in reach, not in the card:** the Factory board and the process view's other steps (Resolve conflicts, Fix the checks) are unchanged and lay out as before; nothing was cut off.
   ![the board](factory/runs/issue-464-factory-page.png)

### Fixed while checking

Nothing.

### Later

- A low-numbered card (like #464, taken when main was at #650) always gets the agent look, since every pull request above its number counts (the newest 30 are listed); the look's cost is by the card's age, not by how related the newer pull requests are. The card knows no creation date, as the builder noted.
- Hydration errors on every page: a button inside a button in Sprocket's closed bar (not this card's code).

## Learnings

Written to `docs/reference/lessons/a-new-step-in-the-build-line.md` (what a new step touches,
the 300-line limit of `build-line.ts`, a stop that must not repeat, "made after the card" by
number, `blocked` against `nothing-to-change`); listed in the lessons index. The size traps
were already in `size-limits.md`. Nothing here is a suggestion for a kit.

## Change asked by the owner (16 Dec 2026)

Owner tried the step with the real builder (skip, match, look-alike: all three worked). Main was brought in (no clash left; both lessons-index lines are there). Three tests the card left behind now match: `builder.test.ts` lists `check-main:passed` after `sync:passed`; `upgrade.test.ts` (two tests) expects 32 refreshed skill folders (16 skills, each in `.claude` and `.agents`). The three test files pass; the root verify (docs check) is green.

## Refactor (second look, after main was merged in)

Re-read `main-check.ts`, the `check-main` step in `build-line.ts` and `outcomeOf` in `walk.ts` against their callers after the merge. Nothing to change: one place for the plain look, one for the step, no duplicated rule, no dependency crossing a boundary. Left as it is: `Answer` in `build-line.ts` and the agent's answer type in `outcomeOf`/`lookAtMain` are the same two-field shape, too small to name once for both.

## Check again (16 Dec 2026, after main was merged in)

Checked once more on the branch with main merged in, by a checker that did not build it. Still limited, for the same reason as above: the builder's turn cannot be run in the demo, so what happens when the step skips, stops or passes is not something a person can click through here.

- Promise 1 (the step in its place, with its own words): opened Factory → How it builds → "Check if main fixes it". The line reads To do → Take the card → Sync with main → Check if main fixes it → Implement → Refactor …; its panel says what it does, names the skill `check-main` and shows both exits ("passes → Implement", "already fixed → stops and asks you on the card"). **Proven** again.
  ![the step's panel, after main was merged in](factory/runs/issue-464-check-step-panel.png)
  Console: only the two hydration errors on Sprocket's closed bar (a button in a button), code this branch does not touch.
- Promises 2, 3 and 4 (skip, stop with a note, go on to Implement): the step's tests, with the three left-behind tests the owner named (`builder.test.ts`, `upgrade.test.ts`), pass again (37 of 37, six test files). Not proven by this check on a screen (no builder in the demo, no mock can replace the step's own code). **The owner wrote on the card that they tried all three with the real builder in the demo project (skip, match naming #59 after about 10 seconds with nothing built, look-alike goes on to Implement) and saw them work**; that is the owner's own try, not this check's proof, so those three stay "Not proven" here and the card waits in Review as a limited check.

## Learnings (after the owner's change)

Added to `docs/reference/lessons/a-new-step-in-the-build-line.md`: a new step also changes the step list in `builder.test.ts`, and a new skill adds two folders to the count in `upgrade.test.ts`.
