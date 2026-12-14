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
