# Lessons about tests side by side

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit running test files side by side, and what do we keep doing?

- **Looking whether a port is free does not make it yours.** With test files
  side by side, two took the same port between the look and the use. Keep:
  hold it by listening on something (the block's own mark) for as long as the
  process runs
  ([card 939](../../../factory/runs/issue-939-tests-side-by-side.md)).
- **A test can cover code only by accident.** In one long process, work a test
  left running went on during the next tests and was counted as covered. A
  process per file ends it, so a few functions lost their cover
  (`tidy` in `try-copy.ts`). Keep: when a line matters, a test of its own
  reaches it
  ([card 939](../../../factory/runs/issue-939-tests-side-by-side.md)).
- **`localhost` is two addresses.** A server on `127.0.0.1` and a stranger on
  `::1` can hold the same port number, and `localhost` tried the stranger
  first: a test got "Invalid request" from a program that was not Kobble. Keep:
  the tests try IPv4 first (`scripts/test-setup.mjs`)
  ([card 939](../../../factory/runs/issue-939-tests-side-by-side.md)).
