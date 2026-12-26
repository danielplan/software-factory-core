# The builder's checks

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: how does the builder run a card's checks, and what does it say when the work is not pushed?

Which checks run, their parts side by side, and what a card says when none:
[checks that ran](checks-that-ran.md).

The checks are the build line's **All tests**, run before the feature is
tried, and not twice on the same code ([the build line](build-line.md)). A
test that fails alone in an untouched file does not stop a card
([an unreliable test](unreliable-test.md)).

## Before the checks

A product can say how its copy is made ready: a `prepare` command under
`commands` in its `product.json` (building the shared package its other
products use, say). Without one, a shared package (the TypeScript package
kit's products, with a build script) is built with `npm run build`. The
products that use it check against its build, not its source, so an old
build, or none, would fail them for nothing.

It runs in the product's folder after the sync (once the packages are
installed, before the agent's first turn) and again before the checks, but
only when the product's code is not what it last ran for. What it last ran
for is kept in the copy, beside its packages (`node_modules/.factory-prepared`),
so a copy made again, with its packages installed afresh, runs it again
(`packages/server/src/extensions/factory/builder/shared-builds.ts`). After
the sync a command that fails does not stop the card; before the checks it is
a red check like any other.

## The push

Once every check passes, the work is committed and pushed through the
repository's own git hooks. A push that fails with no word from the hooks
(a dropped connection, the code host) is tried once more, and what goes to
Fix the checks says who refused it: the hooks in their own words, the code
host, or nobody that said why, with git's words (`pushProblem` in
`builder/branches.ts`). Only a hook's verdict is something to fix in the
code.

## Checks side by side

The checks of several cards run at the same time; none waits for another
([decision 0113](../../decisions/0113-the-drawn-line-is-the-whole-logic.md)).
A test that fails by its time limit is the builder's to settle, when red tests
come back to it:
it runs the test alone, brings main in, and gives the suite a time budget for
a busy computer; it never asks the owner about it.

## A failure main has too

A red check in files the card did not change may be main's: other cards built
at the same time meet it too (#393). When a check fails and every file its
failing lines name is a file the card did not change, the factory runs that
check once on main (the newest main commit the copy knows, in a copy of main
of its own beside the card's work, with the card's ports and test data). When main fails it in the same files, the card
goes on past that check: its activity says "Main fails this check too; left
for the main card", and the factory files one card "Main fails <check>" in
the backlog for the owner, or comments on the open one when main fails it at
a newer commit. Anything else stays the card's: a failure in a file it
changed, in a file main does not fail in, or a check main passes.

The answer is kept for the main commit and the check in the computer's
temporary folder (`kobble-main-checks`), so every card built on this computer
shares it: the first card that needs it runs the check, the others wait for
the file instead of starting their own twenty minutes. A claim is a file
holding the process that makes it, taken over when that process is gone. A
check main could not be set up for (its packages did not install) is not
kept and not taken for a failure of main. The files a failure names are read
from its failing lines, so a failure whose lines name no file is never left
for main. Where it lives:
`packages/server/src/extensions/factory/builder/main-fails.ts` and
`main-result.ts`, checked by `main-fails.test.ts`. Main's failures
are not fixed inside a card.

## Each copy its own ports and test data

The builder in one copy still runs tests while another copy's checks run, so
every check and every builder session in a working copy is told which copy
it is in: `FACTORY_COPY` (its folder), `FACTORY_COPY_NUMBER` (1, 2 …, no
other copy on the computer has it, across factories too) and `FACTORY_PORT`
(the first of a hundred ports only that copy uses, from 20000 up). A place is
a file in the computer's temporary folder naming the copy, and stays the
copy's while its folder is there. A product turns them into the settings its
own tests read with `checkEnv` in its `product.json`: `"{port}"`,
`"{port+1}"` …, `"{number}"` and `"{copy}"` are filled in, for example
`{ "E2E_PORT": "{port}", "TEST_DATABASE_NAME": "shop-test-{number}" }`.
Browser tests that read `E2E_PORT` (the React web app starter's
`playwright.config.ts`) get the copy's `{port}` without a `checkEnv`; the
owner's own checkout gets none of these and keeps the product's defaults. Where it lives:
`packages/server/src/extensions/factory/builder/copy-env.ts`, checked by
`copy-env.test.ts` (and `warm-env.test.ts` in the core). A builder whose
tests meet a taken port or another copy's test data gives the product its `checkEnv`
instead of waiting.

## Checks after a fix

When the checks are red, the builder fixes them and the factory checks again,
up to three rounds. A round after a fix runs only what failed: each failed
part and what it comes after, or each failed product with its `recheck` command from `product.json` (only the tests that
failed, such as Playwright's `--last-failed`; its `verify` when it has none),
and in full only the products changed since the round before (the fix, or the
newest main brought in). Products that passed and did not change are not run
again. A recheck that finds no tests to run (the saved list of failed tests is
empty, so the test tool says "No tests found") is no failure: the factory runs
that product's `verify` in full at once and uses its result. A recheck that
reports a failing test stays red. The library, extension, knowledge and record checks run every round.
The library check counts only the packages the branch adds: a package a
product already had on the base branch without a row is not the card's to
settle. A package is listed by its exact name in a table's Library column,
with or without backticks; a family (`@scope/*`) only in backticks.
Browser click-throughs run in one browser (Chromium) in every kit.
Each turn's Claude Code ends with its answer, with everything it started
(its process group; `packages/core/src/agents/warm.ts`), so no session works
on in the copy while the checks run there. What a turn left running in its
copy (a server started to look at the
product) is stopped when the turn ends and before each round of checks:
only programs running inside that copy's folder, never another copy's or
the owner's (`packages/server/src/extensions/factory/builder/leftovers.ts`;
not on Windows, which has no `lsof`).
