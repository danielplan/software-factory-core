# An unreliable test

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what happens to a card when a test fails in a file it did not change?

A product that names `testFile` under `commands` in its `product.json` (a
command for one test file, `{file}` for its full path) has a test that fails
in a file the card did not change run again alone
(`builder/unreliable.ts`). Passing, the card goes on, and the test gets one
card in the Backlog; failing again, the check is red. Only a test runner's own
marks count as a failing test, five files at most. With [parts](checks-that-ran.md#a-check-of-parts)
it excuses only the part whose tests failed, never another red part. A product
whose `verify` is one command should run its tests last, since a check after a
failed test never ran.

The checks it is part of: [the builder's checks](factory-checks.md).
