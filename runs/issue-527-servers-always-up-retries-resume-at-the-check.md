# Feature check: servers always up, retries resume at the check (card #527)

## Request

[Card #527](https://github.com/danielplan/software-factory-core/issues/527):
an answer to a card stuck in a step resumes at that step, not at Implement;
a copy whose screen does not start stops the check itself, with the
launcher's problem and the last lines of each product's start output.
Commit message closes #524, #477, #508.

## What I found

- The data-folder bug of 0.15.34 is fixed on main already (`withEnv` makes
  `{data}`); only a test that starts a product that makes its own folder
  inside it was missing.
- Resume: a stuck card's answer started a new job at the first step; Implement
  ran again with its old conversation and its browser guide, and the check
  that followed was a new conversation. The runs file (`build-runs.json`)
  already keeps each step's outcome, so the last ended run's last step,
  when "stopped", is where the owner's answer goes on.
- Start: `withScreens` handed the agent a "could not start" line and the
  agent ran anyway, guessing "servers are down".

## Done

- `walkLine(flow, run, resumeAt)`: agent steps before `resumeAt` count as
  passed (a step that runs once stays done), the runner's steps run again.
- `stoppedAtStep` (`build-runs.ts`), read by `earlierRun`, passed by `Jobs.walk`.
- `withScreens` throws `ScreensDidNotStart` with the launcher's words and the
  last 15 lines of each part with a problem; `ownStepTurn` returns `stopped`,
  `BuildLine.ownTurn` stops the card with it (the agent is not run).
- No new words in the dashboard (the text is the factory's own comment).
- Tests: `walk.test.ts`, `builder-check-blocked.test.ts` (seen failing
  without the wiring), `copy-servers.test.ts`, `copy-products.test.ts`.
- No migration: no file or setting a company writes changes.

## Refactor

Reviewed the diff against its callers (`Jobs.walk`, `BuildLine.ownTurn`,
`ownStepTurn`, `withScreens`). Small changes, no new behaviour: a running
product with no link now counts as not started (it was told to the agent as
"running at ", a blank address); the launcher's words are built with a
`flatMap` instead of a type cast. Nothing else worth changing: the resume
rule is one helper in `walk.ts`, kept apart from what a step does.
Later: a card that failed after its rounds ran out (`failed`, not `stopped`)
still restarts at Implement; if owners answer those with "just check again",
a resume rule for them would be its own card.

## Result

**Built.** An answer to a card stopped for the owner at a step goes on at
that step (the feature check), not at Implement. When the copy's products do
not start, the check stops before the agent runs and the card gets the
launcher's words plus the last 15 lines of each failing product's start
output. A test starts a product that makes its own folder inside `{data}`.
No new dashboard words, no migration.

**How to try it.** Needs the builder running on a real card, which Kobble's
demo does not have (see "What I did not check"). Through the tests:
`node --experimental-strip-types --test-isolation=none --test packages/server/test/walk.test.ts packages/server/test/builder-check-blocked.test.ts packages/server/test/copy-servers.test.ts packages/server/test/copy-products.test.ts`.
For real: let a card reach the check in a copy whose screen cannot start
(for example a command that exits at once); the card should wait in Backlog
with the reason and the output, no agent run in the run file. Answer it: the
next job's first step should be the check.

### Journeys

1. **A person wants the check to stop with a reason when the copy's screen
   does not start.** Ran `copy-servers.test.ts` (real launcher, a product that
   writes an `ENOENT ... mkdir /data/db` error and exits) and
   `builder-check-blocked.test.ts`. Happened: `ScreensDidNotStart` with the
   product's name and its output; the work function and the agent were not
   called. Pass.
2. **A person answers a card stuck at the check.** Ran the job runner test
   with a pretend agent: after the answer, Implement was not run again
   (one "building card" prompt in total), the check ran twice, and the second
   run got the owner's answer. Pass. The reverse (the check sending work back
   to Implement) still reaches Implement (`walk.test.ts`).
3. **A product that makes its folder in `{data}` starts.** `copy-servers.test.ts`:
   passes; the card asked for it.
4. **The screens around it.** Opened Kobble's page from the copy (Home, then
   Factory board, then a card): loads, every request 200.
   ![the factory board](factory/runs/issue-527-board.png)
   ![a card open](factory/runs/issue-527-card.png)
   Console: two React errors (a button inside a button in Sprocket's dock),
   present before this card and not in its diff.

### What I did not check

The main flow was **not clicked through in the running product**: the demo
server has no builder that runs agents, and no card in it is stopped at the
check, so a real "products do not start, then the owner answers" cannot be
made on screen. The card adds no screen and no dashboard words; the stop
text is a card comment the existing board shows. I relied on the tests
above, which drive the real job runner, build line and launcher with only
the agent pretended, and I saw them pass. The comment's look (the markdown
code block of the start output) on a real GitHub card was not seen.

### Fixed while checking

Nothing needed changing.

### Later

- A card that failed after its rounds ran out (`failed`) still restarts at
  Implement (said in the Refactor note already).
- Pre-existing: Sprocket's closed dock nests a button in a button
  (`SprocketAsk` containing the face's button), a hydration warning in the
  console on every page.

## Learnings

Written to `docs/reference/lessons/resuming-a-stuck-card.md` (linked from the
lessons index) and `docs/reference/features/feature-check.md`: where an answer
goes on, why the check does not run without its products, and the `{data}`
test trap. For the core's other users: nothing company-specific in them.
