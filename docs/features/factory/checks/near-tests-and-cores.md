# The tests near a change, and the computer's cores

[Knowledge base](../../../index.md) · [Features](../../index.md) · [All tests](factory-checks.md)

**Type:** Reference · Answers: which tests does Bolt run while building, and how are the cores shared between everything that tests?

## While Bolt builds

Bolt, also when it mends red tests or settles a clash, runs only the tests near
its change and leaves the rest to All tests. Kobble runs the same once more
right after, as the [quick check](../build-line.md#quick-check):

- `software-factory verify --near` picks the test files that import a changed
  file (also through a file that passes it on, for what they use), else those one import
  further, those that name a changed file or its folder by its path or, for a text
  (`.md`, `.txt`, `.html`), the end of its path (the folder and the file's name), in other products too, and the changed tests. It runs them with each product's `testFile`
  command (or its package's `test` script), with the types, and lint and
  format of the changed files alone: linting a whole project takes minutes.
  Lint of single files works with ESLint, or with a `lint:files` script in
  the package; with another linter the whole product is linted. Named files
  run instead of the picked ones, which is the way for a product whose imports
  cannot be followed.
- Format, lint and types run first. While one of them fails, no test starts.
- Tests in a folder with a lockfile of its own, inside a product (a kit's
  starter, say), are left out: no command of the project can start them.
- Whatever changed, every product's
  [small checks of the whole project](checks-that-ran.md#small-checks-of-the-whole-project)
  run too.
- `software-factory verify --long` runs every check apart, for when Bolt has a
  reason to: it is not cut off after ten minutes, and the same command again
  gives the result.
- A commit runs no tests, and the factory's own push does not check the commit
  it just checked again.

## The computer's cores

Everything that tests on the computer shares them
([decision 1163](../../../decisions/1163-tests-run-where-they-find-something.md)):
a check alone runs as many test files as the computer has cores, several get
their part, and memory stays free. No core is kept back, so a full run can
keep the computer busy. Kobble's test files each wait for a permit; Vitest is
told its part (`VITEST_MAX_WORKERS`) when a check starts while others run.

## The merge run goes first

While cards are being merged, their run of all tests gets the computer first,
so they wait less. Every other run keeps a small share, a quarter of the cores,
and so keeps moving. A test or lint already running is finished, never stopped.

- Kobble holds a mark for the merge line's checks (a file in
  `~/.software-factory/cores`) and tells their commands with
  `KOBBLE_GOES_FIRST=1`. The mark ends by itself if its process is gone.
- The merge run takes the cores the others leave. While none of them waits, it
  takes all of them.
- Kobble's own lint takes turns too: the merge run's lint gets the next one.
- A tool that takes no turns is only partly held back: Vitest is told fewer
  workers when its check starts beside a merge run.
- A check that waits says so in its output. A card whose checks Kobble runs
  says so in its line on the board for as long as they are held back, then
  shows its step again. Kobble's log has it (`checks.held-back`).
- It does not make a run shorter on a quiet computer.

The agents, with all they run, and the checks give way to the person at the
computer (`run-behind.ts` in the core: a lower priority): they take what the
person's own programs leave free. Kobble's own tests do the same when run by
hand.
