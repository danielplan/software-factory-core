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

## Result

Running one test file is now `npm run test:file -- <file>` (from the repository's top folder). It has
the full run's 2-minute limit per test and ends even when something is left open.

How to try it: `npm run test:file -- packages/server/test/exploration-in-window.test.ts`.

### Proof

It works as intended: all 6 promises proven.

1. **Promise:** One short command runs a single test file with the same limits and setup as the full run.
   - **Did:** Ran `npm run test:file --` on one file, then on two, and on a path that does not exist.
   - **Saw:** The printed command has `--test-timeout=120000`, `--test-force-exit` and the test setup. The two files ran 6 tests, 6 passed. The missing path said `Could not find 'packages/server/test/nope.test.ts'`. A program a throwaway test left running was stopped by the setup and named: `The tests left programs running in their folders`.
   - **Verdict:** Proven: the limits and the setup both acted.
2. **Promise:** AGENTS.md and the docs name the new command instead of the long one.
   - **Did:** Searched the repository's docs for the long command and ran the tutorial's command.
   - **Saw:** `AGENTS.md`, the repository conventions and the first-change tutorial name `npm run test:file`. Only old run files still show the long command. The tutorial's command runs.
   - **Verdict:** Proven: no guide gives the long command any more.
3. **Promise:** The full test run and the tests themselves stay as they are.
   - **Did:** Read the branch's changes against main.
   - **Saw:** `package.json` only gains `test:file`; `test` and `test:coverage` are untouched. No existing test changed; one new test keeps the two commands the same, and it passes.
   - **Verdict:** Proven: nothing existing was edited.
4. **Promise:** A test with a cleanup that does not exist, its server left open, fails with the error and ends within seconds.
   - **Did:** Wrote a throwaway test that starts the product's test server and calls `env.stop()` in `finally`. Ran it with the new command, piped through `tail -30` as in the card. Ran the old command on it too.
   - **Saw:** New command: `TypeError: env.stop is not a function`, exit 1, under 4 seconds. Old command: still running after 45 seconds, stopped by hand.
   - **Verdict:** Proven: the card's own case now ends with its error.
5. **Promise:** A test that never finishes is stopped after 2 minutes.
   - **Did:** Ran a throwaway test with an open server and a wait that never ends.
   - **Saw:** `'test timed out after 120000ms'`, exit 1 after 121 seconds.
   - **Verdict:** Proven: stopped at the limit.
6. **Promise:** A normal test file still passes.
   - **Did:** Ran `npm run test:file -- packages/server/test/exploration-in-window.test.ts`.
   - **Saw:** 2 tests, 2 passed, exit 0 after 5 seconds.
   - **Verdict:** Proven.

### Journeys

1. **A builder runs one new test file that has a mistake.** Promises 4 and 5 above. Each run ended and
   showed what was wrong. The throwaway tests are removed.
2. **A person follows the first-change tutorial.** Its command runs the page's word tests. One of the
   seven fails: the Italian `factory.history.runs_many` is missing. It fails the same way with the old
   command and comes from main, not from this card.

The card adds no screen, so there is no browser journey and no screenshot; the proof is what the
terminal shows.

### Fixed while checking

- `docs/reference/lessons/several-projects.md` still said a failed hub test hangs the run and to put
  `timeout 240` in front. It now names `npm run test:file`.

### Next step

- **Answer:** Ready to merge
- **Say:** Running one test file now ends by itself, also when the test is broken. All 6 points were seen working.

## Later

- Suggestion for the kits: a product's command for running one test file should have the same time
  limit as its full run and end even when a test leaves something open.
