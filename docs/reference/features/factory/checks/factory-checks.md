# All tests: how a card's checks run

[Knowledge base](../../../../index.md) · [Reference](../../../index.md) · [Features](../../index.md) · [The Factory](../factory.md)

**Type:** Reference · Answers: how does the factory run a card's checks, and what does it say when the work is not pushed?

In **All tests** the factory runs the checks itself, on the card's branch with
the newest main in it. Green work is committed and pushed. Red work goes to
**Fix the checks**, where Bolt fixes it, at most three times.

```mermaid
flowchart TD
  A[All tests] -->|green| B[Commit and push]
  A -->|red| C[Fix the checks]
  C -->|run again| A
  C -->|still red after three| D[Backlog, Stuck]
```

Which products' checks run, and what a card says when none did:
[which checks run](checks-that-ran.md).

## When all tests run

- All tests runs before **Mimic tries it**
  ([the build line](../build-line.md)).
- Code that passed already is not tested again, only pushed.
- A check command still running after an hour is stopped, and is red.

While Bolt builds, it runs only
[the tests near its change](near-tests-and-cores.md).

## Before the checks

A product can name a `prepare` command among its commands,
for example to build a shared package its other products use. Without one, a
shared TypeScript package with a build script gets `npm run build`.

The command runs after the sync with main, before any work, and again before
the checks. It is skipped when the product's committed code has not changed
since it last ran in that copy. A failure after the sync does not stop the
card. A failure before the checks is a red check.

## When a check is red

Bolt gets the lines that name the failure and each failed check's last lines.
Every red check is Bolt's to fix, also one that failed before the card's
change. Two kinds do not stop the card:

- a test in a file the card did not change that passes alone
  ([an unreliable test](unreliable-test.md));
- a failure that main has too (below).

After three rounds of fixing that stay red, the card waits in Backlog, marked
**Stuck**. The work is saved, but the branch is not pushed. Move the card to
**To do** to let the factory try again.

## When a check gets heavy

Green tests that take clearly more memory or processor time than before go to
Bolt once, to make them lighter
([what a check costs](check-costs.md)).

## When the checks run again after a fix

Only what needs it runs again:

- A check that failed runs its `recheck` command, such as
  only the failed tests. Without one, it runs its full command.
- A recheck that says "No tests found" runs the full command at once.
- A check that passed runs again only if its product, or a folder it also
  checks, changed since, by the fix or by a newer main.
- With [parts](checks-that-ran.md#a-check-of-parts), a part runs again together
  with the part it comes after.
- The factory's [own checks](checks-that-ran.md#the-factorys-own-checks) run
  every time.

## When main fails too

A failure may already be on main, and then every card meets it. The factory
asks main when the failure names only files the card did not change.

1. It runs the failed check once on main, in a separate copy.
2. If main fails in the same files, the card goes on. Its activity says "Main
   fails this check too; left for the main card".
3. The factory files a card "Main fails <check>" in the Backlog, or comments on
   the open one.

Every card built on this computer shares that answer for the same main commit.
Others wait for the first run instead of starting their own. A failure that
names no file, or a main that could not be set up, stays the card's to fix.

## The push

The work is committed and pushed through the repository's own git hooks. What
they refuse is a red check like any other. A refused push says who refused it:

| Who refused         | What Bolt is told                                    |
| ------------------- | ---------------------------------------------------- |
| The git hooks       | their own words                                      |
| The code host       | what it said; the checks had passed                  |
| Nobody who says why | git's words; there may be nothing to fix in the code |

A push that fails for any reason but the hooks is tried once more.

Bolt and Mimic hear of a refused commit sooner. What they leave is committed
when their turn ends; what the hooks refuse goes back to them once, in the same
conversation, so it is fixed there and not at the pull request.

## Several cards at once

An agent's session ends with its answer, with everything it started, so nothing
keeps working in the copy while the checks run.

Checks of different cards run side by side
([decision 0113](../../../../decisions/0113-the-drawn-line-is-the-whole-logic.md)).
So that they do not meet each other's test servers and data, every check and
session in a working copy is told which copy it is in:

| Setting               | What it is                                                      |
| --------------------- | --------------------------------------------------------------- |
| `FACTORY_COPY`        | the copy's folder                                               |
| `FACTORY_COPY_NUMBER` | a number no other copy on this computer has                     |
| `FACTORY_PORT`        | the first of a hundred ports only this copy uses, from 20000 up |

A product turns these into the settings its tests read with its `checkEnv`
setting. `{port}`, `{port+1}`, `{number}` and `{copy}` are filled in:

```json
"checkEnv": { "E2E_PORT": "{port}", "TEST_DATABASE_NAME": "shop-test-{number}" }
```

Browser tests whose Playwright settings read `E2E_PORT` get it without this.
The owner's own checkout gets none of these settings.

Before each round of checks, the factory also stops programs still running in
that copy or its demo folders, never another copy's or the owner's. It does
this after each agent's turn in the copy too. On Windows it cannot.

## For agents

All paths are in `packages/server/src/extensions/factory/builder/` unless
said otherwise (`checks/shell.ts` is in `packages/server/src/`).

| What                              | Where                                |
| --------------------------------- | ------------------------------------ |
| The step, and "tested already"    | `checks-step.ts`, `kept.ts`          |
| Which checks, rounds, the recheck | `checks.ts`, `run-checks.ts`         |
| `prepare` and shared builds       | `shared-builds.ts`                   |
| What a red check says             | `check-report.ts`, `checks/shell.ts` |
| Main fails it too                 | `main-fails.ts`, `main-result.ts`    |
| Commit and push, `pushProblem`    | `branches.ts`                        |
| Giving up                         | `give-up.ts`, `why-failed.ts`        |
| Copy numbers and ports            | `copy-env.ts`                        |
| Stopping what still runs          | `leftovers.ts`                       |

- What `prepare` last ran for is kept in `node_modules/.factory-prepared`, so a
  copy with freshly installed packages runs it again.
- Main's answers are in the temporary folder, `kobble-main-checks`. A claim
  whose process is gone is taken over.
- A copy's place is a file in the temporary folder. There are 120; a copy that
  finds none gets no number and no port.
- The three rounds are `FIX_ROUNDS` and the step's `rounds`. What failed in the
  last round is held in memory, so a new job runs everything.
- Tests: `recheck.test.ts`, `shared-builds.test.ts`, `main-fails.test.ts`,
  `branches.test.ts`, `copy-env.test.ts`, `copy-leftovers.test.ts` and
  `check-time-limit.test.ts` in `packages/server/test/`, and `warm-env.test.ts`
  in `packages/core/test/`.

`commands`, `recheck` and `checkEnv` are fields of a product's `product.json`.
