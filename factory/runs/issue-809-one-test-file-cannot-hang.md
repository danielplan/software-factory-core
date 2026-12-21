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
