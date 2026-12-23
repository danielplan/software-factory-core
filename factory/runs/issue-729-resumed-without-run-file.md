# Card #729: A card resumed on an existing branch had no run file, and its implement step stopped

Card: https://github.com/danielplan/software-factory-core/issues/729

## Plan and checks (the agreed plan)

- A continued card is told to read the run file only when it is in its copy.
- When it is missing: check what the branch holds, open a new run file from the
  card's plan, carry on without stopping.
- Cards with a run file, and new cards, as before.
- Checks: a test for file there and file missing; in the demo, answer #48's
  question and see what its agent is told.

## Reach

- Implement is the only prompt that says to read the run file
  (`prompts.ts` `buildPrompt`): every session, also after a question, a change
  asked for and a change list from the feature check.
- The builder's guide (`skills/factory/board.md`) said the same: brought in line.
- `copy-tools.ts` already says to rebuild a missing run file (only with the
  repository tool); it agrees, left as it is.
- The agent evals call `buildPrompt`: they keep the "run file there" wording.

## Done

- `builder/run-file.ts` (`earlierWork`): looks for `issue-<card>[-name].md` in
  `factory/runs/` and `runs/`; the factory's `-feature-check.md` is not it.
- `prompts.ts`, `build-line.ts`: the prompt follows what the copy holds.
- Tests: `builder-run-file.test.ts`; `builder.test.ts` checks it through the line.
- Docs: `docs/reference/features/build-copies.md`. No migration: nothing a
  company writes changes (the skill's guide comes with the upgrade).

## Checked

Those tests, `builder-change-prompt.test.ts`, type check. Not run: the demo with
the real Claude (left to the feature check).

## Later

- Both feature-check and `check-main` prompts may name a run file that is not
  there; neither was reported.
