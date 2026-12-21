# #809 Running one test file can no longer hang

Card: https://github.com/danielplan/software-factory-core/issues/809

## The agreed plan

Running one test file with the documented command has no time limit and does not end when a test
leaves a server open; the full run (`npm test`) has both.

- Add one short command for running a single test file, with the same limits and setup as the full run.
- Point AGENTS.md and the docs to it instead of the long command.
- The full test run and the tests themselves stay as they are.

## Checks

- A test that the one-file command keeps the full run's flags.
- By hand, with a throwaway test: a server left open by a cleanup that does not exist fails and ends
  within seconds; a test that never finishes is stopped after 2 minutes; a normal test file passes.

## Reach

The documented command: `AGENTS.md`, `docs/reference/conventions/repository.md` and
`docs/tutorials/first-change-to-kobble.md`. No screen.

## Done

- `package.json`: `npm run test:file -- <file>`, the full run's command without its list of files.
- `AGENTS.md`, the repository's conventions and the first-change tutorial name it.
- `packages/server/test/one-test-file.test.ts` fails when the two commands drift apart.

By hand, with throwaway tests (removed afterwards):

- A server left open by a cleanup that does not exist: failed with `env.stop is not a function` and
  ended in under 1 second.
- A test that never finishes, with a server open: stopped with `test timed out after 120000ms`, the
  run ending at 2:00.
- A normal file (`packages/core/test`): 5 of 5 pass in under 1 second.

## Refactor review

Read the diff against the card and searched for other places that give the one-file command (none
left). The flags are repeated in `test`, `test:coverage` and `test:file`; one shared script would
rewrite the full run, which the plan keeps as it is, and the new test catches drift between `test`
and `test:file`. No change made.
