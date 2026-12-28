# The tests near a change, and the computer's cores

[Knowledge base](../../../../index.md) · [Reference](../../../index.md) · [Features](../../index.md) · [All tests](factory-checks.md)

**Type:** Reference · Answers: which tests does Bolt run while building, and how are the cores shared between everything that tests?

## While Bolt builds

Bolt, also when it mends red tests or settles a clash, runs only the tests near
its change and leaves the rest to All tests:

- `software-factory verify --near` picks the test files that import a changed
  file (also through a file that passes it on, for what they use), else those one import
  further, and the changed tests. It runs them with each product's `testFile`
  command (or its package's `test` script), then the types, and lint and
  format of the changed files alone: linting a whole project takes minutes.
  Lint of single files works with ESLint, or with a `lint:files` script in
  the package; with another linter the whole product is linted. Named files
  run instead of the picked ones, which is the way for a product whose imports
  cannot be followed.
- `software-factory verify --long` runs every check apart, for when Bolt has a
  reason to: it is not cut off after ten minutes, and the same command again
  gives the result.
- A commit runs no tests, and the factory's own push does not check the commit
  it just checked again.

## The computer's cores

Everything that tests on the computer shares them
([decision 1163](../../../../decisions/1163-tests-run-where-they-find-something.md)):
a check alone runs as many test files as the computer has cores, several get
their part, and memory stays free. No core is kept back, so a full run can
keep the computer busy. Kobble's test files each wait for a permit; Vitest is
told its part (`VITEST_MAX_WORKERS`) when a check starts while others run.

The agents, with all they run, and the checks give way to the person at the
computer (`run-behind.ts` in the core: a lower priority): they take what the
person's own programs leave free. Kobble's own tests do the same when run by
hand.
