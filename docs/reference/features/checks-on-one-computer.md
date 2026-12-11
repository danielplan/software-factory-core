# Checks on one computer

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how do the checks of several cards, built at the same time on one computer, keep out of each other's way?

## One at a time

Checks run one at a time on a computer: the cards of one factory and of
factories side by side wait for each other (a turn file in the computer's
temporary folder, taken over when the process holding it is gone; the card
says "Waiting for another card's checks"). Several whole suites at once made
tests fail by their time limits at random, and builders then asked the owner
to raise them. A test that fails by its time limit is a builder's to settle
(`fix-checks`): it runs the test alone, brings main in, and gives the suite a
time budget for a busy computer; it never asks the owner about it.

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
owner's own checkout gets none of these and keeps the product's defaults. A builder whose tests meet a
taken port or another copy's test data gives the product its `checkEnv`
(`fix-checks`) instead of waiting.

## Where it lives

| Part                 | Where                                                                                           |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| The turn             | `packages/server/src/extensions/factory/builder/checks-turn.ts`                                 |
| A copy's place       | `packages/server/src/extensions/factory/builder/copy-env.ts`, told in `checks.ts` and `jobs.ts` |
| A product's settings | `checkEnv` in `packages/core/src/products/product.ts`                                           |

## Checked and not checked

Checked by tests: the turn (`checks-turn.test.ts`), a copy's place, its
settings filled in and given to a check (`copy-env.test.ts`), and Claude Code
started with them (`warm-env.test.ts` in the core). Not tried by a test: two
factories taking places at the same moment.
