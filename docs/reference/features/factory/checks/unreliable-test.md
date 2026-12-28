# An unreliable test

[Knowledge base](../../../../index.md) · [Reference](../../../index.md) · [Features](../../index.md) · [The Factory](../factory.md)

**Type:** Reference · Answers: what happens to a card, or to Kobble's own upgrade, when a test fails in a file it did not change?

The factory runs that test file again, alone. If it passes, the card goes on
and the test gets its own card in the Backlog. If it fails again, the check is
red.

## When this applies

All of these must be true:

- The product names a `testFile` command: a
  command for one test file, with `{file}` where its path goes.
- The failure is marked by a test runner as a failed test. A red linter or
  type check never counts.
- The file's name ends in `.test.`, `.spec.`, `-test.` or `-spec.` and `js`,
  `ts` or a variant (`app.e2e-spec.ts`).
- All that failed was read: see [what stays red](#what-stays-red).
- Every failed file is found, and the card changed none of them.
- Five files fail at most.

## What stays red

The failed tests read are compared with each runner's own count (Vitest and
Jest "Tests 2 failed", Playwright "2 failed" and "1 flaky", Node "fail 2" and
"cancelled 1"). When they differ, or no count is found, the check is red.

It is also red when the output shows a failure that is no failed test: a
type check (`error TS…`), ESLint, Prettier, `npm-run-all` or `concurrently`
saying a command exited with an error, a test file that did not run, an error
outside the tests or missed coverage.

- Lines with a prefix, as `concurrently` writes (`[unit] FAIL …`), are not
  read, so such a check stays red.
- Some failures are counted differently from how they are listed, and stay
  red: a failing subtest of Node's runner (`t.test`), a failed `before` hook
  of Node's runner, and two Vitest tests of one file with the same name.
- A failure of any other tool, run side by side with the tests in one
  command and printing without a prefix, cannot be seen. Name
  [parts](checks-that-ran.md#a-check-of-parts) instead: each has its own
  result.

## What happens then

- The card's activity says the test is run again alone.
- The Backlog card is "Unreliable test: …". While one is open for a test, no
  second one is filed.
- With [parts](checks-that-ran.md#a-check-of-parts), only the part whose tests
  failed is excused, never another red part.

The whole check, or part, is excused. So a product whose `verify` is one
command should run its tests last: what comes after a failed test never ran.

## In Kobble's upgrade

[Kobble's own upgrade](../../everywhere/kobble-upgrades.md) has no card, and
goes by the same rule. It has only what the hook before a push said, so the
upgrade also stays stopped when:

- another job of the git hooks failed (a team's own linter), or a job was
  left out because one failed before it;
- one failed check does not qualify, or what failed cannot be told from the
  words (no lefthook summary, no list from `software-factory verify`).

No Backlog card is filed: [Kobble's log](../../../kobble-log.md) says which
file ran again and whether the upgrade went on. When the files pass, exactly
the commit that was checked is pushed.

## For agents

| What               | Where                                                          |
| ------------------ | -------------------------------------------------------------- |
| The rule           | `packages/server/src/checks/alone.ts`                          |
| The card's part    | `packages/server/src/extensions/factory/builder/unreliable.ts` |
| The marks read     | `packages/server/src/checks/test-marks.ts` (`readFailures`)    |
| Where it is called | `checkOnce` in `builder/checks.ts`, before the check of main   |
| In the upgrade     | `packages/server/src/updates/upgrade-checks.ts`                |

- The marks and counts read are those of Node's test runner (its default
  `spec` report), Vitest, Jest and Playwright.
- Kobble's `scripts/verify-all.mjs` marks the test lines when another part is
  red too, so the whole check is not excused.
- Tests: `packages/server/test/unreliable.test.ts` and, for the upgrade,
  `self-upgrade-crash.test.ts`.

The checks it is part of: [All tests](factory-checks.md).

`testFile` is under `commands` in the product's `product.json`.
